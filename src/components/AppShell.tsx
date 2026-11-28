import { useState, type ReactNode } from 'react';
import type { CityName, NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from './CivicImage';
import { Icon } from './Icon';

interface AppShellProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen) => void;
  user: UserProfile;
  onCityChange: (city: CityName) => void;
  onRoleToggle: () => void;
  unreadNotifications: number;
  mobilePreview: boolean;
  onToggleMobilePreview: () => void;
  children: ReactNode;
}

const CITIES: CityName[] = ['Mumbai', 'Pune', 'New Delhi', 'Bengaluru'];

const DESKTOP_NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: NavScreen; label: string; icon: string }>;
}> = [
  {
    heading: 'Citizen Portal',
    items: [
      { id: 'landing', label: 'Landing Page', icon: 'home' },
      { id: 'feed', label: 'City Feed', icon: 'dynamic_feed' },
      { id: 'live-map', label: 'Incident Map', icon: 'map' },
      { id: 'ai-analyzer', label: 'AI Analyzer', icon: 'neurology' },
      { id: 'report-issue', label: 'File Complaint', icon: 'add_circle' },
      { id: 'status', label: 'Resolution Status', icon: 'fact_check' },
      { id: 'sos-dispatcher', label: 'Anonymous & SOS', icon: 'shield_person' },
    ],
  },
  {
    heading: 'Operations & Account',
    items: [
      { id: 'admin-console', label: 'Admin Console', icon: 'admin_panel_settings' },
      { id: 'cities-hub', label: 'Municipal Cities', icon: 'location_city' },
      { id: 'notifications', label: 'Area Alerts', icon: 'notifications' },
      { id: 'profile', label: 'Citizen Profile', icon: 'account_circle' },
    ],
  },
  {
    heading: 'Portal Access',
    items: [
      { id: 'onboarding', label: 'Welcome Tour', icon: 'explore' },
      { id: 'login', label: 'Secure Login', icon: 'login' },
      { id: 'register', label: 'Register Account', icon: 'person_add' },
    ],
  },
];

export function AppShell({
  activeScreen,
  onNavigate,
  user,
  onCityChange,
  onRoleToggle,
  unreadNotifications,
  mobilePreview,
  onToggleMobilePreview,
  children,
}: AppShellProps) {
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  const isAuthFullPage =
    activeScreen === 'landing' ||
    activeScreen === 'onboarding' ||
    activeScreen === 'login' ||
    activeScreen === 'register';

  const isAdminView = activeScreen === 'admin-console' || activeScreen === 'cities-hub';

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
            {(
              [
                { id: 'landing', label: 'Landing' },
                { id: 'feed', label: 'Feed' },
                { id: 'ai-analyzer', label: 'AI Photo' },
                { id: 'live-map', label: 'Map' },
                { id: 'status', label: 'Status' },
                { id: 'admin-console', label: 'Admin' },
                { id: 'profile', label: 'Profile' },
              ] as const
            ).map((item) => (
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
          </header>

          {/* Scrollable Mobile Viewport with @container for true 390px responsive behavior */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-3.5 py-3.5 pb-24 @container">
            {children}
          </div>

          {/* Mobile Floating Report CTA */}
          {!isAuthFullPage && activeScreen !== 'report-issue' && activeScreen !== 'ai-analyzer' && (
            <button
              type="button"
              onClick={() => onNavigate('report-issue')}
              className="absolute bottom-18 right-3 z-20 flex items-center gap-1.5 bg-[#003b95] text-white px-3.5 py-2 rounded-full shadow-lg text-[12px] font-semibold cursor-pointer"
            >
              <Icon name="add_circle" className="text-[17px]" />
              <span>Report Issue</span>
            </button>
          )}

          {/* Mobile 5-Tab Bottom Bar */}
          <nav className="h-16 shrink-0 bg-[#ffffff] border-t border-[#e2e2e5] grid grid-cols-5 items-center px-1">
            {(
              [
                { id: 'feed', label: 'Feed', icon: 'dynamic_feed', isSos: false },
                { id: 'sos-dispatcher', label: 'SOS', icon: 'warning', isSos: true },
                { id: 'admin-console', label: 'Admin', icon: 'admin_panel_settings', isSos: false },
                { id: 'cities-hub', label: 'Cities', icon: 'location_city', isSos: false },
                { id: 'profile', label: 'Profile', icon: 'account_circle', isSos: false },
              ] as const
            ).map((tab) => {
              const active =
                activeScreen === tab.id ||
                (tab.id === 'feed' && (activeScreen === 'live-map' || activeScreen === 'status'));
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
              {user.city} · {user.role === 'admin' ? 'Admin Console' : 'Citizen Portal'}
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {DESKTOP_NAV_GROUPS.map((group) => (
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
          ))}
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
          <button
            type="button"
            onClick={onRoleToggle}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[12px] font-semibold text-[#1a1c1e] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Icon
                name={user.role === 'admin' ? 'admin_panel_settings' : 'person'}
                className="text-[18px] text-[#003b95]"
              />
              <span>{user.role === 'admin' ? 'Admin Mode' : 'Citizen Mode'}</span>
            </span>
            <span className="text-[11px] text-[#003b95]">Switch</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Header (56px mobile, 64px desktop) */}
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
                  { id: 'status', label: 'Status' },
                  { id: 'admin-console', label: 'Admin' },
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
          </div>

          {/* Right Header Actions */}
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
              <Icon name="notifications" filled={activeScreen === 'notifications'} className="text-[22px]" />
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
        </header>

        {/* Main Viewport with @container */}
        <main className="flex-1 pt-18 lg:pt-20 pb-24 lg:pb-12 px-3.5 sm:px-4 lg:px-8 max-w-6xl w-full mx-auto @container">
          {children}
        </main>
      </div>

      {/* Mobile Floating Report Issue CTA */}
      {!isAuthFullPage && activeScreen !== 'report-issue' && activeScreen !== 'ai-analyzer' && (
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

      {/* Mobile Fixed 5-Tab Bottom Bar (64px height) */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#f9f9fc]/94 backdrop-blur-xl border-t border-[#e2e2e5]/70 shadow-[0_-2px_12px_rgba(0,0,0,0.05)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {(
            [
              { id: 'feed', label: 'Feed', icon: 'dynamic_feed', isSos: false },
              { id: 'sos-dispatcher', label: 'SOS', icon: 'warning', isSos: true },
              { id: 'admin-console', label: 'Admin', icon: 'admin_panel_settings', isSos: false },
              { id: 'cities-hub', label: 'Cities', icon: 'location_city', isSos: false },
              { id: 'profile', label: 'Profile', icon: 'account_circle', isSos: false },
            ] as const
          ).map((tab) => {
            const active =
              activeScreen === tab.id ||
              (tab.id === 'feed' && (activeScreen === 'live-map' || activeScreen === 'status'));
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
