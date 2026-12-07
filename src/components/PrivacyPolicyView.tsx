import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/catalog';

interface PrivacyPolicyViewProps {
  onBack: () => void;
  onOpenPrivacyControls: () => void;
}

export const PrivacyPolicyView: React.FC<PrivacyPolicyViewProps> = ({
  onBack,
  onOpenPrivacyControls,
}) => {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-top bg-no-repeat opacity-40"
        style={{ backgroundImage: `url(${EDITORIAL_IMAGES.sanctuary})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#F7F7F5]/40 via-[#F7F7F5]/82 to-[#F7F7F5]/96"
      />

      <div className="relative z-10 max-w-[920px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
        <div className="bg-[#F7F7F5]/92 backdrop-blur-md border border-[#E2E2DC] rounded-sm shadow-[0_12px_36px_rgba(20,20,19,0.05)] overflow-hidden">
          <header className="px-6 sm:px-10 pt-8 pb-6 border-b border-[#E2E2DC]">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52524E] hover:text-[#141413] mb-4 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <div className="flex items-center gap-2 text-xs text-[#1B3A4B] font-medium mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>India DPDP Act, 2023 · Notice Version 2026-dpdp-1.0</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
              Privacy Policy & Data Notice
            </h1>
            <p className="mt-2.5 text-sm text-[#52524E] max-w-[60ch] leading-relaxed">
              Plain-language notice explaining what personal data STYLIQ collects, how optional
              photos are handled with zero storage, and how to exercise your rights under India’s
              Digital Personal Data Protection (DPDP) Act, 2023.
            </p>
          </header>

          <div className="px-6 sm:px-10 divide-y divide-[#E2E2DC] text-sm text-[#52524E] leading-relaxed">
            <section className="py-7 space-y-2.5">
              <h2 className="font-sans text-base font-semibold text-[#141413]">
                01. Scope, Adults-Only Rule & Consent Standard
              </h2>
              <p>
                STYLIQ is designed strictly for adults aged <strong className="text-[#141413]">18 years and older</strong>.
                We do not knowingly collect or process personal data of minors. Every consent
                checkbox on STYLIQ is unbundled and requires your clear affirmative tick mark before
                the corresponding feature runs.
              </p>
              <p className="text-xs text-[#6E6E68]">
                Preview notice: This policy structures STYLIQ’s real technical data practices for
                DPDP Act 2023 readiness and is scheduled for formal Indian legal counsel review
                prior to commercial public launch.
              </p>
            </section>

            <section className="py-7 space-y-3">
              <h2 className="font-sans text-base font-semibold text-[#141413]">
                02. Itemized Data We Collect & Exact Purpose
              </h2>
              <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm divide-y divide-[#EFEFEB] text-xs">
                <div className="p-4">
                  <p className="font-semibold text-[#141413]">Style Profile & Optional Presentation Inputs</p>
                  <p className="mt-1">
                    Style archetypes, weather/climate, preferred/avoided colors, comfort boundaries,
                    budget cap, optional hair/density notes, optional build & proportions, and
                    optional face/skin-tone cues. Used strictly to generate wardrobe-first outfit
                    and non-medical grooming recommendations.
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-semibold text-[#141413]">Wardrobe, Saved Looks & Feedback</p>
                  <p className="mt-1">
                    Garments you add manually, bookmarked outfits, and thumbs-up/adjustment signals.
                    Stored locally on your device in this preview so you can reuse owned items first
                    and avoid duplicate purchases.
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-semibold text-[#141413]">Optional Uploaded Photo (Color Match Page)</p>
                  <p className="mt-1">
                    100% optional. Processed only if you actively tick the separate DPDP photo
                    consent box on the Color Match page.
                  </p>
                </div>
              </div>
            </section>

            <section className="py-7 space-y-2.5">
              <h2 className="font-sans text-base font-semibold text-[#141413]">
                03. Zero-Retention Photo Processing & Ethical Commitments
              </h2>
              <p>
                When you opt in to upload a photo on the <strong className="text-[#141413]">Color Match</strong> page:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>Your image is compressed in your browser and sent over HTTPS solely for one-time server-side color and undertone harmony analysis.</li>
                <li><strong className="text-[#141413]">Zero storage:</strong> STYLIQ never saves your photo to browser storage, server disks, databases, or telemetry logs. Image bytes are discarded immediately after your color palettes are returned.</li>
                <li><strong className="text-[#141413]">Zero appearance scoring or diagnosis:</strong> We strictly prohibit attractiveness scores, body/face rankings, ethnicity/health inference, skin-lightening advice, cosmetic procedure pressure, and medical or dermatological diagnoses.</li>
              </ul>
            </section>

            <section className="py-7 space-y-2.5">
              <h2 className="font-sans text-base font-semibold text-[#141413]">
                04. Server-Side AI Processing & External Marketplaces
              </h2>
              <p>
                When you explicitly consent to AI Outfit Curation or Cross-Store Product Discovery,
                STYLIQ sends only anonymized styling attributes (never your name, email address, or
                photos) to our server-side Gemini API route.
              </p>
              <p>
                External retailer links (such as <strong className="text-[#141413]">Flipkart, Amazon, Meesho, Myntra, and AJIO</strong>)
                open on those third-party websites, which operate under their own privacy policies.
                All in-app prices are clearly marked estimates; live pricing and availability are
                always verified on the retailer’s site, and future partner links will carry clear
                affiliate disclosures.
              </p>
            </section>

            <section className="py-7 space-y-3">
              <h2 className="font-sans text-base font-semibold text-[#141413]">
                05. Your Rights Under India’s DPDP Act, 2023
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li><strong className="text-[#141413]">Right to Access & Portability:</strong> Download a complete JSON copy of your saved profile, wardrobe, consents, and saved looks anytime.</li>
                <li><strong className="text-[#141413]">Right to Correction:</strong> Edit or clear any optional profile field directly in Discover Me.</li>
                <li><strong className="text-[#141413]">Right to Withdraw Consent:</strong> Uncheck any permission in one click inside Privacy & Data with the same ease as granting it.</li>
                <li><strong className="text-[#141413]">Right to Erasure:</strong> Permanently erase all saved local data in one click inside Privacy & Data.</li>
                <li><strong className="text-[#141413]">Grievance Redressal:</strong> Privacy queries or data-rights requests for the STYLIQ founder preview can be routed through the published Grievance Contact channel prior to commercial launch.</li>
              </ul>
            </section>

            <section className="py-7 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#6E6E68]">
                Manage active consent tick marks, export your JSON archive, or erase all data.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 text-xs font-medium border border-[#C9C9C0] bg-[#FFFFFF] text-[#141413] rounded-sm hover:border-[#141413] cursor-pointer"
                >
                  Return
                </button>
                <button
                  type="button"
                  onClick={onOpenPrivacyControls}
                  className="px-4 py-2 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer"
                >
                  Open Privacy & Data Controls
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
