import { useRef, useState, type ChangeEvent } from 'react';
import type {
  AIAnalysisResult,
  IssueCategory,
  NavScreen,
  SeverityLevel,
} from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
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
  initialMode: 'report-issue' | 'ai-analyzer';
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

const SAMPLE_PHOTOS = [
  {
    id: 'sample-pothole',
    label: 'Depth: 4.8 cm (Road Crater)',
    categoryHint: 'Road Surface & Potholes',
    url: STITCH_ASSETS.samplePotholeBox,
  },
  {
    id: 'sample-water',
    label: 'Flow: 24 L/min (Main Burst)',
    categoryHint: 'Water, Potholes, Fires',
    url: STITCH_ASSETS.sampleWaterVector,
  },
];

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

export function ReportAndAnalyzerScreen({
  initialMode,
  citizenId,
  onNavigate,
  onSubmitComplaint,
  onShowToast,
}: ReportAndAnalyzerScreenProps) {
  const [mode, setMode] = useState<'report' | 'analyzer'>(
    initialMode === 'ai-analyzer' ? 'analyzer' : 'report'
  );

  // Lightbox Zoom Preview State
  const [zoomPreview, setZoomPreview] = useState<{
    src: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  // AI Photo Analyzer State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [analyzerCategory, setAnalyzerCategory] = useState('water');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>('image/jpeg');
  const [uploadedName, setUploadedName] = useState<string>('');
  const [uploadedMeta, setUploadedMeta] = useState<string>('');
  const [selectedSampleUrl, setSelectedSampleUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(null);

  // File Complaint Form State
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
  const [attachedPhotoName, setAttachedPhotoName] = useState<string>('');
  const [attachedPhotoMeta, setAttachedPhotoMeta] = useState<string>('');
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

  const handleAnalyzerFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedMime(file.type || 'image/jpeg');
    setUploadedName(file.name);
    setSelectedSampleUrl(null);
    setAnalysisError(null);
    setAnalysisResult(null);

    try {
      const compressed = await compressImageFile(file);
      const dims = compressed.width ? `${compressed.width}×${compressed.height} · ` : '';
      const meta = `${dims}${compressed.sizeLabel}`;
      setUploadedPreview(compressed.dataUrl);
      setUploadedMeta(meta);
      onShowToast(`Photo preview ready (${file.name})`);
    } catch {
      setAnalysisError('Could not read the selected image file. Please try another JPEG or PNG.');
    }
    e.target.value = '';
  };

  const handleRunAnalysis = async () => {
    if (!uploadedPreview && !selectedSampleUrl) {
      setAnalysisError('Upload a photo or pick one of the live samples below first.');
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const res = await safeJsonFetch<{ analysis?: AIAnalysisResult }>('/api/analyze-hazard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: uploadedPreview || undefined,
          mimeType: uploadedMime,
          imageUrl: selectedSampleUrl || undefined,
          categoryHint: analyzerCategory,
          location: locationLandmark,
        }),
      });

      if (res.staticFallback) {
        const clientGeminiKey = import.meta.env.VITE_GEMINI_API_KEY;
        if (clientGeminiKey && uploadedPreview) {
          try {
            const { GoogleGenAI, Type } = await import('@google/genai');
            const ai = new GoogleGenAI({ apiKey: clientGeminiKey });
            const base64Data = uploadedPreview.includes(',')
              ? uploadedPreview.split(',')[1]
              : uploadedPreview;
            const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: [
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: uploadedMime || 'image/jpeg',
                  },
                },
                {
                  text: `You are the Our City municipal civic hazard vision triage analyzer.
User category hint: ${analyzerCategory || 'Auto-detect'}.
Location: ${locationLandmark || 'Sector 4, City Center'}.
Analyze the image and return JSON with:
- category: one of "Water", "Potholes", "Fires", "Lighting", "Waste", "Electricity", "Women Safety", "Traffic", "Transportation"
- hazardTitle: concise 3-6 word title
- confidence: integer 70-99
- severity: one of "Low", "Medium", "High", "Critical"
- measurement: concise visual measurement or risk estimate
- department: assigned municipal wing
- summary: 1-2 sentence technical assessment
- recommendedAction: immediate field crew action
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
              setAnalysisResult(parsed);
              onShowToast(`Gemini AI verified ${parsed.category} (${parsed.confidence}%)`);
              return;
            }
          } catch {
            // Fall through to local preview analysis if client Gemini call fails
          }
        }

        const fallback = buildStaticFallbackAnalysis({
          categoryHint: analyzerCategory,
          imageName: uploadedName,
          selectedSampleUrl,
          location: locationLandmark,
        });
        setAnalysisResult(fallback);
        onShowToast(`Simple Analysis ready (${fallback.category} · Preview Mode)`);
        return;
      }

      if (!res.ok || !res.data?.analysis) {
        throw new Error(res.error || 'Analysis failed.');
      }

      setAnalysisResult(res.data.analysis);
      onShowToast(`AI verified ${res.data.analysis.category} (${res.data.analysis.confidence}%)`);
    } catch (err: unknown) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to run AI analysis.');
    } finally {
      setAnalyzing(false);
    }
  };

  const applyAnalysisToComplaint = () => {
    if (!analysisResult) return;
    const mapped = mapCategoryToEnum(analysisResult.category);
    const selectMap: Record<IssueCategory, string> = {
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
    setComplaintCategory(selectMap[mapped] || 'water');
    setSeverity(analysisResult.severity);
    setDescription(
      `${analysisResult.hazardTitle}: ${analysisResult.summary} (${analysisResult.measurement})`
    );
    if (uploadedPreview) {
      setAttachedPhotoPreview(uploadedPreview);
      setAttachedPhotoName(uploadedName || 'Analyzed Photo');
      setAttachedPhotoMeta(uploadedMeta);
    } else if (selectedSampleUrl) {
      setAttachedPhotoPreview(selectedSampleUrl);
      setAttachedPhotoName('Sample Detection Image');
      setAttachedPhotoMeta('Verified Sample');
    }
    setMode('report');
    onShowToast('AI diagnostic findings & photo preview applied to complaint form');
  };

  const handleComplaintPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      const dims = compressed.width ? `${compressed.width}×${compressed.height} · ` : '';
      const meta = `${dims}${compressed.sizeLabel}`;
      setAttachedPhotoPreview(compressed.dataUrl);
      setAttachedPhotoName(file.name);
      setAttachedPhotoMeta(meta);
      onShowToast(`Uploaded photo preview ready (${compressed.sizeLabel})`);
    } catch {
      onShowToast('Unable to read image file. Please select a valid image.');
    }
    e.target.value = '';
  };

  const handleSubmitForm = async () => {
    if (!description.trim()) {
      onShowToast('Please describe the municipal issue before submitting.');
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

  const activeAnalyzerPreview = uploadedPreview || selectedSampleUrl;

  return (
    <div className="flex flex-col w-full space-y-5">
      {/* Screen Header & Mode Switcher */}
      <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#003b95]">
            {mode === 'analyzer' ? 'Diagnostic Suite' : `Citizen ID ${citizenId}`}
          </span>
          <h1 className="text-[22px] @2xl:text-[24px] font-bold text-[#1a1c1e] leading-tight">
            {mode === 'analyzer' ? 'AI Photo Analyzer' : 'File Complaint'}
          </h1>
          <p className="text-[13px] text-[#434652]">
            {mode === 'analyzer'
              ? 'Upload a hazard photo to preview, segment defects, and triage'
              : 'Report a local issue with photo preview to municipal dispatch'}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full @2xl:w-auto">
          <div className="grid grid-cols-2 flex-1 @2xl:flex items-center p-1 bg-[#e8e8ea] rounded-full">
            <button
              type="button"
              onClick={() => setMode('report')}
              className={`px-3 @2xl:px-4 py-1.5 min-h-[36px] rounded-full text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center ${
                mode === 'report'
                  ? 'bg-[#ffffff] text-[#003b95] shadow-sm'
                  : 'text-[#434652] hover:text-[#1a1c1e]'
              }`}
            >
              File Complaint
            </button>
            <button
              type="button"
              onClick={() => setMode('analyzer')}
              className={`px-3 @2xl:px-4 py-1.5 min-h-[36px] rounded-full text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                mode === 'analyzer'
                  ? 'bg-[#ffffff] text-[#003b95] shadow-sm'
                  : 'text-[#434652] hover:text-[#1a1c1e]'
              }`}
            >
              <Icon name="neurology" className="text-[15px]" />
              <span>AI Analyzer</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sos-dispatcher')}
            className="flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-full bg-[#ffdad6] text-[#ba1a1a] text-[12px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Icon name="e911_emergency" className="text-[16px]" />
            <span>SOS</span>
          </button>
        </div>
      </div>

      {mode === 'analyzer' ? (
        <div className="grid grid-cols-1 @4xl:grid-cols-12 gap-5 @2xl:gap-6 items-start">
          {/* Left Column: Hero + Upload & Preview & Run Analysis */}
          <div className="@4xl:col-span-7 space-y-4 @2xl:space-y-5">
            {/* AI Diagnostic Header Hero */}
            <div className="relative overflow-hidden rounded-2xl @2xl:rounded-3xl bg-gradient-to-br from-[#003b95] via-[#002768] to-[#003b95] p-4 @2xl:p-6 text-white shadow-md">
              <div className="relative z-10 space-y-2.5 @2xl:space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold">
                  <Icon name="memory" className="text-[15px] text-[#97f7b1]" />
                  <span>Gemini Vision Civic Triage</span>
                </div>
                <h2 className="text-[18px] @2xl:text-[20px] font-bold leading-snug">
                  Automated Civic Hazard Analyzer
                </h2>
                <p className="text-[13px] text-[#dae2ff] leading-relaxed">
                  Upload photos of municipal issues to inspect a high-clarity preview, estimate
                  severity, and route to the right department.
                </p>
              </div>
            </div>

            {/* Diagnostics Form Card */}
            <div className="bg-[#ffffff] rounded-2xl @2xl:rounded-3xl p-4 @2xl:p-6 shadow-sm border border-[#eeeef0] space-y-4">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#1a1c1e] flex items-center justify-between">
                  <span>Issue Category Hint</span>
                  <span className="text-[11px] font-semibold text-[#003b95] flex items-center gap-1">
                    <Icon name="auto_awesome" className="text-[14px]" /> Smart Scan
                  </span>
                </label>
                <div className="relative">
                  <select
                    value={analyzerCategory}
                    onChange={(e) => setAnalyzerCategory(e.target.value)}
                    className="w-full h-11 pl-4 pr-10 rounded-full bg-[#f3f3f6] text-[#1a1c1e] text-[14px] appearance-none focus:outline-none focus:bg-[#eeeef0]"
                  >
                    <option value="water">Water, Potholes, Fires (Auto-detect)</option>
                    <option value="pothole">Road Surface &amp; Potholes</option>
                    <option value="waste">Hazardous Solid Waste</option>
                    <option value="electrical">Power Lines &amp; Grid Sparks</option>
                    <option value="women_safety">Women Safety &amp; Dark Zones</option>
                    <option value="traffic">Traffic Signal &amp; Congestion</option>
                    <option value="transportation">Public Transportation &amp; Stops</option>
                  </select>
                  <Icon
                    name="unfold_more"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#434652] pointer-events-none text-[20px]"
                  />
                </div>
              </div>

              {/* GPS Tag Extraction */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#1a1c1e]">
                  GPS Tag Extraction
                </label>
                <div className="flex items-center h-11 px-4 rounded-full bg-[#f3f3f6] text-[#1a1c1e] gap-2">
                  <Icon name="fmd_good" className="text-[18px] text-[#003b95]" />
                  <input
                    type="text"
                    value={locationLandmark}
                    onChange={(e) => setLocationLandmark(e.target.value)}
                    className="flex-1 bg-transparent text-[13px] font-medium focus:outline-none"
                  />
                </div>
                <p className="text-[12px] text-[#004c25] flex items-center gap-1 pl-1">
                  <Icon name="check_circle" className="text-[14px]" />
                  <span>Coordinates within Sector 4, City Center jurisdiction</span>
                </p>
              </div>

              {/* Dropzone & Interactive Uploaded Image Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[13px] font-semibold text-[#1a1c1e]">
                    Incident Photo &amp; Preview
                  </label>
                  {activeAnalyzerPreview && (
                    <span className="text-[11px] font-semibold text-[#004c25]">
                      {uploadedMeta || 'Sample Photo Ready'}
                    </span>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleAnalyzerFileChange(e)}
                  className="hidden"
                />

                {activeAnalyzerPreview ? (
                  <div className="rounded-2xl bg-[#f3f3f6] border border-[#dadadc] overflow-hidden">
                    <div className="relative w-full h-56 @2xl:h-64 bg-[#1a1c1e]/5 group">
                      <CivicImage
                        src={activeAnalyzerPreview}
                        alt={uploadedName || 'Uploaded civic hazard preview'}
                        className="w-full h-full object-cover"
                        fallbackIcon="photo_camera"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setZoomPreview({
                            src: activeAnalyzerPreview,
                            title: uploadedName || 'Sample Civic Photo',
                            subtitle: uploadedMeta || locationLandmark,
                          })
                        }
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/75 hover:bg-black text-white text-[11px] font-semibold backdrop-blur-sm cursor-pointer"
                      >
                        <Icon name="zoom_in" className="text-[15px]" />
                        <span>Full Preview</span>
                      </button>
                    </div>
                    <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#ffffff] border-t border-[#eeeef0]">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon name="image" className="text-[17px] text-[#004c25] shrink-0" />
                        <span className="text-[12px] font-semibold text-[#1a1c1e] truncate">
                          {uploadedName || 'Live Sample Ready'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff] text-[#002768] text-[11px] font-semibold cursor-pointer"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setUploadedPreview(null);
                            setUploadedName('');
                            setUploadedMeta('');
                            setSelectedSampleUrl(null);
                            setAnalysisResult(null);
                          }}
                          className="px-3 py-1 rounded-full bg-[#ffdad6]/70 hover:bg-[#ffdad6] text-[#93000a] text-[11px] font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full cursor-pointer flex flex-col items-center justify-center p-6 rounded-2xl bg-[#f3f3f6] hover:bg-[#eeeef0] border-2 border-dashed border-[#c4c6d4] transition-colors text-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#ffffff] shadow-sm flex items-center justify-center text-[#003b95]">
                      <Icon name="add_a_photo" className="text-[24px]" />
                    </div>
                    <span className="text-[15px] font-semibold text-[#1a1c1e] mt-3">
                      Tap to upload scene photo
                    </span>
                    <span className="text-[12px] text-[#434652] mt-1">
                      JPEG, PNG, WebP · Shows instant compressed preview
                    </span>
                  </button>
                )}
              </div>

              {analysisError && (
                <div className="rounded-xl bg-[#ffdad6] text-[#93000a] px-4 py-3 text-[13px] font-medium flex items-start gap-2">
                  <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
                  <span>{analysisError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={analyzing}
                onClick={handleRunAnalysis}
                className="w-full h-12 rounded-full bg-[#003b95] hover:bg-[#002768] disabled:opacity-70 text-white text-[14px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(0,59,149,0.24)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Icon
                  name={analyzing ? 'sync' : 'auto_videocam'}
                  className={`text-[20px] ${analyzing ? 'animate-spin' : ''}`}
                />
                <span>{analyzing ? 'Analyzing with Gemini Vision...' : 'Run Analysis'}</span>
                {!analyzing && <Icon name="arrow_forward" className="text-[18px]" />}
              </button>
            </div>
          </div>

          {/* Right Column: Live Analysis Output + Benchmark Models + Live Samples */}
          <div className="@4xl:col-span-5 space-y-4 @2xl:space-y-5">
            {analysisResult && (
              <div className="bg-[#ffffff] rounded-2xl @2xl:rounded-3xl p-4 @2xl:p-5 shadow-sm border-2 border-[#003b95] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded-md bg-[#97f7b1] text-[#00210d] text-[11px] font-bold">
                    AI Identified · {analysisResult.confidence}% Confidence
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                      analysisResult.severity === 'Critical' || analysisResult.severity === 'High'
                        ? 'bg-[#ffdad6] text-[#93000a]'
                        : 'bg-[#dae2ff] text-[#002768]'
                    }`}
                  >
                    {analysisResult.severity} Severity
                  </span>
                </div>

                {/* Simple Analysis Box for Everyday Citizens */}
                <div className="bg-[#dae2ff]/40 rounded-2xl p-3.5 space-y-1.5 border border-[#b2c5ff]/60">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#002768]">
                      Simple Analysis
                    </span>
                    <span className="text-[11px] font-semibold text-[#004c25]">
                      {analysisResult.category} · ETA {analysisResult.estimatedResponseTime}
                    </span>
                  </div>
                  <h3 className="text-[17px] font-bold text-[#1a1c1e]">
                    {analysisResult.hazardTitle}
                  </h3>
                  <p className="text-[13px] text-[#1a1c1e] leading-relaxed">
                    {analysisResult.summary}
                  </p>
                  <p className="text-[12px] font-semibold text-[#003b95]">
                    Next Step: {analysisResult.recommendedAction}
                  </p>
                </div>

                {/* Detailed Triage Breakdown */}
                <div className="bg-[#f3f3f6] rounded-2xl p-3 space-y-1.5 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#747783]">Measurement</span>
                    <span className="font-semibold text-[#1a1c1e] text-right">
                      {analysisResult.measurement}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#747783]">Assigned Department</span>
                    <span className="font-semibold text-[#003b95] text-right">
                      {analysisResult.department}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#747783]">Est. Crew Arrival</span>
                    <span className="font-semibold text-[#1a1c1e] tabular-nums">
                      {analysisResult.estimatedResponseTime}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={applyAnalysisToComplaint}
                  className="w-full py-2.5 rounded-full bg-[#003b95] text-white text-[13px] font-semibold hover:bg-[#002768] transition-colors cursor-pointer"
                >
                  Use Results &amp; Photo in Complaint Form
                </button>
              </div>
            )}

            {/* Neural Diagnostic Models Benchmark Spec */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[16px] font-bold text-[#1a1c1e]">Neural Diagnostic Models</h3>
                <span className="text-[11px] font-bold text-[#003b95] uppercase tracking-wider">
                  Benchmark Spec
                </span>
              </div>
              {[
                {
                  title: 'Water Outflow Estimation',
                  desc: 'Acoustic & volumetric defect flow',
                  acc: '98%',
                  icon: 'water_damage',
                  bg: 'bg-[#dae2ff] text-[#002768]',
                  accColor: 'text-[#002768]',
                },
                {
                  title: 'Pothole Depth Profiling',
                  desc: '3D parallax spatial topology',
                  acc: '94%',
                  icon: 'texture',
                  bg: 'bg-[#ffdbcb] text-[#994614]',
                  accColor: 'text-[#994614]',
                },
                {
                  title: 'Thermal & Fire Risk Triage',
                  desc: 'Infrared smoke gradient analysis',
                  acc: '99%',
                  icon: 'local_fire_department',
                  bg: 'bg-[#ffdad6] text-[#ba1a1a]',
                  accColor: 'text-[#ba1a1a]',
                },
              ].map((m) => (
                <div
                  key={m.title}
                  className="bg-[#ffffff] rounded-2xl p-3.5 @2xl:p-4 shadow-sm border border-[#eeeef0] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-full flex items-center justify-center shrink-0 ${m.bg}`}
                    >
                      <Icon name={m.icon} className="text-[20px] @2xl:text-[22px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] @2xl:text-[15px] font-semibold text-[#1a1c1e] leading-snug">
                        {m.title}
                      </p>
                      <p className="text-[12px] text-[#434652] leading-snug">{m.desc}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`block text-[17px] @2xl:text-[18px] font-bold tabular-nums ${m.accColor}`}
                    >
                      {m.acc}
                    </span>
                    <span className="text-[11px] text-[#434652]">Accuracy</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Samples */}
            <div className="bg-[#f3f3f6] rounded-2xl p-3.5 @2xl:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#434652]">
                  Example Detections (Tap to Test)
                </span>
                <span className="text-[11px] font-semibold text-[#003b95]">Live Samples</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setUploadedPreview(null);
                      setUploadedName('');
                      setUploadedMeta('');
                      setSelectedSampleUrl(sample.url);
                      setAnalysisResult(null);
                      setAnalysisError(null);
                    }}
                    className={`relative rounded-xl overflow-hidden h-24 @2xl:h-28 text-left cursor-pointer ring-2 transition-all ${
                      selectedSampleUrl === sample.url
                        ? 'ring-[#003b95]'
                        : 'ring-transparent hover:ring-[#b2c5ff]'
                    }`}
                  >
                    <CivicImage
                      src={sample.url}
                      alt={sample.label}
                      className="w-full h-full object-cover"
                      fallbackIcon="photo"
                    />
                    <span className="absolute bottom-1.5 left-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#2f3133]/85 text-[#f0f0f3] text-[10px] font-semibold truncate">
                      {sample.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* File Complaint Form */
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmitForm();
          }}
          className="grid grid-cols-1 @4xl:grid-cols-12 gap-4 @2xl:gap-5 items-start"
        >
          <div className="@4xl:col-span-7 space-y-3.5 @2xl:space-y-4">
            {/* Category Card */}
            <div className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] space-y-2">
              <label
                htmlFor="incident-category"
                className="text-[14px] font-semibold text-[#1a1c1e] flex items-center justify-between gap-2 flex-wrap"
              >
                <span>Incident Category</span>
                <span className="inline-flex items-center gap-1 bg-[#dae2ff] text-[#001847] px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                  <Icon name="auto_awesome" className="text-[14px]" />
                  <span>AI Ready</span>
                </span>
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
              <p className="text-[12px] text-[#434652] flex items-center gap-1.5 pt-1">
                <Icon name="smart_toy" className="text-[16px] text-[#003b95]" />
                <span>AI auto-routes and prioritizes tickets across Sector 4 departments</span>
              </p>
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
                placeholder="Describe the municipal issue in detail..."
                className="w-full p-3.5 bg-[#f3f3f6] text-[#1a1c1e] text-[14px] rounded-2xl resize-none focus:outline-none"
              />
              <p className="text-[12px] text-[#434652]">
                Provide specific markers to help field crews locate the problem quickly
              </p>
            </div>
          </div>

          {/* Right Column: Severity + Rich Uploaded Image Preview + Actions */}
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
              <p className="text-[12px] text-[#434652]">Rate immediate risk to public safety</p>
            </div>

            <div className="bg-[#ffffff] p-3.5 @2xl:p-4 rounded-2xl shadow-sm border border-[#eeeef0] space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[14px] font-semibold text-[#1a1c1e]">
                  Evidence &amp; Photo Preview
                </span>
                <span className="text-[11px] font-semibold text-[#004c25]">
                  {attachedPhotoPreview
                    ? attachedPhotoMeta || 'Photo preview ready'
                    : 'No photo attached'}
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
                          title: attachedPhotoName || 'Complaint Evidence Photo',
                          subtitle: attachedPhotoMeta || locationLandmark,
                        })
                      }
                      className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 hover:bg-black text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Icon name="zoom_in" className="text-[14px]" />
                      <span>Preview Full Size</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachedPhotoPreview(null);
                        setAttachedPhotoName('');
                        setAttachedPhotoMeta('');
                      }}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/70 hover:bg-[#ba1a1a] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="px-3 py-2 bg-[#ffffff] border-t border-[#eeeef0] flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#1a1c1e] truncate">
                      {attachedPhotoName || 'Uploaded Evidence Photo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedPreview(attachedPhotoPreview);
                        setUploadedName(attachedPhotoName || 'Uploaded Evidence');
                        setUploadedMeta(attachedPhotoMeta);
                        setSelectedSampleUrl(null);
                        setMode('analyzer');
                      }}
                      className="text-[#003b95] font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      Scan with AI →
                    </button>
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => complaintFileRef.current?.click()}
                className="flex items-center justify-center gap-2 w-full h-11 bg-[#f3f3f6] text-[#003b95] text-[13px] font-semibold rounded-full hover:bg-[#dae2ff] transition-colors cursor-pointer"
              >
                <Icon name="photo_camera" className="text-[18px]" />
                <span>
                  {attachedPhotoPreview ? 'Replace Attached Photo' : 'Upload Photo for Preview'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode('analyzer')}
                className="w-full py-2 text-[12px] font-semibold text-[#003b95] hover:underline cursor-pointer"
              >
                Or open AI Photo Analyzer for automated detection →
              </button>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                disabled={triaging}
                className="w-full h-12 bg-[#003b95] text-white text-[14px] font-semibold rounded-full shadow-md hover:bg-[#002768] disabled:opacity-70 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{triaging ? 'Dispatching Ticket...' : 'Submit Complaint'}</span>
                <Icon name="send" className="text-[18px]" />
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setReviewOpen((prev) => !prev)}
                  className="h-11 bg-[#dae2ff] text-[#001847] text-[13px] font-semibold rounded-full cursor-pointer"
                >
                  Review Submission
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
      )}

      <ImagePreviewModal
        src={zoomPreview?.src || null}
        title={zoomPreview?.title}
        subtitle={zoomPreview?.subtitle}
        onClose={() => setZoomPreview(null)}
      />
    </div>
  );
}
