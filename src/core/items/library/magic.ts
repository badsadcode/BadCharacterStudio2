/** Magic implements. Held items follow the weapon conventions (grip on the origin, +Y up the shaft). */
import type { ItemDef, Kit, V3 } from '../kit';
import { yz, straightBlade, backPole, hipBlade, backBlade } from './_shared';

/** a faceted crystal: two cones base to base, centred at `at` */
const crystal = (k: Kit, r: number, h: number, at: V3, color = 'glow', seg = 5, rot: V3 = [0, 0, 0]) => {
  k.lathe([[0, -h * 0.4], [r, 0], [r * 0.8, h * 0.25], [0, h * 0.6]], { color, kind: 'glow', at, rot, seg });
};

export const MAGIC_ITEMS: ItemDef[] = [
  {
    id: 'staff_crystal',
    name: 'Crystal Staff',
    category: 'Magic',
    slot: 'hand_r',
    alt: { back: backPole(0.3) },
    colors: { wood: '#4f3a28', metal: '#c9a13b', glow: '#7ad7f0' },
    tags: ['magic', 'wizard', 'staff', 'two-handed'],
    build: (k) => {
      k.tube([[0, -0.75, 0], [0, -0.2, 0.012], [0, 0.4, -0.01], [0, 0.95, 0]], [0.014, 0.017, 0.017, 0.02], { color: 'wood', seg: 8 });
      k.cyl(0.02, 0.016, 0.05, { color: 'metal', kind: 'metal', at: [0, -0.76, 0], seg: 8 });
      k.cyl(0.026, 0.022, 0.05, { color: 'metal', kind: 'metal', at: [0, 0.96, 0], seg: 8 });
      // three claws cradle the crystal
      for (let i = 0; i < 3; i++) {
        const a = (i * 120 * Math.PI) / 180;
        k.tube([[Math.cos(a) * 0.02, 0.97, Math.sin(a) * 0.02], [Math.cos(a) * 0.08, 1.05, Math.sin(a) * 0.08], [Math.cos(a) * 0.075, 1.16, Math.sin(a) * 0.075], [Math.cos(a) * 0.04, 1.22, Math.sin(a) * 0.04]], [0.014, 0.012, 0.009, 0.004], { color: 'metal', kind: 'metal', seg: 6 });
      }
      crystal(k, 0.055, 0.22, [0, 1.11, 0]);
    },
  },
  {
    id: 'wand',
    name: 'Wand',
    category: 'Magic',
    slot: 'hand_r',
    alt: { hip_r: { pos: [0, -0.08, 0.025], rot: [180, 0, 12] }, ...hipBlade(0) },
    colors: { wood: '#3b2a20', accent: '#c9a13b', glow: '#f7e58a' },
    tags: ['magic', 'wizard', 'one-handed'],
    build: (k) => {
      k.lathe([[0, -0.07], [0.012, -0.065], [0.015, -0.03], [0.012, 0.03], [0.014, 0.045], [0.009, 0.06], [0.004, 0.3], [0, 0.31]], { color: 'wood', seg: 7 });
      k.cyl(0.0155, 0.0155, 0.012, { color: 'accent', kind: 'metal', at: [0, 0.045, 0], seg: 7 });
      k.sphere(0.014, { color: 'glow', kind: 'glow', at: [0, 0.315, 0], seg: 6 });
    },
  },
  {
    id: 'wand_star',
    name: 'Star Wand',
    category: 'Magic',
    slot: 'hand_r',
    colors: { primary: '#f2a7b8', glow: '#ffe27a', ribbon: '#f4f1ea' },
    tags: ['magic', 'fairy', 'cute', 'magical-girl'],
    build: (k) => {
      k.cyl(0.011, 0.012, 0.36, { color: 'primary', at: [0, 0.1, 0], seg: 7 });
      k.sphere(0.018, { color: 'ribbon', at: [0, -0.085, 0], seg: 6 });
      const star: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * 36 * Math.PI) / 180;
        const r = i % 2 ? 0.038 : 0.085;
        star.push([Math.sin(a) * r, Math.cos(a) * r]);
      }
      yz(k, star, 0.03, { color: 'glow', kind: 'glow', at: [0, 0.34, 0], bevel: 0.01 });
      k.both((s) => k.box([0.004, 0.12, 0.025], { color: 'ribbon', at: [0, 0.2, s * 0.03], rot: [s * 22, 0, 0] }));
    },
  },
  {
    id: 'orb',
    name: 'Arcane Orb',
    category: 'Magic',
    slot: 'hand_l',
    alt: { hand_r: {} },
    colors: { glow: '#b06cf2', metal: '#c9a13b', core: '#f0d9ff' },
    tags: ['magic', 'sorcerer', 'focus', 'glow'],
    build: (k) => {
      // a short handle in the fist with the orb held above it in a claw
      k.cyl(0.014, 0.016, 0.12, { color: 'metal', kind: 'metal', at: [0, 0, 0], seg: 7 });
      k.sphere(0.02, { color: 'metal', kind: 'metal', at: [0, -0.065, 0], seg: 6 });
      for (let i = 0; i < 4; i++) {
        const a = ((i * 90 + 45) * Math.PI) / 180;
        k.tube([[0, 0.055, 0], [Math.cos(a) * 0.06, 0.09, Math.sin(a) * 0.06], [Math.cos(a) * 0.066, 0.15, Math.sin(a) * 0.066], [Math.cos(a) * 0.04, 0.2, Math.sin(a) * 0.04]], [0.01, 0.009, 0.007, 0.003], { color: 'metal', kind: 'metal', seg: 5 });
      }
      k.sphere(0.06, { color: 'glow', kind: 'glow', at: [0, 0.145, 0], seg: 10 });
      k.sphere(0.03, { color: 'core', kind: 'glow', at: [0.012, 0.16, 0.035], seg: 6 });
    },
  },
  {
    id: 'spellbook',
    name: 'Spellbook',
    category: 'Magic',
    slot: 'hand_l',
    alt: { hand_r: {}, hip_l: { pos: [0, -0.14, 0.035], rot: [0, 90, 0] }, back_low: { pos: [0, -0.1, 0.035], rot: [0, 90, 0] } },
    colors: { primary: '#3d2a5c', pages: '#f1e6cf', metal: '#c9a13b', glow: '#b06cf2' },
    tags: ['magic', 'wizard', 'tome', 'scholar'],
    build: (k) => {
      // clutched by the spine edge like the plain book, but thicker, with clasps and a glowing sigil
      k.box([0.05, 0.25, 0.18], { color: 'pages', at: [0, 0.06, 0.065] });
      k.both((s) => {
        k.box([0.008, 0.27, 0.195], { color: 'primary', at: [s * 0.029, 0.06, 0.062] });
        for (const [y, z] of [[0.18, 0.145], [-0.06, 0.145], [0.18, -0.015], [-0.06, -0.015]]) k.box([0.012, 0.035, 0.035], { color: 'metal', kind: 'metal', at: [s * 0.03, y, z] });
        k.cyl(0.042, 0.042, 0.006, { color: 'glow', kind: 'glow', at: [s * 0.034, 0.06, 0.065], rot: [0, 0, 90], seg: 6 });
        k.cyl(0.022, 0.022, 0.008, { color: 'primary', at: [s * 0.035, 0.06, 0.065], rot: [0, 0, 90], seg: 6 });
      });
      k.box([0.066, 0.27, 0.012], { color: 'primary', at: [0, 0.06, -0.034] });
      for (const y of [-0.02, 0.14]) k.box([0.07, 0.02, 0.03], { color: 'metal', kind: 'metal', at: [0, y, 0.15] });
    },
  },
  {
    id: 'crystal_ball',
    name: 'Crystal Ball',
    category: 'Magic',
    slot: 'hand_l',
    alt: { hand_r: {} },
    colors: { glow: '#8fd0e8', metal: '#c9a13b', mist: '#f0f6ff' },
    tags: ['magic', 'seer', 'fortune', 'glow'],
    build: (k) => {
      k.cyl(0.016, 0.018, 0.1, { color: 'metal', kind: 'metal', at: [0, 0, 0], seg: 7 });
      k.lathe([[0.02, 0.04], [0.06, 0.06], [0.07, 0.075], [0.055, 0.085], [0, 0.085]], { color: 'metal', kind: 'metal', seg: 10 });
      k.cyl(0.03, 0.02, 0.02, { color: 'metal', kind: 'metal', at: [0, -0.06, 0], seg: 7 });
      k.sphere(0.085, { color: 'glow', kind: 'glow', at: [0, 0.155, 0], seg: 12, shade: -0.2 });
      k.sphere(0.04, { color: 'mist', kind: 'glow', at: [0.015, 0.17, 0.035], scale: [1.2, 0.7, 0.8], seg: 6 });
      k.sphere(0.028, { color: 'mist', kind: 'glow', at: [-0.03, 0.14, 0.05], scale: [1.2, 0.7, 0.8], seg: 6 });
    },
  },
  {
    id: 'sword_magic',
    name: 'Runeblade',
    category: 'Magic',
    slot: 'hand_r',
    alt: { ...hipBlade(), back: backBlade(1.0) },
    colors: { metal: '#3a3f52', grip: '#1f2430', accent: '#c9a13b', glow: '#6cf2d0' },
    tags: ['magic', 'melee', 'blade', 'enchanted'],
    build: (k) => {
      k.cyl(0.015, 0.017, 0.16, { color: 'grip', at: [0, -0.02, 0], seg: 8 });
      crystal(k, 0.026, 0.07, [0, -0.125, 0], 'glow', 5);
      // winged crossguard
      yz(k, [[-0.15, 0.04], [-0.1, -0.01], [0, -0.02], [0.1, -0.01], [0.15, 0.04], [0.08, 0.025], [0, 0.03], [-0.08, 0.025]], 0.03, { color: 'accent', kind: 'metal', at: [0, 0.075, 0], bevel: 0.006 });
      yz(k, straightBlade(0.86, 0.034, 0.16, 0.9), 0.01, { color: 'metal', kind: 'metal', at: [0, 0.09, 0], bevel: 0.004 });
      // glowing fuller and runes
      k.box([0.014, 0.6, 0.012], { color: 'glow', kind: 'glow', at: [0, 0.42, 0] });
      for (let i = 0; i < 4; i++) k.box([0.015, 0.012, 0.04], { color: 'glow', kind: 'glow', at: [0, 0.22 + i * 0.13, 0], rot: [i % 2 ? 30 : -30, 0, 0] });
    },
  },
  {
    id: 'rune_halo',
    name: 'Rune Halo',
    category: 'Magic',
    slot: 'back',
    alt: { head: { pos: [0, 0.4, -1.9], rot: [0, 180, 0], scale: 0.75 } },
    colors: { glow: '#ffd36b', core: '#fff3c4' },
    tags: ['magic', 'holy', 'mandala', 'glow', 'boss'],
    build: (k) => {
      // a floating ring of sigils behind the head and shoulders
      const c: V3 = [0, 0.28, 0.16];
      k.torus(0.36, 0.012, { color: 'glow', kind: 'glow', at: c, rot: [90, 0, 0], seg: 14 });
      k.torus(0.27, 0.007, { color: 'glow', kind: 'glow', at: c, rot: [90, 0, 0], seg: 12, shade: -0.15 });
      for (let i = 0; i < 8; i++) {
        const a = (i * 45 * Math.PI) / 180;
        const p: V3 = [c[0] + Math.sin(a) * 0.315, c[1] + Math.cos(a) * 0.315, c[2]];
        if (i % 2) k.box([0.05, 0.05, 0.008], { color: 'core', kind: 'glow', at: p, rot: [0, 0, 45 - i * 45] });
        else k.extrude([[0, 0.04], [0.03, -0.025], [-0.03, -0.025]], 0.008, { color: 'core', kind: 'glow', at: p, rot: [0, 0, -i * 45] });
        k.cone(0.014, 0.1, { color: 'glow', kind: 'glow', at: [c[0] + Math.sin(a) * 0.372, c[1] + Math.cos(a) * 0.372, c[2]], rot: [0, 0, -i * 45], seg: 4, scale: [1, 1, 0.4] });
      }
    },
  },
  {
    id: 'staff_lantern',
    name: 'Lantern Staff',
    category: 'Magic',
    slot: 'hand_r',
    alt: { back: backPole(0.3) },
    colors: { wood: '#5d4027', metal: '#3e434b', glow: '#8ff2a0' },
    tags: ['magic', 'staff', 'light', 'wanderer', 'necromancer'],
    build: (k) => {
      // shepherd's crook with a lantern hanging from the hook (hook curls towards +Z)
      k.tube([[0, -0.75, 0], [0, 0.3, 0], [0, 0.98, 0], [0, 1.13, 0.05], [0, 1.16, 0.14], [0, 1.1, 0.2], [0, 1.04, 0.19]], [0.016, 0.018, 0.018, 0.017, 0.015, 0.013, 0.011], { color: 'wood', seg: 8 });
      k.cyl(0.02, 0.02, 0.2, { color: 'metal', at: [0, 0, 0], seg: 8, shade: 0.2 });
      k.cyl(0.003, 0.003, 0.09, { color: 'metal', kind: 'metal', at: [0, 1.0, 0.19], seg: 4 });
      k.cone(0.05, 0.04, { color: 'metal', kind: 'metal', at: [0, 0.92, 0.19], seg: 6 });
      k.cyl(0.036, 0.036, 0.1, { color: 'glow', kind: 'glow', at: [0, 0.87, 0.19], seg: 6 });
      for (let i = 0; i < 3; i++) k.box([0.006, 0.1, 0.006], { color: 'metal', kind: 'metal', at: [Math.cos(i * 2.094) * 0.038, 0.87, 0.19 + Math.sin(i * 2.094) * 0.038] });
      k.cyl(0.046, 0.05, 0.02, { color: 'metal', kind: 'metal', at: [0, 0.81, 0.19], seg: 6 });
    },
  },
  {
    id: 'staff_skull',
    name: 'Skull Staff',
    category: 'Magic',
    slot: 'hand_r',
    alt: { back: backPole(0.3) },
    colors: { wood: '#2f2622', bone: '#e8dfc8', glow: '#7dff5a', wrap: '#7a2e3a' },
    tags: ['magic', 'staff', 'necromancer', 'shaman', 'dark'],
    build: (k) => {
      k.tube([[0, -0.75, 0], [0, -0.1, -0.015], [0, 0.5, 0.012], [0, 0.98, 0]], [0.013, 0.017, 0.017, 0.021], { color: 'wood', seg: 8 });
      k.cyl(0.021, 0.021, 0.18, { color: 'wrap', at: [0, 0, -0.01], seg: 8 });
      // skull facing +Z
      const c: V3 = [0, 1.08, 0.005];
      k.sphere(0.075, { color: 'bone', at: c, scale: [0.92, 1, 1.05], seg: 10 });
      k.box([0.085, 0.06, 0.07], { color: 'bone', at: [0, 1.01, 0.03] });
      k.both((s) => {
        k.sphere(0.022, { color: 'glow', kind: 'glow', at: [s * 0.03, 1.07, 0.068], seg: 6 });
        k.box([0.012, 0.03, 0.012], { color: '#1a1614', at: [s * 0.018, 0.99, 0.066] });
        // feathers / charms
        k.cone(0.018, 0.14, { color: 'wrap', at: [s * 0.03, 0.95, -0.02], rot: [180, 0, s * 24], seg: 4, scale: [1, 1, 0.3] });
      });
      k.box([0.012, 0.03, 0.012], { color: '#1a1614', at: [0, 1.03, 0.07] });
      k.cyl(0.026, 0.022, 0.03, { color: 'wrap', at: [0, 0.975, 0], seg: 8 });
    },
  },
];
