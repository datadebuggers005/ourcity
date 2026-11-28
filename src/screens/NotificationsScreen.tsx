import { useState, type FormEvent } from 'react';
import type { NavScreen, NotificationItem, TicketFeedback } from '../types/civic';
import { Icon } from '../components/Icon';

interface NotificationsScreenProps {
  ward: string;
  notifications: NotificationItem[];
  feedbackList?: TicketFeedback[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onLoadEarlier: () => void;
  hasLoadedEarlier: boolean;
  onSubmitFeedback?: (payload: {
    notificationId?: string;
    ticketId: string;
    ticketCode: string;
    ticketTitle: string;
    rating: number;
    tags: string[];
    comment: string;
  }) => void;
  onNavigate: (screen: NavScreen) => void;
}

const FEEDBACK_TAGS = [
  'Quick Response',
  'Quality Fix',
  'Helpful Crew',
  'Clean Site',
  'Needs Follow-up',
];

export function NotificationsScreen({
  ward,
  notifications,
  feedbackList = [],
  onMarkRead,
  onMarkAllRead,
  onLoadEarlier,
  hasLoadedEarlier,
  onSubmitFeedback,
  onNavigate,
}: NotificationsScreenProps) {
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<NotificationItem | null>(null);
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Quick Response', 'Quality Fix']);
  const [comment, setComment] = useState('');

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleFeedbackSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!feedbackTarget || !onSubmitFeedback) return;
    onSubmitFeedback({
      notificationId: feedbackTarget.id,
      ticketId: feedbackTarget.ticketId || feedbackTarget.id,
      ticketCode: feedbackTarget.ticketCode || '#RESOLVED',
      ticketTitle: feedbackTarget.title,
      rating,
      tags: selectedTags,
      comment: comment.trim() || 'Issue resolved satisfactorily.',
    });
    setFeedbackTarget(null);
    setComment('');
    setRating(5);
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleLoadEarlierClick = () => {
    if (hasLoadedEarlier || loadingEarlier) return;
    setLoadingEarlier(true);
    window.setTimeout(() => {
      onLoadEarlier();
      setLoadingEarlier(false);
    }, 550);
  };

  return (
    <div className="flex flex-col w-full space-y-4 pb-6">
      {/* Subheader & Context Banner */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h1 className="text-[22px] @2xl:text-[24px] font-bold text-[#1a1c1e]">Notifications</h1>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e8e8ea] text-[#434652] text-[11px] font-bold shrink-0">
            <Icon name="radar" className="text-[14px] text-[#004c25]" />
            Real-time Feed
          </span>
        </div>
        <div className="flex items-start gap-1.5 text-[#434652]">
          <Icon name="near_me" className="text-[18px] text-[#003b95] shrink-0 mt-0.5" />
          <p className="text-[12px] leading-snug">
            Alerts within <strong className="text-[#1a1c1e] font-semibold">5 km</strong> radius of{' '}
            {ward}
          </p>
        </div>
      </div>

      {/* Filter & Summary Bar */}
      <div className="px-3.5 @2xl:px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#f3f3f6] rounded-2xl">
        <div className="flex items-center gap-2">
          <span className="text-[17px] @2xl:text-[18px] font-semibold text-[#1a1c1e]">
            Area Alerts
          </span>
          <span
            className={`inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full text-[11px] font-bold tabular-nums ${
              unreadCount > 0 ? 'bg-[#003b95] text-white' : 'bg-[#e8e8ea] text-[#434652]'
            }`}
          >
            {unreadCount}
          </span>
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          className="flex items-center gap-1 text-[12px] font-semibold text-[#003b95] hover:opacity-80 active:scale-95 transition-all cursor-pointer"
        >
          <Icon
            name={unreadCount === 0 ? 'check' : 'done_all'}
            className={`text-[16px] ${unreadCount === 0 ? 'text-[#004c25]' : ''}`}
          />
          <span className={unreadCount === 0 ? 'text-[#004c25]' : ''}>
            {unreadCount === 0 ? 'All caught up' : 'Mark all read'}
          </span>
        </button>
      </div>

      {/* Notification Cards */}
      <div className="flex flex-col gap-2.5">
        {notifications.map((item) => {
          const iconBg =
            item.tone === 'primary'
              ? 'bg-[#dae2ff]/60 text-[#003b95]'
              : item.tone === 'secondary'
                ? 'bg-[#ffdbcb]/70 text-[#994614]'
                : 'bg-[#ffdad6] text-[#ba1a1a]';

          const catText =
            item.tone === 'primary'
              ? 'text-[#003b95]'
              : item.tone === 'secondary'
                ? 'text-[#994614]'
                : 'text-[#ba1a1a]';

          return (
            <article
              key={item.id}
              onClick={() => {
                onMarkRead(item.id);
                onNavigate(item.targetScreen);
              }}
              className="group relative bg-[#ffffff] rounded-2xl p-3.5 @2xl:p-4 shadow-[0_2px_8px_rgba(24,26,28,0.04)] border border-[#eeeef0] hover:border-[#b2c5ff] hover:shadow-md transition-all cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 @2xl:w-11 @2xl:h-11 shrink-0 rounded-xl flex items-center justify-center ${iconBg}`}
                >
                  <Icon name={item.icon} filled className="text-[20px] @2xl:text-[22px]" />
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[15px] @2xl:text-[16px] font-semibold text-[#1a1c1e] leading-snug line-clamp-2">
                      {item.title}
                    </h2>
                    {item.unread && (
                      <span className="w-2 h-2 rounded-full bg-[#ba1a1a] shrink-0 mt-1.5" />
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-[#434652] text-[12px] flex-wrap">
                    <span className="text-[#1a1c1e] break-words">{item.location}</span>
                    <span>·</span>
                    <span className={`${catText} font-semibold`}>{item.category}</span>
                    <span>·</span>
                    <span className="text-[#747783]">{item.timeAgo}</span>
                  </div>

                  <div className="flex items-center justify-between mt-1.5 pt-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                          item.badgeLeft === 'AI Verified' || item.badgeLeft === 'Resolved'
                            ? 'bg-[#97f7b1]/60 text-[#00210d]'
                            : item.badgeLeft === 'Dispatched'
                              ? 'bg-[#ffdbcb] text-[#793100]'
                              : item.badgeLeft === 'In Progress'
                                ? 'bg-[#dae2ff] text-[#002768]'
                                : 'bg-[#e8e8ea] text-[#434652]'
                        }`}
                      >
                        {item.badgeLeft === 'AI Verified' && (
                          <Icon name="verified" className="text-[13px]" />
                        )}
                        {item.badgeLeft}
                      </span>
                      {item.badgeRight && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffdad6] text-[#93000a] text-[11px] font-bold uppercase">
                          {item.badgeRight}
                        </span>
                      )}
                      {item.badgeLeft === 'Resolved' && (() => {
                        const existingFeedback = feedbackList.find(
                          (f) =>
                            (item.ticketId && f.ticketId === item.ticketId) ||
                            f.ticketTitle === item.title
                        );
                        if (item.feedbackSubmitted || existingFeedback) {
                          return (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#dae2ff] text-[#002768] text-[11px] font-bold">
                              <Icon name="star" filled className="text-[13px] text-[#003b95]" />
                              Feedback Submitted
                              {existingFeedback ? ` (${existingFeedback.rating}/5)` : ''}
                            </span>
                          );
                        }
                        if (!onSubmitFeedback) return null;
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMarkRead(item.id);
                              setFeedbackTarget(item);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <Icon name="rate_review" className="text-[14px]" />
                            <span>Give Feedback</span>
                          </button>
                        );
                      })()}
                    </div>
                    <Icon
                      name="chevron_right"
                      className="text-[#747783] text-[20px] group-hover:translate-x-0.5 transition-transform"
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination / Load Earlier */}
      <div className="pt-2 flex flex-col items-center">
        <button
          type="button"
          onClick={handleLoadEarlierClick}
          disabled={hasLoadedEarlier || loadingEarlier}
          className="w-full py-2.5 flex items-center justify-center gap-2 bg-[#f3f3f6] text-[#434652] rounded-full text-[12px] font-semibold hover:bg-[#eeeef0] hover:text-[#1a1c1e] active:scale-[0.98] transition-all disabled:opacity-80 cursor-pointer"
        >
          <Icon
            name={hasLoadedEarlier ? 'check_circle' : loadingEarlier ? 'refresh' : 'history'}
            className={`text-[18px] ${loadingEarlier ? 'animate-spin' : ''}`}
          />
          <span>
            {loadingEarlier
              ? 'Fetching verified reports...'
              : hasLoadedEarlier
                ? 'Up to date for Sector 4'
                : 'Load earlier notifications...'}
          </span>
        </button>
        <p className="text-[11px] font-bold text-[#747783] mt-2 tabular-nums">
          Showing {notifications.length} of 28 nearby events
        </p>
      </div>

      {/* Resolution Feedback Modal */}
      {feedbackTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Resolution Feedback Form"
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleFeedbackSubmit}
            className="w-full max-w-md bg-[#ffffff] rounded-2xl p-5 shadow-2xl border border-[#eeeef0] space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#97f7b1]/60 text-[#00210d] text-[10.5px] font-bold uppercase">
                  <Icon name="check_circle" className="text-[13px]" />
                  Problem Resolved
                </span>
                <h3 className="text-[17px] font-bold text-[#1a1c1e] mt-1.5">
                  Rate Municipal Resolution
                </h3>
                <p className="text-[12px] text-[#434652] mt-0.5">{feedbackTarget.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTarget(null)}
                className="p-1 rounded-full hover:bg-[#f3f3f6] text-[#747783] cursor-pointer"
                aria-label="Close feedback modal"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-[#1a1c1e]">
                Satisfaction Rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 rounded-lg hover:bg-[#f3f3f6] cursor-pointer"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Icon
                      name="star"
                      filled={star <= rating}
                      className={`text-[26px] ${
                        star <= rating ? 'text-[#f59e0b]' : 'text-[#c4c6d4]'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-[12px] font-bold text-[#003b95]">{rating}/5</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-[#1a1c1e]">
                What went well?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#003b95] text-white'
                          : 'bg-[#f3f3f6] text-[#434652] hover:bg-[#e8e8ea]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-[#1a1c1e]">
                Additional Comments
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                maxLength={600}
                placeholder="Share how the crew handled this issue or if anything else is needed..."
                className="w-full rounded-xl bg-[#f9f9fc] border border-[#e2e2e5] focus:border-[#003b95] focus:bg-white p-3 text-[13px] text-[#1a1c1e] outline-none resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFeedbackTarget(null)}
                className="px-4 py-2 rounded-full bg-[#f3f3f6] text-[#434652] text-[12px] font-semibold hover:bg-[#e8e8ea] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold cursor-pointer"
              >
                <Icon name="send" className="text-[15px]" />
                <span>Submit Feedback</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
