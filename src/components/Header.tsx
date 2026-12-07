import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppView } from '../types/styliq';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  savedCount: number;
  onboardingCompleted: boolean;
}

const NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: 'style', label: 'Style Me' },
  { view: 'color_match', label: 'Color Match' },
  { view: 'groom', label: 'Groom Me' },
  { view: 'wardrobe', label: 'Wardrobe' },
  { view: 'shop', label: 'Shop Smart' },
  { view: 'saved', label: 'Saved' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  savedCount,
  onboardingCompleted,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F7F5]/95 backdrop-blur-sm border-b border-[#E2E2DC]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="font-display text-2xl font-semibold tracking-[0.16em] text-[#141413] hover:text-[#1B3A4B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          STYLIQ
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.view;
            const label =
              item.view === 'saved' && savedCount > 0 ? `${item.label} (${savedCount})` : item.label;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#141413] font-semibold'
                    : 'text-[#52524E] hover:text-[#141413] font-medium'
                }`}
              >
                {label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[1px] h-[1.5px] bg-[#1B3A4B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (plus mobile menu toggle on small screens) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('discover')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            {onboardingCompleted ? 'My Profile' : 'Start Profile'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#141413] hover:bg-[#EFEFEB] rounded-sm transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E2DC] bg-[#FFFFFF] px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#EFEFEB]">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleNav(item.view)}
                  className={`py-3 text-left text-sm flex items-center justify-between min-h-[44px] cursor-pointer ${
                    active ? 'text-[#1B3A4B] font-semibold' : 'text-[#141413]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.view === 'saved' && savedCount > 0 && (
                    <span className="font-mono text-xs text-[#52524E] tabular-nums">{savedCount}</span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('discover')}
              className="py-3 text-left text-sm font-medium text-[#141413] min-h-[44px] cursor-pointer"
            >
              {onboardingCompleted ? 'My Profile' : 'Discover Me (Profile)'}
            </button>
            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="py-3 text-left text-sm text-[#52524E] min-h-[44px] cursor-pointer"
            >
              Privacy & Data Export
            </button>
            <button
              type="button"
              onClick={() => handleNav('privacy_policy')}
              className="py-3 text-left text-sm text-[#52524E] min-h-[44px] cursor-pointer"
            >
              Privacy Policy (DPDP Act 2023)
            </button>
            <button
              type="button"
              onClick={() => handleNav('plan')}
              className="py-3 text-left text-sm text-[#52524E] min-h-[44px] cursor-pointer"
            >
              Phase 0 Build Plan
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
