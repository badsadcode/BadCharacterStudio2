/**
 * Garments: skinned clothing generated from the body's own rings.
 *
 * A garment is a recipe of "shells" — body parts cropped to a range and
 * pushed outwards — plus a few purpose-built lofts (skirts, capes).
 * Each garment becomes its own SkinnedMesh so engines can toggle it.
 */
import * as THREE from 'three';
import type { CharacterSpec } from './spec';
import type { Metrics } from './skeleton';
import { MeshBuilder, Part, Ring, Weights, cropRings, offsetRing, chainWeights } from './loft';
import { BodyParts, partSegments, styleExponent } from './body';
import type { SurfaceGarment } from './mh/surface';

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sm = (x: number) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};

export type GarmentLayer = 'Tops' | 'Bottoms' | 'Footwear' | 'Handwear' | 'Outerwear' | 'Full body' | 'Accessories';

export interface GarmentDef {
  id: string;
  name: string;
  layer: GarmentLayer;
  colors: Record<string, string>;
  material?: { roughness?: number; metalness?: number };
  build: (g: GarmentCtx) => void;
}

interface ShellOpts {
  /** crop range along the part (0..1); defaults to the whole part */
  from?: number;
  to?: number;
  /** thickness multiplier along the part (e.g. bell sleeves) */
  grow?: (t: number) => number;
  /** leave the ends open instead of closing them onto the skin */
  openStart?: boolean;
  openEnd?: boolean;
  mask?: (t: number, cu: number, sv: number) => boolean;
}

/** surface garments hug a real body, so they can be much thinner than loft shells */
const SURFACE_THICKNESS = 0.4;

export class GarmentCtx {
  readonly unit: number;
  /** set for sculpted bodies: body-hugging shells are built from the base mesh */
  surface?: SurfaceGarment;
  constructor(
    public mb: MeshBuilder,
    public P: BodyParts,
    public M: Metrics,
    public spec: CharacterSpec,
    private palette: Record<string, string>,
  ) {
    this.unit = M.b * 0.01; // 1 unit of thickness ≈ 1 cm on a 1 m "unit body"
  }

  color(key: string): THREE.Color {
    return new THREE.Color(key.startsWith('#') ? key : this.palette[key] ?? this.palette.primary ?? '#888888');
  }

  /** f (0 hip joint .. 1 neck base) -> t along the torso part */
  torsoT(f: number) {
    return (f + 0.1) / 1.13;
  }

  /** Offset copy of a body part. `off` is in cm-ish units (see `unit`). */
  shell(part: Part | undefined, off: number, colorKey: string, o: ShellOpts = {}) {
    if (!part) return;
    if (this.surface?.accepts(part)) {
      // sculpted body: cut the garment out of the body's own surface instead
      this.surface.shell(part, off * this.unit * SURFACE_THICKNESS, this.color(colorKey), o.from, o.to, o.grow);
      return;
    }
    const from = o.from ?? 0;
    const to = o.to ?? 1;
    const d = off * this.unit;
    const grow = o.grow ?? (() => 1);
    let rings: Ring[] = cropRings(part.rings, from, to).map((r) => offsetRing(r, d * grow(r.t)));
    if (rings.length < 2) return;
    const first = part.rings[0].t, last = part.rings[part.rings.length - 1].t;
    const atStart = from <= first + 1e-6;
    const atEnd = to >= last - 1e-6;
    let domeStart: number | undefined;
    let domeEnd: number | undefined;
    const close = (r: Ring, dt: number): Ring => ({ ...offsetRing(r, -d * grow(r.t) - 0.0015), t: r.t + dt });
    if (atStart && part.domeStart !== undefined) domeStart = part.domeStart ? part.domeStart + d : 0;
    else if (!o.openStart) rings = [close(rings[0], -1e-3), ...rings];
    if (atEnd && part.domeEnd !== undefined) domeEnd = part.domeEnd ? part.domeEnd + d : 0;
    else if (!o.openEnd) rings = [...rings, close(rings[rings.length - 1], 1e-3)];
    const seg = partSegments(this.spec, part.name);
    this.mb.tube(
      { rings, domeStart, domeEnd },
      {
        segments: seg,
        exponent: styleExponent(this.spec),
        color: this.color(colorKey),
        domeSteps: Math.max(1, Math.round(3 * this.spec.style.detail * Math.min(1, seg / 10))),
        mask: o.mask,
      },
    );
  }

  /** same shell on the left and right copy of a limb */
  pair(name: 'arm' | 'leg' | 'foot' | 'thumb', off: number, colorKey: string, o: ShellOpts = {}) {
    const P = this.P as any;
    this.shell(P[name + 'L'], off, colorKey, o);
    this.shell(P[name + 'R'], off, colorKey, o);
  }

  /** arm part t for a fraction of the upper arm (0 shoulder .. 1 elbow) or forearm (1 .. 2 wrist) */
  armT(k: number) {
    const m = this.P.armL.marks;
    return k <= 1 ? m.elbow * k : lerp(m.elbow, m.wrist, k - 1);
  }
  /** leg part t for 0 hip .. 1 knee .. 2 ankle */
  legT(k: number) {
    const m = this.P.legL.marks;
    return k <= 1 ? m.knee * k : lerp(m.knee, 1, k - 1);
  }

  /**
   * A skirt / coat tail: a single tube around both legs from torso height
   * `fTop` down to `hemY` metres above the ground, flaring by `flare`.
   */
  skirt(fTop: number, hemY: number, off: number, flare: number, colorKey: string, o: { openFront?: boolean } = {}) {
    const { M, P } = this;
    const d = off * this.unit;
    const torsoH = M.neckY - M.U;
    const yTop = M.U + fTop * torsoH;
    if (this.surface) {
      this.surface.skirt(yTop, hemY, d * SURFACE_THICKNESS, flare, this.color(colorKey), !!o.openFront);
      return;
    }
    const n = Math.max(4, Math.round(9 * this.spec.style.detail));
    const kneeY = M.U - M.thighLen;
    const rings: Ring[] = [];
    const spineJ = [-1, (M.spineY - M.U) / torsoH, (M.chestY - M.U) / torsoH];
    const [, rx0, rzF0, rzB0] = P.torsoAt(Math.min(fTop, 0.05));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const y = lerp(yTop, hemY, k);
      const f = (y - M.U) / torsoH;
      const below = sm((M.U - y) / (M.U - hemY + 1e-6));
      let rx: number, rzF: number, rzB: number;
      if (f > 0.05) [, rx, rzF, rzB] = P.torsoAt(f);
      else [rx, rzF, rzB] = [rx0, rzF0, rzB0];
      const grow = 1 + flare * below;
      const legK = sm((M.U * 1.03 - y) / (0.3 * M.thighLen)) * 0.9;
      const kneeK = sm((kneeY - y) / (0.4 * M.shinLen)) * 0.65;
      const base = chainWeights(f, spineJ, ['Hips', 'Spine', 'Chest'], 0.09);
      const w = (cu: number): Weights => {
        const side = 0.5 + 0.5 * Math.sign(cu) * sm(Math.abs(cu) / 0.45);
        const out: Weights = base.map(([b, x]) => [b, x * (1 - legK)] as [string, number]);
        for (const [name, share] of [['Left', side], ['Right', 1 - side]] as const) {
          out.push([`${name}UpperLeg`, legK * share * (1 - kneeK)]);
          if (kneeK > 0) out.push([`${name}LowerLeg`, legK * share * kneeK]);
        }
        return out;
      };
      // stay clear of the thighs (and whatever trousers are worn under the skirt)
      const tt = M.r.thighTop * sm((M.U + M.r.thighTop - y) / M.r.thighTop);
      const margin = 0.014 * M.b;
      rings.push({
        c: V(0, y, 0), u: X, v: Z,
        ru: Math.max(rx, M.hipHalf + tt * 1.05) * grow + d + margin,
        rv: [Math.max(rzB, tt * (1.1 + 0.25 * M.body.butt)) * grow + d + margin, Math.max(rzF, tt * 1.08) * grow + d + margin],
        w, t: k, e: 1.2,
      });
    }
    // fold the hem back up a little so the skirt has visible thickness
    const hem = rings[n];
    const inner: Ring = { ...hem, ru: (hem.ru as number) - d * 1.5, rv: [(hem.rv as number[])[0] - d * 1.5, (hem.rv as number[])[1] - d * 1.5], c: hem.c.clone().add(V(0, d * 2, 0)), t: 1.01 };
    const top: Ring = { ...rings[0], ru: (rings[0].ru as number) - d, rv: [(rings[0].rv as number[])[0] - d, (rings[0].rv as number[])[1] - d], t: -0.01 };
    this.mb.tube(
      { rings: [top, ...rings, inner] },
      {
        segments: partSegments(this.spec, 'torso'),
        exponent: styleExponent(this.spec),
        color: this.color(colorKey),
        mask: o.openFront ? (_t, cu, sv) => !(sv > 0.75 && Math.abs(cu) < 0.5) : undefined,
        doubleSided: true,
      },
    );
  }

  /** A cape hanging from the shoulders down the back. */
  cape(length: number, colorKey: string, width = 1) {
    const { M, P } = this;
    const torsoH = M.neckY - M.U;
    const yTop = M.U + 0.95 * torsoH;
    const yEnd = Math.max(M.ankleH * 2, yTop - length);
    const n = Math.max(5, Math.round(10 * this.spec.style.detail));
    const rings: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const y = lerp(yTop, yEnd, k);
      const f = (y - M.U) / torsoH;
      const back = f > -0.05 ? P.torsoAt(Math.max(-0.05, f))[3] : P.torsoAt(-0.05)[3];
      const base: Weights =
        f > 0 ? chainWeights(f, [-1, (M.spineY - M.U) / torsoH, (M.chestY - M.U) / torsoH, (M.upperChestY - M.U) / torsoH], ['Hips', 'Spine', 'Chest', 'UpperChest'], 0.12) : [['Hips', 1]];
      rings.push({
        c: V(0, y, -(back + this.unit * (2.2 + 3 * k)) - 0.04 * M.b * sm(-f * 1.5)),
        u: X, v: Z,
        ru: M.shoulderHalf * width * lerp(0.92, 1.25, k),
        rv: this.unit * 0.7,
        w: base, t: k, e: 2.2,
      });
    }
    this.mb.tube({ rings, domeStart: 0, domeEnd: 0 }, { segments: partSegments(this.spec, 'torso'), exponent: 2, color: this.color(colorKey) });
  }
}

// layer thickness presets (cm-ish)
const UNDER = 0.35, BASE = 0.7, MID = 1.0, OVER = 1.5, ARMOR = 2.0;

const top = (g: GarmentCtx, off: number, sleeve: number, color = 'primary', fBottom = 0.16, grow?: (t: number) => number) => {
  g.shell(g.P.torso, off, color, { from: g.torsoT(fBottom), to: g.torsoT(0.985) });
  if (sleeve > 0) g.pair('arm', off, color, { to: g.armT(sleeve), grow });
};
const pants = (g: GarmentCtx, off: number, length: number, color = 'primary') => {
  g.shell(g.P.torso, off, color, { to: g.torsoT(0.2) });
  g.pair('leg', off, color, { to: g.legT(length) });
};
const cuffs = (g: GarmentCtx, at: number, off: number, color: string, width = 0.12) =>
  g.pair('arm', off, color, { from: g.armT(at - width), to: g.armT(at) });
const belt = (g: GarmentCtx, off: number, color = 'belt', buckle = 'buckle') => {
  g.shell(g.P.torso, off, color, { from: g.torsoT(0.16), to: g.torsoT(0.23) });
  const [, , rzF] = g.P.torsoAt(0.195);
  g.mb.box(V(0, g.M.U + 0.195 * (g.M.neckY - g.M.U), rzF + off * g.unit), V(g.M.b * 0.022, g.M.b * 0.018, g.M.b * 0.006), 'Hips', g.color(buckle));
};

export const GARMENTS: GarmentDef[] = [
  // ------------------------------------------------------------------ tops
  { id: 'tshirt', name: 'T-Shirt', layer: 'Tops', colors: { primary: '#4a78b0' }, build: (g) => top(g, MID, 0.55) },
  { id: 'tank_top', name: 'Tank Top', layer: 'Tops', colors: { primary: '#e8e4dc' }, build: (g) => g.shell(g.P.torso, MID, 'primary', { from: g.torsoT(0.16), to: g.torsoT(0.9) }) },
  { id: 'crop_top', name: 'Crop Top', layer: 'Tops', colors: { primary: '#d05a7a' }, build: (g) => top(g, MID, 0.3, 'primary', 0.5) },
  { id: 'long_sleeve', name: 'Long Sleeve Shirt', layer: 'Tops', colors: { primary: '#8a9a5b' }, build: (g) => top(g, MID, 1.97) },
  {
    id: 'shirt', name: 'Button Shirt', layer: 'Tops', colors: { primary: '#e9e6df', trim: '#c9c5bb' },
    build: (g) => {
      top(g, MID, 1.97);
      cuffs(g, 1.97, MID + 0.35, 'trim');
      g.shell(g.P.neck, MID + 0.5, 'trim', { from: 0.05, to: 0.5, openEnd: true });
    },
  },
  {
    id: 'sweater', name: 'Sweater', layer: 'Tops', colors: { primary: '#a3482f', trim: '#7d3522' },
    build: (g) => {
      top(g, OVER, 1.97, 'primary', 0.12);
      cuffs(g, 1.97, OVER + 0.4, 'trim', 0.16);
      g.shell(g.P.torso, OVER + 0.4, 'trim', { from: g.torsoT(0.1), to: g.torsoT(0.18) });
      g.shell(g.P.neck, OVER + 0.3, 'trim', { from: 0, to: 0.55 });
    },
  },
  {
    id: 'hoodie', name: 'Hoodie', layer: 'Tops', colors: { primary: '#5b6470', trim: '#454c56' },
    build: (g) => {
      top(g, OVER + 0.2, 1.97, 'primary', 0.1);
      cuffs(g, 1.97, OVER + 0.6, 'trim', 0.16);
      g.shell(g.P.torso, OVER + 0.6, 'trim', { from: g.torsoT(0.08), to: g.torsoT(0.16) });
      // hood resting on the shoulders
      const { M } = g;
      g.mb.ellipsoid(V(0, M.neckY + M.b * 0.012, -M.r.chestD * 0.75), V(M.r.neck * 2.5, M.b * 0.05, M.r.neck * 2.0), 'UpperChest', g.color('primary'), 10);
      g.mb.box(V(0, M.U + 0.3 * (M.neckY - M.U), g.P.torsoAt(0.3)[2] + (OVER + 0.5) * g.unit), V(M.r.waistW * 0.55, M.b * 0.035, M.b * 0.004), 'Spine', g.color('trim'));
    },
  },
  {
    id: 'tunic', name: 'Tunic', layer: 'Tops', colors: { primary: '#6f8f4e', trim: '#d8c58a', belt: '#5a3a26', buckle: '#c9a13b' },
    build: (g) => {
      top(g, MID, 0.8, 'primary', 0.2);
      g.skirt(0.24, g.M.U - g.M.thighLen * 0.5, MID, 0.12, 'primary');
      cuffs(g, 0.8, MID + 0.3, 'trim');
      g.shell(g.P.neck, MID + 0.3, 'trim', { from: 0, to: 0.35 });
      belt(g, MID + 0.6);
    },
  },
  {
    id: 'chainmail', name: 'Chainmail Hauberk', layer: 'Tops', colors: { primary: '#9aa0a8', belt: '#3b2a20', buckle: '#c9a13b' }, material: { metalness: 0.75, roughness: 0.5 },
    build: (g) => {
      top(g, MID + 0.2, 1.2, 'primary', 0.2);
      g.skirt(0.24, g.M.U - g.M.thighLen * 0.55, MID + 0.2, 0.1, 'primary');
      belt(g, MID + 0.8);
    },
  },
  // ------------------------------------------------------------- outerwear
  {
    id: 'jacket', name: 'Jacket', layer: 'Outerwear', colors: { primary: '#5a3a26', trim: '#3b2a20' },
    build: (g) => {
      top(g, OVER + 0.5, 1.97, 'primary', 0.1);
      cuffs(g, 1.97, OVER + 0.9, 'trim');
      g.shell(g.P.torso, OVER + 0.9, 'trim', { from: g.torsoT(0.08), to: g.torsoT(0.15) });
      g.shell(g.P.neck, OVER + 1.0, 'trim', { from: 0, to: 0.6, openEnd: true });
    },
  },
  {
    id: 'vest', name: 'Vest', layer: 'Outerwear', colors: { primary: '#6b4a2e', trim: '#c9a13b' },
    build: (g) => {
      g.shell(g.P.torso, OVER + 0.4, 'primary', { from: g.torsoT(0.22), to: g.torsoT(0.93), mask: (_t, cu, sv) => !(sv > 0.8 && Math.abs(cu) < 0.3) });
    },
  },
  {
    id: 'coat', name: 'Long Coat', layer: 'Outerwear', colors: { primary: '#3f4650', trim: '#2c3138', belt: '#22262b', buckle: '#aeb4bd' },
    build: (g) => {
      top(g, OVER + 0.6, 1.97, 'primary', 0.2);
      g.skirt(0.24, g.M.U - g.M.thighLen * 1.15, OVER + 0.6, 0.16, 'primary', { openFront: true });
      cuffs(g, 1.97, OVER + 1.0, 'trim', 0.2);
      g.shell(g.P.neck, OVER + 1.3, 'trim', { from: 0, to: 0.75, openEnd: true });
      belt(g, OVER + 1.1);
    },
  },
  {
    id: 'robe', name: 'Wizard Robe', layer: 'Outerwear', colors: { primary: '#4b3b8f', trim: '#c9a13b', belt: '#c9a13b', buckle: '#f0e2a8' },
    build: (g) => {
      const wrist = g.armT(1.97);
      top(g, OVER, 1.97, 'primary', 0.2, (t) => 1 + 3.2 * sm((t - g.armT(0.6)) / (wrist - g.armT(0.6))));
      g.skirt(0.24, g.M.ankleH * 1.6, OVER, 0.3, 'primary');
      g.shell(g.P.neck, OVER + 0.6, 'trim', { from: 0, to: 0.5, openEnd: true });
      belt(g, OVER + 0.5);
    },
  },
  { id: 'cape', name: 'Cape', layer: 'Outerwear', colors: { primary: '#8a2f2f', trim: '#c9a13b' },
    build: (g) => {
      g.cape(g.M.neckY - g.M.U + g.M.thighLen * 0.9, 'primary');
      g.shell(g.P.neck, OVER + 1.6, 'trim', { from: 0, to: 0.4 });
    },
  },
  { id: 'cloak_short', name: 'Short Cloak', layer: 'Outerwear', colors: { primary: '#3d5a3a', trim: '#2c4129' },
    build: (g) => {
      g.cape((g.M.neckY - g.M.U) * 0.8, 'primary', 1.1);
      g.shell(g.P.torso, OVER + 1.8, 'primary', { from: g.torsoT(0.8), to: g.torsoT(0.99) });
      g.pair('arm', OVER + 1.4, 'primary', { to: g.armT(0.45) });
      g.shell(g.P.neck, OVER + 2.0, 'trim', { from: 0, to: 0.5 });
    },
  },
  {
    id: 'breastplate', name: 'Breastplate', layer: 'Outerwear', colors: { primary: '#aeb4bd', trim: '#c9a13b' }, material: { metalness: 0.9, roughness: 0.35 },
    build: (g) => {
      g.shell(g.P.torso, ARMOR, 'primary', { from: g.torsoT(0.3), to: g.torsoT(0.95) });
      g.shell(g.P.torso, ARMOR + 0.5, 'trim', { from: g.torsoT(0.28), to: g.torsoT(0.34) });
      g.shell(g.P.neck, ARMOR + 0.8, 'trim', { from: 0, to: 0.3, openEnd: true });
    },
  },
  {
    id: 'leather_armor', name: 'Leather Armour', layer: 'Outerwear', colors: { primary: '#6b4a2e', trim: '#3b2a20', belt: '#3b2a20', buckle: '#aeb4bd' },
    build: (g) => {
      g.shell(g.P.torso, OVER + 0.6, 'primary', { from: g.torsoT(0.22), to: g.torsoT(0.95) });
      g.pair('arm', OVER + 0.9, 'trim', { to: g.armT(0.42) });
      g.skirt(0.24, g.M.U - g.M.thighLen * 0.35, OVER + 0.6, 0.14, 'trim');
      belt(g, OVER + 1.1);
    },
  },
  {
    id: 'plate_armor', name: 'Plate Armour', layer: 'Outerwear', colors: { primary: '#aeb4bd', trim: '#6c727b' }, material: { metalness: 0.9, roughness: 0.35 },
    build: (g) => {
      g.shell(g.P.torso, ARMOR, 'primary', { from: g.torsoT(0.26), to: g.torsoT(0.96) });
      g.shell(g.P.torso, ARMOR + 0.3, 'trim', { to: g.torsoT(0.27) });
      g.pair('leg', ARMOR - 0.5, 'trim', { to: g.legT(0.16) });
      g.pair('arm', ARMOR + 1.2, 'primary', { to: g.armT(0.5) });
      g.pair('arm', ARMOR - 0.4, 'trim', { from: g.armT(0.45), to: g.armT(0.92) });
      g.pair('arm', ARMOR, 'primary', { from: g.armT(1.1), to: g.armT(1.95) });
      g.pair('leg', ARMOR, 'primary', { from: g.legT(0.12), to: g.legT(0.9) });
      g.pair('leg', ARMOR + 0.5, 'trim', { from: g.legT(0.86), to: g.legT(1.14) });
      g.pair('leg', ARMOR, 'primary', { from: g.legT(1.1), to: g.legT(1.96) });
      g.shell(g.P.neck, ARMOR + 1, 'trim', { from: 0, to: 0.45, openEnd: true });
    },
  },
  {
    id: 'spacesuit', name: 'Space Suit', layer: 'Full body', colors: { primary: '#e8eaee', trim: '#e07a2f', dark: '#3a3f47' },
    build: (g) => {
      top(g, ARMOR, 1.97, 'primary', 0.1);
      pants(g, ARMOR, 1.97);
      cuffs(g, 1.97, ARMOR + 0.8, 'trim', 0.14);
      cuffs(g, 1.0, ARMOR + 0.5, 'dark', 0.1);
      g.pair('leg', ARMOR + 0.5, 'dark', { from: g.legT(0.92), to: g.legT(1.08) });
      g.shell(g.P.torso, ARMOR + 0.6, 'trim', { from: g.torsoT(0.15), to: g.torsoT(0.22) });
      g.shell(g.P.neck, ARMOR + 2.2, 'dark', { from: 0, to: 0.4 });
    },
  },
  {
    id: 'jumpsuit', name: 'Jumpsuit', layer: 'Full body', colors: { primary: '#d0782a', trim: '#3a3f47', belt: '#3a3f47', buckle: '#aeb4bd' },
    build: (g) => {
      top(g, MID, 1.97, 'primary', 0.1);
      pants(g, MID, 1.97);
      cuffs(g, 1.97, MID + 0.35, 'trim');
      g.shell(g.P.neck, MID + 0.5, 'trim', { from: 0, to: 0.4, openEnd: true });
      belt(g, MID + 0.5);
    },
  },
  {
    id: 'dress', name: 'Dress', layer: 'Full body', colors: { primary: '#b0486a', trim: '#f0e2e6' },
    build: (g) => {
      top(g, MID, 0.3, 'primary', 0.2);
      g.skirt(0.26, g.M.U - g.M.thighLen * 1.2, MID, 0.45, 'primary');
      g.shell(g.P.torso, MID + 0.4, 'trim', { from: g.torsoT(0.3), to: g.torsoT(0.36) });
    },
  },
  // --------------------------------------------------------------- bottoms
  { id: 'pants', name: 'Trousers', layer: 'Bottoms', colors: { primary: '#3d4a63' }, build: (g) => pants(g, BASE, 1.96) },
  { id: 'shorts', name: 'Shorts', layer: 'Bottoms', colors: { primary: '#7a6a4f' }, build: (g) => pants(g, BASE, 0.62) },
  { id: 'briefs', name: 'Briefs', layer: 'Bottoms', colors: { primary: '#e8e4dc' }, build: (g) => pants(g, UNDER, 0.1) },
  { id: 'leggings', name: 'Leggings', layer: 'Bottoms', colors: { primary: '#2b2b33' }, build: (g) => pants(g, UNDER, 1.9) },
  {
    id: 'cargo_pants', name: 'Cargo Trousers', layer: 'Bottoms', colors: { primary: '#5d6b4a', trim: '#4a563b', belt: '#3b2a20', buckle: '#aeb4bd' },
    build: (g) => {
      pants(g, BASE + 0.3, 1.96);
      const { M } = g;
      for (const s of [1, -1]) {
        g.mb.box(V(s * (M.hipHalf + M.r.thigh * 1.0), M.U - M.thighLen * 0.6, 0), V(M.b * 0.012, M.b * 0.04, M.b * 0.032), s > 0 ? 'LeftUpperLeg' : 'RightUpperLeg', g.color('trim'));
      }
      belt(g, BASE + 0.8);
    },
  },
  { id: 'skirt', name: 'Skirt', layer: 'Bottoms', colors: { primary: '#7a3f6b' }, build: (g) => { g.shell(g.P.torso, BASE, 'primary', { to: g.torsoT(0.2) }); g.skirt(0.22, g.M.U - g.M.thighLen * 0.6, BASE, 0.3, 'primary'); } },
  { id: 'long_skirt', name: 'Long Skirt', layer: 'Bottoms', colors: { primary: '#5a4a6b' }, build: (g) => { g.shell(g.P.torso, BASE, 'primary', { to: g.torsoT(0.2) }); g.skirt(0.22, g.M.ankleH * 2.5, BASE, 0.4, 'primary'); } },
  {
    id: 'kilt', name: 'Kilt / War Skirt', layer: 'Bottoms', colors: { primary: '#7a2f2f', belt: '#3b2a20', buckle: '#c9a13b' },
    build: (g) => { g.shell(g.P.torso, BASE, 'primary', { to: g.torsoT(0.2) }); g.skirt(0.22, g.M.U - g.M.thighLen * 0.92, BASE + 0.2, 0.22, 'primary'); belt(g, BASE + 0.9); },
  },
  // -------------------------------------------------------------- footwear
  { id: 'shoes', name: 'Shoes', layer: 'Footwear', colors: { primary: '#3b2a20', sole: '#1e1a17' },
    build: (g) => { g.pair('foot', MID, 'primary'); g.pair('leg', MID, 'primary', { from: g.legT(1.86) }); sole(g, MID); } },
  { id: 'sneakers', name: 'Sneakers', layer: 'Footwear', colors: { primary: '#e8e4dc', sole: '#d0453a' },
    build: (g) => { g.pair('foot', MID + 0.3, 'primary'); g.pair('leg', MID + 0.3, 'primary', { from: g.legT(1.82) }); sole(g, MID + 0.6); } },
  { id: 'boots', name: 'Boots', layer: 'Footwear', colors: { primary: '#4f3520', sole: '#1e1a17', trim: '#3b2a20' },
    build: (g) => { g.pair('foot', MID + 0.2, 'primary'); g.pair('leg', MID + 0.2, 'primary', { from: g.legT(1.5) }); g.pair('leg', MID + 0.6, 'trim', { from: g.legT(1.46), to: g.legT(1.56) }); sole(g, MID + 0.5); } },
  { id: 'high_boots', name: 'High Boots', layer: 'Footwear', colors: { primary: '#2b2b33', sole: '#15151a', trim: '#44444f' },
    build: (g) => { g.pair('foot', MID + 0.2, 'primary'); g.pair('leg', MID + 0.2, 'primary', { from: g.legT(1.08) }); g.pair('leg', MID + 0.6, 'trim', { from: g.legT(1.04), to: g.legT(1.16) }); sole(g, MID + 0.5); } },
  { id: 'armored_boots', name: 'Armoured Boots', layer: 'Footwear', colors: { primary: '#aeb4bd', sole: '#3a3f47', trim: '#6c727b' }, material: { metalness: 0.9, roughness: 0.35 },
    build: (g) => { g.pair('foot', ARMOR, 'primary'); g.pair('leg', ARMOR, 'primary', { from: g.legT(1.2) }); g.pair('leg', ARMOR + 0.5, 'trim', { from: g.legT(1.14), to: g.legT(1.28) }); sole(g, ARMOR + 0.3); } },
  { id: 'socks', name: 'Socks', layer: 'Footwear', colors: { primary: '#e8e4dc' },
    build: (g) => { g.pair('foot', UNDER, 'primary'); g.pair('leg', UNDER, 'primary', { from: g.legT(1.6) }); } },
  // -------------------------------------------------------------- handwear
  { id: 'gloves', name: 'Gloves', layer: 'Handwear', colors: { primary: '#3b2a20' },
    build: (g) => { g.pair('arm', BASE, 'primary', { from: g.armT(1.88) }); g.pair('thumb', BASE, 'primary'); } },
  { id: 'long_gloves', name: 'Long Gloves', layer: 'Handwear', colors: { primary: '#2b2b33' },
    build: (g) => { g.pair('arm', BASE, 'primary', { from: g.armT(1.15) }); g.pair('thumb', BASE, 'primary'); } },
  { id: 'gauntlets', name: 'Gauntlets', layer: 'Handwear', colors: { primary: '#aeb4bd', trim: '#6c727b' }, material: { metalness: 0.9, roughness: 0.35 },
    build: (g) => {
      g.pair('arm', OVER, 'primary', { from: g.armT(1.9) }); g.pair('thumb', OVER, 'primary');
      g.pair('arm', ARMOR + 0.6, 'primary', { from: g.armT(1.3), to: g.armT(1.93), grow: (t) => 1 + 0.6 * (1 - sm((t - g.armT(1.3)) / (g.armT(1.93) - g.armT(1.3)))) });
      cuffs(g, 1.4, ARMOR + 1.4, 'trim', 0.1);
    } },
  { id: 'bracers', name: 'Bracers', layer: 'Handwear', colors: { primary: '#5a3a26', trim: '#c9a13b' },
    build: (g) => { g.pair('arm', MID + 0.5, 'primary', { from: g.armT(1.3), to: g.armT(1.92) }); cuffs(g, 1.38, MID + 0.9, 'trim', 0.08); cuffs(g, 1.92, MID + 0.9, 'trim', 0.08); } },
  { id: 'wraps', name: 'Hand Wraps', layer: 'Handwear', colors: { primary: '#d8d0c0' },
    build: (g) => g.pair('arm', UNDER, 'primary', { from: g.armT(1.6), to: g.P.armL.marks.knuckle }) },
  // ----------------------------------------------------------- accessories
  { id: 'belt', name: 'Belt', layer: 'Accessories', colors: { belt: '#3b2a20', buckle: '#c9a13b' }, build: (g) => belt(g, OVER + 0.3) },
  { id: 'scarf', name: 'Scarf', layer: 'Accessories', colors: { primary: '#b03a3a' },
    build: (g) => {
      g.shell(g.P.neck, OVER + 1.6, 'primary', { from: 0, to: 0.7 });
      const { M } = g;
      g.mb.box(V(M.r.neck * 0.7, M.neckY - M.b * 0.07, g.P.torsoAt(0.85)[2] + g.unit * 2.4), V(M.b * 0.022, M.b * 0.075, M.b * 0.007), 'UpperChest', g.color('primary'), new THREE.Quaternion().setFromAxisAngle(Z, 0.12));
    } },
  { id: 'collar', name: 'Collar / Choker', layer: 'Accessories', colors: { primary: '#22262b' }, build: (g) => g.shell(g.P.neck, BASE, 'primary', { from: 0.3, to: 0.55 }) },
  {
    id: 'hood', name: 'Hood (up)', layer: 'Accessories', colors: { primary: '#3d5a3a' },
    build: (g) => {
      const hh = g.M.hh;
      const rings = g.P.head.rings.map((r) => offsetRing(r, hh * 0.075 + (r.t > 0.5 ? hh * 0.03 : 0)));
      g.mb.tube(
        { rings, domeStart: (g.P.head.domeStart ?? 0), domeEnd: (g.P.head.domeEnd ?? 0) + hh * 0.1 },
        { segments: partSegments(g.spec, 'head'), exponent: styleExponent(g.spec), color: g.color('primary'), doubleSided: true,
          mask: (t, cu, sv) => !(sv > 0.42 && t < 0.86) && t > 0.02 },
      );
      g.shell(g.P.neck, OVER + 2.4, 'primary', { from: 0, to: 1 });
      g.shell(g.P.torso, OVER + 1.8, 'primary', { from: g.torsoT(0.86), to: g.torsoT(1.0) });
    },
  },
  { id: 'loincloth', name: 'Loincloth', layer: 'Bottoms', colors: { primary: '#8a6a3f', belt: '#3b2a20', buckle: '#d8c58a' },
    build: (g) => {
      pants(g, UNDER, 0.08);
      const { M } = g;
      const y = M.U - M.thighLen * 0.22;
      const [, , rzF, rzB] = g.P.torsoAt(0.05);
      g.mb.box(V(0, y, rzF + g.unit * 1.2), V(M.r.hipsW * 0.5, M.thighLen * 0.34, g.unit * 0.5), 'Hips', g.color('primary'));
      g.mb.box(V(0, y, -rzB - g.unit * 1.2), V(M.r.hipsW * 0.5, M.thighLen * 0.34, g.unit * 0.5), 'Hips', g.color('primary'));
      belt(g, BASE + 0.4);
    } },
];

function sole(g: GarmentCtx, off: number) {
  if (g.surface) {
    g.surface.sole(g.color('sole'));
    return;
  }
  // a slab under the foot: reuse the foot rings, squashed to the ground
  for (const part of [g.P.footL, g.P.footR]) {
    const d = off * g.unit;
    const h = g.M.ankleH * 0.28;
    const rings: Ring[] = part.rings.map((r) => ({
      ...r,
      c: V(r.c.x, h / 2 - d * 0.6, r.c.z),
      ru: (r.ru as number) + d * 1.25,
      rv: h / 2,
      e: 3,
    }));
    g.mb.tube(
      { rings, domeStart: (part.domeStart ?? 0) + d, domeEnd: (part.domeEnd ?? 0) + d },
      { segments: partSegments(g.spec, part.name), exponent: 2, color: g.color('sole') },
    );
  }
}

export const GARMENT_BY_ID: Record<string, GarmentDef> = Object.fromEntries(GARMENTS.map((g) => [g.id, g]));
export const GARMENT_LAYERS: GarmentLayer[] = ['Full body', 'Tops', 'Outerwear', 'Bottoms', 'Footwear', 'Handwear', 'Accessories'];
