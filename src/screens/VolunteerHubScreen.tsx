import { useMemo, useState, type FormEvent } from 'react';
import type {
  UserProfile,
  VolunteerMessage,
  VolunteerTopic,
} from '../types/civic';
import { Icon } from '../components/Icon';

interface VolunteerHubScreenProps {
  user: UserProfile;
  messages: VolunteerMessage[];
  firebaseConnected?: boolean;
  onSendMessage: (topic: VolunteerTopic, text: string) => void;
  onUpvoteMessage: (id: string) => void;
  onDeleteMessage?: (id: string) => void;
  onShowToast: (msg: string) => void;
}

const TOPICS: readonly VolunteerTopic[] = [
  'Idea',
  'Opinion',
  'Volunteer Help',
  'Problem Discussion',
];

const TOPIC_STYLES: Record<
  VolunteerTopic,
  { badge: string; icon: string }
> = {
  Idea: {
    badge: 'bg-[#dae2ff] text-[#002768]',
    icon: 'lightbulb',
  },
  Opinion: {
    badge: 'bg-[#ffdbcb] text-[#793100]',
    icon: 'forum',
  },
  'Volunteer Help': {
    badge: 'bg-[#97f7b1]/70 text-[#003317]',
    icon: 'volunteer_activism',
  },
  'Problem Discussion': {
    badge: 'bg-[#ffdad6] text-[#93000a]',
    icon: 'build_circle',
  },
};

export function VolunteerHubScreen({
  user,
  messages,
  firebaseConnected = false,
  onSendMessage,
  onUpvoteMessage,
  onDeleteMessage,
  onShowToast,
}: VolunteerHubScreenProps) {
  const [topicFilter, setTopicFilter] = useState<'All' | VolunteerTopic>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<VolunteerTopic>('Idea');
  const [draftText, setDraftText] = useState('');

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((msg) => {
      const matchesTopic = topicFilter === 'All' || msg.topic === topicFilter;
      const matchesQuery =
        !q ||
        msg.text.toLowerCase().includes(q) ||
        msg.author.toLowerCase().includes(q) ||
        msg.ward.toLowerCase().includes(q) ||
        msg.topic.toLowerCase().includes(q);
      return matchesTopic && matchesQuery;
    });
  }, [messages, topicFilter, searchQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed) {
      onShowToast('Please write an idea, opinion, or update before sending.');
      return;
    }
    onSendMessage(selectedTopic, trimmed);
    setDraftText('');
  };

  return (
    <div className="flex flex-col w-full gap-4 pb-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#002768] to-[#003b95] text-white rounded-2xl p-4 @2xl:p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Icon name="volunteer_activism" filled className="text-[24px] text-[#97f7b1]" />
            </div>
            <div>
              <h1 className="text-[20px] @2xl:text-[22px] font-bold tracking-tight">
                Volunteer Hub &amp; Public Chat
              </h1>
              <p className="text-[12px] text-[#dae2ff] mt-0.5 max-w-2xl">
                Share civic ideas, public opinions, volunteer drives, and neighborhood problem
                discussions with fellow verified citizens and municipal teams.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold">
            <span
              className={`w-2 h-2 rounded-full ${
                firebaseConnected ? 'bg-[#97f7b1]' : 'bg-[#ffb691]'
              }`}
            />
            {firebaseConnected ? 'Firebase Live Chat' : 'Local / Seed Sync'}
          </span>
        </div>

        <div className="mt-3 pt-3 border-t border-white/15 flex flex-wrap items-center gap-3 text-[11px] text-[#dae2ff]">
          <span className="inline-flex items-center gap-1 font-semibold text-white">
            <Icon name="person" className="text-[15px]" />
            {user.name} ({user.citizenId})
          </span>
          <span>·</span>
          <span>
            {user.city} · {user.ward}
          </span>
          <span>·</span>
          <span className="tabular-nums font-semibold text-[#97f7b1]">
            {messages.length} community posts
          </span>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="bg-[#ffffff] rounded-2xl p-3.5 border border-[#eeeef0] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...TOPICS] as const).map((topic) => {
            const active = topicFilter === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setTopicFilter(topic)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#003b95] text-white'
                    : 'bg-[#f3f3f6] text-[#434652] hover:bg-[#e8e8ea]'
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Icon
            name="search"
            className="text-[18px] text-[#747783] absolute left-3 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ideas, wards, or volunteer threads..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#f3f3f6] border border-transparent focus:border-[#003b95] focus:bg-white text-[13px] text-[#1a1c1e] outline-none transition-colors"
          />
        </div>
      </section>

      {/* Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#ffffff] rounded-2xl p-4 border border-[#eeeef0] shadow-xs space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-bold text-[#1a1c1e] flex items-center gap-1.5">
            <Icon name="chat" className="text-[18px] text-[#003b95]" />
            Post to Volunteer Hub
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {TOPICS.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSelectedTopic(topic)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#002768] text-white shadow-xs'
                      : 'bg-[#f3f3f6] text-[#434652] hover:bg-[#dae2ff]/60'
                  }`}
                >
                  <Icon name={TOPIC_STYLES[topic].icon} className="text-[14px]" />
                  <span>{topic}</span>
                </button>
              );
            })}
          </div>
        </div>

        <textarea
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          maxLength={800}
          rows={3}
          placeholder={`Share your ${selectedTopic.toLowerCase()} for ${user.city} (${user.ward})...`}
          className="w-full rounded-xl bg-[#f9f9fc] border border-[#e2e2e5] focus:border-[#003b95] focus:bg-white p-3 text-[13px] text-[#1a1c1e] outline-none resize-y"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#747783] tabular-nums">
            {draftText.length}/800 characters
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <Icon name="send" className="text-[16px]" />
            <span>Send Message</span>
          </button>
        </div>
      </form>

      {/* Chat Stream */}
      <section aria-label="Volunteer Hub Messages" className="space-y-2.5">
        {filteredMessages.length === 0 ? (
          <div className="bg-[#ffffff] rounded-2xl p-8 text-center border border-[#eeeef0]">
            <Icon name="forum" className="text-[36px] text-[#747783] mx-auto" />
            <p className="text-[14px] font-semibold text-[#1a1c1e] mt-2">
              No messages match this filter yet
            </p>
            <p className="text-[12px] text-[#747783] mt-1">
              Start the conversation by posting an idea or volunteer offer above.
            </p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const style = TOPIC_STYLES[msg.topic];
            const canDelete =
              Boolean(onDeleteMessage) &&
              (msg.citizenId === user.citizenId || user.role === 'admin');

            return (
              <article
                key={msg.id}
                className="bg-[#ffffff] rounded-2xl p-4 border border-[#eeeef0] shadow-[0_2px_8px_rgba(24,26,28,0.03)] space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 ${
                        msg.role === 'admin'
                          ? 'bg-[#002768] text-white'
                          : 'bg-[#dae2ff] text-[#002768]'
                      }`}
                    >
                      {msg.author.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13.5px] font-bold text-[#1a1c1e]">
                          {msg.author}
                        </span>
                        <span className="text-[11px] font-semibold text-[#747783]">
                          {msg.citizenId}
                        </span>
                        {msg.role === 'admin' && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#002768] text-white text-[10px] font-bold uppercase">
                            <Icon name="verified" className="text-[12px]" />
                            Authority
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#747783] truncate">
                        {msg.city} · {msg.ward} · {msg.timeAgo}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${style.badge}`}
                  >
                    <Icon name={style.icon} className="text-[13px]" />
                    {msg.topic}
                  </span>
                </div>

                <p className="text-[13.5px] text-[#1a1c1e] leading-relaxed whitespace-pre-wrap">
                  {msg.text}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-[#f3f3f6]">
                  <button
                    type="button"
                    onClick={() => onUpvoteMessage(msg.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                      msg.liked
                        ? 'bg-[#dae2ff] text-[#002768]'
                        : 'bg-[#f3f3f6] text-[#434652] hover:bg-[#e8e8ea]'
                    }`}
                  >
                    <Icon
                      name="thumb_up"
                      filled={Boolean(msg.liked)}
                      className="text-[15px]"
                    />
                    <span className="tabular-nums">{msg.upvotes}</span>
                    <span>Support</span>
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteMessage?.(msg.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/50 transition-colors cursor-pointer"
                    >
                      <Icon name="delete" className="text-[15px]" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
