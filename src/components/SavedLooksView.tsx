import React from 'react';
import { Trash2 } from 'lucide-react';
import { OCCASION_OPTIONS } from '../data/catalog';
import { formatMoney } from '../lib/storage';
import { CurrencyCode, OutfitRecommendation, SavedOutfit } from '../types/styliq';
import { EditorialImage } from './EditorialImage';

interface SavedLooksViewProps {
  savedOutfits: SavedOutfit[];
  currency: CurrencyCode;
  onRemoveSaved: (savedId: string) => void;
  onUpdateNote: (savedId: string, note: string) => void;
  onInspect: (rec: OutfitRecommendation) => void;
  onGoToStyle: () => void;
}

export const SavedLooksView: React.FC<SavedLooksViewProps> = ({
  savedOutfits,
  currency,
  onRemoveSaved,
  onUpdateNote,
  onInspect,
  onGoToStyle,
}) => {
  const occasionLabel = (id: string) =>
    OCCASION_OPTIONS.find((o) => o.id === id)?.label ?? id.replace('_', ' ');

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#09090B]">
      <header className="bg-[#F4F6FA] border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-10">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#2563EB] text-[11px] font-semibold uppercase tracking-[0.14em] mb-3">
            Saved Looks · {savedOutfits.length} Archived
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#09090B]">
            Your saved archive
          </h1>
        </div>
      </header>

      <div className="bg-[#FFFFFF] px-4 sm:px-6 pt-9 pb-20 min-h-[60vh]">
        <div className="max-w-[1200px] mx-auto">

      {savedOutfits.length === 0 ? (
        <div className="mt-10 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-12 text-center max-w-lg mx-auto">
          <h2 className="font-display text-2xl font-medium text-[#141413]">Nothing saved yet</h2>
          <p className="mt-2 text-sm text-[#52524E]">
            Save any look from Style Me to keep it ready for upcoming events.
          </p>
          <button
            type="button"
            onClick={onGoToStyle}
            className="mt-6 px-5 py-2.5 text-sm font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer"
          >
            Open Style Me
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedOutfits.map((entry) => {
            const rec = entry.recommendation;
            return (
              <article
                key={entry.id}
                className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-2xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onInspect(rec)}
                  className="aspect-[3/4] w-full bg-[#EFEFEB] overflow-hidden block cursor-pointer"
                >
                  <EditorialImage
                    src={rec.imageUrl}
                    alt={rec.imageAlt}
                    className="w-full h-full object-cover object-top"
                    fallbackTitle={rec.title}
                    paletteHexes={rec.paletteHexes}
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#6E6E68]">
                      {occasionLabel(rec.occasion)} ·{' '}
                      {new Date(entry.savedAt).toLocaleDateString()}
                    </p>
                    <h2 className="font-display text-2xl font-medium text-[#141413] mt-1">
                      {rec.title}
                    </h2>
                    {rec.incrementalCostInr === 0 ? (
                      <p className="text-xs font-medium text-[#1E5631] mt-1.5">
                        Ready from your closet
                      </p>
                    ) : (
                      <p className="font-mono text-xs text-[#8A5A00] tabular-nums mt-1.5">
                        Est. {formatMoney(rec.incrementalCostInr, currency)} new · {rec.ownedCount}{' '}
                        owned
                      </p>
                    )}

                    <div className="mt-3">
                      <label htmlFor={`note-${entry.id}`} className="sr-only">
                        Personal note for {rec.title}
                      </label>
                      <input
                        id={`note-${entry.id}`}
                        type="text"
                        maxLength={140}
                        value={entry.personalNote}
                        onChange={(e) => onUpdateNote(entry.id, e.target.value)}
                        placeholder="Add a quick note…"
                        className="w-full h-9 px-2.5 text-xs bg-[#F7F7F5] border border-[#E2E2DC] rounded-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFEFEB] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onInspect(rec)}
                      className="text-xs font-semibold text-[#1B3A4B] hover:underline underline-offset-4 cursor-pointer"
                    >
                      Open look
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSaved(entry.id)}
                      aria-label={`Remove ${rec.title} from saved`}
                      className="p-1.5 text-[#52524E] hover:text-[#8B2635] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </div>
      </div>
    </div>
  );
};
