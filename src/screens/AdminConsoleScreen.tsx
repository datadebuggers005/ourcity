import { useMemo, useState } from 'react';
import type {
  CityName,
  CivicTicket,
  IssueCategory,
  NavScreen,
  TicketStatus,
  UserProfile,
} from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { isSafeHttpUrl } from '../utils/locationHelper';

interface AdminConsoleScreenProps {
  city: CityName;
  user: UserProfile;
  tickets: CivicTicket[];
  firebaseConnected?: boolean;
  onSyncToFirestore?: () => Promise<void>;
  onUpdateTicketStatus: (ticketId: string, newStatus: TicketStatus) => void;
  onNavigate: (screen: NavScreen) => void;
  onShowToast: (msg: string) => void;
}

type AdminWorkspaceView = 'kanban' | 'anonymous' | 'table' | 'overview';

const OVERVIEW_CATEGORIES: Array<{
  title: string;
  desc: string;
  icon: string;
  bgClass: string;
  keywords: string;
  category: IssueCategory;
}> = [
  {
    title: 'Road',
    desc: 'Potholes, damaged road, signs',
    icon: 'construction',
    bgClass: 'bg-[#dae2ff] text-[#003b95]',
    keywords: 'road potholes damaged signs',
    category: 'Road',
  },
  {
    title: 'Water',
    desc: 'Pipe leak, no supply, quality',
    icon: 'water_drop',
    bgClass: 'bg-[#b2c5ff]/45 text-[#315ab4]',
    keywords: 'water pipe leak supply quality',
    category: 'Water',
  },
  {
    title: 'Garbage',
    desc: 'Garbage dump, missed pickup',
    icon: 'delete_outline',
    bgClass: 'bg-[#97f7b1]/55 text-[#003317]',
    keywords: 'garbage waste dump missed pickup',
    category: 'Waste',
  },
  {
    title: 'Drainage',
    desc: 'Blocked drain, overflow',
    icon: 'waves',
    bgClass: 'bg-[#ffdbcb]/70 text-[#994614]',
    keywords: 'drainage blocked drain overflow manhole',
    category: 'Drainage',
  },
  {
    title: 'Streetlight',
    desc: 'Dark street, faulty pole',
    icon: 'lightbulb',
    bgClass: 'bg-[#ffdad6]/65 text-[#ba1a1a]',
    keywords: 'streetlight dark street faulty pole bulb',
    category: 'Lighting',
  },
  {
    title: 'Electricity',
    desc: 'Power outage, spark risk',
    icon: 'bolt',
    bgClass: 'bg-[#ffb691]/45 text-[#793100]',
    keywords: 'electricity power outage transformer spark',
    category: 'Electricity',
  },
  {
    title: 'Women Safety',
    desc: 'Dark zones, SOS, patrol need',
    icon: 'shield',
    bgClass: 'bg-[#ffdad6]/80 text-[#93000a]',
    keywords: 'women safety sos harassment patrol dark',
    category: 'Women Safety',
  },
  {
    title: 'Traffic',
    desc: 'Signal fault, gridlock, jam',
    icon: 'traffic',
    bgClass: 'bg-[#ffdbcb]/75 text-[#793100]',
    keywords: 'traffic signal congestion jam crossing',
    category: 'Traffic',
  },
  {
    title: 'Transportation',
    desc: 'Bus stop, metro, transit',
    icon: 'directions_bus',
    bgClass: 'bg-[#dae2ff]/70 text-[#002768]',
    keywords: 'transportation bus metro transit shelter',
    category: 'Transportation',
  },
];

const LEADERBOARD_ROWS = [
  { rank: 1, name: 'Riya Sharma', ward: 'Ward 1 · Mumbai', points: 380, resolved: 18 },
  { rank: 2, name: 'Rahul Sharma', ward: 'Sector 4 · Mumbai', points: 420, resolved: 14 },
  { rank: 3, name: 'Amit Patel', ward: 'Ward 2 · Mumbai', points: 315, resolved: 11 },
  { rank: 4, name: 'Pooja Verma', ward: 'Ward 3 · Mumbai', points: 290, resolved: 9 },
];

export function AdminConsoleScreen({
  city,
  user,
  tickets,
  firebaseConnected = false,
  onSyncToFirestore,
  onUpdateTicketStatus,
  onNavigate,
  onShowToast,
}: AdminConsoleScreenProps) {
  const [syncingDb, setSyncingDb] = useState(false);
  const [workspaceView, setWorkspaceView] = useState<AdminWorkspaceView>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [wardFilter, setWardFilter] = useState<string>('all');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [activeKanbanCol, setActiveKanbanCol] = useState<'Submitted' | 'In Progress' | 'Resolved'>(
    'Submitted'
  );
  const [inspectedTicket, setInspectedTicket] = useState<CivicTicket | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(
    null
  );
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');

  const metrics = useMemo(() => {
    const notStarted = tickets.filter((t) => t.status === 'Submitted' || t.status === 'Under Review').length;
    const working = tickets.filter((t) => t.status === 'In Progress' || t.status === 'Dispatched').length;
    const done = tickets.filter((t) => t.status === 'Resolved').length;
    return { total: tickets.length, notStarted, working, done };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesWard = wardFilter === 'all' || t.ward === wardFilter;
      const matchesQuery =
        !q ||
        t.ticketCode.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q);
      return matchesWard && matchesQuery;
    });
  }, [tickets, wardFilter, searchQuery]);

  const kanbanColumns = useMemo(
    () => ({
      Submitted: filteredTickets.filter((t) => t.status === 'Submitted' || t.status === 'Under Review'),
      'In Progress': filteredTickets.filter(
        (t) => t.status === 'In Progress' || t.status === 'Dispatched'
      ),
      Resolved: filteredTickets.filter((t) => t.status === 'Resolved'),
    }),
    [filteredTickets]
  );

  const anonymousTickets = useMemo(
    () =>
      filteredTickets.filter(
        (t) => Boolean(t.anonymous) || t.citizenId.toLowerCase() === 'anonymous'
      ),
    [filteredTickets]
  );

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return OVERVIEW_CATEGORIES;
    return OVERVIEW_CATEGORIES.filter(
      (c) => c.keywords.includes(q) || c.title.toLowerCase().includes(q)
    );
  }, [categoryQuery]);

  const handleExportCsv = () => {
    const header = ['Ticket', 'Title', 'Category', 'Ward', 'Status', 'Assignee', 'Confidence', 'Date'];
    const rows = filteredTickets.map((t) => [
      t.ticketCode,
      `"${t.title.replaceAll('"', '""')}"`,
      t.category,
      t.ward,
      t.status,
      t.assignee,
      `${t.aiConfidence}%`,
      `"${t.dateLabel}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `our-city-issues-${city.toLowerCase().replaceAll(' ', '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onShowToast(`Exported ${filteredTickets.length} issue records to CSV.`);
  };

  const renderStatusPill = (status: TicketStatus) => {
    if (status === 'Resolved') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#97f7b1] text-[#00210d] text-[11px] font-bold uppercase whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#003317]" />
          Resolved
        </span>
      );
    }
    if (status === 'In Progress' || status === 'Dispatched') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#dae2ff] text-[#0e419b] text-[11px] font-bold uppercase whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#003b95]" />
          {status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffdad6] text-[#93000a] text-[11px] font-bold uppercase whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a]" />
        {status}
      </span>
    );
  };

  return (
    <div className="flex flex-col w-full space-y-4 @2xl:space-y-5 pb-6">
      {/* Sub-nav / Verified Admin Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f3f3f6] px-3.5 py-2.5 rounded-2xl">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ffffff] text-[12px] font-semibold text-[#1a1c1e] shadow-xs whitespace-nowrap">
            <Icon name="location_on" className="text-[15px] text-[#003b95]" />
            <span>{city} · Ward 1-4</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#97f7b1]/65 text-[11px] font-bold uppercase tracking-wider text-[#003317] whitespace-nowrap">
            <Icon name="verified_user" className="text-[13px]" />
            <span>Verified Admin</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSyncToFirestore && (
            <button
              type="button"
              disabled={syncingDb || !firebaseConnected}
              onClick={async () => {
                setSyncingDb(true);
                try {
                  await onSyncToFirestore();
                } finally {
                  setSyncingDb(false);
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#003b95] hover:bg-[#002768] disabled:opacity-50 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon name="cloud_upload" className="text-[14px]" />
              <span>
                {syncingDb
                  ? 'Syncing Firebase...'
                  : firebaseConnected
                    ? 'Sync All Data to Firebase'
                    : 'Sign in w/ Google to Sync'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('cities-hub')}
            className="px-3 py-1 rounded-full bg-[#ffffff] text-[#003b95] text-[11px] font-bold uppercase tracking-wider shadow-xs hover:bg-[#dae2ff]/40 transition-colors cursor-pointer whitespace-nowrap"
          >
            Municipal Hub →
          </button>
        </div>
      </div>

      {/* Top Row: Volunteer / Coordinator Hero + Live Map Status Card */}
      <div className="grid grid-cols-1 @4xl:grid-cols-12 gap-4">
        {/* Hero Banner */}
        <section className="@4xl:col-span-6 bg-gradient-to-br from-[#003b95] to-[#002768] text-white rounded-2xl p-4 @2xl:p-5 shadow-md relative overflow-hidden flex flex-col justify-between gap-4">
          <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-white/5 pointer-events-none" />
          <div className="flex items-center justify-between gap-2 relative z-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-11 h-11 @2xl:w-12 @2xl:h-12 rounded-full overflow-hidden ring-2 ring-white/25 shrink-0">
                <CivicImage
                  src={STITCH_ASSETS.riyaBadgeAvatar}
                  alt="Riya Sharma"
                  className="w-full h-full object-cover"
                  fallbackIcon="badge"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-[17px] @2xl:text-[18px] font-bold text-white truncate">
                    Riya Sharma
                  </h1>
                  <Icon name="verified" filled className="text-[16px] text-[#97f7b1] shrink-0" />
                </div>
                <p className="text-[12px] text-[#b2c5ff] truncate">
                  {city} Ward 1 · Ops Coordinator
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-white/15 backdrop-blur-md px-2.5 py-1 rounded-full shrink-0">
              <Icon name="star" filled className="text-[16px] text-[#ffdbcb]" />
              <span className="text-[12px] font-bold tabular-nums">{user.adminVolunteerPoints}</span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-xl p-2.5 grid grid-cols-3 gap-1.5 text-center relative z-10">
            <div className="py-1">
              <span className="block text-[20px] @2xl:text-[22px] font-bold text-white tabular-nums">
                {metrics.total}
              </span>
              <span className="text-[10px] @2xl:text-[11px] font-bold uppercase tracking-wider text-[#b2c5ff] whitespace-nowrap">
                Reports
              </span>
            </div>
            <div className="py-1">
              <span className="block text-[20px] @2xl:text-[22px] font-bold text-[#ffb691] tabular-nums">
                {metrics.working}
              </span>
              <span className="text-[10px] @2xl:text-[11px] font-bold uppercase tracking-wider text-[#b2c5ff] whitespace-nowrap">
                Working
              </span>
            </div>
            <div className="py-1">
              <span className="block text-[20px] @2xl:text-[22px] font-bold text-[#97f7b1] tabular-nums">
                {metrics.done}
              </span>
              <span className="text-[10px] @2xl:text-[11px] font-bold uppercase tracking-wider text-[#b2c5ff] whitespace-nowrap">
                Resolved
              </span>
            </div>
          </div>
        </section>

        {/* Live Ward Map Status Card */}
        <section className="@4xl:col-span-6 bg-[#ffffff] rounded-2xl p-4 shadow-sm border border-[#eeeef0] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#003b95]">
                Live City Map · {city}
              </span>
              <h2 className="text-[17px] font-semibold text-[#1a1c1e]">
                Explore Ward Issues &amp; Resolution Status
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('live-map')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#f3f3f6] hover:bg-[#dae2ff] text-[12px] font-semibold text-[#003b95] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <span>Open Map</span>
              <Icon name="arrow_forward" className="text-[15px]" />
            </button>
          </div>

          <div
            onClick={() => onNavigate('live-map')}
            className="relative w-full h-28 rounded-xl overflow-hidden shadow-inner bg-[#e8e8ea] cursor-pointer group"
          >
            <CivicImage
              src={STITCH_ASSETS.miniMapFortMumbai}
              alt="Fort Mumbai Ward Overview Map"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              fallbackIcon="map"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 p-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-[#ffffff]/90 text-[#1a1c1e] text-[11px] font-bold flex items-center gap-1">
                  <Icon name="layers" className="text-[13px] text-[#003b95]" />
                  Ward 1-4 Grid
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#ffffff]/90 text-[#003317] text-[11px] font-bold flex items-center gap-1">
                  <Icon name="radar" className="text-[13px]" />
                  Bandra &amp; Fort Cluster
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-white text-[11px] font-semibold">
                <Icon name="route" className="text-[15px] text-[#ffdbcb]" />
                <span>Patrol Crew 02 active · Click to open full radar</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#ffdad6]/55 p-2 rounded-xl text-center">
              <span className="block text-[16px] font-bold text-[#93000a] tabular-nums">
                {metrics.notStarted}
              </span>
              <span className="text-[11px] font-semibold text-[#93000a]">Not Started</span>
            </div>
            <div className="bg-[#dae2ff]/60 p-2 rounded-xl text-center">
              <span className="block text-[16px] font-bold text-[#002768] tabular-nums">
                {metrics.working}
              </span>
              <span className="text-[11px] font-semibold text-[#002768]">Working</span>
            </div>
            <div className="bg-[#97f7b1]/55 p-2 rounded-xl text-center">
              <span className="block text-[16px] font-bold text-[#003317] tabular-nums">
                {metrics.done}
              </span>
              <span className="text-[11px] font-semibold text-[#003317]">Done</span>
            </div>
          </div>
        </section>
      </div>

      {/* Workspace View Switcher + Search + Ward Chips */}
      <section className="space-y-3">
        <div className="flex flex-col @2xl:flex-row @2xl:items-center gap-2.5">
          <div className="flex-1 flex items-center bg-[#ffffff] border border-[#eeeef0] px-3.5 py-2 rounded-full shadow-sm min-w-0">
            <Icon name="search" className="text-[#747783] text-[20px] mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket ID, tag, or assignee..."
              className="w-full min-w-0 bg-transparent text-[13px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear ticket search"
                onClick={() => setSearchQuery('')}
                className="text-[#747783] hover:text-[#1a1c1e] cursor-pointer shrink-0"
              >
                <Icon name="close" className="text-[17px]" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 @2xl:flex items-center bg-[#e2e2e5] p-1 rounded-full shrink-0 w-full @2xl:w-auto gap-0.5">
            {(
              [
                { id: 'kanban', label: 'Kanban', icon: 'view_kanban' },
                {
                  id: 'anonymous',
                  label: `Anonymous (${anonymousTickets.length})`,
                  icon: 'shield_person',
                },
                { id: 'table', label: 'Table', icon: 'table_rows' },
                { id: 'overview', label: 'Overview', icon: 'dashboard' },
              ] as const
            ).map((view) => {
              const active = workspaceView === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => setWorkspaceView(view.id)}
                  className={`px-2.5 @2xl:px-3 py-1.5 rounded-full text-[11px] @2xl:text-[12px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? view.id === 'anonymous'
                        ? 'bg-[#ba1a1a] text-white shadow-sm'
                        : 'bg-[#ffffff] text-[#002768] shadow-sm'
                      : 'text-[#434652] hover:text-[#1a1c1e]'
                  }`}
                >
                  <Icon name={view.icon} className="text-[15px] shrink-0" />
                  <span className="truncate">{view.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {workspaceView !== 'overview' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {['all', 'Ward 1', 'Ward 2', 'Ward 3', 'Ward 4'].map((w) => {
              const active = wardFilter === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWardFilter(w)}
                  className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#002768] text-white'
                      : 'bg-[#ffffff] border border-[#eeeef0] text-[#434652] hover:bg-[#f3f3f6]'
                  }`}
                >
                  {w === 'all' ? 'All Wards' : w}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* VIEW 1: KANBAN BOARD */}
      {workspaceView === 'kanban' && (
        <section className="space-y-3">
          {/* Mobile Column Selector Tabs (works in both real mobile & 390px preview!) */}
          <div className="flex @4xl:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(['Submitted', 'In Progress', 'Resolved'] as const).map((col) => {
              const active = activeKanbanCol === col;
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => setActiveKanbanCol(col)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#003b95] text-white'
                      : 'bg-[#e8e8ea] text-[#1a1c1e]'
                  }`}
                >
                  <span>{col}</span>
                  <span
                    className={`px-1.5 rounded-full text-[11px] font-bold tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#ffffff] text-[#434652]'
                    }`}
                  >
                    {kanbanColumns[col].length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 @4xl:grid-cols-3 gap-4">
            {(['Submitted', 'In Progress', 'Resolved'] as const).map((col) => {
              const list = kanbanColumns[col];
              const isHiddenOnMobile = activeKanbanCol !== col;
              return (
                <div
                  key={col}
                  className={`${
                    isHiddenOnMobile ? 'hidden @4xl:flex' : 'flex'
                  } flex-col gap-3 bg-[#f3f3f6] rounded-2xl p-3.5 @2xl:p-4`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          col === 'Submitted'
                            ? 'bg-[#ba1a1a]'
                            : col === 'In Progress'
                              ? 'bg-[#315ab4]'
                              : 'bg-[#62c07f]'
                        }`}
                      />
                      <h3 className="text-[16px] font-bold text-[#1a1c1e]">{col}</h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#e2e2e5] text-[11px] font-bold text-[#434652] tabular-nums">
                        {list.length}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {list.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="bg-[#ffffff] rounded-2xl p-3.5 shadow-sm border border-[#eeeef0] flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-[#eeeef0] text-[#434652] text-[11px] font-mono font-semibold">
                            {ticket.ticketCode}
                          </span>
                          {renderStatusPill(ticket.status)}
                        </div>

                        {ticket.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomPhoto({
                                src: ticket.imageUrl!,
                                title: `${ticket.ticketCode} · ${ticket.title}`,
                                subtitle: `${ticket.citizenId} · ${ticket.subtitle}`,
                              })
                            }
                            className="relative w-full h-28 rounded-xl overflow-hidden border border-[#eeeef0] cursor-pointer group"
                          >
                            <CivicImage
                              src={ticket.imageUrl}
                              alt={`${ticket.ticketCode} evidence`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              fallbackIcon="photo"
                            />
                            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-semibold">
                              <Icon name="zoom_in" className="text-[12px]" />
                              <span>Photo</span>
                            </span>
                          </button>
                        )}

                        <div>
                          <button
                            type="button"
                            onClick={() => setInspectedTicket(ticket)}
                            className={`text-left text-[14px] font-semibold leading-snug hover:text-[#003b95] cursor-pointer ${
                              ticket.status === 'Resolved'
                                ? 'line-through text-[#747783]'
                                : 'text-[#1a1c1e]'
                            }`}
                          >
                            {ticket.title}
                          </button>
                          <div className="flex items-center gap-2 mt-1 text-[#434652] text-[12px]">
                            <span className="flex items-center gap-0.5">
                              <Icon name="signpost" className="text-[14px]" />
                              {ticket.ward}
                            </span>
                            <span>·</span>
                            <span className="flex items-center gap-0.5">
                              <Icon name="near_me" className="text-[14px]" />
                              {ticket.distance}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between bg-[#f3f3f6]/70 rounded-xl p-2">
                          <span className="px-2 py-0.5 rounded-full bg-[#dae2ff] text-[#0e419b] text-[11px] font-bold">
                            {ticket.category}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <CivicImage
                              src={ticket.assigneeAvatar || STITCH_ASSETS.riyaBadgeAvatar}
                              alt={ticket.assignee}
                              className="w-6 h-6 rounded-full object-cover"
                              fallbackIcon="person"
                            />
                            <span className="text-[11px] font-semibold text-[#1a1c1e]">
                              {ticket.assignee}
                            </span>
                          </div>
                        </div>

                        {/* Interactive Status Transition & Inspect Controls */}
                        <div className="flex items-center gap-1.5 pt-1">
                          {col !== 'In Progress' && (
                            <button
                              type="button"
                              onClick={() => onUpdateTicketStatus(ticket.id, 'In Progress')}
                              className="flex-1 py-1.5 rounded-lg bg-[#dae2ff]/70 hover:bg-[#dae2ff] text-[#002768] text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              Move to Progress
                            </button>
                          )}
                          {col !== 'Resolved' && (
                            <button
                              type="button"
                              onClick={() => onUpdateTicketStatus(ticket.id, 'Resolved')}
                              className="flex-1 py-1.5 rounded-lg bg-[#97f7b1]/60 hover:bg-[#97f7b1] text-[#003317] text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              Mark Resolved
                            </button>
                          )}
                          {col === 'Resolved' && (
                            <button
                              type="button"
                              onClick={() => onUpdateTicketStatus(ticket.id, 'Submitted')}
                              className="flex-1 py-1.5 rounded-lg bg-[#f3f3f6] hover:bg-[#e8e8ea] text-[#434652] text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              Reopen Ticket
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Inspect ${ticket.ticketCode}`}
                            onClick={() => setInspectedTicket(ticket)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#f3f3f6] hover:bg-[#e2e2e5] text-[#1a1c1e] text-[11px] font-semibold cursor-pointer"
                          >
                            Inspect
                          </button>
                        </div>
                      </div>
                    ))}

                    {list.length === 0 && (
                      <div className="rounded-xl border border-dashed border-[#c4c6d4] p-6 text-center text-[12px] text-[#747783]">
                        No tickets in {col} for the current filter.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* VIEW 1B: SEPARATE ANONYMOUS REPORTS TAB */}
      {workspaceView === 'anonymous' && (
        <section className="space-y-3.5">
          <div className="rounded-2xl bg-[#ffdad6]/45 border border-[#ba1a1a]/25 p-4 flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#ba1a1a] text-white flex items-center justify-center shrink-0">
                <Icon name="shield_person" className="text-[22px]" />
              </div>
              <div>
                <h3 className="text-[17px] font-bold text-[#1a1c1e]">
                  Anonymous Reports Queue ({anonymousTickets.length})
                </h3>
                <p className="text-[12px] text-[#434652]">
                  Zero-trace submissions from guests and shielded citizens—showing reported Ward,
                  street Location, and map Location URLs without exposing reporter identity.
                </p>
              </div>
            </div>
            <span className="self-start @2xl:self-auto px-3 py-1 rounded-full bg-[#ffffff] text-[#93000a] text-[11px] font-bold whitespace-nowrap">
              Identity Protected · 14-A
            </span>
          </div>

          {anonymousTickets.length === 0 ? (
            <div className="bg-[#ffffff] rounded-2xl border border-dashed border-[#c4c6d4] p-8 text-center text-[13px] text-[#747783]">
              No anonymous reports match the current ward or search filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-3.5">
              {anonymousTickets.map((ticket) => {
                const safeMapUrl = isSafeHttpUrl(ticket.locationUrl) ? ticket.locationUrl : undefined;
                return (
                  <article
                    key={ticket.id}
                    className="bg-[#ffffff] rounded-2xl border border-[#eeeef0] p-4 shadow-xs flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#ffdad6] text-[#93000a] text-[11px] font-mono font-bold">
                            {ticket.ticketCode}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#f3f3f6] text-[#434652] text-[11px] font-semibold">
                            {ticket.category}
                          </span>
                        </div>
                        {renderStatusPill(ticket.status)}
                      </div>

                      <div>
                        <h4 className="text-[15px] font-bold text-[#1a1c1e]">{ticket.title}</h4>
                        <p className="text-[12px] text-[#434652] mt-0.5">{ticket.subtitle}</p>
                      </div>

                      {/* Reported Ward & Street Location + Location URL */}
                      <div className="rounded-xl bg-[#f9f9fc] border border-[#eeeef0] p-3 space-y-2 text-[12px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#747783] font-semibold">Reported Ward</span>
                          <span className="font-bold text-[#002768]">{ticket.ward}</span>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[#747783] font-semibold shrink-0">Location</span>
                          <span className="font-semibold text-[#1a1c1e] text-right">
                            {ticket.location || ticket.subtitle}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#eeeef0]">
                          <span className="text-[#747783] font-semibold shrink-0">Location URL</span>
                          {safeMapUrl ? (
                            <a
                              href={safeMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#003b95] font-bold hover:underline truncate max-w-[230px]"
                            >
                              <Icon name="open_in_new" className="text-[14px] shrink-0" />
                              <span className="truncate">Open Map Pin</span>
                            </a>
                          ) : (
                            <span className="text-[#747783]">No URL provided</span>
                          )}
                        </div>
                      </div>

                      {ticket.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomPhoto({
                              src: ticket.imageUrl!,
                              title: `${ticket.ticketCode} · Anonymous Report`,
                              subtitle: `${ticket.ward} · ${ticket.location || ticket.subtitle}`,
                            })
                          }
                          className="relative w-full h-36 rounded-xl overflow-hidden border border-[#eeeef0] cursor-pointer group"
                        >
                          <CivicImage
                            src={ticket.imageUrl}
                            alt={`${ticket.ticketCode} anonymous evidence`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            fallbackIcon="photo"
                          />
                          <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/75 text-white text-[10px] font-semibold flex items-center gap-1">
                            <Icon name="zoom_in" className="text-[13px]" />
                            <span>Inspect Photo</span>
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#f3f3f6]">
                      <select
                        aria-label={`Update status for ${ticket.ticketCode}`}
                        value={ticket.status}
                        onChange={(e) =>
                          onUpdateTicketStatus(ticket.id, e.target.value as TicketStatus)
                        }
                        className="flex-1 h-9 rounded-full bg-[#f3f3f6] border border-[#e2e2e5] px-3 text-[12px] font-semibold text-[#1a1c1e] cursor-pointer focus:outline-none"
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Dispatched">Dispatched</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setInspectedTicket(ticket)}
                        className="px-3.5 h-9 rounded-full bg-[#dae2ff] text-[#002768] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* VIEW 2: DATA TABLE */}
      {workspaceView === 'table' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-[18px] font-bold text-[#1a1c1e]">Admin Issues Registry</h3>
              <p className="text-[12px] text-[#434652] tabular-nums">
                {filteredTickets.length} active community submissions
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#003b95] text-white text-[12px] font-semibold hover:bg-[#002768] transition-colors cursor-pointer"
            >
              <Icon name="download" className="text-[16px]" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="bg-[#ffffff] rounded-2xl shadow-sm border border-[#eeeef0] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#f3f3f6] text-[#434652] text-[11px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Issue &amp; Ward</th>
                    <th className="py-3 px-4">Assignee</th>
                    <th className="py-3 px-4">AI Match</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eeeef0]">
                  {filteredTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      onClick={() => setInspectedTicket(ticket)}
                      className="hover:bg-[#f9f9fc] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-[#003b95] whitespace-nowrap">
                        {ticket.ticketCode}
                      </td>
                      <td className="py-3 px-4 min-w-[220px]">
                        <div className="flex items-center gap-2.5">
                          {ticket.imageUrl && (
                            <CivicImage
                              src={ticket.imageUrl}
                              alt={ticket.ticketCode}
                              className="w-10 h-10 rounded-lg object-cover border border-[#e2e2e5] shrink-0"
                              fallbackIcon="photo"
                            />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`font-semibold ${
                                ticket.status === 'Resolved'
                                  ? 'line-through text-[#747783]'
                                  : 'text-[#1a1c1e]'
                              }`}
                            >
                              {ticket.title}
                            </p>
                            <p className="text-[11px] text-[#434652]">
                              {ticket.ward} · {ticket.subtitle}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <CivicImage
                            src={ticket.assigneeAvatar || STITCH_ASSETS.riyaBadgeAvatar}
                            alt={ticket.assignee}
                            className="w-7 h-7 rounded-full object-cover"
                            fallbackIcon="person"
                          />
                          <span className="font-semibold text-[#1a1c1e]">{ticket.assignee}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#004c25] tabular-nums whitespace-nowrap">
                        {ticket.aiConfidence}%
                      </td>
                      <td
                        className="py-3 px-4 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Change status for ${ticket.ticketCode}`}
                          value={ticket.status}
                          onChange={(e) =>
                            onUpdateTicketStatus(ticket.id, e.target.value as TicketStatus)
                          }
                          className="rounded-full bg-[#f3f3f6] border border-[#e2e2e5] px-3 py-1 text-[11px] font-bold text-[#1a1c1e] focus:outline-none cursor-pointer"
                        >
                          <option value="Submitted">Submitted</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* VIEW 3: DASHBOARD OVERVIEW */}
      {workspaceView === 'overview' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] @2xl:text-[18px] font-bold text-[#1a1c1e]">
              Report an Issue
            </h2>
            <div className="flex items-center gap-1.5 bg-[#f3f3f6] px-3 py-1.5 rounded-full w-36 @2xl:w-44">
              <Icon name="search" className="text-[16px] text-[#747783] shrink-0" />
              <input
                type="text"
                value={categoryQuery}
                onChange={(e) => setCategoryQuery(e.target.value)}
                placeholder="Filter..."
                className="bg-transparent text-[12px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none w-full min-w-0"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 @2xl:grid-cols-3 gap-2.5 @2xl:gap-3">
            {filteredCategories.map((cat) => (
              <button
                key={cat.title}
                type="button"
                onClick={() => onNavigate('report-issue')}
                className="flex flex-col p-3.5 @2xl:p-4 bg-[#ffffff] rounded-2xl shadow-sm border border-[#eeeef0] text-left hover:shadow-md hover:border-[#b2c5ff] active:scale-[0.98] transition-all cursor-pointer"
              >
                <div
                  className={`w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-xl flex items-center justify-center mb-2 ${cat.bgClass}`}
                >
                  <Icon name={cat.icon} className="text-[21px]" />
                </div>
                <span className="text-[15px] @2xl:text-[16px] font-semibold text-[#1a1c1e]">
                  {cat.title}
                </span>
                <span className="text-[12px] text-[#434652] line-clamp-2 mt-0.5">{cat.desc}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-[#1a1c1e]">Recent in {city}</h3>
              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="text-[12px] font-semibold text-[#003b95] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            {tickets.slice(0, 2).map((t) => (
              <div
                key={t.id}
                onClick={() => onNavigate('status')}
                className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] flex flex-col gap-2 cursor-pointer hover:border-[#b2c5ff]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-mono font-bold text-[#003b95]">
                    {t.ticketCode} · {t.ward}
                  </span>
                  {renderStatusPill(t.status)}
                </div>
                <p className="text-[15px] font-semibold text-[#1a1c1e] leading-snug">{t.title}</p>
                <p className="text-[12px] text-[#434652]">
                  {t.department} · {t.distance}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Civic Accountability & Bottom Utilities */}
      <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={() => setShowLeaderboard(true)}
          className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] flex items-center justify-between gap-3 hover:border-[#b2c5ff] transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#97f7b1] flex items-center justify-center text-[#003317] shrink-0">
              <Icon name="emoji_events" className="text-[20px]" />
            </div>
            <div className="min-w-0">
              <h4 className="text-[14px] font-bold text-[#1a1c1e] truncate">
                Ward 1 Civic Champions
              </h4>
              <p className="text-[12px] text-[#434652] line-clamp-1">
                Top 5% fastest resolutions in {city}
              </p>
            </div>
          </div>
          <Icon name="chevron_right" className="text-[20px] text-[#434652] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setShowFeedback(true)}
          className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] flex items-center justify-between gap-3 hover:border-[#b2c5ff] transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#ffdbcb] flex items-center justify-center text-[#994614] shrink-0">
              <Icon name="rate_review" className="text-[20px]" />
            </div>
            <div className="min-w-0">
              <h4 className="text-[14px] font-bold text-[#1a1c1e] truncate">
                App Feedback &amp; SLA Audit
              </h4>
              <p className="text-[12px] text-[#434652] line-clamp-1">
                Submit ward dispatch rating
              </p>
            </div>
          </div>
          <Icon name="chevron_right" className="text-[20px] text-[#434652] shrink-0" />
        </button>
      </div>

      {/* Leaderboard Modal */}
      {showLeaderboard && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowLeaderboard(false)}
        >
          <div
            className="w-full max-w-md bg-[#ffffff] rounded-2xl p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="leaderboard" className="text-[22px] text-[#003b95]" />
                <h3 className="text-[18px] font-bold text-[#1a1c1e]">Civic Leaderboard</h3>
              </div>
              <button
                type="button"
                aria-label="Close leaderboard"
                onClick={() => setShowLeaderboard(false)}
                className="w-9 h-9 rounded-full bg-[#f3f3f6] flex items-center justify-center text-[#434652] cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>

            <div className="space-y-2">
              {LEADERBOARD_ROWS.map((row) => (
                <div
                  key={row.rank}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#f3f3f6]"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#003b95] text-white text-[12px] font-bold flex items-center justify-center tabular-nums">
                      {row.rank}
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-[#1a1c1e]">{row.name}</p>
                      <p className="text-[11px] text-[#434652]">{row.ward}</p>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-[14px] font-bold text-[#003b95]">{row.points} pts</p>
                    <p className="text-[11px] text-[#004c25]">{row.resolved} resolved</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedback && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowFeedback(false)}
        >
          <div
            className="w-full max-w-md bg-[#ffffff] rounded-2xl p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-[#1a1c1e]">App &amp; Dispatch Feedback</h3>
              <button
                type="button"
                aria-label="Close feedback"
                onClick={() => setShowFeedback(false)}
                className="w-9 h-9 rounded-full bg-[#f3f3f6] flex items-center justify-center text-[#434652] cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="block text-[12px] font-semibold text-[#434652] mb-1.5">
                  Dispatch Quality Rating
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFeedbackRating(star)}
                      className="w-10 h-10 rounded-xl bg-[#f3f3f6] flex items-center justify-center cursor-pointer"
                    >
                      <Icon
                        name="star"
                        filled={star <= feedbackRating}
                        className={`text-[22px] ${
                          star <= feedbackRating ? 'text-[#994614]' : 'text-[#c4c6d4]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={3}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Share notes on AI routing accuracy or ward crew response..."
                className="w-full rounded-xl bg-[#f3f3f6] p-3 text-[13px] text-[#1a1c1e] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setShowFeedback(false);
                setFeedbackText('');
                onShowToast(`Thank you! ${feedbackRating}-star civic feedback recorded.`);
              }}
              className="w-full py-2.5 rounded-full bg-[#003b95] text-white text-[13px] font-semibold cursor-pointer"
            >
              Submit Feedback
            </button>
          </div>
        </div>
      )}

      {/* Admin Ticket Inspection Modal with Uploaded Photo Preview */}
      {inspectedTicket && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setInspectedTicket(null)}
        >
          <div
            className="w-full max-w-md bg-[#ffffff] rounded-2xl p-5 shadow-xl space-y-4 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[12px] font-mono font-bold text-[#003b95]">
                  {inspectedTicket.ticketCode} · {inspectedTicket.category}
                </span>
                <h3 className="text-[18px] font-bold text-[#1a1c1e] mt-0.5">
                  {inspectedTicket.title}
                </h3>
                <p className="text-[12px] text-[#434652] mt-0.5">{inspectedTicket.subtitle}</p>
              </div>
              <button
                type="button"
                aria-label="Close inspection modal"
                onClick={() => setInspectedTicket(null)}
                className="w-9 h-9 rounded-full bg-[#f3f3f6] flex items-center justify-center text-[#434652] cursor-pointer shrink-0"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>

            {inspectedTicket.imageUrl ? (
              <button
                type="button"
                onClick={() =>
                  setZoomPhoto({
                    src: inspectedTicket.imageUrl!,
                    title: `${inspectedTicket.ticketCode} · ${inspectedTicket.title}`,
                    subtitle: inspectedTicket.subtitle,
                  })
                }
                className="relative w-full h-44 rounded-xl overflow-hidden border border-[#e2e2e5] cursor-pointer group"
              >
                <CivicImage
                  src={inspectedTicket.imageUrl}
                  alt={inspectedTicket.title}
                  className="w-full h-full object-cover"
                  fallbackIcon="photo"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold">
                  <Icon name="zoom_in" className="text-[14px]" />
                  <span>Full Photo Preview</span>
                </span>
              </button>
            ) : (
              <div className="rounded-xl bg-[#f3f3f6] p-3 text-[12px] text-[#747783] flex items-center gap-2">
                <Icon name="image_not_supported" className="text-[18px]" />
                <span>No citizen photo attached to this ticket.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 bg-[#f3f3f6] rounded-xl p-3 text-[12px]">
              <div>
                <span className="text-[#747783] block">Reporter</span>
                <span className="font-semibold text-[#1a1c1e]">
                  {inspectedTicket.anonymous ? 'Anonymous (Shielded)' : inspectedTicket.citizenId}
                </span>
              </div>
              <div>
                <span className="text-[#747783] block">Reported Ward</span>
                <span className="font-semibold text-[#002768]">{inspectedTicket.ward}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[#747783] block">Location</span>
                <span className="font-semibold text-[#1a1c1e]">
                  {inspectedTicket.location || inspectedTicket.subtitle}
                </span>
              </div>
              {isSafeHttpUrl(inspectedTicket.locationUrl) && (
                <div className="col-span-2">
                  <span className="text-[#747783] block">Location URL</span>
                  <a
                    href={inspectedTicket.locationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#003b95] font-bold hover:underline break-all"
                  >
                    <Icon name="open_in_new" className="text-[14px] shrink-0" />
                    <span>{inspectedTicket.locationUrl}</span>
                  </a>
                </div>
              )}
              <div>
                <span className="text-[#747783] block">Department</span>
                <span className="font-semibold text-[#1a1c1e]">{inspectedTicket.department}</span>
              </div>
              <div>
                <span className="text-[#747783] block">AI Confidence &amp; Severity</span>
                <span className="font-semibold text-[#004c25] tabular-nums">
                  {inspectedTicket.aiConfidence}% · {inspectedTicket.severity}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onUpdateTicketStatus(inspectedTicket.id, 'In Progress');
                  setInspectedTicket(null);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#dae2ff] text-[#002768] text-[12px] font-semibold cursor-pointer"
              >
                Dispatch Crew
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateTicketStatus(inspectedTicket.id, 'Resolved');
                  setInspectedTicket(null);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#004c25] text-white text-[12px] font-semibold cursor-pointer"
              >
                Mark Resolved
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
