import { useState } from 'react';
import type { FeedPost, NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { ResponsibilityCharterSection } from '../components/ResponsibilityCharterSection';
import type { CivicPledge } from '../utils/firebaseCivic';
import { isSafeHttpUrl } from '../utils/locationHelper';

interface LandingScreenProps {
  user: UserProfile;
  isAuthenticated: boolean;
  resolvedCount: number;
  posts: FeedPost[];
  firebaseReady: boolean;
  firebaseUserUid: string | null;
  pledges: CivicPledge[];
  onGoogleSignIn: () => Promise<void>;
  onAddPledge: (pledgeTitle: string, commitment: string) => Promise<void>;
  onDeletePledge: (pledgeId: string) => Promise<void>;
  onNavigate: (screen: NavScreen) => void;
  onSignOut: () => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: 'add_a_photo',
    title: 'Capture or Report Anonymously',
    desc: 'Upload a street hazard photo with live preview, paste a Google Maps location URL or GPS pin, or file anonymously as a guest without logging in.',
    tone: 'bg-[#dae2ff] text-[#003b95]',
  },
  {
    step: '02',
    icon: 'neurology',
    title: 'AI Vision Analyzes Severity',
    desc: 'Our City AI measures pothole depth, leak runoff, or electrical arc risk, assigns a confidence score, and routes directly to the ward team.',
    tone: 'bg-[#97f7b1]/60 text-[#004c25]',
  },
  {
    step: '03',
    icon: 'dynamic_feed',
    title: 'Live in City Feed & Dispatch',
    desc: 'Anonymous reports and verified citizen reports appear immediately in the community feed with category, ward, and location tags.',
    tone: 'bg-[#ffdbcb]/75 text-[#994614]',
  },
  {
    step: '04',
    icon: 'verified',
    title: 'Municipal Closure & Audit',
    desc: 'Authorized city admins inspect ward reports, location links, and photo proof to mark hazards resolved with full transparency.',
    tone: 'bg-[#e8e8ea] text-[#1a1c1e]',
  },
];

const PROBLEM_CATEGORIES = [
  {
    icon: 'water_drop',
    title: 'Water Main & Pipe Leaks',
    desc: 'Burst supply pipes, clean water wastage, and hydrant pressure failures.',
    dept: 'Water & Hydraulic Works',
    color: 'bg-[#dae2ff]/70 text-[#003b95]',
  },
  {
    icon: 'construction',
    title: 'Potholes & Damaged Roads',
    desc: 'Deep asphalt craters, broken dividers, and two-wheeler skid zones.',
    dept: 'Roads & Highway Division',
    color: 'bg-[#ffdbcb]/75 text-[#994614]',
  },
  {
    icon: 'local_fire_department',
    title: 'Fires & Electrical Hazards',
    desc: 'Sparking feeder panels, exposed street cables, and smoke alerts.',
    dept: 'Fire & Grid Safety Wing',
    color: 'bg-[#ffdad6]/75 text-[#ba1a1a]',
  },
  {
    icon: 'waves',
    title: 'Storm Drains & Flooding',
    desc: 'Silted catch basins, overflowing manholes, and monsoon waterlogging.',
    dept: 'Stormwater Division',
    color: 'bg-[#97f7b1]/55 text-[#004c25]',
  },
  {
    icon: 'delete_outline',
    title: 'Garbage & Public Sanitation',
    desc: 'Overflowing community bins, missed collection, and bio-waste spills.',
    dept: 'Sanitation & Solid Waste',
    color: 'bg-[#e8e8ea] text-[#1a1c1e]',
  },
  {
    icon: 'lightbulb',
    title: 'Dark Streets & Faulty Poles',
    desc: 'Blackout alleyways, broken pedestrian lamps, and unsafe crossings.',
    dept: 'Grid & Streetlighting',
    color: 'bg-[#dae2ff]/55 text-[#315ab4]',
  },
];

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
  posts,
  firebaseReady,
  firebaseUserUid,
  pledges,
  onGoogleSignIn,
  onAddPledge,
  onDeletePledge,
  onNavigate,
  onSignOut,
}: LandingScreenProps) {
  const isAdmin = isAuthenticated && user.role === 'admin';
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(
    null
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex flex-col w-full space-y-6 @2xl:space-y-9 pb-8">
      {/* Quick Section Anchor Bar (Desktop) */}
      <div className="hidden @3xl:flex items-center justify-between gap-4 bg-[#ffffff] border border-[#eeeef0] rounded-2xl px-5 py-2.5 shadow-xs">
        <div className="flex items-center gap-2 text-[12px] font-bold text-[#003b95]">
          <Icon name="public" className="text-[18px]" />
          <span>Our App, Our City, Our Responsibility</span>
        </div>
        <div className="flex items-center gap-5 text-[12px] font-semibold text-[#434652]">
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('problems-resolved')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            What We Resolve
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how-ai-happens')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            How AI Happens
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('live-feed-preview')}
            className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
          >
            Live Feed
          </button>
        </div>
      </div>

      {/* Hero Section: Full Website Showcase (No Prototype Frame) */}
      <section className="grid grid-cols-1 @4xl:grid-cols-12 gap-6 @2xl:gap-8 items-stretch bg-[#ffffff] rounded-2xl @2xl:rounded-3xl p-5 @2xl:p-8 shadow-xs border border-[#eeeef0]">
        <div className="@4xl:col-span-7 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <CivicImage
                src={STITCH_ASSETS.logoBanner}
                alt="Our City, Our Responsibility"
                className="h-11 @2xl:h-13 w-auto object-contain rounded-lg"
                fallbackIcon="location_city"
              />
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#dae2ff]/70 text-[#002768] text-[11px] font-bold">
                Our City, Our Responsibility
              </span>
            </div>

            <h1 className="text-[28px] @2xl:text-[42px] font-bold text-[#1a1c1e] leading-[1.12] tracking-tight text-balance">
              We don&apos;t just solve problems. We build{' '}
              <span className="text-[#003b95]">civilised cities</span>.
            </h1>

            <p className="text-[14px] @2xl:text-[16px] text-[#434652] leading-relaxed max-w-xl">
              <strong>Our App, Our City, Our Responsibility</strong> empowers citizens to document
              street hazards, analyze severity with AI, and hold municipal departments accountable—or
              submit <strong>anonymous zero-trace reports</strong> directly without even logging in.
            </p>
          </div>

          <div className="space-y-5">
            {isAuthenticated ? (
              <div className="flex flex-col @xl:flex-row @xl:flex-wrap items-stretch @xl:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate(isAdmin ? 'admin-console' : 'feed')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[14px] font-semibold shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Icon
                    name={isAdmin ? 'admin_panel_settings' : 'dynamic_feed'}
                    className="text-[18px]"
                  />
                  <span>{isAdmin ? 'Open Admin Reports Console' : 'Open Live City Feed'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('report-issue')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/60 text-[#002768] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon name="add_a_photo" className="text-[18px]" />
                  <span>Report &amp; Preview Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('sos-dispatcher')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#ffdad6]/80 hover:bg-[#ffdad6] text-[#93000a] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon name="shield_person" className="text-[18px]" />
                  <span>Report Anonymously</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col @xl:flex-row @xl:flex-wrap items-stretch @xl:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[14px] font-semibold shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Icon name="login" className="text-[18px]" />
                  <span>Please Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('sos-dispatcher')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-white text-[14px] font-semibold shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Icon name="shield_person" className="text-[18px]" />
                  <span>Report Anonymously (No Login)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/60 text-[#002768] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon name="person_add" className="text-[18px]" />
                  <span>Create Account</span>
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
                <span className="text-[12px] text-[#747783]">AI Triage Accuracy</span>
              </div>
              <div>
                <span className="block text-[20px] @2xl:text-[24px] font-bold text-[#994614] tabular-nums">
                  Zero-Trace
                </span>
                <span className="text-[12px] text-[#747783]">Guest Anon Shield</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Civic Operations & AI Overview Card */}
        <div className="@4xl:col-span-5 flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#003b95] to-[#002768] text-white p-5 @2xl:p-6 shadow-md space-y-5 relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-white/5 pointer-events-none" />
          <div className="flex items-center justify-between gap-2 relative z-10">
            <div className="flex items-center gap-2.5">
              <CivicImage
                src={STITCH_ASSETS.logoRound}
                alt="Our City Emblem"
                className="w-10 h-10 rounded-full object-cover ring-2 ring-white/25 bg-white"
                fallbackIcon="location_city"
              />
              <div>
                <p className="text-[14px] font-bold text-white leading-tight">
                  Our App, Our City, Our Responsibility
                </p>
                <p className="text-[11px] text-[#b2c5ff]">
                  Live Street Hazard &amp; Dispatch Network
                </p>
              </div>
            </div>
            <CivicImage
              src={STITCH_ASSETS.logoShield}
              alt="Zero-Trace Shield"
              className="w-9 h-9 rounded-xl object-contain bg-white/95 p-1"
              fallbackIcon="verified_user"
            />
          </div>

          <div className="relative rounded-xl overflow-hidden bg-black/20 border border-white/10 h-44">
            <CivicImage
              src={STITCH_ASSETS.smartCityIllustration}
              alt="Our City Smart Infrastructure Overview"
              className="w-full h-full object-cover opacity-90"
              fallbackIcon="location_city"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#001847]/90 via-transparent to-transparent p-3.5 flex flex-col justify-end">
              <span className="text-[11px] font-bold text-[#97f7b1]">
                Citizen Reporting · Anonymous Shield · Admin Dispatch
              </span>
              <p className="text-[13px] font-semibold text-white mt-0.5">
                Snap street hazards, extract GPS &amp; map links, and publish straight to municipal teams.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 relative z-10">
            <div className="rounded-xl bg-white/10 p-3">
              <span className="text-[11px] font-bold text-[#b2c5ff] block">Named Citizens</span>
              <span className="text-[12px] text-white font-medium mt-0.5 block">
                Login to attach your name, ward tags &amp; earn civic points.
              </span>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <span className="text-[11px] font-bold text-[#ffdbcb] block">Guest Anonymous</span>
              <span className="text-[12px] text-white font-medium mt-0.5 block">
                Report without login—appears directly in feeds &amp; Admin console.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: How It Works */}
      <section id="how-it-works" className="space-y-4">
        <div className="flex flex-col @2xl:flex-row @2xl:items-end justify-between gap-2 px-1">
          <div>
            <span className="text-[12px] font-semibold text-[#003b95]">
              Our City, Our Responsibility Workflow
            </span>
            <h2 className="text-[20px] @2xl:text-[26px] font-bold text-[#1a1c1e] tracking-tight">
              How Our City Works
            </h2>
          </div>
          <p className="text-[13px] text-[#434652] max-w-md">
            Built for both everyday citizens and zero-trace anonymous witnesses to trigger real
            action on the ground.
          </p>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 @4xl:grid-cols-4 gap-3.5">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-[#ffffff] rounded-2xl p-4 @2xl:p-5 border border-[#eeeef0] shadow-xs flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.tone}`}>
                  <Icon name={item.icon} className="text-[21px]" />
                </div>
                <span className="text-[12px] font-mono font-bold text-[#747783]">
                  STEP {item.step}
                </span>
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-[#1a1c1e]">{item.title}</h3>
                <p className="text-[12.5px] text-[#434652] leading-relaxed mt-1">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: What Problems We Resolve (Categories + Verified Case Outcomes) */}
      <section id="problems-resolved" className="space-y-5">
        <div className="flex flex-col @2xl:flex-row @2xl:items-end justify-between gap-2 px-1">
          <div>
            <span className="text-[12px] font-semibold text-[#004c25]">
              What Problems We Resolve
            </span>
            <h2 className="text-[20px] @2xl:text-[26px] font-bold text-[#1a1c1e] tracking-tight">
              Urban Hazards Routed &amp; Resolved
            </h2>
          </div>
          <p className="text-[13px] text-[#434652] max-w-md">
            Six core municipal hazard categories routed automatically to city engineering, water,
            grid, and sanitation squads.
          </p>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 @4xl:grid-cols-3 gap-3">
          {PROBLEM_CATEGORIES.map((cat) => (
            <div
              key={cat.title}
              className="bg-[#ffffff] rounded-2xl p-4 border border-[#eeeef0] shadow-xs flex items-start gap-3.5"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${cat.color}`}>
                <Icon name={cat.icon} className="text-[22px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-bold text-[#1a1c1e]">{cat.title}</h3>
                <p className="text-[12px] text-[#434652] leading-relaxed mt-0.5">{cat.desc}</p>
                <span className="inline-block mt-1.5 text-[11px] font-semibold text-[#003b95]">
                  {cat.dept}
                </span>
              </div>
            </div>
          ))}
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

      {/* Section 4: How AI Happens */}
      <section
        id="how-ai-happens"
        className="bg-[#ffffff] rounded-2xl @2xl:rounded-3xl p-5 @2xl:p-7 border border-[#eeeef0] shadow-xs grid grid-cols-1 @4xl:grid-cols-12 gap-6 items-center"
      >
        <div className="@4xl:col-span-6 space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#dae2ff] text-[#002768] text-[11px] font-bold">
            <Icon name="neurology" className="text-[15px]" />
            <span>How AI Happens Inside Our City</span>
          </span>
          <h2 className="text-[22px] @2xl:text-[28px] font-bold text-[#1a1c1e] tracking-tight">
            From Street Photo to Verified Ward Dispatch in Seconds
          </h2>
          <p className="text-[13.5px] text-[#434652] leading-relaxed">
            When you upload an incident photo or paste a location URL, our vision &amp; triage
            pipeline analyzes structural damage, estimates hazard severity, scrubs personal EXIF
            metadata for anonymous reports, and assigns the exact municipal squad.
          </p>

          <div className="space-y-2.5">
            {[
              {
                icon: 'visibility',
                title: '1. Computer Vision Bounding & Classification',
                desc: 'Detects potholes, pipe bursts, downed wires, and waste overflow from uploaded photos with confidence scoring.',
              },
              {
                icon: 'pin_drop',
                title: '2. Location URL & Ward Extraction',
                desc: 'Parses Google Maps / OpenStreetMap URLs or GPS pins to resolve street addresses and ward jurisdictions.',
              },
              {
                icon: 'lock_reset',
                title: '3. Automatic EXIF & Identity Scrubbing',
                desc: 'Anonymous guest submissions strip device camera tags before publishing directly into the city feed & admin queue.',
              },
            ].map((row) => (
              <div
                key={row.title}
                className="flex items-start gap-3 p-3 rounded-xl bg-[#f9f9fc] border border-[#eeeef0]"
              >
                <div className="w-9 h-9 rounded-lg bg-[#dae2ff] text-[#003b95] flex items-center justify-center shrink-0">
                  <Icon name={row.icon} className="text-[18px]" />
                </div>
                <div>
                  <h3 className="text-[13.5px] font-bold text-[#1a1c1e]">{row.title}</h3>
                  <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">{row.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="@4xl:col-span-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl overflow-hidden border border-[#eeeef0] bg-[#f3f3f6] flex flex-col">
              <div className="h-36 relative">
                <CivicImage
                  src={STITCH_ASSETS.samplePotholeBox}
                  alt="AI bounding box detecting asphalt road crater"
                  className="w-full h-full object-cover"
                  fallbackIcon="photo"
                />
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-semibold">
                  Depth Scan: 4.8 cm
                </span>
              </div>
              <div className="p-3">
                <p className="text-[12px] font-bold text-[#1a1c1e]">Hazard Bounding Box</p>
                <p className="text-[11px] text-[#434652]">AI measures road &amp; water risk</p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#eeeef0] bg-[#f3f3f6] flex flex-col">
              <div className="h-36 relative">
                <CivicImage
                  src={STITCH_ASSETS.sampleWaterVector}
                  alt="AI hazard triage result card"
                  className="w-full h-full object-cover"
                  fallbackIcon="auto_awesome"
                />
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-[#004c25]/90 text-[#97f7b1] text-[10px] font-semibold">
                  98% Match
                </span>
              </div>
              <div className="p-3">
                <p className="text-[12px] font-bold text-[#1a1c1e]">Smart Squad Routing</p>
                <p className="text-[11px] text-[#434652]">Maps issue to ward department</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#f3f3f6] p-4 border border-[#e2e2e5] flex flex-col @xl:flex-row items-start @xl:items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-bold text-[#1a1c1e]">
                Ready to test AI triage or file an anonymous alert?
              </p>
              <p className="text-[12px] text-[#434652]">
                Log in for full AI Photo Analyzer, or submit anonymously right away.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'ai-analyzer' : 'login')}
                className="px-4 py-2 rounded-full bg-[#003b95] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
              >
                {isAuthenticated ? 'Open AI Analyzer' : 'Please Login'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sos-dispatcher')}
                className="px-4 py-2 rounded-full bg-[#ba1a1a] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Report Anon
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Live Feed Snapshot (Named & Anonymous Reports in Feed) */}
      <section id="live-feed-preview" className="space-y-4">
        <div className="flex flex-col @2xl:flex-row @2xl:items-end justify-between gap-2 px-1">
          <div>
            <span className="text-[12px] font-semibold text-[#003b95]">
              Direct From Citizens &amp; Anonymous Witnesses
            </span>
            <h2 className="text-[20px] @2xl:text-[26px] font-bold text-[#1a1c1e] tracking-tight">
              Recent City &amp; Anonymous Feed
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('sos-dispatcher')}
              className="px-3.5 py-2 rounded-full bg-[#ffdad6] text-[#93000a] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              + Report Anonymously
            </button>
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'feed' : 'login')}
              className="px-4 py-2 rounded-full bg-[#003b95] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              {isAuthenticated ? 'Open Full Feed ->' : 'Please Login for Full Feed ->'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-3.5">
          {posts.slice(0, 4).map((post) => {
            const safeLink = isSafeHttpUrl(post.locationUrl) ? post.locationUrl : undefined;
            return (
              <article
                key={post.id}
                className="bg-[#ffffff] rounded-2xl border border-[#eeeef0] p-4 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CivicImage
                        src={post.avatarUrl}
                        alt={post.author}
                        className="w-9 h-9 rounded-full object-cover border border-[#eeeef0] shrink-0"
                        fallbackIcon={post.anonymous ? 'shield_person' : 'person'}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[13px] font-bold text-[#1a1c1e] truncate">
                            {post.author}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              post.anonymous
                                ? 'bg-[#ffdad6] text-[#93000a]'
                                : 'bg-[#dae2ff] text-[#002768]'
                            }`}
                          >
                            {post.anonymous ? 'Anonymous Tag' : post.authorBadge || 'Citizen'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#747783] truncate">
                          {post.ward ? `${post.ward} · ` : ''}
                          {post.location} · {post.timeAgo}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f3f3f6] text-[#434652] text-[10px] font-bold shrink-0">
                      {post.category}
                    </span>
                  </div>

                  <p className="text-[13px] text-[#1a1c1e] leading-relaxed line-clamp-2">
                    {post.description}
                  </p>

                  {post.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setZoomPhoto({
                          src: post.imageUrl,
                          title: `${post.author} · ${post.category}`,
                          subtitle: `${post.ward ? `${post.ward} · ` : ''}${post.location}`,
                        })
                      }
                      className="relative w-full h-40 rounded-xl overflow-hidden bg-[#eeeef0] cursor-pointer group"
                    >
                      <CivicImage
                        src={post.imageUrl}
                        alt={post.imageAlt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        fallbackIcon="photo"
                      />
                      <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/75 text-white text-[10px] font-semibold flex items-center gap-1">
                        <Icon name="zoom_in" className="text-[13px]" />
                        <span>Preview</span>
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f3f3f6] text-[11px] font-semibold">
                  <span className="text-[#004c25] truncate">{post.departmentLabel}</span>
                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#003b95] hover:underline shrink-0"
                    >
                      <Icon name="location_on" className="text-[14px]" />
                      <span>Location URL</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 6: Official Brand Logos & Role Access */}
      <section
        id="brand-logos"
        className="bg-[#ffffff] rounded-2xl p-5 @2xl:p-6 border border-[#eeeef0] shadow-xs space-y-5"
      >
        <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3">
          <div>
            <span className="text-[12px] font-semibold text-[#003b95]">
              Our App, Our City, Our Responsibility
            </span>
            <h2 className="text-[19px] @2xl:text-[22px] font-bold text-[#1a1c1e]">
              Official Logos &amp; Verified Access Roles
            </h2>
          </div>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="self-start @2xl:self-auto px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Please Login →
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
              <h3 className="text-[14px] font-bold text-[#1a1c1e]">Citizen Portal</h3>
              <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Sign in as a citizen to upload photos with preview, post with your name &amp; tags,
                and track your tickets.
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
                Dedicated Admin login with separate Anonymous Reports tab, reported ward, location,
                and map URL inspection.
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
              <h3 className="text-[14px] font-bold text-[#1a1c1e]">Anonymous Guest Shield</h3>
              <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Zero-trace anonymous reporting works immediately without login and publishes straight
                to city feeds.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Our City, Our Responsibility Charter */}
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
          <span className="font-semibold text-[#1a1c1e]">Our App, Our City</span>
          <span aria-hidden="true">·</span>
          <span>Our City, Our Responsibility</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-medium">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="hover:text-[#003b95] cursor-pointer"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sos-dispatcher')}
            className="text-[#ba1a1a] font-semibold cursor-pointer"
          >
            Report Anonymously
          </button>
          {!isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="text-[#003b95] font-semibold cursor-pointer"
              >
                Please Login
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="hover:text-[#003b95] cursor-pointer"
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

      <ImagePreviewModal
        src={zoomPhoto?.src || null}
        title={zoomPhoto?.title}
        subtitle={zoomPhoto?.subtitle}
        onClose={() => setZoomPhoto(null)}
      />
    </div>
  );
}
