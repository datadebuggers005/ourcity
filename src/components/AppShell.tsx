import { useState, type ReactNode } from 'react';
import type { CityName, NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from './CivicImage';
import { Icon } from './Icon';

interface AppShellProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen) => void;
  user: UserProfile;
  isAuthenticated: boolean;
  onSignOut: () => void;
  onCityChange: (city: CityName) => void;
  unreadNotifications: number;
  children: ReactNode;
}

const CITIES: CityName[] = ['Mumbai', 'Pune', 'New Delhi', 'Bengaluru'];

const PUBLIC_NAV_ITEMS: Array<{ id: NavScreen; label: string; icon: string; isAnon?: boolean }> = [
  { id: 'home', label: 'Our City Home', icon: 'home' },
  { id: 'landing', label: 'Landing (/landing)', icon: 'rocket_launch' },
  { id: 'onboarding', label: 'How It Works', icon: 'auto_awesome' },
  { id: 'sos-dispatcher', label: 'Report Anonymously', icon: 'shield_person', isAnon: true },
  { id: 'login', label: 'Please Login', icon: 'login' },
  { id: 'register', label: 'Create Account', icon: 'person_add' },
];

export function AppShell({
  activeScreen,
  onNavigate,
  user,
  isAuthenticated,
  onSignOut,
  onCityChange,
  unreadNotifications,
  children,
}: AppShellProps) {
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  const isAdmin = isAuthenticated && user.role === 'admin';
  const showSidebar = activeScreen !== 'landing';
  const isAuthFullPage =
    activeScreen === 'landing' ||
    activeScreen === 'onboarding' ||
    activeScreen === 'login' ||
    activeScreen === 'register';

  const isAdminView = isAdmin && (activeScreen === 'admin-console' || activeScreen === 'cities-hub');

  const navigateAndScrollSection = (sectionId: string) => {
    if (activeScreen !== 'landing') {
      onNavigate('landing');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const authenticatedNavGroups: Array<{
    heading: string;
    items: Array<{ id: NavScreen; label: string; icon: string }>;
  }> = [
    {
      heading: 'Our City, Our Responsibility',
      items: [
        { id: 'home', label: 'Portal Home', icon: 'home' },
        { id: 'landing', label: 'Landing (/landing)', icon: 'rocket_launch' },
        { id: 'feed', label: 'City Feed', icon: 'dynamic_feed' },
        { id: 'live-map', label: 'Incident Map', icon: 'map' },
        { id: 'ai-analyzer', label: 'AI Analyzer', icon: 'neurology' },
        { id: 'report-issue', label: 'File Complaint', icon: 'add_circle' },
        { id: 'status', label: isAdmin ? 'All Reports' : 'My Reports', icon: 'fact_check' },
        { id: 'volunteer-hub', label: 'Volunteer Hub', icon: 'volunteer_activism' },
        { id: 'sos-dispatcher', label: 'Report Anonymously', icon: 'shield_person' },
      ],
    },
    {
      heading: isAdmin ? 'Admin & Municipal Ops' : 'Account & Wards',
      items: [
        ...(isAdmin
          ? [{ id: 'admin-console' as NavScreen, label: 'Admin Console', icon: 'admin_panel_settings' }]
          : []),
        { id: 'cities-hub', label: 'Municipal Cities', icon: 'location_city' },
        { id: 'notifications', label: 'Area Alerts', icon: 'notifications' },
        { id: 'profile', label: 'Profile & Account', icon: 'account_circle' },
      ],
    },
  ];

  const mobileBottomTabs: Array<{
    id: NavScreen;
    label: string;
    icon: string;
    isSos?: boolean;
  }> = !isAuthenticated
    ? [
        { id: 'home', label: 'Portal', icon: 'home' },
        { id: 'landing', label: 'Landing', icon: 'rocket_launch' },
        { id: 'sos-dispatcher', label: 'Report Anon', icon: 'shield_person', isSos: true },
        { id: 'login', label: 'Login', icon: 'login' },
      ]
    : isAdmin
      ? [
          { id: 'admin-console', label: 'Admin', icon: 'admin_panel_settings' },
          { id: 'feed', label: 'Feed', icon: 'dynamic_feed' },
          { id: 'volunteer-hub', label: 'Volunteer', icon: 'volunteer_activism' },
          { id: 'cities-hub', label: 'Cities', icon: 'location_city' },
          { id: 'profile', label: 'Profile', icon: 'account_circle' },
        ]
      : [
          { id: 'feed', label: 'Feed', icon: 'dynamic_feed' },
          { id: 'live-map', label: 'Map', icon: 'map' },
          { id: 'report-issue', label: 'Report', icon: 'add_circle' },
          { id: 'volunteer-hub', label: 'Volunteer', icon: 'volunteer_activism' },
          { id: 'profile', label: 'Profile', icon: 'account_circle' },
        ];

  return (
    <div className="min-h-screen bg-[#f9f9fc] text-[#1a1c1e] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar (Visible on '/' and all portal routes; hidden on standalone '/landing') */}
      {showSidebar && (
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#ffffff] border-r border-[#e2e2e5] z-40">
          <div className="h-16 px-5 flex items-center gap-3 border-b border-[#eeeef0]">
            <CivicImage
              src={isAdminView ? STITCH_ASSETS.logoAdmin : STITCH_ASSETS.logoRound}
              alt="Our City Logo"
              className="h-9 w-9 rounded-full object-cover shrink-0"
              fallbackIcon="location_city"
            />
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-left min-w-0 cursor-pointer"
            >
              <span className="block text-[17px] font-bold tracking-tight text-[#002768] leading-tight whitespace-nowrap">
                Our City
              </span>
              <span className="block text-[10.5px] font-semibold text-[#747783] truncate">
                {!isAuthenticated
                  ? 'Our City, Our Responsibility'
                  : isAdmin
                    ? `${user.city} · Admin Console`
                    : `${user.city} · Our Responsibility`}
              </span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {!isAuthenticated ? (
              <div className="space-y-1.5">
                <p className="px-3 text-[11px] font-semibold text-[#747783] tracking-wide">
                  Our City, Our Responsibility
                </p>
                {PUBLIC_NAV_ITEMS.map((item) => {
                  const isActive = activeScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? item.isAnon
                            ? 'bg-[#ffdad6] text-[#93000a]'
                            : 'bg-[#dae2ff] text-[#002768]'
                          : item.isAnon
                            ? 'text-[#ba1a1a] hover:bg-[#ffdad6]/40'
                            : 'text-[#434652] hover:bg-[#f3f3f6] hover:text-[#1a1c1e]'
                      }`}
                    >
                      <Icon name={item.icon} filled={isActive} className="text-[20px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}

                {/* Sidebar Highlight: Our App, Our City, Our Responsibility */}
                <div className="mt-4 mx-1 p-3.5 rounded-2xl bg-gradient-to-br from-[#dae2ff]/55 to-[#f3f3f6] border border-[#b2c5ff]/50 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <CivicImage
                      src={STITCH_ASSETS.logoShield}
                      alt="Our App, Our City, Our Responsibility"
                      className="w-7 h-7 rounded-lg object-contain bg-white p-0.5 border border-[#eeeef0] shrink-0"
                      fallbackIcon="verified_user"
                    />
                    <p className="text-[11.5px] font-bold text-[#002768] leading-tight">
                      Our App, Our City, Our Responsibility
                    </p>
                  </div>
                  <p className="text-[11px] text-[#434652] leading-relaxed">
                    Guests can submit street hazards anonymously without logging in, or sign in to
                    join the live civic feed and track resolutions.
                  </p>
                  <div className="flex flex-col gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('sos-dispatcher')}
                      className="w-full py-2 px-3 rounded-xl bg-[#ba1a1a] hover:bg-[#93000a] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Icon name="shield_person" className="text-[16px]" />
                      <span>Report Anonymously</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="w-full py-2 px-3 rounded-xl bg-[#ffffff] hover:bg-[#dae2ff]/60 border border-[#e2e2e5] text-[#002768] text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Icon name="login" className="text-[16px]" />
                      <span>Please Login</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              authenticatedNavGroups.map((group) => (
                <div key={group.heading} className="space-y-1">
                  <p className="px-3 text-[11px] font-semibold text-[#747783] tracking-wide">
                    {group.heading}
                  </p>
                  {group.items.map((item) => {
                    const isActive = activeScreen === item.id;
                    const isSos = item.id === 'sos-dispatcher';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? isSos
                              ? 'bg-[#ffdad6] text-[#93000a]'
                              : 'bg-[#dae2ff] text-[#002768]'
                            : isSos
                              ? 'text-[#ba1a1a] hover:bg-[#ffdad6]/40'
                              : 'text-[#434652] hover:bg-[#f3f3f6] hover:text-[#1a1c1e]'
                        }`}
                      >
                        <Icon name={item.icon} filled={isActive} className="text-[20px] shrink-0" />
                        <span className="truncate">{item.label}</span>
                        {item.id === 'notifications' && unreadNotifications > 0 && (
                          <span className="ml-auto text-[11px] font-bold tabular-nums text-[#003b95]">
                            {unreadNotifications}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          <div className="p-3 border-t border-[#eeeef0] space-y-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#f3f3f6] hover:bg-[#ffdad6]/60 text-[12px] font-semibold text-[#1a1c1e] hover:text-[#93000a] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    name={isAdmin ? 'admin_panel_settings' : 'logout'}
                    className="text-[18px] text-[#003b95] shrink-0"
                  />
                  <span className="truncate">{isAdmin ? 'Admin · Sign Out' : 'Sign Out'}</span>
                </span>
                <span className="text-[11px] text-[#434652] shrink-0">{user.citizenId}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#dae2ff]/60 hover:bg-[#dae2ff] text-[12px] font-semibold text-[#002768] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon name="rocket_launch" className="text-[17px] text-[#003b95] shrink-0" />
                  <span className="truncate">Open /landing</span>
                </span>
                <Icon name="arrow_forward" className="text-[15px] shrink-0" />
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Main Content Wrapper */}
      <div className={`flex-1 flex flex-col min-h-screen ${showSidebar ? 'lg:pl-64' : ''}`}>
        {/* Top Header */}
        <header
          className={`fixed top-0 left-0 right-0 z-30 h-14 lg:h-16 bg-[#f9f9fc]/92 backdrop-blur-xl border-b border-[#e2e2e5]/70 px-3.5 lg:px-8 flex items-center justify-between gap-2 lg:gap-4 pt-safe ${
            showSidebar ? 'lg:left-64' : ''
          }`}
        >
          {!showSidebar ? (
            /* Standalone 3-Zone /landing Header */
            <>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <CivicImage
                  src={isAdminView ? STITCH_ASSETS.logoAdmin : STITCH_ASSETS.logoRound}
                  alt="Our City Logo"
                  className="h-8 w-8 rounded-full object-cover shrink-0"
                  fallbackIcon="location_city"
                />
                <span className="text-[17px] font-bold tracking-tight text-[#002768] whitespace-nowrap shrink-0">
                  Our City
                </span>
              </button>

              <nav className="hidden lg:flex items-center gap-6 text-[13.5px] font-semibold text-[#434652]">
                <button
                  type="button"
                  onClick={() => navigateAndScrollSection('how-it-works')}
                  className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  How It Works
                </button>
                <button
                  type="button"
                  onClick={() => navigateAndScrollSection('problems-resolved')}
                  className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Problems Resolved
                </button>
                <button
                  type="button"
                  onClick={() => navigateAndScrollSection('how-ai-happens')}
                  className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  AI Simulator
                </button>
                <button
                  type="button"
                  onClick={() => navigateAndScrollSection('before-after-civic')}
                  className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Impact Proof
                </button>
                <button
                  type="button"
                  onClick={() => navigateAndScrollSection('live-feed-preview')}
                  className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  City Feed
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('sos-dispatcher')}
                  className="text-[#ba1a1a] hover:text-[#93000a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Report Anonymously
                </button>
              </nav>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ffffff] border border-[#e2e2e5] hover:bg-[#f3f3f6] text-[#1a1c1e] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>App Portal</span>
                </button>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(isAdmin ? 'admin-console' : 'feed')}
                    className="px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isAdmin ? 'Admin Console' : 'Open Feed'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="px-5 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Please Login
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Mobile Brand + City Selector */}
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="lg:hidden flex items-center gap-2 min-w-0 cursor-pointer shrink-0"
                >
                  <CivicImage
                    src={isAdminView ? STITCH_ASSETS.logoAdmin : STITCH_ASSETS.logoRound}
                    alt="Our City Logo"
                    className="h-8 w-8 rounded-full object-cover shrink-0"
                    fallbackIcon="location_city"
                  />
                  <div className="text-left min-w-0">
                    <span className="block text-[15px] font-bold text-[#1a1c1e] leading-none whitespace-nowrap">
                      Our City
                    </span>
                    <span className="block text-[9.5px] font-semibold text-[#003b95] leading-tight whitespace-nowrap">
                      Our Responsibility
                    </span>
                  </div>
                </button>

                {isAuthenticated ? (
                  <>
                    {/* City Dropdown Trigger */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setCityMenuOpen((prev) => !prev)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#ffffff] border border-[#e2e2e5] text-[12px] font-semibold text-[#1a1c1e] hover:bg-[#f3f3f6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Icon name="location_on" className="text-[14px] text-[#003b95]" />
                        <span className="max-w-[84px] sm:max-w-none truncate">{user.city}</span>
                        <Icon name="expand_more" className="text-[14px] text-[#747783]" />
                      </button>

                      {cityMenuOpen && (
                        <div
                          className="absolute left-0 mt-2 w-48 rounded-2xl bg-[#ffffff] border border-[#e2e2e5] shadow-lg py-1.5 z-50"
                          onMouseLeave={() => setCityMenuOpen(false)}
                        >
                          {CITIES.map((city) => (
                            <button
                              key={city}
                              type="button"
                              onClick={() => {
                                onCityChange(city);
                                setCityMenuOpen(false);
                              }}
                              className={`w-full px-4 py-2 text-left text-[13px] font-medium flex items-center justify-between hover:bg-[#f3f3f6] cursor-pointer ${
                                user.city === city ? 'text-[#003b95] font-semibold' : 'text-[#1a1c1e]'
                              }`}
                            >
                              <span>{city}</span>
                              {user.city === city && <Icon name="check" className="text-[16px]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Desktop Quick Screen Links */}
                    <nav className="hidden xl:flex items-center gap-5 ml-4 text-[13px] font-semibold text-[#434652]">
                      {(
                        [
                          { id: 'home', label: 'Portal' },
                          { id: 'feed', label: 'Feed' },
                          { id: 'live-map', label: 'Live Map' },
                          { id: 'ai-analyzer', label: 'AI Analyzer' },
                          { id: 'volunteer-hub', label: 'Volunteer' },
                          { id: 'status', label: isAdmin ? 'Reports' : 'My Reports' },
                          ...(isAdmin ? [{ id: 'admin-console' as NavScreen, label: 'Admin' }] : []),
                        ] as const
                      ).map((link) => (
                        <button
                          key={link.id}
                          type="button"
                          onClick={() => onNavigate(link.id)}
                          className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                            activeScreen === link.id
                              ? 'border-[#003b95] text-[#003b95]'
                              : 'border-transparent hover:text-[#1a1c1e]'
                          }`}
                        >
                          {link.label}
                        </button>
                      ))}
                    </nav>
                  </>
                ) : (
                  <nav className="hidden lg:flex items-center gap-5 ml-2 text-[13px] font-semibold text-[#434652]">
                    <button
                      type="button"
                      onClick={() => onNavigate('home')}
                      className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                        activeScreen === 'home'
                          ? 'border-[#003b95] text-[#003b95]'
                          : 'border-transparent hover:text-[#1a1c1e]'
                      }`}
                    >
                      Our App, Our City
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('landing')}
                      className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#003b95] transition-colors cursor-pointer"
                    >
                      Landing (/landing)
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('onboarding')}
                      className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                        activeScreen === 'onboarding'
                          ? 'border-[#003b95] text-[#003b95]'
                          : 'border-transparent hover:text-[#1a1c1e]'
                      }`}
                    >
                      How It Works
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('sos-dispatcher')}
                      className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                        activeScreen === 'sos-dispatcher'
                          ? 'border-[#ba1a1a] text-[#ba1a1a]'
                          : 'border-transparent text-[#ba1a1a] hover:text-[#93000a]'
                      }`}
                    >
                      Report Anonymously
                    </button>
                  </nav>
                )}
              </div>

              {/* Right Header Actions */}
              {isAuthenticated ? (
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-analyzer')}
                    className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#dae2ff] text-[#002768] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="neurology" className="text-[16px]" />
                    <span>AI Analyzer</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Notifications"
                    onClick={() => onNavigate('notifications')}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#434652] hover:bg-[#eeeef0] transition-colors relative cursor-pointer"
                  >
                    <Icon
                      name="notifications"
                      filled={activeScreen === 'notifications'}
                      className="text-[22px]"
                    />
                    {unreadNotifications > 0 && (
                      <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#ba1a1a] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label="Profile"
                    onClick={() => onNavigate('profile')}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center p-0.5 rounded-full cursor-pointer"
                  >
                    <CivicImage
                      src={user.avatarUrl}
                      alt={user.name}
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-[#003b95]/20"
                      fallbackIcon="account_circle"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('report-issue')}
                    className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Icon name="add_circle" className="text-[18px]" />
                    <span>Report Issue</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('sos-dispatcher')}
                    className="px-2.5 sm:px-3.5 py-2 rounded-full bg-[#ffdad6]/75 hover:bg-[#ffdad6] text-[#93000a] text-[11.5px] sm:text-[12px] font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1"
                  >
                    <Icon name="shield_person" className="text-[15px]" />
                    <span className="hidden sm:inline">Report Anonymously</span>
                    <span className="sm:hidden">Anon</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="px-3.5 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[11.5px] sm:text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Please Login
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="hidden sm:inline-flex px-3.5 py-2 rounded-full bg-[#ffffff] border border-[#e2e2e5] hover:bg-[#f3f3f6] text-[#1a1c1e] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </>
          )}
        </header>

        {/* Main Viewport with @container */}
        <main
          className={`flex-1 pt-18 lg:pt-20 pb-24 lg:pb-12 px-3.5 sm:px-4 lg:px-8 w-full mx-auto @container ${
            showSidebar ? 'max-w-6xl' : 'max-w-7xl'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Floating Report Issue CTA */}
      {isAuthenticated &&
        !isAuthFullPage &&
        activeScreen !== 'report-issue' &&
        activeScreen !== 'ai-analyzer' && (
          <div className="lg:hidden fixed bottom-20 right-3.5 z-40">
            <button
              type="button"
              onClick={() => onNavigate('report-issue')}
              className="flex items-center gap-1.5 bg-[#003b95] text-white pl-3.5 pr-4 py-2.5 rounded-full shadow-[0_8px_24px_rgba(0,59,149,0.24)] hover:bg-[#002768] active:scale-95 transition-all cursor-pointer"
            >
              <Icon name="add_circle" className="text-[19px]" />
              <span className="text-[13px] font-semibold whitespace-nowrap">Report Issue</span>
            </button>
          </div>
        )}

      {/* Mobile Fixed Bottom Bar (64px height) */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#f9f9fc]/94 backdrop-blur-xl border-t border-[#e2e2e5]/70 shadow-[0_-2px_12px_rgba(0,0,0,0.05)]"
      >
        <div
          className={`grid ${
            mobileBottomTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
          } items-center h-16 px-1`}
        >
          {mobileBottomTabs.map((tab) => {
            const active = activeScreen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors cursor-pointer ${
                  tab.isSos
                    ? active
                      ? 'text-[#93000a] font-bold'
                      : 'text-[#ba1a1a]'
                    : active
                      ? 'text-[#003b95] font-semibold'
                      : 'text-[#434652] hover:text-[#1a1c1e]'
                }`}
              >
                <Icon name={tab.icon} filled={active} className="text-[21px]" />
                <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
