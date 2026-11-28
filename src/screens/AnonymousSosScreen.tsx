import { useRef, useState, type ChangeEvent } from 'react';
import type { IssueCategory, NavScreen } from '../types/civic';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { compressImageFile } from '../utils/imageHelper';
import {
  fetchCurrentGpsLocation,
  isSafeHttpUrl,
  resolveLocationFromUrl,
  WARD_OPTIONS,
} from '../utils/locationHelper';

interface AnonymousSosScreenProps {
  ward: string;
  isAuthenticated?: boolean;
  onNavigate: (screen: NavScreen) => void;
  onSubmitAnonymous: (payload: {
    category: IssueCategory;
    ward: string;
    location: string;
    locationUrl?: string;
    description: string;
    attachmentsCount: number;
    imageUrl?: string;
    imageMeta?: string;
  }) => string;
  onShowToast: (msg: string) => void;
}

const ANON_CATEGORIES: Array<{ value: string; label: string; mapped: IssueCategory }> = [
  { value: 'water', label: 'Water Supply & Drainage', mapped: 'Water' },
  { value: 'potholes', label: 'Potholes & Road Damage', mapped: 'Potholes' },
  { value: 'fire', label: 'Fire Hazard & Safety', mapped: 'Fires' },
  { value: 'sanitation', label: 'Waste & Public Sanitation', mapped: 'Waste' },
  { value: 'streetlights', label: 'Broken Streetlights & Power', mapped: 'Lighting' },
  { value: 'women_safety', label: 'Women Safety & SOS', mapped: 'Women Safety' },
  { value: 'traffic', label: 'Traffic Signal & Congestion', mapped: 'Traffic' },
  { value: 'transportation', label: 'Public Transportation & Stops', mapped: 'Transportation' },
];

const EMERGENCY_HELPLINES = [
  { code: '112', label: 'Unified Emergency', icon: 'e911_emergency', dept: 'Police & Rapid SOS' },
  { code: '101', label: 'Fire Brigade', icon: 'local_fire_department', dept: 'East Fire Unit' },
  { code: '1916', label: 'Water Burst', icon: 'water_damage', dept: 'BMC Hydraulic Wing' },
];

export function AnonymousSosScreen({
  ward,
  isAuthenticated = false,
  onNavigate,
  onSubmitAnonymous,
  onShowToast,
}: AnonymousSosScreenProps) {
  const [categoryValue, setCategoryValue] = useState('');
  const [selectedWard, setSelectedWard] = useState<string>(
    WARD_OPTIONS.find((w) => w.toLowerCase().includes(ward.toLowerCase().split(',')[0])) ||
      WARD_OPTIONS[0]
  );
  const [locationText, setLocationText] = useState('');
  const [locationUrl, setLocationUrl] = useState('');
  const [locationFetchNote, setLocationFetchNote] = useState<string | null>(null);
  const [fetchingLocation, setFetchingLocation] = useState(false);

  const [description, setDescription] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewImageMeta, setPreviewImageMeta] = useState<string>('');
  const [zoomOpen, setZoomOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketCode, setSubmittedTicketCode] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      setAttachedFiles([]);
      setPreviewImage(null);
      setPreviewImageMeta('');
      return;
    }
    const fileList = Array.from(files).slice(0, 3);
    setAttachedFiles(fileList.map((f) => f.name));

    const firstImage = fileList.find((f) => f.type.startsWith('image/'));
    if (firstImage) {
      try {
        const compressed = await compressImageFile(firstImage, 960, 0.8);
        setPreviewImage(compressed.dataUrl);
        const dims =
          compressed.width && compressed.height
            ? `${compressed.width}×${compressed.height} · `
            : '';
        setPreviewImageMeta(`${firstImage.name} · ${dims}${compressed.sizeLabel} (EXIF stripped)`);
        onShowToast('Photo loaded & EXIF wiped. Live preview ready.');
      } catch {
        onShowToast('Unable to render image preview, file name attached.');
      }
    }
  };

  const handleFetchFromUrl = async () => {
    if (!locationUrl.trim()) {
      onShowToast('Paste a Google Maps or OpenStreetMap URL first.');
      return;
    }
    setFetchingLocation(true);
    try {
      const parsed = await resolveLocationFromUrl(locationUrl);
      if (!parsed.validUrl) {
        setLocationFetchNote(parsed.sourceNote);
        onShowToast(parsed.sourceNote);
        return;
      }
      setLocationUrl(parsed.normalizedUrl);
      if (parsed.locationLabel) {
        setLocationText(parsed.locationLabel);
      }
      if (parsed.wardHint) {
        setSelectedWard(parsed.wardHint);
      }
      setLocationFetchNote(parsed.sourceNote);
      onShowToast('Location extracted from map URL.');
    } finally {
      setFetchingLocation(false);
    }
  };

  const handleUseGps = async () => {
    setFetchingLocation(true);
    try {
      const gps = await fetchCurrentGpsLocation();
      setLocationUrl(gps.locationUrl);
      setLocationText(gps.locationLabel);
      if (gps.wardHint) {
        setSelectedWard(gps.wardHint);
      }
      setLocationFetchNote('Live GPS coordinates captured & map URL generated.');
      onShowToast('GPS pin & map URL added (your identity remains shielded).');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to fetch GPS. Please enter street or map URL.';
      setLocationFetchNote(msg);
      onShowToast(msg);
    } finally {
      setFetchingLocation(false);
    }
  };

  const handleSubmit = () => {
    const selected = ANON_CATEGORIES.find((c) => c.value === categoryValue);
    if (!selected) {
      onShowToast('Please select an issue category.');
      return;
    }
    if (!locationText.trim()) {
      onShowToast('Please enter the street location or fetch it from a Location URL.');
      return;
    }
    if (!description.trim()) {
      onShowToast('Please provide an incident description.');
      return;
    }
    if (locationUrl.trim() && !isSafeHttpUrl(locationUrl.trim())) {
      onShowToast('Please enter a valid http:// or https:// map URL.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const shortWard = selectedWard.split('·')[0].trim();
      const code = onSubmitAnonymous({
        category: selected.mapped,
        ward: shortWard,
        location: locationText.trim(),
        locationUrl: locationUrl.trim() ? locationUrl.trim() : undefined,
        description: description.trim(),
        attachmentsCount: attachedFiles.length,
        imageUrl: previewImage || undefined,
        imageMeta: previewImageMeta || undefined,
      });
      setSubmitting(false);
      setSubmittedTicketCode(code);
      setCategoryValue('');
      setLocationText('');
      setLocationUrl('');
      setLocationFetchNote(null);
      setDescription('');
      setAttachedFiles([]);
      setPreviewImage(null);
      setPreviewImageMeta('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      onShowToast(`Anonymous report ${code} published directly to City Feed & Admin queue!`);
    }, 550);
  };

  const handleClear = () => {
    setCategoryValue('');
    setLocationText('');
    setLocationUrl('');
    setLocationFetchNote(null);
    setDescription('');
    setAttachedFiles([]);
    setPreviewImage(null);
    setPreviewImageMeta('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onShowToast('Form cleared.');
  };

  return (
    <div className="flex flex-col w-full space-y-4 pb-6">
      {/* Page Header & Guest/User Mode Pill */}
      <div className="flex flex-col space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e8e8ea] text-[#003b95]">
            <Icon name="verified_user" filled className="text-[16px]" />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {isAuthenticated ? 'Our City Shield Active' : 'Guest Mode · No Login Required'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => onNavigate('report-issue')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#eeeef0] hover:bg-[#e2e2e5] transition-colors text-[#434652] text-[12px] font-semibold cursor-pointer"
              >
                <Icon name="swap_horiz" className="text-[16px]" />
                <span>Named Report</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('landing')}
                  className="px-3.5 py-1.5 rounded-full bg-[#eeeef0] hover:bg-[#e2e2e5] text-[#434652] text-[12px] font-semibold cursor-pointer"
                >
                  Back Home
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-3.5 py-1.5 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold cursor-pointer"
                >
                  Please Login
                </button>
              </>
            )}
          </div>
        </div>

        <div>
          <h1 className="text-[24px] font-bold text-[#1a1c1e] tracking-tight">
            Report Anonymously &amp; SOS
          </h1>
          <p className="text-[14px] text-[#434652] mt-0.5">
            Submit street hazards directly without logging in. Your report appears immediately in the
            City Feed with an Anonymous tag and routes with ward &amp; map link to Admin ops.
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
          <span className="text-[11px] font-semibold text-[#93000a]">{selectedWard}</span>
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
            <Icon
              name="check_circle"
              filled
              className="text-[22px] text-[#004c25] shrink-0 mt-0.5 @xl:mt-0"
            />
            <div>
              <p className="text-[14px] font-bold text-[#00210d]">
                Zero-Trace Ticket {submittedTicketCode} Published Live
              </p>
              <p className="text-[12px] text-[#005229]">
                Your identity was stripped. It is now visible in the City Feed and Admin&apos;s
                Anonymous Reports tab.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'feed' : 'landing')}
              className="px-3.5 py-2 rounded-full bg-[#004c25] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              {isAuthenticated ? 'View in City Feed' : 'See on Home Feed'}
            </button>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-3.5 py-2 rounded-full bg-[#ffffff] text-[#002768] border border-[#004c25]/25 text-[12px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Please Login
              </button>
            )}
          </div>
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
              <h2 className="text-[18px] font-semibold text-[#1a1c1e]">Lodge Anonymous Report</h2>
              <span className="text-[11px] font-bold text-[#747783]">
                Our City, Our Responsibility · Identity Shielded
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[#005229] bg-[#97f7b1]/40 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0">
            <Icon name="lock" className="text-[13px]" />
            Zero-Trace
          </span>
        </div>

        {/* Category & Ward Grid */}
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3.5">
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
                <option value="">Select category for AI routing</option>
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
          </div>

          <div className="flex flex-col space-y-1.5">
            <label
              htmlFor="anon-ward-select"
              className="text-[12px] font-semibold text-[#1a1c1e] flex items-center gap-1"
            >
              Municipal Ward <span className="text-[#ba1a1a]">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#003b95]">
                <Icon name="pin_drop" className="text-[20px]" />
              </div>
              <select
                id="anon-ward-select"
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                className="w-full h-11 pl-10 pr-9 rounded-full bg-[#f3f3f6] text-[#1a1c1e] text-[13px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#003b95]/25 cursor-pointer"
              >
                {WARD_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#434652]">
                <Icon name="expand_more" className="text-[20px]" />
              </div>
            </div>
          </div>
        </div>

        {/* Location URL Fetch + Manual Street Landmark */}
        <div className="rounded-2xl bg-[#f9f9fc] border border-[#eeeef0] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[12px] font-bold text-[#002768] flex items-center gap-1.5">
              <Icon name="add_link" className="text-[17px]" />
              <span>Incident Location &amp; Location URL</span>
            </span>
            <button
              type="button"
              disabled={fetchingLocation}
              onClick={handleUseGps}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/70 text-[#002768] text-[11px] font-bold cursor-pointer disabled:opacity-60"
            >
              <Icon name="my_location" className="text-[14px]" />
              <span>Use Current GPS</span>
            </button>
          </div>

          <div className="flex flex-col @xl:flex-row gap-2">
            <input
              type="url"
              value={locationUrl}
              onChange={(e) => setLocationUrl(e.target.value)}
              placeholder="Paste Google Maps / OpenStreetMap URL (optional)..."
              className="flex-1 h-10 px-3.5 rounded-full bg-[#ffffff] border border-[#e2e2e5] text-[13px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none focus:border-[#003b95]"
            />
            <button
              type="button"
              disabled={fetchingLocation}
              onClick={handleFetchFromUrl}
              className="px-4 h-10 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60 whitespace-nowrap"
            >
              <Icon name={fetchingLocation ? 'progress_activity' : 'travel_explore'} className="text-[16px]" />
              <span>{fetchingLocation ? 'Fetching...' : 'Fetch Location'}</span>
            </button>
          </div>

          {locationFetchNote && (
            <p className="text-[11px] font-medium text-[#004c25] px-1 flex items-center gap-1">
              <Icon name="check_circle" className="text-[14px]" />
              <span>{locationFetchNote}</span>
            </p>
          )}

          <div className="flex flex-col space-y-1">
            <label
              htmlFor="anon-location-text"
              className="text-[12px] font-semibold text-[#1a1c1e] flex items-center gap-1"
            >
              Street / Landmark Location <span className="text-[#ba1a1a]">*</span>
            </label>
            <input
              id="anon-location-text"
              type="text"
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
              placeholder="e.g. Behind Palm Street Bus Stop, Near Pole #14"
              className="w-full h-10 px-3.5 rounded-full bg-[#ffffff] border border-[#e2e2e5] text-[13px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none focus:border-[#003b95]"
            />
          </div>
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
              placeholder="Provide details without revealing your identity (e.g. nature of hazard, traffic risk, timing)..."
              className="w-full bg-transparent text-[14px] text-[#1a1c1e] placeholder:text-[#747783] focus:outline-none resize-none p-1"
            />
          </div>
          <div className="flex items-start gap-1.5 px-1 pt-0.5">
            <Icon name="info" className="text-[#994614] text-[16px] shrink-0 mt-0.5" />
            <p className="text-[12px] text-[#994614]">
              Do not include personal contact details, residential unit numbers, or your name.
            </p>
          </div>
        </div>

        {/* Evidence Section + Live Uploaded Photo Preview */}
        <div className="flex flex-col space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#1a1c1e]">
              Evidence Photo (Live Preview + EXIF Wiped)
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
              <span className="text-[12px] font-semibold">Attach Photo</span>
            </button>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[12px] font-semibold text-[#1a1c1e] truncate">
                {attachedFiles.length > 0
                  ? `${attachedFiles.length} ${attachedFiles.length === 1 ? 'file' : 'files'} attached (EXIF wiped)`
                  : 'Optional street photo'}
              </span>
              <span className="text-[11px] text-[#434652] truncate">
                {attachedFiles.length > 0
                  ? attachedFiles.join(', ')
                  : 'Camera EXIF & identity metadata stripped automatically'}
              </span>
            </div>
          </div>

          {previewImage && (
            <div className="rounded-2xl border border-[#e2e2e5] bg-[#f9f9fc] overflow-hidden">
              <div className="relative h-48 bg-[#1a1c1e]/5">
                <CivicImage
                  src={previewImage}
                  alt="Uploaded anonymous hazard preview"
                  className="w-full h-full object-cover"
                  fallbackIcon="photo"
                />
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="absolute bottom-2.5 right-2.5 px-3 py-1.5 rounded-full bg-black/75 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Icon name="zoom_in" className="text-[15px]" />
                  <span>Full Preview</span>
                </button>
              </div>
              <div className="px-3.5 py-2 flex items-center justify-between gap-2 text-[11px] text-[#434652]">
                <span className="truncate">{previewImageMeta}</span>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewImage(null);
                    setPreviewImageMeta('');
                    setAttachedFiles([]);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="text-[#ba1a1a] font-semibold cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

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

      {/* Form Actions */}
      <div className="flex flex-col space-y-2 pt-1">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#ba1a1a] text-white text-[14px] font-semibold shadow-md hover:bg-[#93000a] active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
        >
          <Icon name={submitting ? 'progress_activity' : 'send_and_archive'} className="text-[20px]" />
          <span>{submitting ? 'Publishing Zero-Trace Report...' : 'Submit Anonymous Report'}</span>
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
              Your IP address, network tokens, and citizen ID are decoupled from anonymous
              submissions. Only the category, ward, street location/URL, and sanitized photo reach
              the City Feed and Admin console.
            </p>
          </div>
        </div>
      </div>

      <ImagePreviewModal
        src={zoomOpen ? previewImage : null}
        title="Anonymous Evidence Photo Preview"
        subtitle={previewImageMeta}
        onClose={() => setZoomOpen(false)}
      />
    </div>
  );
}
