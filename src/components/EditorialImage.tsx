import React, { useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  paletteHexes?: string[];
  loading?: 'eager' | 'lazy';
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle = 'STYLIQ Editorial',
  fallbackSubtitle,
  paletteHexes = ['#F3F1EB', '#1B3A4B', '#343638'],
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#EFEFEB] text-[#141413] p-6 text-center select-none ${className}`}
      >
        <div className="flex items-center gap-2 mb-4" aria-hidden="true">
          {paletteHexes.slice(0, 4).map((hex, i) => (
            <span
              key={`${hex}-${i}`}
              className="w-5 h-5 border border-[#C9C9C0]"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <p className="font-display text-xl font-medium tracking-wide">{fallbackTitle}</p>
        {fallbackSubtitle && (
          <p className="text-xs text-[#52524E] mt-1 max-w-[22ch]">{fallbackSubtitle}</p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
