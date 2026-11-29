import {
  RecaptchaVerifier,
  sendPasswordResetEmail,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  INITIAL_FEED_POSTS,
  INITIAL_JURISDICTIONS,
  INITIAL_TICKETS,
  INITIAL_VOLUNTEER_MESSAGES,
  STITCH_ASSETS,
} from '../data/civicData';
import type {
  CityName,
  CivicTicket,
  FeedPost,
  IssueCategory,
  Jurisdiction,
  NotificationItem,
  SeverityLevel,
  TicketFeedback,
  TicketStatus,
  UserRole,
  VolunteerMessage,
  VolunteerTopic,
} from '../types/civic';

export interface CivicPledge {
  id: string;
  ownerId: string;
  authorName: string;
  citizenId: string;
  city: CityName;
  ward: string;
  pledgeTitle: string;
  commitment: string;
  createdAtLabel: string;
}

export interface SiteConfigData {
  appBrandName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  resolvedBaseCount: number;
  aiAccuracyRate: string;
  triageSpeedLabel: string;
}

export const DEFAULT_SITE_CONFIG: SiteConfigData = {
  appBrandName: 'Our App, Our City, Our Responsibility',
  tagline: 'Our City, Our Responsibility',
  heroTitle: "We don't just solve problems. We build civilised cities.",
  heroSubtitle:
    'Our App, Our City, Our Responsibility empowers citizens to document street hazards, analyze severity with AI, and hold municipal departments accountable—or submit anonymous zero-trace reports directly without logging in.',
  resolvedBaseCount: 1420,
  aiAccuracyRate: '98.4%',
  triageSpeedLabel: '< 3 sec',
};

const VALID_CITIES: readonly CityName[] = ['Mumbai', 'Pune', 'New Delhi', 'Bengaluru'];

function normalizeCity(city?: string): CityName {
  return VALID_CITIES.includes(city as CityName) ? (city as CityName) : 'Mumbai';
}

function boundedImageUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 195000) return undefined;
  return trimmed;
}

function sanitizeSafeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || `id_${Date.now()}`;
}

export function formatE164Phone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (!cleaned) return null;
  if (cleaned.startsWith('+')) {
    return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

declare global {
  interface Window {
    __ourCityRecaptchaVerifier?: RecaptchaVerifier | null;
  }
}

export async function sendFirebasePhoneOtp(
  phoneInput: string,
  recaptchaContainerId: string
): Promise<ConfirmationResult> {
  const formatted = formatE164Phone(phoneInput);
  if (!formatted) {
    throw new Error('Enter a valid 10-digit mobile number or include country code (e.g. +919876543210).');
  }
  if (typeof window !== 'undefined' && window.__ourCityRecaptchaVerifier) {
    try {
      window.__ourCityRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup error on stale verifier
    }
    window.__ourCityRecaptchaVerifier = null;
  }
  const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
    size: 'invisible',
  });
  if (typeof window !== 'undefined') {
    window.__ourCityRecaptchaVerifier = verifier;
  }
  return signInWithPhoneNumber(auth, formatted, verifier);
}

export async function verifyFirebasePhoneOtp(
  confirmation: ConfirmationResult,
  otpCode: string,
  defaultCity: CityName,
  defaultWard: string
) {
  const code = otpCode.trim();
  if (!/^\d{6}$/.test(code)) {
    throw new Error('Please enter the 6-digit OTP sent to your mobile.');
  }
  const result = await confirmation.confirm(code);
  const profile = await syncFirebaseUserProfile(result.user, defaultCity, defaultWard);
  return { fbUser: result.user, profile };
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes('@')) {
    throw new Error('Enter your email address first so we can send a password reset link.');
  }
  await sendPasswordResetEmail(auth, trimmed);
}

export async function signInWithGoogleCivic(defaultCity: CityName, defaultWard: string) {
  const result = await signInWithPopup(auth, googleProvider);
  const fbUser = result.user;
  const profile = await syncFirebaseUserProfile(fbUser, defaultCity, defaultWard);
  return { fbUser, profile };
}

export async function signOutFirebaseCivic() {
  await signOut(auth);
}

export async function checkIsFirebaseAdmin(fbUser: User): Promise<boolean> {
  if (fbUser.email === 'data.debuggers005@gmail.com' && fbUser.emailVerified) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function syncFirebaseUserProfile(
  fbUser: User,
  city: CityName,
  ward: string
): Promise<{
  uid: string;
  name: string;
  city: CityName;
  ward: string;
  citizenId: string;
  role: UserRole;
  points: number;
  complaintsCount: number;
  badgesCount: number;
}> {
  const userDocRef = doc(db, 'users', fbUser.uid);
  const privateDocRef = doc(db, 'users', fbUser.uid, 'private', 'info');

  let existingData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      existingData = snap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${fbUser.uid}`);
  }

  const citizenCode =
    typeof existingData?.citizenId === 'string' && existingData.citizenId.length >= 2
      ? existingData.citizenId.slice(0, 24)
      : `#${fbUser.uid.slice(0, 5).toUpperCase()}`;

  const displayName = (
    (typeof existingData?.displayName === 'string' && existingData.displayName) ||
    fbUser.displayName ||
    fbUser.email?.split('@')[0] ||
    (fbUser.phoneNumber ? `Citizen ${fbUser.phoneNumber.slice(-4)}` : 'Citizen')
  )
    .trim()
    .slice(0, 80);

  const safeCity = normalizeCity(
    typeof existingData?.city === 'string' ? existingData.city : city
  );
  const safeWard = (
    (typeof existingData?.ward === 'string' && existingData.ward) ||
    ward ||
    'Sector 4, City Center'
  )
    .trim()
    .slice(0, 100);

  const points = typeof existingData?.points === 'number' ? existingData.points : 380;
  const complaintsCount =
    typeof existingData?.complaintsCount === 'number' ? existingData.complaintsCount : 0;
  const badgesCount = typeof existingData?.badgesCount === 'number' ? existingData.badgesCount : 4;

  try {
    if (!existingData) {
      await setDoc(userDocRef, {
        uid: fbUser.uid,
        displayName,
        city: safeCity,
        ward: safeWard,
        citizenId: citizenCode,
        points,
        complaintsCount,
        badgesCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userDocRef, {
        displayName,
        city: safeCity,
        ward: safeWard,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
  }

  try {
    const privSnap = await getDoc(privateDocRef);
    const emailVal = (fbUser.email || 'citizen@ourcity.org').slice(0, 160);
    const phoneVal = fbUser.phoneNumber ? fbUser.phoneNumber.slice(0, 24) : undefined;
    if (!privSnap.exists()) {
      await setDoc(privateDocRef, {
        uid: fbUser.uid,
        email: emailVal,
        ...(phoneVal ? { mobilePhone: phoneVal } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateDocRef, {
        email: emailVal,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}/private/info`);
  }

  const isAdmin = await checkIsFirebaseAdmin(fbUser);

  return {
    uid: fbUser.uid,
    name: displayName,
    city: safeCity,
    ward: safeWard,
    citizenId: citizenCode,
    role: isAdmin ? 'admin' : 'citizen',
    points,
    complaintsCount,
    badgesCount,
  };
}

export async function updateFirestoreUserProfile(
  uid: string,
  updates: {
    displayName?: string;
    city?: CityName;
    ward?: string;
    points?: number;
    complaintsCount?: number;
    badgesCount?: number;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    payload.displayName = updates.displayName.trim().slice(0, 80) || 'Citizen';
  }
  if (updates.city !== undefined) {
    payload.city = normalizeCity(updates.city);
  }
  if (updates.ward !== undefined) {
    payload.ward = updates.ward.trim().slice(0, 100) || 'Sector 4, City Center';
  }
  if (updates.points !== undefined) {
    payload.points = Math.min(1000000, Math.max(0, Math.round(updates.points)));
  }
  if (updates.complaintsCount !== undefined) {
    payload.complaintsCount = Math.min(100000, Math.max(0, Math.round(updates.complaintsCount)));
  }
  if (updates.badgesCount !== undefined) {
    payload.badgesCount = Math.min(1000, Math.max(0, Math.round(updates.badgesCount)));
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeFirestoreSiteConfig(
  onConfig: (config: SiteConfigData) => void
): Unsubscribe {
  const q = query(collection(db, 'siteConfig'), where('visibility', '==', 'public'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) return;
      const landingDoc =
        snapshot.docs.find((d) => d.id === 'landing') || snapshot.docs[0];
      const d = landingDoc.data();
      onConfig({
        appBrandName: String(d.appBrandName || DEFAULT_SITE_CONFIG.appBrandName),
        tagline: String(d.tagline || DEFAULT_SITE_CONFIG.tagline),
        heroTitle: String(d.heroTitle || DEFAULT_SITE_CONFIG.heroTitle),
        heroSubtitle: String(d.heroSubtitle || DEFAULT_SITE_CONFIG.heroSubtitle),
        resolvedBaseCount: Number(d.resolvedBaseCount ?? DEFAULT_SITE_CONFIG.resolvedBaseCount),
        aiAccuracyRate: String(d.aiAccuracyRate || DEFAULT_SITE_CONFIG.aiAccuracyRate),
        triageSpeedLabel: String(d.triageSpeedLabel || DEFAULT_SITE_CONFIG.triageSpeedLabel),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'siteConfig');
    }
  );
}

export function subscribeFirestoreJurisdictions(
  onJurisdictions: (items: Jurisdiction[]) => void
): Unsubscribe {
  const q = query(collection(db, 'jurisdictions'), where('visibility', '==', 'public'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) return;
      const mapped: Jurisdiction[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const statusRaw = String(d.status || 'verified');
        const status: Jurisdiction['status'] =
          statusRaw === 'sos' || statusRaw === 'pending' ? statusRaw : 'verified';
        return {
          id: docSnap.id,
          zoneName: String(d.zoneName || 'Sector 4, City Center'),
          deskName: String(d.deskName || 'Central Desk'),
          activeReports: Number(d.activeReports ?? 0),
          status,
          icon: String(d.icon || 'location_city'),
          city: normalizeCity(typeof d.city === 'string' ? d.city : 'Mumbai'),
        };
      });
      onJurisdictions(mapped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'jurisdictions');
    }
  );
}

export function subscribeFirestorePublicFeedPosts(
  onPosts: (posts: FeedPost[]) => void
): Unsubscribe {
  const q = query(collection(db, 'feedPosts'), where('visibility', '==', 'public'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) return;
      const items: FeedPost[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const isAnon = Boolean(d.anonymous);
        const category = (d.category as FeedPost['category']) || 'Water';
        const fallbackImg =
          category === 'Potholes'
            ? STITCH_ASSETS.potholePhoto
            : category === 'Fires'
              ? STITCH_ASSETS.transformerPhoto
              : STITCH_ASSETS.waterPipePhoto;
        return {
          id: docSnap.id,
          author: String(d.author || (isAnon ? 'Anonymous Citizen' : 'Citizen')),
          authorBadge: typeof d.authorBadge === 'string' ? d.authorBadge : undefined,
          authorRole: typeof d.authorRole === 'string' ? d.authorRole : undefined,
          anonymous: isAnon,
          avatarUrl: isAnon ? STITCH_ASSETS.logoShield : STITCH_ASSETS.rahulAvatar,
          avatarVerifiedIcon: isAnon ? 'shield' : 'verified',
          ward: typeof d.ward === 'string' ? d.ward : 'Sector 4, City Center',
          location: String(d.location || 'City Center'),
          locationUrl: typeof d.locationUrl === 'string' ? d.locationUrl : undefined,
          timeAgo: String(d.timeAgo || 'Synced'),
          statusLabel: String(d.statusLabel || (isAnon ? 'Anonymous · AI Routed' : 'AI Verified')),
          statusTone:
            d.statusTone === 'secondary' || d.statusTone === 'tertiary'
              ? d.statusTone
              : 'primary',
          category,
          description: String(d.description || ''),
          imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : fallbackImg,
          imageAlt: `${category} hazard reported at ${String(d.location || 'City Center')}`,
          aiOverlayIcon: isAnon ? 'verified_user' : 'auto_awesome',
          aiOverlayText: String(d.aiOverlayText || 'Synced via Firebase'),
          pinLabel: String(d.pinLabel || d.location || 'City Center'),
          upvotes: Number(d.upvotes ?? 1),
          liked: false,
          comments: [],
          departmentLabel: String(d.departmentLabel || 'Assigned: Municipal Operations'),
          departmentIcon: isAnon ? 'shield_person' : 'bolt',
        };
      });
      onPosts(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'feedPosts');
    }
  );
}

export function subscribeFirestoreTickets(
  uid: string | null,
  isAdmin: boolean,
  onTickets: (tickets: CivicTicket[]) => void
): Unsubscribe {
  const mapDoc = (id: string, d: Record<string, unknown>): CivicTicket => ({
    id,
    ticketCode: String(d.ticketCode || 'OC-8100'),
    title: String(d.title || 'Civic Report'),
    subtitle: String(d.subtitle || 'Sector 4, City Center'),
    category: (d.category as IssueCategory) || 'Water',
    ward: String(d.ward || 'Ward 1'),
    location: typeof d.location === 'string' ? d.location : undefined,
    locationUrl: typeof d.locationUrl === 'string' ? d.locationUrl : undefined,
    imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
    distance: String(d.distance || '0.4 km'),
    department: String(d.department || 'Municipal Operations'),
    dateLabel: String(d.dateLabel || 'Synced'),
    aiConfidence: Number(d.aiConfidence || 92),
    citizenId: String(d.citizenId || 'Citizen'),
    assignee: String(d.assignee || 'Riya'),
    assigneeAvatar: STITCH_ASSETS.riyaBadgeAvatar,
    status: (d.status as TicketStatus) || 'Submitted',
    severity: (d.severity as SeverityLevel) || 'Medium',
    progressPercent: Number(d.progressPercent ?? 25),
    anonymous: Boolean(d.anonymous),
  });

  if (uid && isAdmin) {
    return onSnapshot(
      collection(db, 'tickets'),
      (snapshot) => {
        onTickets(snapshot.docs.map((docSnap) => mapDoc(docSnap.id, docSnap.data())));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tickets');
      }
    );
  }

  const publicQuery = query(collection(db, 'tickets'), where('visibility', '==', 'public'));
  if (!uid) {
    return onSnapshot(
      publicQuery,
      (snapshot) => {
        onTickets(snapshot.docs.map((docSnap) => mapDoc(docSnap.id, docSnap.data())));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tickets');
      }
    );
  }

  const ownQuery = query(collection(db, 'tickets'), where('ownerId', '==', uid));
  let publicList: CivicTicket[] = [];
  let ownList: CivicTicket[] = [];

  const emitMerged = () => {
    const byId = new Map<string, CivicTicket>();
    for (const t of [...ownList, ...publicList]) {
      byId.set(t.id, t);
    }
    onTickets(Array.from(byId.values()));
  };

  const unsubPublic = onSnapshot(
    publicQuery,
    (snapshot) => {
      publicList = snapshot.docs.map((docSnap) => mapDoc(docSnap.id, docSnap.data()));
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tickets');
    }
  );

  const unsubOwn = onSnapshot(
    ownQuery,
    (snapshot) => {
      ownList = snapshot.docs.map((docSnap) => mapDoc(docSnap.id, docSnap.data()));
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tickets');
    }
  );

  return () => {
    unsubPublic();
    unsubOwn();
  };
}

export async function createFirestoreTicket(
  uid: string,
  city: CityName,
  ticket: CivicTicket
): Promise<void> {
  const safeId = sanitizeSafeId(ticket.id);
  const path = `tickets/${safeId}`;
  const safeImg = boundedImageUrl(ticket.imageUrl);
  try {
    await setDoc(doc(db, 'tickets', safeId), {
      ownerId: uid,
      ticketCode: ticket.ticketCode.slice(0, 24),
      title: ticket.title.slice(0, 140),
      subtitle: ticket.subtitle.slice(0, 200),
      category: ticket.category,
      city: normalizeCity(city),
      ward: ticket.ward.slice(0, 100),
      ...(ticket.location ? { location: ticket.location.slice(0, 200) } : {}),
      ...(ticket.locationUrl ? { locationUrl: ticket.locationUrl.slice(0, 500) } : {}),
      ...(safeImg ? { imageUrl: safeImg } : {}),
      distance: (ticket.distance || '0.4 km').slice(0, 32),
      department: ticket.department.slice(0, 80),
      dateLabel: (ticket.dateLabel || 'Just now').slice(0, 32),
      aiConfidence: Math.min(100, Math.max(0, Math.round(ticket.aiConfidence))),
      citizenId: ticket.citizenId.slice(0, 32),
      assignee: (ticket.assignee || 'Riya').slice(0, 64),
      status: 'Submitted',
      severity: ticket.severity,
      progressPercent: Math.min(100, Math.max(0, Number(ticket.progressPercent ?? 25))),
      anonymous: Boolean(ticket.anonymous),
      visibility: ticket.anonymous ? 'private' : 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createFirestoreFeedPost(uid: string, post: FeedPost): Promise<void> {
  const safeId = sanitizeSafeId(post.id);
  const path = `feedPosts/${safeId}`;
  const safeImg = boundedImageUrl(post.imageUrl);
  try {
    await setDoc(doc(db, 'feedPosts', safeId), {
      ownerId: uid,
      author: (post.author || 'Citizen').slice(0, 80),
      ...(post.authorBadge ? { authorBadge: post.authorBadge.slice(0, 32) } : {}),
      ...(post.authorRole ? { authorRole: post.authorRole.slice(0, 60) } : {}),
      anonymous: Boolean(post.anonymous),
      ward: (post.ward || 'Sector 4, City Center').slice(0, 100),
      location: (post.location || 'City Center').slice(0, 200),
      ...(post.locationUrl ? { locationUrl: post.locationUrl.slice(0, 500) } : {}),
      timeAgo: (post.timeAgo || 'Just now').slice(0, 40),
      statusLabel: (post.statusLabel || 'AI Verified').slice(0, 60),
      statusTone:
        post.statusTone === 'secondary' || post.statusTone === 'tertiary'
          ? post.statusTone
          : 'primary',
      category: post.category,
      description: (post.description || 'Civic hazard report').slice(0, 600),
      ...(safeImg ? { imageUrl: safeImg } : {}),
      ...(post.aiOverlayText ? { aiOverlayText: post.aiOverlayText.slice(0, 120) } : {}),
      ...(post.pinLabel ? { pinLabel: post.pinLabel.slice(0, 140) } : {}),
      ...(post.departmentLabel ? { departmentLabel: post.departmentLabel.slice(0, 100) } : {}),
      upvotes: Math.max(0, Math.round(post.upvotes || 1)),
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createFirestoreAnonymousReport(
  uid: string | null,
  city: CityName,
  ticket: CivicTicket,
  post: FeedPost
): Promise<void> {
  const effectiveOwner = uid || 'guest';
  const safeTicketId = sanitizeSafeId(ticket.id);
  const safePostId = sanitizeSafeId(post.id);
  const safeImg = boundedImageUrl(ticket.imageUrl || post.imageUrl);

  try {
    await setDoc(doc(db, 'tickets', safeTicketId), {
      ownerId: effectiveOwner,
      ticketCode: ticket.ticketCode.slice(0, 24),
      title: ticket.title.slice(0, 140),
      subtitle: ticket.subtitle.slice(0, 200),
      category: ticket.category,
      city: normalizeCity(city),
      ward: (ticket.ward || 'Ward 1').slice(0, 100),
      ...(ticket.location ? { location: ticket.location.slice(0, 200) } : {}),
      ...(ticket.locationUrl ? { locationUrl: ticket.locationUrl.slice(0, 500) } : {}),
      ...(safeImg ? { imageUrl: safeImg } : {}),
      distance: (ticket.distance || 'Fuzzy 1km').slice(0, 32),
      department: ticket.department.slice(0, 80),
      dateLabel: (ticket.dateLabel || 'Just now').slice(0, 32),
      aiConfidence: Math.min(100, Math.max(0, Math.round(ticket.aiConfidence))),
      citizenId: 'Anonymous',
      assignee: (ticket.assignee || 'Riya').slice(0, 64),
      status: 'Submitted',
      severity: ticket.severity,
      progressPercent: 25,
      anonymous: true,
      visibility: 'private',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tickets/${safeTicketId}`);
  }

  try {
    await setDoc(doc(db, 'feedPosts', safePostId), {
      ownerId: effectiveOwner,
      author: 'Anonymous Citizen',
      authorBadge: 'Zero-Trace',
      authorRole: 'Anonymous Report',
      anonymous: true,
      ward: (post.ward || 'Ward 1').slice(0, 100),
      location: (post.location || 'City Center').slice(0, 200),
      ...(post.locationUrl ? { locationUrl: post.locationUrl.slice(0, 500) } : {}),
      timeAgo: 'Just now',
      statusLabel: (post.statusLabel || 'Anonymous · AI Routed').slice(0, 60),
      statusTone: 'secondary',
      category: post.category,
      description: (post.description || 'Anonymous civic hazard report').slice(0, 600),
      ...(safeImg ? { imageUrl: safeImg } : {}),
      ...(post.aiOverlayText ? { aiOverlayText: post.aiOverlayText.slice(0, 120) } : {}),
      ...(post.pinLabel ? { pinLabel: post.pinLabel.slice(0, 140) } : {}),
      ...(post.departmentLabel ? { departmentLabel: post.departmentLabel.slice(0, 100) } : {}),
      upvotes: 1,
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `feedPosts/${safePostId}`);
  }
}

export async function updateFirestoreTicketStatus(
  ticketId: string,
  status: TicketStatus
): Promise<void> {
  const safeId = sanitizeSafeId(ticketId);
  const path = `tickets/${safeId}`;
  const progressPercent =
    status === 'Resolved' ? 100 : status === 'In Progress' || status === 'Dispatched' ? 75 : 25;
  try {
    await updateDoc(doc(db, 'tickets', safeId), {
      status,
      progressPercent,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeFirestorePledges(
  onPledges: (pledges: CivicPledge[]) => void
): Unsubscribe {
  const q = query(collection(db, 'pledges'), where('visibility', '==', 'public'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CivicPledge[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId || ''),
          authorName: String(d.authorName || 'Citizen'),
          citizenId: String(d.citizenId || '#4092'),
          city: normalizeCity(typeof d.city === 'string' ? d.city : 'Mumbai'),
          ward: String(d.ward || 'Sector 4'),
          pledgeTitle: String(d.pledgeTitle || 'Our City, Our Responsibility'),
          commitment: String(d.commitment || ''),
          createdAtLabel: 'Firestore Synced',
        };
      });
      onPledges(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'pledges');
    }
  );
}

export async function createFirestorePledge(payload: {
  uid: string;
  authorName: string;
  citizenId: string;
  city: CityName;
  ward: string;
  pledgeTitle: string;
  commitment: string;
}): Promise<void> {
  const pledgeId = `plg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `pledges/${pledgeId}`;
  try {
    await setDoc(doc(db, 'pledges', pledgeId), {
      ownerId: payload.uid,
      authorName: payload.authorName.trim().slice(0, 80) || 'Citizen',
      citizenId: payload.citizenId.slice(0, 24) || '#4092',
      city: normalizeCity(payload.city),
      ward: payload.ward.trim().slice(0, 100) || 'Sector 4',
      pledgeTitle: payload.pledgeTitle.trim().slice(0, 120),
      commitment: payload.commitment.trim().slice(0, 240),
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFirestorePledge(pledgeId: string): Promise<void> {
  const safeId = sanitizeSafeId(pledgeId);
  const path = `pledges/${safeId}`;
  try {
    await deleteDoc(doc(db, 'pledges', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterDataToFirestore(adminUid: string): Promise<{ created: number }> {
  let created = 0;

  // 1. Seed siteConfig/landing if missing
  const configRef = doc(db, 'siteConfig', 'landing');
  const configSnap = await getDoc(configRef).catch(() => null);
  if (!configSnap || !configSnap.exists()) {
    await setDoc(configRef, {
      ...DEFAULT_SITE_CONFIG,
      visibility: 'public',
      updatedAt: serverTimestamp(),
    });
    created += 1;
  }

  // 2. Seed initial jurisdictions if missing
  for (const jur of INITIAL_JURISDICTIONS) {
    const jurId = sanitizeSafeId(jur.id);
    const jurRef = doc(db, 'jurisdictions', jurId);
    const snap = await getDoc(jurRef).catch(() => null);
    if (!snap || !snap.exists()) {
      await setDoc(jurRef, {
        zoneName: jur.zoneName,
        deskName: jur.deskName,
        activeReports: jur.activeReports,
        status: jur.status,
        icon: jur.icon,
        city: jur.city,
        visibility: 'public',
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  // 3. Seed initial feedPosts if missing
  for (const post of INITIAL_FEED_POSTS) {
    const postId = sanitizeSafeId(post.id);
    const postRef = doc(db, 'feedPosts', postId);
    const snap = await getDoc(postRef).catch(() => null);
    if (!snap || !snap.exists()) {
      const safeImg = boundedImageUrl(post.imageUrl);
      const safeTone: 'primary' | 'secondary' | 'tertiary' =
        post.statusTone === 'secondary' || post.statusTone === 'tertiary'
          ? post.statusTone
          : 'primary';
      await setDoc(postRef, {
        ownerId: adminUid,
        author: post.author.slice(0, 80),
        ...(post.authorBadge ? { authorBadge: post.authorBadge.slice(0, 32) } : {}),
        ...(post.authorRole ? { authorRole: post.authorRole.slice(0, 60) } : {}),
        anonymous: Boolean(post.anonymous),
        ward: (post.ward || 'Sector 4, City Center').slice(0, 100),
        location: post.location.slice(0, 200),
        ...(post.locationUrl ? { locationUrl: post.locationUrl.slice(0, 500) } : {}),
        timeAgo: post.timeAgo.slice(0, 40),
        statusLabel: post.statusLabel.slice(0, 60),
        statusTone: safeTone,
        category: post.category,
        description: post.description.slice(0, 600),
        ...(safeImg ? { imageUrl: safeImg } : {}),
        ...(post.aiOverlayText ? { aiOverlayText: post.aiOverlayText.slice(0, 120) } : {}),
        ...(post.pinLabel ? { pinLabel: post.pinLabel.slice(0, 140) } : {}),
        ...(post.departmentLabel ? { departmentLabel: post.departmentLabel.slice(0, 100) } : {}),
        upvotes: post.upvotes,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  // 4. Seed initial tickets if missing
  for (const ticket of INITIAL_TICKETS) {
    const ticketId = sanitizeSafeId(ticket.id);
    const ticketRef = doc(db, 'tickets', ticketId);
    const snap = await getDoc(ticketRef).catch(() => null);
    if (!snap || !snap.exists()) {
      const safeImg = boundedImageUrl(ticket.imageUrl);
      await setDoc(ticketRef, {
        ownerId: adminUid,
        ticketCode: ticket.ticketCode.slice(0, 24),
        title: ticket.title.slice(0, 140),
        subtitle: ticket.subtitle.slice(0, 200),
        category: ticket.category,
        city: 'Mumbai',
        ward: ticket.ward.slice(0, 100),
        ...(ticket.location ? { location: ticket.location.slice(0, 200) } : {}),
        ...(ticket.locationUrl ? { locationUrl: ticket.locationUrl.slice(0, 500) } : {}),
        ...(safeImg ? { imageUrl: safeImg } : {}),
        distance: ticket.distance.slice(0, 32),
        department: ticket.department.slice(0, 80),
        dateLabel: ticket.dateLabel.slice(0, 32),
        aiConfidence: ticket.aiConfidence,
        citizenId: ticket.citizenId.slice(0, 32),
        assignee: ticket.assignee.slice(0, 64),
        status: 'Submitted',
        severity: ticket.severity,
        progressPercent: ticket.progressPercent ?? 25,
        anonymous: Boolean(ticket.anonymous),
        visibility: ticket.anonymous ? 'private' : 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  // 5. Seed starter "Our City, Our Responsibility" pledges if missing
  const starterPledges = [
    {
      id: 'plg-seed-1',
      authorName: 'Rahul Sharma',
      citizenId: '#4092',
      city: 'Mumbai',
      ward: 'Sector 4, City Center',
      pledgeTitle: 'Zero Waste Storm Drains',
      commitment: 'Keep Sector 4 catch basins free of plastic packaging and report blockages early.',
    },
    {
      id: 'plg-seed-2',
      authorName: 'Priya Nair',
      citizenId: '#3180',
      city: 'Mumbai',
      ward: 'Ward 1 · Main Street',
      pledgeTitle: 'Water Leak Quick Watch',
      commitment: 'Report pressurized pipe leaks within 10 minutes with a GPS pin and photo.',
    },
  ];
  for (const plg of starterPledges) {
    const plgRef = doc(db, 'pledges', plg.id);
    const snap = await getDoc(plgRef).catch(() => null);
    if (!snap || !snap.exists()) {
      await setDoc(plgRef, {
        ownerId: adminUid,
        authorName: plg.authorName,
        citizenId: plg.citizenId,
        city: plg.city,
        ward: plg.ward,
        pledgeTitle: plg.pledgeTitle,
        commitment: plg.commitment,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  // 6. Seed starter Volunteer Hub messages if missing
  for (const msg of INITIAL_VOLUNTEER_MESSAGES) {
    const msgId = sanitizeSafeId(msg.id);
    const msgRef = doc(db, 'volunteerMessages', msgId);
    const snap = await getDoc(msgRef).catch(() => null);
    if (!snap || !snap.exists()) {
      await setDoc(msgRef, {
        ownerId: adminUid,
        author: msg.author.slice(0, 80),
        citizenId: msg.citizenId.slice(0, 24),
        role: msg.role === 'admin' ? 'admin' : 'citizen',
        city: normalizeCity(msg.city),
        ward: msg.ward.slice(0, 100),
        topic: normalizeTopic(msg.topic),
        text: msg.text.slice(0, 800),
        upvotes: Math.max(0, Math.round(msg.upvotes || 0)),
        timeAgo: msg.timeAgo.slice(0, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  return { created };
}

const VALID_VOLUNTEER_TOPICS: readonly VolunteerTopic[] = [
  'Idea',
  'Opinion',
  'Volunteer Help',
  'Problem Discussion',
];

function normalizeTopic(topic?: string): VolunteerTopic {
  return VALID_VOLUNTEER_TOPICS.includes(topic as VolunteerTopic)
    ? (topic as VolunteerTopic)
    : 'Idea';
}

export function subscribeFirestoreVolunteerMessages(
  onMessages: (messages: VolunteerMessage[]) => void
): Unsubscribe {
  const q = query(collection(db, 'volunteerMessages'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: VolunteerMessage[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: typeof d.ownerId === 'string' ? d.ownerId : undefined,
          author: String(d.author || 'Citizen'),
          citizenId: String(d.citizenId || '#4092'),
          role: d.role === 'admin' ? 'admin' : 'citizen',
          city: normalizeCity(typeof d.city === 'string' ? d.city : 'Mumbai'),
          ward: String(d.ward || 'Sector 4, City Center'),
          topic: normalizeTopic(typeof d.topic === 'string' ? d.topic : undefined),
          text: String(d.text || ''),
          upvotes: typeof d.upvotes === 'number' ? d.upvotes : 0,
          timeAgo: String(d.timeAgo || 'Just now'),
        };
      });
      onMessages(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'volunteerMessages');
    }
  );
}

export async function createFirestoreVolunteerMessage(
  uid: string,
  message: VolunteerMessage
): Promise<void> {
  const safeId = sanitizeSafeId(message.id);
  const path = `volunteerMessages/${safeId}`;
  try {
    await setDoc(doc(db, 'volunteerMessages', safeId), {
      ownerId: uid,
      author: message.author.trim().slice(0, 80) || 'Citizen',
      citizenId: message.citizenId.slice(0, 24) || '#4092',
      role: message.role === 'admin' ? 'admin' : 'citizen',
      city: normalizeCity(message.city),
      ward: message.ward.trim().slice(0, 100) || 'Sector 4, City Center',
      topic: normalizeTopic(message.topic),
      text: message.text.trim().slice(0, 800),
      upvotes: Math.max(0, Math.round(message.upvotes || 0)),
      timeAgo: message.timeAgo.slice(0, 40) || 'Just now',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upvoteFirestoreVolunteerMessage(
  messageId: string,
  nextUpvotes: number
): Promise<void> {
  const safeId = sanitizeSafeId(messageId);
  const path = `volunteerMessages/${safeId}`;
  try {
    const ref = doc(db, 'volunteerMessages', safeId);
    const snap = await getDoc(ref).catch(() => null);
    if (!snap || !snap.exists()) {
      return;
    }
    await updateDoc(ref, {
      upvotes: Math.max(0, Math.round(nextUpvotes)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFirestoreVolunteerMessage(messageId: string): Promise<void> {
  const safeId = sanitizeSafeId(messageId);
  const path = `volunteerMessages/${safeId}`;
  try {
    await deleteDoc(doc(db, 'volunteerMessages', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeFirestoreNotifications(
  onNotifications: (items: NotificationItem[]) => void
): Unsubscribe {
  const q = query(collection(db, 'notifications'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: NotificationItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const cat =
          d.category === 'Potholes' || d.category === 'Fires' ? d.category : 'Water';
        const tone =
          d.tone === 'secondary' || d.tone === 'error' ? d.tone : 'primary';
        return {
          id: docSnap.id,
          title: String(d.title || 'Civic Update'),
          location: String(d.location || 'Sector 4, City Center'),
          category: cat,
          timeAgo: String(d.timeAgo || 'Just now'),
          icon: String(d.icon || 'check_circle'),
          tone,
          badgeLeft: String(d.badgeLeft || 'Resolved'),
          ...(typeof d.badgeRight === 'string' && d.badgeRight
            ? { badgeRight: d.badgeRight }
            : {}),
          unread: Boolean(d.unread),
          targetScreen: d.targetScreen === 'live-map' ? 'live-map' : 'status',
          ...(typeof d.ticketId === 'string' ? { ticketId: d.ticketId } : {}),
          ...(typeof d.ticketCode === 'string' ? { ticketCode: d.ticketCode } : {}),
          ...(typeof d.targetCitizenId === 'string'
            ? { targetCitizenId: d.targetCitizenId }
            : {}),
          feedbackSubmitted: Boolean(d.feedbackSubmitted),
        };
      });
      onNotifications(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  );
}

export async function createFirestoreNotification(
  uid: string,
  item: NotificationItem
): Promise<void> {
  const safeId = sanitizeSafeId(item.id);
  const path = `notifications/${safeId}`;
  try {
    await setDoc(doc(db, 'notifications', safeId), {
      ownerId: uid,
      title: item.title.trim().slice(0, 160),
      location: item.location.trim().slice(0, 180),
      category: item.category,
      timeAgo: item.timeAgo.slice(0, 40) || 'Just now',
      icon: item.icon.slice(0, 40) || 'check_circle',
      tone: item.tone,
      badgeLeft: item.badgeLeft.slice(0, 40),
      ...(item.badgeRight ? { badgeRight: item.badgeRight.slice(0, 40) } : {}),
      unread: Boolean(item.unread),
      targetScreen: item.targetScreen,
      ...(item.ticketId ? { ticketId: item.ticketId.slice(0, 128) } : {}),
      ...(item.ticketCode ? { ticketCode: item.ticketCode.slice(0, 24) } : {}),
      ...(item.targetCitizenId
        ? { targetCitizenId: item.targetCitizenId.slice(0, 32) }
        : {}),
      feedbackSubmitted: Boolean(item.feedbackSubmitted),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreNotificationState(
  notificationId: string,
  updates: { unread?: boolean; feedbackSubmitted?: boolean }
): Promise<void> {
  const safeId = sanitizeSafeId(notificationId);
  const path = `notifications/${safeId}`;
  try {
    const ref = doc(db, 'notifications', safeId);
    const snap = await getDoc(ref).catch(() => null);
    if (!snap || !snap.exists()) {
      return;
    }
    await updateDoc(ref, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeFirestoreTicketFeedback(
  onFeedback: (items: TicketFeedback[]) => void
): Unsubscribe {
  const q = query(collection(db, 'ticketFeedback'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: TicketFeedback[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ticketId: String(d.ticketId || ''),
          ticketCode: String(d.ticketCode || ''),
          ticketTitle: String(d.ticketTitle || ''),
          citizenId: String(d.citizenId || '#4092'),
          authorName: String(d.authorName || 'Citizen'),
          rating: typeof d.rating === 'number' ? d.rating : 5,
          tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
          comment: String(d.comment || ''),
          createdAtLabel: String(d.createdAtLabel || 'Just now'),
        };
      });
      onFeedback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'ticketFeedback');
    }
  );
}

export async function createFirestoreTicketFeedback(
  uid: string,
  feedback: TicketFeedback
): Promise<void> {
  const safeId = sanitizeSafeId(feedback.id);
  const path = `ticketFeedback/${safeId}`;
  try {
    await setDoc(doc(db, 'ticketFeedback', safeId), {
      ownerId: uid,
      ticketId: feedback.ticketId.slice(0, 128),
      ticketCode: feedback.ticketCode.slice(0, 24),
      ticketTitle: feedback.ticketTitle.slice(0, 160),
      citizenId: feedback.citizenId.slice(0, 32),
      authorName: feedback.authorName.trim().slice(0, 80) || 'Citizen',
      rating: Math.min(5, Math.max(1, Math.round(feedback.rating))),
      tags: feedback.tags.slice(0, 8).map((t) => t.slice(0, 40)),
      comment: feedback.comment.trim().slice(0, 600),
      createdAtLabel: feedback.createdAtLabel.slice(0, 40) || 'Just now',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
