import { useEffect, useState } from 'react';
import type { NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ResponsibilityCharterSection } from '../components/ResponsibilityCharterSection';
import { getLocalUsers, safeJsonFetch } from '../utils/apiClient';
import type { CivicPledge } from '../utils/firebaseCivic';

interface LandingScreenProps {
  user: UserProfile;
  ticketsCount: number;
  firebaseReady: boolean;
  firebaseUserUid: string | null;
  pledges: CivicPledge[];
  onGoogleSignIn: () => Promise<void>;
  onAddPledge: (pledgeTitle: string, commitment: string) => Promise<void>;
  onDeletePledge: (pledgeId: string) => Promise<void>;
  onNavigate: (screen: NavScreen) => void;
  onEnableMobilePreview: () => void;
}

interface DiagnosticsPayload {
  backend: string;
  aiAnalyzerConfigured: boolean;
  counts: {
    users: number;
    persistedTickets: number;
  };
  accounts: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    city: string;
    ward: string;
    citizenId: string;
  }>;
  endpoints: string[];
}

export function LandingScreen({
  user,
  ticketsCount,
  firebaseReady,
  firebaseUserUid,
  pledges,
  onGoogleSignIn,
  onAddPledge,
  onDeletePledge,
  onNavigate,
  onEnableMobilePreview,
}: LandingScreenProps) {
  const [diagnostics, setDiagnostics] = useState<DiagnosticsPayload | null>(null);
  const [loadingDiag, setLoadingDiag] = useState(true);

  useEffect(() => {
    let active = true;
    safeJsonFetch<DiagnosticsPayload>('/api/diagnostics')
      .then((resp) => {
        if (active && resp.ok && resp.data) setDiagnostics(resp.data);
      })
      .finally(() => {
        if (active) setLoadingDiag(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col w-full space-y-5 @2xl:space-y-8 pb-6">
      {/* Top Public Landing Navigation Bar */}
      <header className="w-full bg-[#ffffff]/92 backdrop-blur-md border border-[#eeeef0] rounded-2xl px-3.5 @2xl:px-6 py-2.5 flex items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <CivicImage
            src={STITCH_ASSETS.logoRound}
            alt="Our City Logo"
            className="w-8 h-8 @2xl:w-9 @2xl:h-9 rounded-full object-cover shrink-0"
            fallbackIcon="location_city"
          />
          <div className="min-w-0">
            <span className="block text-[15px] @2xl:text-[16px] font-bold text-[#002768] leading-tight whitespace-nowrap">
              Our City
            </span>
            <span className="hidden @xl:block text-[11px] text-[#747783] truncate">
              Our City, Our Responsibility
            </span>
          </div>
        </div>

        <nav className="hidden @3xl:flex items-center gap-5 text-[13px] font-semibold text-[#434652]">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            Citizen Feed
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ai-analyzer')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            AI Photo Analyzer
          </button>
          <button
            type="button"
            onClick={() => onNavigate('live-map')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            Live Map
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin-console')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            Admin Console
          </button>
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-3 py-1.5 @2xl:px-3.5 @2xl:py-2 rounded-full bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#1a1c1e] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-3.5 py-1.5 @2xl:px-4 @2xl:py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <span className="@xl:hidden">Join</span>
            <span className="hidden @xl:inline">Create Account</span>
          </button>
        </div>
      </header>

      {/* Hero Section: Editorial Civic Presentation + Desktop Mobile App Preview */}
      <section className="grid grid-cols-1 @4xl:grid-cols-12 gap-6 @2xl:gap-8 items-center bg-[#ffffff] rounded-2xl @2xl:rounded-3xl p-4 @2xl:p-8 shadow-sm border border-[#eeeef0] relative overflow-hidden">
        <div className="@4xl:col-span-7 space-y-4 @2xl:space-y-5 relative z-10">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#003b95]">
            <Icon name="verified_user" filled className="text-[15px]" />
            <span>Citizen Governance &amp; AI Civic Delivery</span>
          </div>

          <h1 className="text-[26px] @2xl:text-[38px] font-bold text-[#1a1c1e] leading-[1.15] tracking-tight text-balance">
            We don&apos;t just solve problems. We build{' '}
            <span className="text-[#003b95]">civilised cities</span>.
          </h1>

          <p className="text-[14px] @2xl:text-[15px] text-[#434652] leading-relaxed max-w-xl">
            Snap a photo of a water main leak, pothole, or electrical hazard. Our City&apos;s AI
            Photo Analyzer delivers both an instant <strong>Simple Analysis</strong> for residents
            and automated department dispatch for ward engineers in {user.city}.
          </p>

          <div className="flex flex-col @xl:flex-row @xl:flex-wrap items-stretch @xl:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('feed')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[14px] font-semibold shadow-[0_8px_20px_rgba(0,59,149,0.22)] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Launch App Portal</span>
              <Icon name="arrow_forward" className="text-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ai-analyzer')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/60 text-[#002768] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon name="neurology" className="text-[18px]" />
              <span>Try AI Photo Analyzer</span>
            </button>

            <button
              type="button"
              onClick={onEnableMobilePreview}
              className="hidden @4xl:inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#1a1c1e] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon name="smartphone" className="text-[18px] text-[#003b95]" />
              <span>Preview Mobile App (390px)</span>
            </button>
          </div>

          {/* Live Metric Strip */}
          <div className="grid grid-cols-3 gap-2 @2xl:gap-4 pt-3 border-t border-[#eeeef0]">
            <div>
              <span className="block text-[18px] @2xl:text-[22px] font-bold text-[#002768] tabular-nums">
                {ticketsCount + 1411}
              </span>
              <span className="text-[11px] @2xl:text-[12px] text-[#747783] leading-tight block">
                Ward Reports
              </span>
            </div>
            <div>
              <span className="block text-[18px] @2xl:text-[22px] font-bold text-[#004c25] tabular-nums">
                98.4%
              </span>
              <span className="text-[11px] @2xl:text-[12px] text-[#747783] leading-tight block">
                AI Accuracy
              </span>
            </div>
            <div>
              <span className="block text-[18px] @2xl:text-[22px] font-bold text-[#994614] tabular-nums">
                &lt; 3 sec
              </span>
              <span className="text-[11px] @2xl:text-[12px] text-[#747783] leading-tight block">
                Photo Triage
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Live Mobile Shell Visual Preview Card (Desktop Only) */}
        <div className="hidden @4xl:flex @4xl:col-span-5 justify-center">
          <div className="w-full max-w-[330px] rounded-[28px] border-[6px] border-[#1a1c1e] bg-[#f9f9fc] shadow-2xl overflow-hidden flex flex-col">
            {/* Mock Mobile Header */}
            <div className="bg-[#ffffff] px-3.5 py-2.5 border-b border-[#eeeef0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CivicImage
                  src={STITCH_ASSETS.logoRound}
                  alt="Our City Mobile"
                  className="w-7 h-7 rounded-full object-cover"
                  fallbackIcon="location_city"
                />
                <div>
                  <span className="block text-[12px] font-bold text-[#1a1c1e] leading-none">
                    Our City
                  </span>
                  <span className="text-[10px] text-[#003b95] font-semibold">
                    {user.city} · Mobile App
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-bold text-[#002768]">Citizen</span>
            </div>

            {/* Mock Mobile Content */}
            <div className="p-3 space-y-2.5">
              <div className="rounded-xl bg-[#003b95] text-white p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#b2c5ff]">AI PHOTO ANALYZER</span>
                  <span className="text-[10px] font-bold bg-[#97f7b1] text-[#00210d] px-2 py-0.5 rounded-full">
                    98% Match
                  </span>
                </div>
                <p className="text-[13px] font-bold leading-snug">
                  Main Street Water Pipeline Burst
                </p>
                <p className="text-[11px] text-[#dae2ff]">
                  Simple Analysis: High water leak · Dispatching Hydraulic Wing
                </p>
              </div>

              <div className="relative h-28 rounded-xl overflow-hidden bg-[#e8e8ea]">
                <CivicImage
                  src={STITCH_ASSETS.smartCityIllustration}
                  alt="Mobile City Preview"
                  className="w-full h-full object-cover"
                  fallbackIcon="map"
                />
                <button
                  type="button"
                  onClick={onEnableMobilePreview}
                  className="absolute bottom-2 right-2 px-3 py-1 rounded-full bg-[#003b95] text-white text-[10px] font-bold shadow-md cursor-pointer"
                >
                  Open Interactive Mobile Mode
                </button>
              </div>
            </div>

            {/* Mock 5-Tab Bottom Bar */}
            <div className="bg-[#ffffff] border-t border-[#eeeef0] px-2 py-2 flex items-center justify-around text-[10px] font-semibold text-[#434652]">
              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="flex flex-col items-center text-[#003b95] cursor-pointer"
              >
                <Icon name="dynamic_feed" filled className="text-[18px]" />
                <span>Feed</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sos-dispatcher')}
                className="flex flex-col items-center text-[#ba1a1a] cursor-pointer"
              >
                <Icon name="warning" className="text-[18px]" />
                <span>SOS</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin-console')}
                className="flex flex-col items-center cursor-pointer"
              >
                <Icon name="admin_panel_settings" className="text-[18px]" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cities-hub')}
                className="flex flex-col items-center cursor-pointer"
              >
                <Icon name="location_city" className="text-[18px]" />
                <span>Cities</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="flex flex-col items-center cursor-pointer"
              >
                <Icon name="account_circle" className="text-[18px]" />
                <span>Profile</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Row */}
      <section className="grid grid-cols-1 @3xl:grid-cols-3 gap-3 @2xl:gap-4">
        <div
          onClick={() => onNavigate('ai-analyzer')}
          className="bg-[#ffffff] rounded-2xl p-4 @2xl:p-5 border border-[#eeeef0] shadow-xs hover:border-[#b2c5ff] transition-colors cursor-pointer space-y-2"
        >
          <div className="flex items-center gap-3 @3xl:block @3xl:space-y-2.5">
            <div className="w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-xl bg-[#dae2ff] text-[#003b95] flex items-center justify-center shrink-0">
              <Icon name="neurology" className="text-[22px]" />
            </div>
            <h2 className="text-[16px] @2xl:text-[17px] font-bold text-[#1a1c1e] leading-snug">
              Simple + Detailed AI Photo Analyzer
            </h2>
          </div>
          <p className="text-[13px] text-[#434652] leading-relaxed">
            Upload a street photo to get a plain-English Simple Analysis for citizens plus full
            technical measurement, department routing, and ETA.
          </p>
        </div>

        <div
          onClick={() => onNavigate('live-map')}
          className="bg-[#ffffff] rounded-2xl p-4 @2xl:p-5 border border-[#eeeef0] shadow-xs hover:border-[#b2c5ff] transition-colors cursor-pointer space-y-2"
        >
          <div className="flex items-center gap-3 @3xl:block @3xl:space-y-2.5">
            <div className="w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-xl bg-[#97f7b1]/60 text-[#004c25] flex items-center justify-center shrink-0">
              <Icon name="map" className="text-[22px]" />
            </div>
            <h2 className="text-[16px] @2xl:text-[17px] font-bold text-[#1a1c1e] leading-snug">
              Live Ward Map &amp; Resolution
            </h2>
          </div>
          <p className="text-[13px] text-[#434652] leading-relaxed">
            Explore nearby water, pothole, and fire alerts on the Sector 4 map and track repair
            crews step-by-step until closure.
          </p>
        </div>

        <div
          onClick={() => onNavigate('sos-dispatcher')}
          className="bg-[#ffffff] rounded-2xl p-4 @2xl:p-5 border border-[#eeeef0] shadow-xs hover:border-[#b2c5ff] transition-colors cursor-pointer space-y-2"
        >
          <div className="flex items-center gap-3 @3xl:block @3xl:space-y-2.5">
            <div className="w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-xl bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center shrink-0">
              <Icon name="shield_person" className="text-[22px]" />
            </div>
            <h2 className="text-[16px] @2xl:text-[17px] font-bold text-[#1a1c1e] leading-snug">
              Zero-Trace Anonymous &amp; SOS
            </h2>
          </div>
          <p className="text-[13px] text-[#434652] leading-relaxed">
            Report sensitive issues without exposing personal identity or reach 112/101/1916
            emergency dispatch desks immediately.
          </p>
        </div>
      </section>

      {/* Live Backend & Account Creation Check Panel */}
      <section className="bg-[#ffffff] rounded-2xl p-4 @2xl:p-5 border border-[#eeeef0] shadow-sm space-y-4">
        <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-2.5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#003b95]">
              Live System &amp; Data Check
            </span>
            <h2 className="text-[17px] @2xl:text-[18px] font-bold text-[#1a1c1e]">
              Backend, AI Analyzer &amp; Accounts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="self-start @xl:self-auto px-4 py-2 rounded-full bg-[#dae2ff] text-[#002768] text-[12px] font-semibold hover:bg-[#b2c5ff]/60 cursor-pointer whitespace-nowrap"
          >
            Test Account Creation →
          </button>
        </div>

        {loadingDiag ? (
          <p className="text-[13px] text-[#434652]">Checking backend diagnostics...</p>
        ) : diagnostics ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2.5">
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">Backend Store</span>
                <span className="text-[14px] font-bold text-[#004c25]">Connected</span>
              </div>
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">AI Photo Analyzer</span>
                <span
                  className={`text-[14px] font-bold ${
                    diagnostics.aiAnalyzerConfigured ? 'text-[#004c25]' : 'text-[#ba1a1a]'
                  }`}
                >
                  {diagnostics.aiAnalyzerConfigured ? 'Gemini Ready' : 'Needs Key'}
                </span>
              </div>
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">Accounts</span>
                <span className="text-[16px] font-bold text-[#003b95] tabular-nums">
                  {diagnostics.counts.users}
                </span>
              </div>
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">Saved Tickets</span>
                <span className="text-[16px] font-bold text-[#1a1c1e] tabular-nums">
                  {diagnostics.counts.persistedTickets}
                </span>
              </div>
            </div>

            <div>
              <p className="text-[12px] font-semibold text-[#434652] mb-2">
                Verified Accounts (demo: rahul@ourcity.org / SuperSecret2025#)
              </p>
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2">
                {diagnostics.accounts.slice(0, 4).map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#f9f9fc] border border-[#eeeef0] text-[12px]"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#1a1c1e] block truncate">
                        {acc.name} · {acc.citizenId}
                      </span>
                      <span className="text-[#747783] truncate block">{acc.email}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#002768] uppercase shrink-0">
                      {acc.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2.5">
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">Firebase Cloud</span>
                <span className="text-[14px] font-bold text-[#004c25]">
                  {firebaseReady ? 'Connected' : 'Initializing'}
                </span>
              </div>
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">Photo Analyzer</span>
                <span className="text-[14px] font-bold text-[#003b95]">Client Preview</span>
              </div>
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">Auth Session</span>
                <span className="text-[14px] font-bold text-[#003b95]">
                  {firebaseUserUid ? 'Google Synced' : `${getLocalUsers().length} Local`}
                </span>
              </div>
              <div className="bg-[#f3f3f6] rounded-xl p-3">
                <span className="text-[11px] text-[#747783] block">Active Reports</span>
                <span className="text-[16px] font-bold text-[#1a1c1e] tabular-nums">
                  {ticketsCount}
                </span>
              </div>
            </div>
            <p className="text-[12px] text-[#434652]">
              Firestore &amp; Google Sign-In ready for GitHub Pages (local fallback demo login:{' '}
              <span className="font-semibold text-[#1a1c1e]">rahul@ourcity.org</span> /{' '}
              <span className="font-semibold text-[#1a1c1e]">SuperSecret2025#</span>).
            </p>
          </div>
        )}
      </section>

      {/* Our City, Our Responsibility Charter & Live Firestore Pledges */}
      <ResponsibilityCharterSection
        city={user.city}
        ward={user.ward}
        firebaseReady={firebaseReady}
        firebaseUserUid={firebaseUserUid}
        pledges={pledges}
        onGoogleSignIn={onGoogleSignIn}
        onAddPledge={onAddPledge}
        onDeletePledge={onDeletePledge}
      />
    </div>
  );
}
