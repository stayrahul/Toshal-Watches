import { useState } from 'react';
import { Watch } from 'lucide-react';

interface WatchImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function WatchImage({ src, alt, className = '', fallbackTitle }: WatchImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#16161A] via-[#101013] to-[#09090B] text-[#A1A1AA] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Watch className="w-8 h-8 text-[#D4AF37]/60 mb-2" strokeWidth={1.25} />
        <span className="text-xs tracking-wide text-[#A1A1AA]/80 line-clamp-2">
          {fallbackTitle || alt}
        </span>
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
