import fs from 'fs';
import path from 'path';
import {
  CATALOG_ITEMS,
  GROOMING_PROTOCOLS,
  OUTFIT_TEMPLATES,
  STYLE_ARCHETYPE_OPTIONS,
} from '../src/data/catalog';
import { DATASET_VERSION, ENGINE_VERSION } from '../src/engine/knowledgeRouter';

const FORBIDDEN_PATTERNS: RegExp[] = [
  /\b\d+(\.\d+)?\s*\/\s*10\b/i,
  /\battractiveness\s+score\b/i,
  /\bskin\s*(lightening|whitening|bleach|fairness\s+cream)\b/i,
  /\bflattering\s+for\s+(fat|chubby|skinny|ugly)\b/i,
  /\bdiagnos(e|is)\b|\bprescrib(e|ed|ing)\b/i,
];

function assertUniqueIds(label: string, ids: string[], errors: string[]): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (!id.trim()) {
      errors.push(`${label}: empty stable_id encountered`);
    } else if (seen.has(id)) {
      errors.push(`${label}: duplicate stable_id "${id}"`);
    }
    seen.add(id);
  }
}

function validate(): void {
  const errors: string[] = [];

  assertUniqueIds(
    'STYLE_ARCHETYPE_OPTIONS',
    STYLE_ARCHETYPE_OPTIONS.map((s) => s.id),
    errors
  );
  assertUniqueIds(
    'CATALOG_ITEMS',
    CATALOG_ITEMS.map((c) => c.id),
    errors
  );
  assertUniqueIds(
    'OUTFIT_TEMPLATES',
    OUTFIT_TEMPLATES.map((t) => t.id),
    errors
  );
  assertUniqueIds(
    'GROOMING_PROTOCOLS',
    GROOMING_PROTOCOLS.map((g) => g.id),
    errors
  );

  const validSlots = new Set(['top', 'bottom', 'layer', 'footwear', 'accessory']);
  const groomingIds = new Set(GROOMING_PROTOCOLS.map((g) => g.id));

  for (const item of CATALOG_ITEMS) {
    if (!validSlots.has(item.slot)) {
      errors.push(`Item ${item.id}: invalid slot "${item.slot}"`);
    }
    if (item.estimatedPriceInr < 0) {
      errors.push(`Item ${item.id}: negative estimatedPriceInr`);
    }
    if (item.estimatedRangeInr[0] > item.estimatedRangeInr[1]) {
      errors.push(`Item ${item.id}: invalid estimatedRangeInr`);
    }
    if (FORBIDDEN_PATTERNS.some((p) => p.test(`${item.name} ${item.fabric}`))) {
      errors.push(`Item ${item.id}: failed safety text check`);
    }
  }

  for (const tpl of OUTFIT_TEMPLATES) {
    if (!groomingIds.has(tpl.groomingId)) {
      errors.push(`Template ${tpl.id}: missing groomingId "${tpl.groomingId}"`);
    }
    if (!tpl.requiredSlots || tpl.requiredSlots.length === 0) {
      errors.push(`Template ${tpl.id}: requiredSlots must not be empty`);
    }
    for (const slot of [...tpl.requiredSlots, ...tpl.optionalSlots]) {
      if (!validSlots.has(slot)) {
        errors.push(`Template ${tpl.id}: invalid slot "${slot}"`);
      }
    }
  }

  if (errors.length > 0) {
    console.error('Seed validation FAILED:\n' + errors.join('\n'));
    process.exit(1);
  }

  const outDir = path.resolve(process.cwd(), 'datasets');
  fs.mkdirSync(outDir, { recursive: true });
  const manifestPath = path.join(outDir, 'styliq_seed_manifest.json');

  const manifest = {
    schemaVersion: '2.0.0',
    engineVersion: ENGINE_VERSION,
    datasetVersion: DATASET_VERSION,
    generatedAt: new Date().toISOString(),
    sourceLicense: 'STYLIQ Original Seed Specification (Internal / Non-Medical)',
    reviewStatus: 'reviewed',
    counts: {
      styleFamilies: STYLE_ARCHETYPE_OPTIONS.length,
      garmentArchetypes: CATALOG_ITEMS.length,
      outfitTemplates: OUTFIT_TEMPLATES.length,
      groomingProtocols: GROOMING_PROTOCOLS.length,
    },
    styleFamilies: STYLE_ARCHETYPE_OPTIONS,
    garmentArchetypes: CATALOG_ITEMS,
    outfitTemplates: OUTFIT_TEMPLATES,
    groomingProtocols: GROOMING_PROTOCOLS,
  };

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(
    JSON.stringify({
      status: 'VALID',
      manifestPath: 'datasets/styliq_seed_manifest.json',
      counts: manifest.counts,
    })
  );
}

validate();
