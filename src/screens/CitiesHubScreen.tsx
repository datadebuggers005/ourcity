import { useMemo, useState } from 'react';
import type { CityName, Jurisdiction, NavScreen } from '../types/civic';
import { Icon } from '../components/Icon';

interface CitiesHubScreenProps {
  activeCity: CityName;
  jurisdictions: Jurisdiction[];
  onSelectCity: (city: CityName) => void;
  onAddJurisdiction: (jur: Omit<Jurisdiction, 'id'>) => void;
  onNavigate: (screen: NavScreen) => void;
  onShowToast: (msg: string) => void;
}

export function CitiesHubScreen({
  activeCity,
  jurisdictions,
  onSelectCity,
  onAddJurisdiction,
  onNavigate,
  onShowToast,
}: CitiesHubScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'sos' | 'pending'>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  const [newZone, setNewZone] = useState('');
  const [newDesk, setNewDesk] = useState('');
  const [newCity, setNewCity] = useState<CityName>(activeCity);
  const [newStatus, setNewStatus] = useState<'verified' | 'sos' | 'pending'>('verified');

  const counts = useMemo(
    () => ({
      all: jurisdictions.length,
      verified: jurisdictions.filter((j) => j.status === 'verified').length,
      sos: jurisdictions.filter((j) => j.status === 'sos').length,
      pending: jurisdictions.filter((j) => j.status === 'pending').length,
      totalLoad: jurisdictions.reduce((acc, j) => acc + j.activeReports, 0),
    }),
    [jurisdictions]
  );

  const filteredJurisdictions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jurisdictions.filter((j) => {
      const matchesStatus = statusFilter === 'all' || j.status === statusFilter;
      const matchesQuery =
        !q ||
        j.zoneName.toLowerCase().includes(q) ||
        j.deskName.toLowerCase().includes(q) ||
        j.city.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [jurisdictions, statusFilter, searchQuery]);

  const handleCreateJurisdiction = () => {
    if (!newZone.trim() || !newDesk.trim()) {
      onShowToast('Please enter both a zone name and emergency desk.');
      return;
    }
    onAddJurisdiction({
      zoneName: newZone.trim(),
      deskName: newDesk.trim(),
      city: newCity,
      status: newStatus,
      activeReports: 64,
      icon: newStatus === 'sos' ? 'emergency' : 'location_city',
    });
    setNewZone('');
    setNewDesk('');
    setShowAddModal(false);
    onShowToast(`Jurisdiction "${newZone.trim()}" onboarded to ${newCity}`);
  };

  return (
    <div className="flex flex-col w-full gap-4 pb-6">
      {/* Page Header */}
      <section className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[11px] font-bold text-[#003b95] uppercase tracking-wider">
              Civic Operations
            </span>
            <h1 className="text-[24px] font-bold text-[#1a1c1e] leading-tight">
              Municipal Jurisdictions &amp; Admin Console
            </h1>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-[#003b95] text-white text-[14px] font-semibold px-5 py-2.5 rounded-full shadow-md hover:bg-[#002768] active:scale-95 transition-all cursor-pointer"
          >
            <Icon name="add_location_alt" className="text-[18px]" />
            <span>Add Jurisdiction</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('admin-console')}
            className="flex items-center gap-1.5 bg-[#f3f3f6] hover:bg-[#e8e8ea] px-4 py-2 rounded-full text-[12px] font-semibold text-[#003b95] transition-colors cursor-pointer"
          >
            <Icon name="admin_panel_settings" className="text-[16px]" />
            <span>Open Operations Console</span>
          </button>
        </div>
      </section>

      {/* Civic Stat Strip */}
      <section className="bg-[#003b95] text-white rounded-2xl p-4 shadow-md relative overflow-hidden">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/5 pointer-events-none" />
        <div className="grid grid-cols-3 gap-2 items-center relative z-10">
          <div className="flex flex-col">
            <span className="text-[20px] @2xl:text-[24px] font-bold text-white tabular-nums">
              {counts.all}
            </span>
            <span className="text-[10px] @2xl:text-[11px] font-bold text-[#8cabff] uppercase">
              Active Zones
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[20px] @2xl:text-[24px] font-bold text-white tabular-nums">
              {counts.totalLoad.toLocaleString()}
            </span>
            <span className="text-[10px] @2xl:text-[11px] font-bold text-[#8cabff] uppercase">
              Active Load
            </span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <div className="flex flex-col items-end">
              <span className="text-[16px] @2xl:text-[18px] font-semibold text-[#97f7b1] tabular-nums">
                98.4%
              </span>
              <span className="text-[10px] @2xl:text-[11px] font-bold text-[#8cabff] uppercase">
                SLA
              </span>
            </div>
            <svg aria-hidden="true" className="hidden @xl:block w-9 h-9 text-[#97f7b1]" viewBox="0 0 36 36">
              <circle
                cx="18"
                cy="18"
                fill="none"
                r="14"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeWidth="3.5"
              />
              <circle
                cx="18"
                cy="18"
                fill="none"
                r="14"
                stroke="currentColor"
                strokeDasharray="86 100"
                strokeLinecap="round"
                strokeWidth="3.5"
                transform="rotate(-90 18 18)"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Search & Filter Pills */}
      <section className="flex flex-col gap-2.5">
        <div className="relative flex items-center w-full h-11 bg-[#ffffff] rounded-full shadow-sm border border-[#eeeef0] px-4">
          <Icon name="search" className="text-[20px] text-[#434652] mr-2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cities, districts & emergency desks"
            className="w-full bg-transparent text-[14px] text-[#1a1c1e] placeholder:text-[#434652] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="flex items-center justify-center w-7 h-7 rounded-full bg-[#f3f3f6] text-[#434652] hover:text-[#1a1c1e] cursor-pointer"
            >
              <Icon name="close" className="text-[16px]" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'verified', label: `Verified (${counts.verified})` },
              { id: 'sos', label: `SOS Review (${counts.sos})` },
              { id: 'pending', label: `Pending Setup (${counts.pending})` },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`px-4 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[#003b95] text-white'
                    : 'bg-[#f3f3f6] text-[#434652] hover:bg-[#eeeef0]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Jurisdictions Grid */}
      {filteredJurisdictions.length > 0 ? (
        <section className="grid grid-cols-1 @3xl:grid-cols-2 gap-3">
          {filteredJurisdictions.map((jur) => {
            const isActiveCity = jur.city === activeCity;
            return (
              <article
                key={jur.id}
                onClick={() => {
                  onSelectCity(jur.city);
                  onShowToast(`Active jurisdiction switched to ${jur.city} · ${jur.zoneName}`);
                }}
                className={`bg-[#ffffff] rounded-2xl p-3.5 @2xl:p-4 shadow-sm border transition-all cursor-pointer flex flex-col gap-3 ${
                  isActiveCity
                    ? 'border-[#003b95] ring-2 ring-[#003b95]/10'
                    : 'border-[#eeeef0] hover:border-[#b2c5ff]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        jur.status === 'verified'
                          ? 'bg-[#dae2ff] text-[#003b95]'
                          : jur.status === 'sos'
                            ? 'bg-[#ffdbcb] text-[#793100]'
                            : 'bg-[#eeeef0] text-[#434652]'
                      }`}
                    >
                      <Icon name={jur.icon} className="text-[21px]" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-bold text-[#434652] uppercase">
                        {jur.city} · Zone
                      </span>
                      <h2 className="text-[16px] font-semibold text-[#1a1c1e] line-clamp-2 leading-snug">
                        {jur.zoneName}
                      </h2>
                    </div>
                  </div>

                  {jur.status === 'verified' && (
                    <span className="inline-flex items-center gap-1 bg-[#97f7b1] text-[#005229] text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#005229]" />
                      Verified
                    </span>
                  )}
                  {jur.status === 'sos' && (
                    <span className="inline-flex items-center gap-1 bg-[#ffdbcb] text-[#793100] text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#793100]" />
                      SOS Review
                    </span>
                  )}
                  {jur.status === 'pending' && (
                    <span className="inline-flex items-center gap-1 bg-[#e8e8ea] text-[#434652] text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#747783]" />
                      Pending
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 bg-[#f3f3f6] rounded-xl p-2.5">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-bold text-[#434652] uppercase">
                      District &amp; Fire Desk
                    </span>
                    <span className="text-[14px] text-[#1a1c1e] font-semibold truncate">
                      {jur.deskName}
                    </span>
                  </div>
                  <div className="flex flex-col items-end min-w-0">
                    <span className="text-[11px] font-bold text-[#434652] uppercase">
                      Active Load
                    </span>
                    <span
                      className={`text-[14px] font-semibold tabular-nums ${
                        jur.status === 'sos'
                          ? 'text-[#994614]'
                          : jur.status === 'pending'
                            ? 'text-[#434652]'
                            : 'text-[#003b95]'
                      }`}
                    >
                      {jur.activeReports.toLocaleString()} reports
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="flex flex-col items-center justify-center text-center bg-[#f3f3f6] rounded-2xl p-8 gap-3">
          <div className="w-14 h-14 rounded-full bg-[#dae2ff] flex items-center justify-center text-[#003b95]">
            <Icon name="search_off" className="text-[28px]" />
          </div>
          <h3 className="text-[18px] font-semibold text-[#1a1c1e]">No matching jurisdictions</h3>
          <p className="text-[12px] text-[#434652] max-w-[260px]">
            Try searching another district name, fire desk, or reset your status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('all');
            }}
            className="mt-1 bg-[#ffffff] text-[#003b95] text-[12px] font-semibold px-5 py-2 rounded-full shadow-sm cursor-pointer"
          >
            Reset Filters
          </button>
        </section>
      )}

      {/* Add Jurisdiction Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#ffffff] rounded-2xl p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-[#1a1c1e]">Onboard New Jurisdiction</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 rounded-full bg-[#f3f3f6] flex items-center justify-center text-[#434652] cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#434652] mb-1">
                  Municipality / City
                </label>
                <select
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value as CityName)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f3f3f6] text-[14px] text-[#1a1c1e] focus:outline-none"
                >
                  <option value="Mumbai">Mumbai</option>
                  <option value="Pune">Pune</option>
                  <option value="New Delhi">New Delhi</option>
                  <option value="Bengaluru">Bengaluru</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#434652] mb-1">
                  Zone / Ward Name
                </label>
                <input
                  type="text"
                  value={newZone}
                  onChange={(e) => setNewZone(e.target.value)}
                  placeholder="e.g. Bandra West Ward H"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f3f3f6] text-[14px] text-[#1a1c1e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#434652] mb-1">
                  Emergency &amp; Fire Desk
                </label>
                <input
                  type="text"
                  value={newDesk}
                  onChange={(e) => setNewDesk(e.target.value)}
                  placeholder="e.g. West Rapid Rescue Desk #4"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f3f3f6] text-[14px] text-[#1a1c1e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#434652] mb-1">
                  Initial Readiness
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as 'verified' | 'sos' | 'pending')}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f3f3f6] text-[14px] text-[#1a1c1e] focus:outline-none"
                >
                  <option value="verified">Verified</option>
                  <option value="sos">SOS Review</option>
                  <option value="pending">Pending Setup</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-2.5 rounded-full bg-[#f3f3f6] text-[#434652] text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateJurisdiction}
                className="flex-1 py-2.5 rounded-full bg-[#003b95] text-white text-[13px] font-semibold cursor-pointer"
              >
                Create Zone
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
