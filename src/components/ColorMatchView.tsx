import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Palette,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  EDITORIAL_IMAGES,
  MONK_SKIN_TONES,
  OCCASION_OPTIONS,
} from '../data/catalog';
import { buildManualColorMatchResult } from '../engine/stylingEngine';
import { ColorSwatch } from './ColorSwatch';
import {
  ColorMatchResult,
  ColorPaletteSuggestion,
  MonkSkinTone,
  OccasionId,
  SkinUndertone,
  StyleProfile,
} from '../types/styliq';

interface ColorMatchViewProps {
  profile: StyleProfile;
  currentOccasion: OccasionId;
  photoConsentGranted: boolean;
  onUpdatePhotoConsent: (granted: boolean) => void;
  onOpenPrivacyPolicy: () => void;
  lastResult: ColorMatchResult | null;
  onResultChange: (result: ColorMatchResult) => void;
  onAnalyzePhoto: (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    occasion: OccasionId;
  }) => Promise<ColorMatchResult | null>;
  photoLoading: boolean;
  photoError: string | null;
  onApplyPaletteAndStyle: (params: {
    palette: ColorPaletteSuggestion;
    occasion: OccasionId;
    suggestedMst?: MonkSkinTone;
    suggestedUndertone: Exclude<SkinUndertone, 'prefer_not_to_say'>;
  }) => void;
  onShopPaletteColor: (params: {
    colorFamily: string;
    colorHex: string;
    occasion: OccasionId;
  }) => void;
}

async function compressPhotoToJpegBase64(
  file: File
): Promise<{ base64: string; mimeType: 'image/jpeg'; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Selected file is not a valid image.'));
    el.src = dataUrl;
  });

  const maxSide = 768;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing unavailable in this browser.');
  ctx.drawImage(img, 0, 0, width, height);

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.82);
  const base64 = compressedUrl.split(',')[1] || '';
  if (!base64) throw new Error('Could not encode image.');
  return { base64, mimeType: 'image/jpeg', previewUrl: compressedUrl };
}

export const ColorMatchView: React.FC<ColorMatchViewProps> = ({
  profile,
  currentOccasion,
  photoConsentGranted,
  onUpdatePhotoConsent,
  onOpenPrivacyPolicy,
  lastResult,
  onResultChange,
  onAnalyzePhoto,
  photoLoading,
  photoError,
  onApplyPaletteAndStyle,
  onShopPaletteColor,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [occasion, setOccasion] = useState<OccasionId>(currentOccasion || 'party_night_out');
  const [manualMst, setManualMst] = useState<MonkSkinTone | undefined>(profile.skinToneMst);
  const [manualUndertone, setManualUndertone] = useState<SkinUndertone>(
    profile.skinUndertone && profile.skinUndertone !== 'prefer_not_to_say'
      ? profile.skinUndertone
      : 'warm'
  );

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [localFileError, setLocalFileError] = useState<string | null>(null);
  const [appliedPaletteId, setAppliedPaletteId] = useState<string | null>(null);

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setLocalFileError('Please choose a JPG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setLocalFileError('Please choose a photo smaller than 10 MB.');
      return;
    }

    try {
      const compressed = await compressPhotoToJpegBase64(file);
      setPhotoPreview(compressed.previewUrl);
      setPhotoBase64(compressed.base64);
      setPhotoMime(compressed.mimeType);
    } catch (err) {
      setLocalFileError(err instanceof Error ? err.message : 'Could not prepare photo.');
    }
  };

  const handleClearPhoto = () => {
    setPhotoPreview(null);
    setPhotoBase64(null);
    setLocalFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRunPhotoMatch = async () => {
    if (!photoConsentGranted) {
      setLocalFileError('Please tick the DPDP Act 2023 photo consent box first.');
      return;
    }
    if (!photoBase64) {
      setLocalFileError('Please choose a clear daylight photo first, or use the manual tone guide.');
      return;
    }
    setLocalFileError(null);
    const res = await onAnalyzePhoto({
      imageBase64: photoBase64,
      mimeType: photoMime,
      occasion,
    });
    if (res) {
      // Clear raw base64 immediately after analysis to enforce ephemeral zero-retention UX
      setPhotoBase64(null);
      if (res.suggestedMst) setManualMst(res.suggestedMst);
      setManualUndertone(res.suggestedUndertone);
      setAppliedPaletteId(null);
    }
  };

  const handleRunManualGuide = () => {
    const manual = buildManualColorMatchResult({
      occasion,
      mst: manualMst,
      undertone: manualUndertone,
    });
    onResultChange(manual);
    setAppliedPaletteId(null);
  };

  const activeOccasionLabel =
    OCCASION_OPTIONS.find((o) => o.id === occasion)?.label ?? 'Party / Night Out';

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-top bg-no-repeat opacity-35"
        style={{ backgroundImage: `url(${EDITORIAL_IMAGES.sanctuary})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#F7F7F5]/45 via-[#F7F7F5]/82 to-[#F7F7F5]/96"
      />

      <div className="relative z-10 max-w-[1100px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
        <div className="bg-[#F7F7F5]/92 backdrop-blur-md border border-[#E2E2DC] rounded-sm shadow-[0_12px_36px_rgba(20,20,19,0.05)] overflow-hidden">
          <header className="px-6 sm:px-10 pt-8 pb-6 border-b border-[#E2E2DC] flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs text-[#52524E] mb-2">
                Color IQ · Optional photo or manual tone · Zero photo storage
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
                Find your best color palette
              </h1>
              <p className="mt-2 text-sm text-[#52524E] max-w-[56ch]">
                Discover harmonious outfit color combinations for your skin tone and occasion—then
                send your favorite palette straight into Fit Lab or Cross-Store Shop Smart.
              </p>
            </div>

            <div className="w-full md:w-64 shrink-0">
              <label htmlFor="cm-occasion" className="block text-xs font-medium text-[#141413] mb-1.5">
                Occasion
              </label>
              <select
                id="cm-occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as OccasionId)}
                className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm text-[#141413]"
              >
                {OCCASION_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </header>

          {/* Two side-by-side input methods: Optional Photo OR Manual Tone Selector */}
          <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-[#E2E2DC]">
            {/* Option A: Optional Ephemeral Photo Color Analysis */}
            <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#1B3A4B] uppercase tracking-wider">
                    Option A · Optional Photo
                  </p>
                  <h2 className="font-display text-2xl font-medium text-[#141413] mt-1">
                    AI photo color harmony
                  </h2>
                </div>
                <Camera className="w-5 h-5 text-[#52524E] shrink-0 mt-1" />
              </div>

              <p className="text-xs text-[#52524E] leading-relaxed">
                Upload a clear daylight photo (wrist, collarbone, or portrait) to detect lighting-adjusted
                undertone harmony for <strong className="text-[#141413]">{activeOccasionLabel}</strong>.
                No attractiveness scores, no diagnoses, and your photo is discarded right after analysis.
              </p>

              {/* Explicit unticked DPDP Act 2023 Photo Consent Tick Mark */}
              <div className="p-3.5 bg-[#F7F7F5] border border-[#E2E2DC] rounded-sm space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoConsentGranted}
                    onChange={(e) => {
                      onUpdatePhotoConsent(e.target.checked);
                      if (e.target.checked) setLocalFileError(null);
                    }}
                    className="w-4 h-4 mt-0.5 accent-[#1B3A4B] shrink-0"
                  />
                  <span className="text-xs text-[#141413] leading-relaxed">
                    <strong>DPDP Act 2023 Photo Consent:</strong> I explicitly consent to temporary,
                    one-time AI analysis of my uploaded photo solely to recommend clothing color
                    palettes. I understand it is never stored, logged, or scored.
                  </span>
                </label>
                <div className="pl-7 flex items-center gap-2 text-[11px] text-[#52524E]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1B3A4B] shrink-0" />
                  <button
                    type="button"
                    onClick={onOpenPrivacyPolicy}
                    className="text-[#1B3A4B] font-medium underline underline-offset-2 hover:text-[#132A36] cursor-pointer"
                  >
                    Read full Privacy Policy & DPDP Notice
                  </button>
                </div>
              </div>

              {/* Upload Zone */}
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleSelectFile}
                  disabled={!photoConsentGranted}
                  className="hidden"
                  id="cm-photo-input"
                />

                {!photoPreview ? (
                  <label
                    htmlFor="cm-photo-input"
                    className={`flex flex-col items-center justify-center p-6 border border-dashed rounded-sm text-center transition-colors ${
                      photoConsentGranted
                        ? 'border-[#1B3A4B]/50 bg-[#F7F7F5]/60 hover:bg-[#EFEFEB]/60 cursor-pointer'
                        : 'border-[#E2E2DC] bg-[#F7F7F5]/40 opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <Camera className="w-5 h-5 text-[#1B3A4B] mb-2" />
                    <span className="text-xs font-medium text-[#141413]">
                      {photoConsentGranted
                        ? 'Choose a JPG, PNG, or WebP photo'
                        : 'Tick the DPDP consent box above to unlock photo upload'}
                    </span>
                    <span className="text-[11px] text-[#6E6E68] mt-1">
                      Compressed locally · Never saved to any database
                    </span>
                  </label>
                ) : (
                  <div className="flex items-center gap-4 p-3 bg-[#F7F7F5] border border-[#E2E2DC] rounded-sm">
                    <img
                      src={photoPreview}
                      alt="Temporary local preview for color harmony"
                      className="w-16 h-16 object-cover rounded-sm border border-[#C9C9C0] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#141413]">Photo ready in temporary memory</p>
                      <p className="text-[11px] text-[#6E6E68] mt-0.5">
                        Discarded automatically after color palettes return.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      aria-label="Remove photo"
                      className="p-2 text-[#52524E] hover:text-[#8B2635] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {(localFileError || photoError) && (
                  <p role="alert" className="text-xs text-[#8B2635]">
                    {localFileError || photoError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void handleRunPhotoMatch()}
                  disabled={photoLoading || !photoConsentGranted || !photoBase64}
                  className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {photoLoading
                      ? 'Analyzing color harmony (zero storage)…'
                      : `Find ${activeOccasionLabel} colors from photo`}
                  </span>
                </button>
              </div>
            </section>

            {/* Option B: Instant Zero-Photo Manual Tone Guide */}
            <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#52524E] uppercase tracking-wider">
                    Option B · Zero Photos Required
                  </p>
                  <h2 className="font-display text-2xl font-medium text-[#141413] mt-1">
                    Manual skin-tone & undertone match
                  </h2>
                </div>
                <Palette className="w-5 h-5 text-[#52524E] shrink-0 mt-1" />
              </div>

              <p className="text-xs text-[#52524E] leading-relaxed">
                Prefer not to upload a photo? Pick your closest Monk Skin Tone (1–10) and undertone
                to generate instant occasion color combinations offline.
              </p>

              {/* MST Swatches */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#141413]">Monk Skin Tone (optional)</span>
                  <span className="text-xs font-mono text-[#52524E] tabular-nums">
                    {manualMst
                      ? `MST ${manualMst} · ${MONK_SKIN_TONES.find((t) => t.level === manualMst)?.label}`
                      : 'Optional'}
                  </span>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {MONK_SKIN_TONES.map((tone) => {
                    const active = manualMst === tone.level;
                    return (
                      <button
                        key={tone.level}
                        type="button"
                        aria-label={`MST ${tone.level} ${tone.label}`}
                        aria-pressed={active}
                        onClick={() =>
                          setManualMst(active ? undefined : (tone.level as MonkSkinTone))
                        }
                        className={`h-8 rounded-sm border transition-all cursor-pointer ${
                          active
                            ? 'ring-2 ring-offset-1 ring-[#1B3A4B] border-[#1B3A4B]'
                            : 'border-[#C9C9C0] hover:border-[#141413]'
                        }`}
                        style={{ backgroundColor: tone.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Undertone Selector */}
              <div>
                <p className="text-xs font-medium text-[#141413] mb-2">Undertone</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'warm', label: 'Warm' },
                      { id: 'cool', label: 'Cool' },
                      { id: 'neutral', label: 'Neutral' },
                      { id: 'olive', label: 'Olive' },
                    ] as Array<{ id: Exclude<SkinUndertone, 'prefer_not_to_say'>; label: string }>
                  ).map((u) => {
                    const active = manualUndertone === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setManualUndertone(u.id)}
                        className={`py-2 px-3 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1B3A4B] text-white border-[#1B3A4B]'
                            : 'bg-[#F7F7F5] text-[#141413] border-[#C9C9C0] hover:border-[#141413]'
                        }`}
                      >
                        {u.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-auto pt-2">
                <button
                  type="button"
                  onClick={handleRunManualGuide}
                  className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold border border-[#141413] bg-[#FFFFFF] text-[#141413] rounded-sm hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Generate instant {activeOccasionLabel} palettes</span>
                </button>
              </div>
            </section>
          </div>

          {/* Results Section */}
          <div className="p-6 sm:p-10">
            {!lastResult ? (
              <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-8 text-center">
                <p className="font-display text-2xl text-[#141413]">
                  Your tailored color combinations will appear here
                </p>
                <p className="mt-2 text-xs text-[#52524E] max-w-md mx-auto">
                  Use either Option A (temporary photo analysis) or Option B (instant manual tone)
                  above to unlock 3 coordinated palettes you can apply straight to Fit Lab.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E2DC]">
                  <div>
                    <p className="text-xs text-[#1B3A4B] font-medium">
                      {lastResult.source === 'photo_gemini'
                        ? `AI Photo Harmony (${lastResult.modelName ?? 'Gemini'}) · Photo not retained`
                        : 'Instant Manual Tone Guide'}
                    </p>
                    <h2 className="font-display text-3xl font-medium text-[#141413] mt-0.5">
                      {lastResult.toneSummary}
                    </h2>
                    <p className="text-xs text-[#6E6E68] mt-1">{lastResult.lightingNote}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {lastResult.palettes.map((pal) => {
                    const isApplied = appliedPaletteId === pal.id;
                    return (
                      <article
                        key={pal.id}
                        className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5 flex flex-col gap-4"
                      >
                        <div className="flex items-center gap-2">
                          {(pal.hexSwatches.length > 0
                            ? pal.hexSwatches
                            : ['#1F4E46', '#343638', '#F3F1EB']
                          ).map((hex, i) => (
                            <ColorSwatch
                              key={`${hex}-${i}`}
                              hex={hex}
                              label={pal.colorFamilies[i] || hex}
                              shape="tile"
                              className="h-9 flex-1"
                            />
                          ))}
                        </div>

                        <div>
                          <p className="text-[11px] text-[#6E6E68]">{pal.bestFor}</p>
                          <h3 className="font-display text-xl font-medium text-[#141413] mt-0.5">
                            {pal.name}
                          </h3>
                          <p className="text-xs font-mono text-[#52524E] mt-1">
                            {pal.colorFamilies.join(' · ')}
                          </p>
                          <p className="text-xs text-[#52524E] mt-2.5 leading-relaxed">
                            {pal.whyItSuits}
                          </p>
                        </div>

                        <div className="mt-auto pt-3 border-t border-[#EFEFEB] space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedPaletteId(pal.id);
                              onApplyPaletteAndStyle({
                                palette: pal,
                                occasion,
                                suggestedMst: lastResult.suggestedMst,
                                suggestedUndertone: lastResult.suggestedUndertone,
                              });
                            }}
                            className="w-full py-2.5 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors cursor-pointer"
                          >
                            {isApplied ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Applied</span>
                              </>
                            ) : (
                              <>
                                <span>Apply &amp; open Fit Lab</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>

                          {pal.colorFamilies[0] && (
                            <button
                              type="button"
                              onClick={() =>
                                onShopPaletteColor({
                                  colorFamily: pal.colorFamilies[0],
                                  colorHex: pal.hexSwatches[0] || '#1B3A4B',
                                  occasion,
                                })
                              }
                              className="w-full py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium border border-[#C9C9C0] bg-[#FFFFFF] text-[#141413] rounded-sm hover:border-[#141413] transition-colors cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Find {pal.colorFamilies[0]} pieces across stores</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
