import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'civic-store.json');

app.use(express.json({ limit: '15mb' }));

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: 'citizen' | 'admin';
  city: string;
  ward: string;
  citizenId: string;
  mobilePhone?: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredTicket {
  id: string;
  ticketCode: string;
  title: string;
  subtitle: string;
  category: string;
  ward: string;
  distance: string;
  department: string;
  dateLabel: string;
  aiConfidence: number;
  citizenId: string;
  assignee: string;
  assigneeAvatar?: string;
  status: string;
  severity: string;
  progressPercent?: number;
  anonymous?: boolean;
  location?: string;
  locationUrl?: string;
}

interface CivicStoreData {
  users: StoredUser[];
  tickets: StoredTicket[];
}

function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function createSessionToken(user: StoredUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(authHeader?: string): { sub: string; email: string; role: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub: string;
      email: string;
      role: string;
      exp: number;
    };
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function ensureStore(): CivicStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seeded: CivicStoreData = {
      users: [
        {
          id: 'usr-demo-4092',
          name: 'Rahul Sharma',
          email: 'rahul@ourcity.org',
          role: 'citizen',
          city: 'Mumbai',
          ward: 'Sector 4, City Center',
          citizenId: '#4092',
          passwordHash: hashPassword('SuperSecret2025#'),
          createdAt: '2026-11-26T09:00:00.000Z',
        },
      ],
      tickets: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CivicStoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
    };
  } catch {
    return { users: [], tickets: [] };
  }
}

function writeStore(data: CivicStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function sanitizePublicUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    city: u.city,
    ward: u.ward,
    citizenId: u.citizenId,
    createdAt: u.createdAt,
  };
}

function isAllowedSampleImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname === 'lh3.googleusercontent.com';
  } catch {
    return false;
  }
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'our-city-api',
    aiConfigured: Boolean(getGeminiClient()),
  });
});

app.get('/api/diagnostics', (_req, res) => {
  const store = ensureStore();
  res.json({
    backend: 'express-json-store',
    aiAnalyzerConfigured: Boolean(getGeminiClient()),
    counts: {
      users: store.users.length,
      persistedTickets: store.tickets.length,
    },
    endpoints: [
      'GET /api/health',
      'GET /api/diagnostics',
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET /api/auth/me',
      'GET /api/tickets',
      'POST /api/tickets',
      'PATCH /api/tickets/:id/status',
      'POST /api/analyze-hazard',
      'POST /api/triage-complaint',
    ],
  });
});

app.post('/api/auth/register', (req, res) => {
  const body = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
    city?: string;
    ward?: string;
    mobilePhone?: string;
    staffToken?: string;
  };

  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  const role = body.role === 'admin' ? 'admin' : 'citizen';

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Please provide your full name (at least 2 characters).' });
    return;
  }
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  if (role === 'admin') {
    const cleanedToken = (body.staffToken || '').trim().toUpperCase();
    if (!/^(BMC|ADMIN|MCGM|GOV|OC-ADMIN)-[A-Z0-9-]{4,}$/.test(cleanedToken)) {
      res.status(400).json({
        error:
          'Valid Municipal Officer ID required (e.g. BMC-ENG-2026-994 or ADMIN-WARD-01).',
      });
      return;
    }
  }

  const store = ensureStore();
  const existing = store.users.find((u) => u.email.toLowerCase() === email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    return;
  }

  const citizenNum = 4100 + store.users.length;
  const newUser: StoredUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name,
    email,
    role,
    city: (body.city || 'Mumbai').trim(),
    ward: (body.ward || 'Sector 4, City Center').trim(),
    citizenId: `#${citizenNum}`,
    mobilePhone: (body.mobilePhone || '').trim() || undefined,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  store.users.unshift(newUser);
  writeStore(store);

  const token = createSessionToken(newUser);
  res.status(201).json({ token, user: sanitizePublicUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const body = req.body as { email?: string; password?: string; otpMode?: boolean; name?: string };
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  if (!email) {
    res.status(400).json({ error: 'Email address is required.' });
    return;
  }

  const store = ensureStore();
  const user = store.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    res.status(401).json({ error: 'No account found with that email. Try Register Account.' });
    return;
  }

  if (!verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Incorrect password. Please try again.' });
    return;
  }

  const token = createSessionToken(user);
  res.json({ token, user: sanitizePublicUser(user) });
});

app.get('/api/auth/me', (req, res) => {
  const session = verifySessionToken(req.headers.authorization);
  if (!session) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const store = ensureStore();
  const user = store.users.find((u) => u.id === session.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found' });
    return;
  }
  res.json({ user: sanitizePublicUser(user) });
});

app.get('/api/tickets', (_req, res) => {
  const store = ensureStore();
  res.json({ tickets: store.tickets });
});

app.post('/api/tickets', (req, res) => {
  const body = req.body as Partial<StoredTicket>;
  if (!body.title || !body.category) {
    res.status(400).json({ error: 'Ticket title and category are required.' });
    return;
  }
  const safeLocationUrl =
    typeof body.locationUrl === 'string' && /^https?:\/\//i.test(body.locationUrl.trim())
      ? body.locationUrl.trim().slice(0, 500)
      : undefined;

  const store = ensureStore();
  const ticket: StoredTicket = {
    id: body.id || `t-${Date.now()}`,
    ticketCode: body.ticketCode || `OC-${8069 + store.tickets.length}`,
    title: String(body.title).slice(0, 140),
    subtitle: String(body.subtitle || 'Sector 4, City Center').slice(0, 200),
    category: String(body.category),
    ward: String(body.ward || 'Ward 1'),
    location: body.location ? String(body.location).slice(0, 180) : undefined,
    locationUrl: safeLocationUrl,
    distance: String(body.distance || '0.4 km'),
    department: String(body.department || 'Municipal Operations'),
    dateLabel: String(body.dateLabel || 'Just now'),
    aiConfidence: Number(body.aiConfidence || 95),
    citizenId: String(body.citizenId || 'Citizen #4092'),
    assignee: String(body.assignee || 'Riya'),
    assigneeAvatar: body.assigneeAvatar,
    status: String(body.status || 'Submitted'),
    severity: String(body.severity || 'Medium'),
    progressPercent: Number(body.progressPercent ?? 25),
    anonymous: Boolean(body.anonymous),
  };

  store.tickets.unshift(ticket);
  writeStore(store);
  res.status(201).json({ ticket });
});

app.patch('/api/tickets/:id/status', (req, res) => {
  const session = verifySessionToken(req.headers.authorization);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Only verified Municipal Admins can update ticket status.' });
    return;
  }
  const { id } = req.params;
  const { status } = req.body as { status?: string };
  if (!status) {
    res.status(400).json({ error: 'New status is required.' });
    return;
  }
  const store = ensureStore();
  const found = store.tickets.find((t) => t.id === id);
  if (found) {
    found.status = status;
    found.progressPercent =
      status === 'Resolved' ? 100 : status === 'In Progress' || status === 'Dispatched' ? 75 : 25;
    writeStore(store);
  }
  res.json({ updated: Boolean(found), id, status });
});

app.post('/api/analyze-hazard', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { imageBase64, mimeType, imageUrl, categoryHint, location } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      imageUrl?: string;
      categoryHint?: string;
      location?: string;
    };

    let base64Data = imageBase64;
    let resolvedMime = mimeType || 'image/jpeg';

    if (!base64Data && imageUrl) {
      if (!isAllowedSampleImageUrl(imageUrl)) {
        res.status(400).json({ error: 'Invalid sample image URL.' });
        return;
      }
      const imgResp = await fetch(imageUrl);
      if (!imgResp.ok) {
        res.status(400).json({ error: 'Unable to fetch the selected sample image for analysis.' });
        return;
      }
      const arrBuf = await imgResp.arrayBuffer();
      base64Data = Buffer.from(arrBuf).toString('base64');
      resolvedMime = imgResp.headers.get('content-type') || 'image/jpeg';
    }

    if (!base64Data) {
      res.status(400).json({ error: 'Please attach or select an incident photo to analyze.' });
      return;
    }

    const base64MimeMatch = base64Data.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
    if (base64MimeMatch?.[1]) {
      resolvedMime = base64MimeMatch[1];
    }
    const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;

    const prompt = [
      'You are the Our City municipal civic hazard vision triage analyzer.',
      `User category hint: ${categoryHint || 'Auto-detect'}.`,
      `Reported sector/location: ${location || 'Sector 4, City Center'}.`,
      'Inspect the photo carefully and return structured municipal triage findings:',
      '- category: one of "Water", "Potholes", "Fires", "Lighting", "Waste", "Electricity", "Women Safety", "Traffic", "Transportation"',
      '- hazardTitle: concise 4-8 word municipal issue title',
      '- confidence: integer 65 to 99 representing visual confidence percentage',
      '- severity: one of "Low", "Medium", "High", "Critical"',
      '- measurement: specific technical observation (e.g., "Depth: ~14 cm", "Flow: ~24 L/min", "Open transformer arc risk")',
      '- department: assigned municipal wing (e.g., "Water & Hydraulic Works", "Roads & Highway Division", "Municipal Fire Services", "Grid & Streetlighting", "Sanitation Squad")',
      '- summary: 2 concise, plain-English sentences describing what is visible and the civic risk so any resident can understand',
      '- recommendedAction: concrete dispatch action for field crew',
      '- estimatedResponseTime: e.g., "15–30 mins" or "2–4 hours"',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: resolvedMime,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            hazardTitle: { type: Type.STRING },
            confidence: { type: Type.INTEGER },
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

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({ analysis: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to analyze hazard image.';
    const upper = message.toUpperCase();
    const status =
      upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')
        ? 429
        : upper.includes('404') || upper.includes('NOT_FOUND')
          ? 404
          : upper.includes('403') || upper.includes('PERMISSION_DENIED')
            ? 403
            : upper.includes('400') || upper.includes('API_KEY_INVALID')
              ? 400
              : 500;
    res.status(status).json({ error: message });
  }
});

app.post('/api/triage-complaint', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { category, description, location, severity } = req.body as {
      category?: string;
      description?: string;
      location?: string;
      severity?: string;
    };

    if (!description || !description.trim()) {
      res.status(400).json({ error: 'Description is required for AI triage.' });
      return;
    }

    const prompt = [
      'You are the Our City civic dispatch router.',
      `Category: ${category || 'General'}`,
      `Location: ${location || 'Sector 4, City Center'}`,
      `Citizen severity: ${severity || 'Medium'}`,
      `Description: ${description}`,
      'Return structured triage routing for the municipal operations desk.',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestedTitle: { type: Type.STRING },
            department: { type: Type.STRING },
            priorityScore: { type: Type.INTEGER },
            recommendedSeverity: { type: Type.STRING },
            routingNote: { type: Type.STRING },
          },
          required: ['suggestedTitle', 'department', 'priorityScore', 'recommendedSeverity', 'routingNote'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({ triage: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to triage complaint.';
    const upper = message.toUpperCase();
    const status =
      upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')
        ? 429
        : upper.includes('404') || upper.includes('NOT_FOUND')
          ? 404
          : upper.includes('403') || upper.includes('PERMISSION_DENIED')
            ? 403
            : upper.includes('400') || upper.includes('API_KEY_INVALID')
              ? 400
              : 500;
    res.status(status).json({ error: message });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  ensureStore();
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Our City server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
