import React from 'react';

function isLightSwatch(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);

  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance >= 0.52;
}

interface ColorSwatchProps {
  hex: string;
  label?: string;
  size?: 'xs' | 'sm' | 'md';
  shape?: 'circle' | 'tile';
  className?: string;
}

export const ColorSwatch: React.FC<ColorSwatchProps> = ({
  hex,
  label,
  size = 'sm',
  shape = 'circle',
  className = '',
}) => {
  const light = isLightSwatch(hex);
  const sizeClass =
    shape === 'tile'
      ? ''
      : size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'md'
      ? 'w-5 h-5'
      : 'w-4 h-4';
  const radiusClass = shape === 'tile' ? 'rounded-md' : 'rounded-full';

  return (
    <span
      title={label || hex}
      aria-label={label || hex}
      className={`inline-block shrink-0 ${radiusClass} ${sizeClass} ${
        light
          ? 'border border-slate-300 ring-1 ring-inset ring-black/5'
          : 'border border-slate-900/15'
      } ${className}`}
      style={{ backgroundColor: hex }}
    />
  );
};
