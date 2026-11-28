import type { CivicTicket } from '../types/civic';

const TICKET_IMAGES_STORAGE_KEY = 'ourcity_ticket_images_v1';

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeLabel: string;
}

function formatByteEstimate(dataUrl: string): string {
  const base64Length = dataUrl.includes(',') ? dataUrl.split(',')[1].length : dataUrl.length;
  const bytes = Math.round((base64Length * 3) / 4);
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDim = 960,
  quality = 0.8
): Promise<CompressedImageResult> {
  const rawDataUrl = await readAsDataUrl(file);

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return {
      dataUrl: rawDataUrl,
      width: 0,
      height: 0,
      sizeLabel: formatByteEstimate(rawDataUrl),
    };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const origW = img.naturalWidth || img.width || 800;
      const origH = img.naturalHeight || img.height || 600;
      const scale = Math.min(1, maxDim / Math.max(origW, origH));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: rawDataUrl,
            width: origW,
            height: origH,
            sizeLabel: formatByteEstimate(rawDataUrl),
          });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        let compressed = canvas.toDataURL('image/jpeg', quality);
        // Ensure the data URL fits comfortably within Firestore's 195KB boundedImageUrl limit
        const steps = [
          { q: 0.65, scale: 1 },
          { q: 0.5, scale: 0.8 },
          { q: 0.4, scale: 0.65 },
        ];
        for (const step of steps) {
          if (compressed.length <= 180000) break;
          const sw = Math.max(1, Math.round(targetW * step.scale));
          const sh = Math.max(1, Math.round(targetH * step.scale));
          canvas.width = sw;
          canvas.height = sh;
          ctx.drawImage(img, 0, 0, sw, sh);
          compressed = canvas.toDataURL('image/jpeg', step.q);
        }
        resolve({
          dataUrl: compressed,
          width: canvas.width,
          height: canvas.height,
          sizeLabel: formatByteEstimate(compressed),
        });
      } catch {
        resolve({
          dataUrl: rawDataUrl,
          width: origW,
          height: origH,
          sizeLabel: formatByteEstimate(rawDataUrl),
        });
      }
    };
    img.onerror = () => {
      resolve({
        dataUrl: rawDataUrl,
        width: 0,
        height: 0,
        sizeLabel: formatByteEstimate(rawDataUrl),
      });
    };
    img.src = rawDataUrl;
  });
}

interface StoredTicketExtra {
  imageUrl?: string;
  imageMeta?: string;
  location?: string;
  locationUrl?: string;
}

function readStoredImageMap(): Record<string, string | StoredTicketExtra> {
  try {
    const raw = window.localStorage.getItem(TICKET_IMAGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string | StoredTicketExtra>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTicketImagePreview(
  ticketId: string,
  ticketCode: string,
  dataUrl?: string,
  extra?: { imageMeta?: string; location?: string; locationUrl?: string }
): void {
  if (typeof window === 'undefined') return;
  if (!dataUrl && !extra?.location && !extra?.locationUrl) return;
  try {
    const map = readStoredImageMap();
    const record: StoredTicketExtra = {
      ...(dataUrl ? { imageUrl: dataUrl } : {}),
      ...(extra?.imageMeta ? { imageMeta: extra.imageMeta } : {}),
      ...(extra?.location ? { location: extra.location } : {}),
      ...(extra?.locationUrl ? { locationUrl: extra.locationUrl } : {}),
    };
    map[ticketId] = record;
    map[ticketCode] = record;

    // Keep storage bounded to latest 30 entries if needed
    const keys = Object.keys(map);
    if (keys.length > 60) {
      for (const oldKey of keys.slice(0, keys.length - 60)) {
        delete map[oldKey];
      }
    }
    window.localStorage.setItem(TICKET_IMAGES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota limits gracefully
  }
}

export function getTicketImagePreview(ticketId: string, ticketCode?: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const map = readStoredImageMap();
  const entry = map[ticketId] || (ticketCode ? map[ticketCode] : undefined);
  if (!entry) return undefined;
  return typeof entry === 'string' ? entry : entry.imageUrl;
}

export function hydrateTicketsWithImages(tickets: CivicTicket[]): CivicTicket[] {
  if (typeof window === 'undefined') return tickets;
  const map = readStoredImageMap();
  return tickets.map((t) => {
    const entry = map[t.id] || map[t.ticketCode];
    if (!entry) return t;
    if (typeof entry === 'string') {
      return t.imageUrl ? t : { ...t, imageUrl: entry };
    }
    return {
      ...t,
      imageUrl: t.imageUrl || entry.imageUrl,
      imageMeta: t.imageMeta || entry.imageMeta,
      location: t.location || entry.location,
      locationUrl: t.locationUrl || entry.locationUrl,
    };
  });
}
