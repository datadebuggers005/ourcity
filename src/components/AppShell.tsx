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
  mobilePreview: boolean;
  onToggleMobilePreview: () => void;
  children: ReactNode;
}

const CITIES: CityName[] = ['Mumbai', 'Pune', 'New Delhi', 'Bengaluru'];

const PUBLIC_NAV_ITEMS: Array<{ id: NavScreen; label: string; icon: string }> = [
  { id: 'landing', label: 'Our City Home', icon: 'home' },
  { id: 'onboarding', label: 'Welcome Tour', icon: 'explore' },
  { id: 'login', label: 'Sign In', icon: 'login' },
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
  mobilePreview,
  onToggleMobilePreview,
  children,
}: AppShellProps) {
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  const isAdmin = isAuthenticated && user.role === 'admin';
  const isAuthFullPage =
    activeScreen === 'landing' ||
    activeScreen === 'onboarding' ||
    activeScreen === 'login' ||
    activeScreen === 'register';

  const isAdminView = isAdmin && (activeScreen === 'admin-console' || activeScreen === 'cities-hub');

  const authenticatedNavGroups: Array<{
    heading: string;
    items: Array<{ id: NavScreen; label: string; icon: string }>;
  }> = [
    {
      heading: 'Citizen Portal',
      items: [
        { id: 'landing', label: 'Public Home', icon: 'home' },
        { id: 'feed', label: 'City Feed', icon: 'dynamic_feed' },
        { id: 'live-map', label: 'Incident Map', icon: 'map' },
        { id: 'ai-analyzer', label: 'AI Analyzer', icon: 'neurology' },
        { id: 'report-issue', label: 'File Complaint', icon: 'add_circle' },
        { id: 'status', label: isAdmin ? 'All Reports' : 'My Reports', icon: 'fact_check' },
        { id: 'sos-dispatcher', label: 'Anonymous & SOS', icon: 'shield_person' },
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
        { id: 'landing', label: 'Home', icon: 'home' },
        { id: 'onboarding', label: 'Tour', icon: 'explore' },
        { id: 'login', label: 'Sign In', icon: 'login' },
        { id: 'register', label: 'Sign Up', icon: 'person_add' },
      ]
    : isAdmin
      ? [
          { id: 'admin-console', label: 'Admin', icon: 'admin_panel_settings' },
          { id: 'feed', label: 'Feed', icon: 'dynamic_feed' },
          { id: 'live-map', label: 'Map', icon: 'map' },
          { id: 'cities-hub', label: 'Cities', icon: 'location_city' },
          { id: 'profile', label: 'Profile', icon: 'account_circle' },
        ]
      : [
          { id: 'feed', label: 'Feed', icon: 'dynamic_feed' },
          { id: 'live-map', label: 'Map', icon: 'map' },
          { id: 'report-issue', label: 'Report', icon: 'add_circle' },
          { id: 'status', label: 'My Reports', icon: 'fact_check' },
          { id: 'profile', label: 'Profile', icon: 'account_circle' },
        ];

  const mobileQuickPills: Array<{ id: NavScreen; label: string }> = !isAuthenticated
    ? [
        { id: 'landing', label: 'Home' },
        { id: 'onboarding', label: 'Tour' },
        { id: 'login', label: 'Sign In' },
        { id: 'register', label: 'Sign Up' },
      ]
    : [
        { id: 'landing', label: 'Home' },
        { id: 'feed', label: 'Feed' },
        { id: 'ai-analyzer', label: 'AI Photo' },
        { id: 'report-issue', label: 'Report' },
        { id: 'status', label: isAdmin ? 'Reports' : 'My Reports' },
        ...(isAdmin ? [{ id: 'admin-console' as NavScreen, label: 'Admin' }] : []),
        { id: 'profile', label: 'Profile' },
      ];

  if (mobilePreview) {
    return (
      <div className="min-h-screen bg-[#e8e8ea] py-4 px-3 flex flex-col items-center justify-start gap-3">
        <div className="flex flex-col gap-2 w-full max-w-[420px] bg-[#ffffff] rounded-2xl p-3 shadow-sm border border-[#dadadc]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-[#1a1c1e]">
              <Icon name="smartphone" className="text-[18px] text-[#003b95]" />
              <span>Mobile Preview (390px)</span>
            </div>
            <button
              type="button"
              onClick={onToggleMobilePreview}
              className="px-3.5 py-1.5 rounded-full bg-[#003b95] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Exit Mobile View
            </button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {mobileQuickPills.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  activeScreen === item.id
                    ? 'bg-[#003b95] text-white'
                    : 'bg-[#f3f3f6] text-[#434652] hover:bg-[#e8e8ea]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-[390px] max-w-full h-[780px] max-h-[84vh] bg-[#f9f9fc] rounded-[36px] border-[8px] border-[#1a1c1e] shadow-2xl overflow-hidden flex flex-col relative">
          {/* Mobile Frame Header */}
          <header className="h-14 shrink-0 bg-[#f9f9fc]/95 border-b border-[#e2e2e5] px-3.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="flex items-center gap-2 min-w-0 cursor-pointer"
            >
              <CivicImage
                src={isAdminView ? STITCH_ASSETS.logoAdmin : STITCH_ASSETS.logoRound}
                alt="Our City"
                className="w-8 h-8 rounded-full object-cover shrink-0"
                fallbackIcon="location_city"
              />
              <span className="text-[15px] font-bold text-[#1a1c1e] leading-none whitespace-nowrap">
                Our City
              </span>
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setCityMenuOpen((prev) => !prev)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ffffff] border border-[#e2e2e5] text-[11px] font-semibold text-[#1a1c1e] cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="location_on" className="text-[14px] text-[#003b95]" />
                    <span className="max-w-[72px] truncate">{user.city}</span>
                    <Icon name="expand_more" className="text-[14px] text-[#747783]" />
                  </button>
                  {cityMenuOpen && (
                    <div
                      className="absolute right-0 mt-1.5 w-40 rounded-2xl bg-[#ffffff] border border-[#e2e2e5] shadow-lg py-1 z-50"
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
                          className={`w-full px-3.5 py-2 text-left text-[12px] font-medium flex items-center justify-between hover:bg-[#f3f3f6] cursor-pointer ${
                            user.city === city ? 'text-[#003b95] font-semibold' : 'text-[#1a1c1e]'
                          }`}
                        >
                          <span>{city}</span>
                          {user.city === city && <Icon name="check" className="text-[14px]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => onNavigate('notifications')}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#434652] hover:bg-[#eeeef0] relative cursor-pointer"
                >
                  <Icon name="notifications" className="text-[20px]" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#ba1a1a]" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Profile"
                  onClick={() => onNavigate('profile')}
                  className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-[#003b95]/20 cursor-pointer"
                >
                  <CivicImage
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-full h-full object-cover"
                    fallbackIcon="person"
                  />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-2.5 py-1.5 rounded-full bg-[#f3f3f6] text-[#1a1c1e] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="px-2.5 py-1.5 rounded-full bg-[#003b95] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sign Up
                </button>
              </div>
            )}
          </header>

          {/* Scrollable Mobile Viewport with @container for true 390px responsive behavior */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-3.5 py-3.5 pb-24 @container">
            {children}
          </div>

          {/* Mobile Floating Report CTA */}
          {isAuthenticated &&
            !isAuthFullPage &&
            activeScreen !== 'report-issue' &&
            activeScreen !== 'ai-analyzer' && (
              <button
                type="button"
                onClick={() => onNavigate('report-issue')}
                className="absolute bottom-18 right-3 z-20 flex items-center gap-1.5 bg-[#003b95] text-white px-3.5 py-2 rounded-full shadow-lg text-[12px] font-semibold cursor-pointer"
              >
                <Icon name="add_circle" className="text-[17px]" />
                <span>Report Issue</span>
              </button>
            )}

          {/* Mobile Bottom Bar */}
          <nav
            className={`h-16 shrink-0 bg-[#ffffff] border-t border-[#e2e2e5] grid ${
              mobileBottomTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
            } items-center px-1`}
          >
            {mobileBottomTabs.map((tab) => {
              const active = activeScreen === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onNavigate(tab.id)}
                  className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-semibold cursor-pointer ${
                    tab.isSos
                      ? 'text-[#ba1a1a]'
                      : active
                        ? 'text-[#003b95]'
                        : 'text-[#434652]'
                  }`}
                >
                  <Icon name={tab.icon} filled={active} className="text-[20px]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f9fc] text-[#1a1c1e] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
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
            onClick={() => onNavigate('landing')}
            className="text-left min-w-0 cursor-pointer"
          >
            <span className="block text-[17px] font-bold tracking-tight text-[#002768] leading-tight whitespace-nowrap">
              Our City
            </span>
            <span className="block text-[11px] font-medium text-[#747783] truncate">
              {!isAuthenticated
                ? 'Public Civic Portal'
                : isAdmin
                  ? `${user.city} · Admin Console`
                  : `${user.city} · Citizen Portal`}
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {!isAuthenticated ? (
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-semibold text-[#747783] tracking-wide">
                Public Access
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
                        ? 'bg-[#dae2ff] text-[#002768]'
                        : 'text-[#434652] hover:bg-[#f3f3f6] hover:text-[#1a1c1e]'
                    }`}
                  >
                    <Icon name={item.icon} filled={isActive} className="text-[20px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}

              <div className="mt-4 mx-1 p-3 rounded-xl bg-[#f3f3f6] border border-[#e2e2e5] space-y-1.5">
                <p className="text-[11px] font-bold text-[#002768]">Account Required</p>
                <p className="text-[11px] text-[#434652] leading-relaxed">
                  Sign in or create an account to upload hazard photos, file complaints, or access
                  verified admin dispatch tools.
                </p>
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
          <button
            type="button"
            onClick={onToggleMobilePreview}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#dae2ff]/60 hover:bg-[#dae2ff] text-[12px] font-semibold text-[#002768] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Icon name="smartphone" className="text-[18px]" />
              <span>Mobile Preview</span>
            </span>
            <span className="text-[11px]">390px</span>
          </button>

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
              onClick={() => onNavigate('login')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold transition-colors cursor-pointer"
            >
              <Icon name="login" className="text-[17px]" />
              <span>Sign In / Admin</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="fixed top-0 left-0 right-0 lg:left-64 z-30 h-14 lg:h-16 bg-[#f9f9fc]/92 backdrop-blur-xl border-b border-[#e2e2e5]/70 px-3.5 lg:px-8 flex items-center justify-between gap-2 lg:gap-4 pt-safe">
          {/* Mobile Brand + City Selector */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="lg:hidden flex items-center gap-2 min-w-0 cursor-pointer shrink-0"
            >
              <CivicImage
                src={isAdminView ? STITCH_ASSETS.logoAdmin : STITCH_ASSETS.logoRound}
                alt="Our City Logo"
                className="h-8 w-8 rounded-full object-cover shrink-0"
                fallbackIcon="location_city"
              />
              <span className="text-[16px] font-bold text-[#1a1c1e] leading-none whitespace-nowrap">
                Our City
              </span>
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
                      { id: 'feed', label: 'Feed' },
                      { id: 'live-map', label: 'Live Map' },
                      { id: 'ai-analyzer', label: 'AI Analyzer' },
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
                  onClick={() => onNavigate('landing')}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    activeScreen === 'landing'
                      ? 'border-[#003b95] text-[#003b95]'
                      : 'border-transparent hover:text-[#1a1c1e]'
                  }`}
                >
                  Home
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
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-3.5 py-2 rounded-full bg-[#ffffff] border border-[#e2e2e5] hover:bg-[#f3f3f6] text-[#1a1c1e] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Sign Up
              </button>
            </div>
          )}
        </header>

        {/* Main Viewport with @container */}
        <main className="flex-1 pt-18 lg:pt-20 pb-24 lg:pb-12 px-3.5 sm:px-4 lg:px-8 max-w-6xl w-full mx-auto @container">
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
                    ? 'text-[#ba1a1a]'
                    : active
                      ? 'text-[#003b95] font-semibold'
                      : 'text-[#434652] hover:text-[#1a1c1e]'
                }`}
              >
                <Icon name={tab.icon} filled={active} className="text-[21px]" />
                <span className="text-[10px] font-semibold leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
