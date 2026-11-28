export interface ParsedLocationResult {
  validUrl: boolean;
  normalizedUrl: string;
  locationLabel: string;
  wardHint?: string;
  coords?: { lat: number; lng: number };
  sourceNote: string;
}

export const WARD_OPTIONS = [
  'Ward 1 · Sector 4, City Center',
  'Ward 2 · Palm Street & West Zone',
  'Ward 3 · Commercial Complex',
  'Ward 4 · Riverside & Station Corridor',
] as const;

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function inferWardFromText(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (lower.includes('ward 1') || lower.includes('sector 4') || lower.includes('main st') || lower.includes('fort')) {
    return 'Ward 1 · Sector 4, City Center';
  }
  if (lower.includes('ward 2') || lower.includes('palm') || lower.includes('bandra') || lower.includes('west')) {
    return 'Ward 2 · Palm Street & West Zone';
  }
  if (lower.includes('ward 3') || lower.includes('commercial') || lower.includes('market') || lower.includes('andheri')) {
    return 'Ward 3 · Commercial Complex';
  }
  if (lower.includes('ward 4') || lower.includes('river') || lower.includes('station') || lower.includes('highway')) {
    return 'Ward 4 · Riverside & Station Corridor';
  }
  return undefined;
}

function formatCoordsLabel(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function parseLocationUrl(rawInput: string): ParsedLocationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      validUrl: false,
      normalizedUrl: '',
      locationLabel: '',
      sourceNote: 'Paste a Google Maps or OpenStreetMap URL to extract the location.',
    };
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      validUrl: false,
      normalizedUrl: '',
      locationLabel: '',
      sourceNote: 'Invalid URL format. Example: https://maps.google.com/?q=19.0760,72.8777',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      validUrl: false,
      normalizedUrl: '',
      locationLabel: '',
      sourceNote: 'Only http or https map links are allowed.',
    };
  }

  const fullStr = parsed.href;
  let coords: { lat: number; lng: number } | undefined;
  let placeText = '';

  // 1. Check /place/<Name>/ in Google Maps URLs
  const placeMatch = parsed.pathname.match(/\/place\/([^/]+)/i);
  if (placeMatch?.[1]) {
    placeText = decodeURIComponent(placeMatch[1]).replaceAll('+', ' ').trim();
  }

  // 2. Check ?q=, ?query=, ?ll=
  const qParam =
    parsed.searchParams.get('q') ||
    parsed.searchParams.get('query') ||
    parsed.searchParams.get('destination');
  const llParam = parsed.searchParams.get('ll');

  const coordRegex = /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/;

  if (qParam) {
    const qCoords = qParam.match(coordRegex);
    if (qCoords) {
      coords = { lat: Number(qCoords[1]), lng: Number(qCoords[2]) };
    } else if (!placeText) {
      placeText = qParam.replaceAll('+', ' ').trim();
    }
  }

  if (!coords && llParam) {
    const llCoords = llParam.match(coordRegex);
    if (llCoords) {
      coords = { lat: Number(llCoords[1]), lng: Number(llCoords[2]) };
    }
  }

  // 3. Check @lat,lng in path (Google Maps)
  if (!coords) {
    const atMatch = fullStr.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    if (atMatch) {
      coords = { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };
    }
  }

  // 4. Check OpenStreetMap hash #map=17/19.0760/72.8777
  if (!coords && parsed.hash) {
    const osmMatch = parsed.hash.match(/#map=\d+\/(-?\d{1,2}\.\d+)\/(-?\d{1,3}\.\d+)/);
    if (osmMatch) {
      coords = { lat: Number(osmMatch[1]), lng: Number(osmMatch[2]) };
    }
  }

  const normalizedUrl = parsed.href;
  const wardHint = inferWardFromText(`${placeText} ${normalizedUrl}`);

  if (placeText && coords) {
    return {
      validUrl: true,
      normalizedUrl,
      locationLabel: `${placeText} (${formatCoordsLabel(coords.lat, coords.lng)})`,
      wardHint,
      coords,
      sourceNote: 'Extracted place name and GPS coordinates from map link.',
    };
  }

  if (placeText) {
    return {
      validUrl: true,
      normalizedUrl,
      locationLabel: placeText,
      wardHint,
      sourceNote: 'Extracted street/place name from map link.',
    };
  }

  if (coords) {
    return {
      validUrl: true,
      normalizedUrl,
      locationLabel: `Pin (${formatCoordsLabel(coords.lat, coords.lng)})`,
      wardHint,
      coords,
      sourceNote: 'Extracted exact GPS coordinates from map link.',
    };
  }

  if (
    parsed.hostname.includes('goo.gl') ||
    parsed.hostname.includes('maps.app') ||
    parsed.hostname.includes('google.') ||
    parsed.hostname.includes('openstreetmap')
  ) {
    return {
      validUrl: true,
      normalizedUrl,
      locationLabel: 'Pinned Map Location (Short Link)',
      wardHint,
      sourceNote: 'Short map link verified and attached; add street landmark if needed.',
    };
  }

  return {
    validUrl: true,
    normalizedUrl,
    locationLabel: parsed.hostname,
    wardHint,
    sourceNote: 'Location link attached.',
  };
}

export async function resolveLocationFromUrl(rawInput: string): Promise<ParsedLocationResult> {
  const base = parseLocationUrl(rawInput);
  if (!base.validUrl || !base.coords) {
    return base;
  }

  // Reverse geocode coordinates gently via OpenStreetMap Nominatim when available
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      base.coords.lat
    )}&lon=${encodeURIComponent(base.coords.lng)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    window.clearTimeout(timer);
    if (!res.ok) return base;

    const json = (await res.json()) as {
      display_name?: string;
      address?: {
        road?: string;
        suburb?: string;
        neighbourhood?: string;
        city?: string;
        town?: string;
      };
    };

    const addr = json.address;
    const shortParts = [
      addr?.road,
      addr?.neighbourhood || addr?.suburb,
      addr?.city || addr?.town,
    ].filter(Boolean);
    const resolvedName =
      shortParts.length > 0
        ? shortParts.join(', ')
        : json.display_name?.split(',').slice(0, 3).join(',').trim();

    if (resolvedName) {
      return {
        ...base,
        locationLabel: resolvedName,
        wardHint: inferWardFromText(resolvedName) || base.wardHint,
        sourceNote: 'Fetched street address & coordinates from location URL.',
      };
    }
  } catch {
    // Offline or CORS fallback: keep parsed coordinates label
  }

  return base;
}

export async function fetchCurrentGpsLocation(): Promise<{
  locationUrl: string;
  locationLabel: string;
  wardHint?: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('GPS geolocation is not supported on this browser.');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 60000,
    });
  });

  const lat = Number(pos.coords.latitude.toFixed(5));
  const lng = Number(pos.coords.longitude.toFixed(5));
  const locationUrl = `https://www.google.com/maps?q=${lat},${lng}`;
  const resolved = await resolveLocationFromUrl(locationUrl);
  return {
    locationUrl,
    locationLabel: resolved.locationLabel || `GPS Pin (${formatCoordsLabel(lat, lng)})`,
    wardHint: resolved.wardHint,
  };
}
