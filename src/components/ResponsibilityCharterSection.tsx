import { useState } from 'react';
import type { CityName, NavScreen } from '../types/civic';
import type { CivicPledge } from '../utils/firebaseCivic';
import { Icon } from './Icon';

interface ResponsibilityCharterSectionProps {
  city: CityName;
  ward: string;
  isAuthenticated?: boolean;
  firebaseReady: boolean;
  firebaseUserUid: string | null;
  pledges: CivicPledge[];
  onGoogleSignIn: () => Promise<void>;
  onAddPledge: (pledgeTitle: string, commitment: string) => Promise<void>;
  onDeletePledge?: (pledgeId: string) => Promise<void>;
  onNavigate?: (screen: NavScreen) => void;
  compact?: boolean;
}

const CIVIC_DUTIES = [
  {
    title: 'Keep Storm Drains Clear',
    commitment: 'Never dump plastic or debris near monsoon drains and report blockages early.',
    icon: 'water_drop',
    tone: 'bg-[#dae2ff] text-[#003b95]',
  },
  {
    title: 'Report Hazards Within 24h',
    commitment: 'Snap & flag potholes, exposed wires, or broken streetlights for ward crews.',
    icon: 'add_a_photo',
    tone: 'bg-[#97f7b1]/60 text-[#004c25]',
  },
  {
    title: 'Segregate & Protect Public Spaces',
    commitment: 'Separate dry/wet waste at pickup and keep parks and footpaths safe for all.',
    icon: 'recycling',
    tone: 'bg-[#ffdbcb] text-[#994614]',
  },
  {
    title: 'Look Out for Neighbors',
    commitment: 'Verify resolved ward fixes honestly and trigger SOS help for urgent emergencies.',
    icon: 'volunteer_activism',
    tone: 'bg-[#ffdad6] text-[#ba1a1a]',
  },
];

export function ResponsibilityCharterSection({
  city,
  ward,
  isAuthenticated = false,
  firebaseReady,
  firebaseUserUid,
  pledges,
  onGoogleSignIn,
  onAddPledge,
  onDeletePledge,
  onNavigate,
  compact = false,
}: ResponsibilityCharterSectionProps) {
  const [pledgeTitle, setPledgeTitle] = useState(CIVIC_DUTIES[0].title);
  const [commitment, setCommitment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitment.trim() || commitment.trim().length < 5) return;
    setSubmitting(true);
    try {
      await onAddPledge(pledgeTitle, commitment.trim());
      setCommitment('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="our-responsibility"
      className="bg-[#ffffff] rounded-2xl p-4 @2xl:p-6 border border-[#eeeef0] shadow-xs space-y-4"
    >
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-2.5">
        <div>
          <span className="text-[11px] font-semibold text-[#003b95] tracking-wide">
            Shared Civic Charter · {city}
          </span>
          <h2 className="text-[18px] @2xl:text-[21px] font-bold text-[#1a1c1e] leading-snug mt-0.5">
            Our City, Our Responsibility
          </h2>
          <p className="text-[13px] text-[#434652] mt-0.5">
            Every ward improves faster when residents and municipal teams act together.
          </p>
        </div>

        {!isAuthenticated ? (
          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate('login') : void onGoogleSignIn())}
            className="self-start @xl:self-auto px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Icon name="login" className="text-[16px]" />
            <span>Sign In to Take the Pledge</span>
          </button>
        ) : !firebaseUserUid ? (
          <button
            type="button"
            disabled={!firebaseReady}
            onClick={() => void onGoogleSignIn()}
            className="self-start @xl:self-auto px-3.5 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Icon name="cloud_sync" className="text-[16px]" />
            <span>Sync Google to Pledge</span>
          </button>
        ) : (
          <span className="self-start @xl:self-auto inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#004c25] shrink-0">
            <Icon name="verified" className="text-[16px]" />
            <span>Charter Synced</span>
          </span>
        )}
      </div>

      {/* Four Pillars of Responsibility */}
      <div
        className={`grid grid-cols-1 ${
          compact ? '@2xl:grid-cols-2' : '@2xl:grid-cols-2 @4xl:grid-cols-4'
        } gap-3`}
      >
        {CIVIC_DUTIES.map((duty) => (
          <button
            key={duty.title}
            type="button"
            onClick={() => {
              setPledgeTitle(duty.title);
              if (firebaseUserUid && !commitment) setCommitment(duty.commitment);
            }}
            className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
              pledgeTitle === duty.title && isAuthenticated
                ? 'border-[#003b95] bg-[#dae2ff]/25'
                : 'border-[#eeeef0] bg-[#f9f9fc] hover:border-[#b2c5ff]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${duty.tone}`}
              >
                <Icon name={duty.icon} className="text-[19px]" />
              </div>
              <span className="text-[13px] font-bold text-[#1a1c1e] leading-snug">
                {duty.title}
              </span>
            </div>
            <p className="text-[12px] text-[#434652] leading-relaxed">{duty.commitment}</p>
          </button>
        ))}
      </div>

      {/* Add Resident Pledge Form (Authenticated + Firebase Synced Only) */}
      {isAuthenticated && firebaseUserUid && (
        <form onSubmit={handleSubmit} className="bg-[#f3f3f6] rounded-xl p-3 space-y-2.5">
          <div className="flex flex-col @2xl:flex-row gap-2">
            <select
              aria-label="Responsibility Pillar"
              value={pledgeTitle}
              onChange={(e) => setPledgeTitle(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[#ffffff] border border-[#e2e2e5] text-[12px] font-semibold text-[#1a1c1e] focus:outline-none"
            >
              {CIVIC_DUTIES.map((d) => (
                <option key={d.title} value={d.title}>
                  {d.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              maxLength={220}
              value={commitment}
              onChange={(e) => setCommitment(e.target.value)}
              placeholder={`Add your personal civic commitment for ${ward}...`}
              className="flex-1 h-10 px-3 rounded-xl bg-[#ffffff] border border-[#e2e2e5] text-[12px] text-[#1a1c1e] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting || commitment.trim().length < 5}
              className="h-10 px-4 rounded-xl bg-[#003b95] hover:bg-[#002768] disabled:opacity-50 text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              {submitting ? 'Saving...' : 'Commit Pledge'}
            </button>
          </div>
        </form>
      )}

      {/* Live Community Pledges (Authenticated Users Only) */}
      {isAuthenticated && pledges.length > 0 && (
        <div className="space-y-2">
          <p className="text-[12px] font-semibold text-[#747783]">
            Community Pledges ({pledges.length})
          </p>
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2">
            {pledges.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-[#f9f9fc] border border-[#eeeef0] flex items-start justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12px] font-bold text-[#003b95]">{item.pledgeTitle}</span>
                    <span className="text-[11px] text-[#434652]">
                      · {item.authorName} ({item.city})
                    </span>
                  </div>
                  <p className="text-[12px] text-[#1a1c1e] leading-snug">{item.commitment}</p>
                </div>
                {onDeletePledge && firebaseUserUid && item.ownerId === firebaseUserUid && (
                  <button
                    type="button"
                    aria-label="Remove pledge"
                    onClick={() => void onDeletePledge(item.id)}
                    className="text-[#747783] hover:text-[#ba1a1a] p-1 cursor-pointer shrink-0"
                  >
                    <Icon name="delete" className="text-[16px]" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
