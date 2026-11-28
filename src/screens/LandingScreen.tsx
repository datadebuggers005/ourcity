import { useMemo, useState } from 'react';
import { motion, MotionConfig, useScroll, useSpring } from 'motion/react';
import type { CityName, FeedPost, Jurisdiction, NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import heroCivicCityImg from '../assets/images/hero_civic_city_1795885575838.jpg';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { ResponsibilityCharterSection } from '../components/ResponsibilityCharterSection';
import {
  DEFAULT_SITE_CONFIG,
  type CivicPledge,
  type SiteConfigData,
} from '../utils/firebaseCivic';
import { isSafeHttpUrl } from '../utils/locationHelper';

interface LandingScreenProps {
  user: UserProfile;
  isAuthenticated: boolean;
  resolvedCount: number;
  posts: FeedPost[];
  jurisdictions?: Jurisdiction[];
  firebaseReady: boolean;
  firebaseUserUid: string | null;
  pledges: CivicPledge[];
  siteConfig?: SiteConfigData;
  onGoogleSignIn: () => Promise<void>;
  onAddPledge: (pledgeTitle: string, commitment: string) => Promise<void>;
  onDeletePledge: (pledgeId: string) => Promise<void>;
  onNavigate: (screen: NavScreen) => void;
  onSignOut: () => void;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: 'add_a_photo',
    title: '01. Capture or Report Anonymously',
    desc: 'Upload a street hazard photo with instant live preview, paste a Google Maps URL or GPS pin, or submit anonymously as a guest with zero sign-in.',
  },
  {
    step: '02',
    icon: 'neurology',
    title: '02. AI Vision Analyzes Severity',
    desc: 'Computer vision measures pothole depth, pressurized pipe runoff, or electrical arc risks, assigns confidence, and selects the exact municipal squad.',
  },
  {
    step: '03',
    icon: 'dynamic_feed',
    title: '03. Live City Feed & Ward Dispatch',
    desc: 'Anonymous guest reports and verified citizen submissions publish immediately into the public feed with ward, street, and category metadata.',
  },
  {
    step: '04',
    icon: 'verified',
    title: '04. Verified Resolution & Audit',
    desc: 'City officials inspect reported wards, street coordinates, and photo evidence in the Admin Console before closing tickets publicly.',
  },
];

const PROBLEM_CATEGORIES = [
  {
    icon: 'water_drop',
    title: 'Water Main & Pipe Leaks',
    desc: 'Burst supply lines, clean water wastage, and hydrant pressure failures.',
    dept: 'Water & Hydraulic Works',
  },
  {
    icon: 'construction',
    title: 'Potholes & Damaged Roads',
    desc: 'Deep asphalt craters, broken dividers, and two-wheeler skid hazards.',
    dept: 'Roads & Highway Division',
  },
  {
    icon: 'local_fire_department',
    title: 'Fires & Electrical Hazards',
    desc: 'Sparking feeder boxes, exposed street cables, and thermal smoke alerts.',
    dept: 'Fire & Grid Safety Wing',
  },
  {
    icon: 'waves',
    title: 'Storm Drains & Flooding',
    desc: 'Silted catch basins, overflowing manholes, and monsoon waterlogging.',
    dept: 'Stormwater Division',
  },
  {
    icon: 'delete_outline',
    title: 'Garbage & Public Sanitation',
    desc: 'Overflowing community bins, missed collection, and bio-waste spills.',
    dept: 'Sanitation & Solid Waste',
  },
  {
    icon: 'lightbulb',
    title: 'Dark Streets & Faulty Poles',
    desc: 'Blackout alleyways, broken pedestrian lamps, and unsafe crossings.',
    dept: 'Grid & Streetlighting',
  },
];

const RESOLVED_CASES = [
  {
    id: 'res-1',
    title: 'Main Street Water Main Sealed',
    ward: 'Sector 4 Market · Mumbai',
    department: 'Water & Hydraulic Works',
    resolutionTime: 'Resolved in 42 mins',
    outcome: 'Pressure valve isolated and pipeline clamped ahead of peak evening traffic.',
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
    title: 'Transformer Panel Hazard Secured',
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

const AI_STAGES = [
  {
    id: 'vision',
    label: '01. Vision Detection',
    title: 'Automated Bounding & Depth Estimation',
    desc: 'Detects potholes, pipe bursts, sparking transformers, and overflowing dumps directly from phone photos with measurable severity sizing.',
    metricLabel: 'Depth Scan: 4.8 cm · 98% Confidence',
    badge: 'Roads & Highway Division',
    image: STITCH_ASSETS.samplePotholeBox,
    imageAlt: 'AI bounding box detecting asphalt road crater depth',
  },
  {
    id: 'geo',
    label: '02. Location URL & Ward',
    title: 'Instant Map Link & Ward Extraction',
    desc: 'Paste any Google Maps or OpenStreetMap URL—or tap current GPS—to resolve street addresses, latitude/longitude, and ward zones cleanly.',
    metricLabel: 'Ward 2 · 19.0607° N, 72.8362° E',
    badge: 'Automated Ward Routing',
    image: STITCH_ASSETS.miniMapSector4,
    imageAlt: 'Sector 4 ward geospatial routing perimeter map',
  },
  {
    id: 'shield',
    label: '03. EXIF Privacy Shield',
    title: 'Zero-Trace Metadata Scrubbing',
    desc: 'Anonymous guest submissions re-encode photos locally to wipe camera device tags and personal EXIF data before reaching the city feed.',
    metricLabel: 'EXIF Scrubbed · Zero Personal Trace',
    badge: 'Guest Anonymous Protection',
    image: STITCH_ASSETS.sampleWaterVector,
    imageAlt: 'AI vector triage and privacy-protected hazard submission card',
  },
] as const;

export function LandingScreen({
  user,
  isAuthenticated,
  resolvedCount,
  posts,
  jurisdictions = [],
  firebaseReady,
  firebaseUserUid,
  pledges,
  siteConfig = DEFAULT_SITE_CONFIG,
  onGoogleSignIn,
  onAddPledge,
  onDeletePledge,
  onNavigate,
  onSignOut,
}: LandingScreenProps) {
  const isAdmin = isAuthenticated && user.role === 'admin';
  const [activeAiStageId, setActiveAiStageId] = useState<'vision' | 'geo' | 'shield'>('vision');
  const [feedFilter, setFeedFilter] = useState<'all' | 'anonymous' | 'citizen'>('all');
  const [comparePercent, setComparePercent] = useState<number>(58);
  const [selectedExplorerCity, setSelectedExplorerCity] = useState<CityName>(user.city || 'Mumbai');
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(
    null
  );

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  const activeAiStage = useMemo(
    () => AI_STAGES.find((s) => s.id === activeAiStageId) || AI_STAGES[0],
    [activeAiStageId]
  );

  const explorerJurisdictions = useMemo(() => {
    const filtered = jurisdictions.filter((j) => j.city === selectedExplorerCity);
    return filtered.length > 0 ? filtered : jurisdictions.slice(0, 4);
  }, [jurisdictions, selectedExplorerCity]);

  const filteredPosts = useMemo(() => {
    if (feedFilter === 'anonymous') {
      return posts.filter((p) => Boolean(p.anonymous));
    }
    if (feedFilter === 'citizen') {
      return posts.filter((p) => !p.anonymous);
    }
    return posts;
  }, [posts, feedFilter]);

  const isDefaultHeroHeadline =
    siteConfig.heroTitle.toLowerCase().includes('civilised cities');

  return (
    <MotionConfig reducedMotion="user">
      {/* Smooth Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="fixed top-16 left-0 right-0 h-[3px] bg-gradient-to-r from-[#003b95] via-[#004c25] to-[#994614] origin-left z-40 pointer-events-none"
      />
      <div className="flex flex-col w-full space-y-14 lg:space-y-20 pb-10">
        {/* Section 1: Hero Proposition & Focal Visual */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch pt-2">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
            className="lg:col-span-6 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CivicImage
                  src={STITCH_ASSETS.logoBanner}
                  alt="Our City, Our Responsibility"
                  className="h-10 w-auto object-contain rounded-lg"
                  fallbackIcon="location_city"
                />
                <span className="text-[13px] font-semibold text-[#003b95]">
                  {siteConfig.tagline}
                </span>
              </div>

              <h1 className="text-[clamp(2.2rem,4.1vw,3.55rem)] font-bold text-[#1a1c1e] leading-[1.08] tracking-tight text-balance">
                {isDefaultHeroHeadline ? (
                  <>
                    We don&apos;t just solve problems. We build{' '}
                    <span className="text-[#003b95]">civilised cities</span>.
                  </>
                ) : (
                  siteConfig.heroTitle
                )}
              </h1>

              <p className="text-[15.5px] lg:text-[16.5px] text-[#434652] leading-relaxed max-w-xl">
                {siteConfig.heroSubtitle}
              </p>
            </div>

            <div className="space-y-6">
              {isAuthenticated ? (
                <div className="flex flex-wrap items-center gap-3">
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
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#ffffff] border border-[#e2e2e5] hover:bg-[#f3f3f6] text-[#1a1c1e] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="add_a_photo" className="text-[18px] text-[#003b95]" />
                    <span>Report &amp; Preview Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('sos-dispatcher')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#ffdad6]/75 hover:bg-[#ffdad6] text-[#93000a] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="shield_person" className="text-[18px]" />
                    <span>Report Anonymously</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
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
                    onClick={() => onNavigate('home')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#ffffff] border border-[#e2e2e5] hover:bg-[#f3f3f6] text-[#002768] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="apps" className="text-[18px]" />
                    <span>Open App Portal (/)</span>
                  </button>
                </div>
              )}

              {/* Clean Hairline KPI Proof Strip */}
              <div className="grid grid-cols-3 gap-6 pt-5 border-t border-[#e2e2e5]">
                <div>
                  <span className="block text-[24px] lg:text-[28px] font-bold text-[#002768] tabular-nums leading-none">
                    {siteConfig.resolvedBaseCount + resolvedCount}
                  </span>
                  <span className="block text-[12.5px] text-[#434652] mt-1.5">
                    Problems Resolved
                  </span>
                </div>
                <div>
                  <span className="block text-[24px] lg:text-[28px] font-bold text-[#004c25] tabular-nums leading-none">
                    {siteConfig.aiAccuracyRate}
                  </span>
                  <span className="block text-[12.5px] text-[#434652] mt-1.5">
                    AI Triage Accuracy
                  </span>
                </div>
                <div>
                  <span className="block text-[24px] lg:text-[28px] font-bold text-[#994614] tabular-nums leading-none">
                    {siteConfig.triageSpeedLabel}
                  </span>
                  <span className="block text-[12.5px] text-[#434652] mt-1.5">
                    Photo Triage Speed
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Hero Visual Carrier */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO }}
            className="lg:col-span-6 relative rounded-3xl overflow-hidden bg-[#002768] min-h-[340px] lg:min-h-[450px] border border-[#e2e2e5]"
          >
            <img
              src={heroCivicCityImg}
              alt="Clean modern urban boulevard with solar streetlights and smart civic infrastructure"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#001847]/90 via-[#001847]/30 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 text-white space-y-2.5">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-[#b2c5ff]">
                <span>{siteConfig.appBrandName}</span>
                <span aria-hidden="true">·</span>
                <span>Web &amp; Mobile Live Dispatch</span>
              </div>
              <p className="text-[17px] sm:text-[19px] font-bold leading-snug text-balance max-w-lg">
                Snap street hazards, extract GPS &amp; map links, and publish straight to verified
                municipal teams—named or zero-trace anonymous.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] text-[#dae2ff]">
                <span>Named Citizen Reports</span>
                <span aria-hidden="true">·</span>
                <span>Guest Anonymous Shield</span>
                <span aria-hidden="true">·</span>
                <span>Admin Ward Verification</span>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Section 2: How It Works */}
        <motion.section
          id="how-it-works"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="space-y-6 pt-6 border-t border-[#e2e2e5]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div>
              <span className="text-[13px] font-semibold text-[#003b95]">
                Our City, Our Responsibility Workflow
              </span>
              <h2 className="text-[24px] lg:text-[32px] font-bold text-[#1a1c1e] tracking-tight text-balance mt-0.5">
                How Our City Turns Reports Into Street Repairs
              </h2>
            </div>
            <p className="text-[14px] text-[#434652] max-w-md leading-relaxed">
              Built for both verified residents and anonymous witnesses to trigger real municipal
              action on the ground.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {HOW_IT_WORKS_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                className="bg-[#ffffff] rounded-2xl p-5 border border-[#e2e2e5] hover:-translate-y-1 transition-transform duration-200 flex flex-col justify-between space-y-5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-[#dae2ff]/70 text-[#003b95] flex items-center justify-center">
                    <Icon name={item.icon} className="text-[22px]" />
                  </div>
                  <span className="text-[12px] font-mono font-semibold text-[#747783] tabular-nums">
                    {item.step}
                  </span>
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-[#1a1c1e] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[13px] text-[#434652] leading-relaxed mt-1.5">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Section 3: What Problems We Resolve */}
        <motion.section
          id="problems-resolved"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="space-y-6 pt-6 border-t border-[#e2e2e5]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div>
              <span className="text-[13px] font-semibold text-[#004c25]">
                What Problems We Resolve
              </span>
              <h2 className="text-[24px] lg:text-[32px] font-bold text-[#1a1c1e] tracking-tight text-balance mt-0.5">
                Six Urban Hazards Routed &amp; Verified
              </h2>
            </div>
            <p className="text-[14px] text-[#434652] max-w-md leading-relaxed">
              Every issue category routes directly to water, highway, grid safety, stormwater, or
              sanitation squads.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PROBLEM_CATEGORIES.map((cat) => (
              <div
                key={cat.title}
                className="bg-[#ffffff] rounded-2xl p-5 border border-[#e2e2e5] hover:border-[#b2c5ff] transition-colors flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-[#f3f3f6] text-[#003b95] flex items-center justify-center shrink-0">
                  <Icon name={cat.icon} className="text-[22px]" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-[15px] font-bold text-[#1a1c1e]">{cat.title}</h3>
                  <p className="text-[13px] text-[#434652] leading-relaxed">{cat.desc}</p>
                  <p className="text-[12px] font-semibold text-[#003b95] pt-0.5">{cat.dept}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Proof of Impact: Resolved Cases */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {RESOLVED_CASES.map((item) => (
              <article
                key={item.id}
                className="bg-[#ffffff] rounded-2xl border border-[#e2e2e5] overflow-hidden hover:-translate-y-1 transition-transform duration-200 flex flex-col"
              >
                <div className="relative h-44 bg-[#eeeef0]">
                  <CivicImage
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    className="w-full h-full object-cover"
                    fallbackIcon="task_alt"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                  <span className="absolute bottom-3 left-3.5 text-[12px] font-semibold text-[#97f7b1]">
                    {item.resolutionTime}
                  </span>
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="text-[11.5px] text-[#747783]">
                      <span>{item.department}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.ward}</span>
                    </div>
                    <h3 className="text-[15.5px] font-bold text-[#1a1c1e] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[12.5px] text-[#434652] leading-relaxed">{item.outcome}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </motion.section>

        {/* Section 4: Interactive How AI Happens Showcase */}
        <motion.section
          id="how-ai-happens"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="bg-[#ffffff] rounded-3xl p-6 sm:p-8 lg:p-10 border border-[#e2e2e5] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <span className="text-[13px] font-semibold text-[#003b95]">
                How AI Happens Inside Our City
              </span>
              <h2 className="text-[24px] lg:text-[32px] font-bold text-[#1a1c1e] tracking-tight text-balance">
                From Street Photo to Verified Ward Dispatch in Seconds
              </h2>
              <p className="text-[14.5px] text-[#434652] leading-relaxed">
                Select any stage below to see how computer vision, map URL parsing, and privacy
                scrubbing prepare every report before municipal dispatch.
              </p>
            </div>

            {/* Interactive Stage Switcher */}
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#f3f3f6] rounded-xl">
              {AI_STAGES.map((stage) => {
                const active = activeAiStageId === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveAiStageId(stage.id)}
                    className={`flex-1 px-3 py-2 rounded-lg text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#ffffff] text-[#003b95] shadow-xs'
                        : 'text-[#434652] hover:text-[#1a1c1e]'
                    }`}
                  >
                    {stage.label}
                  </button>
                );
              })}
            </div>

            <motion.div
              key={activeAiStage.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="space-y-3 pt-1"
            >
              <h3 className="text-[18px] font-bold text-[#1a1c1e]">{activeAiStage.title}</h3>
              <p className="text-[14px] text-[#434652] leading-relaxed">{activeAiStage.desc}</p>
              <div className="flex flex-wrap items-center gap-3 text-[12.5px] font-semibold text-[#004c25] pt-1">
                <span>{activeAiStage.metricLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#003b95]">{activeAiStage.badge}</span>
              </div>
            </motion.div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'ai-analyzer' : 'login')}
                className="px-5 py-2.5 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isAuthenticated ? 'Open Live AI Analyzer' : 'Please Login to Try AI'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sos-dispatcher')}
                className="px-5 py-2.5 rounded-full bg-[#f3f3f6] hover:bg-[#ffdad6]/70 text-[#93000a] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Report Anonymously
              </button>
            </div>
          </div>

          {/* Animated Optical Scan Viewport */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative rounded-2xl overflow-hidden border border-[#e2e2e5] bg-[#001847] h-72 sm:h-80">
              <CivicImage
                src={activeAiStage.image}
                alt={activeAiStage.imageAlt}
                className="w-full h-full object-cover"
                fallbackIcon="neurology"
              />
              {/* Compositor-Only Smooth Optical Scan Line */}
              <motion.div
                aria-hidden="true"
                initial={{ y: -20 }}
                animate={{ y: 290 }}
                transition={{
                  duration: 2.8,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#97f7b1] to-transparent shadow-[0_0_16px_rgba(151,247,177,0.85)]"
              />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 flex flex-col justify-end">
                <span className="text-[11.5px] font-mono font-semibold text-[#97f7b1]">
                  {activeAiStage.metricLabel}
                </span>
                <p className="text-[15px] font-bold text-white mt-0.5">{activeAiStage.title}</p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Section 4B: Interactive Before / After Resolution Slider + Live City Coverage Explorer */}
        <motion.section
          id="before-after-civic"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Interactive Before / After Street Restoration Comparison */}
          <div className="lg:col-span-7 bg-[#ffffff] rounded-3xl p-6 sm:p-7 border border-[#e2e2e5] flex flex-col justify-between space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-[13px] font-semibold text-[#004c25]">
                  Interactive Street Impact Proof
                </span>
                <h2 className="text-[22px] lg:text-[26px] font-bold text-[#1a1c1e] tracking-tight mt-0.5">
                  Drag to Compare Hazard vs Verified Resolution
                </h2>
              </div>
              <span className="text-[12px] font-mono font-semibold text-[#003b95] tabular-nums">
                {comparePercent}% Restored View
              </span>
            </div>

            <div className="relative h-64 sm:h-72 rounded-2xl overflow-hidden border border-[#e2e2e5] bg-[#1a1c1e] select-none">
              {/* After Layer (Clean Urban Boulevard) */}
              <img
                src={heroCivicCityImg}
                alt="Restored urban street with clean asphalt and active streetlights"
                className="absolute inset-0 w-full h-full object-cover"
              />
              {/* Before Layer (Clipped by Slider) */}
              <div
                style={{ clipPath: `inset(0 ${100 - comparePercent}% 0 0)` }}
                className="absolute inset-0"
              >
                <CivicImage
                  src={STITCH_ASSETS.samplePotholeBox}
                  alt="Flagged road crater detected by AI vision before municipal repair"
                  className="w-full h-full object-cover"
                  fallbackIcon="construction"
                />
                <div className="absolute inset-0 bg-[#93000a]/20" />
              </div>

              {/* Vertical Divider Line */}
              <div
                style={{ left: `${comparePercent}%` }}
                className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.65)] pointer-events-none"
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#ffffff] text-[#002768] shadow-lg flex items-center justify-center border border-[#e2e2e5]">
                  <Icon name="compare_arrows" className="text-[18px]" />
                </div>
              </div>

              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#93000a]/90 text-white text-[11px] font-semibold">
                Before · AI Flagged Hazard
              </span>
              <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#004c25]/90 text-[#97f7b1] text-[11px] font-semibold">
                After · Verified Ward Fix
              </span>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="before-after-range"
                className="flex items-center justify-between text-[12px] font-semibold text-[#434652]"
              >
                <span>Slide to inspect AI hazard detection vs municipal repair completion</span>
                <span className="text-[#004c25]">Avg turnaround: 3.5 hrs</span>
              </label>
              <input
                id="before-after-range"
                type="range"
                min={5}
                max={95}
                value={comparePercent}
                onChange={(e) => setComparePercent(Number(e.target.value))}
                className="w-full accent-[#003b95] cursor-pointer"
              />
            </div>
          </div>

          {/* Live City & Ward Desk Explorer */}
          <div className="lg:col-span-5 bg-[#ffffff] rounded-3xl p-6 sm:p-7 border border-[#e2e2e5] flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div>
                <span className="text-[13px] font-semibold text-[#003b95]">
                  Live Municipal Network
                </span>
                <h2 className="text-[22px] font-bold text-[#1a1c1e] tracking-tight mt-0.5">
                  Active Ward Desks by City
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#f3f3f6] rounded-xl">
                {(['Mumbai', 'Pune', 'New Delhi', 'Bengaluru'] as const).map((cityName) => (
                  <button
                    key={cityName}
                    type="button"
                    onClick={() => setSelectedExplorerCity(cityName)}
                    className={`flex-1 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selectedExplorerCity === cityName
                        ? 'bg-[#ffffff] text-[#003b95] shadow-xs'
                        : 'text-[#434652] hover:text-[#1a1c1e]'
                    }`}
                  >
                    {cityName}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 flex-1">
              {explorerJurisdictions.slice(0, 4).map((jur) => (
                <div
                  key={jur.id}
                  className="p-3.5 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#dae2ff]/70 text-[#003b95] flex items-center justify-center shrink-0">
                      <Icon name={jur.icon} className="text-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold text-[#1a1c1e] truncate">
                        {jur.zoneName}
                      </p>
                      <p className="text-[11.5px] text-[#747783] truncate">
                        {jur.deskName} · {jur.city}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[13px] font-bold text-[#002768] tabular-nums">
                      {jur.activeReports} active
                    </span>
                    <span
                      className={`block text-[11px] font-semibold ${
                        jur.status === 'verified'
                          ? 'text-[#004c25]'
                          : jur.status === 'sos'
                            ? 'text-[#ba1a1a]'
                            : 'text-[#994614]'
                      }`}
                    >
                      {jur.status === 'verified'
                        ? 'Verified Desk'
                        : jur.status === 'sos'
                          ? 'SOS Priority'
                          : 'Dispatch Queue'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-full py-2.5 rounded-full bg-[#f3f3f6] hover:bg-[#dae2ff]/60 text-[#002768] text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Open Full Portal Sidebar (/) →
            </button>
          </div>
        </motion.section>

        {/* Section 5: Live City & Anonymous Feed Snapshot */}
        <motion.section
          id="live-feed-preview"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="space-y-5 pt-6 border-t border-[#e2e2e5]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <span className="text-[13px] font-semibold text-[#003b95]">
                Direct From Citizens &amp; Anonymous Witnesses
              </span>
              <h2 className="text-[24px] lg:text-[32px] font-bold text-[#1a1c1e] tracking-tight mt-0.5">
                Recent City &amp; Anonymous Feed
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 p-1 bg-[#eeeef0] rounded-xl">
                {(
                  [
                    { id: 'all', label: 'All Reports' },
                    { id: 'anonymous', label: 'Anonymous' },
                    { id: 'citizen', label: 'Citizen Verified' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFeedFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      feedFilter === tab.id
                        ? 'bg-[#ffffff] text-[#003b95] shadow-xs'
                        : 'text-[#434652] hover:text-[#1a1c1e]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('sos-dispatcher')}
                className="px-4 py-2 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-white text-[12.5px] font-semibold cursor-pointer whitespace-nowrap"
              >
                + Report Anonymously
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPosts.slice(0, 4).map((post) => {
              const safeLink = isSafeHttpUrl(post.locationUrl) ? post.locationUrl : undefined;
              return (
                <article
                  key={post.id}
                  className="bg-[#ffffff] rounded-2xl border border-[#e2e2e5] p-5 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <CivicImage
                          src={post.avatarUrl}
                          alt={post.author}
                          className="w-10 h-10 rounded-full object-cover border border-[#e2e2e5] shrink-0"
                          fallbackIcon={post.anonymous ? 'shield_person' : 'person'}
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-[#1a1c1e] truncate">
                            {post.author}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#747783]">
                            <span
                              className={
                                post.anonymous ? 'font-semibold text-[#93000a]' : 'text-[#003b95]'
                              }
                            >
                              {post.anonymous ? 'Anonymous Tag' : post.authorBadge || 'Citizen'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{post.category}</span>
                            {post.ward && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{post.ward}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{post.timeAgo}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-[13.5px] text-[#1a1c1e] leading-relaxed line-clamp-2">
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
                        className="relative w-full h-44 rounded-xl overflow-hidden bg-[#eeeef0] cursor-pointer group"
                      >
                        <CivicImage
                          src={post.imageUrl}
                          alt={post.imageAlt}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          fallbackIcon="photo"
                        />
                        <span className="absolute bottom-2.5 right-2.5 px-3 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold flex items-center gap-1">
                          <Icon name="zoom_in" className="text-[14px]" />
                          <span>Preview Photo</span>
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#f3f3f6] text-[12px] font-semibold">
                    <span className="text-[#004c25] truncate">
                      {post.departmentLabel} · {post.location}
                    </span>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#003b95] hover:underline shrink-0 whitespace-nowrap"
                      >
                        <Icon name="location_on" className="text-[15px]" />
                        <span>Location URL</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </motion.section>

        {/* Section 6: Official Brand Logos & Role Access */}
        <section
          id="brand-logos"
          className="bg-[#ffffff] rounded-3xl p-6 sm:p-8 border border-[#e2e2e5] space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <span className="text-[13px] font-semibold text-[#003b95]">
                {siteConfig.appBrandName}
              </span>
              <h2 className="text-[22px] lg:text-[26px] font-bold text-[#1a1c1e] mt-0.5">
                Official Portals &amp; Verified Access Roles
              </h2>
            </div>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="self-start lg:self-auto px-5 py-2.5 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Please Login →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0] flex items-center gap-3.5">
              <CivicImage
                src={STITCH_ASSETS.logoRound}
                alt="Our City Citizen Logo"
                className="w-14 h-14 rounded-2xl object-cover shrink-0 bg-white p-1 border border-[#e2e2e5]"
                fallbackIcon="location_city"
              />
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-[#1a1c1e]">Citizen Portal</h3>
                <p className="text-[12.5px] text-[#434652] mt-0.5 leading-snug">
                  Sign in as a citizen to upload photos with preview, post with your name &amp;
                  tags, and track ticket progress.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0] flex items-center gap-3.5">
              <CivicImage
                src={STITCH_ASSETS.logoAdmin}
                alt="Our City Municipal Admin Logo"
                className="w-14 h-14 rounded-2xl object-cover shrink-0 bg-white p-1 border border-[#e2e2e5]"
                fallbackIcon="admin_panel_settings"
              />
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-[#1a1c1e]">Admin Reports Console</h3>
                <p className="text-[12.5px] text-[#434652] mt-0.5 leading-snug">
                  Dedicated Admin console with a separate Anonymous Reports tab, reported ward,
                  street location, and map URL inspection.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0] flex items-center gap-3.5">
              <CivicImage
                src={STITCH_ASSETS.logoShield}
                alt="Our City, Our Responsibility Shield"
                className="w-14 h-14 rounded-2xl object-contain shrink-0 bg-white p-1 border border-[#e2e2e5]"
                fallbackIcon="shield"
              />
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-[#1a1c1e]">Anonymous Guest Shield</h3>
                <p className="text-[12.5px] text-[#434652] mt-0.5 leading-snug">
                  Zero-trace anonymous reporting works immediately without login and publishes
                  directly into city feeds.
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

        {/* Quiet Footer */}
        <footer className="pt-6 border-t border-[#e2e2e5] flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-[#747783]">
          <div className="flex items-center gap-2.5">
            <CivicImage
              src={STITCH_ASSETS.logoRound}
              alt="Our City"
              className="w-5 h-5 rounded-full object-cover"
              fallbackIcon="location_city"
            />
            <span className="font-semibold text-[#1a1c1e]">Our City</span>
            <span aria-hidden="true">·</span>
            <span>{siteConfig.tagline}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-[#003b95] font-semibold hover:underline cursor-pointer whitespace-nowrap"
            >
              App Portal (/)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sos-dispatcher')}
              className="text-[#ba1a1a] font-semibold cursor-pointer whitespace-nowrap"
            >
              Report Anonymously
            </button>
            {!isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="text-[#003b95] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Please Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="hover:text-[#003b95] cursor-pointer whitespace-nowrap"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="text-[#ba1a1a] font-semibold cursor-pointer whitespace-nowrap"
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
    </MotionConfig>
  );
}
