/**
 * Rigid armour pieces and worn accessories.
 *   shoulder_l: origin on top of the shoulder, +X away from the neck, +Y up
 *               (auto-turned for the right side, so pauldrons are authored
 *               symmetric front/back and extending along +X).
 *   forearm_l:  origin on the outside of the forearm, +Y to the elbow; the
 *               arm's axis is ARM_AXIS behind the origin.
 *   shin_l / thigh_l: origin on the front of the shin / outside of the
 *               thigh, +Z away from the leg.
 *   neck: origin at the centre of the neck base; chest: on the sternum.
 */
import type { ItemDef, Kit, PartOpts, V3 } from '../kit';
import { shell, polar, P2 } from './_shared';

/** limb centre lines relative to their slot origins (metres, reference body) */
const ARM_AXIS = -0.038;
const SHIN_AXIS = -0.052;
const THIGH_AXIS = -0.084;

/** sleeve round the forearm: [radius, y] profile about the arm axis */
const sleeve = (k: Kit, profile: P2[], o: PartOpts = {}) => k.lathe(profile, { seg: 10, at: [0, 0, ARM_AXIS], ...o });
/** partial shell about a vertical limb axis at z = axis, facing +Z, covering ±half degrees */
const guard = (k: Kit, profile: P2[], axis: number, half: number, o: PartOpts = {}) =>
  shell(k, profile, { openAt: 180, open: 180 - half, at: [0, 0, axis], seg: 16, ...o });
/** a pauldron plate: squashed dome capping the shoulder */
const plate = (k: Kit, r: number, at: V3, tilt: number, o: PartOpts = {}) =>
  k.dome(r, { at, rot: [0, 0, -tilt], scale: [1, 0.62, 1.08], seg: 10, ...o });

export const ARMOR_ITEMS: ItemDef[] = [
  {
    id: 'pauldron_plate',
    name: 'Plate Pauldron',
    category: 'Armor',
    slot: 'shoulder_l',
    alt: { shoulder_r: {} },
    colors: { metal: '#a3a9b3', trim: '#c9a13b' },
    tags: ['armor', 'knight', 'shoulder'],
    build: (k) => {
      plate(k, 0.1, [0.01, -0.03, 0], 14, { color: 'metal', kind: 'metal' });
      plate(k, 0.092, [0.055, -0.075, 0], 52, { color: 'metal', kind: 'metal', shade: -0.1 });
      plate(k, 0.085, [0.075, -0.13, 0], 76, { color: 'metal', kind: 'metal', shade: -0.2 });
      k.torus(0.1, 0.01, { color: 'trim', kind: 'metal', at: [0.01, -0.03, 0], rot: [0, 0, -14], scale: [1, 1, 1.08], seg: 8 });
      k.sphere(0.016, { color: 'trim', kind: 'metal', at: [0.02, 0.034, 0], seg: 6 });
    },
  },
  {
    id: 'pauldron_spiked',
    name: 'Spiked Pauldron',
    category: 'Armor',
    slot: 'shoulder_l',
    alt: { shoulder_r: {} },
    colors: { metal: '#4d535c', spike: '#c2c7cf', strap: '#3b2a20' },
    tags: ['armor', 'orc', 'raider', 'shoulder'],
    build: (k) => {
      plate(k, 0.105, [0.02, -0.035, 0], 22, { color: 'metal', kind: 'metal' });
      plate(k, 0.09, [0.075, -0.1, 0], 66, { color: 'metal', kind: 'metal', shade: -0.15 });
      const c: V3 = [0.02, -0.035, 0];
      k.cone(0.026, 0.12, { color: 'spike', kind: 'metal', seg: 6, ...polar(0.055, 0, 14, c) });
      k.cone(0.022, 0.09, { color: 'spike', kind: 'metal', seg: 6, ...polar(0.07, 0, 58, c) });
      for (const a of [90, -90]) k.cone(0.02, 0.08, { color: 'spike', kind: 'metal', seg: 6, ...polar(0.075, a, 50, c) });
      k.box([0.03, 0.02, 0.24], { color: 'strap', at: [-0.06, -0.06, 0] });
    },
  },
  {
    id: 'pauldron_scifi',
    name: 'Tech Pauldron',
    category: 'Armor',
    slot: 'shoulder_l',
    alt: { shoulder_r: {} },
    colors: { primary: '#e3e6ea', accent: '#2b2f36', glow: '#4de3ff' },
    tags: ['armor', 'sci-fi', 'trooper', 'shoulder'],
    build: (k) => {
      // faceted shell: flat top, angled outer face
      k.extrude([[-0.06, -0.045], [-0.05, 0.022], [0.03, 0.032], [0.09, -0.03], [0.1, -0.14], [0.07, -0.155], [0.055, -0.06]], 0.17, { color: 'primary', bevel: 0.01 });
      k.extrude([[-0.02, 0.028], [0.03, 0.04], [0.096, -0.03], [0.105, -0.1], [0.085, -0.1], [0.078, -0.03], [0.026, 0.02]], 0.07, { color: 'accent', bevel: 0.004 });
      k.both((s) => k.box([0.01, 0.06, 0.01], { color: 'glow', kind: 'glow', at: [0.1, -0.09, s * 0.06], rot: [0, 0, 4] }));
      k.box([0.025, 0.014, 0.18], { color: 'accent', at: [-0.05, -0.02, 0] });
    },
  },
  {
    id: 'pauldron_fur',
    name: 'Fur Mantle',
    category: 'Armor',
    slot: 'shoulder_l',
    alt: { shoulder_r: {} },
    colors: { fur: '#8a6a4a', tip: '#c9ad85', strap: '#3b2a20', metal: '#c9a13b' },
    tags: ['armor', 'barbarian', 'viking', 'shoulder', 'winter'],
    build: (k) => {
      plate(k, 0.105, [0.02, -0.04, 0], 26, { color: 'fur' });
      // shaggy tufts round the rim and over the top
      for (let i = 0; i < 8; i++) {
        const a = -70 + i * 46;
        const p = polar(0.085, a, 96, [0.03, -0.05, 0]);
        k.sphere(0.042, { color: i % 2 ? 'tip' : 'fur', seg: 6, at: p.at, rot: [0, a, -120], scale: [0.8, 1.5, 0.8] });
      }
      for (let i = 0; i < 5; i++) k.sphere(0.038, { color: i % 2 ? 'fur' : 'tip', seg: 6, ...polar(0.06, i * 72, 40, [0.02, -0.045, 0]), scale: [0.9, 1.2, 0.9] });
      k.cyl(0.022, 0.022, 0.012, { color: 'metal', kind: 'metal', at: [-0.05, 0.0, 0.07], rot: [70, 0, 20], seg: 8 });
    },
  },
  {
    id: 'bracer_leather',
    name: 'Leather Bracer',
    category: 'Armor',
    slot: 'forearm_l',
    alt: { forearm_r: {} },
    colors: { primary: '#6b4226', strap: '#3b2a20', metal: '#c9a13b' },
    tags: ['armor', 'archer', 'ranger', 'arm'],
    build: (k) => {
      sleeve(k, [[0.034, -0.11], [0.04, -0.11], [0.053, 0.06], [0.047, 0.06]]);
      for (const y of [-0.08, -0.025, 0.03]) {
        const r = 0.0425 + (y + 0.11) * 0.076;
        k.torus(r, 0.005, { color: 'strap', at: [0, y, ARM_AXIS], seg: 7 });
        k.box([0.014, 0.014, 0.008], { color: 'metal', kind: 'metal', at: [0, y, ARM_AXIS + r + 0.003] });
      }
    },
  },
  {
    id: 'bracer_plate',
    name: 'Plate Vambrace',
    category: 'Armor',
    slot: 'forearm_l',
    alt: { forearm_r: {} },
    colors: { metal: '#a3a9b3', trim: '#c9a13b' },
    tags: ['armor', 'knight', 'arm'],
    build: (k) => {
      sleeve(k, [[0.034, -0.12], [0.041, -0.12], [0.056, 0.05], [0.066, 0.1], [0.058, 0.1], [0.05, 0.05]], { color: 'metal', kind: 'metal' });
      k.torus(0.043, 0.006, { color: 'trim', kind: 'metal', at: [0, -0.115, ARM_AXIS], seg: 7 });
      k.torus(0.057, 0.006, { color: 'trim', kind: 'metal', at: [0, 0.05, ARM_AXIS], seg: 7 });
      // raised ridge down the outside
      k.box([0.014, 0.17, 0.012], { color: 'metal', kind: 'metal', shade: 0.2, at: [0, -0.035, ARM_AXIS + 0.05], rot: [-5, 0, 0] });
    },
  },
  {
    id: 'bracer_scifi',
    name: 'Wrist Computer',
    category: 'Armor',
    slot: 'forearm_l',
    alt: { forearm_r: {} },
    colors: { primary: '#2b2f36', accent: '#e0672e', glow: '#5cf2c0' },
    tags: ['gadget', 'sci-fi', 'arm', 'hacker'],
    build: (k) => {
      sleeve(k, [[0.034, -0.11], [0.041, -0.11], [0.052, 0.04], [0.046, 0.04]]);
      k.box([0.06, 0.1, 0.022], { color: 'primary', at: [0, -0.04, ARM_AXIS + 0.052], rot: [-5, 0, 0], shade: 0.15 });
      k.box([0.046, 0.06, 0.006], { color: 'glow', kind: 'glow', at: [0, -0.03, ARM_AXIS + 0.066], rot: [-5, 0, 0], shade: -0.2 });
      for (let i = 0; i < 3; i++) k.box([0.01, 0.01, 0.006], { color: 'accent', at: [-0.016 + i * 0.016, -0.078, ARM_AXIS + 0.061], rot: [-5, 0, 0] });
      k.cyl(0.003, 0.004, 0.06, { color: 'accent', at: [0.024, 0.04, ARM_AXIS + 0.06], seg: 4 });
    },
  },
  {
    id: 'knee_guard',
    name: 'Knee Guard',
    category: 'Armor',
    slot: 'shin_l',
    alt: { shin_r: {} },
    colors: { metal: '#8f96a0', strap: '#3b2a20' },
    tags: ['armor', 'leg', 'soldier', 'skater'],
    build: (k) => {
      // the knee is ~0.17 above the shin slot
      k.sphere(0.062, { color: 'metal', kind: 'metal', at: [0, 0.185, -0.012], scale: [1, 1.2, 0.7], seg: 10 });
      k.sphere(0.03, { color: 'metal', kind: 'metal', shade: 0.2, at: [0, 0.185, 0.022], scale: [1, 1.3, 0.6], seg: 8 });
      for (const y of [0.13, 0.24]) k.torus(0.062, 0.008, { color: 'strap', at: [0, y, SHIN_AXIS - 0.006], scale: [1, 1, 1], seg: 8 });
    },
  },
  {
    id: 'shin_guard',
    name: 'Greave',
    category: 'Armor',
    slot: 'shin_l',
    alt: { shin_r: {} },
    colors: { metal: '#a3a9b3', trim: '#c9a13b', strap: '#3b2a20' },
    tags: ['armor', 'leg', 'knight'],
    build: (k) => {
      guard(k, [[0.05, -0.24], [0.058, -0.1], [0.07, 0.06], [0.066, 0.13]], SHIN_AXIS, 95, { color: 'metal', kind: 'metal' });
      guard(k, [[0.062, 0.13], [0.064, 0.06], [0.052, -0.1], [0.044, -0.24]], SHIN_AXIS, 95, { color: 'metal', kind: 'metal', shade: -0.5 });
      k.box([0.012, 0.36, 0.012], { color: 'trim', kind: 'metal', at: [0, -0.055, SHIN_AXIS + 0.062], rot: [3.4, 0, 0] });
      // knee cop
      k.sphere(0.06, { color: 'metal', kind: 'metal', at: [0, 0.185, -0.014], scale: [1, 1.15, 0.7], seg: 10 });
      for (const y of [-0.16, 0.02]) k.torus(0.058 + (y + 0.16) * 0.05, 0.006, { color: 'strap', at: [0, y, SHIN_AXIS], seg: 8 });
    },
  },
  {
    id: 'thigh_plate',
    name: 'Tasset',
    category: 'Armor',
    slot: 'thigh_l',
    alt: { thigh_r: {} },
    colors: { metal: '#a3a9b3', trim: '#c9a13b', strap: '#3b2a20' },
    tags: ['armor', 'leg', 'knight'],
    build: (k) => {
      for (let i = 0; i < 3; i++) {
        const y = 0.13 - i * 0.1;
        guard(k, [[0.094 - i * 0.004, y - 0.12], [0.1 - i * 0.004, y]], THIGH_AXIS, 62 - i * 5, { color: 'metal', kind: 'metal', shade: -i * 0.1 });
        guard(k, [[0.103 - i * 0.004, y - 0.118], [0.103 - i * 0.004, y - 0.1]], THIGH_AXIS, 62 - i * 5, { color: 'trim', kind: 'metal' });
      }
      k.torus(0.092, 0.008, { color: 'strap', at: [0, -0.06, THIGH_AXIS], seg: 8 });
    },
  },
  {
    id: 'emblem_chest',
    name: 'Chest Emblem',
    category: 'Armor',
    slot: 'chest',
    colors: { primary: '#c0261e', metal: '#e0b43c', accent: '#f4f1ea' },
    tags: ['emblem', 'hero', 'badge'],
    build: (k) => {
      const o: P2[] = [[-0.07, 0.06], [-0.07, -0.01], [0, -0.09], [0.07, -0.01], [0.07, 0.06], [0, 0.075]];
      k.extrude(o, 0.014, { color: 'metal', kind: 'metal', at: [0, 0, 0.008], bevel: 0.004 });
      k.extrude(o.map(([x, y]) => [x * 0.8, y * 0.8] as P2), 0.008, { color: 'primary', at: [0, 0, 0.018] });
      // four-point star
      k.extrude([[0, 0.045], [0.011, 0.011], [0.045, 0], [0.011, -0.011], [0, -0.055], [-0.011, -0.011], [-0.045, 0], [-0.011, 0.011]], 0.006, { color: 'accent', at: [0, 0, 0.024] });
    },
  },
  {
    id: 'badge_star',
    name: 'Sheriff Badge',
    category: 'Armor',
    slot: 'chest',
    colors: { metal: '#e0b43c' },
    tags: ['badge', 'western', 'police', 'law'],
    build: (k) => {
      const star: P2[] = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * 36 * Math.PI) / 180;
        const r = i % 2 ? 0.018 : 0.04;
        star.push([Math.sin(a) * r, Math.cos(a) * r]);
      }
      const at: V3 = [0.085, 0.03, 0.0];
      k.extrude(star, 0.008, { color: 'metal', kind: 'metal', at: [at[0], at[1], 0.006], rot: [0, 18, 0], bevel: 0.002 });
      k.cyl(0.012, 0.012, 0.006, { color: 'metal', kind: 'metal', shade: 0.3, at: [at[0] + 0.002, at[1], 0.012], rot: [90, 0, -18], seg: 8 });
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 * Math.PI) / 180;
        k.sphere(0.006, { color: 'metal', kind: 'metal', at: [at[0] + Math.sin(a) * 0.04, at[1] + Math.cos(a) * 0.04, 0.008 - Math.sin(a) * 0.013], seg: 5 });
      }
    },
  },
  {
    id: 'medal',
    name: 'Medal',
    category: 'Armor',
    slot: 'chest',
    colors: { ribbon: '#2e5fa8', stripe: '#f4f1ea', metal: '#e0b43c' },
    tags: ['badge', 'military', 'hero', 'award'],
    build: (k) => {
      const x = 0.085;
      k.box([0.04, 0.05, 0.006], { color: 'ribbon', at: [x, 0.04, 0.004], rot: [0, 18, 0] });
      k.box([0.012, 0.051, 0.007], { color: 'stripe', at: [x, 0.04, 0.0045], rot: [0, 18, 0] });
      k.box([0.044, 0.008, 0.008], { color: 'metal', kind: 'metal', at: [x, 0.066, 0.005], rot: [0, 18, 0] });
      k.cyl(0.022, 0.022, 0.006, { color: 'metal', kind: 'metal', at: [x, -0.005, 0.007], rot: [90, 0, -18], seg: 10 });
      k.cyl(0.013, 0.013, 0.008, { color: 'metal', kind: 'metal', shade: 0.3, at: [x, -0.005, 0.008], rot: [90, 0, -18], seg: 5 });
    },
  },
  {
    id: 'amulet',
    name: 'Amulet',
    category: 'Armor',
    slot: 'neck',
    colors: { metal: '#e0b43c', gem: '#3fbf9f' },
    tags: ['jewellery', 'magic', 'necklace'],
    build: (k) => {
      // chain: round the back of the neck, over the collar bones, down to the sternum
      k.tube([[0, 0.0, -0.075], [0.06, -0.008, -0.045], [0.076, -0.035, 0.02], [0.05, -0.09, 0.094], [0, -0.145, 0.124], [-0.05, -0.09, 0.094], [-0.076, -0.035, 0.02], [-0.06, -0.008, -0.045]], 0.004, { color: 'metal', kind: 'metal', closed: true, seg: 6 });
      k.cyl(0.024, 0.024, 0.008, { color: 'metal', kind: 'metal', at: [0, -0.165, 0.132], rot: [72, 0, 0], seg: 8 });
      k.sphere(0.015, { color: 'gem', kind: 'glow', at: [0, -0.165, 0.137], scale: [1, 1, 0.6], seg: 6 });
    },
  },
  {
    id: 'scarf',
    name: 'Scarf',
    category: 'Armor',
    slot: 'neck',
    colors: { primary: '#c0261e', stripe: '#f4f1ea' },
    tags: ['cloth', 'winter', 'hero', 'pilot'],
    build: (k) => {
      k.torus(0.058, 0.03, { at: [0, 0.012, 0.004], rot: [8, 0, 0], scale: [1.08, 1.25, 1.1], seg: 9 });
      k.torus(0.062, 0.026, { at: [0, -0.02, 0.008], rot: [14, 0, 6], scale: [1.1, 1.1, 1.12], seg: 9, shade: -0.1 });
      // knot and hanging tails
      k.sphere(0.03, { at: [0.03, -0.035, 0.078], seg: 7, shade: -0.12 });
      k.box([0.05, 0.2, 0.014], { at: [0.04, -0.14, 0.098], rot: [-6, 0, 6] });
      k.box([0.05, 0.14, 0.014], { at: [0.012, -0.11, 0.104], rot: [-8, 0, -10], shade: -0.08 });
      k.box([0.052, 0.022, 0.016], { color: 'stripe', at: [0.049, -0.215, 0.106], rot: [-6, 0, 6] });
      k.box([0.052, 0.02, 0.016], { color: 'stripe', at: [0.002, -0.162, 0.111], rot: [-8, 0, -10] });
    },
  },
  {
    id: 'bow_tie',
    name: 'Bow Tie',
    category: 'Armor',
    slot: 'neck',
    colors: { primary: '#c0261e' },
    tags: ['formal', 'gentleman', 'fancy'],
    build: (k) => {
      const at: V3 = [0, -0.035, 0.074];
      k.both((s) => k.extrude([[0, 0.008], [0.055, 0.03], [0.055, -0.03], [0, -0.008]].map(([x, y]) => [s * x, y] as P2), 0.016, { at, rot: [0, s * 14, 0], bevel: 0.004 }));
      k.box([0.02, 0.024, 0.024], { at, shade: -0.2 });
    },
  },
  {
    id: 'neck_tie',
    name: 'Neck Tie',
    category: 'Armor',
    slot: 'neck',
    colors: { primary: '#2e5fa8', stripe: '#f2c81c' },
    tags: ['formal', 'office', 'modern'],
    build: (k) => {
      k.extrude([[-0.02, 0.012], [0.02, 0.012], [0.013, -0.022], [-0.013, -0.022]], 0.018, { at: [0, -0.035, 0.076], rot: [-12, 0, 0], shade: -0.15 });
      // the blade slopes out over the collar bones, then hangs down the chest
      k.extrude([[-0.014, 0], [0.014, 0], [0.02, -0.13], [-0.02, -0.13]], 0.008, { at: [0, -0.05, 0.08], rot: [-21, 0, 0] });
      k.extrude([[-0.02, 0], [0.02, 0], [0.03, -0.17], [0, -0.21], [-0.03, -0.17]], 0.008, { at: [0, -0.168, 0.128], rot: [-7, 0, 0] });
      for (let i = 0; i < 3; i++) k.box([0.036 + i * 0.008, 0.012, 0.009], { color: 'stripe', at: [0, -0.2 - i * 0.055, 0.133 + i * 0.0068], rot: [-7, 0, 28] });
    },
  },
  {
    id: 'collar_spiked',
    name: 'Spiked Collar',
    category: 'Armor',
    slot: 'neck',
    colors: { primary: '#1c1c20', metal: '#c2c7cf' },
    tags: ['punk', 'goth', 'raider'],
    build: (k) => {
      const c: V3 = [0, 0.035, 0.004];
      k.cyl(0.068, 0.07, 0.036, { at: c, rot: [8, 0, 0], seg: 12 });
      for (let i = 0; i < 8; i++) {
        const p = polar(0.066, i * 45 + 22.5, 90, c);
        k.cone(0.01, 0.03, { color: 'metal', kind: 'metal', seg: 5, at: p.at, rot: p.rot });
      }
      k.box([0.02, 0.026, 0.01], { color: 'metal', kind: 'metal', at: [0, 0.027, 0.074] });
    },
  },
];
