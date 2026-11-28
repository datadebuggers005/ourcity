/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CityName,
  CivicTicket,
  FeedPost,
  IssueCategory,
  Jurisdiction,
  MapIncident,
  NavScreen,
  NotificationItem,
  PriorityLogItem,
  SeverityLevel,
  TicketStatus,
  UserProfile,
  UserRole,
} from './types/civic';
import {
  EARLIER_NOTIFICATIONS,
  INITIAL_FEED_POSTS,
  INITIAL_JURISDICTIONS,
  INITIAL_MAP_INCIDENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRIORITY_LOG,
  INITIAL_TICKETS,
  INITIAL_USER_PROFILE,
  STITCH_ASSETS,
} from './data/civicData';
import { AppShell } from './components/AppShell';
import { Icon } from './components/Icon';
import {
  clearLocalAuthSession,
  getLocalAuthSession,
  getLocalFeedPosts,
  getLocalTickets,
  safeJsonFetch,
  saveLocalAuthSession,
  saveLocalFeedPost,
  saveLocalTicket,
  updateLocalTicketStatus,
} from './utils/apiClient';
import { hydrateTicketsWithImages, saveTicketImagePreview } from './utils/imageHelper';
import { auth } from './firebase';
import {
  createFirestoreAnonymousReport,
  createFirestoreFeedPost,
  createFirestorePledge,
  createFirestoreTicket,
  DEFAULT_SITE_CONFIG,
  deleteFirestorePledge,
  seedStarterDataToFirestore,
  signInWithGoogleCivic,
  signOutFirebaseCivic,
  subscribeFirestoreJurisdictions,
  subscribeFirestorePledges,
  subscribeFirestorePublicFeedPosts,
  subscribeFirestoreSiteConfig,
  subscribeFirestoreTickets,
  syncFirebaseUserProfile,
  updateFirestoreTicketStatus,
  updateFirestoreUserProfile,
  type CivicPledge,
  type SiteConfigData,
} from './utils/firebaseCivic';
import { LandingScreen } from './screens/LandingScreen';
import { FeedScreen } from './screens/FeedScreen';
import { LiveMapScreen } from './screens/LiveMapScreen';
import { ReportAndAnalyzerScreen } from './screens/ReportAndAnalyzerScreen';
import { StatusScreen } from './screens/StatusScreen';
import { AnonymousSosScreen } from './screens/AnonymousSosScreen';
import { AdminConsoleScreen } from './screens/AdminConsoleScreen';
import { CitiesHubScreen } from './screens/CitiesHubScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import {
  LoginScreen,
  OnboardingScreen,
  RegisterScreen,
} from './screens/OnboardingAndAuthScreens';

const PUBLIC_SCREENS: readonly NavScreen[] = [
  'landing',
  'onboarding',
  'sos-dispatcher',
  'login',
  'register',
];

export default function App() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>('landing');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [posts, setPosts] = useState<FeedPost[]>(() => {
    const saved = getLocalFeedPosts();
    const seen = new Set(saved.map((p) => p.id));
    return [...saved, ...INITIAL_FEED_POSTS.filter((p) => !seen.has(p.id))];
  });
  const [priorityLog, setPriorityLog] = useState<PriorityLogItem[]>(INITIAL_PRIORITY_LOG);
  const [mapIncidents, setMapIncidents] = useState<MapIncident[]>(INITIAL_MAP_INCIDENTS);
  const [tickets, setTickets] = useState<CivicTicket[]>(() =>
    hydrateTicketsWithImages(INITIAL_TICKETS)
  );
  const [jurisdictions, setJurisdictions] = useState<Jurisdiction[]>(INITIAL_JURISDICTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [hasLoadedEarlier, setHasLoadedEarlier] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [firebaseUserUid, setFirebaseUserUid] = useState<string | null>(null);
  const [pledges, setPledges] = useState<CivicPledge[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfigData>(DEFAULT_SITE_CONFIG);

  const isAuthenticated = Boolean(authToken || firebaseUserUid);
  const isAdmin = isAuthenticated && user.role === 'admin';

  useEffect(() => {
    const savedSession = getLocalAuthSession();
    if (savedSession) {
      setAuthToken(savedSession.token);
      setUser((prev) => ({
        ...prev,
        name: savedSession.user.name,
        role: savedSession.user.role,
        city: savedSession.user.city,
        ward: savedSession.user.ward,
        citizenId: savedSession.user.citizenId,
      }));
    }
  }, []);

  // Public real-time Firestore listeners (live config, feedPosts, pledges, jurisdictions)
  useEffect(() => {
    const unsubConfig = subscribeFirestoreSiteConfig((cfg) => {
      setSiteConfig(cfg);
    });
    const unsubPosts = subscribeFirestorePublicFeedPosts((cloudPosts) => {
      setPosts((prev) => {
        const byId = new Map<string, FeedPost>();
        for (const item of [...cloudPosts, ...prev]) {
          byId.set(item.id, item);
        }
        return Array.from(byId.values());
      });
    });
    const unsubPledges = subscribeFirestorePledges((items) => {
      setPledges(items);
    });
    const unsubJurisdictions = subscribeFirestoreJurisdictions((cloudJurs) => {
      setJurisdictions(cloudJurs);
    });

    return () => {
      unsubConfig();
      unsubPosts();
      unsubPledges();
      unsubJurisdictions();
    };
  }, []);

  useEffect(() => {
    let unsubTickets: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseReady(true);
      unsubTickets?.();

      if (!fbUser) {
        setFirebaseUserUid(null);
        unsubTickets = subscribeFirestoreTickets(null, false, (cloudTickets) => {
          if (cloudTickets.length === 0) return;
          setTickets((prev) => {
            const byId = new Map<string, CivicTicket>();
            for (const item of [...cloudTickets, ...prev]) {
              byId.set(item.id, item);
            }
            return hydrateTicketsWithImages(Array.from(byId.values()));
          });
        });
        return;
      }

      setFirebaseUserUid(fbUser.uid);
      let isAdminUser = false;
      try {
        const synced = await syncFirebaseUserProfile(fbUser, user.city, user.ward);
        isAdminUser = synced.role === 'admin';
        setUser((prev) => ({
          ...prev,
          name: synced.name,
          city: synced.city,
          ward: synced.ward,
          citizenId: synced.citizenId,
          role: synced.role,
          points: synced.points,
          complaintsCount: synced.complaintsCount,
          badgesCount: synced.badgesCount,
        }));
        if (isAdminUser) {
          void seedStarterDataToFirestore(fbUser.uid).catch(() => {
            // Non-blocking starter seed
          });
        }
      } catch {
        // ErrorBoundary / logger captures structured error if rules fail
      }

      unsubTickets = subscribeFirestoreTickets(fbUser.uid, isAdminUser, (cloudTickets) => {
        if (cloudTickets.length === 0) return;
        setTickets((prev) => {
          const byId = new Map<string, CivicTicket>();
          for (const item of [...cloudTickets, ...prev]) {
            byId.set(item.id, item);
          }
          return hydrateTicketsWithImages(Array.from(byId.values()));
        });
      });
    });

    return () => {
      unsubAuth();
      unsubTickets?.();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const localSaved = hydrateTicketsWithImages(getLocalTickets());
    if (localSaved.length > 0) {
      setTickets((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const freshLocal = localSaved.filter((t) => !existingIds.has(t.id));
        return freshLocal.length ? hydrateTicketsWithImages([...freshLocal, ...prev]) : prev;
      });
    }

    safeJsonFetch<{ tickets?: CivicTicket[] }>('/api/tickets').then((resp) => {
      if (!active || !resp.ok || !resp.data?.tickets?.length) return;
      setTickets((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const fresh = resp.data!.tickets!.filter((t) => !existingIds.has(t.id));
        return fresh.length ? hydrateTicketsWithImages([...fresh, ...prev]) : prev;
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const handleNavigate = useCallback(
    (screen: NavScreen) => {
      if (!isAuthenticated && !PUBLIC_SCREENS.includes(screen)) {
        setActiveScreen('login');
        showToast('Please sign in or create an account to access the portal.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (screen === 'admin-console' && !isAdmin) {
        setActiveScreen('feed');
        showToast('Only verified Admin accounts can inspect all municipal reports.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setActiveScreen(screen);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isAuthenticated, isAdmin, showToast]
  );

  const handleSignOut = useCallback(() => {
    void signOutFirebaseCivic();
    clearLocalAuthSession();
    setAuthToken(null);
    setFirebaseUserUid(null);
    setPledges([]);
    setUser(INITIAL_USER_PROFILE);
    setActiveScreen('landing');
    showToast('Signed out safely.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [showToast]);

  const handleCityChange = useCallback(
    (city: CityName) => {
      setUser((prev) => ({ ...prev, city }));
      if (firebaseUserUid) {
        void updateFirestoreUserProfile(firebaseUserUid, { city });
      }
      showToast(`Switched civic jurisdiction to ${city}`);
    },
    [firebaseUserUid, showToast]
  );

  const handleUpvotePost = useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const liked = !post.liked;
        return {
          ...post,
          liked,
          upvotes: liked ? post.upvotes + 1 : Math.max(0, post.upvotes - 1),
        };
      })
    );
  }, []);

  const handleAddComment = useCallback(
    (postId: string, text: string) => {
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          return {
            ...post,
            comments: [
              ...post.comments,
              {
                id: `c-${Date.now()}`,
                author: user.name,
                timeAgo: 'Just now',
                text,
              },
            ],
          };
        })
      );
    },
    [user.name]
  );

  const handleUpvotePriority = useCallback((logId: string) => {
    setPriorityLog((prev) =>
      prev.map((item) => {
        if (item.id !== logId) return item;
        const upvoted = !item.upvoted;
        return {
          ...item,
          upvoted,
          upvotes: upvoted ? item.upvotes + 1 : Math.max(0, item.upvotes - 1),
        };
      })
    );
  }, []);

  const handleSubmitComplaint = useCallback(
    (payload: {
      category: IssueCategory;
      ward?: string;
      location: string;
      locationUrl?: string;
      severity: SeverityLevel;
      description: string;
      aiConfidence: number;
      imageUrl?: string;
      imageMeta?: string;
      department?: string;
    }) => {
      const codeNum = 8069 + tickets.length;
      const ticketCode = `OC-${codeNum}`;
      const dept =
        payload.department ||
        (payload.category === 'Water'
          ? 'Water Department'
          : payload.category === 'Fires'
            ? 'Municipal Fire Services'
            : payload.category === 'Lighting' || payload.category === 'Electricity'
              ? 'Grid & Streetlighting'
              : payload.category === 'Waste'
                ? 'Sanitation Squad'
                : 'Roads & Infrastructure');
      const resolvedWard = payload.ward || 'Ward 1';

      const newTicket: CivicTicket = {
        id: `t-${Date.now()}`,
        ticketCode,
        title: `${payload.category} Hazard · ${payload.location}`,
        subtitle: `${resolvedWard} · ${payload.location}`,
        category: payload.category,
        ward: resolvedWard,
        location: payload.location,
        locationUrl: payload.locationUrl,
        distance: '0.4 km',
        department: dept,
        dateLabel: 'Just now',
        aiConfidence: payload.aiConfidence,
        citizenId: `Citizen ${user.citizenId}`,
        assignee: 'Riya',
        assigneeAvatar: STITCH_ASSETS.riyaBadgeAvatar,
        status: 'Submitted',
        severity: payload.severity,
        progressPercent: 25,
        imageUrl: payload.imageUrl,
        imageMeta: payload.imageMeta,
        timeline: [
          {
            label: `Routed to ${dept}`,
            timestamp: 'Just now',
            tone: 'primary',
          },
          {
            label: `AI Photo Analyzer verified (${payload.aiConfidence}%)`,
            timestamp: 'Just now',
            tone: 'tertiary',
          },
          {
            label: `Submitted by Citizen ${user.citizenId}`,
            timestamp: 'Just now',
            tone: 'outline',
          },
        ],
      };

      const mappedFeedCat: FeedPost['category'] =
        payload.category === 'Potholes' || payload.category === 'Road'
          ? 'Potholes'
          : payload.category === 'Fires' || payload.category === 'Electricity'
            ? 'Fires'
            : payload.category === 'Lighting'
              ? 'Lighting'
              : payload.category === 'Waste'
                ? 'Waste'
                : 'Water';

      const newPost: FeedPost = {
        id: `post-${Date.now()}`,
        author: user.name,
        authorBadge: user.citizenId,
        avatarUrl: user.avatarUrl,
        avatarVerifiedIcon: 'verified',
        ward: resolvedWard,
        location: payload.location,
        locationUrl: payload.locationUrl,
        timeAgo: 'Just now',
        statusLabel: payload.severity === 'Critical' ? 'Critical Dispatch' : 'AI Verified',
        statusTone: payload.severity === 'Critical' ? 'secondary' : 'primary',
        category: mappedFeedCat,
        description: payload.description,
        imageUrl:
          payload.imageUrl ||
          (mappedFeedCat === 'Potholes'
            ? STITCH_ASSETS.potholePhoto
            : mappedFeedCat === 'Fires'
              ? STITCH_ASSETS.transformerPhoto
              : STITCH_ASSETS.waterPipePhoto),
        imageAlt: `${payload.category} hazard reported at ${payload.location}`,
        aiOverlayIcon: 'auto_awesome',
        aiOverlayText: `AI Verified: ${payload.category} Hazard (${payload.aiConfidence}%)`,
        pinLabel: payload.location,
        upvotes: 1,
        liked: true,
        comments: [],
        departmentLabel: `Assigned: ${dept}`,
        departmentIcon: 'bolt',
      };

      const mapCategory: MapIncident['category'] =
        mappedFeedCat === 'Potholes'
          ? 'Potholes'
          : mappedFeedCat === 'Fires'
            ? 'Fires'
            : 'Water';

      const newMapIncident: MapIncident = {
        id: `map-${Date.now()}`,
        title: `${payload.category} · ${payload.location}`,
        subtitle: `${resolvedWard} · ${payload.severity} severity`,
        category: mapCategory,
        categoryBadge: `${payload.category} Report`,
        distance: '0.4 km away',
        aiConfidence: payload.aiConfidence,
        statusLabel: 'Submitted',
        footerLabel: 'Logged just now',
        footerIcon: 'schedule',
        pinTop: '36%',
        pinLeft: '58%',
        pinLabel: payload.location,
        tone: mapCategory === 'Fires' ? 'error' : mapCategory === 'Potholes' ? 'secondary' : 'primary',
        aiVerified: true,
      };

      saveTicketImagePreview(newTicket.id, newTicket.ticketCode, payload.imageUrl, {
        imageMeta: payload.imageMeta,
        location: payload.location,
        locationUrl: payload.locationUrl,
      });
      saveLocalFeedPost(newPost);
      setTickets((prev) => [newTicket, ...prev]);
      setPosts((prev) => [newPost, ...prev]);
      setMapIncidents((prev) => [newMapIncident, ...prev]);
      setUser((prev) => ({
        ...prev,
        complaintsCount: prev.complaintsCount + 1,
        points: prev.points + 25,
      }));
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          title: `Complaint ${ticketCode} Filed`,
          location: payload.location,
          category: mapCategory,
          timeAgo: 'Just now',
          icon: mapCategory === 'Fires' ? 'local_fire_department' : 'auto_awesome',
          tone: mapCategory === 'Fires' ? 'error' : mapCategory === 'Potholes' ? 'secondary' : 'primary',
          badgeLeft: 'AI Verified',
          unread: true,
          targetScreen: 'status',
        },
        ...prev,
      ]);

      saveLocalTicket(newTicket);
      if (firebaseUserUid) {
        void createFirestoreTicket(firebaseUserUid, user.city, newTicket);
        void createFirestoreFeedPost(firebaseUserUid, newPost);
        void updateFirestoreUserProfile(firebaseUserUid, {
          points: user.points + 25,
          complaintsCount: user.complaintsCount + 1,
        });
      }
      safeJsonFetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify(newTicket),
      });

      showToast(`Complaint ${ticketCode} routed to ${dept} (+25 Civic Points)`);
      handleNavigate('status');
    },
    [tickets.length, user, authToken, firebaseUserUid, showToast, handleNavigate]
  );

  const handleSubmitAnonymous = useCallback(
    (payload: {
      category: IssueCategory;
      ward: string;
      location: string;
      locationUrl?: string;
      description: string;
      attachmentsCount: number;
      imageUrl?: string;
      imageMeta?: string;
    }) => {
      const randomNum = Math.floor(1000 + (Date.now() % 8999));
      const ticketCode = `#ANON-${randomNum}`;
      const dept =
        payload.category === 'Water'
          ? 'Water & Hydraulic Works'
          : payload.category === 'Fires'
            ? 'Fire & Grid Safety Wing'
            : payload.category === 'Lighting'
              ? 'Grid & Streetlighting'
              : payload.category === 'Waste'
                ? 'Sanitation Squad'
                : 'Roads & Infrastructure';

      const newTicket: CivicTicket = {
        id: `anon-${Date.now()}`,
        ticketCode,
        title: `Anonymous ${payload.category} · ${payload.location}`,
        subtitle: `${payload.ward} · ${payload.location} (${payload.attachmentsCount} EXIF-wiped files)`,
        category: payload.category,
        ward: payload.ward,
        location: payload.location,
        locationUrl: payload.locationUrl,
        distance: 'Fuzzy 1km',
        department: dept,
        dateLabel: 'Just now',
        aiConfidence: 95,
        citizenId: 'Anonymous',
        assignee: 'Riya',
        assigneeAvatar: STITCH_ASSETS.riyaBadgeAvatar,
        status: 'Submitted',
        severity: 'High',
        progressPercent: 25,
        anonymous: true,
        imageUrl: payload.imageUrl,
        imageMeta: payload.imageMeta,
      };

      const mappedFeedCat: FeedPost['category'] =
        payload.category === 'Potholes' || payload.category === 'Road'
          ? 'Potholes'
          : payload.category === 'Fires' || payload.category === 'Electricity'
            ? 'Fires'
            : payload.category === 'Lighting'
              ? 'Lighting'
              : payload.category === 'Waste'
                ? 'Waste'
                : 'Water';

      const newAnonPost: FeedPost = {
        id: `post-anon-${Date.now()}`,
        author: 'Anonymous Citizen',
        authorBadge: 'Zero-Trace',
        authorRole: 'Anonymous Report',
        anonymous: true,
        avatarUrl: STITCH_ASSETS.logoShield,
        avatarVerifiedIcon: 'shield',
        ward: payload.ward,
        location: payload.location,
        locationUrl: payload.locationUrl,
        timeAgo: 'Just now',
        statusLabel: 'Anonymous · AI Routed',
        statusTone: 'secondary',
        category: mappedFeedCat,
        description: payload.description,
        imageUrl:
          payload.imageUrl ||
          (mappedFeedCat === 'Potholes'
            ? STITCH_ASSETS.potholePhoto
            : mappedFeedCat === 'Fires'
              ? STITCH_ASSETS.transformerPhoto
              : STITCH_ASSETS.waterPipePhoto),
        imageAlt: `Anonymous ${payload.category} report at ${payload.location}`,
        aiOverlayIcon: 'verified_user',
        aiOverlayText: `Anonymous EXIF-Wiped · ${dept}`,
        pinLabel: `${payload.ward} · ${payload.location}`,
        upvotes: 1,
        liked: false,
        comments: [],
        departmentLabel: `Assigned: ${dept}`,
        departmentIcon: 'shield_person',
      };

      saveTicketImagePreview(newTicket.id, newTicket.ticketCode, payload.imageUrl, {
        imageMeta: payload.imageMeta,
        location: payload.location,
        locationUrl: payload.locationUrl,
      });
      saveLocalTicket(newTicket);
      saveLocalFeedPost(newAnonPost);
      setTickets((prev) => [newTicket, ...prev]);
      setPosts((prev) => [newAnonPost, ...prev]);

      void createFirestoreAnonymousReport(firebaseUserUid, user.city, newTicket, newAnonPost).catch(
        () => {
          // Local storage fallback preserved if offline
        }
      );
      safeJsonFetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify(newTicket),
      });
      return ticketCode;
    },
    [user.city, authToken, firebaseUserUid]
  );

  const handleUpdateTicketStatus = useCallback(
    (ticketId: string, newStatus: TicketStatus) => {
      if (!isAdmin) {
        showToast('Only verified Admin accounts can update ticket dispatch statuses.');
        return;
      }
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: newStatus,
                progressPercent:
                  newStatus === 'Resolved'
                    ? 100
                    : newStatus === 'In Progress' || newStatus === 'Dispatched'
                      ? 75
                      : 25,
              }
            : t
        )
      );
      updateLocalTicketStatus(ticketId, newStatus);
      if (firebaseUserUid) {
        void updateFirestoreTicketStatus(ticketId, newStatus).catch(() => {
          // Local update preserved if ticket is a seeded demo item not in Firestore
        });
      }
      safeJsonFetch(`/api/tickets/${encodeURIComponent(ticketId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      showToast(`Ticket status updated to ${newStatus}`);
    },
    [isAdmin, authToken, firebaseUserUid, showToast]
  );

  const handleAddJurisdiction = useCallback((jur: Omit<Jurisdiction, 'id'>) => {
    setJurisdictions((prev) => [{ ...jur, id: `jur-${Date.now()}` }, ...prev]);
  }, []);

  const handleMarkNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const handleLoadEarlierNotifications = useCallback(() => {
    if (hasLoadedEarlier) return;
    setNotifications((prev) => [...prev, ...EARLIER_NOTIFICATIONS]);
    setHasLoadedEarlier(true);
  }, [hasLoadedEarlier]);

  const handleUpdateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      setUser((prev) => ({ ...prev, ...updates }));
      if (firebaseUserUid) {
        void updateFirestoreUserProfile(firebaseUserUid, {
          ...(updates.name !== undefined ? { displayName: updates.name } : {}),
          ...(updates.city !== undefined ? { city: updates.city } : {}),
          ...(updates.ward !== undefined ? { ward: updates.ward } : {}),
        });
      }
    },
    [firebaseUserUid]
  );

  const handleAuthSuccess = useCallback(
    (
      authUser: {
        name: string;
        email: string;
        role: UserProfile['role'];
        city: CityName;
        ward: string;
        citizenId: string;
      },
      token: string
    ) => {
      setAuthToken(token);
      setUser((prev) => ({
        ...prev,
        name: authUser.name,
        role: authUser.role,
        city: authUser.city,
        ward: authUser.ward,
        citizenId: authUser.citizenId,
      }));
      saveLocalAuthSession({
        user: {
          id: token,
          name: authUser.name,
          email: authUser.email,
          role: authUser.role,
          city: authUser.city,
          ward: authUser.ward,
          citizenId: authUser.citizenId,
        },
        token,
      });
    },
    []
  );

  const handleGoogleSignIn = useCallback(async (): Promise<UserRole | null> => {
    try {
      const { profile } = await signInWithGoogleCivic(user.city, user.ward);
      setUser((prev) => ({
        ...prev,
        name: profile.name,
        city: profile.city,
        ward: profile.ward,
        citizenId: profile.citizenId,
        role: profile.role,
        points: profile.points,
        complaintsCount: profile.complaintsCount,
        badgesCount: profile.badgesCount,
      }));
      showToast(
        `Signed in via Firebase as ${profile.name} (${profile.role === 'admin' ? 'Verified Admin' : profile.citizenId})`
      );
      return profile.role;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled or failed.';
      showToast(msg);
      return null;
    }
  }, [user.city, user.ward, showToast]);

  const handleGoogleSignInVoid = useCallback(async () => {
    await handleGoogleSignIn();
  }, [handleGoogleSignIn]);

  const handleAddPledge = useCallback(
    async (pledgeTitle: string, commitment: string) => {
      if (!firebaseUserUid) {
        showToast('Please sign in with Google first to save your civic pledge.');
        return;
      }
      await createFirestorePledge({
        uid: firebaseUserUid,
        authorName: user.name,
        citizenId: user.citizenId,
        city: user.city,
        ward: user.ward,
        pledgeTitle,
        commitment,
      });
      showToast('Civic pledge saved to Our City, Our Responsibility!');
    },
    [firebaseUserUid, user.name, user.citizenId, user.city, user.ward, showToast]
  );

  const handleDeletePledge = useCallback(
    async (pledgeId: string) => {
      await deleteFirestorePledge(pledgeId);
      showToast('Civic pledge removed.');
    },
    [showToast]
  );

  const handleSyncStarterData = useCallback(async () => {
    if (!firebaseUserUid) {
      showToast('Please sign in via Continue with Google first to sync Firestore.');
      return;
    }
    try {
      const { created } = await seedStarterDataToFirestore(firebaseUserUid);
      showToast(
        created > 0
          ? `Synced ${created} records into Firestore (siteConfig, feedPosts, tickets, pledges, jurisdictions).`
          : 'All starter collections are already synced in Firestore!'
      );
    } catch {
      showToast('Unable to sync starter data. Verify Admin Google sign-in.');
    }
  }, [firebaseUserUid, showToast]);

  const unreadNotifications = notifications.filter((n) => n.unread).length;
  const resolvedCount = tickets.filter((t) => t.status === 'Resolved').length;

  // Guard effective screen: logged-out visitors can only view public screens; only Admins can view admin-console
  const effectiveScreen: NavScreen =
    !isAuthenticated && !PUBLIC_SCREENS.includes(activeScreen)
      ? 'login'
      : activeScreen === 'admin-console' && !isAdmin
        ? 'feed'
        : activeScreen;

  return (
    <AppShell
      activeScreen={effectiveScreen}
      onNavigate={handleNavigate}
      user={user}
      isAuthenticated={isAuthenticated}
      onSignOut={handleSignOut}
      onCityChange={handleCityChange}
      unreadNotifications={unreadNotifications}
    >
      {effectiveScreen === 'landing' && (
        <LandingScreen
          user={user}
          isAuthenticated={isAuthenticated}
          resolvedCount={resolvedCount}
          posts={posts}
          firebaseReady={firebaseReady}
          firebaseUserUid={firebaseUserUid}
          pledges={pledges}
          siteConfig={siteConfig}
          onGoogleSignIn={handleGoogleSignInVoid}
          onAddPledge={handleAddPledge}
          onDeletePledge={handleDeletePledge}
          onNavigate={handleNavigate}
          onSignOut={handleSignOut}
        />
      )}

      {isAuthenticated && effectiveScreen === 'feed' && (
        <FeedScreen
          city={user.city}
          ward={user.ward}
          posts={posts}
          priorityLog={priorityLog}
          firebaseReady={firebaseReady}
          firebaseUserUid={firebaseUserUid}
          pledges={pledges}
          onGoogleSignIn={handleGoogleSignInVoid}
          onAddPledge={handleAddPledge}
          onDeletePledge={handleDeletePledge}
          onUpvotePost={handleUpvotePost}
          onAddComment={handleAddComment}
          onUpvotePriority={handleUpvotePriority}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {isAuthenticated && effectiveScreen === 'live-map' && (
        <LiveMapScreen
          incidents={mapIncidents}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {isAuthenticated &&
        (effectiveScreen === 'report-issue' || effectiveScreen === 'ai-analyzer') && (
          <ReportAndAnalyzerScreen
            initialMode={effectiveScreen}
            citizenId={user.citizenId}
            onNavigate={handleNavigate}
            onSubmitComplaint={handleSubmitComplaint}
            onShowToast={showToast}
          />
        )}

      {isAuthenticated && effectiveScreen === 'status' && (
        <StatusScreen
          tickets={tickets}
          citizenId={user.citizenId}
          isAdmin={isAdmin}
          onNavigate={handleNavigate}
        />
      )}

      {effectiveScreen === 'sos-dispatcher' && (
        <AnonymousSosScreen
          ward={user.ward}
          isAuthenticated={isAuthenticated}
          onNavigate={handleNavigate}
          onSubmitAnonymous={handleSubmitAnonymous}
          onShowToast={showToast}
        />
      )}

      {isAuthenticated && isAdmin && effectiveScreen === 'admin-console' && (
        <AdminConsoleScreen
          city={user.city}
          user={user}
          tickets={tickets}
          firebaseConnected={Boolean(firebaseUserUid)}
          onSyncToFirestore={handleSyncStarterData}
          onUpdateTicketStatus={handleUpdateTicketStatus}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {isAuthenticated && effectiveScreen === 'cities-hub' && (
        <CitiesHubScreen
          activeCity={user.city}
          jurisdictions={jurisdictions}
          onSelectCity={handleCityChange}
          onAddJurisdiction={handleAddJurisdiction}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {isAuthenticated && effectiveScreen === 'notifications' && (
        <NotificationsScreen
          ward={user.ward}
          notifications={notifications}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onLoadEarlier={handleLoadEarlierNotifications}
          hasLoadedEarlier={hasLoadedEarlier}
          onNavigate={handleNavigate}
        />
      )}

      {isAuthenticated && effectiveScreen === 'profile' && (
        <ProfileScreen
          user={user}
          tickets={tickets}
          onUpdateProfile={handleUpdateProfile}
          onSignOut={handleSignOut}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {effectiveScreen === 'onboarding' && (
        <OnboardingScreen
          ward={user.ward}
          isAuthenticated={isAuthenticated}
          onNavigate={handleNavigate}
        />
      )}

      {effectiveScreen === 'login' && (
        <LoginScreen
          onNavigate={handleNavigate}
          onAuthSuccess={handleAuthSuccess}
          onGoogleSignIn={handleGoogleSignIn}
          onShowToast={showToast}
        />
      )}

      {effectiveScreen === 'register' && (
        <RegisterScreen
          onNavigate={handleNavigate}
          onAuthSuccess={handleAuthSuccess}
          onGoogleSignIn={handleGoogleSignIn}
          onShowToast={showToast}
        />
      )}

      {/* Global Interactive Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90%] bg-[#2f3133] text-[#f0f0f3] px-4 py-3 rounded-full shadow-xl flex items-center gap-2.5"
        >
          <Icon name="check_circle" filled className="text-[19px] text-[#97f7b1] shrink-0" />
          <span className="text-[13px] font-medium flex-1">{toastMessage}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToastMessage(null)}
            className="text-[#c4c6d4] hover:text-white cursor-pointer"
          >
            <Icon name="close" className="text-[16px]" />
          </button>
        </div>
      )}
    </AppShell>
  );
}
