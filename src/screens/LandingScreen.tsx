import type { NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ResponsibilityCharterSection } from '../components/ResponsibilityCharterSection';
import type { CivicPledge } from '../utils/firebaseCivic';

interface LandingScreenProps {
  user: UserProfile;
  isAuthenticated: boolean;
  resolvedCount: number;
  firebaseReady: boolean;
  firebaseUserUid: string | null;
  pledges: CivicPledge[];
  onGoogleSignIn: () => Promise<void>;
  onAddPledge: (pledgeTitle: string, commitment: string) => Promise<void>;
  onDeletePledge: (pledgeId: string) => Promise<void>;
  onNavigate: (screen: NavScreen) => void;
  onEnableMobilePreview: () => void;
  onSignOut: () => void;
}

const RESOLVED_CASES = [
  {
    id: 'res-1',
    title: 'Main Street Water Main Sealed',
    ward: 'Sector 4 Market · Mumbai',
    department: 'Water & Hydraulic Works',
    resolutionTime: 'Resolved in 42 mins',
    outcome: 'Pressure valve isolated and pipeline clamped before evening traffic.',
    imageUrl: STITCH_ASSETS.waterPipePhoto,
    imageAlt: 'Repaired pressurized municipal water main along Sector 4 street',
  },
  {
    id: 'res-2',
    title: 'Arterial Road Crater Resurfaced',
    ward: '5th Avenue · Ward 1',
    department: 'Roads & Highway Division',
    resolutionTime: 'Resolved in 3.5 hrs',
    outcome: '14 cm asphalt crater patched and reflective lane markings restored.',
    imageUrl: STITCH_ASSETS.potholePhoto,
    imageAlt: 'Resurfaced asphalt road hazard repaired for two-wheeler safety',
  },
  {
    id: 'res-3',
    title: 'Transformer Panel Hazard Neutralized',
    ward: 'Palm Street · Ward 2',
    department: 'Fire & Grid Safety',
    resolutionTime: 'Resolved in 18 mins',
    outcome: 'Electrical arc contained and insulated feeder housing locked safely.',
    imageUrl: STITCH_ASSETS.transformerPhoto,
    imageAlt: 'Secured electrical utility junction box after emergency dispatch',
  },
  {
    id: 'res-4',
    title: 'Commercial Storm Drain Desilted',
    ward: 'Commercial Complex · Ward 3',
    department: 'Stormwater Division',
    resolutionTime: 'Resolved in 2.1 hrs',
    outcome: 'Blocked monsoon inlet cleared and pedestrian walkway sanitized.',
    imageUrl: STITCH_ASSETS.drainagePhoto,
    imageAlt: 'Cleared urban storm drainage inlet after sanitation crew dispatch',
  },
];

export function LandingScreen({
  user,
  isAuthenticated,
  resolvedCount,
  firebaseReady,
  firebaseUserUid,
  pledges,
  onGoogleSignIn,
  onAddPledge,
  onDeletePledge,
  onNavigate,
  onEnableMobilePreview,
  onSignOut,
}: LandingScreenProps) {
  const isAdmin = isAuthenticated && user.role === 'admin';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex flex-col w-full space-y-6 @2xl:space-y-9 pb-8">
      {/* 3-Zone Top Bar */}
      <header className="w-full bg-[#ffffff]/95 backdrop-blur-md border border-[#eeeef0] rounded-2xl px-4 @2xl:px-6 py-3 flex items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <CivicImage
            src={STITCH_ASSETS.logoRound}
            alt="Our City Emblem"
            className="w-8 h-8 rounded-full object-cover shrink-0"
            fallbackIcon="location_city"
          />
          <span className="text-[17px] font-bold tracking-tight text-[#002768] whitespace-nowrap shrink-0">
            Our City
          </span>
        </div>

        <nav className="hidden @3xl:flex items-center gap-6 text-[13px] font-semibold text-[#434652]">
          <button
            type="button"
            onClick={() => scrollToSection('problems-resolved')}
            className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Problems Resolved
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('our-responsibility')}
            className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Our Responsibility
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('brand-logos')}
            className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Civic Identity
          </button>
          <button
            type="button"
            onClick={onEnableMobilePreview}
            className="hover:text-[#003b95] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Mobile App
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate(isAdmin ? 'admin-console' : 'feed')}
                className="px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAdmin ? 'Open Admin Console' : 'Open Citizen Portal'}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="hidden @xl:inline-flex px-3.5 py-2 rounded-full bg-[#f3f3f6] hover:bg-[#ffdad6]/70 text-[#1a1c1e] hover:text-[#93000a] text-[12px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-3.5 py-2 rounded-full bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#1a1c1e] text-[12px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </header>

      {/* Hero Section: Generic Public Entry + Base Mobile App Showcase */}
      <section className="grid grid-cols-1 @4xl:grid-cols-12 gap-6 @2xl:gap-10 items-stretch bg-[#ffffff] rounded-2xl @2xl:rounded-3xl p-5 @2xl:p-8 shadow-xs border border-[#eeeef0]">
        <div className="@4xl:col-span-7 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <CivicImage
                src={STITCH_ASSETS.logoBanner}
                alt="Our City, Our Responsibility"
                className="h-11 @2xl:h-13 w-auto object-contain rounded-lg"
                fallbackIcon="location_city"
              />
            </div>

            <h1 className="text-[28px] @2xl:text-[42px] font-bold text-[#1a1c1e] leading-[1.12] tracking-tight text-balance">
              We don&apos;t just solve problems. We build{' '}
              <span className="text-[#003b95]">civilised cities</span>.
            </h1>

            <p className="text-[14px] @2xl:text-[16px] text-[#434652] leading-relaxed max-w-xl">
              <strong>Our City, Our Responsibility</strong> connects verified residents and municipal
              dispatch teams on web and mobile. Sign in to upload street hazard photos with live
              preview, run AI diagnostics, or verify municipal work as an authorized admin.
            </p>
          </div>

          <div className="space-y-5">
            {isAuthenticated ? (
              <div className="flex flex-col @xl:flex-row @xl:flex-wrap items-stretch @xl:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate(isAdmin ? 'admin-console' : 'report-issue')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[14px] font-semibold shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Icon
                    name={isAdmin ? 'admin_panel_settings' : 'add_a_photo'}
                    className="text-[18px]"
                  />
                  <span>{isAdmin ? 'Inspect Municipal Reports' : 'Report & Preview Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('feed')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/60 text-[#002768] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Go to Citizen Feed</span>
                </button>
                <button
                  type="button"
                  onClick={onEnableMobilePreview}
                  className="hidden @4xl:inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#1a1c1e] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon name="smartphone" className="text-[18px] text-[#003b95]" />
                  <span>Mobile App (390px)</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col @xl:flex-row @xl:flex-wrap items-stretch @xl:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[14px] font-semibold shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Create Free Account</span>
                  <Icon name="arrow_forward" className="text-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/60 text-[#002768] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon name="login" className="text-[18px]" />
                  <span>Sign In (Citizen / Admin)</span>
                </button>
                <button
                  type="button"
                  onClick={onEnableMobilePreview}
                  className="hidden @4xl:inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#1a1c1e] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon name="smartphone" className="text-[18px] text-[#003b95]" />
                  <span>Mobile Preview (390px)</span>
                </button>
              </div>
            )}

            {/* Quantitative Impact Strip */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#eeeef0]">
              <div>
                <span className="block text-[20px] @2xl:text-[24px] font-bold text-[#002768] tabular-nums">
                  {1420 + resolvedCount}
                </span>
                <span className="text-[12px] text-[#747783]">Problems Resolved</span>
              </div>
              <div>
                <span className="block text-[20px] @2xl:text-[24px] font-bold text-[#004c25] tabular-nums">
                  98.4%
                </span>
                <span className="text-[12px] text-[#747783]">AI Verification Rate</span>
              </div>
              <div>
                <span className="block text-[20px] @2xl:text-[24px] font-bold text-[#994614] tabular-nums">
                  &lt; 3 sec
                </span>
                <span className="text-[12px] text-[#747783]">Photo Triage Speed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Base Mobile App Preview Showcase */}
        <div className="@4xl:col-span-5 flex items-center justify-center">
          <div className="w-full max-w-[330px] rounded-[28px] border-[6px] border-[#1a1c1e] bg-[#f9f9fc] shadow-xl overflow-hidden flex flex-col">
            <div className="bg-[#ffffff] px-3.5 py-2.5 border-b border-[#eeeef0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CivicImage
                  src={STITCH_ASSETS.logoRound}
                  alt="Our City Mobile App"
                  className="w-7 h-7 rounded-full object-cover"
                  fallbackIcon="location_city"
                />
                <div>
                  <span className="block text-[12px] font-bold text-[#1a1c1e] leading-none">
                    Our City Mobile
                  </span>
                  <span className="text-[10px] text-[#003b95] font-semibold">
                    Citizen &amp; Officer App
                  </span>
                </div>
              </div>
              <CivicImage
                src={STITCH_ASSETS.logoShield}
                alt="Civic Shield"
                className="w-6 h-6 rounded-md object-contain"
                fallbackIcon="verified_user"
              />
            </div>

            <div className="p-3.5 space-y-3">
              <div className="rounded-xl bg-[#003b95] text-white p-3.5 space-y-1.5">
                <span className="text-[11px] font-semibold text-[#b2c5ff] block">
                  Verified Civic Access
                </span>
                <p className="text-[14px] font-bold leading-snug">
                  Upload Hazard Photos &amp; Track City Repairs
                </p>
                <p className="text-[11px] text-[#dae2ff] leading-relaxed">
                  Private citizen submissions, instant photo previews, and admin-verified municipal
                  closure.
                </p>
              </div>

              <div className="relative h-32 rounded-xl overflow-hidden bg-[#e8e8ea]">
                <CivicImage
                  src={STITCH_ASSETS.smartCityIllustration}
                  alt="Our City Smart Civic App Preview"
                  className="w-full h-full object-cover"
                  fallbackIcon="location_city"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent flex items-end p-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate(isAuthenticated ? 'feed' : 'login')}
                    className="w-full py-2 rounded-full bg-[#ffffff] text-[#002768] text-[11px] font-bold shadow-sm cursor-pointer"
                  >
                    {isAuthenticated ? 'Enter App Workspace' : 'Sign In to Open App'}
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#ffffff] border-t border-[#eeeef0] px-2 py-2 grid grid-cols-4 text-[10px] font-semibold text-[#434652]">
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className="flex flex-col items-center text-[#003b95] cursor-pointer py-1"
              >
                <Icon name="home" filled className="text-[18px]" />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="flex flex-col items-center cursor-pointer py-1"
              >
                <Icon name="explore" className="text-[18px]" />
                <span>Tour</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'feed' : 'login')}
                className="flex flex-col items-center cursor-pointer py-1"
              >
                <Icon name="login" className="text-[18px]" />
                <span>{isAuthenticated ? 'Portal' : 'Sign In'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'profile' : 'register')}
                className="flex flex-col items-center cursor-pointer py-1"
              >
                <Icon name="person_add" className="text-[18px]" />
                <span>{isAuthenticated ? 'Profile' : 'Sign Up'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Problems Resolved Public Impact Showcase */}
      <section id="problems-resolved" className="space-y-4">
        <div className="flex flex-col @2xl:flex-row @2xl:items-end justify-between gap-2 px-1">
          <div>
            <span className="text-[12px] font-semibold text-[#004c25]">
              Verified City Outcomes
            </span>
            <h2 className="text-[20px] @2xl:text-[26px] font-bold text-[#1a1c1e] tracking-tight">
              Problems Resolved Across Our City
            </h2>
          </div>
          <p className="text-[13px] text-[#434652] max-w-md">
            Real infrastructure hazards documented by residents, analyzed for severity, and closed by
            municipal field teams.
          </p>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 @4xl:grid-cols-4 gap-3.5">
          {RESOLVED_CASES.map((item) => (
            <article
              key={item.id}
              className="bg-[#ffffff] rounded-2xl border border-[#eeeef0] overflow-hidden shadow-xs flex flex-col"
            >
              <div className="relative h-40 bg-[#eeeef0]">
                <CivicImage
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  className="w-full h-full object-cover"
                  fallbackIcon="task_alt"
                />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
                <span className="absolute bottom-2.5 left-3 text-[11px] font-semibold text-[#97f7b1]">
                  {item.resolutionTime}
                </span>
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#747783]">
                    <span>{item.department}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.ward}</span>
                  </div>
                  <h3 className="text-[15px] font-bold text-[#1a1c1e] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[12px] text-[#434652] leading-relaxed">{item.outcome}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3: Brand Logos & Access Roles Overview */}
      <section
        id="brand-logos"
        className="bg-[#ffffff] rounded-2xl p-5 @2xl:p-6 border border-[#eeeef0] shadow-xs space-y-5"
      >
        <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3">
          <div>
            <span className="text-[12px] font-semibold text-[#003b95]">
              Web &amp; Mobile Ecosystem
            </span>
            <h2 className="text-[19px] @2xl:text-[22px] font-bold text-[#1a1c1e]">
              Official Logos &amp; Secure Role Access
            </h2>
          </div>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="self-start @2xl:self-auto px-4 py-2 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/70 text-[#002768] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Sign In to Continue →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 @3xl:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#f9f9fc] border border-[#eeeef0] flex items-center gap-3.5">
            <CivicImage
              src={STITCH_ASSETS.logoRound}
              alt="Our City Citizen Logo"
              className="w-14 h-14 rounded-2xl object-cover shrink-0 bg-white p-1 border border-[#eeeef0]"
              fallbackIcon="location_city"
            />
            <div className="min-w-0">
              <h3 className="text-[14px] font-bold text-[#1a1c1e]">Citizen Mobile &amp; Web</h3>
              <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Sign in as a citizen to upload photos with preview, run AI triage, and track your
                submitted tickets.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#f9f9fc] border border-[#eeeef0] flex items-center gap-3.5">
            <CivicImage
              src={STITCH_ASSETS.logoAdmin}
              alt="Our City Municipal Admin Logo"
              className="w-14 h-14 rounded-2xl object-cover shrink-0 bg-white p-1 border border-[#eeeef0]"
              fallbackIcon="admin_panel_settings"
            />
            <div className="min-w-0">
              <h3 className="text-[14px] font-bold text-[#1a1c1e]">Admin Reports Console</h3>
              <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Restricted strictly to verified Admin accounts to inspect all ward reports, photos,
                and dispatch statuses.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#f9f9fc] border border-[#eeeef0] flex items-center gap-3.5">
            <CivicImage
              src={STITCH_ASSETS.logoShield}
              alt="Our City, Our Responsibility Shield"
              className="w-14 h-14 rounded-2xl object-contain shrink-0 bg-white p-1 border border-[#eeeef0]"
              fallbackIcon="shield"
            />
            <div className="min-w-0">
              <h3 className="text-[14px] font-bold text-[#1a1c1e]">Our City, Our Responsibility</h3>
              <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Every resident account upholds shared civic cleanliness, road safety, and emergency
                accountability.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Our City, Our Responsibility Charter */}
      <ResponsibilityCharterSection
        city={user.city}
        ward={user.ward}
        isAuthenticated={isAuthenticated}
        firebaseReady={firebaseReady}
        firebaseUserUid={firebaseUserUid}
        pledges={pledges}
        onGoogleSignIn={onGoogleSignIn}
        onAddPledge={onAddPledge}
        onDeletePledge={onDeletePledge}
        onNavigate={onNavigate}
      />

      {/* Quiet Public Footer */}
      <footer className="pt-4 border-t border-[#e2e2e5] flex flex-col @2xl:flex-row items-center justify-between gap-3 text-[12px] text-[#747783]">
        <div className="flex items-center gap-2">
          <CivicImage
            src={STITCH_ASSETS.logoRound}
            alt="Our City"
            className="w-5 h-5 rounded-full object-cover"
            fallbackIcon="location_city"
          />
          <span className="font-semibold text-[#1a1c1e]">Our City</span>
          <span aria-hidden="true">·</span>
          <span>Our City, Our Responsibility</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-medium">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="hover:text-[#003b95] cursor-pointer"
          >
            Welcome Tour
          </button>
          <button
            type="button"
            onClick={onEnableMobilePreview}
            className="hover:text-[#003b95] cursor-pointer"
          >
            Mobile App View
          </button>
          {!isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="hover:text-[#003b95] cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="text-[#003b95] font-semibold cursor-pointer"
              >
                Sign Up
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className="text-[#ba1a1a] font-semibold cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
