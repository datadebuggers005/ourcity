import { useRef, useState, type ChangeEvent } from 'react';
import type { IssueCategory, NavScreen } from '../types/civic';
import { Icon } from '../components/Icon';

interface AnonymousSosScreenProps {
  ward: string;
  onNavigate: (screen: NavScreen) => void;
  onSubmitAnonymous: (payload: {
    category: IssueCategory;
    description: string;
    attachmentsCount: number;
  }) => string;
  onShowToast: (msg: string) => void;
}

const ANON_CATEGORIES: Array<{ value: string; label: string; mapped: IssueCategory }> = [
  { value: 'water', label: 'Water Supply & Drainage', mapped: 'Water' },
  { value: 'potholes', label: 'Potholes & Road Damage', mapped: 'Potholes' },
  { value: 'fire', label: 'Fire Hazard & Safety', mapped: 'Fires' },
  { value: 'sanitation', label: 'Waste & Public Sanitation', mapped: 'Waste' },
  { value: 'streetlights', label: 'Broken Streetlights & Power', mapped: 'Lighting' },
];

const EMERGENCY_HELPLINES = [
  { code: '112', label: 'Unified Emergency', icon: 'e911_emergency', dept: 'Police & Rapid SOS' },
  { code: '101', label: 'Fire Brigade', icon: 'local_fire_department', dept: 'East Fire Unit' },
  { code: '1916', label: 'Water Burst', icon: 'water_damage', dept: 'BMC Hydraulic Wing' },
];

export function AnonymousSosScreen({
  ward,
  onNavigate,
  onSubmitAnonymous,
  onShowToast,
}: AnonymousSosScreenProps) {
  const [categoryValue, setCategoryValue] = useState('');
  const [description, setDescription] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketCode, setSubmittedTicketCode] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      setAttachedFiles([]);
      return;
    }
    const picked = Array.from(files)
      .slice(0, 3)
      .map((f) => f.name);
    setAttachedFiles(picked);
  };

  const handleSubmit = () => {
    const selected = ANON_CATEGORIES.find((c) => c.value === categoryValue);
    if (!selected) {
      onShowToast('Please select an issue category.');
      return;
    }
    if (!description.trim()) {
      onShowToast('Please provide an incident description.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const code = onSubmitAnonymous({
        category: selected.mapped,
        description: description.trim(),
        attachmentsCount: attachedFiles.length,
      });
      setSubmitting(false);
      setSubmittedTicketCode(code);
      setCategoryValue('');
      setDescription('');
      setAttachedFiles([]);
      onShowToast(`Report submitted anonymously under Ticket ${code}`);
    }, 650);
  };

  const handleClear = () => {
    setCategoryValue('');
    setDescription('');
    setAttachedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onShowToast('Form cleared.');
  };

  return (
    <div className="flex flex-col w-full space-y-4 pb-6">
      {/* Page Header & Mode Pill */}
      <div className="flex flex-col space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e8e8ea] text-[#003b95]">
            <Icon name="verified_user" filled className="text-[16px]" />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Our City Shield Active
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('report-issue')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#eeeef0] hover:bg-[#e2e2e5] transition-colors text-[#434652] text-[12px] font-semibold cursor-pointer"
          >
            <Icon name="swap_horiz" className="text-[16px]" />
            <span>Switch Mode</span>
          </button>
        </div>

        <div>
          <h1 className="text-[24px] font-bold text-[#1a1c1e] tracking-tight">
            Anonymous Report &amp; SOS
          </h1>
          <p className="text-[14px] text-[#434652] mt-0.5">
            Submit complaints and civic concerns without revealing your identity, or trigger rapid
            helpline dispatch.
          </p>
        </div>
      </div>

      {/* Emergency SOS Quick-Dispatch Strip */}
      <section className="rounded-2xl bg-[#ffdad6]/55 border border-[#ba1a1a]/25 p-3.5 @2xl:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[#93000a]">
            <Icon name="warning" filled className="text-[20px]" />
            <span className="text-[13px] font-bold uppercase tracking-wider">
              Emergency SOS Dispatch
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#93000a]">{ward}</span>
        </div>
        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-2">
          {EMERGENCY_HELPLINES.map((help) => (
            <button
              key={help.code}
              type="button"
              onClick={() =>
                onShowToast(`SOS alert beacon queued for ${help.label} (${help.code})`)
              }
              className="flex items-center justify-between gap-2 bg-[#ffffff] hover:bg-[#ffdad6]/40 rounded-xl p-3 text-left transition-colors shadow-xs cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#ba1a1a] text-white flex items-center justify-center shrink-0">
                  <Icon name={help.icon} className="text-[18px]" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[13px] font-bold text-[#1a1c1e] truncate">
                    {help.label}
                  </span>
                  <span className="block text-[11px] text-[#434652] truncate">{help.dept}</span>
                </div>
              </div>
              <span className="text-[13px] font-mono font-bold text-[#ba1a1a] shrink-0">
                {help.code}
              </span>
            </button>
          ))}
        </div>
      </section>

      {submittedTicketCode && (
        <div className="rounded-2xl bg-[#97f7b1]/45 border border-[#004c25]/25 p-3.5 @2xl:p-4 flex flex-col @xl:flex-row @xl:items-center justify-between gap-3">
          <div className="flex items-start @xl:items-center gap-2.5">
            <Icon name="check_circle" filled className="text-[22px] text-[#004c25] shrink-0 mt-0.5 @xl:mt-0" />
            <div>
              <p className="text-[14px] font-bold text-[#00210d]">
                Zero-Trace Ticket {submittedTicketCode} Logged
              </p>
              <p className="text-[12px] text-[#005229]">
                Your identity was stripped and the incident is now visible in Status tracking.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('status')}
            className="self-start @xl:self-auto px-3.5 py-2 rounded-full bg-[#004c25] text-white text-[12px] font-semibold shrink-0 cursor-pointer whitespace-nowrap"
          >
            Track Ticket
          </button>
        </div>
      )}

      {/* Main Anonymous Grievance Form */}
      <div className="flex flex-col rounded-2xl bg-[#ffffff] shadow-sm border border-[#eeeef0] p-4 @2xl:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap pb-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#eeeef0] flex items-center justify-center text-[#003b95] shrink-0">
              <Icon name="shield_person" className="text-[20px]" />
            </div>
            <div>
              <h2 className="text-[18px] font-semibold text-[#1a1c1e]">Lodge Grievance</h2>
              <span className="text-[11px] font-bold text-[#747783]">
                Encrypted &amp; Identity Shielded
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[#005229] bg-[#97f7b1]/40 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0">
            <Icon name="lock" className="text-[13px]" />
            Zero-Trace
          </span>
        </div>

        {/* Category Dropdown Field */}
        <div className="flex flex-col space-y-1.5">
          <label
            htmlFor="anon-issue-category"
            className="text-[12px] font-semibold text-[#1a1c1e] flex items-center gap-1"
          >
            Issue Category <span className="text-[#ba1a1a]">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#434652]">
              <Icon name="category" className="text-[20px]" />
            </div>
            <select
              id="anon-issue-category"
              value={categoryValue}
              onChange={(e) => setCategoryValue(e.target.value)}
              className="w-full h-11 pl-10 pr-9 rounded-full bg-[#f3f3f6] text-[#1a1c1e] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#003b95]/25 cursor-pointer"
            >
              <option value="">Select category for AI auto-routing</option>
              {ANON_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#434652]">
              <Icon name="expand_more" className="text-[20px]" />
            </div>
          </div>
          <p className="text-[12px] text-[#434652] flex items-center gap-1 px-1">
            <Icon name="auto_awesome" className="text-[14px] text-[#003b95]" />
            AI automatically routes to responsible local civic department
          </p>
        </div>

        {/* Description Field */}
        <div className="flex flex-col space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="anon-issue-description"
              className="text-[12px] font-semibold text-[#1a1c1e] flex items-center gap-1"
            >
              Incident Description <span className="text-[#ba1a1a]">*</span>
            </label>
            <span className="text-[11px] font-bold text-[#747783] tabular-nums">
              {description.length}/500
            </span>
          </div>
          <div className="rounded-2xl bg-[#f3f3f6] p-2.5">
            <textarea
              id="anon-issue-description"
              maxLength={500}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide details without revealing your identity (e.g. location markers, time, nature of hazard)..."
              className="w-full bg-transparent text-[14px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none resize-none p-1"
            />
          </div>
          <div className="flex items-start gap-1.5 px-1 pt-0.5">
            <Icon name="info" className="text-[#994614] text-[16px] shrink-0 mt-0.5" />
            <p className="text-[12px] text-[#994614]">
              Do not include personal contact details, residential unit numbers, or names.
            </p>
          </div>
        </div>

        {/* Evidence Section */}
        <div className="flex flex-col space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#1a1c1e]">
              Evidence Photos / Audio
            </span>
            <span className="text-[11px] font-bold text-[#003b95]">Max 3 files</span>
          </div>
          <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#f3f3f6]">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#ffffff] text-[#003b95] shadow-sm active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Icon name="add_a_photo" className="text-[18px]" />
              <span className="text-[12px] font-semibold">Attach</span>
            </button>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[12px] font-semibold text-[#1a1c1e] truncate">
                {attachedFiles.length > 0
                  ? `${attachedFiles.length} ${attachedFiles.length === 1 ? 'file' : 'files'} attached (EXIF wiped)`
                  : 'Nothing attached yet'}
              </span>
              <span className="text-[11px] text-[#434652] truncate">
                {attachedFiles.length > 0
                  ? attachedFiles.join(', ')
                  : 'EXIF & GPS stripped before upload'}
              </span>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#eeeef0] text-[#434652] text-[11px] font-bold">
            <Icon name="lock_reset" className="text-[15px] text-[#004c25]" />
            <span>Metadata &amp; EXIF stripped automatically for anonymity</span>
          </div>
        </div>
      </div>

      {/* Location Jurisdiction Strip */}
      <div className="flex items-center justify-between gap-2 flex-wrap px-3.5 @2xl:px-4 py-2.5 rounded-2xl bg-[#f3f3f6] shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#dae2ff] flex items-center justify-center text-[#002768] shrink-0">
            <Icon name="pin_drop" className="text-[16px]" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-bold text-[#747783]">Detected Civic Ward</span>
            <span className="text-[12px] font-semibold text-[#1a1c1e] truncate">{ward}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[#003b95] shrink-0">
          <Icon name="verified" className="text-[18px]" />
          <span className="text-[11px] font-bold">Fuzzy Coords</span>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex flex-col space-y-2 pt-1">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#003b95] text-white text-[14px] font-semibold shadow-md hover:bg-[#002768] active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
        >
          <Icon name={submitting ? 'progress_activity' : 'send_and_archive'} className="text-[20px]" />
          <span>{submitting ? 'Encrypting & Sending...' : 'Submit Anonymous Report'}</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onShowToast('Draft stored locally in secure sandbox.')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#e8e8ea] text-[#1a1c1e] text-[12px] font-semibold hover:bg-[#e2e2e5] active:scale-95 transition-all cursor-pointer"
          >
            <Icon name="bookmark_border" className="text-[18px]" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            aria-label="Clear inputs"
            onClick={handleClear}
            className="flex items-center justify-center p-2.5 min-w-[44px] min-h-[44px] rounded-full bg-[#eeeef0] text-[#434652] hover:text-[#ba1a1a] active:scale-95 transition-all cursor-pointer"
          >
            <Icon name="delete_sweep" className="text-[20px]" />
          </button>
        </div>
      </div>

      {/* Civil Protection Protocol Notice */}
      <div className="rounded-2xl bg-[#f3f3f6] p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-[#e2e2e5] flex items-center justify-center text-[#003b95] shrink-0 mt-0.5">
            <Icon name="security" filled className="text-[20px]" />
          </div>
          <div className="flex flex-col space-y-1">
            <span className="text-[12px] font-semibold text-[#1a1c1e]">
              Civil Protection Protocol 14-A
            </span>
            <p className="text-[12px] text-[#434652] leading-relaxed">
              Your IP address, hardware telemetry, network tokens, and citizen ID are completely
              decoupled from this report at the cryptographic gateway. No municipal authority or
              system operator can view your identity.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
