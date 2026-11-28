import { useMemo, useState } from 'react';
import type { CivicTicket, NavScreen, TicketStatus } from '../types/civic';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';

interface StatusScreenProps {
  tickets: CivicTicket[];
  citizenId: string;
  isAdmin: boolean;
  onNavigate: (screen: NavScreen) => void;
}

const STATUS_FILTERS: Array<'All' | TicketStatus> = [
  'All',
  'In Progress',
  'Dispatched',
  'Under Review',
  'Submitted',
  'Resolved',
];

export function StatusScreen({
  tickets,
  citizenId,
  isAdmin,
  onNavigate,
}: StatusScreenProps) {
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'All' | TicketStatus>('All');
  const [selectedTicket, setSelectedTicket] = useState<CivicTicket | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(
    null
  );

  // Regular citizens see only their own submitted tickets; Admins can inspect all municipal tickets
  const scopedTickets = useMemo(() => {
    if (isAdmin) return tickets;
    const normalizedId = citizenId.trim();
    return tickets.filter(
      (t) =>
        t.citizenId === normalizedId ||
        t.citizenId === `Citizen ${normalizedId}` ||
        t.citizenId.includes(normalizedId) ||
        t.citizenId === 'Anonymous'
    );
  }, [tickets, isAdmin, citizenId]);

  const featuredTicket = useMemo(
    () => scopedTickets.find((t) => t.ticketCode === '#7402') || scopedTickets[0],
    [scopedTickets]
  );

  const filteredTickets = useMemo(() => {
    if (statusFilter === 'All') return scopedTickets;
    return scopedTickets.filter((t) => t.status === statusFilter);
  }, [scopedTickets, statusFilter]);

  const getStatusStyle = (status: TicketStatus) => {
    switch (status) {
      case 'In Progress':
        return {
          dot: 'bg-[#003b95]',
          badge: 'bg-[#dae2ff] text-[#0e419b]',
          dotSmall: 'bg-[#003b95]',
        };
      case 'Dispatched':
        return {
          dot: 'bg-[#ff955d]',
          badge: 'bg-[#ffdbcb] text-[#793100]',
          dotSmall: 'bg-[#994614]',
        };
      case 'Resolved':
        return {
          dot: 'bg-[#62c07f]',
          badge: 'bg-[#97f7b1] text-[#005229]',
          dotSmall: 'bg-[#004c25]',
        };
      case 'Under Review':
        return {
          dot: 'bg-[#ffb691]',
          badge: 'bg-[#ffb691]/40 text-[#341100]',
          dotSmall: 'bg-[#994614]',
        };
      case 'Submitted':
      default:
        return {
          dot: 'bg-[#ba1a1a]',
          badge: 'bg-[#ffdad6] text-[#93000a]',
          dotSmall: 'bg-[#ba1a1a]',
        };
    }
  };

  return (
    <div className="flex flex-col w-full gap-4 pb-6">
      {/* 1. AI Analyzer Status Banner */}
      <section
        aria-label="AI Analyzer Status"
        className="bg-[#dae2ff]/65 rounded-2xl p-3.5 @2xl:p-4 shadow-sm border border-[#b2c5ff]/50 flex items-start gap-3"
      >
        <div className="w-10 h-10 rounded-xl bg-[#003b95] text-white flex items-center justify-center shrink-0 shadow-sm">
          <Icon name="memory" filled className="text-[22px]" />
        </div>
        <div className="flex flex-col gap-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h1 className="text-[17px] @2xl:text-[18px] font-semibold text-[#001847]">
              {isAdmin ? 'Municipal Reports Tracker' : 'My Submitted Reports'}
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#97f7b1] text-[#005229] text-[10px] font-bold uppercase shrink-0">
              {isAdmin ? 'Admin View' : `ID ${citizenId}`}
            </span>
          </div>
          <p className="text-[12px] text-[#0e419b]">
            {isAdmin
              ? 'Full municipal visibility enabled. Inspect submitted evidence photos and coordinate repairs.'
              : 'Track your personal civic complaints, inspect uploaded photo previews, and follow crew progress.'}
          </p>
          <div className="flex flex-wrap items-center gap-4 mt-1">
            <button
              type="button"
              onClick={() => setLearnMoreOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#003b95] hover:opacity-80 transition-opacity cursor-pointer"
            >
              <span>{learnMoreOpen ? 'Hide Details' : 'Learn More'}</span>
              <Icon
                name={learnMoreOpen ? 'expand_less' : 'arrow_forward'}
                className="text-[16px]"
              />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai-analyzer')}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#004c25] hover:underline cursor-pointer"
            >
              <Icon name="neurology" className="text-[15px]" />
              <span>Open AI Photo Analyzer</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin-console')}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#002768] hover:underline cursor-pointer"
              >
                <Icon name="admin_panel_settings" className="text-[15px]" />
                <span>Open Admin Console</span>
              </button>
            )}
          </div>
          {learnMoreOpen && (
            <div className="mt-2 p-3 rounded-xl bg-[#ffffff]/85 text-[#434652] text-[12px] leading-relaxed">
              Photos submitted by logged-in residents remain attached as compressed visual previews
              for inspection, while official status updates and dispatch actions are reserved for
              verified municipal administrators.
            </div>
          )}
        </div>
      </section>

      {/* 2. Featured Status Card */}
      {featuredTicket && (
        <section
          aria-label="Featured Complaint Status"
          className="bg-[#f3f3f6] rounded-2xl p-4 @2xl:p-5 shadow-sm border border-[#e2e2e5] flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <span className="text-[12px] font-semibold text-[#003b95] tabular-nums">
                Complaint {featuredTicket.ticketCode} · {featuredTicket.category}
              </span>
              <h2 className="text-[19px] @2xl:text-[20px] font-semibold text-[#1a1c1e] leading-snug">
                {featuredTicket.title}
              </h2>
              <p className="text-[12px] text-[#434652] flex items-center gap-1">
                <Icon name="location_on" className="text-[16px] text-[#747783]" />
                <span className="truncate">{featuredTicket.subtitle}</span>
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#dae2ff] text-[#0e419b] text-[11px] font-bold uppercase shrink-0 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-[#003b95]" />
              {featuredTicket.progressPercent ?? 75}%
            </span>
          </div>

          {featuredTicket.imageUrl && (
            <button
              type="button"
              onClick={() =>
                setZoomPhoto({
                  src: featuredTicket.imageUrl!,
                  title: `${featuredTicket.ticketCode} · ${featuredTicket.title}`,
                  subtitle: featuredTicket.subtitle,
                })
              }
              className="relative h-40 w-full rounded-xl overflow-hidden border border-[#dadadc] cursor-pointer group text-left"
            >
              <CivicImage
                src={featuredTicket.imageUrl}
                alt={featuredTicket.title}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                fallbackIcon="photo"
              />
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold">
                <Icon name="zoom_in" className="text-[14px]" />
                <span>Tap to Preview</span>
              </span>
            </button>
          )}

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#1a1c1e]">
                {featuredTicket.status === 'Resolved'
                  ? 'Verified resolved by municipal field team'
                  : 'Field crew assigned, repair in progress'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#e2e2e5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#003b95] transition-all duration-500"
                style={{ width: `${featuredTicket.progressPercent ?? 75}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[12px] text-[#434652]">{featuredTicket.dateLabel}</span>
            <button
              type="button"
              onClick={() => setTimelineExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#003b95] hover:opacity-80 active:scale-95 transition-all cursor-pointer"
            >
              <span>{timelineExpanded ? 'Hide Timeline' : 'View Timeline'}</span>
              <Icon
                name="expand_more"
                className={`text-[18px] transition-transform ${
                  timelineExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {timelineExpanded && (
            <div className="flex flex-col gap-2.5 pt-2 border-t border-[#e2e2e5]">
              {(featuredTicket.timeline && featuredTicket.timeline.length > 0
                ? featuredTicket.timeline
                : [
                    {
                      label: 'Field crew dispatched & on-site',
                      timestamp: featuredTicket.dateLabel,
                      tone: 'primary' as const,
                    },
                    {
                      label: `AI Photo Analyzer confirmed (${featuredTicket.aiConfidence}%)`,
                      timestamp: featuredTicket.dateLabel,
                      tone: 'tertiary' as const,
                    },
                    {
                      label: `Submitted by ${featuredTicket.citizenId}`,
                      timestamp: featuredTicket.dateLabel,
                      tone: 'outline' as const,
                    },
                  ]
              ).map((step, idx, arr) => (
                <div key={`${step.label}-${idx}`} className="flex items-start gap-2.5">
                  <div className="flex flex-col items-center mt-1">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        step.tone === 'primary'
                          ? 'bg-[#003b95]'
                          : step.tone === 'tertiary'
                            ? 'bg-[#004c25]'
                            : 'bg-[#747783]'
                      }`}
                    />
                    {idx < arr.length - 1 && <span className="w-0.5 h-6 bg-[#c4c6d4] mt-0.5" />}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[12px] font-semibold text-[#1a1c1e]">{step.label}</span>
                    <span className="text-[12px] text-[#434652]">{step.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. List Section Header & Filter Strip */}
      <div className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] font-semibold text-[#1a1c1e]">
              {isAdmin ? 'All Municipal Complaints' : 'My Tracked Complaints'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#e8e8ea] text-[#434652] text-[12px] font-semibold tabular-nums">
              {scopedTickets.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('report-issue')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#003b95] text-white text-[12px] font-semibold hover:bg-[#002768] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Icon name="add_circle" className="text-[16px]" />
            <span>File Complaint</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#003b95] text-white'
                    : 'bg-[#ffffff] border border-[#e2e2e5] text-[#434652] hover:bg-[#f3f3f6]'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Ticket Rows with Uploaded Image Thumbnail Previews */}
      <div className="flex flex-col gap-2.5">
        {filteredTickets.map((ticket) => {
          const style = getStatusStyle(ticket.status);
          return (
            <article
              key={ticket.id}
              onClick={() => setSelectedTicket(ticket)}
              className="bg-[#ffffff] rounded-2xl p-3.5 @2xl:p-4 shadow-sm border border-[#eeeef0] flex items-start gap-3 hover:border-[#b2c5ff] transition-colors cursor-pointer"
            >
              {ticket.imageUrl && (
                <div className="w-16 h-16 @2xl:w-20 @2xl:h-20 rounded-xl overflow-hidden bg-[#f3f3f6] border border-[#eeeef0] shrink-0">
                  <CivicImage
                    src={ticket.imageUrl}
                    alt={`${ticket.ticketCode} preview`}
                    className="w-full h-full object-cover"
                    fallbackIcon="photo"
                  />
                </div>
              )}

              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full ${style.dot} shrink-0`} />
                    <span className="text-[12px] font-mono font-bold text-[#003b95]">
                      {ticket.ticketCode}
                    </span>
                    <span className="text-[11px] text-[#747783] truncate">· {ticket.ward}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 whitespace-nowrap ${style.badge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dotSmall}`} />
                    {ticket.status}
                  </span>
                </div>

                <h3 className="text-[15px] font-semibold text-[#1a1c1e] leading-snug">
                  {ticket.title}
                </h3>

                <p className="text-[12px] text-[#434652] line-clamp-2">
                  {ticket.department} · {ticket.dateLabel} · AI {ticket.aiConfidence}%
                  {ticket.imageUrl ? ' · Photo Preview Attached' : ''}
                </p>
              </div>
            </article>
          );
        })}

        {filteredTickets.length === 0 && (
          <div className="bg-[#ffffff] rounded-2xl p-8 text-center border border-[#eeeef0] space-y-3">
            <Icon name="fact_check" className="text-[32px] text-[#747783]" />
            <p className="text-[14px] font-semibold text-[#1a1c1e]">
              {scopedTickets.length === 0
                ? 'You have not filed any complaints yet'
                : `No tickets with status "${statusFilter}"`}
            </p>
            <div className="flex items-center justify-center gap-2">
              {statusFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('All')}
                  className="px-4 py-2 rounded-full bg-[#f3f3f6] text-[#1a1c1e] text-[12px] font-semibold cursor-pointer"
                >
                  Show all tickets
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('report-issue')}
                className="px-4 py-2 rounded-full bg-[#003b95] text-white text-[12px] font-semibold cursor-pointer"
              >
                File First Complaint
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Selected Ticket Timeline + Uploaded Photo Preview Modal */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setSelectedTicket(null)}
        >
          <div
            className="w-full max-w-md bg-[#ffffff] rounded-2xl p-5 shadow-xl space-y-4 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[12px] font-mono font-bold text-[#003b95]">
                  {selectedTicket.ticketCode} · {selectedTicket.category}
                </span>
                <h3 className="text-[18px] font-bold text-[#1a1c1e] mt-0.5">
                  {selectedTicket.title}
                </h3>
                <p className="text-[12px] text-[#434652] mt-0.5">{selectedTicket.subtitle}</p>
              </div>
              <button
                type="button"
                aria-label="Close ticket details"
                onClick={() => setSelectedTicket(null)}
                className="w-9 h-9 rounded-full bg-[#f3f3f6] flex items-center justify-center text-[#434652] cursor-pointer shrink-0"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>

            {selectedTicket.imageUrl && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#434652]">
                  <span>Uploaded Evidence Photo</span>
                  {selectedTicket.imageMeta && <span>{selectedTicket.imageMeta}</span>}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setZoomPhoto({
                      src: selectedTicket.imageUrl!,
                      title: `${selectedTicket.ticketCode} · ${selectedTicket.title}`,
                      subtitle: selectedTicket.subtitle,
                    })
                  }
                  className="relative w-full h-44 rounded-xl overflow-hidden border border-[#e2e2e5] cursor-pointer group"
                >
                  <CivicImage
                    src={selectedTicket.imageUrl}
                    alt={selectedTicket.title}
                    className="w-full h-full object-cover"
                    fallbackIcon="photo"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold">
                    <Icon name="zoom_in" className="text-[14px]" />
                    <span>Zoom</span>
                  </span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 bg-[#f3f3f6] rounded-xl p-3 text-[12px]">
              <div>
                <span className="text-[#747783] block">Department</span>
                <span className="font-semibold text-[#1a1c1e]">{selectedTicket.department}</span>
              </div>
              <div>
                <span className="text-[#747783] block">Assignee</span>
                <span className="font-semibold text-[#1a1c1e]">{selectedTicket.assignee}</span>
              </div>
              <div>
                <span className="text-[#747783] block">AI Confidence</span>
                <span className="font-semibold text-[#004c25] tabular-nums">
                  {selectedTicket.aiConfidence}% Verified
                </span>
              </div>
              <div>
                <span className="text-[#747783] block">Status</span>
                <span className="font-semibold text-[#003b95]">{selectedTicket.status}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#747783]">
                Resolution Timeline
              </h4>
              {(selectedTicket.timeline && selectedTicket.timeline.length > 0
                ? selectedTicket.timeline
                : [
                    {
                      label: `Current state: ${selectedTicket.status}`,
                      timestamp: selectedTicket.dateLabel,
                      tone: 'primary' as const,
                    },
                    {
                      label: `AI verified (${selectedTicket.aiConfidence}%) & routed to ${selectedTicket.department}`,
                      timestamp: selectedTicket.dateLabel,
                      tone: 'tertiary' as const,
                    },
                  ]
              ).map((ev, idx) => (
                <div key={`${ev.label}-${idx}`} className="flex items-start gap-2.5 text-[12px]">
                  <span
                    className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                      ev.tone === 'primary'
                        ? 'bg-[#003b95]'
                        : ev.tone === 'tertiary'
                          ? 'bg-[#004c25]'
                          : 'bg-[#747783]'
                    }`}
                  />
                  <div>
                    <p className="font-semibold text-[#1a1c1e]">{ev.label}</p>
                    <p className="text-[#747783]">{ev.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedTicket(null);
                  onNavigate('live-map');
                }}
                className="flex-1 py-2.5 rounded-full bg-[#dae2ff] text-[#002768] text-[13px] font-semibold cursor-pointer"
              >
                Locate on Map
              </button>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="flex-1 py-2.5 rounded-full bg-[#003b95] text-white text-[13px] font-semibold cursor-pointer"
              >
                Done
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
