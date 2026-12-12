import React from 'react';
import { AppView } from '../types/styliq';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const go = (view: AppView) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#E2E8F0]">
          <div className="md:col-span-4">
            <p className="font-display text-2xl font-bold tracking-[0.14em] text-[#09090B]">
              STYLIQ
            </p>
            <p className="mt-1.5 text-xs text-[#525866]">
              Your style. Your identity. Your confidence.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
              Inside Today’s Brief
            </p>
            <div className="flex flex-col items-start gap-1.5 text-xs text-[#525866]">
              <button type="button" onClick={() => go('today')} className="hover:text-[#09090B] cursor-pointer">
                Fit Lab (Outfit Engine)
              </button>
              <button type="button" onClick={() => go('today')} className="hover:text-[#09090B] cursor-pointer">
                Color IQ (Palette Sync)
              </button>
              <button type="button" onClick={() => go('today')} className="hover:text-[#09090B] cursor-pointer">
                Groom Lab (2-Min Routine)
              </button>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
              Workspace &amp; Privacy
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#525866]">
              <button type="button" onClick={() => go('wardrobe')} className="hover:text-[#09090B] cursor-pointer">
                Closet
              </button>
              <button type="button" onClick={() => go('shop')} className="hover:text-[#09090B] cursor-pointer">
                Shop Smart
              </button>
              <button type="button" onClick={() => go('saved')} className="hover:text-[#09090B] cursor-pointer">
                Saved
              </button>
              <button type="button" onClick={() => go('discover')} className="hover:text-[#09090B] cursor-pointer">
                Profile
              </button>
              <button type="button" onClick={() => go('settings')} className="hover:text-[#09090B] cursor-pointer">
                Privacy &amp; Data
              </button>
              <button type="button" onClick={() => go('privacy_policy')} className="hover:text-[#09090B] cursor-pointer">
                Privacy Policy (DPDP)
              </button>
              <button type="button" onClick={() => go('login')} className="hover:text-[#09090B] cursor-pointer">
                Sign in
              </button>
              <button type="button" onClick={() => go('plan')} className="hover:text-[#09090B] cursor-pointer">
                Build Plan
              </button>
            </div>
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#525866]">
          <p>
            © 2026 STYLIQ · Adults 18+ · Zero Body Scores · DPDP Act 2023 · Zero photo storage
          </p>
          <p>Live stock &amp; final checkout price verified directly on partner store</p>
        </div>
      </div>
    </footer>
  );
};
