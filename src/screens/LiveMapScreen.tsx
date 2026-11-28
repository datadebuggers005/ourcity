import { useMemo, useState } from 'react';
import type { MapIncident, NavScreen } from '../types/civic';
import { Icon } from '../components/Icon';

interface LiveMapScreenProps {
  incidents: MapIncident[];
  onNavigate: (screen: NavScreen) => void;
  onShowToast: (msg: string) => void;
}

export function LiveMapScreen({ incidents, onNavigate, onShowToast }: LiveMapScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [listMode, setListMode] = useState(false);
  const [showGridLayer, setShowGridLayer] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [detailIncident, setDetailIncident] = useState<MapIncident | null>(null);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchesCat =
        activeCategory === 'All' ||
        (activeCategory === 'AI Verified' ? inc.aiVerified : inc.category === activeCategory);
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        inc.title.toLowerCase().includes(q) ||
        inc.subtitle.toLowerCase().includes(q) ||
        inc.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [incidents, activeCategory, searchQuery]);

  const activeIncident = filteredIncidents[selectedIndex] || filteredIncidents[0] || null;

  return (
    <div className="flex flex-col w-full space-y-4">
      {/* Map Canvas Container */}
      <div className="relative w-full h-[360px] @2xl:h-[480px] @4xl:h-[540px] rounded-2xl bg-[#e8e8ea] overflow-hidden shadow-sm border border-[#e2e2e5]">
        {/* Interactive Vector Civic Map */}
        <div
          className="w-full h-full transition-transform duration-300 ease-out origin-center"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          <svg
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            viewBox="0 0 800 1000"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id="urban-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E2E5" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="800" height="1000" fill="#F3F3F6" />
            {showGridLayer && <rect width="800" height="1000" fill="url(#urban-grid)" opacity="0.7" />}
            {/* Parks */}
            <path
              d="M 80,180 C 130,170 170,220 160,310 C 150,370 80,390 50,340 C 20,290 30,190 80,180 Z"
              fill="#EAF7EE"
            />
            <path
              d="M 520,380 C 580,360 690,400 680,510 C 670,590 590,620 540,580 C 490,540 480,410 520,380 Z"
              fill="#EAF7EE"
            />
            {/* River / Canal */}
            <path
              d="M -20,620 C 140,640 280,580 430,640 C 580,700 700,680 820,720"
              fill="none"
              stroke="#DAE2FF"
              strokeLinecap="round"
              strokeWidth="32"
            />
            {/* Streets */}
            <g stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="14">
              <line x1="60" x2="740" y1="120" y2="120" />
              <line x1="40" x2="760" y1="280" y2="280" />
              <line x1="40" x2="760" y1="440" y2="440" />
              <line x1="60" x2="740" y1="780" y2="780" />
              <line x1="140" x2="140" y1="40" y2="920" />
              <line x1="320" x2="320" y1="40" y2="920" />
              <line x1="500" x2="500" y1="40" y2="920" />
              <line x1="680" x2="680" y1="40" y2="920" />
            </g>
            {/* Primary Arteries */}
            <g stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="24">
              <path d="M -10,340 L 810,340" />
              <path d="M 220,-20 L 220,1020" />
              <path d="M 590,-20 L 590,1020" />
              <path d="M 60,860 L 740,200" />
            </g>
            <g stroke="#EEEFF2" strokeDasharray="8 8" strokeWidth="2">
              <path d="M -10,340 L 810,340" />
              <path d="M 220,-20 L 220,1020" />
              <path d="M 590,-20 L 590,1020" />
              <path d="M 60,860 L 740,200" />
            </g>
            <g fill="#747783" fontFamily="Plus Jakarta Sans" fontSize="11" fontWeight="600">
              <text fill="#004C25" x="75" y="240">
                Central Park District
              </text>
              <text x="330" y="325">
                Main Street
              </text>
              <text transform="rotate(-40 475,225)" x="475" y="225">
                Palm Parkway
              </text>
              <text x="235" y="475">
                Market Square
              </text>
              <text x="605" y="260">
                Sector 4 Border
              </text>
              <text x="540" y="740">
                Industrial Zone
              </text>
              <text x="235" y="675">
                Central Ave
              </text>
            </g>
            <g transform="translate(198, 418)">
              <rect fill="#003B95" height="20" rx="10" width="44" />
              <text
                fill="#FFFFFF"
                fontFamily="Plus Jakarta Sans"
                fontSize="9"
                fontWeight="700"
                textAnchor="middle"
                x="22"
                y="14"
              >
                M-EX3
              </text>
            </g>
          </svg>
        </div>

        {/* Top Overlay: Search & Category Filters */}
        <div className="absolute top-3 inset-x-0 px-3 flex flex-col gap-2 z-20">
          <div className="flex items-center gap-2 bg-[#ffffff]/95 backdrop-blur-md rounded-full shadow-md px-3 py-1.5 max-w-xl min-w-0">
            <Icon name="search" className="text-[19px] text-[#747783] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Sector 4 issues..."
              className="flex-1 min-w-0 bg-transparent text-[13px] text-[#1a1c1e] focus:outline-none placeholder:text-[#747783]"
            />
            <div className="flex items-center gap-1 bg-[#dae2ff] pl-2 pr-1.5 py-0.5 rounded-full shrink-0">
              <span className="text-[10px] font-bold text-[#001847] whitespace-nowrap">Sector 4</span>
              <span className="w-4 h-4 rounded-full bg-[#002768] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {filteredIncidents.length}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {(['All', 'Water', 'Potholes', 'Fires', 'AI Verified'] as const).map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    setSelectedIndex(0);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold shadow-sm shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#003b95] text-white'
                      : 'bg-[#ffffff]/92 backdrop-blur-md text-[#1a1c1e] hover:bg-[#ffffff]'
                  }`}
                >
                  {cat === 'All' && <Icon name="tune" className="text-[15px]" />}
                  {cat === 'AI Verified' && (
                    <Icon name="auto_awesome" filled className="text-[15px] text-[#004c25]" />
                  )}
                  <span>{cat === 'All' ? 'All Incidents' : cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Geographic Incident Pins */}
        {filteredIncidents.map((inc, idx) => {
          const isSelected = activeIncident?.id === inc.id;
          const pinBg =
            inc.tone === 'primary'
              ? 'bg-[#003b95]'
              : inc.tone === 'secondary'
                ? 'bg-[#994614]'
                : 'bg-[#ba1a1a]';
          const iconName =
            inc.category === 'Water'
              ? 'water_drop'
              : inc.category === 'Potholes'
                ? 'warning'
                : 'local_fire_department';

          return (
            <button
              key={inc.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              style={{ top: inc.pinTop, left: inc.pinLeft }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer group"
            >
              <div className="relative flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full ${pinBg} text-white flex items-center justify-center shadow-lg ring-4 transition-transform ${
                    isSelected ? 'ring-[#dae2ff] scale-115' : 'ring-white group-hover:scale-110'
                  }`}
                >
                  <Icon name={iconName} filled className="text-[20px]" />
                </div>
                <div className={`w-2 h-2 ${pinBg} rotate-45 -mt-1`} />
                <div
                  className={`mt-1 px-2 py-0.5 rounded-full shadow-md whitespace-nowrap text-[11px] font-semibold ${
                    inc.tone === 'error'
                      ? 'bg-[#ba1a1a] text-white'
                      : 'bg-[#ffffff] text-[#1a1c1e]'
                  }`}
                >
                  {inc.pinLabel}
                </div>
              </div>
            </button>
          );
        })}

        {/* Floating Map Controls (Right Edge) */}
        <div className="absolute right-3 bottom-4 flex flex-col gap-2 z-20">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoomLevel((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
            className="w-10 h-10 rounded-full bg-[#ffffff]/95 backdrop-blur-md shadow-md text-[#002768] flex items-center justify-center hover:bg-[#f3f3f6] cursor-pointer"
          >
            <Icon name="add" className="text-[20px]" />
          </button>
          <button
            type="button"
            aria-label="Recenter map"
            onClick={() => {
              setZoomLevel(1);
              onShowToast('Map recentered to Sector 4, City Center');
            }}
            className="w-10 h-10 rounded-full bg-[#ffffff]/95 backdrop-blur-md shadow-md text-[#003b95] flex items-center justify-center hover:bg-[#f3f3f6] cursor-pointer"
          >
            <Icon name="my_location" className="text-[20px]" />
          </button>
          <button
            type="button"
            aria-label="Toggle urban grid layer"
            onClick={() => setShowGridLayer((prev) => !prev)}
            className={`w-10 h-10 rounded-full backdrop-blur-md shadow-md flex items-center justify-center cursor-pointer ${
              showGridLayer ? 'bg-[#003b95] text-white' : 'bg-[#ffffff]/95 text-[#434652]'
            }`}
          >
            <Icon name="layers" className="text-[20px]" />
          </button>
        </div>

        {/* Live Dispatch Link Pill */}
        <div className="absolute left-3 bottom-4 bg-[#ffffff]/92 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm flex items-center gap-2 z-20">
          <Icon name="radar" className="text-[16px] text-[#004c25]" />
          <span className="text-[11px] font-semibold text-[#434652]">
            Sector 4 Dispatch Link Active
          </span>
        </div>
      </div>

      {/* Nearby Incidents Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] font-bold text-[#1a1c1e]">Nearby Incidents</h2>
            <span className="text-[12px] font-semibold text-[#747783] tabular-nums">
              · {filteredIncidents.length} within 3 km
            </span>
          </div>
          <button
            type="button"
            onClick={() => setListMode((prev) => !prev)}
            className="text-[13px] font-semibold text-[#003b95] hover:underline flex items-center gap-0.5 cursor-pointer"
          >
            <span>{listMode ? 'Card Deck' : 'List View'}</span>
            <Icon name="chevron_right" className="text-[16px]" />
          </button>
        </div>

        <div
          className={
            listMode
              ? 'grid grid-cols-1 gap-3'
              : 'grid grid-cols-1 @3xl:grid-cols-3 gap-3.5'
          }
        >
          {filteredIncidents.map((inc, idx) => {
            const isSelected = activeIncident?.id === inc.id;
            return (
              <div
                key={inc.id}
                onClick={() => setSelectedIndex(idx)}
                className={`bg-[#ffffff] rounded-2xl p-4 shadow-sm flex flex-col gap-3 transition-all cursor-pointer border ${
                  isSelected
                    ? 'border-[#003b95] ring-2 ring-[#003b95]/20'
                    : 'border-[#eeeef0] hover:border-[#c4c6d4]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                      inc.tone === 'primary'
                        ? 'bg-[#dae2ff]/70 text-[#001847]'
                        : inc.tone === 'secondary'
                          ? 'bg-[#ffdbcb] text-[#341100]'
                          : 'bg-[#ffdad6] text-[#93000a]'
                    }`}
                  >
                    <Icon
                      name={
                        inc.category === 'Water'
                          ? 'water_drop'
                          : inc.category === 'Potholes'
                            ? 'warning'
                            : 'local_fire_department'
                      }
                      filled
                      className="text-[15px]"
                    />
                    <span>{inc.categoryBadge}</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#747783] flex items-center gap-0.5 tabular-nums">
                    <Icon name="near_me" className="text-[14px]" />
                    {inc.distance}
                  </span>
                </div>

                <div>
                  <h3 className="text-[16px] font-bold text-[#1a1c1e] line-clamp-1">{inc.title}</h3>
                  <p className="text-[12px] text-[#434652] mt-0.5">{inc.subtitle}</p>
                </div>

                <div className="flex items-center justify-between bg-[#f3f3f6] px-3 py-2 rounded-xl text-[12px]">
                  <span className="flex items-center gap-1.5 font-semibold text-[#1a1c1e]">
                    <Icon name="verified" filled className="text-[16px] text-[#003b95]" />
                    <span className="tabular-nums">AI Confirmed {inc.aiConfidence}%</span>
                  </span>
                  <span
                    className={`font-semibold ${
                      inc.tone === 'error'
                        ? 'text-[#ba1a1a]'
                        : inc.tone === 'secondary'
                          ? 'text-[#994614]'
                          : 'text-[#003b95]'
                    }`}
                  >
                    {inc.statusLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="flex items-center gap-1 text-[12px] text-[#434652] min-w-0">
                    <Icon name={inc.footerIcon} className="text-[16px] shrink-0" />
                    <span className="truncate">{inc.footerLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetailIncident(inc);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#003b95] text-white'
                        : 'bg-[#e8e8ea] text-[#1a1c1e] hover:bg-[#dae2ff]'
                    }`}
                  >
                    <span>View Details</span>
                    <Icon name="arrow_forward" className="text-[15px]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Incident Details Modal */}
      {detailIncident && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-[#003b95]">
                  {detailIncident.categoryBadge} · {detailIncident.distance}
                </p>
                <h3 className="text-[20px] font-bold text-[#1a1c1e] mt-0.5">
                  {detailIncident.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setDetailIncident(null)}
                className="w-9 h-9 rounded-full bg-[#f3f3f6] flex items-center justify-center text-[#434652] cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
            <p className="text-[14px] text-[#434652] leading-relaxed">{detailIncident.subtitle}</p>
            <div className="bg-[#f3f3f6] rounded-2xl p-3.5 space-y-1.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#747783]">AI Confidence</span>
                <span className="font-bold text-[#004c25] tabular-nums">
                  {detailIncident.aiConfidence}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#747783]">Dispatch Status</span>
                <span className="font-semibold text-[#1a1c1e]">{detailIncident.statusLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#747783]">Field Note</span>
                <span className="font-medium text-[#1a1c1e]">{detailIncident.footerLabel}</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDetailIncident(null);
                  onNavigate('status');
                }}
                className="flex-1 py-2.5 rounded-full bg-[#003b95] text-white text-[13px] font-semibold cursor-pointer"
              >
                Track Resolution
              </button>
              <button
                type="button"
                onClick={() => {
                  setDetailIncident(null);
                  onNavigate('report-issue');
                }}
                className="flex-1 py-2.5 rounded-full bg-[#e8e8ea] text-[#1a1c1e] text-[13px] font-semibold cursor-pointer"
              >
                Add Follow-up
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
