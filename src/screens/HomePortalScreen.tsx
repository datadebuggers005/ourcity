import { useMemo, useState } from 'react';
import type { FeedPost, NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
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

interface HomePortalScreenProps {
  user: UserProfile;
  isAuthenticated: boolean;
  resolvedCount: number;
  posts: FeedPost[];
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

export function HomePortalScreen({
  user,
  isAuthenticated,
  resolvedCount,
  posts,
  firebaseReady,
  firebaseUserUid,
  pledges,
  siteConfig = DEFAULT_SITE_CONFIG,
  onGoogleSignIn,
  onAddPledge,
  onDeletePledge,
  onNavigate,
  onSignOut,
}: HomePortalScreenProps) {
  const isAdmin = isAuthenticated && user.role === 'admin';
  const [feedFilter, setFeedFilter] = useState<'all' | 'anonymous' | 'citizen'>('all');
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(
    null
  );

  const filteredPosts = useMemo(() => {
    if (feedFilter === 'anonymous') {
      return posts.filter((p) => Boolean(p.anonymous));
    }
    if (feedFilter === 'citizen') {
      return posts.filter((p) => !p.anonymous);
    }
    return posts;
  }, [posts, feedFilter]);

  const anonymousCount = useMemo(() => posts.filter((p) => Boolean(p.anonymous)).length, [posts]);

  return (
    <div className="flex flex-col w-full space-y-6 pb-8">
      {/* Main Civic Portal Overview Card */}
      <section className="bg-[#ffffff] rounded-3xl p-5 sm:p-7 border border-[#e2e2e5] shadow-xs space-y-6">
        <div className="flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <CivicImage
                src={STITCH_ASSETS.logoBanner}
                alt="Our City, Our Responsibility"
                className="h-9 w-auto object-contain rounded-lg"
                fallbackIcon="location_city"
              />
              <span className="text-[12.5px] font-semibold text-[#003b95]">
                {siteConfig.appBrandName} · {siteConfig.tagline}
              </span>
            </div>
            <h1 className="text-[24px] sm:text-[30px] font-bold text-[#1a1c1e] leading-tight tracking-tight">
              {siteConfig.heroTitle}
            </h1>
            <p className="text-[14px] text-[#434652] leading-relaxed">
              {siteConfig.heroSubtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row @3xl:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#002768] hover:bg-[#001847] text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon name="rocket_launch" className="text-[18px] text-[#97f7b1]" />
              <span>View Interactive Landing (/landing)</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sos-dispatcher')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon name="shield_person" className="text-[18px]" />
              <span>Report Anonymously (No Login)</span>
            </button>
          </div>
        </div>

        {/* Live Metrics & Quick Entry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-[#eeeef0]">
          <div className="p-3.5 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0]">
            <span className="block text-[22px] font-bold text-[#002768] tabular-nums">
              {siteConfig.resolvedBaseCount + resolvedCount}
            </span>
            <span className="block text-[12px] text-[#434652] mt-0.5">Problems Resolved</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0]">
            <span className="block text-[22px] font-bold text-[#004c25] tabular-nums">
              {siteConfig.aiAccuracyRate}
            </span>
            <span className="block text-[12px] text-[#434652] mt-0.5">AI Triage Accuracy</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0]">
            <span className="block text-[22px] font-bold text-[#994614] tabular-nums">
              {siteConfig.triageSpeedLabel}
            </span>
            <span className="block text-[12px] text-[#434652] mt-0.5">Photo Triage Speed</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#f9f9fc] border border-[#eeeef0]">
            <span className="block text-[22px] font-bold text-[#ba1a1a] tabular-nums">
              {anonymousCount}
            </span>
            <span className="block text-[12px] text-[#434652] mt-0.5">Anonymous Reports Live</span>
          </div>
        </div>

        {/* Action Shortcuts */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate(isAdmin ? 'admin-console' : 'feed')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Icon
                  name={isAdmin ? 'admin_panel_settings' : 'dynamic_feed'}
                  className="text-[18px]"
                />
                <span>{isAdmin ? 'Open Admin Console' : 'Open Live City Feed'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('report-issue')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#f3f3f6] hover:bg-[#dae2ff]/60 text-[#002768] text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Icon name="add_a_photo" className="text-[18px]" />
                <span>Report &amp; Preview Photo</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai-analyzer')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#1a1c1e] text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Icon name="neurology" className="text-[18px] text-[#003b95]" />
                <span>AI Hazard Analyzer</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Icon name="login" className="text-[18px]" />
                <span>Please Login</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#ffffff] border border-[#e2e2e5] hover:bg-[#f3f3f6] text-[#002768] text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Icon name="person_add" className="text-[18px]" />
                <span>Create Account</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#1a1c1e] text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Icon name="auto_awesome" className="text-[18px] text-[#003b95]" />
                <span>How It Works</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Official Portals Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#ffffff] border border-[#eeeef0] flex items-center gap-3.5">
          <CivicImage
            src={STITCH_ASSETS.logoRound}
            alt="Our City Citizen Logo"
            className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#f9f9fc] p-1 border border-[#e2e2e5]"
            fallbackIcon="location_city"
          />
          <div className="min-w-0">
            <h2 className="text-[14px] font-bold text-[#1a1c1e]">Citizen Portal</h2>
            <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
              Upload photos with preview, attach Google Maps links, and track ticket progress.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#ffffff] border border-[#eeeef0] flex items-center gap-3.5">
          <CivicImage
            src={STITCH_ASSETS.logoAdmin}
            alt="Our City Municipal Admin Logo"
            className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#f9f9fc] p-1 border border-[#e2e2e5]"
            fallbackIcon="admin_panel_settings"
          />
          <div className="min-w-0">
            <h2 className="text-[14px] font-bold text-[#1a1c1e]">Admin Reports Console</h2>
            <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
              Separate Anonymous Reports tab with reported ward, street address, and map links.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#ffffff] border border-[#eeeef0] flex items-center gap-3.5">
          <CivicImage
            src={STITCH_ASSETS.logoShield}
            alt="Anonymous Guest Shield"
            className="w-12 h-12 rounded-xl object-contain shrink-0 bg-[#f9f9fc] p-1 border border-[#e2e2e5]"
            fallbackIcon="shield"
          />
          <div className="min-w-0">
            <h2 className="text-[14px] font-bold text-[#1a1c1e]">Anonymous Guest Shield</h2>
            <p className="text-[12px] text-[#434652] mt-0.5 leading-snug">
              EXIF-wiped guest reporting works immediately with zero login required.
            </p>
          </div>
        </div>
      </section>

      {/* Live City & Anonymous Feed Preview */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[12px] font-semibold text-[#003b95]">
              Direct From Citizens &amp; Anonymous Witnesses
            </span>
            <h2 className="text-[20px] font-bold text-[#1a1c1e] tracking-tight">
              Recent City &amp; Anonymous Feed
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPosts.slice(0, 4).map((post) => {
            const safeLink = isSafeHttpUrl(post.locationUrl) ? post.locationUrl : undefined;
            return (
              <article
                key={post.id}
                className="bg-[#ffffff] rounded-2xl border border-[#e2e2e5] p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <CivicImage
                      src={post.avatarUrl}
                      alt={post.author}
                      className="w-9 h-9 rounded-full object-cover border border-[#e2e2e5] shrink-0"
                      fallbackIcon={post.anonymous ? 'shield_person' : 'person'}
                    />
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold text-[#1a1c1e] truncate">
                        {post.author}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#747783]">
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
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        fallbackIcon="photo"
                      />
                      <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold flex items-center gap-1">
                        <Icon name="zoom_in" className="text-[14px]" />
                        <span>Preview</span>
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f3f3f6] text-[12px] font-semibold">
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
      </section>

      {/* Our City, Our Responsibility Charter */}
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

      {/* Quiet Portal Footer */}
      <footer className="pt-4 border-t border-[#e2e2e5] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#747783]">
        <div className="flex items-center gap-2">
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

        <div className="flex flex-wrap items-center gap-4 font-medium">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-[#003b95] font-semibold hover:underline cursor-pointer whitespace-nowrap"
          >
            Interactive Landing (/landing)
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
          {isAuthenticated && (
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
  );
}
