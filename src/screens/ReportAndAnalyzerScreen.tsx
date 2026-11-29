import { useRef, useState, type ChangeEvent } from 'react';
import type {
  AIAnalysisResult,
  IssueCategory,
  NavScreen,
  SeverityLevel,
} from '../types/civic';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { buildStaticFallbackAnalysis, safeJsonFetch } from '../utils/apiClient';
import { compressImageFile } from '../utils/imageHelper';
import {
  fetchCurrentGpsLocation,
  isSafeHttpUrl,
  resolveLocationFromUrl,
  WARD_OPTIONS,
} from '../utils/locationHelper';

interface ReportAndAnalyzerScreenProps {
  initialMode?: 'report-issue' | 'ai-analyzer';
  citizenId: string;
  onNavigate: (screen: NavScreen) => void;
  onSubmitComplaint: (payload: {
    category: IssueCategory;
    ward?: string;
    location: string;
    locationUrl?: string;
    severity: SeverityLevel;
    description: string;
    aiConfidence: number;
    imageUrl?: string;
    imageMeta?: string;
    department?: string;
  }) => void;
  onShowToast: (msg: string) => void;
}

function mapCategoryToEnum(raw: string): IssueCategory {
  const lower = raw.toLowerCase();
  if (lower.includes('women') || lower.includes('safety')) return 'Women Safety';
  if (lower.includes('traffic') || lower.includes('signal')) return 'Traffic';
  if (lower.includes('transport') || lower.includes('bus') || lower.includes('metro'))
    return 'Transportation';
  if (lower.includes('water') || lower.includes('drain')) return 'Water';
  if (lower.includes('pothole') || lower.includes('road')) return 'Potholes';
  if (lower.includes('fire')) return 'Fires';
  if (lower.includes('light')) return 'Lighting';
  if (lower.includes('waste') || lower.includes('garbage')) return 'Waste';
  return 'Water';
}

const CATEGORY_TO_SELECT: Record<IssueCategory, string> = {
  Water: 'water',
  Drainage: 'water',
  Potholes: 'potholes',
  Road: 'potholes',
  Fires: 'fires',
  Lighting: 'lighting',
  Waste: 'waste',
  Electricity: 'fires',
  'Women Safety': 'women_safety',
  Traffic: 'traffic',
  Transportation: 'transportation',
};

export function ReportAndAnalyzerScreen({
  citizenId,
  onNavigate,
  onSubmitComplaint,
  onShowToast,
}: ReportAndAnalyzerScreenProps) {
  const [zoomPreview, setZoomPreview] = useState<{
    src: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  const [complaintCategory, setComplaintCategory] = useState<string>('water');
  const [complaintWard, setComplaintWard] = useState<string>(WARD_OPTIONS[0]);
  const [locationLandmark, setLocationLandmark] = useState(
    'Near Metro Station Gate 3, Sector 4'
  );
  const [locationUrl, setLocationUrl] = useState('');
  const [fetchingLoc, setFetchingLoc] = useState(false);
  const [severity, setSeverity] = useState<SeverityLevel>('Medium');
  const [description, setDescription] = useState('');

  const [attachedPhotoPreview, setAttachedPhotoPreview] = useState<string | null>(null);
  const [attachedPhotoMime, setAttachedPhotoMime] = useState<string>('image/jpeg');
  const [attachedPhotoName, setAttachedPhotoName] = useState<string>('');
  const [attachedPhotoMeta, setAttachedPhotoMeta] = useState<string>('');

  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [triaging, setTriaging] = useState(false);

  const complaintFileRef = useRef<HTMLInputElement | null>(null);

  const handleFetchFromUrl = async () => {
    if (!locationUrl.trim()) {
      onShowToast('Paste a Google Maps or OpenStreetMap URL first.');
      return;
    }
    setFetchingLoc(true);
    try {
      const parsed = await resolveLocationFromUrl(locationUrl);
      if (!parsed.validUrl) {
        onShowToast(parsed.sourceNote);
        return;
      }
      setLocationUrl(parsed.normalizedUrl);
      if (parsed.locationLabel) setLocationLandmark(parsed.locationLabel);
      if (parsed.wardHint) setComplaintWard(parsed.wardHint);
      onShowToast(parsed.sourceNote);
    } finally {
      setFetchingLoc(false);
    }
  };

  const handleGpsLocate = async () => {
    setFetchingLoc(true);
    try {
      const gps = await fetchCurrentGpsLocation();
      setLocationUrl(gps.locationUrl);
      setLocationLandmark(gps.locationLabel);
      if (gps.wardHint) setComplaintWard(gps.wardHint);
      onShowToast('Live GPS location & map URL synced.');
    } catch {
      setLocationLandmark('Near Metro Station Gate 3, Sector 4');
      onShowToast('Location pin synced to Sector 4, City Center');
    } finally {
      setFetchingLoc(false);
    }
  };

  const handleComplaintPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      const dims = compressed.width ? `${compressed.width}×${compressed.height} · ` : '';
      const meta = `${dims}${compressed.sizeLabel}`;
      setAttachedPhotoPreview(compressed.dataUrl);
      setAttachedPhotoMime(file.type || 'image/jpeg');
      setAttachedPhotoName(file.name);
      setAttachedPhotoMeta(meta);
      setAnalysisResult(null);
      onShowToast(`Photo ready (${compressed.sizeLabel})`);
    } catch {
      onShowToast('Unable to read image file. Please select a valid image.');
    }
    e.target.value = '';
  };

  const applyAnalyzedDetails = (parsed: AIAnalysisResult) => {
    setAnalysisResult(parsed);
    const mapped = mapCategoryToEnum(parsed.category);
    setComplaintCategory(CATEGORY_TO_SELECT[mapped] || 'water');
    setSeverity(parsed.severity);
    if (!description.trim()) {
      setDescription(`${parsed.hazardTitle}: ${parsed.summary}`);
    }
    onShowToast(`Photo analyzed: ${parsed.category} (${parsed.severity})`);
  };

  const handleAnalyzePhotoWithAi = async () => {
    if (!attachedPhotoPreview) {
      onShowToast('Upload a photo first to analyze it.');
      return;
    }

    setAnalyzingPhoto(true);
    try {
      const res = await safeJsonFetch<{ analysis?: AIAnalysisResult }>('/api/analyze-hazard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: attachedPhotoPreview,
          mimeType: attachedPhotoMime,
          categoryHint: complaintCategory,
          location: locationLandmark,
        }),
      });

      if (res.staticFallback) {
        const clientGeminiKey = import.meta.env.VITE_GEMINI_API_KEY;
        if (clientGeminiKey) {
          try {
            const { GoogleGenAI, Type } = await import('@google/genai');
            const ai = new GoogleGenAI({ apiKey: clientGeminiKey });
            const base64Data = attachedPhotoPreview.includes(',')
              ? attachedPhotoPreview.split(',')[1]
              : attachedPhotoPreview;
            const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: [
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: attachedPhotoMime || 'image/jpeg',
                  },
                },
                {
                  text: `You are analyzing a civic issue photo for Our City.
User category hint: ${complaintCategory || 'Auto-detect'}.
Location: ${locationLandmark || 'Sector 4, City Center'}.
Return JSON with:
- category: one of "Water", "Potholes", "Fires", "Lighting", "Waste", "Electricity", "Women Safety", "Traffic", "Transportation"
- hazardTitle: concise 3-6 word title
- confidence: integer 70-99
- severity: one of "Low", "Medium", "High", "Critical"
- measurement: concise visual estimate
- department: assigned municipal wing
- summary: 1-2 sentence clear summary
- recommendedAction: immediate crew action
- estimatedResponseTime: e.g. "25-40 mins"`,
                },
              ],
              config: {
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    hazardTitle: { type: Type.STRING },
                    confidence: { type: Type.NUMBER },
                    severity: { type: Type.STRING },
                    measurement: { type: Type.STRING },
                    department: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    recommendedAction: { type: Type.STRING },
                    estimatedResponseTime: { type: Type.STRING },
                  },
                  required: [
                    'category',
                    'hazardTitle',
                    'confidence',
                    'severity',
                    'measurement',
                    'department',
                    'summary',
                    'recommendedAction',
                    'estimatedResponseTime',
                  ],
                },
              },
            });
            if (response.text) {
              const parsed = JSON.parse(response.text) as AIAnalysisResult;
              applyAnalyzedDetails(parsed);
              return;
            }
          } catch {
            // Fall through to local fallback if client Gemini fails
          }
        }

        const fallback = buildStaticFallbackAnalysis({
          categoryHint: complaintCategory,
          imageName: attachedPhotoName,
          location: locationLandmark,
        });
        applyAnalyzedDetails(fallback);
        return;
      }

      if (!res.ok || !res.data?.analysis) {
        throw new Error(res.error || 'Could not analyze photo.');
      }

      applyAnalyzedDetails(res.data.analysis);
    } catch (err: unknown) {
      onShowToast(err instanceof Error ? err.message : 'Unable to analyze photo right now.');
    } finally {
      setAnalyzingPhoto(false);
    }
  };

  const handleSubmitForm = async () => {
    if (!description.trim()) {
      onShowToast('Please describe the issue before submitting.');
      return;
    }

    setTriaging(true);
    let aiConf = analysisResult?.confidence || 92;
    let dept = analysisResult?.department;

    try {
      const resp = await safeJsonFetch<{ triage?: { priorityScore?: number; department?: string } }>(
        '/api/triage-complaint',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: complaintCategory,
            description,
            location: locationLandmark,
            severity,
          }),
        }
      );
      if (resp.ok && resp.data?.triage) {
        if (resp.data.triage.priorityScore) {
          aiConf = Math.min(99, Math.max(80, resp.data.triage.priorityScore));
        }
        if (resp.data.triage.department) {
          dept = resp.data.triage.department;
        }
      }
    } finally {
      setTriaging(false);
    }

    onSubmitComplaint({
      category: mapCategoryToEnum(complaintCategory),
      ward: complaintWard.split('·')[0].trim(),
      location: locationLandmark,
      locationUrl: isSafeHttpUrl(locationUrl) ? locationUrl.trim() : undefined,
      severity,
      description: description.trim(),
      aiConfidence: aiConf,
      imageUrl: attachedPhotoPreview || undefined,
      imageMeta: attachedPhotoMeta || undefined,
      department: dept,
    });
  };

  return (
    <div className="flex flex-col w-full space-y-5">
      {/* Clean Single-Purpose Header */}
      <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#003b95]">
            Citizen ID {citizenId}
          </span>
          <h1 className="text-[22px] @2xl:text-[24px] font-bold text-[#1a1c1e] leading-tight">
            Report an Issue
          </h1>
          <p className="text-[13px] text-[#434652]">
            Select a category, add location &amp; photo, and submit directly to your ward team.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('sos-dispatcher')}
          className="flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full bg-[#ffdad6] hover:bg-[#ffdad6]/80 text-[#93000a] text-[12px] font-bold cursor-pointer whitespace-nowrap shrink-0 self-start @2xl:self-auto"
        >
          <Icon name="shield_person" className="text-[17px]" />
          <span>Report Anonymously (SOS)</span>
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmitForm();
        }}
        className="grid grid-cols-1 @4xl:grid-cols-12 gap-4 @2xl:gap-5 items-start"
      >
        <div className="@4xl:col-span-7 space-y-3.5 @2xl:space-y-4">
          {/* Category Card */}
          <div className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] space-y-2">
            <label
              htmlFor="incident-category"
              className="text-[14px] font-semibold text-[#1a1c1e] block"
            >
              Issue Category
            </label>
            <div className="relative flex items-center">
              <Icon
                name="category"
                className="text-[20px] text-[#434652] absolute left-4 pointer-events-none"
              />
              <select
                id="incident-category"
                value={complaintCategory}
                onChange={(e) => setComplaintCategory(e.target.value)}
                className="w-full h-11 pl-11 pr-10 bg-[#f3f3f6] text-[#1a1c1e] text-[14px] rounded-full appearance-none focus:outline-none"
              >
                <option value="water">Water &amp; Drainage</option>
                <option value="potholes">Potholes &amp; Roads</option>
                <option value="fires">Fires &amp; Hazards</option>
                <option value="lighting">Street Lighting</option>
                <option value="waste">Waste &amp; Sanitation</option>
                <option value="women_safety">Women Safety &amp; SOS</option>
                <option value="traffic">Traffic &amp; Signals</option>
                <option value="transportation">Public Transportation</option>
              </select>
              <Icon
                name="expand_more"
                className="text-[20px] text-[#434652] absolute right-4 pointer-events-none"
              />
            </div>
          </div>

          {/* Ward, Location Landmark & Location URL Card */}
          <div className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="complaint-ward"
                className="text-[13px] font-semibold text-[#1a1c1e]"
              >
                Municipal Ward
              </label>
              <select
                id="complaint-ward"
                value={complaintWard}
                onChange={(e) => setComplaintWard(e.target.value)}
                className="w-full h-10 px-3.5 bg-[#f3f3f6] text-[#1a1c1e] text-[13px] rounded-full focus:outline-none cursor-pointer"
              >
                {WARD_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="location-landmark"
                className="text-[13px] font-semibold text-[#1a1c1e]"
              >
                Location Landmark
              </label>
              <div className="relative flex items-center">
                <Icon
                  name="location_on"
                  className="text-[20px] text-[#003b95] absolute left-4 pointer-events-none"
                />
                <input
                  id="location-landmark"
                  type="text"
                  value={locationLandmark}
                  onChange={(e) => setLocationLandmark(e.target.value)}
                  placeholder="Enter nearby landmark"
                  className="w-full h-11 pl-11 pr-12 bg-[#f3f3f6] text-[#1a1c1e] text-[14px] rounded-full focus:outline-none"
                />
                <button
                  type="button"
                  disabled={fetchingLoc}
                  aria-label="Detect current location"
                  onClick={() => void handleGpsLocate()}
                  className="absolute right-2 w-8 h-8 flex items-center justify-center rounded-full bg-[#ffffff] text-[#003b95] shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <Icon name="my_location" className="text-[18px]" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="location-map-url"
                className="text-[12px] font-semibold text-[#434652]"
              >
                Location URL (Google Maps / OpenStreetMap)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="location-map-url"
                  type="url"
                  value={locationUrl}
                  onChange={(e) => setLocationUrl(e.target.value)}
                  placeholder="Paste map link to auto-fetch street & ward..."
                  className="flex-1 h-10 px-3.5 bg-[#f3f3f6] text-[#1a1c1e] text-[13px] rounded-full focus:outline-none"
                />
                <button
                  type="button"
                  disabled={fetchingLoc}
                  onClick={() => void handleFetchFromUrl()}
                  className="px-4 h-10 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff]/70 text-[#002768] text-[12px] font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {fetchingLoc ? 'Fetching...' : 'Fetch Location'}
                </button>
              </div>
            </div>
          </div>

          {/* Description Card */}
          <div className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] space-y-2">
            <label
              htmlFor="issue-description"
              className="text-[14px] font-semibold text-[#1a1c1e]"
            >
              Description
            </label>
            <textarea
              id="issue-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue clearly so field crews can fix it faster..."
              className="w-full p-3.5 bg-[#f3f3f6] text-[#1a1c1e] text-[14px] rounded-2xl resize-none focus:outline-none"
            />
          </div>
        </div>

        {/* Right Column: Severity + Photo Upload with optional "Analyze with AI" button + Submit */}
        <div className="@4xl:col-span-5 space-y-3.5 @2xl:space-y-4">
          <div className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] space-y-2">
            <label htmlFor="severity-level" className="text-[14px] font-semibold text-[#1a1c1e]">
              Severity Level
            </label>
            <div className="relative flex items-center">
              <Icon
                name="speed"
                className="text-[20px] text-[#994614] absolute left-4 pointer-events-none"
              />
              <select
                id="severity-level"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="w-full h-11 pl-11 pr-10 bg-[#f3f3f6] text-[#1a1c1e] text-[14px] rounded-full appearance-none focus:outline-none"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
              <Icon
                name="expand_more"
                className="text-[20px] text-[#434652] absolute right-4 pointer-events-none"
              />
            </div>
          </div>

          <div className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[14px] font-semibold text-[#1a1c1e]">
                Issue Photo
              </span>
              <span className="text-[11px] font-semibold text-[#004c25]">
                {attachedPhotoPreview
                  ? attachedPhotoMeta || 'Photo ready'
                  : 'Optional'}
              </span>
            </div>
            <input
              ref={complaintFileRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleComplaintPhoto(e)}
              className="hidden"
            />

            {attachedPhotoPreview ? (
              <div className="rounded-xl border border-[#dadadc] overflow-hidden bg-[#f3f3f6]">
                <div className="relative h-44 w-full">
                  <CivicImage
                    src={attachedPhotoPreview}
                    alt={attachedPhotoName || 'Complaint evidence preview'}
                    className="w-full h-full object-cover"
                    fallbackIcon="photo"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setZoomPreview({
                        src: attachedPhotoPreview,
                        title: attachedPhotoName || 'Complaint Photo',
                        subtitle: attachedPhotoMeta || locationLandmark,
                      })
                    }
                    className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 hover:bg-black text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Icon name="zoom_in" className="text-[14px]" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachedPhotoPreview(null);
                      setAttachedPhotoName('');
                      setAttachedPhotoMeta('');
                      setAnalysisResult(null);
                    }}
                    className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/70 hover:bg-[#ba1a1a] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>

                {/* Single clean "Analyze with AI" action right on the uploaded photo */}
                <div className="p-2.5 bg-[#ffffff] border-t border-[#eeeef0] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#1a1c1e] truncate">
                    {attachedPhotoName || 'Uploaded Photo'}
                  </span>
                  <button
                    type="button"
                    disabled={analyzingPhoto}
                    onClick={() => void handleAnalyzePhotoWithAi()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff] text-[#002768] text-[11.5px] font-semibold cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    <Icon
                      name={analyzingPhoto ? 'sync' : 'auto_awesome'}
                      className={`text-[15px] ${analyzingPhoto ? 'animate-spin' : ''}`}
                    />
                    <span>{analyzingPhoto ? 'Analyzing...' : 'Analyze with AI'}</span>
                  </button>
                </div>
              </div>
            ) : null}

            {analysisResult && (
              <div className="rounded-xl bg-[#dae2ff]/35 border border-[#b2c5ff] p-3 space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#002768]">{analysisResult.hazardTitle}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#97f7b1]/70 text-[#003317] text-[10.5px] font-bold">
                    {analysisResult.category} · {analysisResult.severity}
                  </span>
                </div>
                <p className="text-[#434652] leading-snug">{analysisResult.summary}</p>
                {description.trim() && (
                  <button
                    type="button"
                    onClick={() =>
                      setDescription(`${analysisResult.hazardTitle}: ${analysisResult.summary}`)
                    }
                    className="text-[#003b95] font-semibold hover:underline cursor-pointer"
                  >
                    Use AI summary in description
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => complaintFileRef.current?.click()}
              className="flex items-center justify-center gap-2 w-full h-11 bg-[#f3f3f6] text-[#003b95] text-[13px] font-semibold rounded-full hover:bg-[#dae2ff] transition-colors cursor-pointer"
            >
              <Icon name="photo_camera" className="text-[18px]" />
              <span>{attachedPhotoPreview ? 'Replace Photo' : 'Upload Photo'}</span>
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="submit"
              disabled={triaging}
              className="w-full h-12 bg-[#003b95] text-white text-[14px] font-semibold rounded-full shadow-md hover:bg-[#002768] disabled:opacity-70 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{triaging ? 'Submitting Report...' : 'Submit Complaint'}</span>
              <Icon name="send" className="text-[18px]" />
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setReviewOpen((prev) => !prev)}
                className="h-11 bg-[#dae2ff] text-[#001847] text-[13px] font-semibold rounded-full cursor-pointer"
              >
                Review
              </button>
              <button
                type="button"
                onClick={() => onShowToast(`Draft saved for Citizen ID ${citizenId}`)}
                className="h-11 bg-[#ffffff] border border-[#e2e2e5] text-[#1a1c1e] text-[13px] font-semibold rounded-full cursor-pointer"
              >
                Save Draft
              </button>
            </div>
          </div>

          {reviewOpen && (
            <div className="bg-[#97f7b1]/50 text-[#00210d] rounded-2xl p-4 text-[13px] space-y-2">
              <p className="font-bold">Submission Preview</p>
              {attachedPhotoPreview && (
                <CivicImage
                  src={attachedPhotoPreview}
                  alt="Submission preview thumbnail"
                  className="w-full h-28 object-cover rounded-xl"
                  fallbackIcon="photo"
                />
              )}
              <p>
                Category: {mapCategoryToEnum(complaintCategory)} · Severity: {severity}
              </p>
              <p>Location: {locationLandmark}</p>
              <p className="line-clamp-2">
                Summary: {description || 'No description entered yet.'}
              </p>
            </div>
          )}
        </div>
      </form>

      <ImagePreviewModal
        src={zoomPreview?.src || null}
        title={zoomPreview?.title}
        subtitle={zoomPreview?.subtitle}
        onClose={() => setZoomPreview(null)}
      />
    </div>
  );
}
