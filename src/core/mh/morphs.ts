/**
 * Slider -> morph target mapping for the sculpted body.
 *
 * Three layers, all additive:
 *   - macro:   gender x muscle x body-fat (+ age), MakeHuman's "universal" set
 *   - sliders: the classic BODY_PARAMS that are shape (not proportion) changes
 *   - spec.morphs: raw access to every baked target by name, for fine face /
 *     body sculpting. Pairs ending in -decr/-incr, -down/-up, -in/-out,
 *     -backward/-forward are exposed as ONE signed slider (see MORPH_PARAMS).
 *
 * Weights are never clamped: 1.6 simply extrapolates the target.
 */
import type { CharacterSpec } from '../spec';
import type { MHData } from './data';

type W = Record<string, number>;

/** piecewise-linear min / average / max blend, x = 0.5 is "average" */
function levels(x: number): Record<'min' | 'average' | 'max', number> {
  return x <= 0.5 ? { min: 1 - 2 * x, average: 2 * x, max: 0 } : { min: 0, average: 2 - 2 * x, max: 2 * x - 1 };
}

const PAIRS: [string, string][] = [
  ['-decr', '-incr'], ['-down', '-up'], ['-in', '-out'], ['-backward', '-forward'], ['-compress', '-uncompress'], ['-concave', '-convex'],
];

/** signed helper: v > 0 drives the positive target, v < 0 the negative one */
function signed(out: W, base: string, v: number, neg = '-decr', posSuffix = '-incr') {
  if (v > 0) out[base + posSuffix] = (out[base + posSuffix] ?? 0) + v;
  else if (v < 0) out[base + neg] = (out[base + neg] ?? 0) - v;
}

export function morphWeights(spec: CharacterSpec): W {
  const B = spec.body;
  const out: W = {};
  const add = (name: string, w: number) => { out[name] = (out[name] ?? 0) + w; };

  // ---- macro
  const fem = B.gender ?? 0.5;
  const gender = { female: fem, male: 1 - fem };
  const mus = levels(0.3 + 0.7 * B.muscle);
  const fat = levels(0.35 + 0.65 * B.weight);
  const age = B.age ?? 0;
  for (const g of ['female', 'male'] as const) {
    for (const m of ['min', 'average', 'max'] as const) {
      for (const w of ['min', 'average', 'max'] as const) add(`macro-${g}-${m}-${w}`, gender[g] * mus[m] * fat[w]);
    }
    add(`race-${g}`, gender[g]);
    if (age > 0) add(`age-${g}-old`, gender[g] * age);
    if (age < 0) add(`age-${g}-child`, gender[g] * -age);
  }

  // ---- classic sliders
  add('bust-max', B.bust * (0.35 + 0.65 * fem));
  add('stomach-pregnant-incr', B.belly * 0.9);
  signed(out, 'buttocks-volume', (B.butt - 0.2) * 1.4);
  signed(out, 'chin-width', (B.jaw - 1) * 2);
  signed(out, 'chin-bones', (B.jaw - 1) * 1.2);
  signed(out, 'chin-height', (B.chin - 1) * 2);
  signed(out, 'forehead-scale-vert', (B.cranium - 1) * 1.6);
  signed(out, 'head-back-scale-depth', (B.cranium - 1) * 1.2);
  signed(out, 'eye-scale', (B.eyeSize - 1) * 1.2);
  signed(out, 'eye-trans', (B.eyeSpacing - 1) * 2.5, '-in', '-out');
  signed(out, 'eye-trans', (B.eyeHeight - 1) * 5, '-down', '-up');
  signed(out, 'nose-volume', (B.noseSize - 1) * 1.1);
  signed(out, 'nose-scale-depth', (B.noseSize - 1) * 0.8);
  signed(out, 'mouth-scale-horiz', (B.mouthWidth - 1) * 2);
  signed(out, 'eyebrows-trans', (B.browSize - 1) * 1.2, '-backward', '-forward');
  signed(out, 'ear-scale', (B.earSize - 1) * 1);
  if (B.snout > 0) {
    add('mouth-trans-forward', B.snout * 1.6);
    add('mouth-scale-depth-incr', B.snout * 1.2);
    add('nose-trans-forward', B.snout * 1.0);
    add('chin-prognathism-incr', B.snout * 0.8);
  }
  const ears = spec.features.ears;
  if (ears === 'pointed' || ears === 'cat') add('ear-shape-pointed', 1.2);
  if (ears === 'long' || ears === 'fin') {
    add('ear-shape-pointed', 2.4);
    add('ear-scale-vert-incr', 1.2);
    add('ear-wing-incr', 0.8);
  }

  // ---- raw sculpt sliders
  for (const [id, v] of Object.entries(spec.morphs ?? {})) {
    if (!v) continue;
    const pair = MORPH_INDEX[id];
    if (pair) signed(out, '', v, pair[0], pair[1]);
    else add(id, v);
  }
  return out;
}

export interface MorphParam {
  id: string;
  label: string;
  group: string;
  /** target driven by negative / positive values */
  neg: string;
  pos: string;
}

const MORPH_INDEX: Record<string, [string, string]> = {};
let PARAMS: MorphParam[] | null = null;

const GROUP_LABEL: Record<string, string> = {
  head: 'Head shape', forehead: 'Forehead', eyebrows: 'Brows', eye: 'Eyes', nose: 'Nose', mouth: 'Mouth', cheek: 'Cheeks',
  chin: 'Chin & jaw', ear: 'Ears', neck: 'Neck', torso: 'Torso', stomach: 'Stomach', hip: 'Hips', buttocks: 'Glutes',
  upperarm: 'Arms', lowerarm: 'Arms', hand: 'Hands', upperleg: 'Legs', lowerleg: 'Legs', upperlegs: 'Legs', lowerlegs: 'Legs', leg: 'Legs',
  foot: 'Feet', measure: 'Measurements',
};

/**
 * Every baked detail target as a list of signed sliders (-1 .. 1, 0 = off).
 * Built from the bake's target names, so re-baking with more targets
 * automatically grows this list.
 */
export function morphParams(data: MHData): MorphParam[] {
  if (PARAMS) return PARAMS;
  const names = Object.keys(data.targets).filter((nm) => !/^(macro|race|age|bust)-/.test(nm));
  const set = new Set(names);
  const used = new Set<string>();
  const out: MorphParam[] = [];
  const pretty = (s: string) => s.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  for (const nm of names) {
    if (used.has(nm)) continue;
    let base = nm, neg = '', pos = nm;
    for (const [a, b] of PAIRS) {
      if (nm.endsWith(a) && set.has(nm.slice(0, -a.length) + b)) { base = nm.slice(0, -a.length) + '/' + b.slice(1); neg = nm; pos = nm.slice(0, -a.length) + b; }
      else if (nm.endsWith(b) && set.has(nm.slice(0, -b.length) + a)) { base = nm.slice(0, -b.length) + '/' + b.slice(1); neg = nm.slice(0, -b.length) + a; pos = nm; }
      else continue;
      break;
    }
    used.add(neg).add(pos);
    const id = base.replace('/', '-');
    const group = GROUP_LABEL[nm.split('-')[0]] ?? 'Other';
    const label = pretty(base.replace(/\/(incr|up|out|forward|uncompress|convex)$/, '').replace(/^[a-z]+-/, '')) + (/\/(up)$/.test(base) ? ' (down / up)' : /\/(out)$/.test(base) ? ' (in / out)' : /\/(forward)$/.test(base) ? ' (back / forward)' : '');
    out.push({ id, label, group, neg, pos });
    MORPH_INDEX[id] = [neg, pos];
  }
  out.sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label));
  PARAMS = out;
  return out;
}
