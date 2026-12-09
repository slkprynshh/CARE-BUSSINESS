import React from 'react';

interface KineticMarqueeProps {
  items?: string[];
}

const DEFAULT_ITEMS = [
  'FACE & FIT INTELLIGENCE',
  'GROOMING + WARDROBE SYNC',
  'LIVE BUDGET SHOPPING ≤ ₹3,500',
  'ZERO BODY OR FACE SCORES',
  'ADULTS 18+ · INDIA & GLOBAL',
];

export const KineticMarquee: React.FC<KineticMarqueeProps> = ({ items = DEFAULT_ITEMS }) => {
  const ticker = `${items.join(' · ')} · `;
  return (
    <div className="bg-[#F4F6FA] text-[#09090B] border-b border-[#E2E8F0] h-7 overflow-hidden flex items-center select-none">
      <div className="animate-styliq-marquee text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap">
        <span className="mx-6">{ticker}</span>
        <span className="mx-6" aria-hidden="true">
          {ticker}
        </span>
      </div>
    </div>
  );
};
