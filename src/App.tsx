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
  TicketFeedback,
  TicketStatus,
  UserProfile,
  UserRole,
  VolunteerMessage,
  VolunteerTopic,
} from './types/civic';
import {
  EARLIER_NOTIFICATIONS,
  INITIAL_FEED_POSTS,
  INITIAL_JURISDICTIONS,
  INITIAL_MAP_INCIDENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRIORITY_LOG,
  INITIAL_TICKET_FEEDBACK,
  INITIAL_TICKETS,
  INITIAL_USER_PROFILE,
  INITIAL_VOLUNTEER_MESSAGES,
  STITCH_ASSETS,
} from './data/civicData';
import { AppShell } from './components/AppShell';
import { Icon } from './components/Icon';
import {
  clearLocalAuthSession,
  deleteLocalVolunteerMessage,
  getLocalAuthSession,
  getLocalFeedPosts,
  getLocalNotifications,
  getLocalTicketFeedback,
  getLocalTickets,
  getLocalVolunteerMessages,
  safeJsonFetch,
  saveLocalAuthSession,
  saveLocalFeedPost,
  saveLocalNotifications,
  saveLocalTicket,
  saveLocalTicketFeedback,
  saveLocalVolunteerMessage,
  updateLocalTicketStatus,
} from './utils/apiClient';
import { hydrateTicketsWithImages, saveTicketImagePreview } from './utils/imageHelper';
import { auth } from './firebase';
import {
  createFirestoreAnonymousReport,
  createFirestoreFeedPost,
  createFirestoreNotification,
  createFirestorePledge,
  createFirestoreTicket,
  createFirestoreTicketFeedback,
  createFirestoreVolunteerMessage,
  DEFAULT_SITE_CONFIG,
  deleteFirestorePledge,
  deleteFirestoreVolunteerMessage,
  seedStarterDataToFirestore,
  signInWithGoogleCivic,
  signOutFirebaseCivic,
  subscribeFirestoreJurisdictions,
  subscribeFirestoreNotifications,
  subscribeFirestorePledges,
  subscribeFirestorePublicFeedPosts,
  subscribeFirestoreSiteConfig,
  subscribeFirestoreTicketFeedback,
  subscribeFirestoreTickets,
  subscribeFirestoreVolunteerMessages,
  syncFirebaseUserProfile,
  updateFirestoreNotificationState,
  updateFirestoreTicketStatus,
  updateFirestoreUserProfile,
  upvoteFirestoreVolunteerMessage,
  type CivicPledge,
  type SiteConfigData,
} from './utils/firebaseCivic';
import { HomePortalScreen } from './screens/HomePortalScreen';
import { LandingScreen } from './screens/LandingScreen';
import { FeedScreen } from './screens/FeedScreen';
import { LiveMapScreen } from './screens/LiveMapScreen';
import { ReportAndAnalyzerScreen } from './screens/ReportAndAnalyzerScreen';
import { StatusScreen } from './screens/StatusScreen';
import { AnonymousSosScreen } from './screens/AnonymousSosScreen';
import { VolunteerHubScreen } from './screens/VolunteerHubScreen';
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
  'home',
  'landing',
  'onboarding',
  'sos-dispatcher',
  'login',
  'register',
];

const SCREEN_TO_PATH: Record<NavScreen, string> = {
  home: '/',
  landing: '/landing',
  onboarding: '/how-it-works',
  'sos-dispatcher': '/report-anonymously',
  login: '/login',
  register: '/register',
  feed: '/feed',
  'live-map': '/map',
  'ai-analyzer': '/ai-analyzer',
  'report-issue': '/report',
  status: '/status',
  'volunteer-hub': '/volunteer-hub',
  'admin-console': '/admin',
  'cities-hub': '/cities',
  notifications: '/notifications',
  profile: '/profile',
};

function resolveScreenFromLocation(): NavScreen {
  if (typeof window === 'undefined') return 'home';
  const rawHash = window.location.hash.replace(/^#/, '').replace(/\/+$/, '');
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const candidate = rawHash.startsWith('/') ? rawHash : rawPath;

  for (const [screen, path] of Object.entries(SCREEN_TO_PATH) as Array<[NavScreen, string]>) {
    if (path !== '/' && (candidate === path || candidate.endsWith(path))) {
      return screen;
    }
  }
  return 'home';
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>(() => resolveScreenFromLocation());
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
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = getLocalNotifications();
    if (saved.length === 0) return INITIAL_NOTIFICATIONS;
    const seen = new Set(saved.map((n) => n.id));
    return [...saved, ...INITIAL_NOTIFICATIONS.filter((n) => !seen.has(n.id))];
  });
  const [volunteerMessages, setVolunteerMessages] = useState<VolunteerMessage[]>(() => {
    const saved = getLocalVolunteerMessages();
    const seen = new Set(saved.map((m) => m.id));
    return [...saved, ...INITIAL_VOLUNTEER_MESSAGES.filter((m) => !seen.has(m.id))];
  });
  const [ticketFeedback, setTicketFeedback] = useState<TicketFeedback[]>(() => {
    const saved = getLocalTicketFeedback();
    const seen = new Set(saved.map((f) => f.id));
    return [...saved, ...INITIAL_TICKET_FEEDBACK.filter((f) => !seen.has(f.id))];
  });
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
      setActiveScreen((prev) =>
        prev === 'login' || prev === 'register' || prev === 'onboarding' || prev === 'home'
          ? 'feed'
          : prev
      );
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
    let unsubVolunteer: (() => void) | undefined;
    let unsubNotifications: (() => void) | undefined;
    let unsubFeedback: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseReady(true);
      unsubTickets?.();
      unsubVolunteer?.();
      unsubNotifications?.();
      unsubFeedback?.();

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
      const isPhoneOnly = fbUser.providerData.every((p) => p.providerId === 'phone');
      setActiveScreen((prev) => {
        if (prev === 'login' || prev === 'onboarding' || prev === 'home') {
          if (typeof window !== 'undefined') {
            window.history.replaceState({ screen: 'feed' }, '', '/feed');
          }
          return 'feed';
        }
        if (prev === 'register' && !isPhoneOnly) {
          if (typeof window !== 'undefined') {
            window.history.replaceState({ screen: 'feed' }, '', '/feed');
          }
          return 'feed';
        }
        return prev;
      });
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

      unsubVolunteer = subscribeFirestoreVolunteerMessages((cloudMessages) => {
        if (cloudMessages.length === 0) return;
        setVolunteerMessages((prev) => {
          const byId = new Map<string, VolunteerMessage>();
          for (const item of [...cloudMessages, ...prev]) {
            byId.set(item.id, item);
          }
          return Array.from(byId.values());
        });
      });

      unsubNotifications = subscribeFirestoreNotifications((cloudNotifs) => {
        if (cloudNotifs.length === 0) return;
        setNotifications((prev) => {
          const byId = new Map<string, NotificationItem>();
          for (const item of [...cloudNotifs, ...prev]) {
            byId.set(item.id, item);
          }
          return Array.from(byId.values());
        });
      });

      unsubFeedback = subscribeFirestoreTicketFeedback((cloudFeedback) => {
        if (cloudFeedback.length === 0) return;
        setTicketFeedback((prev) => {
          const byId = new Map<string, TicketFeedback>();
          for (const item of [...cloudFeedback, ...prev]) {
            byId.set(item.id, item);
          }
          return Array.from(byId.values());
        });
      });
    });

    return () => {
      unsubAuth();
      unsubTickets?.();
      unsubVolunteer?.();
      unsubNotifications?.();
      unsubFeedback?.();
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

  const syncUrlToScreen = useCallback((screen: NavScreen) => {
    if (typeof window === 'undefined') return;
    const targetPath = SCREEN_TO_PATH[screen] || '/';
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({ screen }, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const onPopOrHash = () => {
      setActiveScreen(resolveScreenFromLocation());
    };
    window.addEventListener('popstate', onPopOrHash);
    window.addEventListener('hashchange', onPopOrHash);
    return () => {
      window.removeEventListener('popstate', onPopOrHash);
      window.removeEventListener('hashchange', onPopOrHash);
    };
  }, []);

  const handleNavigate = useCallback(
    (screen: NavScreen) => {
      const normalizedTarget: NavScreen =
        screen === 'ai-analyzer' ? 'report-issue' : screen;

      if (!isAuthenticated && !PUBLIC_SCREENS.includes(normalizedTarget)) {
        setActiveScreen('login');
        syncUrlToScreen('login');
        showToast('Please sign in or create an account to access the portal.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (
        isAuthenticated &&
        (normalizedTarget === 'login' ||
          normalizedTarget === 'register' ||
          normalizedTarget === 'onboarding' ||
          normalizedTarget === 'home')
      ) {
        setActiveScreen('feed');
        syncUrlToScreen('feed');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (normalizedTarget === 'admin-console' && !isAdmin) {
        setActiveScreen('feed');
        syncUrlToScreen('feed');
        showToast('Only verified Admin accounts can inspect all municipal reports.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setActiveScreen(normalizedTarget);
      syncUrlToScreen(normalizedTarget);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isAuthenticated, isAdmin, showToast, syncUrlToScreen]
  );

  const handleSignOut = useCallback(() => {
    void signOutFirebaseCivic();
    clearLocalAuthSession();
    setAuthToken(null);
    setFirebaseUserUid(null);
    setPledges([]);
    setUser(INITIAL_USER_PROFILE);
    setActiveScreen('home');
    syncUrlToScreen('home');
    showToast('Signed out safely.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [showToast, syncUrlToScreen]);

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
        (payload.category === 'Water' || payload.category === 'Drainage'
          ? 'Water & Hydraulic Works'
          : payload.category === 'Fires'
            ? 'Municipal Fire Services'
            : payload.category === 'Lighting' || payload.category === 'Electricity'
              ? 'Grid & Streetlighting'
              : payload.category === 'Waste'
                ? 'Sanitation Squad'
                : payload.category === 'Women Safety'
                  ? 'Women Safety & Rapid Patrol Wing'
                  : payload.category === 'Traffic'
                    ? 'Traffic Control & Smart Signals'
                    : payload.category === 'Transportation'
                      ? 'Public Transport & Mobility Authority'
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
                : payload.category === 'Women Safety'
                  ? 'Women Safety'
                  : payload.category === 'Traffic'
                    ? 'Traffic'
                    : payload.category === 'Transportation'
                      ? 'Transportation'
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
        void createFirestoreTicket(firebaseUserUid, user.city, newTicket).catch(() => {});
        void createFirestoreFeedPost(firebaseUserUid, newPost).catch(() => {});
        void updateFirestoreUserProfile(firebaseUserUid, {
          points: user.points + 25,
          complaintsCount: user.complaintsCount + 1,
        }).catch(() => {});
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
        payload.category === 'Water' || payload.category === 'Drainage'
          ? 'Water & Hydraulic Works'
          : payload.category === 'Fires' || payload.category === 'Electricity'
            ? 'Fire & Grid Safety Wing'
            : payload.category === 'Lighting'
              ? 'Grid & Streetlighting'
              : payload.category === 'Waste'
                ? 'Sanitation Squad'
                : payload.category === 'Women Safety'
                  ? 'Women Safety & Rapid Patrol Wing'
                  : payload.category === 'Traffic'
                    ? 'Traffic Control & Smart Signals'
                    : payload.category === 'Transportation'
                      ? 'Public Transport & Mobility Authority'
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
                : payload.category === 'Women Safety'
                  ? 'Women Safety'
                  : payload.category === 'Traffic'
                    ? 'Traffic'
                    : payload.category === 'Transportation'
                      ? 'Transportation'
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
      const targetTicket = tickets.find((t) => t.id === ticketId);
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

      if (newStatus === 'Resolved' && targetTicket) {
        const notifCategory: 'Water' | 'Potholes' | 'Fires' =
          targetTicket.category === 'Potholes' || targetTicket.category === 'Road'
            ? 'Potholes'
            : targetTicket.category === 'Fires' || targetTicket.category === 'Electricity'
              ? 'Fires'
              : 'Water';
        const resolvedNotif: NotificationItem = {
          id: `n-res-${ticketId}-${Date.now().toString(36)}`,
          title: `Your problem is resolved: ${targetTicket.title} (${targetTicket.ticketCode})`,
          location: targetTicket.location || targetTicket.ward,
          category: notifCategory,
          timeAgo: 'Just now',
          icon: 'check_circle',
          tone: 'primary',
          badgeLeft: 'Resolved',
          badgeRight: 'Feedback Open',
          unread: true,
          targetScreen: 'status',
          ticketId: targetTicket.id,
          ticketCode: targetTicket.ticketCode,
          targetCitizenId: targetTicket.citizenId,
          feedbackSubmitted: false,
        };
        setNotifications((prev) => {
          const next = [resolvedNotif, ...prev];
          saveLocalNotifications(next);
          return next;
        });
        if (firebaseUserUid) {
          void createFirestoreNotification(firebaseUserUid, resolvedNotif).catch(() => {
            // Local notification preserved
          });
        }
        showToast(
          `Ticket ${targetTicket.ticketCode} marked Resolved. Resolution notification & feedback form sent!`
        );
        return;
      }

      showToast(`Ticket status updated to ${newStatus}`);
    },
    [isAdmin, tickets, authToken, firebaseUserUid, showToast]
  );

  const handleAddJurisdiction = useCallback((jur: Omit<Jurisdiction, 'id'>) => {
    setJurisdictions((prev) => [{ ...jur, id: `jur-${Date.now()}` }, ...prev]);
  }, []);

  const handleMarkNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, unread: false } : n));
        saveLocalNotifications(next);
        return next;
      });
      if (firebaseUserUid) {
        void updateFirestoreNotificationState(id, { unread: false }).catch(() => {});
      }
    },
    [firebaseUserUid]
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, unread: false }));
      saveLocalNotifications(next);
      return next;
    });
  }, []);

  const handleLoadEarlierNotifications = useCallback(() => {
    if (hasLoadedEarlier) return;
    setNotifications((prev) => {
      const next = [...prev, ...EARLIER_NOTIFICATIONS];
      saveLocalNotifications(next);
      return next;
    });
    setHasLoadedEarlier(true);
  }, [hasLoadedEarlier]);

  const handleSendVolunteerMessage = useCallback(
    (topic: VolunteerTopic, text: string) => {
      const newMsg: VolunteerMessage = {
        id: `vm-${Date.now().toString(36)}`,
        ownerId: firebaseUserUid || undefined,
        author: user.name,
        citizenId: user.citizenId,
        role: user.role,
        city: user.city,
        ward: user.ward,
        topic,
        text,
        upvotes: 1,
        timeAgo: 'Just now',
        liked: true,
      };
      setVolunteerMessages((prev) => [newMsg, ...prev]);
      saveLocalVolunteerMessage(newMsg);
      if (firebaseUserUid) {
        void createFirestoreVolunteerMessage(firebaseUserUid, newMsg).catch(() => {
          // Local message preserved
        });
      }
      showToast('Posted to Volunteer Hub!');
    },
    [firebaseUserUid, user, showToast]
  );

  const handleUpvoteVolunteerMessage = useCallback(
    (id: string) => {
      const target = volunteerMessages.find((m) => m.id === id);
      const nextLiked = !(target?.liked);
      const nextUpvotes = Math.max(0, (target?.upvotes ?? 0) + (nextLiked ? 1 : -1));
      setVolunteerMessages((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const updated = { ...m, liked: nextLiked, upvotes: nextUpvotes };
          saveLocalVolunteerMessage(updated);
          return updated;
        })
      );
      if (firebaseUserUid && target) {
        void upvoteFirestoreVolunteerMessage(id, nextUpvotes).catch(() => {});
      }
    },
    [firebaseUserUid, volunteerMessages]
  );

  const handleDeleteVolunteerMessage = useCallback(
    (id: string) => {
      setVolunteerMessages((prev) => prev.filter((m) => m.id !== id));
      deleteLocalVolunteerMessage(id);
      if (firebaseUserUid) {
        void deleteFirestoreVolunteerMessage(id).catch(() => {});
      }
      showToast('Message removed from Volunteer Hub.');
    },
    [firebaseUserUid, showToast]
  );

  const handleSubmitTicketFeedback = useCallback(
    (payload: {
      notificationId?: string;
      ticketId: string;
      ticketCode: string;
      ticketTitle: string;
      rating: number;
      tags: string[];
      comment: string;
    }) => {
      const fb: TicketFeedback = {
        id: `fb-${Date.now().toString(36)}`,
        ticketId: payload.ticketId,
        ticketCode: payload.ticketCode,
        ticketTitle: payload.ticketTitle,
        citizenId: user.citizenId,
        authorName: user.name,
        rating: payload.rating,
        tags: payload.tags,
        comment: payload.comment,
        createdAtLabel: 'Just now',
      };
      setTicketFeedback((prev) => [fb, ...prev]);
      saveLocalTicketFeedback(fb);

      if (payload.notificationId) {
        setNotifications((prev) => {
          const next = prev.map((n) =>
            n.id === payload.notificationId
              ? { ...n, unread: false, feedbackSubmitted: true }
              : n
          );
          saveLocalNotifications(next);
          return next;
        });
        if (firebaseUserUid) {
          void updateFirestoreNotificationState(payload.notificationId, {
            unread: false,
            feedbackSubmitted: true,
          }).catch(() => {});
        }
      }

      if (firebaseUserUid) {
        void createFirestoreTicketFeedback(firebaseUserUid, fb).catch(() => {});
      }
      setUser((prev) => ({ ...prev, points: prev.points + 15 }));
      showToast('Thank you! Your resolution feedback was saved (+15 pts).');
    },
    [firebaseUserUid, user.citizenId, user.name, showToast]
  );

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

  // Guard effective screen:
  // - Logged-out visitors can only view public screens
  // - Logged-in users are kept out of auth/home marketing screens and redirected straight to Feed
  // - Legacy 'ai-analyzer' routes smoothly to 'report-issue'
  const effectiveScreen: NavScreen =
    !isAuthenticated && !PUBLIC_SCREENS.includes(activeScreen)
      ? 'login'
      : isAuthenticated &&
          (activeScreen === 'login' ||
            activeScreen === 'register' ||
            activeScreen === 'onboarding' ||
            activeScreen === 'home')
        ? 'feed'
        : activeScreen === 'ai-analyzer'
          ? 'report-issue'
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
      {effectiveScreen === 'home' && (
        <HomePortalScreen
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

      {effectiveScreen === 'landing' && (
        <LandingScreen
          user={user}
          isAuthenticated={isAuthenticated}
          resolvedCount={resolvedCount}
          posts={posts}
          jurisdictions={jurisdictions}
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

      {isAuthenticated && effectiveScreen === 'report-issue' && (
        <ReportAndAnalyzerScreen
          initialMode="report-issue"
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

      {isAuthenticated && effectiveScreen === 'volunteer-hub' && (
        <VolunteerHubScreen
          user={user}
          messages={volunteerMessages}
          firebaseConnected={Boolean(firebaseUserUid)}
          onSendMessage={handleSendVolunteerMessage}
          onUpvoteMessage={handleUpvoteVolunteerMessage}
          onDeleteMessage={handleDeleteVolunteerMessage}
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
          feedbackList={ticketFeedback}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onLoadEarlier={handleLoadEarlierNotifications}
          hasLoadedEarlier={hasLoadedEarlier}
          onSubmitFeedback={handleSubmitTicketFeedback}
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
