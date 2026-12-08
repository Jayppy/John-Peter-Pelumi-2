import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { sanitizeExternalUrl } from '../services/urlUtils';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  aspectClass?: string;
  priority?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  aspectClass = '',
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeExternalUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] p-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-6 h-6 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs max-w-[20ch] leading-snug">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      onError={() => setFailed(true)}
      className={`${aspectClass} ${className}`}
    />
  );
}
