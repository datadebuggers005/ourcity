import { useState } from 'react';
import type { CivicTicket, NavScreen, UserProfile } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';

interface ProfileScreenProps {
  user: UserProfile;
  tickets: CivicTicket[];
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onSignOut: () => void;
  onNavigate: (screen: NavScreen) => void;
  onShowToast: (msg: string) => void;
}

const CONTRIBUTIONS = [
  {
    title: 'Pothole Report Verified by AI',
    badge: 'Awarded',
    badgeClass: 'bg-[#97f7b1] text-[#005229]',
    iconBg: 'bg-[#97f7b1] text-[#005229]',
    icon: 'auto_awesome',
    detail: 'Automatic analysis bonus for Sector 4 · +50 pts · Nov 24, 2026',
  },
  {
    title: 'Water Leakage Resolved',
    badge: 'Earned',
    badgeClass: 'bg-[#dae2ff] text-[#0e419b]',
    iconBg: 'bg-[#dae2ff] text-[#0e419b]',
    icon: 'task_alt',
    detail: 'Complaint #8821 marked fixed by crew · +100 pts · Nov 18, 2026',
  },
  {
    title: 'Community Fire Hazard Alert',
    badge: 'Earned',
    badgeClass: 'bg-[#dae2ff] text-[#0e419b]',
    iconBg: 'bg-[#ffdbcb] text-[#793100]',
    icon: 'campaign',
    detail: 'Early warning submission in City Center · +75 pts · Nov 10, 2026',
  },
];

const RECENT_POSTS = [
  {
    author: 'Rahul Sharma',
    time: '2d ago',
    avatar: STITCH_ASSETS.rahulAvatar,
    text: 'Water crew arrived at Central Market! Thanks for the quick dispatch.',
  },
  {
    author: 'Priya Nair',
    time: '3d ago',
    avatar: STITCH_ASSETS.priyaAvatar,
    text: 'Streetlights along Sector 4 Park Lane are finally back on tonight.',
  },
  {
    author: 'Amit Patel',
    time: '5d ago',
    avatar: STITCH_ASSETS.amitAvatar,
    text: "Upvoted the Metro Station pothole report—let's get this fixed!",
  },
];

export function ProfileScreen({
  user,
  tickets,
  onUpdateProfile,
  onSignOut,
  onNavigate,
  onShowToast,
}: ProfileScreenProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(user.name);
  const [draftWard, setDraftWard] = useState(user.ward);
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(
    null
  );

  const isAdmin = user.role === 'admin';
  const myTickets = isAdmin
    ? tickets
    : tickets.filter(
        (t) => t.citizenId.includes(user.citizenId) || t.citizenId === 'Anonymous'
      );

  const handleSaveProfile = () => {
    if (!draftName.trim()) {
      onShowToast('Name cannot be empty.');
      return;
    }
    onUpdateProfile({
      name: draftName.trim(),
      ward: draftWard.trim() || user.ward,
    });
    setEditing(false);
    onShowToast('Profile updated.');
  };

  return (
    <div className="flex flex-col w-full gap-5 pb-6">
      {/* 1. Detail Header & Citizen Stat Strip */}
      <section className="flex flex-col gap-4 bg-[#ffffff] rounded-2xl p-4 @2xl:p-5 shadow-sm border border-[#eeeef0]">
        <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <CivicImage
                src={user.avatarUrl}
                alt={user.name}
                className="w-14 h-14 @2xl:w-16 @2xl:h-16 rounded-full object-cover shadow-sm"
                fallbackIcon="person"
              />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#004c25] text-white flex items-center justify-center shadow-sm">
                <Icon name="verified" filled className="text-[14px]" />
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[19px] @2xl:text-[20px] font-semibold text-[#1a1c1e] truncate">
                  {user.name}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#dae2ff] text-[#0e419b] text-[10px] font-bold uppercase whitespace-nowrap">
                  {isAdmin ? 'Verified Admin' : 'Verified Citizen'}
                </span>
              </div>
              <p className="text-[12px] text-[#434652] truncate mt-0.5">
                ID {user.citizenId} · {user.ward} · {user.city}
              </p>
            </div>
          </div>

          <div className="flex flex-col @xl:flex-row items-stretch @xl:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftName(user.name);
                setDraftWard(user.ward);
                setEditing(true);
              }}
              className="bg-[#dae2ff] text-[#0e419b] text-[12px] font-semibold px-4 py-2 rounded-full hover:bg-[#b2c5ff] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              Edit Profile
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="bg-[#ffdad6]/75 text-[#93000a] text-[12px] font-semibold px-4 py-2 rounded-full hover:bg-[#ffdad6] active:scale-95 transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
            >
              <Icon name="logout" className="text-[16px]" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Citizen Stat Strip */}
        <div className="grid grid-cols-3 gap-2 bg-[#003b95] text-white rounded-2xl p-3.5 @2xl:p-4">
          <div className="flex flex-col items-center text-center">
            <span className="text-[22px] @2xl:text-[24px] font-bold tabular-nums">
              {user.complaintsCount}
            </span>
            <span className="text-[10px] @2xl:text-[11px] font-bold text-[#8cabff] uppercase">
              Complaints
            </span>
          </div>
          <div className="flex flex-col items-center text-center">
            <span className="text-[22px] @2xl:text-[24px] font-bold tabular-nums">
              {user.points}
            </span>
            <span className="text-[10px] @2xl:text-[11px] font-bold text-[#8cabff] uppercase">
              Points
            </span>
          </div>
          <div className="flex flex-col items-center text-center">
            <span className="text-[22px] @2xl:text-[24px] font-bold tabular-nums">
              {user.badgesCount}
            </span>
            <span className="text-[10px] @2xl:text-[11px] font-bold text-[#8cabff] uppercase">
              Badges
            </span>
          </div>
        </div>
      </section>

      {/* Portal Quick Actions */}
      <section className="grid grid-cols-1 @2xl:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('report-issue')}
          className="flex items-center justify-between p-3.5 rounded-2xl bg-[#ffffff] border border-[#eeeef0] hover:border-[#b2c5ff] text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="add_a_photo" className="text-[20px] text-[#003b95]" />
            <span className="text-[13px] font-semibold text-[#1a1c1e]">File Report &amp; Photo</span>
          </div>
          <Icon name="chevron_right" className="text-[18px] text-[#747783]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('volunteer-hub')}
          className="flex items-center justify-between p-3.5 rounded-2xl bg-[#ffffff] border border-[#eeeef0] hover:border-[#b2c5ff] text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="volunteer_activism" className="text-[20px] text-[#004c25]" />
            <span className="text-[13px] font-semibold text-[#1a1c1e]">Volunteer Hub</span>
          </div>
          <Icon name="chevron_right" className="text-[18px] text-[#747783]" />
        </button>
        {isAdmin ? (
          <button
            type="button"
            onClick={() => onNavigate('admin-console')}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-[#ffffff] border border-[#eeeef0] hover:border-[#b2c5ff] text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Icon name="admin_panel_settings" className="text-[20px] text-[#994614]" />
              <span className="text-[13px] font-semibold text-[#1a1c1e]">Admin Console</span>
            </div>
            <Icon name="chevron_right" className="text-[18px] text-[#747783]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('status')}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-[#ffffff] border border-[#eeeef0] hover:border-[#b2c5ff] text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Icon name="fact_check" className="text-[20px] text-[#994614]" />
              <span className="text-[13px] font-semibold text-[#1a1c1e]">Track My Reports</span>
            </div>
            <Icon name="chevron_right" className="text-[18px] text-[#747783]" />
          </button>
        )}
      </section>

      {/* 2. Submitted Complaints List with Uploaded Photo Thumbnails */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] font-semibold text-[#1a1c1e]">
              {isAdmin ? 'All Recent Reports' : 'My Submitted Complaints'}
            </h2>
            <span className="bg-[#e8e8ea] text-[#434652] text-[11px] font-bold px-2.5 py-0.5 rounded-full tabular-nums">
              {myTickets.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('status')}
            className="text-[12px] font-semibold text-[#003b95] hover:opacity-80 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {myTickets.slice(0, 3).map((t) => {
            const badgeStyle =
              t.status === 'Resolved'
                ? 'bg-[#97f7b1] text-[#005229]'
                : t.status === 'In Progress' || t.status === 'Dispatched'
                  ? 'bg-[#dae2ff] text-[#0e419b]'
                  : 'bg-[#ffdbcb] text-[#793100]';
            const iconBox =
              t.category === 'Water'
                ? 'bg-[#dae2ff] text-[#0e419b]'
                : t.category === 'Fires'
                  ? 'bg-[#97f7b1] text-[#005229]'
                  : 'bg-[#ffdbcb] text-[#793100]';
            const iconName =
              t.category === 'Water'
                ? 'water_drop'
                : t.category === 'Fires'
                  ? 'local_fire_department'
                  : 'report_problem';

            return (
              <article
                key={t.id}
                onClick={() => onNavigate('status')}
                className="flex items-start gap-3 bg-[#ffffff] rounded-2xl p-3.5 @2xl:p-4 shadow-sm border border-[#eeeef0] hover:border-[#b2c5ff] cursor-pointer"
              >
                {t.imageUrl ? (
                  <button
                    type="button"
                    aria-label={`Preview photo for ${t.ticketCode}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setZoomPhoto({
                        src: t.imageUrl!,
                        title: `${t.ticketCode} · ${t.title}`,
                        subtitle: t.subtitle,
                      });
                    }}
                    className="w-12 h-12 shrink-0 rounded-xl overflow-hidden border border-[#e2e2e5] cursor-pointer"
                  >
                    <CivicImage
                      src={t.imageUrl}
                      alt={t.title}
                      className="w-full h-full object-cover"
                      fallbackIcon={iconName}
                    />
                  </button>
                ) : (
                  <div
                    className={`w-10 h-10 @2xl:w-11 @2xl:h-11 shrink-0 rounded-xl flex items-center justify-center ${iconBox}`}
                  >
                    <Icon name={iconName} className="text-[20px] @2xl:text-[22px]" />
                  </div>
                )}
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-mono font-bold text-[#003b95]">
                      {t.ticketCode}
                    </span>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${badgeStyle}`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <h3 className="text-[14px] font-semibold text-[#1a1c1e] line-clamp-2 leading-snug">
                    {t.title}
                  </h3>
                  <p className="text-[12px] text-[#434652] line-clamp-1">
                    {t.subtitle} · {t.dateLabel}
                  </p>
                </div>
              </article>
            );
          })}

          {myTickets.length === 0 && (
            <div className="bg-[#ffffff] rounded-2xl p-5 border border-[#eeeef0] text-center space-y-2">
              <p className="text-[13px] text-[#434652]">No reports submitted from this account yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('report-issue')}
                className="px-4 py-2 rounded-full bg-[#003b95] text-white text-[12px] font-semibold cursor-pointer"
              >
                File a Complaint
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. Civic Contribution History & 4. Activity Timeline */}
      <div className="grid grid-cols-1 @4xl:grid-cols-2 gap-4">
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-[18px] font-semibold text-[#1a1c1e]">
                Civic Contribution History
              </h2>
              <span className="bg-[#e8e8ea] text-[#434652] text-[11px] font-bold px-2.5 py-0.5 rounded-full tabular-nums">
                {user.points}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {CONTRIBUTIONS.map((c) => (
              <article
                key={c.title}
                className="flex items-start gap-3 bg-[#f3f3f6] rounded-2xl p-3.5 @2xl:p-4"
              >
                <div
                  className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${c.iconBg}`}
                >
                  <Icon name={c.icon} filled className="text-[20px]" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <h3 className="text-[14px] font-semibold text-[#1a1c1e]">{c.title}</h3>
                    <span
                      className={`shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${c.badgeClass}`}
                    >
                      {c.badge}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#434652]">{c.detail}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-2.5">
            <h2 className="text-[18px] font-semibold text-[#1a1c1e] px-1">Activity Timeline</h2>
            <div className="bg-[#ffffff] rounded-2xl p-4 shadow-sm border border-[#eeeef0] flex flex-col gap-3.5">
              <div className="flex items-start gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#003b95] mt-1.5 shrink-0" />
                <p className="text-[14px] text-[#1a1c1e]">
                  <span className="font-semibold">{user.name}</span> · submitted complaint ·{' '}
                  <span className="text-[#003b95] font-semibold">Main Street Water Pipe Burst</span>{' '}
                  · <span className="text-[#434652] text-[12px]">2d ago</span>
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#004c25] mt-1.5 shrink-0" />
                <p className="text-[14px] text-[#1a1c1e]">
                  <span className="font-semibold">Municipal Works Dept</span> · updated status to
                  In-Progress ·{' '}
                  <span className="text-[#003b95] font-semibold">Main Street Water Pipe Burst</span>{' '}
                  · <span className="text-[#434652] text-[12px]">1d ago</span>
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#994614] mt-1.5 shrink-0" />
                <p className="text-[14px] text-[#1a1c1e]">
                  <span className="font-semibold">AI Photo Analyzer</span> · verified severity as
                  High ·{' '}
                  <span className="text-[#003b95] font-semibold">Main Street Water Pipe Burst</span>{' '}
                  · <span className="text-[#434652] text-[12px]">2d ago</span>
                </p>
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[18px] font-semibold text-[#1a1c1e]">Recent Posts</h2>
              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="text-[12px] font-semibold text-[#003b95] hover:opacity-80 cursor-pointer"
              >
                Community Feed
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              {RECENT_POSTS.map((p) => (
                <article
                  key={p.author}
                  onClick={() => onNavigate('feed')}
                  className="flex items-center gap-3.5 bg-[#ffffff] rounded-2xl p-3.5 shadow-sm border border-[#eeeef0] hover:border-[#b2c5ff] cursor-pointer"
                >
                  <CivicImage
                    src={p.avatar}
                    alt={p.author}
                    className="w-11 h-11 rounded-full object-cover shrink-0"
                    fallbackIcon="person"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[14px] font-semibold text-[#1a1c1e] truncate">
                        {p.author}
                      </h3>
                      <span className="text-[12px] text-[#434652] shrink-0">{p.time}</span>
                    </div>
                    <p className="text-[12px] text-[#434652] truncate">{p.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Edit Profile Modal (Role Locked) */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setEditing(false)}
        >
          <div
            className="w-full max-w-md bg-[#ffffff] rounded-2xl p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-[#1a1c1e]">Edit Profile</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setEditing(false)}
                className="w-9 h-9 rounded-full bg-[#f3f3f6] flex items-center justify-center text-[#434652] cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#434652] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f3f3f6] text-[14px] text-[#1a1c1e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#434652] mb-1">
                  Primary Civic Ward
                </label>
                <input
                  type="text"
                  value={draftWard}
                  onChange={(e) => setDraftWard(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f3f3f6] text-[14px] text-[#1a1c1e] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="flex-1 py-2.5 rounded-full bg-[#f3f3f6] text-[#434652] text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                className="flex-1 py-2.5 rounded-full bg-[#003b95] text-white text-[13px] font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      <ImagePreviewModal
        src={zoomPhoto?.src || null}
        title={zoomPhoto?.title}
        subtitle={zoomPhoto?.subtitle}
        onClose={() => setZoomPhoto(null)}
      />
    </div>
  );
}
