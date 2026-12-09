import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { EDITORIAL_IMAGES, GROOMING_PROTOCOLS, MONK_SKIN_TONES } from '../data/catalog';
import {
  FaceShape,
  HairDensityCategory,
  SkinType,
  SkinUndertone,
  StyleProfile,
  SunResponseType,
} from '../types/styliq';
import { EditorialImage } from './EditorialImage';

const DENSITY_LABELS: Record<HairDensityCategory, string> = {
  full_thick: 'full hair',
  medium_normal: 'medium-density hair',
  fine_low_volume: 'fine hair',
  receding_hairline: 'receding hairline',
  crown_thinning: 'crown-thinning hair',
  overall_thinning: 'thinning hair',
  buzzed_closely_cropped: 'buzzed hair',
  clean_shaved_bald: 'clean-shaved scalp',
  prefer_not_to_say: '',
};

const DENSITY_GUIDANCE: Partial<Record<HairDensityCategory, string>> = {
  clean_shaved_bald:
    'Moisturize with a lightweight matte lotion and apply broad-spectrum SPF outdoors. Crisp collars, eyewear, or neat facial hair add strong framing.',
  buzzed_closely_cropped:
    'Keep guard length even around the sides and neckline, and use a light matte moisturizer with daily SPF on exposed scalp.',
  receding_hairline:
    'Short textured crops, clean tapered sides, or an easy side sweep keep proportions sharp without heavy, high-shine gels.',
  crown_thinning:
    'Use a lightweight matte clay or dry texture spray for natural lift, avoiding wet-look oils that clump strands together.',
  overall_thinning:
    'Keep sides neatly tapered with a light matte finish on top for an intentional, effortless silhouette.',
  fine_low_volume:
    'Lightly blow-dry opposite your natural part and finish with a pea-sized matte paste for airy volume.',
  full_thick:
    'Work a light control cream through damp hair to keep shape clean and calm in humid weather.',
};

const FACE_SHAPE_FRAMING: Partial<Record<FaceShape, string>> = {
  oval: 'Balanced proportions work with most collar spreads and frame shapes—match frame width to your cheekbones.',
  round: 'Angular or rectangular eyewear frames, clean side tapers, and structured collars add crisp definition.',
  square: 'Slightly rounded eyewear frames and soft texture up top complement a strong jawline naturally.',
  heart: 'Lighter round or thin-rimmed frames and subtle fullness near the jaw keep upper and lower proportions balanced.',
  diamond: 'Oval or browline frames with soft temple texture highlight cheekbones cleanly.',
  oblong_long: 'Deeper eyewear lenses and a touch of side volume keep vertical proportions well balanced.',
};

const SKIN_TYPE_CARE: Partial<Record<SkinType, string>> = {
  oily: 'Start with a gentle foaming or gel cleanser and an oil-free matte moisturizer.',
  dry: 'Use a creamy, non-stripping cleanser and lock in hydration with a barrier moisturizer.',
  combination: 'Use a lightweight gel moisturizer on the T-zone and slightly richer hydration on drier areas.',
  sensitive_reactive: 'Keep steps minimal with fragrance-free gentle cleansing and a soothing barrier cream.',
  normal_balanced: 'Stick to a simple routine: gentle cleanser, light daily moisturizer, and UV protection.',
};

const UNDERTONE_METAL_TIP: Partial<Record<SkinUndertone, string>> = {
  warm: 'Brushed gold, warm bronze, and tan leather straps pair naturally with warm undertones.',
  cool: 'Brushed steel, silver, and matte charcoal accents pair cleanly with cool undertones.',
  olive: 'Brushed gold, antique brass, or matte steel all balance olive undertones cleanly.',
  neutral: 'Both brushed silver and warm gold finishes harmonize easily with neutral undertones.',
};

function getSunCareGuidance(profile: StyleProfile): string {
  const mst = profile.skinToneMst;
  const sun: SunResponseType = profile.sunResponse ?? 'prefer_not_to_say';
  const skinTypeNote =
    profile.skinType && profile.skinType !== 'prefer_not_to_say'
      ? SKIN_TYPE_CARE[profile.skinType]
      : undefined;

  let spfNote =
    'Finish with a lightweight broad-spectrum SPF 30+ suited to your climate—effective UV care supports every skin tone.';
  if (sun === 'burns_easily' || (mst !== undefined && mst <= 3)) {
    spfNote =
      'Daily broad-spectrum SPF 50+ helps prevent redness and UV fatigue; reapply every 2–3 hours outdoors.';
  } else if (
    sun === 'deeply_pigmented_minimal_burn' ||
    sun === 'rarely_burns_tans_easily' ||
    (mst !== undefined && mst >= 6)
  ) {
    spfNote =
      'Use an invisible gel or sheer broad-spectrum SPF 30–50+ that blends with zero white cast and helps prevent uneven sun darkening.';
  } else if (sun === 'burns_sometimes_tans_gradually' || (mst !== undefined && mst >= 4 && mst <= 5)) {
    spfNote =
      'Use a lightweight, non-greasy broad-spectrum SPF 30–50+ every morning to guard against gradual UV darkening.';
  }

  return skinTypeNote ? `${skinTypeNote} ${spfNote}` : spfNote;
}

interface GroomMeViewProps {
  profile: StyleProfile;
  selectedProtocolId: string;
  onSelectProtocol: (id: string) => void;
}

export const GroomMeView: React.FC<GroomMeViewProps> = ({
  profile,
  selectedProtocolId,
  onSelectProtocol,
}) => {
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const active =
    GROOMING_PROTOCOLS.find((g) => g.id === selectedProtocolId) ?? GROOMING_PROTOCOLS[0];

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const completedCount = active.basicCareChecklist.filter(
    (_, idx) => checkedSteps[`${active.id}-${idx}`]
  ).length;

  const density = profile.hairDensity ?? 'prefer_not_to_say';
  const densityNote = DENSITY_GUIDANCE[density];
  const isScalpFocus = density === 'clean_shaved_bald' || density === 'buzzed_closely_cropped';

  const profileSummaryParts = [
    density !== 'prefer_not_to_say'
      ? DENSITY_LABELS[density]
      : profile.hairType === 'not_applicable_bald'
      ? 'clean-shaved scalp'
      : profile.hairType !== 'prefer_not_to_say'
      ? `${profile.hairType.replace('_', ' ')} hair`
      : '',
    profile.facialHairPref !== 'not_applicable' ? profile.facialHairPref.replace('_', ' ') : '',
  ].filter(Boolean);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-12">
      <header className="pb-6 border-b border-[#E2E2DC]">
        <p className="text-xs text-[#52524E] mb-2">Groom Lab</p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
          Grooming routines
        </h1>
        <p className="mt-2.5 text-sm text-[#52524E] max-w-[54ch]">
          {profileSummaryParts.length > 0
            ? `Simple routines tailored for ${profileSummaryParts.join(' and ')}.`
            : 'Simple routines matched to your occasion and weather.'}
        </p>
      </header>

      {/* Protocol selector bar */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Grooming routines">
        {GROOMING_PROTOCOLS.map((protocol) => {
          const isSelected = protocol.id === active.id;
          return (
            <button
              key={protocol.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectProtocol(protocol.id)}
              className={`px-4 py-2 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
                isSelected
                  ? 'bg-[#1B3A4B] text-white border-[#1B3A4B]'
                  : 'bg-[#FFFFFF] text-[#141413] border-[#E2E2DC] hover:border-[#C9C9C0]'
              }`}
            >
              {protocol.title}
            </button>
          );
        })}
      </div>

      {/* Active Protocol Editorial Spread */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="aspect-[4/3] bg-[#EFEFEB] border border-[#E2E2DC] rounded-sm overflow-hidden">
            <EditorialImage
              src={EDITORIAL_IMAGES.grooming}
              alt="Minimalist grooming flat-lay on cool travertine stone"
              className="w-full h-full object-cover"
              fallbackTitle={active.title}
            />
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-sans text-sm font-semibold text-[#141413]">Quick checklist</h2>
              <span className="font-mono text-xs text-[#52524E] tabular-nums">
                {completedCount}/{active.basicCareChecklist.length}
              </span>
            </div>
            <ul className="space-y-2.5">
              {active.basicCareChecklist.map((step, idx) => {
                const key = `${active.id}-${idx}`;
                const done = Boolean(checkedSteps[key]);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => toggleStep(key)}
                      className="w-full flex items-start gap-3 text-left text-xs py-1 cursor-pointer group"
                    >
                      <span
                        className={`w-4 h-4 mt-0.5 shrink-0 border rounded-xs inline-flex items-center justify-center transition-colors ${
                          done
                            ? 'bg-[#1E5631] border-[#1E5631] text-white'
                            : 'border-[#C9C9C0] bg-[#F7F7F5] group-hover:border-[#141413]'
                        }`}
                      >
                        {done && <Check className="w-3 h-3" />}
                      </span>
                      <span className={done ? 'line-through text-[#6E6E68]' : 'text-[#141413]'}>
                        {step}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-6 sm:p-8 divide-y divide-[#EFEFEB]">
          <div className="pb-6">
            <p className="text-xs text-[#6E6E68] font-mono tabular-nums">
              {active.prepTimeMinutes} min ·{' '}
              {active.occasionTags.slice(0, 3).map((t) => t.replace('_', ' ')).join(' / ')}
            </p>
            <h2 className="font-display text-3xl font-medium text-[#141413] mt-1.5">
              {active.title}
            </h2>
            <p className="mt-2.5 text-sm text-[#52524E] leading-relaxed">{active.summary}</p>
          </div>

          <div className="py-5">
            <h3 className="text-xs font-semibold text-[#141413] mb-1.5">
              {isScalpFocus ? '01. Scalp & Hair' : '01. Hair'}
            </h3>
            <p className="text-sm text-[#52524E] leading-relaxed">
              {densityNote ?? active.hairGuidance}
            </p>
          </div>

          <div className="py-5">
            <h3 className="text-xs font-semibold text-[#141413] mb-1.5">02. Framing</h3>
            <p className="text-sm text-[#52524E] leading-relaxed">{active.facialHairGuidance}</p>
            {profile.faceShape &&
              profile.faceShape !== 'prefer_not_to_say' &&
              FACE_SHAPE_FRAMING[profile.faceShape] && (
                <p className="text-xs text-[#52524E] mt-2 leading-relaxed">
                  {FACE_SHAPE_FRAMING[profile.faceShape]}
                </p>
              )}
            {profile.eyewearPref === 'daily_glasses' && (
              <p className="text-xs text-[#1B3A4B] mt-1.5">
                Eyewear note: coordinate your frame hardware finish with your watch or belt buckle
                for an effortless pulled-together look.
              </p>
            )}
          </div>

          <div className="py-5">
            <h3 className="text-xs font-semibold text-[#141413] mb-1.5">03. Accessories</h3>
            <ul className="space-y-1.5 text-sm text-[#52524E] list-disc pl-4">
              {active.accessories.map((acc) => (
                <li key={acc}>{acc}</li>
              ))}
            </ul>
            {profile.skinUndertone &&
              profile.skinUndertone !== 'prefer_not_to_say' &&
              UNDERTONE_METAL_TIP[profile.skinUndertone] && (
                <p className="text-xs text-[#52524E] mt-2.5">
                  {UNDERTONE_METAL_TIP[profile.skinUndertone]}
                </p>
              )}
            {(profile.skinSensitivities ?? []).includes('nickel_metal') && (
              <p className="text-xs text-[#1B3A4B] mt-1.5">
                Nickel-sensitive note: stick to surgical steel, titanium, leather straps, or matte
                resin hardware.
              </p>
            )}
          </div>

          <div className="py-5">
            <h3 className="text-xs font-semibold text-[#141413] mb-1.5">04. Scent</h3>
            {(profile.skinSensitivities ?? []).includes('fragrance') ? (
              <>
                <p className="text-sm font-medium text-[#141413]">Fragrance-free routine</p>
                <p className="text-sm text-[#52524E] mt-1 leading-relaxed">
                  Skip direct-skin sprays and stick to unscented cleansers, moisturizers, and
                  deodorants to avoid contact irritation.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-[#141413]">{active.fragranceFamily}</p>
                <p className="text-sm text-[#52524E] mt-1 leading-relaxed">{active.fragranceTip}</p>
              </>
            )}
          </div>

          <div className="py-5">
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="text-xs font-semibold text-[#141413]">05. Sun & Skin Care</h3>
              {profile.skinToneMst && (
                <span className="text-[11px] font-mono text-[#6E6E68] tabular-nums">
                  MST {profile.skinToneMst} ·{' '}
                  {MONK_SKIN_TONES.find((t) => t.level === profile.skinToneMst)?.label}
                </span>
              )}
            </div>
            <p className="text-sm text-[#52524E] leading-relaxed">{getSunCareGuidance(profile)}</p>
          </div>

          <div className="pt-5 text-xs text-[#6E6E68] leading-relaxed">
            General non-medical grooming guidance only. For sudden skin discoloration, rashes, or
            persistent spots, consult a dermatologist—seek urgent care for rapid swelling or trouble
            breathing.
          </div>
        </div>
      </div>
    </div>
  );
};
