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
    <footer className="border-t border-[#E2E2DC] bg-[#FFFFFF] mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8 pb-8 border-b border-[#E2E2DC]">
          <div>
            <p className="font-display text-2xl font-semibold tracking-[0.14em] text-[#141413]">
              STYLIQ
            </p>
            <p className="mt-1.5 text-xs text-[#52524E]">
              Your style. Your identity. Your confidence.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-7 gap-y-2 text-xs text-[#52524E]">
            <button type="button" onClick={() => go('discover')} className="hover:text-[#141413] cursor-pointer">
              Profile
            </button>
            <button type="button" onClick={() => go('style')} className="hover:text-[#141413] cursor-pointer">
              Style Me
            </button>
            <button type="button" onClick={() => go('color_match')} className="hover:text-[#141413] cursor-pointer">
              Color Match
            </button>
            <button type="button" onClick={() => go('groom')} className="hover:text-[#141413] cursor-pointer">
              Groom Me
            </button>
            <button type="button" onClick={() => go('wardrobe')} className="hover:text-[#141413] cursor-pointer">
              Wardrobe
            </button>
            <button type="button" onClick={() => go('shop')} className="hover:text-[#141413] cursor-pointer">
              Shop Smart
            </button>
            <button type="button" onClick={() => go('saved')} className="hover:text-[#141413] cursor-pointer">
              Saved
            </button>
            <button type="button" onClick={() => go('settings')} className="hover:text-[#141413] cursor-pointer">
              Privacy & Data
            </button>
            <button type="button" onClick={() => go('privacy_policy')} className="hover:text-[#141413] cursor-pointer">
              Privacy Policy (DPDP)
            </button>
            <button type="button" onClick={() => go('plan')} className="hover:text-[#141413] cursor-pointer">
              Build Plan
            </button>
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6E6E68]">
          <p>
            © 2026 STYLIQ · Adults 18+ · DPDP Act 2023 consent · Zero photo storage · Prices shown
            are estimates
          </p>
          <p>External store prices verified on retailer site</p>
        </div>
      </div>
    </footer>
  );
};
