import { useState } from 'react';
import { Icon } from './Icon';

interface CivicImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackLabel?: string;
}

export function CivicImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'location_city',
  fallbackLabel,
}: CivicImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#dae2ff] via-[#eeeef0] to-[#ffdbcb] text-[#003b95] ${className}`}
      >
        <Icon name={fallbackIcon} className="text-[24px] opacity-80" />
        {fallbackLabel && (
          <span className="mt-1 px-2 text-center text-[11px] font-semibold text-[#002768] line-clamp-1">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
