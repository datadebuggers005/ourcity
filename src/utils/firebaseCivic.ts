import { signInWithPopup, signOut, type User } from 'firebase/auth';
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
import { STITCH_ASSETS } from '../data/civicData';
import type {
  CityName,
  CivicTicket,
  IssueCategory,
  SeverityLevel,
  TicketStatus,
  UserRole,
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

const VALID_CITIES: readonly CityName[] = ['Mumbai', 'Pune', 'New Delhi', 'Bengaluru'];

function normalizeCity(city?: string): CityName {
  return VALID_CITIES.includes(city as CityName) ? (city as CityName) : 'Mumbai';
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
    'Citizen'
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
    if (!privSnap.exists()) {
      await setDoc(privateDocRef, {
        uid: fbUser.uid,
        email: emailVal,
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

export function subscribeFirestoreTickets(
  uid: string,
  onTickets: (tickets: CivicTicket[]) => void
): Unsubscribe {
  const publicQuery = query(collection(db, 'tickets'), where('visibility', '==', 'public'));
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

  const mapDoc = (id: string, d: Record<string, unknown>): CivicTicket => ({
    id,
    ticketCode: String(d.ticketCode || 'OC-8100'),
    title: String(d.title || 'Civic Report'),
    subtitle: String(d.subtitle || 'Sector 4, City Center'),
    category: (d.category as IssueCategory) || 'Water',
    ward: String(d.ward || 'Ward 1'),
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
  const safeId = ticket.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `tickets/${safeId}`;
  try {
    await setDoc(doc(db, 'tickets', safeId), {
      ownerId: uid,
      ticketCode: ticket.ticketCode.slice(0, 24),
      title: ticket.title.slice(0, 140),
      subtitle: ticket.subtitle.slice(0, 200),
      category: ticket.category,
      city: normalizeCity(city),
      ward: ticket.ward.slice(0, 100),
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

export async function updateFirestoreTicketStatus(
  ticketId: string,
  status: TicketStatus
): Promise<void> {
  const safeId = ticketId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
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
  const safeId = pledgeId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `pledges/${safeId}`;
  try {
    await deleteDoc(doc(db, 'pledges', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
