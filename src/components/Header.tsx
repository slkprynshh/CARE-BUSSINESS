import React, { useState } from 'react';
import {
  Heart,
  Menu,
  Palette,
  Scissors,
  Shirt,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AppView } from '../types/styliq';
import { KineticMarquee } from './KineticMarquee';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  savedCount: number;
  onboardingCompleted: boolean;
}

const CENTER_NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: 'style', label: 'Style Me' },
  { view: 'groom', label: 'Groom Me' },
  { view: 'color_match', label: 'Color Match' },
  { view: 'wardrobe', label: 'Wardrobe' },
];

const MOBILE_BOTTOM_TABS: Array<{
  view: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  highlighted?: boolean;
}> = [
  { view: 'style', label: 'Style Me', icon: Sparkles },
  { view: 'groom', label: 'Groom Me', icon: Scissors },
  { view: 'shop', label: 'Shop Smart', icon: ShoppingBag, highlighted: true },
  { view: 'color_match', label: 'Color Match', icon: Palette },
  { view: 'wardrobe', label: 'Wardrobe', icon: Shirt },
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
    <>
      <div className="sticky top-0 z-40">
        <KineticMarquee />
        <header className="bg-white/85 text-[#09090B] border-b border-[#E2E8F0] backdrop-blur-md">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            {/* Left: Crisp Display Wordmark */}
            <button
              type="button"
              onClick={() => handleNav('landing')}
              className="font-display text-xl font-extrabold tracking-[0.18em] uppercase text-[#09090B] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              STYLIQ
            </button>

            {/* Desktop Center: Style Me · Groom Me · Color Match · Wardrobe */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-xs font-medium tracking-wide"
            >
              {CENTER_NAV_ITEMS.map((item) => {
                const active = activeView === item.view;
                return (
                  <button
                    key={item.view}
                    type="button"
                    onClick={() => handleNav(item.view)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#2563EB] font-semibold'
                        : 'text-[#09090B] hover:text-[#2563EB]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#2563EB] rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right: Electric Sapphire Shop Smart Pill + Heart Saved + Profile */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('shop')}
                aria-current={activeView === 'shop' ? 'page' : undefined}
                className={`hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer active:scale-95 whitespace-nowrap ${
                  activeView === 'shop'
                    ? 'bg-[#1D4ED8] text-white shadow-[0_8px_20px_-6px_rgba(37,99,235,0.45)]'
                    : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] hover:shadow-[0_8px_20px_-6px_rgba(37,99,235,0.45)]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Shop Smart</span>
              </button>

              {/* Saved Heart Icon + Count Badge (Desktop + Mobile Top-Right) */}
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
                onClick={() => handleNav('discover')}
                aria-label={onboardingCompleted ? 'My Profile' : 'Start Profile'}
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  activeView === 'discover'
                    ? 'border-[#2563EB] text-[#2563EB] bg-[#F4F6FA]'
                    : 'border-[#E2E8F0] text-[#09090B] bg-white hover:border-[#2563EB]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>{onboardingCompleted ? 'Profile' : 'Start'}</span>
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
                  onClick={() => handleNav('discover')}
                  className="py-3 text-left text-sm font-semibold min-h-[44px] cursor-pointer"
                >
                  {onboardingCompleted ? 'My Profile' : 'Discover Me (Start Profile)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('saved')}
                  className="py-3 text-left text-sm flex items-center justify-between min-h-[44px] cursor-pointer"
                >
                  <span>Saved Looks</span>
                  {savedCount > 0 && (
                    <span className="font-mono text-xs text-[#2563EB] font-semibold tabular-nums">
                      {savedCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('settings')}
                  className="py-3 text-left text-sm text-[#525866] min-h-[44px] cursor-pointer"
                >
                  Privacy & Data Export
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

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] px-1.5 py-1.5"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {MOBILE_BOTTOM_TABS.map((tab) => {
            const active = activeView === tab.view;
            const Icon = tab.icon;

            if (tab.highlighted) {
              return (
                <button
                  key={tab.view}
                  type="button"
                  onClick={() => handleNav(tab.view)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer active:scale-95 min-h-[48px] ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-[0_6px_16px_-4px_rgba(37,99,235,0.45)]'
                      : 'bg-[#2563EB] text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-semibold mt-0.5 leading-none">
                    {tab.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={tab.view}
                type="button"
                onClick={() => handleNav(tab.view)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors cursor-pointer min-h-[48px] ${
                  active ? 'text-[#2563EB]' : 'text-[#525866] hover:text-[#09090B]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-medium mt-1 leading-none truncate max-w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
