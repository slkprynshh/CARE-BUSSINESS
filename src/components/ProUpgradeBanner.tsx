import React, { useState } from 'react';
import { Check, Crown, Sparkles, X } from 'lucide-react';
import { trackBetaEvent } from '../lib/analytics';

interface ProUpgradeBannerProps {
  closetCount: number;
  freeClosetCap?: number;
}

const BETA_WTP_TIERS = [
  { id: 'in_99', label: 'India · ₹99 / mo' },
  { id: 'in_199', label: 'India · ₹199 / mo' },
  { id: 'intl_299', label: 'Global · $2.99 / mo' },
  { id: 'intl_499', label: 'Global · $4.99 / mo' },
];

export const ProUpgradeBanner: React.FC<ProUpgradeBannerProps> = ({
  closetCount,
  freeClosetCap = 15,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [selectedWtp, setSelectedWtp] = useState<string | null>(null);

  return (
    <>
      <div className="bg-[#F4F6FA] border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2563EB]/10 text-[#2563EB] text-[10px] font-bold uppercase tracking-wider">
              <Crown className="w-3 h-3" /> STYLIQ Pro
            </span>
            <span className="text-xs font-mono text-[#525866] tabular-nums">
              Free Closet: {closetCount}/{freeClosetCap} items
            </span>
          </div>
          <p className="text-sm font-bold text-[#09090B]">
            Unlock Unlimited Closet, Occasion Styling &amp; Seasonal Capsule Planner
          </p>
          <p className="text-xs text-[#525866]">
            Daily casual looks, grooming sync, and Color IQ stay free forever. Pro is ₹149/mo or ₹999/yr.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-5 py-2.5 rounded-full bg-[#09090B] text-white hover:bg-[#2563EB] text-xs font-semibold transition-colors cursor-pointer shrink-0 self-start md:self-auto"
        >
          Compare Free vs. Pro →
        </button>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pro-upgrade-title"
          className="fixed inset-0 z-50 bg-[#09090B]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  <Sparkles className="w-3.5 h-3.5" /> Hybrid Value Model
                </span>
                <h3 id="pro-upgrade-title" className="font-display text-2xl font-bold text-[#09090B] mt-1">
                  STYLIQ Free vs. STYLIQ Pro
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close upgrade modal"
                className="p-2 rounded-full bg-[#F4F6FA] text-[#09090B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="inline-flex p-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  billing === 'monthly' ? 'bg-[#2563EB] text-white' : 'text-[#525866]'
                }`}
              >
                Monthly · ₹149/mo
              </button>
              <button
                type="button"
                onClick={() => setBilling('annual')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  billing === 'annual' ? 'bg-[#2563EB] text-white' : 'text-[#525866]'
                }`}
              >
                Annual · ₹999/yr (Save 44%)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl border border-[#E2E8F0] bg-[#F4F6FA] space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#525866]">Free Tier</p>
                <p className="text-2xl font-extrabold text-[#09090B]">₹0</p>
                <ul className="space-y-2 text-xs text-[#09090B]">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Daily casual outfit + grooming sync
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Visual Color IQ calibration
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Up to {freeClosetCap} Closet items
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Standard Shop Smart deep links
                  </li>
                </ul>
              </div>

              <div className="p-5 rounded-2xl border border-[#2563EB] bg-white space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">STYLIQ Pro</p>
                <p className="text-2xl font-extrabold text-[#09090B]">
                  {billing === 'monthly' ? '₹149 / mo' : '₹999 / yr'}
                </p>
                <ul className="space-y-2 text-xs text-[#09090B]">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#2563EB]" /> Unlimited Closet digitization
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#2563EB]" /> Occasion Styling (Date, Wedding, Interview)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#2563EB]" /> Seasonal Capsule Planner
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#2563EB]" /> Price-drop alerts on saved items
                  </li>
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4F6FA] border border-[#E2E8F0] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#09090B]">
                  Beta Pricing Experiment (Optional)
                </p>
                <span className="text-[11px] text-[#525866]">
                  Which tier feels fair after free beta?
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {BETA_WTP_TIERS.map((tier) => {
                  const active = selectedWtp === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        setSelectedWtp(tier.id);
                        trackBetaEvent('beta_wtp_selected', tier.id);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white text-[#09090B] border-[#E2E8F0] hover:border-[#2563EB]'
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
              {selectedWtp && (
                <p className="text-[11px] text-[#16A34A] font-medium">
                  Thanks — recorded your pricing preference locally (no payment collected).
                </p>
              )}
            </div>

            <p className="text-[11px] text-[#525866]">
              Early-access preview pricing hypothesis (testing ₹99/₹199 India &amp; $2.99/$4.99 Global) — no charges are processed in this beta preview.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
