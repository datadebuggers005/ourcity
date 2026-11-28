/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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
  getLocalTickets,
  safeJsonFetch,
  saveLocalTicket,
  updateLocalTicketStatus,
} from './utils/apiClient';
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

export default function App() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>('landing');
  const [mobilePreview, setMobilePreview] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_FEED_POSTS);
  const [priorityLog, setPriorityLog] = useState<PriorityLogItem[]>(INITIAL_PRIORITY_LOG);
  const [mapIncidents, setMapIncidents] = useState<MapIncident[]>(INITIAL_MAP_INCIDENTS);
  const [tickets, setTickets] = useState<CivicTicket[]>(INITIAL_TICKETS);
  const [jurisdictions, setJurisdictions] = useState<Jurisdiction[]>(INITIAL_JURISDICTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [hasLoadedEarlier, setHasLoadedEarlier] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const localSaved = getLocalTickets();
    if (localSaved.length > 0) {
      setTickets((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const freshLocal = localSaved.filter((t) => !existingIds.has(t.id));
        return freshLocal.length ? [...freshLocal, ...prev] : prev;
      });
    }

    safeJsonFetch<{ tickets?: CivicTicket[] }>('/api/tickets').then((resp) => {
      if (!active || !resp.ok || !resp.data?.tickets?.length) return;
      setTickets((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const fresh = resp.data!.tickets!.filter((t) => !existingIds.has(t.id));
        return fresh.length ? [...fresh, ...prev] : prev;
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

  const handleNavigate = useCallback((screen: NavScreen) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCityChange = useCallback(
    (city: CityName) => {
      setUser((prev) => ({ ...prev, city }));
      showToast(`Switched civic jurisdiction to ${city}`);
    },
    [showToast]
  );

  const handleRoleToggle = useCallback(() => {
    setUser((prev) => {
      const nextRole = prev.role === 'citizen' ? 'admin' : 'citizen';
      showToast(`Switched to ${nextRole === 'admin' ? 'Admin' : 'Citizen'} Mode`);
      return { ...prev, role: nextRole };
    });
  }, [showToast]);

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
      location: string;
      severity: SeverityLevel;
      description: string;
      aiConfidence: number;
      imageUrl?: string;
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

      const newTicket: CivicTicket = {
        id: `t-${Date.now()}`,
        ticketCode,
        title: `${payload.category} Hazard · ${payload.location}`,
        subtitle: `${user.ward} · ${payload.location}`,
        category: payload.category,
        ward: 'Ward 1',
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
        location: payload.location,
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
        subtitle: `${user.ward} · ${payload.severity} severity`,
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
    [tickets.length, user, authToken, showToast, handleNavigate]
  );

  const handleSubmitAnonymous = useCallback(
    (payload: { category: IssueCategory; description: string; attachmentsCount: number }) => {
      const randomNum = Math.floor(1000 + (Date.now() % 8999));
      const ticketCode = `#ANON-${randomNum}`;
      const newTicket: CivicTicket = {
        id: `anon-${Date.now()}`,
        ticketCode,
        title: `Anonymous ${payload.category} Grievance`,
        subtitle: `${user.ward} · Identity Shielded (${payload.attachmentsCount} EXIF-wiped files)`,
        category: payload.category,
        ward: 'Ward 1',
        distance: 'Fuzzy 1km',
        department: 'Civil Protection Desk',
        dateLabel: 'Just now',
        aiConfidence: 95,
        citizenId: 'Anonymous',
        assignee: 'Riya',
        assigneeAvatar: STITCH_ASSETS.riyaBadgeAvatar,
        status: 'Submitted',
        severity: 'High',
        progressPercent: 20,
        anonymous: true,
      };

      setTickets((prev) => [newTicket, ...prev]);
      saveLocalTicket(newTicket);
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
    [user.ward, authToken]
  );

  const handleUpdateTicketStatus = useCallback(
    (ticketId: string, newStatus: TicketStatus) => {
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
    [authToken, showToast]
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

  const handleUpdateProfile = useCallback((updates: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updates }));
  }, []);

  const handleAuthSuccess = useCallback(
    (
      authUser: {
        name: string;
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
    },
    []
  );

  const unreadNotifications = notifications.filter((n) => n.unread).length;

  return (
    <AppShell
      activeScreen={activeScreen}
      onNavigate={handleNavigate}
      user={user}
      onCityChange={handleCityChange}
      onRoleToggle={handleRoleToggle}
      unreadNotifications={unreadNotifications}
      mobilePreview={mobilePreview}
      onToggleMobilePreview={() => setMobilePreview((prev) => !prev)}
    >
      {activeScreen === 'landing' && (
        <LandingScreen
          user={user}
          ticketsCount={tickets.length}
          onNavigate={handleNavigate}
          onEnableMobilePreview={() => setMobilePreview(true)}
        />
      )}

      {activeScreen === 'feed' && (
        <FeedScreen
          city={user.city}
          posts={posts}
          priorityLog={priorityLog}
          onUpvotePost={handleUpvotePost}
          onAddComment={handleAddComment}
          onUpvotePriority={handleUpvotePriority}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {activeScreen === 'live-map' && (
        <LiveMapScreen
          incidents={mapIncidents}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {(activeScreen === 'report-issue' || activeScreen === 'ai-analyzer') && (
        <ReportAndAnalyzerScreen
          initialMode={activeScreen}
          citizenId={user.citizenId}
          onNavigate={handleNavigate}
          onSubmitComplaint={handleSubmitComplaint}
          onShowToast={showToast}
        />
      )}

      {activeScreen === 'status' && (
        <StatusScreen tickets={tickets} onNavigate={handleNavigate} />
      )}

      {activeScreen === 'sos-dispatcher' && (
        <AnonymousSosScreen
          ward={user.ward}
          onNavigate={handleNavigate}
          onSubmitAnonymous={handleSubmitAnonymous}
          onShowToast={showToast}
        />
      )}

      {activeScreen === 'admin-console' && (
        <AdminConsoleScreen
          city={user.city}
          user={user}
          tickets={tickets}
          onRoleToggle={handleRoleToggle}
          onUpdateTicketStatus={handleUpdateTicketStatus}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {activeScreen === 'cities-hub' && (
        <CitiesHubScreen
          activeCity={user.city}
          jurisdictions={jurisdictions}
          onSelectCity={handleCityChange}
          onAddJurisdiction={handleAddJurisdiction}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {activeScreen === 'notifications' && (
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

      {activeScreen === 'profile' && (
        <ProfileScreen
          user={user}
          tickets={tickets}
          onUpdateProfile={handleUpdateProfile}
          onNavigate={handleNavigate}
          onShowToast={showToast}
        />
      )}

      {activeScreen === 'onboarding' && (
        <OnboardingScreen ward={user.ward} onNavigate={handleNavigate} />
      )}

      {activeScreen === 'login' && (
        <LoginScreen
          onNavigate={handleNavigate}
          onAuthSuccess={handleAuthSuccess}
          onShowToast={showToast}
        />
      )}

      {activeScreen === 'register' && (
        <RegisterScreen
          onNavigate={handleNavigate}
          onAuthSuccess={handleAuthSuccess}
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
