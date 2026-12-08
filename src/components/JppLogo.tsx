import { useState } from 'react';
import { ASSET_IMAGES } from '../config/defaults';

interface JppLogoProps {
  compact?: boolean;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light';
}

export function JppLogo({
  compact = false,
  showWordmark = true,
  size = 'md',
  tone = 'auto',
}: JppLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const boxSize = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const wordmarkColor = tone === 'light' ? 'text-white' : 'text-[var(--text-primary)]';
  const emblemBorder =
    tone === 'light' ? 'border-slate-600' : 'border-[var(--accent-royal)]/50';

  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      <span
        className={`${boxSize} shrink-0 rounded-full overflow-hidden border ${emblemBorder} bg-[var(--logo-bg)] shadow-[var(--shadow-card)] inline-flex items-center justify-center`}
      >
        {!imgFailed ? (
          <img
            src={ASSET_IMAGES.brandEmblem}
            alt="John Peter Pelumi portrait mark"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-[46%_18%] origin-[46%_16%] scale-[2.1]"
          />
        ) : (
          <span className="font-display text-xs font-bold tracking-wider text-[var(--logo-fg)]">
            JP
          </span>
        )}
      </span>
      {showWordmark && !compact && (
        <span
          className={`font-display text-lg md:text-xl font-bold tracking-tight ${wordmarkColor} whitespace-nowrap shrink-0`}
        >
          John Peter Pelumi
        </span>
      )}
    </span>
  );
}
