import React, { useRef, useState } from 'react';
import { Check, Cpu, Sparkles } from 'lucide-react';
import { FaceShape, MonkSkinTone, SkinUndertone } from '../types/styliq';
import { ColorSwatch } from './ColorSwatch';

interface StyleCalibrationProps {
  selectedMst?: MonkSkinTone;
  selectedUndertone?: SkinUndertone;
  selectedFaceShape?: FaceShape;
  onApplyCalibration: (patch: {
    skinToneMst: MonkSkinTone;
    skinUndertone: SkinUndertone;
    faceShape: FaceShape;
  }) => void;
}

const MST_TILES: Array<{ mst: MonkSkinTone; label: string; hex: string }> = [
  { mst: 1, label: 'MST 1', hex: '#F6EDE4' },
  { mst: 2, label: 'MST 2', hex: '#F3E7DB' },
  { mst: 3, label: 'MST 3', hex: '#F7EAD0' },
  { mst: 4, label: 'MST 4', hex: '#EADABA' },
  { mst: 5, label: 'MST 5', hex: '#D7BD96' },
  { mst: 6, label: 'MST 6', hex: '#A07E56' },
  { mst: 8, label: 'MST 8', hex: '#604134' },
  { mst: 10, label: 'MST 10', hex: '#292420' },
];

const UNDERTONE_CARDS: Array<{
  id: SkinUndertone;
  title: string;
  metal: string;
  metalHex: string;
  whiteSample: string;
  whiteHex: string;
  cue: string;
}> = [
  {
    id: 'warm',
    title: 'Warm Undertone',
    metal: 'Gold Jewelry',
    metalHex: '#D4AF37',
    whiteSample: 'Soft Off-White',
    whiteHex: '#F3F1EB',
    cue: 'Gold metal & off-white / ivory fabrics brighten your complexion naturally.',
  },
  {
    id: 'cool',
    title: 'Cool Undertone',
    metal: 'Silver Jewelry',
    metalHex: '#CBD5E1',
    whiteSample: 'Crisp Pure White',
    whiteHex: '#FFFFFF',
    cue: 'Silver/steel watches & crisp pure white collars create clean contrast.',
  },
  {
    id: 'olive',
    title: 'Olive Undertone',
    metal: 'Brushed Steel / Champagne',
    metalHex: '#94A3B8',
    whiteSample: 'Stone / Bone',
    whiteHex: '#E2E8F0',
    cue: 'Muted sage, indigo, and stone neutrals balance natural olive warmth.',
  },
  {
    id: 'neutral',
    title: 'Neutral / Balanced',
    metal: 'Both Gold & Silver',
    metalHex: '#94A3B8',
    whiteSample: 'White or Ivory',
    whiteHex: '#F8FAFC',
    cue: 'Both silver and gold metals sit evenly—focus on occasion contrast.',
  },
];

const FACE_SHAPES: Array<{
  id: FaceShape;
  label: string;
  cue: string;
  path: string;
}> = [
  {
    id: 'oval',
    label: 'Oval',
    cue: 'Length slightly exceeds width with gently rounded jawline.',
    path: 'M32 10 C45 10 52 22 52 36 C52 50 43 60 32 60 C21 60 12 50 12 36 C12 22 19 10 32 10 Z',
  },
  {
    id: 'square',
    label: 'Square',
    cue: 'Jawline width roughly equals forehead with angular corners.',
    path: 'M14 14 L50 14 L52 48 L44 58 L20 58 L12 48 Z',
  },
  {
    id: 'round',
    label: 'Round',
    cue: 'Cheekbone width and face length are nearly equal with soft curves.',
    path: 'M32 12 C46 12 54 22 54 35 C54 48 46 58 32 58 C18 58 10 48 10 35 C10 22 18 12 32 12 Z',
  },
  {
    id: 'diamond',
    label: 'Diamond',
    cue: 'Cheekbones are the widest point with a narrower forehead and chin.',
    path: 'M32 10 L46 20 L54 36 L44 52 L32 60 L20 52 L10 36 L18 20 Z',
  },
  {
    id: 'oblong_long',
    label: 'Oblong',
    cue: 'Noticeably longer face with straight cheek lines.',
    path: 'M20 8 L44 8 L48 36 L42 60 L22 60 L16 36 Z',
  },
];

export const StyleCalibration: React.FC<StyleCalibrationProps> = ({
  selectedMst = 5,
  selectedUndertone = 'neutral',
  selectedFaceShape = 'oval',
  onApplyCalibration,
}) => {
  const [mst, setMst] = useState<MonkSkinTone>(selectedMst);
  const [undertone, setUndertone] = useState<SkinUndertone>(selectedUndertone);
  const [faceShape, setFaceShape] = useState<FaceShape>(selectedFaceShape);
  const [localSampleNote, setLocalSampleNote] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const previewHex = MST_TILES.find((t) => t.mst === mst)?.hex ?? '#D7BD96';

  // 100% client-side on-device pixel sampling (never uploaded or stored)
  const handleLocalOnlySample = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 24;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(8, 8, 8, 8).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const guessedMst: MonkSkinTone =
          lum > 210 ? 2 : lum > 175 ? 4 : lum > 135 ? 5 : lum > 95 ? 6 : 8;
        const guessedTone: SkinUndertone = r - b > 24 ? 'warm' : b - r > 10 ? 'cool' : 'neutral';
        setMst(guessedMst);
        setUndertone(guessedTone);
        setLocalSampleNote(
          `On-device sample complete (MST ${guessedMst}, ${guessedTone}). Photo stayed strictly in your browser.`
        );
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  };

  const handleSave = () => {
    onApplyCalibration({
      skinToneMst: mst,
      skinUndertone: undertone,
      faceShape,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <section
      aria-label="Visual Style Calibration"
      className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[#2563EB] text-[11px] font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Visual Calibration · Zero Mandatory Photos
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#09090B] mt-2">
            Match visually—never guess terminology
          </h2>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleLocalOnlySample}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-semibold text-[#09090B] cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Optional On-Device Color Picker</span>
          </button>
          <p className="text-[11px] text-[#525866] mt-1">
            Processed 100% on-device, never uploaded.
          </p>
        </div>
      </div>

      {localSampleNote && (
        <p className="text-xs text-[#2563EB] bg-[#F4F6FA] border border-[#2563EB]/30 rounded-xl px-4 py-2.5 font-medium">
          {localSampleNote}
        </p>
      )}

      {/* 1. Visual MST Tiles + Silver vs Gold Undertone Comparison */}
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
          01. Tap the tone closest to your skin, then compare metals &amp; whites
        </p>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {MST_TILES.map((tile) => {
            const active = mst === tile.mst;
            return (
              <button
                key={tile.mst}
                type="button"
                onClick={() => setMst(tile.mst)}
                className={`p-2 rounded-2xl border text-center transition-all cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-[#F4F6FA] ring-2 ring-[#2563EB]/20'
                    : 'border-[#E2E8F0] bg-white hover:border-[#2563EB]/50'
                }`}
              >
                <span
                  className="block w-full h-9 rounded-xl border border-slate-300/80 ring-1 ring-inset ring-slate-900/10"
                  style={{ backgroundColor: tile.hex }}
                />
                <span className="block text-[11px] font-semibold text-[#09090B] mt-1.5">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {UNDERTONE_CARDS.map((card) => {
            const active = undertone === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setUndertone(card.id)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  active
                    ? 'border-[#2563EB] bg-[#F4F6FA] ring-1 ring-[#2563EB]/25'
                    : 'border-[#E2E8F0] bg-white hover:border-[#2563EB]/50'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#09090B]">{card.title}</span>
                    {active && <Check className="w-4 h-4 text-[#2563EB]" />}
                  </div>
                  {/* Visual Swatch Strip against selected MST */}
                  <div className="flex items-center gap-2 py-1.5 px-2.5 rounded-xl bg-white border border-[#E2E8F0]">
                    <ColorSwatch hex={previewHex} label="Your selected tone" size="md" className="w-6 h-6" />
                    <ColorSwatch hex={card.metalHex} label={card.metal} size="md" className="w-6 h-6" />
                    <ColorSwatch hex={card.whiteHex} label={card.whiteSample} size="md" className="w-6 h-6" />
                  </div>
                  <p className="text-[11px] font-semibold text-[#2563EB]">
                    {card.metal} · {card.whiteSample}
                  </p>
                  <p className="text-xs text-[#525866] leading-relaxed">{card.cue}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Minimalist SVG Face Shape Silhouettes */}
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
          02. Tap the silhouette closest to your face proportions
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {FACE_SHAPES.map((shape) => {
            const active = faceShape === shape.id;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => setFaceShape(shape.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col items-center text-center gap-2 ${
                  active
                    ? 'border-[#2563EB] bg-[#F4F6FA] ring-1 ring-[#2563EB]/25'
                    : 'border-[#E2E8F0] bg-white hover:border-[#2563EB]/50'
                }`}
              >
                <svg width="56" height="62" viewBox="0 0 64 70" fill="none" aria-hidden="true">
                  <path
                    d={shape.path}
                    stroke={active ? '#2563EB' : '#525866'}
                    strokeWidth="2.5"
                    fill={active ? 'rgba(37,99,235,0.08)' : '#F4F6FA'}
                  />
                </svg>
                <span className="text-xs font-bold text-[#09090B]">{shape.label}</span>
                <span className="text-[11px] text-[#525866] leading-snug">{shape.cue}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
        <p className="text-xs text-[#525866]">
          No photos stored · All calibration fields remain editable anytime.
        </p>
        <button
          type="button"
          onClick={handleSave}
          className="px-6 py-3 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold cursor-pointer active:scale-95 transition-all"
        >
          {savedToast ? '✓ Calibration Applied' : 'Apply Visual Calibration →'}
        </button>
      </div>
    </section>
  );
};
