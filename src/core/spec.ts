/**
 * CharacterSpec — the single source of truth for a character.
 *
 * Everything the studio produces (mesh, rig, clothes, attachments, animations)
 * is a pure function of this JSON document. Humans edit it through the UI,
 * AIs edit it as JSON (see docs/SPEC.md) and feed it to the CLI or to
 * `window.studio` in the browser.
 */

export type Vec3 = [number, number, number];

export interface ParamDef {
  id: string;
  label: string;
  group: string;
  min: number;
  max: number;
  def: number;
  step?: number;
  hint?: string;
}

const p = (
  group: string,
  id: string,
  label: string,
  min: number,
  max: number,
  def: number,
  hint?: string,
): ParamDef => ({ id, label, group, min, max, def, step: (max - min) / 200, hint });

/** Every body slider. Drives the UI, the randomiser and the docs. */
export const BODY_PARAMS: ParamDef[] = [
  p('Overall', 'height', 'Height (m)', 0.6, 2.8, 1.78, 'Total standing height in metres'),
  p('Overall', 'muscle', 'Muscle', 0, 1, 0.3),
  p('Overall', 'weight', 'Body fat', 0, 1, 0.15),
  p('Overall', 'gender', 'Masculine / feminine', 0, 1, 0.25, 'Sculpted body only: 0 = masculine build, 1 = feminine build'),
  p('Overall', 'age', 'Age', -1, 1, 0, 'Sculpted body only: -1 = child, 0 = young adult, 1 = old'),
  p('Overall', 'bulk', 'Frame bulk', 0.7, 1.5, 1, 'Scales every girth at once'),

  p('Head', 'headSize', 'Head size', 0.7, 2.4, 1),
  p('Head', 'headWidth', 'Head width', 0.75, 1.4, 1),
  p('Head', 'headDepth', 'Head depth', 0.75, 1.4, 1),
  p('Head', 'jaw', 'Jaw width', 0.6, 1.5, 1),
  p('Head', 'chin', 'Chin length', 0.6, 1.6, 1),
  p('Head', 'cranium', 'Cranium size', 0.8, 1.6, 1, 'Enlarges the skull above the brow'),
  p('Head', 'neckLength', 'Neck length', 0.3, 2.2, 1),
  p('Head', 'neckThickness', 'Neck thickness', 0.6, 1.8, 1),

  p('Face', 'eyeSize', 'Eye size', 0.5, 2.5, 1),
  p('Face', 'eyeSpacing', 'Eye spacing', 0.6, 1.5, 1),
  p('Face', 'eyeHeight', 'Eye height', 0.8, 1.2, 1),
  p('Face', 'noseSize', 'Nose size', 0, 2.5, 1),
  p('Face', 'mouthWidth', 'Mouth width', 0.4, 1.8, 1),
  p('Face', 'browSize', 'Brow size', 0, 2, 1),
  p('Face', 'snout', 'Snout / muzzle', 0, 1, 0, 'Pushes the lower face forward for beast folk'),
  p('Face', 'tusks', 'Tusks', 0, 1, 0),

  p('Torso', 'torsoLength', 'Torso length', 0.6, 1.5, 1),
  p('Torso', 'shoulderWidth', 'Shoulder width', 0.6, 1.7, 1),
  p('Torso', 'chestSize', 'Chest width', 0.6, 1.7, 1),
  p('Torso', 'chestDepth', 'Chest depth', 0.6, 1.7, 1),
  p('Torso', 'waist', 'Waist', 0.6, 1.8, 1),
  p('Torso', 'hips', 'Hip width', 0.6, 1.7, 1),
  p('Torso', 'belly', 'Belly', 0, 1, 0),
  p('Torso', 'bust', 'Bust', 0, 1, 0),
  p('Torso', 'butt', 'Glutes', 0, 1, 0.2),

  p('Arms', 'armLength', 'Arm length', 0.6, 1.6, 1),
  p('Arms', 'upperArm', 'Upper arm girth', 0.5, 2.2, 1),
  p('Arms', 'forearm', 'Forearm girth', 0.5, 2.2, 1),
  p('Arms', 'handSize', 'Hand size', 0.6, 2.2, 1),

  p('Legs', 'legLength', 'Leg length', 0.5, 1.5, 1),
  p('Legs', 'thigh', 'Thigh girth', 0.5, 2, 1),
  p('Legs', 'calf', 'Calf girth', 0.5, 2, 1),
  p('Legs', 'footSize', 'Foot size', 0.6, 2, 1),

  p('Features', 'earSize', 'Ear size', 0.3, 3, 1),
  p('Features', 'hornSize', 'Horn size', 0.3, 2.5, 1),
  p('Features', 'tailLength', 'Tail length', 0.3, 2, 1),
  p('Features', 'tailThickness', 'Tail thickness', 0.4, 2.5, 1),
];

export const EAR_TYPES = ['round', 'pointed', 'long', 'cat', 'fin', 'none'] as const;
export const HORN_TYPES = ['none', 'nubs', 'curved', 'ram', 'antenna', 'spikes'] as const;
export const TAIL_TYPES = ['none', 'thin', 'thick', 'fluffy'] as const;
export const HAIR_TYPES = [
  'bald', 'buzz', 'short', 'sidepart', 'bob', 'long', 'ponytail', 'bun', 'mohawk', 'spiky', 'afro', 'topknot',
] as const;
export const BEARD_TYPES = ['none', 'stubble', 'goatee', 'full', 'long', 'mustache'] as const;
export const FACE_TYPES = ['full', 'dots', 'visor', 'none'] as const;

export const BODY_ENGINES = ['sculpted', 'primitive'] as const;

export interface StyleSpec {
  /** Radial segments of every limb. 4 = blocky, 6-8 = low poly, 12+ = smooth. */
  segments: number;
  /** 0 = round cross-sections, 1 = square (superellipse exponent). */
  squareness: number;
  /** Flat shaded facets instead of smooth normals. */
  faceted: boolean;
  /** Multiplier on the number of rings along each limb. */
  detail: number;
  face: (typeof FACE_TYPES)[number];
  /**
   * Which body generator to use.
   *  - 'sculpted'  : the anatomical base mesh (MakeHuman, CC0) + morph targets
   *  - 'primitive' : lofted tubes — for blocky / low-poly / toy styles
   */
  body: (typeof BODY_ENGINES)[number];
}

export interface FeatureSpec {
  ears: (typeof EAR_TYPES)[number];
  horns: (typeof HORN_TYPES)[number];
  tail: (typeof TAIL_TYPES)[number];
  hair: (typeof HAIR_TYPES)[number];
  beard: (typeof BEARD_TYPES)[number];
}

export interface ColorSpec {
  skin: string;
  skin2: string; // secondary skin tone: horns, claws, tail tip, robot trim
  eyes: string;
  hair: string;
  mouth: string;
  /** Surface finish of the skin. */
  roughness: number;
  metalness: number;
}

export interface GarmentInstance {
  id: string;
  colors?: Record<string, string>;
}

export interface AttachmentInstance {
  /** Unique within the character. */
  uid: string;
  /** Library item id, or `custom:<assetId>` for an imported GLB. */
  item: string;
  slot: string;
  pos?: Vec3; // metres, in slot space
  rot?: Vec3; // degrees, XYZ euler in slot space
  scale?: number;
  colors?: Record<string, string>;
}

export interface CustomAsset {
  name: string;
  /** base64 encoded .glb */
  data: string;
}

export interface ExportSpec {
  /** 'all' or a list of clip ids. */
  clips: 'all' | string[];
  fps: number;
  /** Put forward travel on the Root bone instead of animating in place. */
  rootMotion: boolean;
  /** Emit empty `slot_*` nodes for every attachment point. */
  includeSlots: boolean;
  /** Bake the currently equipped attachments into the file. */
  includeAttachments: boolean;
}

export interface CharacterSpec {
  version: 1;
  name: string;
  body: Record<string, number>;
  /** fine sculpting: signed weights of morph sliders / raw target names (sculpted body only) */
  morphs: Record<string, number>;
  style: StyleSpec;
  features: FeatureSpec;
  colors: ColorSpec;
  outfit: GarmentInstance[];
  attachments: AttachmentInstance[];
  assets: Record<string, CustomAsset>;
  export: ExportSpec;
}

export function defaultBody(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const d of BODY_PARAMS) out[d.id] = d.def;
  return out;
}

export function defaultSpec(): CharacterSpec {
  return {
    version: 1,
    name: 'Character',
    body: defaultBody(),
    morphs: {},
    style: { segments: 16, squareness: 0, faceted: false, detail: 1, face: 'full', body: 'sculpted' },
    features: { ears: 'round', horns: 'none', tail: 'none', hair: 'short', beard: 'none' },
    colors: {
      skin: '#d9a47e',
      skin2: '#e8dccb',
      eyes: '#3f6b8c',
      hair: '#4a3223',
      mouth: '#8c4a43',
      roughness: 0.75,
      metalness: 0,
    },
    outfit: [],
    attachments: [],
    assets: {},
    export: { clips: 'all', fps: 30, rootMotion: false, includeSlots: true, includeAttachments: true },
  };
}

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };
export type PartialSpec = DeepPartial<CharacterSpec>;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Turn any partial / sloppy / AI-written spec into a complete valid one.
 * Unknown keys are dropped, numbers are clamped to slider ranges.
 */
export function normalizeSpec(input: PartialSpec | undefined | null): CharacterSpec {
  const base = defaultSpec();
  const src = (input ?? {}) as any;
  const out = base;
  if (typeof src.name === 'string') out.name = src.name.slice(0, 80);
  for (const d of BODY_PARAMS) {
    const v = src.body?.[d.id];
    if (typeof v === 'number' && isFinite(v)) out.body[d.id] = clamp(v, d.min, d.max);
  }
  if (src.morphs && typeof src.morphs === 'object') {
    for (const [k, v] of Object.entries(src.morphs)) {
      if (typeof v === 'number' && isFinite(v) && v !== 0 && /^[\w-]{1,80}$/.test(k)) out.morphs[k] = clamp(v, -4, 4);
    }
  }
  if (src.style) {
    const s = src.style;
    if (typeof s.segments === 'number') out.style.segments = Math.round(clamp(s.segments, 4, 32));
    if (typeof s.squareness === 'number') out.style.squareness = clamp(s.squareness, 0, 1);
    if (typeof s.faceted === 'boolean') out.style.faceted = s.faceted;
    if (typeof s.detail === 'number') out.style.detail = clamp(s.detail, 0.4, 2);
    if (FACE_TYPES.includes(s.face)) out.style.face = s.face;
    if (BODY_ENGINES.includes(s.body)) out.style.body = s.body;
  }
  if (src.features) {
    const f = src.features;
    if (EAR_TYPES.includes(f.ears)) out.features.ears = f.ears;
    if (HORN_TYPES.includes(f.horns)) out.features.horns = f.horns;
    if (TAIL_TYPES.includes(f.tail)) out.features.tail = f.tail;
    if (HAIR_TYPES.includes(f.hair)) out.features.hair = f.hair;
    if (BEARD_TYPES.includes(f.beard)) out.features.beard = f.beard;
  }
  if (src.colors) {
    for (const k of ['skin', 'skin2', 'eyes', 'hair', 'mouth'] as const) {
      if (typeof src.colors[k] === 'string' && /^#[0-9a-fA-F]{6}$/.test(src.colors[k])) out.colors[k] = src.colors[k];
    }
    if (typeof src.colors.roughness === 'number') out.colors.roughness = clamp(src.colors.roughness, 0, 1);
    if (typeof src.colors.metalness === 'number') out.colors.metalness = clamp(src.colors.metalness, 0, 1);
  }
  if (Array.isArray(src.outfit)) {
    out.outfit = src.outfit
      .filter((g: any) => g && typeof g.id === 'string')
      .map((g: any) => ({ id: g.id, colors: g.colors ? { ...g.colors } : undefined }));
  }
  if (Array.isArray(src.attachments)) {
    let n = 0;
    out.attachments = src.attachments
      .filter((a: any) => a && typeof a.item === 'string' && typeof a.slot === 'string')
      .map((a: any) => ({
        uid: typeof a.uid === 'string' ? a.uid : `a${++n}_${Math.random().toString(36).slice(2, 7)}`,
        item: a.item,
        slot: a.slot,
        pos: vec3(a.pos, [0, 0, 0]),
        rot: vec3(a.rot, [0, 0, 0]),
        scale: typeof a.scale === 'number' ? clamp(a.scale, 0.01, 100) : 1,
        colors: a.colors ? { ...a.colors } : undefined,
      }));
  }
  if (src.assets && typeof src.assets === 'object') {
    for (const [k, v] of Object.entries<any>(src.assets)) {
      if (v && typeof v.data === 'string') out.assets[k] = { name: String(v.name ?? k), data: v.data };
    }
  }
  if (src.export) {
    const e = src.export;
    if (e.clips === 'all' || Array.isArray(e.clips)) out.export.clips = e.clips;
    if (typeof e.fps === 'number') out.export.fps = Math.round(clamp(e.fps, 10, 60));
    for (const k of ['rootMotion', 'includeSlots', 'includeAttachments'] as const) {
      if (typeof e[k] === 'boolean') out.export[k] = e[k];
    }
  }
  return out;
}

function vec3(v: any, def: Vec3): Vec3 {
  if (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && isFinite(n))) return [v[0], v[1], v[2]];
  return [...def] as Vec3;
}

export function cloneSpec(spec: CharacterSpec): CharacterSpec {
  return JSON.parse(JSON.stringify(spec));
}
