import { useMemo, useState } from 'react';
import type { CityName, FeedPost, NavScreen, PriorityLogItem } from '../types/civic';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { ResponsibilityCharterSection } from '../components/ResponsibilityCharterSection';
import type { CivicPledge } from '../utils/firebaseCivic';
import { isSafeHttpUrl } from '../utils/locationHelper';

interface FeedScreenProps {
  city: CityName;
  ward: string;
  posts: FeedPost[];
  priorityLog: PriorityLogItem[];
  firebaseReady: boolean;
  firebaseUserUid: string | null;
  pledges: CivicPledge[];
  onGoogleSignIn: () => Promise<void>;
  onAddPledge: (pledgeTitle: string, commitment: string) => Promise<void>;
  onDeletePledge: (pledgeId: string) => Promise<void>;
  onUpvotePost: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onUpvotePriority: (logId: string) => void;
  onNavigate: (screen: NavScreen) => void;
  onShowToast: (msg: string) => void;
}

const CATEGORIES = [
  { id: 'All', label: 'All Reports', icon: 'apps' },
  { id: 'Anonymous', label: 'Anonymous', icon: 'shield_person' },
  { id: 'Water', label: 'Water', icon: 'water_drop', count: 14 },
  { id: 'Potholes', label: 'Potholes', icon: 'construction', count: 9 },
  { id: 'Fires', label: 'Fires', icon: 'local_fire_department', count: 2 },
  { id: 'Lighting', label: 'Lighting', icon: 'lightbulb' },
  { id: 'Women Safety', label: 'Women Safety', icon: 'shield' },
  { id: 'Traffic', label: 'Traffic', icon: 'traffic' },
  { id: 'Transportation', label: 'Transportation', icon: 'directions_bus' },
] as const;

export function FeedScreen({
  city,
  ward,
  posts,
  priorityLog,
  firebaseReady,
  firebaseUserUid,
  pledges,
  onGoogleSignIn,
  onAddPledge,
  onDeletePledge,
  onUpvotePost,
  onAddComment,
  onUpvotePriority,
  onNavigate,
  onShowToast,
}: FeedScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(
    null
  );

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesCat =
        activeCategory === 'All'
          ? true
          : activeCategory === 'Anonymous'
            ? Boolean(post.anonymous || post.author.toLowerCase().includes('anonymous'))
            : post.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        post.description.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        post.location.toLowerCase().includes(q) ||
        (post.ward || '').toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [posts, activeCategory, searchQuery]);

  const handleCommentSubmit = (postId: string) => {
    if (!commentDraft.trim()) return;
    onAddComment(postId, commentDraft.trim());
    setCommentDraft('');
  };

  return (
    <div className="flex flex-col w-full space-y-4 @2xl:space-y-5">
      {/* Top Quick Bar: Search + Quick Switchers */}
      <div className="flex flex-col @3xl:flex-row @3xl:items-center gap-2.5">
        <div className="flex-1 flex items-center gap-2 bg-[#ffffff] shadow-sm rounded-full px-3.5 py-2 border border-[#eeeef0] min-w-0">
          <Icon name="search" className="text-[#747783] text-[20px] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search issues, wards..."
            className="bg-transparent flex-1 min-w-0 text-[14px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="text-[#747783] hover:text-[#1a1c1e] cursor-pointer shrink-0"
            >
              <Icon name="close" className="text-[18px]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('live-map')}
            className="flex items-center gap-1 bg-[#e8e8ea] text-[#002768] pl-2 pr-1.5 py-1 rounded-full active:scale-95 transition-transform cursor-pointer shrink-0"
          >
            <Icon name="location_on" className="text-[14px]" />
            <span className="text-[11px] font-bold whitespace-nowrap">Sector 4</span>
            <span className="w-4 h-4 rounded-full bg-[#003b95] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              2
            </span>
          </button>
        </div>

        {/* Quick Navigation Strip for Mobile & Desktop */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('sos-dispatcher')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#ffdad6] text-[#93000a] text-[12px] font-semibold hover:bg-[#ffdad6]/70 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Icon name="shield_person" className="text-[16px]" />
            <span>Report Anonymously</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-issue')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#dae2ff] text-[#002768] text-[12px] font-semibold hover:bg-[#b2c5ff]/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Icon name="add_circle" className="text-[16px]" />
            <span>Report Issue</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('live-map')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#ffffff] border border-[#e2e2e5] text-[#1a1c1e] text-[12px] font-semibold hover:bg-[#f3f3f6] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Icon name="map" className="text-[16px] text-[#003b95]" />
            <span>Incident Map</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('status')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#ffffff] border border-[#e2e2e5] text-[#1a1c1e] text-[12px] font-semibold hover:bg-[#f3f3f6] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Icon name="fact_check" className="text-[16px] text-[#004c25]" />
            <span>My Status</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#003b95] text-white shadow-sm'
                  : 'bg-[#ffffff] text-[#434652] hover:bg-[#f3f3f6] border border-[#eeeef0]'
              }`}
            >
              <Icon
                name={cat.icon}
                className={`text-[16px] ${
                  isActive
                    ? 'text-white'
                    : cat.id === 'Water'
                      ? 'text-[#315ab4]'
                      : cat.id === 'Potholes'
                        ? 'text-[#994614]'
                        : cat.id === 'Fires'
                          ? 'text-[#ba1a1a]'
                          : 'text-[#747783]'
                }`}
              />
              <span>{cat.label}</span>
              {'count' in cat && (
                <span
                  className={`text-[11px] tabular-nums ml-0.5 ${
                    isActive ? 'text-[#dae2ff]' : 'text-[#747783]'
                  }`}
                >
                  {cat.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop 12-Col Layout: Priority Log + Citizen Watch Feed */}
      <div className="grid grid-cols-1 @4xl:grid-cols-12 gap-5 @2xl:gap-6 items-start">
        {/* Sector 4 Priority Log Spotlight Card */}
        <section className="@4xl:col-span-5 @4xl:sticky @4xl:top-20 bg-[#ffffff] rounded-2xl p-3.5 @2xl:p-4 shadow-sm border border-[#eeeef0] relative overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#003b95] text-white flex items-center justify-center shrink-0">
                <Icon name="neurology" className="text-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[15px] @2xl:text-[16px] font-bold text-[#1a1c1e] truncate">
                    Sector 4 Priority Log
                  </h2>
                  <span className="text-[11px] font-bold text-[#ba1a1a] tabular-nums shrink-0">
                    1,420
                  </span>
                </div>
                <p className="text-[12px] text-[#747783] truncate">
                  Real-time hazard queue · {city}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('live-map')}
              className="flex items-center gap-1 text-[#003b95] text-[12px] font-semibold hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <Icon name="map" className="text-[16px]" />
              <span>Map</span>
            </button>
          </div>

          <div className="space-y-2">
            {priorityLog.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-[#f3f3f6] rounded-xl flex flex-col gap-2 hover:bg-[#eeeef0] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                        item.urgencyLabel === 'Critical'
                          ? 'bg-[#ba1a1a] text-white'
                          : item.urgencyLabel === 'Urgent'
                            ? 'bg-[#ffdad6] text-[#93000a]'
                            : 'bg-[#ffdbcb] text-[#793100]'
                      }`}
                    >
                      {item.urgencyLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('status')}
                      className="text-[13px] font-semibold text-[#1a1c1e] truncate hover:text-[#003b95] text-left cursor-pointer"
                    >
                      {item.title}
                    </button>
                  </div>
                  <span className="text-[11px] text-[#747783] shrink-0 tabular-nums">
                    {item.timeAgo}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#434652]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="flex items-center gap-1 font-medium">
                      <Icon name={item.categoryIcon} className="text-[14px] text-[#003b95]" />
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#004c25] font-semibold tabular-nums">
                      AI {item.aiConfidence}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-[#003b95]">{item.status}</span>
                    <button
                      type="button"
                      onClick={() => onUpvotePriority(item.id)}
                      className={`flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                        item.upvoted
                          ? 'bg-[#003b95] text-white'
                          : 'bg-[#ffffff] text-[#434652] hover:bg-[#dae2ff]'
                      }`}
                    >
                      <Icon name="arrow_upward" className="text-[13px]" />
                      <span>{item.upvotes}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Citizen Watch Feed */}
        <section className="@4xl:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[19px] @2xl:text-[20px] font-bold text-[#1a1c1e]">
              Citizen Watch Feed
            </h1>
            <div className="text-[12px] text-[#747783] whitespace-nowrap">
              <span className="text-[#003b95] font-semibold">Urgency &amp; Distance</span>
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="bg-[#ffffff] rounded-2xl p-8 text-center border border-[#eeeef0] space-y-3">
              <Icon name="search_off" className="text-[32px] text-[#747783]" />
              <h3 className="text-[16px] font-semibold text-[#1a1c1e]">No matching reports</h3>
              <p className="text-[13px] text-[#747783]">
                Try clearing your category filter or search query.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-full bg-[#dae2ff] text-[#002768] text-[13px] font-semibold cursor-pointer"
              >
                Reset Feed Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="bg-[#ffffff] rounded-2xl p-4 shadow-sm border border-[#eeeef0] space-y-3"
                >
                  {/* Citizen Info Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <CivicImage
                          src={post.avatarUrl}
                          alt={post.author}
                          className="w-10 h-10 rounded-full object-cover"
                          fallbackIcon={post.anonymous ? 'shield_person' : 'person'}
                        />
                        {post.avatarVerifiedIcon && (
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full text-white flex items-center justify-center ${
                              post.anonymous ? 'bg-[#ba1a1a]' : 'bg-[#003317]'
                            }`}
                          >
                            <Icon name={post.avatarVerifiedIcon} className="text-[10px]" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[15px] font-bold text-[#1a1c1e] truncate">
                            {post.author}
                          </span>
                          {post.anonymous ? (
                            <span className="px-2 py-0.5 rounded-full bg-[#ffdad6] text-[#93000a] text-[10px] font-bold">
                              Anonymous Tag
                            </span>
                          ) : (
                            post.authorBadge && (
                              <span className="text-[11px] font-mono font-semibold text-[#003b95]">
                                {post.authorBadge}
                              </span>
                            )
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-[#f3f3f6] text-[#434652] text-[10px] font-semibold">
                            {post.category}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px] text-[#747783] truncate">
                          <span>
                            {post.ward ? `${post.ward} · ` : ''}
                            {post.location}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{post.timeAgo}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold shrink-0 ${
                        post.statusTone === 'primary'
                          ? 'bg-[#dae2ff] text-[#003b95]'
                          : post.statusTone === 'secondary'
                            ? 'bg-[#ffdbcb] text-[#994614]'
                            : post.statusTone === 'tertiary'
                              ? 'bg-[#97f7b1] text-[#00210d]'
                              : 'bg-[#e8e8ea] text-[#434652]'
                      }`}
                    >
                      {post.statusLabel}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-[14px] text-[#1a1c1e] leading-relaxed">{post.description}</p>

                  {/* Visual AI Diagnostic Snapshot (Click for Full Preview) */}
                  <button
                    type="button"
                    onClick={() =>
                      setZoomPhoto({
                        src: post.imageUrl,
                        title: `${post.author} · ${post.category}`,
                        subtitle: `${post.location} · ${post.aiOverlayText}`,
                      })
                    }
                    className="relative w-full h-48 @2xl:h-56 rounded-2xl overflow-hidden bg-[#eeeef0] block text-left cursor-pointer group"
                  >
                    <CivicImage
                      src={post.imageUrl}
                      alt={post.imageAlt}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      fallbackIcon="photo_camera"
                      fallbackLabel={post.category}
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/35 to-transparent pointer-events-none" />
                    <div className="absolute bottom-2.5 left-2.5 max-w-[calc(100%-96px)] flex items-center gap-1.5 bg-[#2f3133]/90 text-[#f0f0f3] backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-semibold">
                      <Icon name={post.aiOverlayIcon} className="text-[#97f7b1] text-[14px] shrink-0" />
                      <span className="truncate">{post.aiOverlayText}</span>
                    </div>
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 bg-black/70 text-white text-[10px] font-semibold px-2 py-1 rounded-full">
                      <Icon name="zoom_in" className="text-[13px]" />
                      <span>Preview</span>
                    </span>
                    {post.pinLabel && (
                      <div className="absolute top-2.5 right-2.5 max-w-[170px] bg-[#ffffff]/92 backdrop-blur-sm text-[#1a1c1e] text-[11px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1 shadow-xs">
                        <Icon name="pin_drop" className="text-[13px] text-[#003b95] shrink-0" />
                        <span className="truncate">{post.pinLabel}</span>
                      </div>
                    )}
                  </button>

                  {/* Engagement Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px] font-semibold text-[#434652]">
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => onUpvotePost(post.id)}
                        className={`flex items-center gap-1.5 min-h-[36px] active:scale-95 transition-transform cursor-pointer ${
                          post.liked ? 'text-[#003b95]' : 'text-[#747783] hover:text-[#1a1c1e]'
                        }`}
                      >
                        <Icon name="thumb_up" filled={Boolean(post.liked)} className="text-[18px]" />
                        <span className="tabular-nums">{post.upvotes}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsId((curr) => (curr === post.id ? null : post.id))
                        }
                        className="flex items-center gap-1.5 min-h-[36px] text-[#747783] hover:text-[#1a1c1e] transition-colors cursor-pointer"
                      >
                        <Icon name="chat_bubble" className="text-[18px]" />
                        <span className="tabular-nums">{post.comments.length}</span>
                      </button>

                      <button
                        type="button"
                        aria-label="Share report"
                        onClick={() =>
                          onShowToast(`Share link copied for ${post.author}'s ${post.category} report`)
                        }
                        className="flex items-center gap-1 min-h-[36px] text-[#747783] hover:text-[#1a1c1e] transition-colors cursor-pointer"
                      >
                        <Icon name="share" className="text-[18px]" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3 min-w-0">
                      {isSafeHttpUrl(post.locationUrl) && (
                        <a
                          href={post.locationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] text-[#003b95] font-semibold hover:underline shrink-0"
                        >
                          <Icon name="pin_drop" className="text-[15px]" />
                          <span>Map URL</span>
                        </a>
                      )}
                      <div className="flex items-center gap-1 text-[12px] text-[#004c25] font-medium min-w-0">
                        {post.departmentIcon && (
                          <Icon name={post.departmentIcon} className="text-[15px] shrink-0" />
                        )}
                        <span className="truncate">{post.departmentLabel}</span>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Comments Drawer */}
                  {openCommentsId === post.id && (
                    <div className="pt-3 border-t border-[#eeeef0] space-y-2.5">
                      {post.comments.length > 0 ? (
                        <div className="space-y-2">
                          {post.comments.map((c) => (
                            <div key={c.id} className="bg-[#f3f3f6] rounded-xl px-3 py-2 text-[12px]">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#1a1c1e]">{c.author}</span>
                                <span className="text-[#747783]">{c.timeAgo}</span>
                              </div>
                              <p className="text-[#434652] mt-0.5">{c.text}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[12px] text-[#747783]">
                          No citizen updates yet. Add a field observation below.
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCommentSubmit(post.id);
                          }}
                          placeholder="Add an update or landmark note..."
                          className="flex-1 bg-[#f3f3f6] rounded-full px-3.5 py-2 text-[12px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleCommentSubmit(post.id)}
                          className="px-3.5 py-2 rounded-full bg-[#003b95] text-white text-[12px] font-semibold cursor-pointer"
                        >
                          Post
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Our City, Our Responsibility Shared Charter */}
      <ResponsibilityCharterSection
        city={city}
        ward={ward}
        isAuthenticated
        firebaseReady={firebaseReady}
        firebaseUserUid={firebaseUserUid}
        pledges={pledges}
        onGoogleSignIn={onGoogleSignIn}
        onAddPledge={onAddPledge}
        onDeletePledge={onDeletePledge}
        onNavigate={onNavigate}
        compact
      />

      <ImagePreviewModal
        src={zoomPhoto?.src || null}
        title={zoomPhoto?.title}
        subtitle={zoomPhoto?.subtitle}
        onClose={() => setZoomPhoto(null)}
      />
    </div>
  );
}
