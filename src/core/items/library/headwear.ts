/**
 * Headwear. Slot `head`: origin at the skull centre, "unit head" scale — the
 * skull is ~1 wide to each side, ~1.2 deep, crown at y ≈ 1.25, brow y ≈ 0.35,
 * chin y ≈ -1.6. Everything that wraps the skull is built from `dome()` /
 * `shell()` with a little clearance so scalp and short hair stay inside.
 */
import * as THREE from 'three';
import type { ItemDef, Kit, PartOpts, V3 } from '../kit';
import { shell, ShellOpts, P2, onHead } from './_shared';

/** skull is deeper than it is wide */
const ZS = 1.2;
const Z0 = -0.07;
const fit: V3 = [1, 1, ZS];
const at0: V3 = [0, 0, Z0];

/** Skull-hugging profile from the rim at y0 up over the crown; `g` = clearance. */
function crownProfile(y0: number, g = 0.08): P2[] {
  const R = 1.07 + g;
  const top = 1.33 + g;
  const pts: P2[] = [[R, y0]];
  for (const [r, y] of [[1, 0.35], [0.985, 0.6], [0.9, 0.9], [0.7, 1.12], [0.4, 1.23], [0, 1.27]] as P2[]) {
    const yy = (y + g * (y / 1.27)) * (1.33 / 1.27);
    if (yy > y0 + 0.03) pts.push([r === 0 ? 0 : r * R, r === 0 ? top : yy]);
  }
  return pts;
}
/** Closed cap over the skull from y0 upwards. */
const dome = (k: Kit, y0: number, o: ShellOpts & { g?: number } = {}) =>
  shell(k, crownProfile(y0, o.g), { seg: 14, at: at0, scale: fit, ...o });
/** A band hugging the head between y0 and y1 (outer + top/bottom faces). */
const band = (k: Kit, y0: number, y1: number, r: number, o: PartOpts & { thick?: number } = {}) => {
  const t = o.thick ?? 0.06;
  return k.lathe([[r - t, y0], [r, y0], [r, y1], [r - t, y1]], { seg: 14, at: at0, scale: fit, ...o });
};
/** Flat-ish brim ring from radius r0 to r1 at height y (double-sided, with thickness). */
const brim = (k: Kit, r0: number, r1: number, y: number, o: PartOpts & { droop?: number; thick?: number } = {}) => {
  const d = o.droop ?? 0;
  const t = o.thick ?? 0.05;
  return k.lathe([[r0, y - t], [r1, y - d - t], [r1, y - d], [r0, y]], { seg: 16, at: at0, scale: fit, ...o });
};
/**
 * Brim that curls up in lobes while the rest stays flat. lobes = 2: both
 * sides roll up (cowboy hat). lobes = 3: three flaps fold up against the
 * crown leaving corners at the front and rear quarters (tricorn).
 * `f0` > 0 draws only the outer part of the same surface (for an edge trim).
 * Two-sided, so it reads from above and below.
 */
function curlBrim(k: Kit, r0: number, r1: number, y: number, curl: number, o: PartOpts = {}, lobes = 2, f0 = 0) {
  const N = lobes === 3 ? 24 : 20, M = f0 ? 1 : 3, t = 0.05;
  const pos: number[] = [];
  const idx: number[] = [];
  for (const side of [0, 1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= M; j++) {
      const f = f0 + (1 - f0) * (j / M);
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const L = lobes === 3 ? Math.pow(0.5 - 0.5 * Math.cos(3 * a), 0.8) : Math.pow(Math.abs(Math.sin(a)), 1.5);
        const fold = lobes === 3 ? 1 - 0.42 * L * f : 1;
        const r = (r0 + (r1 - r0) * f) * fold;
        const lift = curl * f * f * L;
        const off = f0 ? (side ? -t - 0.02 : 0.02) : side ? -t * (1 - f * 0.6) : 0;
        pos.push(r * Math.sin(a), y + lift + off, r * Math.cos(a));
      }
    }
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const a = base + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        if (side) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return k.add(g, o);
}
/** point on the head-fitting ellipse at yaw `a` degrees (0 = front) */
const ring = (r: number, a: number, y: number): V3 => [r * Math.sin((a * Math.PI) / 180), y, r * ZS * Math.cos((a * Math.PI) / 180) + Z0];

export const HEADWEAR_ITEMS: ItemDef[] = [
  {
    id: 'cap_baseball',
    name: 'Baseball Cap',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#2f5fa8', visor: '#1f3f73', accent: '#f1f3f5' },
    tags: ['hat', 'modern', 'casual', 'sport'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.42, { g: 0.07 });
      band(k, 0.42, 0.52, 1.1, { shade: -0.15, thick: 0.1 });
      // visor
      k.cyl(0.95, 0.95, 0.06, { color: 'visor', at: [0, 0.45, 1.25], rot: [9, 0, 0], scale: [0.98, 1, 0.95], seg: 14 });
      k.sphere(0.09, { color: 'accent', at: [0, 1.36, Z0], seg: 6, scale: [1, 0.5, 1] });
      k.box([0.5, 0.3, 0.04], { color: 'accent', at: [0, 0.82, 1.2], rot: [-24, 0, 0] });
    },
  },
  {
    id: 'beanie',
    name: 'Beanie',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#c2452f', band: '#8f2f20', pom: '#f1e6cf' },
    tags: ['hat', 'casual', 'winter'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.3, { g: 0.13 });
      band(k, 0.22, 0.56, 1.2, { color: 'band', thick: 0.14 });
      k.sphere(0.24, { color: 'pom', at: [0, 1.52, Z0], seg: 8 });
    },
  },
  {
    id: 'hat_top',
    name: 'Top Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#22232a', band: '#8a2f2f' },
    tags: ['hat', 'formal', 'gentleman', 'magician'],
    build: (k0) => {
      const k = onHead(k0);
      brim(k, 0.9, 1.6, 0.56, { droop: -0.04 });
      k.lathe([[1.06, 0.52], [1.04, 1.4], [1.12, 2.15], [0, 2.15]], { seg: 16, at: at0, scale: fit });
      band(k, 0.58, 0.86, 1.09, { color: 'band', thick: 0.1 });
    },
  },
  {
    id: 'hat_cowboy',
    name: 'Cowboy Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#8a6238', band: '#3b2a20', accent: '#c9a13b' },
    tags: ['hat', 'western'],
    build: (k0) => {
      const k = onHead(k0);
      // crown with a pinched top
      k.lathe([[1.07, 0.5], [1.04, 1.2], [0.92, 1.68], [0.6, 1.74], [0.3, 1.6], [0, 1.56]], { seg: 14, at: at0, scale: [0.98, 1, ZS] });
      band(k, 0.56, 0.74, 1.1, { color: 'band', thick: 0.1 });
      k.box([0.16, 0.14, 0.05], { color: 'accent', kind: 'metal', at: [0, 0.65, 1.1 * ZS + Z0] });
      // brim: flat front and back, rolled up at the sides
      curlBrim(k, 0.95, 2.05, 0.54, 0.62, { at: at0, scale: [0.95, 1, 1.24] });
    },
  },
  {
    id: 'hat_straw',
    name: 'Straw Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#dcc27a', band: '#b3261e' },
    tags: ['hat', 'farm', 'summer', 'pirate'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[1.08, 0.5], [1.06, 1.0], [0.9, 1.38], [0.5, 1.52], [0, 1.55]], { seg: 14, at: at0, scale: fit });
      brim(k, 0.95, 2.15, 0.56, { droop: 0.1, thick: 0.06 });
      band(k, 0.58, 0.8, 1.11, { color: 'band', thick: 0.1 });
    },
  },
  {
    id: 'hat_conical',
    name: 'Conical Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#c9ad6a', accent: '#6b4a2e' },
    tags: ['hat', 'farm', 'eastern', 'ronin'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[0.2, 0.45], [2.2, 0.38], [2.2, 0.44], [0.06, 1.72], [0, 1.74]], { seg: 16, at: [0, 0.12, Z0], scale: [1, 1, 1.06] });
      k.cyl(0.1, 0.16, 0.12, { color: 'accent', at: [0, 1.86, Z0], seg: 6 });
      for (let i = 0; i < 2; i++) k.torus(0.75 + i * 0.7, 0.03, { color: 'accent', at: [0, 1.41 - i * 0.43, Z0], seg: 8, scale: [1, 1, 1.06] });
    },
  },
  {
    id: 'crown',
    name: 'Crown',
    category: 'Headwear',
    slot: 'head',
    colors: { metal: '#e0b43c', gem: '#c0263a', gem2: '#2e86de' },
    tags: ['royal', 'king', 'queen'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[0.98, 0.62], [1.07, 0.62], [1.1, 1.0], [1.02, 1.0], [0.98, 0.62]], { color: 'metal', kind: 'metal', seg: 16, at: at0, scale: fit });
      band(k, 0.62, 0.72, 1.11, { color: 'metal', kind: 'metal', shade: 0.2, thick: 0.1 });
      for (let i = 0; i < 8; i++) {
        const a = i * 45;
        k.cone(0.2, i % 2 ? 0.34 : 0.52, { color: 'metal', kind: 'metal', at: ring(1.06, a, 0.98), rot: [0, a, 0], seg: 4, scale: [1, 1, 0.3] });
        if (i % 2 === 0) k.sphere(0.07, { color: 'metal', kind: 'metal', shade: 0.3, at: ring(1.06, a, 1.52), seg: 6 });
        k.sphere(0.085, { color: i % 2 ? 'gem2' : 'gem', kind: 'glow', at: ring(1.1, a, 0.84), seg: 6, shade: -0.1 });
      }
    },
  },
  {
    id: 'tiara',
    name: 'Tiara',
    category: 'Headwear',
    slot: 'head',
    colors: { metal: '#dfe3e8', gem: '#7ad7f0' },
    tags: ['royal', 'princess', 'jewellery'],
    build: (k0) => {
      const k = onHead(k0);
      // arc from ear to ear over the front of the head
      k.tube([[-1.22, 0.2, 0.1], [-1.13, 0.84, 0.5], [-0.64, 1.25, 0.86], [0, 1.36, 1.0], [0.64, 1.25, 0.86], [1.13, 0.84, 0.5], [1.22, 0.2, 0.1]], 0.055, { color: 'metal', kind: 'metal', seg: 8 });
      k.cone(0.17, 0.46, { color: 'metal', kind: 'metal', at: [0, 1.36, 1.02], rot: [28, 0, 0], seg: 4, scale: [1, 1, 0.3] });
      k.both((s) => k.cone(0.13, 0.28, { color: 'metal', kind: 'metal', at: [s * 0.4, 1.31, 0.96], rot: [28, 0, s * -14], seg: 4, scale: [1, 1, 0.3] }));
      k.sphere(0.1, { color: 'gem', kind: 'glow', at: [0, 1.48, 1.12], seg: 6 });
    },
  },
  {
    id: 'helm_viking',
    name: 'Horned Helmet',
    category: 'Headwear',
    slot: 'head',
    colors: { metal: '#8f96a0', accent: '#c9a13b', horn: '#efe6d0' },
    tags: ['helmet', 'viking', 'barbarian'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.42, { color: 'metal', kind: 'metal', g: 0.1 });
      band(k, 0.36, 0.58, 1.17, { color: 'accent', kind: 'metal', thick: 0.12 });
      // crest strap + nasal
      k.tube([[0, 0.5, 1.36], [0, 1.1, 1.0], [0, 1.42, 0], [0, 1.1, -1.05], [0, 0.5, -1.42]], 0.08, { color: 'accent', kind: 'metal', seg: 6 });
      k.box([0.2, 0.75, 0.08], { color: 'accent', kind: 'metal', at: [0, 0.05, 1.36] });
      k.both((s) => {
        k.cyl(0.26, 0.3, 0.16, { color: 'accent', kind: 'metal', at: [s * 1.12, 0.85, 0], rot: [0, 0, s * -70], seg: 8 });
        k.tube([[s * 1.1, 0.85, 0], [s * 1.6, 1.0, 0], [s * 1.95, 1.45, 0.05], [s * 1.9, 2.05, 0.12]], [0.24, 0.2, 0.13, 0.03], { color: 'horn', seg: 10 });
      });
    },
  },
  {
    id: 'helm_great',
    name: 'Great Helm',
    category: 'Headwear',
    slot: 'head',
    colors: { metal: '#a3a9b3', accent: '#c9a13b', dark: '#14161a' },
    tags: ['helmet', 'knight', 'crusader', 'full-face'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[1.24, -1.62], [1.3, -0.3], [1.28, 0.75], [1.16, 1.25], [0.6, 1.5], [0, 1.54]], { color: 'metal', kind: 'metal', seg: 14, at: at0, scale: [1, 1, 1.14] });
      k.cyl(1.27, 1.27, 0.08, { color: 'metal', kind: 'metal', shade: -0.4, at: [0, -1.62, Z0], scale: [1, 1, 1.14], seg: 14 });
      // cross-shaped face reinforcement
      k.box([0.16, 2.3, 0.1], { color: 'accent', kind: 'metal', at: [0, -0.35, 1.46] });
      k.both((s) => {
        k.box([0.72, 0.14, 0.1], { color: 'accent', kind: 'metal', at: [s * 0.4, 0.14, 1.4], rot: [0, s * 17, 0] });
        k.box([0.62, 0.1, 0.1], { color: 'dark', at: [s * 0.43, -0.04, 1.385], rot: [0, s * 18, 0] });
        // breaths
        for (let i = 0; i < 3; i++) k.box([0.07, 0.07, 0.06], { color: 'dark', at: [s * 0.42, -0.6 - i * 0.26, 1.385], rot: [0, s * 18, 0] });
      });
    },
  },
  {
    id: 'helm_open',
    name: 'Barbute Helm',
    category: 'Headwear',
    slot: 'head',
    colors: { metal: '#9aa1ab', accent: '#6f7680' },
    tags: ['helmet', 'knight', 'soldier', 'open-face'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.38, { color: 'metal', kind: 'metal', g: 0.11 });
      // sides and back come down to the jaw, open T-shaped face
      shell(k, [[1.16, -1.25], [1.2, -0.4], [1.15, 0.42]], { color: 'metal', kind: 'metal', open: 42, at: at0, scale: fit });
      shell(k, [[1.09, 0.42], [1.14, -0.4], [1.1, -1.25]], { color: 'metal', kind: 'metal', shade: -0.5, open: 42, at: at0, scale: fit });
      band(k, 0.3, 0.46, 1.2, { color: 'accent', kind: 'metal', thick: 0.12 });
      k.box([0.16, 0.8, 0.1], { color: 'accent', kind: 'metal', at: [0, 0.0, 1.36] });
      k.tube([[0, 0.45, 1.38], [0, 1.1, 1.04], [0, 1.42, 0], [0, 1.1, -1.08]], 0.06, { color: 'accent', kind: 'metal', seg: 6 });
    },
  },
  {
    id: 'helm_kettle',
    name: 'Kettle Helm',
    category: 'Headwear',
    slot: 'head',
    colors: { metal: '#8f96a0', strap: '#4a3321' },
    tags: ['helmet', 'soldier', 'guard'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.45, { color: 'metal', kind: 'metal', g: 0.1 });
      brim(k, 1.0, 1.85, 0.56, { color: 'metal', kind: 'metal', droop: 0.34, thick: 0.06 });
      band(k, 0.5, 0.62, 1.16, { color: 'metal', kind: 'metal', shade: -0.3, thick: 0.1 });
      k.tube([[-1.05, 0.4, 0.1], [-1.0, -0.8, 0.35], [0, -1.68, 0.75], [1.0, -0.8, 0.35], [1.05, 0.4, 0.1]], 0.045, { color: 'strap', seg: 6 });
    },
  },
  {
    id: 'hood',
    name: 'Hood',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#3d4a3a', trim: '#2a3328' },
    tags: ['cloth', 'rogue', 'ranger', 'cloak'],
    build: (k0) => {
      const k = onHead(k0);
      // peaked top, closed all round above the brow
      k.lathe([[1.2, 0.5], [1.14, 0.9], [0.88, 1.28], [0.45, 1.5], [0, 1.56]], { seg: 14, at: [0, 0, -0.1], scale: [1, 1, 1.24] });
      // sides and back fall to the shoulders, open at the face
      shell(k, [[1.34, -1.95], [1.16, -1.3], [1.22, -0.4], [1.2, 0.5]], { open: 46, at: [0, 0, -0.1], scale: [1, 1, 1.24] });
      shell(k, [[1.14, 0.5], [1.16, -0.4], [1.1, -1.3], [1.28, -1.95]], { open: 46, shade: -0.45, at: [0, 0, -0.1], scale: [1, 1, 1.24] });
      // rolled edge round the face opening
      k.tube([[-0.86, -1.9, 1.2], [-0.82, -1.0, 1.04], [-0.9, 0.0, 1.0], [-0.6, 0.62, 1.2], [0, 0.78, 1.36], [0.6, 0.62, 1.2], [0.9, 0.0, 1.0], [0.82, -1.0, 1.04], [0.86, -1.9, 1.2]], 0.1, { color: 'trim', seg: 8 });
    },
  },
  {
    id: 'bandana_head',
    name: 'Head Bandana',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#b3261e', accent: '#f1e6cf' },
    tags: ['cloth', 'pirate', 'biker'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.5, { g: 0.1 });
      band(k, 0.44, 0.66, 1.2, { shade: -0.15, thick: 0.1 });
      // knot and tails at the back-right
      k.sphere(0.17, { at: [0.35, 0.5, -1.5], seg: 6, shade: -0.15 });
      k.box([0.2, 0.62, 0.05], { at: [0.5, 0.18, -1.55], rot: [14, 0, 22] });
      k.box([0.18, 0.5, 0.05], { at: [0.25, 0.2, -1.59], rot: [20, 0, -8], shade: -0.1 });
      for (const a of [-40, 0, 40]) k.sphere(0.07, { color: 'accent', at: ring(1.17, a, 0.9), seg: 5, scale: [1, 1, 0.4] });
    },
  },
  {
    id: 'headband',
    name: 'Headband',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#c0263a', accent: '#dfe3e8' },
    tags: ['cloth', 'ninja', 'martial', 'sport'],
    build: (k0) => {
      const k = onHead(k0);
      band(k, 0.5, 0.76, 1.18, { thick: 0.16 });
      k.box([0.5, 0.2, 0.04], { color: 'accent', kind: 'metal', at: [0, 0.63, 1.18 * ZS + Z0 - 0.01] });
      k.sphere(0.13, { at: [0, 0.62, -1.52], seg: 6, shade: -0.15 });
      k.box([0.2, 0.75, 0.04], { at: [0.16, 0.24, -1.58], rot: [16, 0, 14] });
      k.box([0.2, 0.6, 0.04], { at: [-0.14, 0.3, -1.6], rot: [22, 0, -12], shade: -0.1 });
    },
  },
  {
    id: 'hat_tricorn',
    name: 'Tricorn',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#2a2422', trim: '#c9a13b', feather: '#f1e6cf' },
    tags: ['hat', 'pirate', 'captain', 'colonial'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[1.08, 0.5], [1.05, 1.0], [0.85, 1.36], [0.4, 1.5], [0, 1.52]], { seg: 14, at: at0, scale: fit });
      // brim turned up on three sides, corners at the front and both rear quarters
      curlBrim(k, 0.95, 2.25, 0.54, 1.0, { at: at0, scale: [1, 1, 1.1] }, 3);
      curlBrim(k, 0.95, 2.27, 0.54, 1.0, { color: 'trim', at: at0, scale: [1, 1, 1.1] }, 3, 0.9);
      k.extrude([[0, 0], [0.22, 0.3], [0.2, 0.9], [0, 1.25], [-0.16, 0.8], [-0.14, 0.3]], 0.04, { color: 'feather', at: [-1.25, 1.2, -0.3], rot: [-25, 70, 20] });
    },
  },
  {
    id: 'hat_chef',
    name: 'Chef Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#f4f1ea' },
    tags: ['hat', 'cook', 'kitchen'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[1.08, 0.5], [1.07, 1.35], [0, 1.35]], { seg: 14, at: at0, scale: fit, shade: -0.06 });
      k.sphere(1.0, { at: [0, 1.75, Z0], scale: [1.38, 0.62, 1.5], seg: 12 });
      for (let i = 0; i < 6; i++) k.sphere(0.5, { at: ring(0.9, i * 60 + 30, 1.72), scale: [1, 0.9, 1], seg: 6, shade: -0.03 });
    },
  },
  {
    id: 'hard_hat',
    name: 'Hard Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#f2b81c', accent: '#22262c' },
    tags: ['helmet', 'modern', 'builder', 'safety'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.45, { g: 0.14 });
      brim(k, 1.0, 1.32, 0.5, { thick: 0.07 });
      // peak
      k.cyl(0.9, 0.9, 0.07, { at: [0, 0.465, 0.85], scale: [1.05, 1, 0.85], seg: 14 });
      for (const x of [-0.3, 0, 0.3])
        k.tube([[x, 0.6, 1.36 - Math.abs(x) * 0.3], [x, 1.2, 0.95], [x, 1.47 - Math.abs(x) * 0.12, 0], [x, 1.2, -1.0], [x, 0.6, -1.42 + Math.abs(x) * 0.3]], 0.07, { seg: 6, shade: 0.12 });
      k.box([0.3, 0.2, 0.05], { color: 'accent', at: [0, 0.82, 1.33], rot: [-20, 0, 0] });
    },
  },
  {
    id: 'helm_military',
    name: 'Combat Helmet',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#56613f', strap: '#2e2f26', accent: '#3d4530' },
    tags: ['helmet', 'modern', 'military', 'soldier'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.3, { g: 0.13 });
      // flared ear / nape protection, shorter over the brow
      shell(k, [[1.24, -0.3], [1.17, 0.32]], { open: 62, at: at0, scale: fit });
      shell(k, [[1.1, 0.32], [1.17, -0.3]], { open: 62, at: at0, scale: fit, shade: -0.5 });
      band(k, 0.26, 0.36, 1.19, { color: 'accent', thick: 0.1 });
      band(k, 0.62, 0.76, 1.165, { color: 'accent', thick: 0.1 });
      k.tube([[-1.08, 0.0, 0.2], [-0.95, -0.95, 0.5], [0, -1.7, 0.8], [0.95, -0.95, 0.5], [1.08, 0.0, 0.2]], 0.045, { color: 'strap', seg: 6 });
      k.box([0.3, 0.16, 0.1], { color: 'strap', at: [0, -1.7, 0.82] });
    },
  },
  {
    id: 'helm_space',
    name: 'Space Helmet',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#eef0f3', glass: '#8fd0e8', accent: '#d8632e', metal: '#8f96a0' },
    tags: ['helmet', 'sci-fi', 'astronaut', 'full-face'],
    build: (k0) => {
      const k = onHead(k0);
      const c: V3 = [0, -0.15, 0.05];
      const R = 1.75;
      const lat = (a0: number, a1: number, n: number, r = R): P2[] =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
          return [r * Math.cos(a), r * Math.sin(a)] as P2;
        });
      // closed crown and collar, open visor band between
      k.lathe(lat(38, 90, 4), { seg: 16, at: c });
      shell(k, lat(-42, 38, 5), { open: 58, seg: 16, at: c });
      shell(k, lat(38, -42, 5, R - 0.12), { open: 58, seg: 16, at: c, shade: -0.55 });
      k.lathe([[1.0, -1.75], [1.36, -1.7], [R * Math.cos((42 * Math.PI) / 180), -R * Math.sin((42 * Math.PI) / 180)]], { seg: 16, at: c });
      k.cyl(1.1, 1.1, 0.26, { color: 'metal', kind: 'metal', at: [0, -1.95, 0.05], seg: 16 });
      // visor frame
      k.tube([[-1.47, -1.25, 0.82], [-1.5, 0.0, 0.92], [-1.3, 1.0, 0.72], [0, 1.1, 1.38], [1.3, 1.0, 0.72], [1.5, 0.0, 0.92], [1.47, -1.25, 0.82], [0, -1.32, 1.3]], 0.09, { color: 'glass', kind: 'metal', closed: true, seg: 8 });
      k.both((s) => k.cyl(0.32, 0.32, 0.14, { color: 'accent', at: [s * 1.72, -0.15, 0.05], rot: [0, 0, 90], seg: 10 }));
      k.box([0.5, 0.36, 0.3], { color: 'metal', kind: 'metal', at: [0, 1.25, -1.2], rot: [-38, 0, 0] });
    },
  },
  {
    id: 'helm_scifi',
    name: 'Trooper Helmet',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#e3e6ea', accent: '#2b2f36', glow: '#4de3ff' },
    tags: ['helmet', 'sci-fi', 'soldier', 'full-face'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[0.95, -1.7], [1.2, -1.3], [1.3, -0.3], [1.28, 0.6], [1.08, 1.2], [0.55, 1.45], [0, 1.5]], { seg: 14, at: at0, scale: [1, 1, 1.15] });
      k.cyl(0.96, 0.96, 0.08, { color: 'accent', at: [0, -1.7, Z0], scale: [1, 1, 1.15], seg: 14 });
      // wrap-around visor
      k.tube([[-1.24, 0.05, 0.5], [-0.85, -0.02, 1.18], [0, -0.06, 1.5], [0.85, -0.02, 1.18], [1.24, 0.05, 0.5]], 0.17, { color: 'glow', kind: 'glow', seg: 8, scale: [1, 1, 1] });
      k.tube([[-1.26, 0.3, 0.45], [-0.85, 0.24, 1.17], [0, 0.2, 1.5], [0.85, 0.24, 1.17], [1.26, 0.3, 0.45]], 0.1, { color: 'accent', seg: 6 });
      // jaw vents + crest
      k.both((s) => k.box([0.3, 0.5, 0.2], { color: 'accent', at: [s * 0.62, -1.0, 1.2], rot: [0, s * 30, 0] }));
      k.box([0.3, 0.42, 0.14], { color: 'accent', at: [0, -1.05, 1.44] });
      k.tube([[0, 0.7, 1.36], [0, 1.3, 0.8], [0, 1.52, 0], [0, 1.3, -0.9]], 0.09, { color: 'accent', seg: 6 });
      k.both((s) => k.cyl(0.3, 0.3, 0.1, { color: 'accent', at: [s * 1.32, -0.2, 0], rot: [0, 0, 90], seg: 8 }));
    },
  },
  {
    id: 'headphones',
    name: 'Headphones',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#22262c', accent: '#d8324a', pad: '#3a3f47' },
    tags: ['modern', 'music', 'gamer', 'tech'],
    build: (k0) => {
      const k = onHead(k0);
      k.tube([[-1.26, -0.1, 0], [-1.26, 0.85, 0], [-0.76, 1.46, 0], [0, 1.62, 0], [0.76, 1.46, 0], [1.26, 0.85, 0], [1.26, -0.1, 0]], 0.08, { seg: 8, scale: [1, 1, 2.2] });
      k.both((s) => {
        k.cyl(0.42, 0.46, 0.2, { color: 'pad', at: [s * 1.14, -0.3, 0], rot: [0, 0, 90], seg: 10 });
        k.cyl(0.46, 0.4, 0.2, { at: [s * 1.3, -0.3, 0], rot: [0, 0, s * -90], seg: 10 });
        k.cyl(0.24, 0.24, 0.05, { color: 'accent', at: [s * 1.41, -0.3, 0], rot: [0, 0, 90], seg: 10 });
      });
    },
  },
  {
    id: 'ears_cat',
    name: 'Cat Ear Headband',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#3a3a40', inner: '#f2a7b8' },
    tags: ['cute', 'costume', 'animal'],
    build: (k0) => {
      const k = onHead(k0);
      k.tube([[-1.2, 0.0, 0.05], [-1.2, 0.85, 0.1], [-0.72, 1.42, 0.15], [0, 1.58, 0.18], [0.72, 1.42, 0.15], [1.2, 0.85, 0.1], [1.2, 0.0, 0.05]], 0.065, { seg: 8 });
      k.both((s) => {
        k.cone(0.4, 0.78, { at: [s * 0.7, 1.36, 0.15], rot: [0, 0, s * -20], seg: 4, scale: [1, 1, 0.45] });
        k.cone(0.25, 0.52, { color: 'inner', at: [s * 0.71, 1.42, 0.21], rot: [0, 0, s * -20], seg: 4, scale: [1, 1, 0.4] });
      });
    },
  },
  {
    id: 'ears_bunny',
    name: 'Bunny Ear Headband',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#f4f1ea', inner: '#f2a7b8' },
    tags: ['cute', 'costume', 'animal'],
    build: (k0) => {
      const k = onHead(k0);
      k.tube([[-1.2, 0.0, 0.05], [-1.2, 0.85, 0.1], [-0.72, 1.42, 0.15], [0, 1.58, 0.18], [0.72, 1.42, 0.15], [1.2, 0.85, 0.1], [1.2, 0.0, 0.05]], 0.065, { seg: 8 });
      k.both((s) => {
        k.sphere(0.5, { at: [s * 0.52, 2.3, 0.15], rot: [0, 0, s * -10], scale: [0.5, 1.9, 0.26], seg: 8 });
        k.sphere(0.5, { color: 'inner', at: [s * 0.52, 2.3, 0.24], rot: [0, 0, s * -10], scale: [0.28, 1.5, 0.14], seg: 8 });
      });
    },
  },
  {
    id: 'halo',
    name: 'Halo',
    category: 'Headwear',
    slot: 'head',
    alt: { head_top: { pos: [0, -1.25, 0] } },
    colors: { glow: '#ffe27a' },
    tags: ['angel', 'holy', 'magic', 'glow'],
    build: (k0) => {
      const k = onHead(k0);
      k.torus(0.82, 0.075, { color: 'glow', kind: 'glow', at: [0, 2.0, -0.05], rot: [-8, 0, 0], seg: 12 });
    },
  },
  {
    id: 'hat_party',
    name: 'Party Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#2e86de', stripe: '#f2c81c', pom: '#f25c8a' },
    tags: ['hat', 'fun', 'birthday'],
    build: (k0) => {
      const k = onHead(k0);
      const t: V3 = [0.12, 1.12, 0.18];
      const r: V3 = [8, 0, -10];
      k.cone(0.62, 1.5, { at: t, rot: r, seg: 10 });
      k.cyl(0.47, 0.57, 0.16, { color: 'stripe', at: [0.15, 1.34, 0.21], rot: r, seg: 10 });
      k.cyl(0.25, 0.35, 0.16, { color: 'stripe', at: [0.24, 1.86, 0.28], rot: r, seg: 10 });
      k.sphere(0.15, { color: 'pom', at: [0.39, 2.61, 0.39], seg: 6 });
      k.torus(0.62, 0.06, { color: 'pom', at: [0.125, 1.14, 0.183], rot: r, seg: 8 });
    },
  },
  {
    id: 'hat_santa',
    name: 'Santa Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#c0261e', fur: '#f4f1ea' },
    tags: ['hat', 'holiday', 'winter', 'fun'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[1.08, 0.55], [1.02, 0.95], [0.78, 1.4], [0.5, 1.7], [0, 1.72]], { seg: 14, at: at0, scale: fit });
      // drooping tip
      k.tube([[0, 1.45, -0.05], [0.25, 1.85, -0.1], [0.85, 1.95, -0.15], [1.35, 1.55, -0.2], [1.5, 1.05, -0.2]], [0.52, 0.42, 0.3, 0.2, 0.1], { seg: 10 });
      k.sphere(0.24, { color: 'fur', at: [1.52, 0.9, -0.2], seg: 8 });
      k.torus(1.14, 0.2, { color: 'fur', at: [0, 0.56, Z0], scale: [1, 1.1, ZS], seg: 10 });
    },
  },
  {
    id: 'cap_feathered',
    name: 'Feathered Cap',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#3f7a3a', feather: '#c0261e', band: '#2b5228' },
    tags: ['hat', 'archer', 'ranger', 'bard'],
    build: (k0) => {
      const k = onHead(k0);
      k.lathe([[1.08, 0.5], [1.03, 0.95], [0.75, 1.36], [0.3, 1.5], [0, 1.5]], { seg: 14, at: at0, scale: fit });
      // long pointed bill, folded-up back brim
      k.cyl(1.3, 1.3, 0.07, { at: [0, 0.52, 0.72], rot: [6, 180, 0], seg: 3, scale: [0.98, 1, 1.25] });
      shell(k, [[1.1, 0.5], [1.36, 0.95], [1.3, 0.98], [1.08, 0.58]], { color: 'band', open: 75, at: at0, scale: fit });
      k.extrude([[0, 0], [0.16, 0.35], [0.14, 1.2], [0, 1.7], [-0.12, 1.1], [-0.1, 0.35]], 0.04, { color: 'feather', at: [1.12, 0.7, -0.1], rot: [-42, 80, 0] });
    },
  },
  {
    id: 'turban',
    name: 'Turban',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#e8dcc0', gem: '#2fae6b', accent: '#c9a13b' },
    tags: ['cloth', 'desert', 'merchant'],
    build: (k0) => {
      const k = onHead(k0);
      k.sphere(1.0, { at: [0, 0.98, Z0], scale: [1.26, 0.72, 1.44], seg: 12 });
      k.torus(1.06, 0.2, { at: [0, 0.72, Z0], rot: [0, 0, 16], scale: [1, 1, ZS], seg: 9, shade: -0.06 });
      k.torus(1.0, 0.2, { at: [0, 0.98, Z0], rot: [0, 0, -18], scale: [1, 1, ZS], seg: 9, shade: -0.1 });
      k.torus(1.12, 0.17, { at: [0, 0.56, Z0], scale: [1, 1, ZS], seg: 9 });
      k.sphere(0.14, { color: 'gem', kind: 'glow', at: [0, 0.95, 1.42], seg: 6, scale: [1, 1.3, 0.6] });
      k.torus(0.15, 0.04, { color: 'accent', kind: 'metal', at: [0, 0.95, 1.4], rot: [90, 0, 0], seg: 4, scale: [1, 1, 1.3] });
    },
  },
  {
    id: 'cap_pilot',
    name: 'Aviator Cap',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#6b4226', fur: '#e8dcc0', metal: '#aeb4bd', glass: '#f2b25c' },
    tags: ['hat', 'pilot', 'steampunk', 'goggles'],
    build: (k0) => {
      const k = onHead(k0);
      dome(k, 0.5, { g: 0.07 });
      // ear flaps + nape
      shell(k, [[1.07, -1.05], [1.13, -0.3], [1.1, 0.5]], { open: 68, at: at0, scale: fit });
      shell(k, [[1.05, 0.5], [1.07, -0.3], [1.01, -1.05]], { open: 68, at: at0, scale: fit, shade: -0.5 });
      band(k, 0.46, 0.68, 1.14, { color: 'fur', thick: 0.12 });
      // goggles pushed up on the forehead
      band(k, 0.86, 1.0, 1.02, { color: 'primary', shade: -0.4, thick: 0.1 });
      k.both((s) => {
        k.cyl(0.27, 0.27, 0.16, { color: 'metal', kind: 'metal', at: [s * 0.36, 0.92, 1.02], rot: [62, s * 16, 0], seg: 10 });
        k.cyl(0.21, 0.21, 0.02, { color: 'glass', kind: 'glow', at: [s * 0.385, 0.96, 1.095], rot: [62, s * 16, 0], seg: 10, shade: -0.15 });
      });
      k.box([0.2, 0.1, 0.1], { color: 'metal', kind: 'metal', at: [0, 0.9, 1.08], rot: [-28, 0, 0] });
    },
  },
];
