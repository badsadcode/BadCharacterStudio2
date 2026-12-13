/**
 * Back items. Slot `back`: origin on the spine between the shoulder blades,
 * +Z points OUT of the back, +Y up, +X towards the character's right.
 * The torso is ~0.34 wide here; the belt line is ~0.28 below the origin.
 */
import type { ItemDef, Kit, V3 } from '../kit';
import { sub, P2, arcXY, Draw } from './_shared';

const mirror = (pts: P2[], s: number): P2[] => pts.map(([x, y]) => [s * x, y]);
/** two flat shoulder straps lying on the back */
const straps = (k: Draw, color: string, x = 0.1, y = -0.02, h = 0.34) =>
  k.both((s) => k.box([0.035, h, 0.02], { color, at: [s * x, y, -0.004] }));
/** one arrow, nock up, standing along +Y from the origin */
const arrow = (k: Draw, len: number, fletch: string) => {
  k.cyl(0.004, 0.004, len, { color: 'wood', at: [0, len / 2, 0], seg: 4 });
  for (const a of [0, 90]) k.box([0.03, 0.07, 0.003], { color: fletch, at: [0, len - 0.05, 0], rot: [0, a, 0] });
};

export const BACK_ITEMS: ItemDef[] = [
  {
    id: 'backpack_school',
    name: 'School Backpack',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#2e86de', pocket: '#1f5fa8', accent: '#f2c81c', strap: '#22262c' },
    tags: ['storage', 'modern', 'casual', 'kid'],
    build: (k) => {
      k.box([0.28, 0.26, 0.13], { at: [0, -0.15, 0.075] });
      k.cyl(0.14, 0.14, 0.13, { at: [0, -0.02, 0.075], rot: [90, 0, 0], seg: 14, scale: [1, 0.75, 1] });
      k.box([0.2, 0.15, 0.05], { color: 'pocket', at: [0, -0.19, 0.16] });
      k.box([0.2, 0.012, 0.055], { color: 'accent', at: [0, -0.125, 0.16] });
      k.box([0.012, 0.03, 0.012], { color: 'accent', at: [0.08, -0.14, 0.19] });
      k.torus(0.03, 0.008, { color: 'strap', at: [0, 0.085, 0.05], rot: [0, 90, 90], seg: 6 });
      straps(k, 'strap', 0.1, -0.08, 0.36);
    },
  },
  {
    id: 'backpack_hiking',
    name: 'Hiking Pack',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#c2562f', lid: '#8f3a1e', roll: '#3f6b8f', metal: '#aeb4bd', strap: '#2b2b2e' },
    tags: ['storage', 'survival', 'explorer'],
    build: (k) => {
      k.box([0.3, 0.46, 0.17], { at: [0, -0.1, 0.095] });
      k.box([0.32, 0.1, 0.19], { color: 'lid', at: [0, 0.16, 0.1] });
      k.box([0.22, 0.2, 0.05], { color: 'lid', at: [0, -0.18, 0.2] });
      // sleeping mat under, bottle at the side
      k.cyl(0.075, 0.075, 0.38, { color: 'roll', at: [0, -0.39, 0.1], rot: [0, 0, 90], seg: 10 });
      k.both((s) => k.box([0.03, 0.17, 0.165], { color: 'strap', at: [s * 0.11, -0.39, 0.1] }));
      k.cyl(0.035, 0.035, 0.16, { color: 'metal', kind: 'metal', at: [0.185, -0.2, 0.1], seg: 8 });
      k.cyl(0.02, 0.02, 0.03, { color: 'strap', at: [0.185, -0.11, 0.1], seg: 6 });
      k.box([0.05, 0.1, 0.11], { color: 'lid', at: [0.165, -0.24, 0.1] });
      k.both((s) => k.box([0.03, 0.012, 0.012], { color: 'metal', kind: 'metal', at: [s * 0.08, 0.105, 0.2] }));
      straps(k, 'strap', 0.1, -0.05, 0.42);
    },
  },
  {
    id: 'backpack_military',
    name: 'Tactical Pack',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#56613f', pouch: '#444d32', strap: '#2e2f26', metal: '#3a3f47' },
    tags: ['storage', 'modern', 'military', 'soldier'],
    build: (k) => {
      k.box([0.3, 0.4, 0.15], { at: [0, -0.12, 0.085] });
      k.box([0.26, 0.12, 0.13], { at: [0, 0.1, 0.075], shade: -0.08 });
      k.box([0.2, 0.14, 0.05], { color: 'pouch', at: [0, -0.2, 0.185] });
      k.box([0.2, 0.1, 0.045], { color: 'pouch', at: [0, -0.04, 0.18] });
      k.both((s) => {
        k.box([0.05, 0.2, 0.11], { color: 'pouch', at: [s * 0.175, -0.2, 0.085] });
      });
      for (const y of [-0.3, -0.11, 0.02]) k.box([0.305, 0.014, 0.004], { color: 'strap', at: [0, y, 0.161] });
      // radio antenna
      k.cyl(0.004, 0.006, 0.45, { color: 'metal', at: [-0.12, 0.33, 0.07], seg: 4 });
      k.box([0.04, 0.06, 0.04], { color: 'metal', at: [-0.12, 0.13, 0.07] });
      straps(k, 'strap', 0.1, -0.05, 0.42);
    },
  },
  {
    id: 'backpack_tiny',
    name: 'Mini Backpack',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#f2a7b8', accent: '#f4f1ea', strap: '#b86a80' },
    tags: ['storage', 'cute', 'casual'],
    build: (k) => {
      k.box([0.18, 0.14, 0.08], { at: [0, -0.13, 0.05] });
      k.cyl(0.09, 0.09, 0.08, { at: [0, -0.06, 0.05], rot: [90, 0, 0], seg: 12 });
      k.box([0.11, 0.08, 0.03], { color: 'accent', at: [0, -0.15, 0.1] });
      k.sphere(0.014, { color: 'strap', at: [0, -0.115, 0.118], seg: 6 });
      // little bear ears
      k.both((s) => k.cyl(0.03, 0.03, 0.03, { color: 'strap', at: [s * 0.065, 0.025, 0.05], rot: [90, 0, 0], seg: 8 }));
      straps(k, 'strap', 0.07, -0.07, 0.24);
    },
  },
  {
    id: 'quiver',
    name: 'Quiver',
    category: 'Back',
    slot: 'back',
    alt: { hip_r: { pos: [0.02, -0.16, 0.05], rot: [0, 90, 20], scale: 0.85 }, back_low: { pos: [0, 0.0, 0], rot: [0, 0, 40], scale: 0.8 } },
    colors: { primary: '#6b4226', trim: '#3b2a20', wood: '#c9a77a', fletch: '#c0261e', fletch2: '#f1e6cf' },
    tags: ['archer', 'ranger', 'ammo'],
    build: (k0) => {
      // slanted so the arrows come up over the right shoulder
      const k = sub(k0, [0, 0, -26], [0.02, -0.12, 0.055]);
      k.cyl(0.055, 0.042, 0.5, { at: [0, 0, 0], seg: 10 });
      k.cyl(0.058, 0.058, 0.04, { color: 'trim', at: [0, 0.24, 0], seg: 10 });
      k.cyl(0.046, 0.044, 0.04, { color: 'trim', at: [0, -0.24, 0], seg: 10 });
      k.cyl(0.052, 0.05, 0.03, { color: 'trim', at: [0, 0.02, 0], seg: 10 });
      const spots: [number, number, number][] = [[0, 0, 0.14], [0.025, 0.012, 0.1], [-0.025, 0.008, 0.12], [0.005, -0.025, 0.09], [-0.012, 0.028, 0.07]];
      spots.forEach(([x, z, h], i) => arrow(sub(k, [i * 3 - 6, i * 40, i * 4 - 8], [x, 0.0, z]), 0.26 + h + 0.12, i % 2 ? 'fletch2' : 'fletch'));
      // strap across the back
      k0.box([0.035, 0.5, 0.012], { color: 'trim', at: [-0.02, -0.08, 0.0], rot: [0, 0, 38] });
    },
  },
  {
    id: 'jetpack',
    name: 'Jetpack',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#d83a2e', metal: '#8f96a0', dark: '#2b2f36', glow: '#ffb02e' },
    tags: ['sci-fi', 'flight', 'gadget'],
    build: (k) => {
      k.box([0.2, 0.3, 0.1], { color: 'dark', at: [0, -0.1, 0.06] });
      k.both((s) => {
        k.cyl(0.075, 0.075, 0.34, { at: [s * 0.13, -0.08, 0.1], seg: 10 });
        k.dome(0.075, { at: [s * 0.13, 0.09, 0.1], seg: 10 });
        k.cyl(0.078, 0.078, 0.03, { color: 'metal', kind: 'metal', at: [s * 0.13, -0.02, 0.1], seg: 10 });
        k.cyl(0.05, 0.085, 0.1, { color: 'metal', kind: 'metal', at: [s * 0.13, -0.3, 0.1], seg: 10 });
        k.cone(0.06, 0.2, { color: 'glow', kind: 'glow', at: [s * 0.13, -0.34, 0.1], rot: [180, 0, 0], seg: 8 });
        k.cone(0.03, 0.12, { color: 'glow', kind: 'glow', shade: 0.6, at: [s * 0.13, -0.345, 0.1], rot: [180, 0, 0], seg: 6 });
        // control arm
        k.tube([[s * 0.17, 0.0, 0.06], [s * 0.23, 0.02, -0.02], [s * 0.24, -0.02, -0.12]], 0.012, { color: 'dark', seg: 6 });
      });
      k.box([0.08, 0.1, 0.03], { color: 'metal', kind: 'metal', at: [0, 0.0, 0.12] });
      k.box([0.03, 0.03, 0.01], { color: 'glow', kind: 'glow', at: [0, 0.01, 0.137] });
    },
  },
  {
    id: 'wings_angel',
    name: 'Angel Wings',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#f4f1ea', secondary: '#d9d4c7' },
    tags: ['wings', 'angel', 'holy', 'fantasy'],
    build: (k) => {
      k.both((s) => {
        const w = sub(k, [0, s * -28, 0], [s * 0.04, 0.02, 0.03]);
        // long flight feathers
        w.extrude(mirror([[0, 0.02], [0.2, 0.3], [0.5, 0.48], [0.78, 0.4], [0.92, 0.12], [0.84, -0.3], [0.74, -0.24], [0.7, -0.52], [0.6, -0.42], [0.54, -0.66], [0.44, -0.5], [0.36, -0.68], [0.28, -0.48], [0.18, -0.52], [0.12, -0.3], [0.0, -0.16]], s), 0.02, { color: 'secondary', bevel: 0.006 });
        // coverts
        w.extrude(mirror([[0, 0.04], [0.2, 0.33], [0.5, 0.51], [0.8, 0.42], [0.86, 0.2], [0.7, 0.08], [0.62, -0.08], [0.5, -0.02], [0.42, -0.2], [0.3, -0.12], [0.2, -0.26], [0.1, -0.12], [0, -0.1]], s), 0.03, { at: [0, 0, 0.016], bevel: 0.008 });
        w.extrude(mirror([[0, 0.06], [0.2, 0.35], [0.5, 0.53], [0.76, 0.45], [0.6, 0.3], [0.46, 0.3], [0.34, 0.14], [0.2, 0.14], [0.1, 0.02]], s), 0.03, { at: [0, 0, 0.034], bevel: 0.008, shade: 0.5 });
      });
    },
  },
  {
    id: 'wings_bat',
    name: 'Bat Wings',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#5a2338', bone: '#2a1820' },
    tags: ['wings', 'demon', 'vampire', 'dragon'],
    build: (k) => {
      k.both((s) => {
        const w = sub(k, [0, s * -28, 0], [s * 0.04, 0.02, 0.03]);
        w.extrude(mirror([[0, 0.0], [0.3, 0.42], [0.55, 0.3], [0.95, 0.38], [0.8, -0.05], [0.66, 0.0], [0.6, -0.36], [0.44, -0.14], [0.3, -0.5], [0.18, -0.2], [0.0, -0.22]], s), 0.012, { bevel: 0.004 });
        // arm and finger bones
        w.tube([[0, 0, 0.012], [s * 0.3, 0.42, 0.012], [s * 0.95, 0.38, 0.012]], [0.024, 0.02, 0.008], { color: 'bone', seg: 6 });
        for (const [x, y] of [[0.8, -0.05], [0.6, -0.36], [0.3, -0.5]] as P2[])
          w.tube([[s * 0.3, 0.42, 0.012], [s * x, y, 0.012]], [0.014, 0.006], { color: 'bone', seg: 5 });
        w.cone(0.018, 0.09, { color: 'bone', at: [s * 0.3, 0.42, 0.012], rot: [0, 0, s * -20], seg: 5 });
      });
    },
  },
  {
    id: 'wings_fairy',
    name: 'Fairy Wings',
    category: 'Back',
    slot: 'back',
    colors: { glow: '#9fe8d8', vein: '#f4f1ea' },
    tags: ['wings', 'fairy', 'magic', 'insect'],
    build: (k) => {
      k.both((s) => {
        const w = sub(k, [0, s * -24, 0], [s * 0.03, 0.02, 0.03]);
        // upper and lower lobes
        w.sphere(0.5, { color: 'glow', kind: 'glow', at: [s * 0.3, 0.32, 0], rot: [0, 0, s * -52], scale: [0.36, 0.9, 0.012], seg: 12, shade: -0.25 });
        w.sphere(0.5, { color: 'glow', kind: 'glow', at: [s * 0.22, -0.18, 0], rot: [0, 0, s * -128], scale: [0.26, 0.62, 0.012], seg: 12, shade: -0.35 });
        w.tube([[0, 0.02, 0.008], [s * 0.3, 0.3, 0.008], [s * 0.64, 0.58, 0.008]], [0.012, 0.008, 0.003], { color: 'vein', seg: 5 });
        w.tube([[0, 0, 0.008], [s * 0.2, -0.16, 0.008], [s * 0.44, -0.36, 0.008]], [0.01, 0.007, 0.003], { color: 'vein', seg: 5 });
      });
    },
  },
  {
    id: 'wings_mech',
    name: 'Mech Wings',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#dfe3e8', metal: '#4a4f58', glow: '#4de3ff' },
    tags: ['wings', 'sci-fi', 'robot', 'flight'],
    build: (k) => {
      k.box([0.16, 0.2, 0.07], { color: 'metal', kind: 'metal', at: [0, -0.02, 0.045] });
      k.box([0.06, 0.1, 0.02], { color: 'glow', kind: 'glow', at: [0, -0.02, 0.085] });
      k.both((s) => {
        const w = sub(k, [0, s * -22, 0], [s * 0.07, 0.02, 0.06]);
        w.tube([[0, 0, 0], [s * 0.22, 0.2, 0], [s * 0.5, 0.26, 0]], 0.022, { color: 'metal', kind: 'metal', seg: 6 });
        // fan of blades
        for (let i = 0; i < 4; i++) {
          const len = 0.62 - i * 0.09;
          w.extrude(mirror([[0, 0.035], [len * 0.8, 0.05], [len, 0], [len * 0.8, -0.05], [0, -0.035]], s), 0.014, {
            at: [s * (0.12 + i * 0.1), 0.12 + i * 0.045, 0.012 + i * 0.006], rot: [0, 0, s * (-8 - i * 22)], bevel: 0.004,
          });
          w.box([len * 0.5, 0.012, 0.004], { color: 'glow', kind: 'glow', at: [s * (0.12 + i * 0.1 + Math.cos(((8 + i * 22) * Math.PI) / 180) * len * 0.45), 0.12 + i * 0.045 - Math.sin(((8 + i * 22) * Math.PI) / 180) * len * 0.45, 0.022 + i * 0.006], rot: [0, 0, s * (-8 - i * 22)] });
        }
      });
    },
  },
  {
    id: 'tank_oxygen',
    name: 'Oxygen Tanks',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#f2c81c', metal: '#aeb4bd', strap: '#22262c', accent: '#2e86de' },
    tags: ['diver', 'sci-fi', 'astronaut', 'gear'],
    build: (k) => {
      k.both((s) => {
        k.cyl(0.07, 0.07, 0.42, { at: [s * 0.075, -0.1, 0.085], seg: 10 });
        k.dome(0.07, { at: [s * 0.075, 0.11, 0.085], seg: 10 });
        k.dome(0.07, { at: [s * 0.075, -0.31, 0.085], rot: [180, 0, 0], seg: 10, arc: 0.7 });
        k.cyl(0.02, 0.025, 0.05, { color: 'metal', kind: 'metal', at: [s * 0.075, 0.19, 0.085], seg: 6 });
        k.box([0.31, 0.04, 0.16], { color: 'strap', at: [0, s * 0.12 - 0.1, 0.082], scale: [1, 1, 1] });
      });
      k.box([0.18, 0.035, 0.035], { color: 'metal', kind: 'metal', at: [0, 0.215, 0.085] });
      k.cyl(0.022, 0.022, 0.03, { color: 'accent', at: [0, 0.215, 0.115], rot: [90, 0, 0], seg: 8 });
      // regulator hose over the right shoulder
      k.tube([[0.05, 0.23, 0.085], [0.12, 0.3, 0.04], [0.13, 0.24, -0.08], [0.1, 0.12, -0.18]], 0.012, { color: 'strap', seg: 6 });
    },
  },
  {
    id: 'scabbard_great',
    name: 'Greatsword Scabbard',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#4a2b1c', metal: '#c9a13b', grip: '#2a2422', blade: '#bfc5cd' },
    tags: ['sheath', 'knight', 'blade'],
    build: (k0) => {
      // hilt over the right shoulder, tip by the left hip
      const k = sub(k0, [0, 0, -25], [0.13, 0.22, 0.045]);
      k.box([0.105, 0.9, 0.028], { at: [0, -0.5, 0] });
      k.extrude([[-0.0525, 0], [0.0525, 0], [0, -0.12]], 0.028, { at: [0, -0.95, 0] });
      k.box([0.115, 0.07, 0.036], { color: 'metal', kind: 'metal', at: [0, -0.08, 0] });
      k.box([0.115, 0.05, 0.036], { color: 'metal', kind: 'metal', at: [0, -0.55, 0] });
      k.extrude([[-0.056, 0.02], [0.056, 0.02], [0, -0.1]], 0.036, { color: 'metal', kind: 'metal', at: [0, -0.98, 0] });
      // hilt
      k.box([0.34, 0.03, 0.03], { color: 'blade', kind: 'metal', at: [0, -0.02, 0] });
      k.cyl(0.017, 0.019, 0.3, { color: 'grip', at: [0, 0.14, 0], seg: 8 });
      k.sphere(0.034, { color: 'metal', kind: 'metal', at: [0, 0.31, 0], seg: 8 });
      k0.box([0.04, 0.56, 0.012], { color: 'grip', at: [0.0, -0.04, 0.0], rot: [0, 0, 35] });
    },
  },
  {
    id: 'guitar',
    name: 'Guitar',
    category: 'Back',
    slot: 'back',
    alt: { hand_r: { pos: [0.05, 0.1, 0.35], rot: [90, 0, 90] } },
    colors: { wood: '#c98a3c', dark: '#3b2a20', neck: '#6b4226', string: '#e8e2d2' },
    tags: ['music', 'bard', 'instrument'],
    build: (k0) => {
      const k = sub(k0, [0, 0, 32], [-0.1, -0.22, 0.055]);
      const body: P2[] = [...arcXY(0.17, 200, 340, 8, 0, 0), [0.13, 0.12], ...arcXY(0.125, -10, 190, 8, 0, 0.26), [-0.13, 0.12]];
      k.extrude(body, 0.09, { color: 'wood', bevel: 0.012 });
      k.extrude(body.map(([x, y]) => [x * 0.9, y * 0.9 + 0.012] as P2), 0.012, { color: 'wood', shade: 0.25, at: [0, 0, 0.046] });
      k.cyl(0.05, 0.05, 0.006, { color: 'dark', at: [0, 0.15, 0.052], rot: [90, 0, 0], seg: 12 });
      k.box([0.09, 0.025, 0.014], { color: 'dark', at: [0, -0.03, 0.055] });
      k.box([0.045, 0.52, 0.025], { color: 'neck', at: [0, 0.6, 0.035] });
      k.box([0.065, 0.14, 0.022], { color: 'dark', at: [0, 0.92, 0.028], rot: [-8, 0, 0] });
      k.both((s) => { for (let i = 0; i < 3; i++) k.cyl(0.008, 0.008, 0.02, { color: 'string', kind: 'metal', at: [s * 0.042, 0.88 + i * 0.04, 0.026], rot: [0, 0, 90], seg: 5 }); });
      k.box([0.03, 0.9, 0.003], { color: 'string', at: [0, 0.42, 0.058] });
      k0.box([0.04, 0.62, 0.012], { color: 'dark', at: [0.02, -0.04, 0.0], rot: [0, 0, -38] });
    },
  },
  {
    id: 'lute',
    name: 'Lute',
    category: 'Back',
    slot: 'back',
    alt: { hand_r: { pos: [0.05, 0.1, 0.3], rot: [90, 0, 90] } },
    colors: { wood: '#b9824a', dark: '#4a2b1c', string: '#e8e2d2' },
    tags: ['music', 'bard', 'instrument', 'medieval'],
    build: (k0) => {
      const k = sub(k0, [0, 0, 32], [-0.08, -0.2, 0.05]);
      // bowl back: half an egg, flat soundboard facing out
      k.sphere(0.16, { color: 'wood', at: [0, 0.02, 0.01], scale: [1, 1.35, 0.55], seg: 12, shade: -0.12 });
      k.extrude([...arcXY(0.158, 180, 360, 8, 0, 0), [0.1, 0.16], [0.02, 0.235], [-0.02, 0.235], [-0.1, 0.16]], 0.012, { color: 'wood', shade: 0.25, at: [0, 0.02, 0.07] });
      k.cyl(0.045, 0.045, 0.004, { color: 'dark', at: [0, 0.04, 0.078], rot: [90, 0, 0], seg: 10 });
      k.box([0.04, 0.34, 0.022], { color: 'dark', at: [0, 0.4, 0.06] });
      // bent-back pegbox
      k.box([0.05, 0.16, 0.022], { color: 'dark', at: [0, 0.6, 0.0], rot: [-70, 0, 0] });
      k.box([0.022, 0.6, 0.003], { color: 'string', at: [0, 0.28, 0.08] });
      k0.box([0.035, 0.56, 0.012], { color: 'dark', at: [0.02, -0.04, 0.0], rot: [0, 0, -38] });
    },
  },
  {
    id: 'bedroll',
    name: 'Bedroll',
    category: 'Back',
    slot: 'back_low',
    alt: { back: { pos: [0, -0.02, 0] } },
    colors: { primary: '#7a8f5a', inner: '#d9cfae', strap: '#4a3321' },
    tags: ['survival', 'camping', 'traveller'],
    build: (k) => {
      k.cyl(0.085, 0.085, 0.42, { at: [0, 0.04, 0.095], rot: [0, 0, 90], seg: 12 });
      k.both((s) => {
        k.cyl(0.07, 0.07, 0.425, { color: 'inner', at: [0, 0.04, 0.095], rot: [0, 0, 90], seg: 10, scale: [1, 1.004, 1] });
        k.torus(0.087, 0.012, { color: 'strap', at: [s * 0.12, 0.04, 0.095], rot: [0, 0, 90], seg: 8 });
        k.box([0.03, 0.2, 0.014], { color: 'strap', at: [s * 0.12, 0.13, 0.008] });
      });
    },
  },
  {
    id: 'shell_turtle',
    name: 'Turtle Shell',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#4f7a3a', rim: '#d9c27a', plate: '#3a5c2b' },
    tags: ['armor', 'animal', 'costume', 'fun'],
    build: (k) => {
      const c: V3 = [0, -0.1, 0.01];
      k.sphere(0.2, { at: c, scale: [1.05, 1.4, 0.72], seg: 12 });
      k.torus(0.2, 0.03, { color: 'rim', at: [c[0], c[1], c[2] + 0.005], rot: [90, 0, 0], scale: [1.07, 1.42, 1], seg: 10 });
      // scutes
      k.cyl(0.075, 0.085, 0.02, { color: 'plate', at: [0, -0.1, 0.148], rot: [90, 0, 0], seg: 6 });
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 * Math.PI) / 180;
        k.cyl(0.055, 0.07, 0.02, { color: 'plate', at: [Math.sin(a) * 0.125, -0.1 + Math.cos(a) * 0.175, 0.112], rot: [90 - Math.cos(a) * 34, 0, 0], seg: 6, scale: [1, 1, 1] });
      }
    },
  },
  {
    id: 'banner_back',
    name: 'Back Banner',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#c0261e', accent: '#f4f1ea', wood: '#3b2a20', metal: '#c9a13b' },
    tags: ['flag', 'samurai', 'army', 'standard'],
    build: (k) => {
      k.cyl(0.012, 0.012, 1.5, { color: 'wood', at: [0, 0.45, 0.045], seg: 6 });
      k.cyl(0.008, 0.008, 0.36, { color: 'wood', at: [0.17, 1.17, 0.045], rot: [0, 0, 90], seg: 5 });
      k.cone(0.02, 0.07, { color: 'metal', kind: 'metal', at: [0, 1.2, 0.045], seg: 6 });
      k.box([0.32, 0.8, 0.008], { at: [0.18, 0.76, 0.045] });
      k.cyl(0.09, 0.09, 0.01, { color: 'accent', at: [0.18, 0.9, 0.045], rot: [90, 0, 0], seg: 12 });
      k.box([0.32, 0.05, 0.01], { color: 'accent', at: [0.18, 0.5, 0.045] });
      // socket and harness
      k.box([0.07, 0.3, 0.04], { color: 'wood', at: [0, -0.1, 0.025] });
      k.box([0.3, 0.035, 0.012], { color: 'wood', at: [0, -0.05, 0.004] });
    },
  },
  {
    id: 'basket_back',
    name: 'Pack Basket',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#b9935a', rim: '#8a6238', strap: '#4a3321', apple: '#c0261e', leaf: '#4f8f3a' },
    tags: ['storage', 'farm', 'forager', 'merchant'],
    build: (k) => {
      k.lathe([[0.1, -0.34], [0.15, 0.06], [0.13, 0.06], [0.09, -0.32], [0, -0.32]], { at: [0, 0, 0.16], scale: [1.05, 1, 0.9], seg: 12 });
      k.cyl(0.1, 0.1, 0.02, { at: [0, -0.34, 0.16], scale: [1.05, 1, 0.9], seg: 12, shade: -0.2 });
      for (const y of [0.06, -0.08, -0.22]) k.torus(0.15 + (y - 0.06) * 0.125, 0.01, { color: 'rim', at: [0, y, 0.16], scale: [1.05, 1, 0.9], seg: 7 });
      // harvest peeking out
      k.sphere(0.05, { color: 'apple', at: [-0.05, 0.05, 0.15], seg: 7 });
      k.sphere(0.05, { color: 'apple', at: [0.05, 0.04, 0.19], seg: 7 });
      k.sphere(0.045, { color: 'apple', at: [0.03, 0.06, 0.11], seg: 7 });
      k.cone(0.05, 0.16, { color: 'leaf', at: [-0.06, 0.04, 0.22], rot: [10, 0, 14], seg: 5, scale: [1, 1, 0.3] });
      straps(k, 'strap', 0.09, -0.1, 0.34);
    },
  },
];
