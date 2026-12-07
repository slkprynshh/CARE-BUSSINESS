import React, { useMemo, useState } from 'react';
import { Edit2, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { COLOR_PALETTE_OPTIONS, SAMPLE_STARTER_WARDROBE } from '../data/catalog';
import { formatMoney, SLOT_LABELS } from '../lib/storage';
import {
  ClimateZone,
  CurrencyCode,
  FitPreference,
  GarmentSlot,
  WardrobeItem,
} from '../types/styliq';

interface WardrobeViewProps {
  items: WardrobeItem[];
  currency: CurrencyCode;
  onAddItem: (item: Omit<WardrobeItem, 'id' | 'createdAt'>) => void;
  onUpdateItem: (item: WardrobeItem) => void;
  onDeleteItem: (id: string) => void;
  onClearSamples: () => void;
  onRestoreSamples: () => void;
}

const SLOTS: Array<{ id: GarmentSlot | 'all'; label: string }> = [
  { id: 'all', label: 'All items' },
  { id: 'top', label: 'Tops' },
  { id: 'bottom', label: 'Bottoms' },
  { id: 'layer', label: 'Layers' },
  { id: 'footwear', label: 'Footwear' },
  { id: 'accessory', label: 'Accessories' },
];

const EMPTY_FORM: {
  name: string;
  slot: GarmentSlot;
  colorFamily: string;
  colorHex: string;
  fabric: string;
  fit: FitPreference;
  formality: 1 | 2 | 3 | 4 | 5;
  estimatedValueInr: string;
  climateTags: ClimateZone[];
  notes: string;
} = {
  name: '',
  slot: 'top',
  colorFamily: 'White',
  colorHex: '#FFFFFF',
  fabric: '100% Cotton',
  fit: 'relaxed',
  formality: 3,
  estimatedValueInr: '',
  climateTags: ['hot_humid', 'moderate'],
  notes: '',
};

export const WardrobeView: React.FC<WardrobeViewProps> = ({
  items,
  currency,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onClearSamples,
  onRestoreSamples,
}) => {
  const [slotFilter, setSlotFilter] = useState<GarmentSlot | 'all'>('all');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const hasSamples = items.some((i) => i.isSample);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (slotFilter !== 'all' && item.slot !== slotFilter) return false;
      if (
        q &&
        !`${item.name} ${item.colorFamily} ${item.fabric} ${item.notes ?? ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, slotFilter, search]);

  const totalValue = useMemo(
    () => items.reduce((sum, i) => sum + (i.estimatedValueInr ?? 0), 0),
    [items]
  );

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item: WardrobeItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      slot: item.slot,
      colorFamily: item.colorFamily,
      colorHex: item.colorHex,
      fabric: item.fabric,
      fit: item.fit,
      formality: item.formality,
      estimatedValueInr: item.estimatedValueInr !== undefined ? String(item.estimatedValueInr) : '',
      climateTags: item.climateTags,
      notes: item.notes ?? '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (cleanName.length < 2) {
      setFormError('Please enter a short item name (at least 2 characters).');
      return;
    }
    const val = form.estimatedValueInr.trim() ? Math.max(0, Number(form.estimatedValueInr)) : undefined;
    if (val !== undefined && !Number.isFinite(val)) {
      setFormError('Estimated value must be a valid number.');
      return;
    }

    if (editingId) {
      const prev = items.find((i) => i.id === editingId);
      if (prev) {
        onUpdateItem({
          ...prev,
          name: cleanName,
          slot: form.slot,
          colorFamily: form.colorFamily,
          colorHex: form.colorHex,
          fabric: form.fabric.trim() || 'Cotton',
          fit: form.fit,
          formality: form.formality,
          climateTags: form.climateTags.length > 0 ? form.climateTags : ['moderate'],
          estimatedValueInr: val,
          notes: form.notes.trim() || undefined,
          isSample: false,
        });
      }
    } else {
      onAddItem({
        name: cleanName,
        slot: form.slot,
        colorFamily: form.colorFamily,
        colorHex: form.colorHex,
        fabric: form.fabric.trim() || 'Cotton',
        fit: form.fit,
        formality: form.formality,
        climateTags: form.climateTags.length > 0 ? form.climateTags : ['moderate'],
        estimatedValueInr: val,
        wearCount: 0,
        notes: form.notes.trim() || undefined,
        isSample: false,
      });
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const toggleClimate = (c: ClimateZone) => {
    setForm((prev) => ({
      ...prev,
      climateTags: prev.climateTags.includes(c)
        ? prev.climateTags.filter((x) => x !== c)
        : [...prev.climateTags, c],
    }));
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-12">
      <header className="pb-6 border-b border-[#E2E2DC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#52524E] mb-2">My Wardrobe</p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
            Your closet
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors cursor-pointer min-h-[44px] self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add item</span>
        </button>
      </header>

      {/* Quiet metrics & sample notice */}
      <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-[#52524E]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
          <span>{items.length} pieces</span>
          <span aria-hidden="true">·</span>
          <span>Est. value {formatMoney(totalValue, currency)}</span>
        </div>

        <div className="flex items-center gap-4">
          {hasSamples ? (
            <button
              type="button"
              onClick={onClearSamples}
              className="text-xs text-[#8A5A00] hover:underline underline-offset-4 cursor-pointer"
            >
              Clear samples
            </button>
          ) : (
            items.length === 0 && (
              <button
                type="button"
                onClick={onRestoreSamples}
                className="inline-flex items-center gap-1.5 text-xs text-[#1B3A4B] hover:underline underline-offset-4 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Load {SAMPLE_STARTER_WARDROBE.length} sample items</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Add / Edit Form Panel */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 bg-[#FFFFFF] border border-[#1B3A4B] rounded-sm p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EFEFEB]">
            <h2 className="font-sans text-base font-semibold text-[#141413]">
              {editingId ? 'Edit wardrobe item' : 'Add owned item'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close form"
              className="p-1.5 text-[#52524E] hover:text-[#141413] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="wd-name" className="block text-xs font-medium text-[#141413] mb-1">
                Item name
              </label>
              <input
                id="wd-name"
                type="text"
                maxLength={80}
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Off-White Linen Shirt, Black Loafers"
                className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm"
              />
            </div>

            <div>
              <label htmlFor="wd-slot" className="block text-xs font-medium text-[#141413] mb-1">
                Category
              </label>
              <select
                id="wd-slot"
                value={form.slot}
                onChange={(e) => setForm({ ...form, slot: e.target.value as GarmentSlot })}
                className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm"
              >
                <option value="top">Top / Shirt / Kurta</option>
                <option value="bottom">Bottom / Trousers / Jeans</option>
                <option value="layer">Layer / Blazer / Vest</option>
                <option value="footwear">Footwear</option>
                <option value="accessory">Accessory</option>
              </select>
            </div>

            <div>
              <label htmlFor="wd-color" className="block text-xs font-medium text-[#141413] mb-1">
                Color family
              </label>
              <select
                id="wd-color"
                value={form.colorFamily}
                onChange={(e) => {
                  const found = COLOR_PALETTE_OPTIONS.find((c) => c.name === e.target.value);
                  setForm({
                    ...form,
                    colorFamily: e.target.value,
                    colorHex: found?.hex ?? '#52524E',
                  });
                }}
                className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm"
              >
                {COLOR_PALETTE_OPTIONS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="wd-fabric" className="block text-xs font-medium text-[#141413] mb-1">
                Fabric
              </label>
              <input
                id="wd-fabric"
                type="text"
                maxLength={40}
                value={form.fabric}
                onChange={(e) => setForm({ ...form, fabric: e.target.value })}
                placeholder="e.g. Cotton, Linen, Denim"
                className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm"
              />
            </div>

            <div>
              <label htmlFor="wd-fit" className="block text-xs font-medium text-[#141413] mb-1">
                Fit
              </label>
              <select
                id="wd-fit"
                value={form.fit}
                onChange={(e) => setForm({ ...form, fit: e.target.value as FitPreference })}
                className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm"
              >
                <option value="slim">Slim</option>
                <option value="tailored">Tailored</option>
                <option value="relaxed">Relaxed</option>
                <option value="oversized">Oversized</option>
              </select>
            </div>

            <div>
              <label htmlFor="wd-formality" className="block text-xs font-medium text-[#141413] mb-1">
                Formality
              </label>
              <select
                id="wd-formality"
                value={form.formality}
                onChange={(e) =>
                  setForm({ ...form, formality: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })
                }
                className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm"
              >
                <option value={1}>1 — Casual</option>
                <option value={2}>2 — Relaxed</option>
                <option value={3}>3 — Smart casual</option>
                <option value={4}>4 — Interview / Festive</option>
                <option value={5}>5 — Formal</option>
              </select>
            </div>

            <div>
              <label htmlFor="wd-val" className="block text-xs font-medium text-[#141413] mb-1">
                Price in ₹ (optional)
              </label>
              <input
                id="wd-val"
                type="number"
                min={0}
                value={form.estimatedValueInr}
                onChange={(e) => setForm({ ...form, estimatedValueInr: e.target.value })}
                placeholder="Optional"
                className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
            <span className="font-medium text-[#141413]">Climate:</span>
            {(
              [
                ['hot_humid', 'Hot & Humid'],
                ['dry_heat', 'Dry Heat'],
                ['monsoon', 'Monsoon'],
                ['moderate', 'Moderate'],
                ['cold', 'Cold'],
              ] as Array<[ClimateZone, string]>
            ).map(([id, label]) => (
              <label key={id} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.climateTags.includes(id)}
                  onChange={() => toggleClimate(id)}
                  className="accent-[#1B3A4B]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div>
            <label htmlFor="wd-notes" className="block text-xs font-medium text-[#141413] mb-1">
              Note (optional)
            </label>
            <input
              id="wd-notes"
              type="text"
              maxLength={140}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Tailored hem, dries quickly"
              className="w-full h-10 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm"
            />
          </div>

          {formError && <p className="text-xs text-[#8B2635]">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-[#52524E] hover:text-[#141413] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer"
            >
              {editingId ? 'Save changes' : 'Add to wardrobe'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs + Search */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 bg-[#EFEFEB] p-1 rounded-sm">
          {SLOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlotFilter(s.id)}
              className={`px-3 py-1.5 text-xs rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                slotFilter === s.id
                  ? 'bg-[#FFFFFF] text-[#141413] font-semibold'
                  : 'text-[#52524E] hover:text-[#141413]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#6E6E68] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search closet…"
            aria-label="Search wardrobe items"
            className="w-full h-10 pl-9 pr-3 text-xs bg-[#FFFFFF] border border-[#C9C9C0] rounded-sm"
          />
        </div>
      </div>

      {/* Wardrobe Table / Cards */}
      {filtered.length === 0 ? (
        <div className="mt-8 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-10 text-center">
          <p className="font-display text-2xl text-[#141413]">No matching items</p>
          <p className="text-sm text-[#52524E] mt-1">
            Add a few pieces you already wear and Style Me will build around them.
          </p>
        </div>
      ) : (
        <div className="mt-6 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm divide-y divide-[#EFEFEB]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className="w-6 h-6 mt-0.5 shrink-0 border border-[#C9C9C0] rounded-xs"
                  style={{ backgroundColor: item.colorHex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6E6E68]">
                    <span>{SLOT_LABELS[item.slot]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.colorFamily}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.fabric}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.fit}</span>
                    {item.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8A5A00]">Starter</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#141413] mt-0.5 truncate">{item.name}</p>
                  {item.notes && !item.isSample && (
                    <p className="text-xs text-[#52524E] mt-0.5">{item.notes}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                <div className="text-left sm:text-right font-mono tabular-nums">
                  <p className="text-xs text-[#141413]">
                    {item.estimatedValueInr !== undefined
                      ? formatMoney(item.estimatedValueInr, currency)
                      : '—'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onUpdateItem({ ...item, wearCount: item.wearCount + 1 })}
                    className="text-[11px] text-[#52524E] hover:text-[#1B3A4B] underline underline-offset-2 cursor-pointer"
                    title="Log a wear"
                  >
                    Worn {item.wearCount}×
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => openEdit(item)}
                    className="p-2 text-[#52524E] hover:text-[#141413] hover:bg-[#F7F7F5] rounded-sm cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => onDeleteItem(item.id)}
                    className="p-2 text-[#52524E] hover:text-[#8B2635] hover:bg-[#F7F7F5] rounded-sm cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
