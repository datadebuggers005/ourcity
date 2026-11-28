import { useEffect } from 'react';
import { CivicImage } from './CivicImage';
import { Icon } from './Icon';

interface ImagePreviewModalProps {
  src: string | null;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}

export function ImagePreviewModal({ src, title, subtitle, onClose }: ImagePreviewModalProps) {
  useEffect(() => {
    if (!src) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Uploaded image preview'}
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#1a1c1e] text-white rounded-2xl overflow-hidden shadow-2xl border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-white/10">
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-white truncate">
              {title || 'Uploaded Photo Preview'}
            </h3>
            {subtitle && <p className="text-[11px] text-[#c4c6d4] truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            aria-label="Close image preview"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="bg-black flex items-center justify-center max-h-[75vh] overflow-hidden">
          <CivicImage
            src={src}
            alt={title || 'Uploaded hazard photo'}
            className="w-full max-h-[75vh] object-contain"
            fallbackIcon="photo"
          />
        </div>
      </div>
    </div>
  );
}
