export const LG = {
  bg: '#FFFFFF',
  mist: '#F4F6FA',
  ink: '#09090B',
  slate: '#525866',
  border: '#E2E8F0',
  sapphire: '#2563EB',
  sapphireSoft: '#EFF6FF',
  green: '#16A34A',
  greenSoft: '#F0FDF4',
  red: '#B91C1C',
  redSoft: '#FEF2F2',
} as const;

export function isLightHex(hex: string): boolean {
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
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum >= 0.52;
}
