import type {
  AIAnalysisResult,
  CityName,
  CivicTicket,
  FeedPost,
  IssueCategory,
  NotificationItem,
  SeverityLevel,
  TicketFeedback,
  TicketStatus,
  UserRole,
  VolunteerMessage,
} from '../types/civic';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${normalized}` : normalized;
}

export async function safeJsonFetch<T>(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data?: T; error?: string; staticFallback?: boolean }> {
  if (
    !API_BASE &&
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('github.io')
  ) {
    return { ok: false, status: 0, staticFallback: true };
  }

  try {
    const res = await fetch(apiUrl(path), init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: res.status, staticFallback: true };
    }
    const json = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      return { ok: false, status: res.status, error: json.error || `Request failed (${res.status})` };
    }
    return { ok: true, status: res.status, data: json };
  } catch {
    return { ok: false, status: 0, staticFallback: true };
  }
}

export interface ClientUserRecord {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  city: CityName;
  ward: string;
  citizenId: string;
  mobilePhone?: string;
}

const USERS_STORAGE_KEY = 'ourcity_static_users_v1';
const TICKETS_STORAGE_KEY = 'ourcity_static_tickets_v1';
const AUTH_SESSION_STORAGE_KEY = 'ourcity_auth_session_v1';

export interface StoredAuthSession {
  user: Omit<ClientUserRecord, 'password'>;
  token: string;
}

export function getLocalAuthSession(): StoredAuthSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuthSession;
    if (!parsed?.user || !parsed?.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalAuthSession(session: StoredAuthSession): void {
  try {
    window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalAuthSession(): void {
  try {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isValidOfficerToken(token?: string): boolean {
  const cleaned = (token || '').trim().toUpperCase();
  return /^(BMC|ADMIN|MCGM|GOV|OC-ADMIN)-[A-Z0-9-]{4,}$/.test(cleaned);
}

export function getLocalUsers(): ClientUserRecord[] {
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ClientUserRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users: ClientUserRecord[]) {
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function staticLoginUser(emailInput: string, passwordInput: string) {
  const email = emailInput.trim().toLowerCase();
  const users = getLocalUsers();
  const user = users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    return { error: 'No account found with that email. Try Create New Account.' };
  }
  if (user.password !== passwordInput) {
    return { error: 'Incorrect password. Please try again.' };
  }
  const { password: _pwd, ...publicUser } = user;
  return { user: publicUser, token: `static-${user.id}` };
}

export function staticRegisterUser(payload: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  city: CityName;
  ward: string;
  mobilePhone?: string;
  staffToken?: string;
}) {
  const email = payload.email.trim().toLowerCase();
  if (payload.role === 'admin' && !isValidOfficerToken(payload.staffToken)) {
    return {
      error:
        'Invalid Municipal Officer ID. Must start with BMC-, MCGM-, GOV-, or ADMIN- (e.g. BMC-ENG-2026-994).',
    };
  }
  const users = getLocalUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return { error: 'An account with this email already exists. Please sign in.' };
  }
  const citizenNum = 4100 + users.length;
  const created: ClientUserRecord = {
    id: `usr-${Date.now().toString(36)}`,
    name: payload.name.trim(),
    email,
    password: payload.password,
    role: payload.role,
    city: payload.city,
    ward: payload.ward,
    citizenId: payload.role === 'admin' ? `#OFF-${citizenNum}` : `#${citizenNum}`,
    mobilePhone: payload.mobilePhone?.trim() || undefined,
  };
  saveLocalUsers([created, ...users]);
  const { password: _pwd, ...publicUser } = created;
  return { user: publicUser, token: `static-${created.id}` };
}

export function getLocalTickets(): CivicTicket[] {
  try {
    const raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CivicTicket[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalTicket(ticket: CivicTicket) {
  try {
    const current = getLocalTickets().filter((t) => t.id !== ticket.id);
    window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify([ticket, ...current]));
  } catch {
    // Ignore storage quota errors
  }
}

export function updateLocalTicketStatus(id: string, status: TicketStatus) {
  try {
    const updated = getLocalTickets().map((t) =>
      t.id === id
        ? {
            ...t,
            status,
            progressPercent:
              status === 'Resolved' ? 100 : status === 'In Progress' || status === 'Dispatched' ? 75 : 25,
          }
        : t
    );
    window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

const POSTS_STORAGE_KEY = 'ourcity_static_posts_v1';

export function getLocalFeedPosts(): FeedPost[] {
  try {
    const raw = window.localStorage.getItem(POSTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FeedPost[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalFeedPost(post: FeedPost): void {
  try {
    const current = getLocalFeedPosts().filter((p) => p.id !== post.id);
    window.localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify([post, ...current].slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildStaticFallbackAnalysis(params: {
  categoryHint: string;
  imageName?: string;
  selectedSampleUrl?: string | null;
  location: string;
}): AIAnalysisResult {
  const hint = `${params.categoryHint} ${params.imageName || ''} ${params.selectedSampleUrl || ''}`.toLowerCase();

  let category: IssueCategory = 'Water';
  let hazardTitle = 'Pressurized Water Main Leak';
  let severity: SeverityLevel = 'High';
  let measurement = 'Flow: ~22 L/min surface runoff';
  let department = 'Water & Hydraulic Works';
  let summary = `Surface pooling and active pipe seepage detected near ${params.location}. Immediate valve isolation is advised to prevent roadbed erosion.`;
  let recommendedAction = 'Dispatch municipal hydraulic crew with shutoff key and pressure clamp.';
  let estimatedResponseTime = '25–40 mins';
  let confidence = 94;

  if (hint.includes('pothole') || hint.includes('road') || hint.includes('4.8')) {
    category = 'Potholes';
    hazardTitle = 'Deep Asphalt Road Crater';
    severity = 'High';
    measurement = 'Depth: ~12.4 cm · Width: 0.9 m';
    department = 'Roads & Highway Division';
    summary = `A sharp asphalt depression was flagged near ${params.location}. Two-wheelers and cars face suspension and skid hazards without cones.`;
    recommendedAction = 'Place reflective safety cones and schedule hot-mix asphalt patching.';
    estimatedResponseTime = '2–4 hours';
    confidence = 93;
  } else if (hint.includes('fire') || hint.includes('electric') || hint.includes('wire') || hint.includes('spark')) {
    category = 'Fires';
    hazardTitle = 'Electrical Arc & Fire Hazard';
    severity = 'Critical';
    measurement = 'Thermal hotspot · Exposed feeder risk';
    department = 'Grid & Fire Safety Wing';
    summary = `High-risk electrical or smoke hazard identified near ${params.location}. Keep pedestrians clear until utility isolation is confirmed.`;
    recommendedAction = 'Cut local feeder power and dispatch rapid fire + grid safety team.';
    estimatedResponseTime = '10–18 mins';
    confidence = 96;
  } else if (hint.includes('women') || hint.includes('safety') || hint.includes('harass') || hint.includes('dark')) {
    category = 'Women Safety';
    hazardTitle = 'Women Safety & Dark-Zone Alert';
    severity = 'Critical';
    measurement = 'Low visibility · High-priority patrol zone';
    department = 'Women Safety & Rapid Patrol Wing';
    summary = `Safety or poorly lit public zone flagged near ${params.location}. Immediate lighting restore and patrol dispatch recommended.`;
    recommendedAction = 'Alert nearest women safety patrol desk and dispatch emergency lighting crew.';
    estimatedResponseTime = '8–15 mins';
    confidence = 95;
  } else if (hint.includes('traffic') || hint.includes('signal') || hint.includes('jam')) {
    category = 'Traffic';
    hazardTitle = 'Traffic Signal & Congestion Bottleneck';
    severity = 'High';
    measurement = 'Junction delay · Signal desync';
    department = 'Traffic Control & Smart Signals';
    summary = `Severe intersection congestion or signal outage detected near ${params.location}.`;
    recommendedAction = 'Switch junction to manual traffic warden control and reset signal controller.';
    estimatedResponseTime = '15–25 mins';
    confidence = 92;
  } else if (hint.includes('transport') || hint.includes('bus') || hint.includes('metro') || hint.includes('transit')) {
    category = 'Transportation';
    hazardTitle = 'Public Transit & Stop Infrastructure Issue';
    severity = 'Medium';
    measurement = 'Commuter shelter / bay obstruction';
    department = 'Public Transport & Mobility Authority';
    summary = `Public transit stop hazard or commuter access obstruction reported near ${params.location}.`;
    recommendedAction = 'Clear commuter bay and dispatch transit maintenance unit.';
    estimatedResponseTime = '1–3 hours';
    confidence = 90;
  } else if (hint.includes('waste') || hint.includes('garbage') || hint.includes('trash')) {
    category = 'Waste';
    hazardTitle = 'Overflowing Municipal Waste Dump';
    severity = 'Medium';
    measurement = 'Est. volume: ~1.8 cubic meters';
    department = 'Sanitation & Solid Waste Squad';
    summary = `Uncollected waste buildup detected near ${params.location}, blocking pedestrian access and risking drain clogging.`;
    recommendedAction = 'Route compactor truck and sanitation crew for clearance and sanitization.';
    estimatedResponseTime = '3–5 hours';
    confidence = 91;
  }

  return {
    category,
    hazardTitle,
    confidence,
    severity,
    measurement,
    department,
    summary,
    recommendedAction,
    estimatedResponseTime,
  };
}

const VOLUNTEER_MESSAGES_STORAGE_KEY = 'ourcity_volunteer_messages_v1';
const NOTIFICATIONS_STORAGE_KEY = 'ourcity_notifications_v1';
const FEEDBACK_STORAGE_KEY = 'ourcity_ticket_feedback_v1';

export function getLocalVolunteerMessages(): VolunteerMessage[] {
  try {
    const raw = window.localStorage.getItem(VOLUNTEER_MESSAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as VolunteerMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalVolunteerMessage(message: VolunteerMessage): void {
  try {
    const current = getLocalVolunteerMessages().filter((m) => m.id !== message.id);
    window.localStorage.setItem(
      VOLUNTEER_MESSAGES_STORAGE_KEY,
      JSON.stringify([message, ...current].slice(0, 80))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function deleteLocalVolunteerMessage(id: string): void {
  try {
    const current = getLocalVolunteerMessages().filter((m) => m.id !== id);
    window.localStorage.setItem(VOLUNTEER_MESSAGES_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalNotifications(): NotificationItem[] {
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as NotificationItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalNotifications(items: NotificationItem[]): void {
  try {
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalTicketFeedback(): TicketFeedback[] {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TicketFeedback[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalTicketFeedback(feedback: TicketFeedback): void {
  try {
    const current = getLocalTicketFeedback().filter((f) => f.id !== feedback.id);
    window.localStorage.setItem(
      FEEDBACK_STORAGE_KEY,
      JSON.stringify([feedback, ...current].slice(0, 60))
    );
  } catch {
    // Ignore storage quota errors
  }
}
