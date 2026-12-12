import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Heart,
  Menu,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { AppView } from '../types/styliq';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  savedCount: number;
  onboardingCompleted: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  savedCount,
  onboardingCompleted,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView, hashId?: string) => {
    onNavigate(view);
    setMobileOpen(false);
    if (hashId) {
      window.setTimeout(() => {
        document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <div className="sticky top-0 z-40">
        {/* Static Single-Line Micro-Trust Bar (No Scrolling Ticker) */}
        <div className="bg-[#F4F6FA] text-[#525866] border-b border-[#E2E8F0] h-7 px-4 flex items-center justify-center text-[11px] font-medium tracking-wide">
          Zero Body Scores · DPDP Compliant · Built for India 18+
        </div>

        <header className="bg-white/90 text-[#09090B] border-b border-[#E2E8F0] backdrop-blur-md">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            {/* Left: Wordmark */}
            <button
              type="button"
              onClick={() => handleNav('landing')}
              className="font-display text-xl font-extrabold tracking-[0.18em] uppercase text-[#09090B] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              STYLIQ
            </button>

            {/* Desktop Center: 3 Clean Links (How It Works · Shop Smart · Closet) */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-8 text-xs font-medium tracking-wide"
            >
              <button
                type="button"
                onClick={() => handleNav('landing', 'how-it-works')}
                className="py-1 text-[#09090B] hover:text-[#2563EB] transition-colors whitespace-nowrap cursor-pointer"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => handleNav('shop')}
                aria-current={activeView === 'shop' ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'shop'
                    ? 'text-[#2563EB] font-semibold'
                    : 'text-[#09090B] hover:text-[#2563EB]'
                }`}
              >
                Shop Smart
                {activeView === 'shop' && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#2563EB] rounded-full"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleNav('wardrobe')}
                aria-current={activeView === 'wardrobe' ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'wardrobe'
                    ? 'text-[#2563EB] font-semibold'
                    : 'text-[#09090B] hover:text-[#2563EB]'
                }`}
              >
                Closet
                {activeView === 'wardrobe' && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#2563EB] rounded-full"
                  />
                )}
              </button>
            </nav>

            {/* Right: Saved Heart + Primary CTA [Get Your Daily Look ->] */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('saved')}
                aria-label={`Saved looks (${savedCount})`}
                aria-current={activeView === 'saved' ? 'page' : undefined}
                className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer ${
                  activeView === 'saved'
                    ? 'border-[#2563EB] text-[#2563EB] bg-[#F4F6FA]'
                    : 'border-[#E2E8F0] text-[#09090B] bg-white hover:border-[#2563EB] hover:text-[#2563EB]'
                }`}
              >
                <Heart className="w-4 h-4" />
                {savedCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold font-mono tabular-nums flex items-center justify-center">
                    {savedCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('today')}
                aria-current={activeView === 'today' ? 'page' : undefined}
                className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] hover:shadow-[0_8px_20px_-6px_rgba(37,99,235,0.45)] text-xs font-semibold transition-all cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <span>Get Your Daily Look</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#09090B] hover:bg-[#F4F6FA] transition-colors cursor-pointer"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Overflow Drawer */}
          {mobileOpen && (
            <div className="md:hidden border-t border-[#E2E8F0] bg-white text-[#09090B] px-4 py-4">
              <nav aria-label="Account and settings navigation" className="flex flex-col divide-y divide-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => handleNav('today')}
                  className="py-3 text-left text-sm font-bold text-[#2563EB] min-h-[44px] cursor-pointer"
                >
                  Today’s Brief (Command Center)
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('discover')}
                  className="py-3 text-left text-sm font-semibold min-h-[44px] cursor-pointer"
                >
                  {onboardingCompleted ? 'My Profile' : 'Start Profile'}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('settings')}
                  className="py-3 text-left text-sm text-[#525866] min-h-[44px] cursor-pointer"
                >
                  Privacy &amp; Data Export
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('privacy_policy')}
                  className="py-3 text-left text-sm text-[#525866] min-h-[44px] cursor-pointer"
                >
                  Privacy Policy (DPDP Act 2023)
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('plan')}
                  className="py-3 text-left text-sm text-[#525866] min-h-[44px] cursor-pointer"
                >
                  Phase 0 Build Plan
                </button>
              </nav>
            </div>
          )}
        </header>
      </div>

      {/* Mobile Fixed 4-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] px-2 py-1.5"
      >
        <div className="grid grid-cols-4 items-center gap-1">
          {[
            { view: 'today' as AppView, label: 'Today', icon: Sparkles, primary: true },
            { view: 'shop' as AppView, label: 'Shop Smart', icon: ShoppingBag },
            { view: 'wardrobe' as AppView, label: 'Closet', icon: Shirt },
            { view: 'saved' as AppView, label: 'Saved', icon: Bookmark },
          ].map((tab) => {
            const active = activeView === tab.view;
            const Icon = tab.icon;
            if (tab.primary) {
              return (
                <button
                  key={tab.view}
                  type="button"
                  onClick={() => handleNav(tab.view)}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl min-h-[48px] cursor-pointer ${
                    active ? 'bg-[#1D4ED8] text-white' : 'bg-[#2563EB] text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-semibold mt-0.5 leading-none">{tab.label}</span>
                </button>
              );
            }
            return (
              <button
                key={tab.view}
                type="button"
                onClick={() => handleNav(tab.view)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl min-h-[48px] cursor-pointer ${
                  active ? 'text-[#2563EB]' : 'text-[#525866]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-medium mt-1 leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
