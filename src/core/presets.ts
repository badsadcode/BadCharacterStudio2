/**
 * Presets and the randomiser. Presets are partial specs layered on top of
 * the current character, so they compose: species + body type + style + outfit.
 */
import { BODY_PARAMS, CharacterSpec, PartialSpec, defaultSpec, normalizeSpec, cloneSpec, HAIR_TYPES, BEARD_TYPES } from './spec';
import { GARMENTS } from './garments';

export interface Preset {
  name: string;
  spec: PartialSpec;
  /** reset all body sliders to defaults before applying */
  resetBody?: boolean;
}

export const STYLE_PRESETS: Preset[] = [
  { name: 'Smooth', spec: { style: { segments: 16, squareness: 0, faceted: false, detail: 1, face: 'full' } } },
  { name: 'Hi-Res', spec: { style: { segments: 24, squareness: 0, faceted: false, detail: 1.6, face: 'full' } } },
  { name: 'Low Poly', spec: { style: { segments: 8, squareness: 0.12, faceted: true, detail: 0.6, face: 'full' } } },
  { name: 'Chunky Toon', spec: { style: { segments: 12, squareness: 0.3, faceted: false, detail: 0.85, face: 'dots' } } },
  { name: 'Blocky', spec: { style: { segments: 4, squareness: 1, faceted: true, detail: 0.5, face: 'dots' } } },
  { name: 'Faceted Gem', spec: { style: { segments: 6, squareness: 0, faceted: true, detail: 0.5, face: 'dots' } } },
];

export const BODY_PRESETS: Preset[] = [
  { name: 'Average', resetBody: true, spec: {} },
  { name: 'Athletic', resetBody: true, spec: { body: { muscle: 0.6, weight: 0.05, shoulderWidth: 1.1, waist: 0.92, chestSize: 1.08 } } },
  { name: 'Heroic', resetBody: true, spec: { body: { height: 1.92, muscle: 0.85, weight: 0.05, shoulderWidth: 1.28, chestSize: 1.22, chestDepth: 1.15, waist: 0.9, headSize: 0.92, legLength: 1.06, upperArm: 1.2, forearm: 1.2, neckThickness: 1.25, jaw: 1.12 } } },
  { name: 'Slim', resetBody: true, spec: { body: { muscle: 0.1, weight: 0, bulk: 0.86, shoulderWidth: 0.92, waist: 0.9, hips: 0.92 } } },
  { name: 'Lanky', resetBody: true, spec: { body: { height: 1.95, muscle: 0.1, weight: 0, bulk: 0.8, legLength: 1.14, armLength: 1.14, neckLength: 1.3, shoulderWidth: 0.9 } } },
  { name: 'Curvy', resetBody: true, spec: { body: { height: 1.68, muscle: 0.15, weight: 0.3, shoulderWidth: 0.86, chestSize: 0.9, waist: 0.86, hips: 1.22, bust: 0.6, butt: 0.6, thigh: 1.15, jaw: 0.88, neckThickness: 0.85, upperArm: 0.85, forearm: 0.85, handSize: 0.9, footSize: 0.9 } } },
  { name: 'Heavy', resetBody: true, spec: { body: { muscle: 0.3, weight: 0.85, belly: 0.75, bulk: 1.1, waist: 1.25, hips: 1.15 } } },
  { name: 'Stocky', resetBody: true, spec: { body: { height: 1.6, muscle: 0.6, weight: 0.4, bulk: 1.2, legLength: 0.85, shoulderWidth: 1.2, chestSize: 1.2, neckLength: 0.7, neckThickness: 1.3 } } },
  { name: 'Child', resetBody: true, spec: { body: { height: 1.15, headSize: 1.45, muscle: 0.05, weight: 0.2, legLength: 0.88, shoulderWidth: 0.85, eyeSize: 1.3, jaw: 0.85, neckLength: 0.8, handSize: 1.05, footSize: 1.05 } } },
  { name: 'Chibi', resetBody: true, spec: { body: { height: 1.0, headSize: 2.2, muscle: 0.05, weight: 0.25, legLength: 0.62, armLength: 0.8, torsoLength: 0.8, shoulderWidth: 0.9, eyeSize: 1.9, eyeSpacing: 1.05, noseSize: 0.4, jaw: 0.85, neckLength: 0.4, handSize: 1.4, footSize: 1.4, bulk: 1.25 } } },
  { name: 'Giant', resetBody: true, spec: { body: { height: 2.6, muscle: 0.7, weight: 0.35, bulk: 1.2, headSize: 0.85, shoulderWidth: 1.3, armLength: 1.12, handSize: 1.3, footSize: 1.25, neckThickness: 1.4 } } },
];

export const SPECIES_PRESETS: Preset[] = [
  { name: 'Human', spec: { body: { snout: 0, tusks: 0, earSize: 1, cranium: 1 }, features: { ears: 'round', horns: 'none', tail: 'none' }, colors: { skin: '#d9a47e', skin2: '#e8dccb', mouth: '#8c4a43', roughness: 0.75, metalness: 0 }, style: { face: 'full' } } },
  { name: 'Elf', spec: { body: { snout: 0, tusks: 0, earSize: 1.3, jaw: 0.85, chin: 1.1, neckLength: 1.2, bulk: 0.9, eyeSize: 1.15, muscle: 0.2 }, features: { ears: 'long', horns: 'none', tail: 'none' }, colors: { skin: '#ecd3b8', skin2: '#f3ead9', eyes: '#3f8c6a', mouth: '#a8605a', roughness: 0.7, metalness: 0 } } },
  { name: 'Dwarf', spec: { body: { height: 1.3, legLength: 0.72, armLength: 0.95, bulk: 1.3, muscle: 0.7, weight: 0.45, headSize: 1.25, shoulderWidth: 1.25, chestSize: 1.2, noseSize: 1.7, jaw: 1.2, neckLength: 0.6, neckThickness: 1.4, handSize: 1.3, footSize: 1.25, snout: 0, tusks: 0 }, features: { ears: 'round', horns: 'none', tail: 'none', beard: 'long' }, colors: { skin: '#d49a78', skin2: '#e8dccb', mouth: '#8c4a43', roughness: 0.75, metalness: 0 } } },
  { name: 'Orc', spec: { body: { height: 1.98, muscle: 0.9, weight: 0.3, bulk: 1.15, shoulderWidth: 1.3, chestSize: 1.25, headSize: 1.05, jaw: 1.4, chin: 1.2, tusks: 0.8, noseSize: 1.3, browSize: 1.7, earSize: 1.1, neckThickness: 1.5, upperArm: 1.3, forearm: 1.3, handSize: 1.3, armLength: 1.1, snout: 0.12 }, features: { ears: 'pointed', horns: 'none', tail: 'none' }, colors: { skin: '#6f8f4e', skin2: '#e8dccb', eyes: '#c9412f', mouth: '#4a3a2a', roughness: 0.8, metalness: 0 } } },
  { name: 'Goblin', spec: { body: { height: 1.05, headSize: 1.5, legLength: 0.75, armLength: 1.12, bulk: 0.9, muscle: 0.3, weight: 0.1, earSize: 1.7, noseSize: 1.9, eyeSize: 1.5, jaw: 0.95, chin: 1.3, tusks: 0.2, handSize: 1.35, footSize: 1.35, shoulderWidth: 0.9, neckLength: 0.6, mouthWidth: 1.5 }, features: { ears: 'long', horns: 'none', tail: 'none', hair: 'bald' }, colors: { skin: '#8fae5a', skin2: '#e8dccb', eyes: '#e0b020', mouth: '#4a3a2a', roughness: 0.8, metalness: 0 } } },
  { name: 'Catfolk', spec: { body: { snout: 0.42, earSize: 1.25, eyeSize: 1.35, noseSize: 0.8, tailLength: 1.25, tailThickness: 0.9, jaw: 0.95, tusks: 0, bulk: 0.95, mouthWidth: 0.8 }, features: { ears: 'cat', horns: 'none', tail: 'thin', beard: 'none' }, colors: { skin: '#d8a765', skin2: '#f4ead7', eyes: '#62b34a', mouth: '#5a3a2a', roughness: 0.9, metalness: 0 } } },
  { name: 'Foxfolk', spec: { body: { snout: 0.65, earSize: 1.5, eyeSize: 1.2, noseSize: 0.9, tailLength: 1.4, tailThickness: 1.6, jaw: 0.85, tusks: 0, bulk: 0.92, mouthWidth: 0.7 }, features: { ears: 'cat', horns: 'none', tail: 'fluffy', beard: 'none' }, colors: { skin: '#d0692a', skin2: '#f7efe2', eyes: '#3a2a1a', mouth: '#3a2a1a', roughness: 0.9, metalness: 0 } } },
  { name: 'Lizardfolk', spec: { body: { snout: 0.85, noseSize: 0, eyeSize: 1.1, eyeSpacing: 1.2, tailLength: 1.6, tailThickness: 1.5, jaw: 1.1, hornSize: 0.9, muscle: 0.55, neckThickness: 1.3, neckLength: 1.2, tusks: 0, browSize: 0, handSize: 1.15, footSize: 1.3, mouthWidth: 1.5 }, features: { ears: 'fin', horns: 'spikes', tail: 'thick', hair: 'bald', beard: 'none' }, colors: { skin: '#4f8a63', skin2: '#d9c98a', eyes: '#e0b020', mouth: '#2a3a2a', roughness: 0.55, metalness: 0 } } },
  { name: 'Demon', spec: { body: { muscle: 0.7, hornSize: 1.2, tailLength: 1.3, tailThickness: 0.8, earSize: 1.2, jaw: 1.1, chin: 1.3, tusks: 0.25, browSize: 1.6, snout: 0 }, features: { ears: 'pointed', horns: 'curved', tail: 'thin' }, colors: { skin: '#b0392f', skin2: '#2b2226', eyes: '#f0c020', mouth: '#3a1512', hair: '#1c1416', roughness: 0.65, metalness: 0 } } },
  { name: 'Satyr', spec: { body: { hornSize: 1.1, earSize: 1.2, tailLength: 0.4, tailThickness: 1.4, muscle: 0.5, noseSize: 1.2, snout: 0.1, tusks: 0 }, features: { ears: 'long', horns: 'ram', tail: 'fluffy', beard: 'goatee' }, colors: { skin: '#c79368', skin2: '#e8dcc0', eyes: '#6a4a2a', mouth: '#7a4038', roughness: 0.8, metalness: 0 } } },
  { name: 'Alien', spec: { body: { height: 1.5, headSize: 1.45, cranium: 1.45, jaw: 0.6, chin: 0.8, eyeSize: 2.3, eyeSpacing: 1.15, noseSize: 0, browSize: 0, mouthWidth: 0.5, bulk: 0.72, muscle: 0, weight: 0, neckLength: 1.5, neckThickness: 0.7, armLength: 1.2, handSize: 1.2, hornSize: 0.8, snout: 0, tusks: 0 }, features: { ears: 'none', horns: 'antenna', tail: 'none', hair: 'bald', beard: 'none' }, colors: { skin: '#9fb0a8', skin2: '#6fd0c0', eyes: '#101418', mouth: '#5f6f6a', roughness: 0.45, metalness: 0 }, style: { face: 'dots' } } },
  { name: 'Robot', spec: { body: { muscle: 0.4, weight: 0, noseSize: 0, browSize: 0, jaw: 1.2, shoulderWidth: 1.15, chestSize: 1.1, hornSize: 0.9, snout: 0, tusks: 0, neckThickness: 0.7 }, features: { ears: 'none', horns: 'antenna', tail: 'none', hair: 'bald', beard: 'none' }, colors: { skin: '#aeb4bd', skin2: '#e07a2f', eyes: '#39d0ff', mouth: '#3a3f47', roughness: 0.35, metalness: 0.85 }, style: { face: 'visor', squareness: 0.45 } } },
  { name: 'Undead', spec: { body: { muscle: 0.05, weight: 0, bulk: 0.8, jaw: 0.8, chin: 1.2, eyeSize: 1.2, noseSize: 0.5, neckThickness: 0.7, snout: 0, tusks: 0 }, features: { ears: 'round', horns: 'none', tail: 'none', hair: 'buzz' }, colors: { skin: '#9aa58c', skin2: '#d9d4c0', eyes: '#d0e060', mouth: '#3a3a32', hair: '#3a3a36', roughness: 0.9, metalness: 0 } } },
  { name: 'Ogre', spec: { body: { height: 2.5, muscle: 0.6, weight: 0.8, belly: 0.7, bulk: 1.25, headSize: 0.9, jaw: 1.45, tusks: 0.6, noseSize: 1.8, browSize: 1.8, earSize: 1.3, armLength: 1.15, handSize: 1.4, footSize: 1.3, neckLength: 0.5, neckThickness: 1.6, shoulderWidth: 1.2, legLength: 0.88, snout: 0.1 }, features: { ears: 'pointed', horns: 'nubs', tail: 'none', hair: 'topknot' }, colors: { skin: '#a89878', skin2: '#e8dccb', eyes: '#3a2a1a', mouth: '#4a3a2a', roughness: 0.85, metalness: 0 } } },
];

const A = (item: string, slot: string, extra: object = {}) => ({ item, slot, ...extra });

export const OUTFIT_PRESETS: Preset[] = [
  { name: 'None', spec: { outfit: [], attachments: [] } },
  { name: 'Underwear', spec: { outfit: [{ id: 'briefs' }], attachments: [] } },
  { name: 'Adventurer', spec: { outfit: [{ id: 'tunic' }, { id: 'pants', colors: { primary: '#5a4a3a' } }, { id: 'boots' }, { id: 'bracers' }], attachments: [A('sword_arming', 'hip_l'), A('backpack_adventurer', 'back')] } },
  { name: 'Knight', spec: { outfit: [{ id: 'chainmail' }, { id: 'plate_armor' }, { id: 'armored_boots' }, { id: 'gauntlets' }, { id: 'cape' }], attachments: [A('sword_arming', 'hand_r'), A('shield_round', 'forearm_l')] } },
  { name: 'Wizard', spec: { outfit: [{ id: 'robe' }, { id: 'shoes' }], attachments: [A('hat_wizard', 'head')] } },
  { name: 'Rogue', spec: { outfit: [{ id: 'long_sleeve', colors: { primary: '#2f3a35' } }, { id: 'leather_armor' }, { id: 'leggings' }, { id: 'high_boots' }, { id: 'gloves' }, { id: 'hood', colors: { primary: '#2f3a35' } }], attachments: [] } },
  { name: 'Barbarian', spec: { outfit: [{ id: 'loincloth' }, { id: 'boots' }, { id: 'bracers' }], attachments: [A('axe_hand', 'hand_r')] } },
  { name: 'Peasant', spec: { outfit: [{ id: 'shirt', colors: { primary: '#d8cdb5', trim: '#b9ad92' } }, { id: 'vest' }, { id: 'pants', colors: { primary: '#6b5a44' } }, { id: 'shoes' }], attachments: [] } },
  { name: 'Casual', spec: { outfit: [{ id: 'tshirt' }, { id: 'pants' }, { id: 'sneakers' }], attachments: [] } },
  { name: 'Street', spec: { outfit: [{ id: 'hoodie' }, { id: 'cargo_pants' }, { id: 'sneakers' }], attachments: [] } },
  { name: 'Explorer', spec: { outfit: [{ id: 'shirt', colors: { primary: '#c9b88a', trim: '#a8996e' } }, { id: 'shorts' }, { id: 'boots' }, { id: 'belt' }], attachments: [A('backpack_adventurer', 'back')] } },
  { name: 'Astronaut', spec: { outfit: [{ id: 'spacesuit' }, { id: 'armored_boots', colors: { primary: '#e8eaee', trim: '#e07a2f', sole: '#3a3f47' } }, { id: 'gloves', colors: { primary: '#3a3f47' } }], attachments: [] } },
  { name: 'Mechanic', spec: { outfit: [{ id: 'jumpsuit' }, { id: 'boots' }, { id: 'gloves' }], attachments: [] } },
  { name: 'Noble', spec: { outfit: [{ id: 'dress' }, { id: 'shoes' }, { id: 'long_gloves', colors: { primary: '#f0e2e6' } }], attachments: [] } },
  { name: 'Detective', spec: { outfit: [{ id: 'shirt' }, { id: 'coat' }, { id: 'pants', colors: { primary: '#2c3138' } }, { id: 'shoes' }], attachments: [] } },
];

/** Layer a preset onto an existing character. */
export function applyPreset(spec: CharacterSpec, preset: Preset): CharacterSpec {
  const out = cloneSpec(spec);
  const p = preset.spec as any;
  if (preset.resetBody) {
    // keep species-defining and face sliders, reset the build
    const keep = new Set(['snout', 'tusks', 'earSize', 'hornSize', 'tailLength', 'tailThickness', 'eyeSize', 'eyeSpacing', 'eyeHeight', 'noseSize', 'mouthWidth', 'browSize', 'cranium']);
    for (const d of BODY_PARAMS) if (!keep.has(d.id)) out.body[d.id] = d.def;
  }
  Object.assign(out.body, p.body ?? {});
  Object.assign(out.style, p.style ?? {});
  Object.assign(out.features, p.features ?? {});
  Object.assign(out.colors, p.colors ?? {});
  if (p.outfit) out.outfit = JSON.parse(JSON.stringify(p.outfit));
  if (p.attachments) out.attachments = JSON.parse(JSON.stringify(p.attachments));
  return normalizeSpec(out);
}

/** Small deterministic PRNG so "random seed 42" is reproducible (and scriptable by AIs). */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HAIR_COLORS = ['#1c1416', '#3a2a1e', '#4a3223', '#6b4a2e', '#8a5a2b', '#c9a13b', '#d8c58a', '#a3482f', '#8f8f93', '#e8e4dc', '#3b3f8f', '#b0486a', '#3d7a5a'];
const SKIN_TONES = ['#f1d3b8', '#e7bd98', '#d9a47e', '#c68e64', '#a9714b', '#8a5a3a', '#6b4329', '#4f3020'];
const CLOTH = ['#4a78b0', '#8a2f2f', '#6f8f4e', '#3d4a63', '#5a3a26', '#e8e4dc', '#2b2b33', '#c9a13b', '#7a3f6b', '#d0782a', '#3d5a3a', '#5b6470', '#b0486a', '#3b3f8f'];

export interface RandomOptions {
  seed?: number;
  /** keep these sections of the current character */
  keepOutfit?: boolean;
  keepStyle?: boolean;
  species?: string;
}

export function randomSpec(base: CharacterSpec | null, o: RandomOptions = {}): CharacterSpec {
  const seed = o.seed ?? Math.floor(Math.random() * 1e9);
  const r = rng(seed);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
  let spec = base ? cloneSpec(base) : defaultSpec();
  const species = o.species ? SPECIES_PRESETS.find((s) => s.name === o.species) ?? SPECIES_PRESETS[0] : r() < 0.45 ? SPECIES_PRESETS[0] : pick(SPECIES_PRESETS);
  spec.body = defaultSpec().body;
  spec.features = defaultSpec().features;
  spec = applyPreset(spec, species);
  if (species.name === 'Human' || species.name === 'Elf' || species.name === 'Dwarf') spec.colors.skin = pick(SKIN_TONES);
  spec.colors.hair = pick(HAIR_COLORS);
  // jitter every slider a little around wherever the species put it
  for (const d of BODY_PARAMS) {
    if (['snout', 'tusks', 'belly', 'bust'].includes(d.id)) continue;
    const span = (d.max - d.min) * (d.id === 'height' ? 0.06 : 0.09);
    const g = (r() + r() + r()) / 1.5 - 1; // roughly normal, -1..1
    spec.body[d.id] = Math.min(d.max, Math.max(d.min, spec.body[d.id] + g * span));
  }
  spec.body.muscle = Math.min(1, Math.max(0, spec.body.muscle + (r() - 0.4) * 0.5));
  spec.body.weight = Math.min(1, Math.max(0, spec.body.weight + (r() - 0.5) * 0.5));
  spec.body.belly = spec.body.weight > 0.5 ? r() * 0.7 : 0;
  spec.body.bust = r() < 0.4 ? 0.3 + r() * 0.5 : 0;
  if (!['bald'].includes(species.spec.features?.hair ?? '')) spec.features.hair = pick(HAIR_TYPES);
  if (!species.spec.features?.beard) spec.features.beard = spec.body.bust > 0 ? 'none' : r() < 0.6 ? 'none' : pick(BEARD_TYPES);
  if (!o.keepOutfit) {
    const byLayer = (layer: string) => GARMENTS.filter((g) => g.layer === layer);
    const outfit: { id: string; colors?: Record<string, string> }[] = [];
    const wear = (id: string) => outfit.push({ id, colors: { primary: pick(CLOTH) } });
    if (r() < 0.18) wear(pick(byLayer('Full body')).id);
    else {
      wear(pick(byLayer('Tops')).id);
      wear(pick(byLayer('Bottoms').filter((g) => g.id !== 'briefs')).id);
    }
    if (r() < 0.45) wear(pick(byLayer('Outerwear')).id);
    if (r() < 0.9) outfit.push({ id: pick(byLayer('Footwear')).id });
    if (r() < 0.35) outfit.push({ id: pick(byLayer('Handwear')).id });
    if (r() < 0.25) wear(pick(byLayer('Accessories')).id);
    spec.outfit = outfit;
    spec.attachments = [];
  } else if (base) {
    spec.outfit = base.outfit;
    spec.attachments = base.attachments;
  }
  if (!o.keepStyle && base) spec.style = { ...base.style, face: spec.style.face };
  spec.name = `${species.name} ${seed % 10000}`;
  return normalizeSpec(spec);
}
