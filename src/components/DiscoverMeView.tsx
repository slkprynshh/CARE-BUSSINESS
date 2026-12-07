import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import {
  BODY_BUILD_OPTIONS,
  CLIMATE_OPTIONS,
  COLOR_PALETTE_OPTIONS,
  COMFORT_BOUNDARY_OPTIONS,
  EDITORIAL_IMAGES,
  MONK_SKIN_TONES,
  SILHOUETTE_BALANCE_OPTIONS,
  SKIN_SENSITIVITY_OPTIONS,
  STYLE_ARCHETYPE_OPTIONS,
} from '../data/catalog';
import { formatMoney } from '../lib/storage';
import {
  ClimateZone,
  ConsentRecord,
  CurrencyCode,
  EyewearPref,
  FaceShape,
  FacialHairPref,
  FitPreference,
  HairDensityCategory,
  HairLengthPref,
  HairType,
  HeightBracket,
  MonkSkinTone,
  PresentationStyle,
  SkinSensitivity,
  SkinType,
  SkinUndertone,
  StyleArchetype,
  StyleProfile,
  SunResponseType,
  TorsoLegBalance,
  UnitSystem,
} from '../types/styliq';

interface DiscoverMeViewProps {
  profile: StyleProfile;
  consents: ConsentRecord[];
  onSaveProfile: (next: StyleProfile) => void;
  onUpdateConsent: (consentType: ConsentRecord['consentType'], granted: boolean) => void;
  onProceedToStyle: () => void;
  onOpenPrivacyPolicy: () => void;
  onOpenColorMatch: () => void;
}

const PRESENTATIONS: Array<{ id: PresentationStyle; label: string }> = [
  { id: 'menswear', label: 'Menswear' },
  { id: 'womenswear', label: 'Womenswear' },
  { id: 'androgynous', label: 'Androgynous' },
  { id: 'fluid', label: 'Mix both' },
];

const FITS: Array<{ id: FitPreference; label: string }> = [
  { id: 'slim', label: 'Slim' },
  { id: 'tailored', label: 'Tailored' },
  { id: 'relaxed', label: 'Relaxed' },
  { id: 'oversized', label: 'Oversized' },
];

export const DiscoverMeView: React.FC<DiscoverMeViewProps> = ({
  profile,
  consents,
  onSaveProfile,
  onUpdateConsent,
  onProceedToStyle,
  onOpenPrivacyPolicy,
  onOpenColorMatch,
}) => {
  const [draft, setDraft] = useState<StyleProfile>(profile);
  const [savedBanner, setSavedBanner] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [buildOpen, setBuildOpen] = useState<boolean>(
    () =>
      Boolean(
        (profile.bodyBuild && profile.bodyBuild !== 'prefer_not_to_say') ||
          (profile.silhouetteBalance && profile.silhouetteBalance !== 'prefer_not_to_say') ||
          (profile.torsoLegBalance && profile.torsoLegBalance !== 'prefer_not_to_say') ||
          (profile.heightBracket && profile.heightBracket !== 'prefer_not_to_say')
      )
  );

  const buildSummary = [
    BODY_BUILD_OPTIONS.find((b) => b.id === draft.bodyBuild)?.label,
    SILHOUETTE_BALANCE_OPTIONS.find((s) => s.id === draft.silhouetteBalance)?.label,
    draft.torsoLegBalance === 'longer_torso'
      ? 'Longer torso'
      : draft.torsoLegBalance === 'longer_legs'
      ? 'Longer legs'
      : draft.torsoLegBalance === 'balanced'
      ? 'Balanced torso/legs'
      : undefined,
    draft.heightBracket === 'petite_shorter'
      ? 'Petite / Shorter'
      : draft.heightBracket === 'average'
      ? 'Average height'
      : draft.heightBracket === 'tall'
      ? 'Tall'
      : undefined,
  ].filter(Boolean);

  const adultConsent = consents.find((c) => c.consentType === 'adult_18_plus')?.granted ?? false;
  const termsConsent = consents.find((c) => c.consentType === 'terms_privacy')?.granted ?? false;

  const toggleArchetype = (id: StyleArchetype) => {
    setDraft((prev) => {
      const exists = prev.styleArchetypes.includes(id);
      if (exists && prev.styleArchetypes.length === 1) return prev;
      return {
        ...prev,
        styleArchetypes: exists
          ? prev.styleArchetypes.filter((x) => x !== id)
          : [...prev.styleArchetypes, id],
      };
    });
    setSavedBanner(false);
  };

  const toggleFit = (id: FitPreference) => {
    setDraft((prev) => {
      const exists = prev.preferredFits.includes(id);
      if (exists && prev.preferredFits.length === 1) return prev;
      return {
        ...prev,
        preferredFits: exists
          ? prev.preferredFits.filter((x) => x !== id)
          : [...prev.preferredFits, id],
      };
    });
    setSavedBanner(false);
  };

  const toggleBoundary = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      comfortBoundaries: prev.comfortBoundaries.includes(id)
        ? prev.comfortBoundaries.filter((x) => x !== id)
        : [...prev.comfortBoundaries, id],
    }));
    setSavedBanner(false);
  };

  const toggleSensitivity = (id: SkinSensitivity) => {
    setDraft((prev) => {
      const current = prev.skinSensitivities ?? [];
      return {
        ...prev,
        skinSensitivities: current.includes(id)
          ? current.filter((x) => x !== id)
          : [...current, id],
      };
    });
    setSavedBanner(false);
  };

  const cycleColor = (name: string) => {
    setDraft((prev) => {
      const isPref = prev.preferredColors.includes(name);
      const isAvoid = prev.avoidColors.includes(name);
      if (!isPref && !isAvoid) {
        return { ...prev, preferredColors: [...prev.preferredColors, name] };
      }
      if (isPref) {
        return {
          ...prev,
          preferredColors: prev.preferredColors.filter((c) => c !== name),
          avoidColors: [...prev.avoidColors, name],
        };
      }
      return {
        ...prev,
        avoidColors: prev.avoidColors.filter((c) => c !== name),
      };
    });
    setSavedBanner(false);
  };

  const handleSave = (andGo = false) => {
    if (!adultConsent || !termsConsent) {
      setValidationError(
        'Please tick both required checkboxes (18+ confirmation and DPDP Act 2023 Privacy Policy) below.'
      );
      return;
    }
    setValidationError('');
    const next: StyleProfile = {
      ...draft,
      displayName: draft.displayName.trim() || 'Guest',
      isAdultConfirmed: true,
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };
    onSaveProfile(next);
    setSavedBanner(true);
    if (andGo) onProceedToStyle();
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      {/* Ambient private sanctuary backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-top bg-no-repeat opacity-45"
        style={{ backgroundImage: `url(${EDITORIAL_IMAGES.sanctuary})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#F7F7F5]/35 via-[#F7F7F5]/75 to-[#F7F7F5]/95"
      />

      <div className="relative z-10 max-w-[960px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
        <div className="bg-[#F7F7F5]/90 backdrop-blur-md border border-[#E2E2DC] rounded-sm shadow-[0_12px_36px_rgba(20,20,19,0.05)] overflow-hidden">
          <header className="relative px-6 sm:px-10 pt-10 pb-8 border-b border-[#E2E2DC] overflow-hidden">
            <img
              src={EDITORIAL_IMAGES.sanctuary}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F7F7F5]/95 via-[#F7F7F5]/82 to-[#F7F7F5]/45"
            />
            <div className="relative z-10">
              <p className="text-xs text-[#52524E] mb-1.5">
                Discover Me · Private to your device · No photos required
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
                Your style profile
              </h1>
              <p className="mt-2 text-sm text-[#52524E]">
                Share only what feels comfortable—skip anything optional and edit anytime.
              </p>
            </div>
          </header>

          <div className="px-6 sm:px-10 pb-8">
            <div className="divide-y divide-[#E2E2DC]">
        {/* 01. Style Direction */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">01. Style Direction</h2>
          </div>
          <div className="md:col-span-8 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESENTATIONS.map((p) => {
                const active = draft.presentation === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setDraft({ ...draft, presentation: p.id });
                      setSavedBanner(false);
                    }}
                    className={`px-3 py-2.5 text-xs font-medium rounded-sm border transition-colors min-h-[42px] whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1B3A4B] text-white border-[#1B3A4B]'
                        : 'bg-[#FFFFFF] text-[#141413] border-[#C9C9C0] hover:border-[#141413]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STYLE_ARCHETYPE_OPTIONS.map((opt) => {
                const active = draft.styleArchetypes.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleArchetype(opt.id)}
                    className={`p-3 text-left rounded-sm border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] border-[#1B3A4B] ring-1 ring-[#1B3A4B]'
                        : 'bg-[#FFFFFF] border-[#E2E2DC] hover:border-[#C9C9C0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#141413]">{opt.label}</span>
                      {active && <Check className="w-4 h-4 text-[#1B3A4B]" />}
                    </div>
                    <p className="text-xs text-[#52524E] mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 02. Weather, Fit & Comfort */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">02. Weather & Fit</h2>
          </div>
          <div className="md:col-span-8 space-y-5">
            <div>
              <label htmlFor="prof-climate" className="block text-xs font-medium text-[#141413] mb-1.5">
                Typical weather
              </label>
              <select
                id="prof-climate"
                value={draft.climateZone}
                onChange={(e) => {
                  setDraft({ ...draft, climateZone: e.target.value as ClimateZone });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              >
                {CLIMATE_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-medium text-[#141413] mb-2">Preferred fit</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FITS.map((f) => {
                  const active = draft.preferredFits.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleFit(f.id)}
                      className={`px-3 py-2.5 text-xs font-medium rounded-sm border transition-colors min-h-[42px] cursor-pointer ${
                        active
                          ? 'bg-[#1B3A4B] text-white border-[#1B3A4B]'
                          : 'bg-[#FFFFFF] text-[#141413] border-[#E2E2DC] hover:border-[#C9C9C0]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#141413] mb-2">Comfort preferences</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {COMFORT_BOUNDARY_OPTIONS.map((b) => {
                  const checked = draft.comfortBoundaries.includes(b.id);
                  return (
                    <label
                      key={b.id}
                      className="flex items-center gap-2.5 p-2.5 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm cursor-pointer hover:border-[#C9C9C0]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBoundary(b.id)}
                        className="w-4 h-4 accent-[#1B3A4B]"
                      />
                      <span className="text-xs text-[#141413]">{b.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 03. Colors */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">03. Colors</h2>
            <p className="text-xs text-[#6E6E68] mt-1">Tap to prefer, avoid, or reset.</p>
          </div>
          <div className="md:col-span-8">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {COLOR_PALETTE_OPTIONS.map((c) => {
                const isPref = draft.preferredColors.includes(c.name);
                const isAvoid = draft.avoidColors.includes(c.name);
                const statusText = isPref ? 'Prefer' : isAvoid ? 'Avoid' : 'Any';
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => cycleColor(c.name)}
                    className={`flex items-center gap-2 p-2 rounded-sm border text-left transition-colors cursor-pointer ${
                      isPref
                        ? 'border-[#1E5631] bg-[#FFFFFF]'
                        : isAvoid
                        ? 'border-[#8B2635] bg-[#FFFFFF] opacity-75'
                        : 'border-[#E2E2DC] bg-[#FFFFFF] hover:border-[#C9C9C0]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 shrink-0 border border-[#C9C9C0] rounded-xs"
                      style={{ backgroundColor: c.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#141413] truncate">{c.name}</p>
                      <p
                        className={`text-[11px] ${
                          isPref
                            ? 'text-[#1E5631]'
                            : isAvoid
                            ? 'text-[#8B2635]'
                            : 'text-[#6E6E68]'
                        }`}
                      >
                        {statusText}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 04. Optional Fit & Hair */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">
              04. Hair & Fit Notes
            </h2>
            <p className="text-xs text-[#6E6E68] mt-1">All optional.</p>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-hair-density" className="block text-xs font-medium text-[#141413] mb-1.5">
                Hairline & density
              </label>
              <select
                id="prof-hair-density"
                value={draft.hairDensity ?? 'prefer_not_to_say'}
                onChange={(e) => {
                  const nextDensity = e.target.value as HairDensityCategory;
                  setDraft((prev) => ({
                    ...prev,
                    hairDensity: nextDensity,
                    ...(nextDensity === 'clean_shaved_bald'
                      ? { hairType: 'not_applicable_bald', hairLength: 'shaved_bald' }
                      : {}),
                  }));
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="full_thick">Full / Thick</option>
                <option value="medium_normal">Medium / Average</option>
                <option value="fine_low_volume">Fine / Low volume</option>
                <option value="receding_hairline">Receding hairline (temples)</option>
                <option value="crown_thinning">Thinning at crown</option>
                <option value="overall_thinning">Overall thinning</option>
                <option value="buzzed_closely_cropped">Buzzed / Very short</option>
                <option value="clean_shaved_bald">Clean-shaved / Bald</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-hair-length" className="block text-xs font-medium text-[#141413] mb-1.5">
                Hair length
              </label>
              <select
                id="prof-hair-length"
                value={draft.hairLength ?? 'prefer_not_to_say'}
                onChange={(e) => {
                  setDraft({ ...draft, hairLength: e.target.value as HairLengthPref });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="shaved_bald">Shaved / Bald</option>
                <option value="buzz_very_short">Buzz / Very short</option>
                <option value="short">Short</option>
                <option value="medium">Medium</option>
                <option value="long">Long</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-hair" className="block text-xs font-medium text-[#141413] mb-1.5">
                Hair texture
              </label>
              <select
                id="prof-hair"
                value={draft.hairType}
                onChange={(e) => {
                  setDraft({ ...draft, hairType: e.target.value as HairType });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              >
                <option value="straight">Straight</option>
                <option value="wavy">Wavy</option>
                <option value="curly">Curly</option>
                <option value="coily">Coily</option>
                <option value="short_cropped">Short cropped</option>
                <option value="not_applicable_bald">None / Shaved head</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-beard" className="block text-xs font-medium text-[#141413] mb-1.5">
                Facial hair
              </label>
              <select
                id="prof-beard"
                value={draft.facialHairPref}
                onChange={(e) => {
                  setDraft({ ...draft, facialHairPref: e.target.value as FacialHairPref });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              >
                <option value="not_applicable">Not applicable</option>
                <option value="clean_shaven">Clean shaven</option>
                <option value="light_stubble">Light stubble</option>
                <option value="trimmed_beard">Trimmed beard</option>
                <option value="full_beard">Full beard</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-height" className="block text-xs font-medium text-[#141413] mb-1.5">
                Height in cm (optional)
              </label>
              <input
                id="prof-height"
                type="number"
                min={120}
                max={230}
                value={draft.heightCm ?? ''}
                onChange={(e) => {
                  const v = e.target.value ? Number(e.target.value) : undefined;
                  setDraft({ ...draft, heightCm: v });
                  setSavedBanner(false);
                }}
                placeholder="Skip"
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="prof-prop-note" className="block text-xs font-medium text-[#141413] mb-1.5">
                Fit note (optional)
              </label>
              <input
                id="prof-prop-note"
                type="text"
                maxLength={100}
                value={draft.proportionNote ?? ''}
                onChange={(e) => {
                  setDraft({ ...draft, proportionNote: e.target.value });
                  setSavedBanner(false);
                }}
                placeholder="e.g. Prefer high-rise"
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              />
            </div>
          </div>
        </section>

        {/* 05. Build & Proportions (Optional Collapsible) */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">
              05. Build & Proportions
            </h2>
            <p className="text-xs text-[#6E6E68] mt-1">
              All optional. Guides drape, rise, and balance.
            </p>
          </div>
          <div className="md:col-span-8">
            <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm">
              <button
                type="button"
                aria-expanded={buildOpen}
                onClick={() => setBuildOpen((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F7F7F5]/60 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#141413]">
                    {buildSummary.length > 0
                      ? buildSummary.join(' · ')
                      : 'Optional — add frame & proportion cues'}
                  </p>
                  {buildSummary.length === 0 && (
                    <p className="text-[11px] text-[#6E6E68] mt-0.5">
                      Skip anytime — used only for garment drape and rise tips.
                    </p>
                  )}
                </div>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#52524E] transition-transform ${
                    buildOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {buildOpen && (
                <div className="px-4 pb-5 pt-4 border-t border-[#EFEFEB] space-y-6">
                  {/* A. Overall Frame & Build */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-[#141413]">
                        Overall frame & build
                      </span>
                      {draft.bodyBuild && draft.bodyBuild !== 'prefer_not_to_say' && (
                        <button
                          type="button"
                          onClick={() => {
                            setDraft({ ...draft, bodyBuild: 'prefer_not_to_say' });
                            setSavedBanner(false);
                          }}
                          className="text-xs text-[#6E6E68] hover:text-[#141413] underline underline-offset-2 cursor-pointer"
                        >
                          Skip
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {BODY_BUILD_OPTIONS.map((opt) => {
                        const active = draft.bodyBuild === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setDraft({
                                ...draft,
                                bodyBuild: active ? 'prefer_not_to_say' : opt.id,
                              });
                              setSavedBanner(false);
                            }}
                            className={`p-2.5 text-left rounded-sm border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FFFFFF] border-[#1B3A4B] ring-1 ring-[#1B3A4B]'
                                : 'bg-[#FFFFFF] border-[#E2E2DC] hover:border-[#C9C9C0]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#141413]">
                                {opt.label}
                              </span>
                              {active && <Check className="w-3.5 h-3.5 text-[#1B3A4B] shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[#52524E] mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* B. Shoulder-to-Hip Visual Balance */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-[#141413]">
                        Shoulder-to-hip balance
                      </span>
                      {draft.silhouetteBalance &&
                        draft.silhouetteBalance !== 'prefer_not_to_say' && (
                          <button
                            type="button"
                            onClick={() => {
                              setDraft({ ...draft, silhouetteBalance: 'prefer_not_to_say' });
                              setSavedBanner(false);
                            }}
                            className="text-xs text-[#6E6E68] hover:text-[#141413] underline underline-offset-2 cursor-pointer"
                          >
                            Skip
                          </button>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {SILHOUETTE_BALANCE_OPTIONS.map((opt) => {
                        const active = draft.silhouetteBalance === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setDraft({
                                ...draft,
                                silhouetteBalance: active ? 'prefer_not_to_say' : opt.id,
                              });
                              setSavedBanner(false);
                            }}
                            className={`p-2.5 text-left rounded-sm border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FFFFFF] border-[#1B3A4B] ring-1 ring-[#1B3A4B]'
                                : 'bg-[#FFFFFF] border-[#E2E2DC] hover:border-[#C9C9C0]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#141413]">
                                {opt.label}
                              </span>
                              {active && <Check className="w-3.5 h-3.5 text-[#1B3A4B] shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[#52524E] mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* C. Vertical Proportions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="prof-torso-leg"
                        className="block text-xs font-medium text-[#141413] mb-1.5"
                      >
                        Torso-to-leg balance
                      </label>
                      <select
                        id="prof-torso-leg"
                        value={draft.torsoLegBalance ?? 'prefer_not_to_say'}
                        onChange={(e) => {
                          setDraft({
                            ...draft,
                            torsoLegBalance: e.target.value as TorsoLegBalance,
                          });
                          setSavedBanner(false);
                        }}
                        className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                      >
                        <option value="prefer_not_to_say">Prefer not to say / Skip</option>
                        <option value="balanced">Balanced</option>
                        <option value="longer_torso">Longer torso / shorter legs</option>
                        <option value="longer_legs">Shorter torso / longer legs</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="prof-height-bracket"
                        className="block text-xs font-medium text-[#141413] mb-1.5"
                      >
                        Height bracket (if height skipped)
                      </label>
                      <select
                        id="prof-height-bracket"
                        value={draft.heightBracket ?? 'prefer_not_to_say'}
                        onChange={(e) => {
                          setDraft({
                            ...draft,
                            heightBracket: e.target.value as HeightBracket,
                          });
                          setSavedBanner(false);
                        }}
                        className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                      >
                        <option value="prefer_not_to_say">Prefer not to say / Skip</option>
                        <option value="petite_shorter">Petite / Shorter</option>
                        <option value="average">Average</option>
                        <option value="tall">Tall</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 06. Face & Skin */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">06. Face & Skin</h2>
            <p className="text-xs text-[#6E6E68] mt-1">
              All optional. Guides framing, color harmony, and care.
            </p>
            <button
              type="button"
              onClick={onOpenColorMatch}
              className="mt-3 text-xs font-medium text-[#1B3A4B] hover:underline underline-offset-4 cursor-pointer text-left"
            >
              Open Color Match studio →
            </button>
          </div>

          <div className="md:col-span-8 space-y-6">
            {/* Face Part */}
            <div className="pb-6 border-b border-[#EFEFEB] space-y-4">
              <p className="text-xs font-semibold text-[#52524E]">Face</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-face-shape" className="block text-xs font-medium text-[#141413] mb-1.5">
                    Face shape
                  </label>
                  <select
                    id="prof-face-shape"
                    value={draft.faceShape ?? 'prefer_not_to_say'}
                    onChange={(e) => {
                      setDraft({ ...draft, faceShape: e.target.value as FaceShape });
                      setSavedBanner(false);
                    }}
                    className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                  >
                    <option value="prefer_not_to_say">Not sure / Skip</option>
                    <option value="oval">Oval</option>
                    <option value="round">Round</option>
                    <option value="square">Square</option>
                    <option value="heart">Heart</option>
                    <option value="diamond">Diamond</option>
                    <option value="oblong_long">Oblong / Long</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-eyewear" className="block text-xs font-medium text-[#141413] mb-1.5">
                    Eyewear
                  </label>
                  <select
                    id="prof-eyewear"
                    value={draft.eyewearPref ?? 'prefer_not_to_say'}
                    onChange={(e) => {
                      setDraft({ ...draft, eyewearPref: e.target.value as EyewearPref });
                      setSavedBanner(false);
                    }}
                    className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                  >
                    <option value="prefer_not_to_say">Skip</option>
                    <option value="none">None</option>
                    <option value="daily_glasses">Wear glasses daily</option>
                    <option value="occasional_sunglasses">Sunglasses / occasional</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Skin Part */}
            <div className="space-y-5">
              <p className="text-xs font-semibold text-[#52524E]">Skin</p>

              {/* Monk Skin Tone (MST 1-10) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#141413]">Skin tone (MST 1–10)</span>
                  {draft.skinToneMst ? (
                    <div className="flex items-center gap-2.5 text-xs">
                      <span className="text-[#52524E] font-mono tabular-nums">
                        MST {draft.skinToneMst} ·{' '}
                        {MONK_SKIN_TONES.find((t) => t.level === draft.skinToneMst)?.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDraft({ ...draft, skinToneMst: undefined });
                          setSavedBanner(false);
                        }}
                        className="text-[#6E6E68] hover:text-[#141413] underline underline-offset-2 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-[#6E6E68]">Optional</span>
                  )}
                </div>
                <div
                  className="grid grid-cols-5 sm:grid-cols-10 gap-2"
                  role="group"
                  aria-label="Monk Skin Tone scale 1 to 10"
                >
                  {MONK_SKIN_TONES.map((tone) => {
                    const active = draft.skinToneMst === tone.level;
                    return (
                      <button
                        key={tone.level}
                        type="button"
                        aria-label={`MST ${tone.level}: ${tone.label}`}
                        aria-pressed={active}
                        title={`MST ${tone.level} · ${tone.label}`}
                        onClick={() => {
                          setDraft({
                            ...draft,
                            skinToneMst: active ? undefined : (tone.level as MonkSkinTone),
                          });
                          setSavedBanner(false);
                        }}
                        className={`h-9 rounded-sm border transition-all cursor-pointer relative ${
                          active
                            ? 'ring-2 ring-offset-2 ring-[#1B3A4B] border-[#1B3A4B]'
                            : 'border-[#C9C9C0] hover:border-[#141413]'
                        }`}
                        style={{ backgroundColor: tone.hex }}
                      >
                        <span className="sr-only">
                          MST {tone.level} {tone.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="prof-skin-type" className="block text-xs font-medium text-[#141413] mb-1.5">
                    Skin type
                  </label>
                  <select
                    id="prof-skin-type"
                    value={draft.skinType ?? 'prefer_not_to_say'}
                    onChange={(e) => {
                      setDraft({ ...draft, skinType: e.target.value as SkinType });
                      setSavedBanner(false);
                    }}
                    className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                  >
                    <option value="prefer_not_to_say">Not sure / Skip</option>
                    <option value="normal_balanced">Balanced / Normal</option>
                    <option value="oily">Oily</option>
                    <option value="dry">Dry</option>
                    <option value="combination">Combination</option>
                    <option value="sensitive_reactive">Sensitive</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-undertone" className="block text-xs font-medium text-[#141413] mb-1.5">
                    Undertone
                  </label>
                  <select
                    id="prof-undertone"
                    value={draft.skinUndertone ?? 'prefer_not_to_say'}
                    onChange={(e) => {
                      setDraft({ ...draft, skinUndertone: e.target.value as SkinUndertone });
                      setSavedBanner(false);
                    }}
                    className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                  >
                    <option value="prefer_not_to_say">Not sure / Skip</option>
                    <option value="warm">Warm (golden / peachy)</option>
                    <option value="cool">Cool (pink / rosy)</option>
                    <option value="neutral">Neutral (balanced)</option>
                    <option value="olive">Olive (muted green)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-sun" className="block text-xs font-medium text-[#141413] mb-1.5">
                    Sun response
                  </label>
                  <select
                    id="prof-sun"
                    value={draft.sunResponse ?? 'prefer_not_to_say'}
                    onChange={(e) => {
                      setDraft({ ...draft, sunResponse: e.target.value as SunResponseType });
                      setSavedBanner(false);
                    }}
                    className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                  >
                    <option value="prefer_not_to_say">Prefer not to say</option>
                    <option value="burns_easily">Burns easily</option>
                    <option value="burns_sometimes_tans_gradually">Tans gradually</option>
                    <option value="rarely_burns_tans_easily">Tans easily</option>
                    <option value="deeply_pigmented_minimal_burn">Rarely burns</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#141413] mb-2">Sensitivities (optional)</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SKIN_SENSITIVITY_OPTIONS.map((opt) => {
                    const checked = (draft.skinSensitivities ?? []).includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className="flex items-center gap-2.5 p-2.5 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm cursor-pointer hover:border-[#C9C9C0]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSensitivity(opt.id)}
                          className="w-4 h-4 accent-[#1B3A4B]"
                        />
                        <span className="text-xs text-[#141413]">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 07. Age & DPDP Act 2023 Privacy Consent */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">
              07. Age & DPDP Privacy
            </h2>
            <p className="text-xs text-[#6E6E68] mt-1">
              Explicit tick marks under India’s DPDP Act, 2023. Withdraw anytime.
            </p>
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="mt-2.5 text-xs font-medium text-[#1B3A4B] underline underline-offset-4 hover:text-[#132A36] cursor-pointer text-left"
            >
              Read Privacy Policy & DPDP Notice
            </button>
          </div>
          <div className="md:col-span-8 space-y-2">
            {consents.map((c) => (
              <label
                key={c.id}
                className="flex items-start gap-3 p-3 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm cursor-pointer hover:border-[#C9C9C0]"
              >
                <input
                  type="checkbox"
                  checked={c.granted}
                  onChange={(e) => onUpdateConsent(c.consentType, e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#1B3A4B] shrink-0"
                />
                <span className="text-xs text-[#141413] leading-relaxed">
                  {c.label}
                  {c.required && <span className="ml-1.5 text-[#8B2635] font-medium">(Required)</span>}
                </span>
              </label>
            ))}
          </div>
        </section>

        {/* 08. Basics & Budget */}
        <section className="py-7 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-4">
            <h2 className="font-sans text-sm font-semibold text-[#141413]">08. Basics & Budget</h2>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#141413] mb-1.5">
                First name (optional)
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={50}
                value={draft.displayName}
                onChange={(e) => {
                  setDraft({ ...draft, displayName: e.target.value });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                placeholder="Guest"
              />
            </div>

            <div>
              <label htmlFor="prof-region" className="block text-xs font-medium text-[#141413] mb-1.5">
                City
              </label>
              <input
                id="prof-region"
                type="text"
                maxLength={60}
                value={draft.regionLabel}
                onChange={(e) => {
                  setDraft({ ...draft, regionLabel: e.target.value });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
                placeholder="e.g. Vadodara, India"
              />
            </div>

            <div>
              <label htmlFor="prof-currency" className="block text-xs font-medium text-[#141413] mb-1.5">
                Currency
              </label>
              <select
                id="prof-currency"
                value={draft.currency}
                onChange={(e) => {
                  setDraft({ ...draft, currency: e.target.value as CurrencyCode });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($ · est.)</option>
                <option value="GBP">GBP (£ · est.)</option>
                <option value="AED">AED (est.)</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-units" className="block text-xs font-medium text-[#141413] mb-1.5">
                Units
              </label>
              <select
                id="prof-units"
                value={draft.unitSystem}
                onChange={(e) => {
                  setDraft({ ...draft, unitSystem: e.target.value as UnitSystem });
                  setSavedBanner(false);
                }}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
              >
                <option value="metric">Metric (cm, °C)</option>
                <option value="imperial">Imperial (ft/in)</option>
              </select>
            </div>

            <div className="sm:col-span-2 pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="prof-budget" className="text-xs font-medium text-[#141413]">
                  Default occasion budget
                </label>
                <span className="font-mono text-sm font-medium text-[#1B3A4B] tabular-nums">
                  {formatMoney(draft.defaultBudgetInr, draft.currency)}
                </span>
              </div>
              <input
                id="prof-budget"
                type="range"
                min={0}
                max={12000}
                step={250}
                value={draft.defaultBudgetInr}
                onChange={(e) => {
                  setDraft({ ...draft, defaultBudgetInr: Number(e.target.value) });
                  setSavedBanner(false);
                }}
                className="w-full accent-[#1B3A4B]"
              />
              <div className="flex justify-between text-[11px] text-[#6E6E68] font-mono tabular-nums mt-1">
                <span>{formatMoney(0, draft.currency)} (closet only)</span>
                <span>{formatMoney(12000, draft.currency)}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {validationError && (
        <p role="alert" className="mt-4 text-xs text-[#8B2635] font-medium">
          {validationError}
        </p>
      )}

            <div className="mt-6 pt-6 border-t border-[#E2E2DC] flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#1E5631] font-medium">
                {savedBanner && (
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    Saved.
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  className="px-5 py-2.5 text-sm font-medium border border-[#C9C9C0] bg-[#FFFFFF] text-[#141413] rounded-sm hover:border-[#141413] transition-colors cursor-pointer min-h-[44px]"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>Save & see looks</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
