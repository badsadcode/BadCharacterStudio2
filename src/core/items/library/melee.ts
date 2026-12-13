/** Melee weapons. Grip centred on the origin, business end up +Y, cutting edge towards +Z. */
import type { ItemDef, Kit } from '../kit';
import { yz, straightBlade, curvedBlade, polar, hipBlade, backBlade, backPole } from './_shared';

/** Round grip with a slightly darker pommel-side taper. */
const grip = (k: Kit, y0: number, y1: number, r = 0.015, color = 'grip') =>
  k.cyl(r, r * 1.12, y1 - y0, { color, at: [0, (y0 + y1) / 2, 0], seg: 8 });

/** Wooden / metal shaft from y0 to y1. */
const shaft = (k: Kit, y0: number, y1: number, r = 0.016, color = 'wood', kind: 'matte' | 'metal' = 'matte') =>
  k.cyl(r * 0.94, r, y1 - y0, { color, kind, at: [0, (y0 + y1) / 2, 0], seg: 8 });

export const MELEE_ITEMS: ItemDef[] = [
  {
    id: 'dagger',
    name: 'Dagger',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade(0), thigh_r: { pos: [0, 0.1, 0.025], rot: [-90, -80, 90] }, shin_l: { pos: [0.06, 0.1, -0.05], rot: [180, 0, 0] } },
    colors: { metal: '#c9ced6', grip: '#3b2a20', accent: '#8c6a3a' },
    tags: ['melee', 'one-handed', 'blade', 'stealth'],
    build: (k) => {
      grip(k, -0.05, 0.05, 0.013);
      k.sphere(0.018, { color: 'accent', kind: 'metal', at: [0, -0.06, 0], seg: 8 });
      k.box([0.024, 0.016, 0.09], { color: 'accent', kind: 'metal', at: [0, 0.057, 0] });
      yz(k, straightBlade(0.23, 0.02, 0.09), 0.007, { color: 'metal', kind: 'metal', at: [0, 0.065, 0], bevel: 0.0025 });
    },
  },
  {
    id: 'knife_combat',
    name: 'Combat Knife',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { thigh_r: { pos: [0, 0.1, 0.025], rot: [-90, -80, 90] }, hip_r: { pos: [0, 0, 0.03], rot: [-90, -70, 90] }, chest: { pos: [0.09, 0.05, 0.02], rot: [-90, -60, 90] } },
    colors: { metal: '#8d939c', grip: '#2b2f33' },
    tags: ['melee', 'one-handed', 'blade', 'modern'],
    build: (k) => {
      k.box([0.022, 0.11, 0.03], { color: 'grip', at: [0, -0.005, 0] });
      k.box([0.024, 0.014, 0.034], { color: 'grip', shade: -0.3, at: [0, -0.06, 0] });
      k.box([0.018, 0.012, 0.062], { color: 'metal', kind: 'metal', at: [0, 0.056, 0.004], shade: -0.3 });
      // clip-point blade with a serrated spine
      yz(k, [[-0.016, 0], [0.02, 0], [0.022, 0.12], [0.006, 0.19], [-0.008, 0.2], [-0.012, 0.15], [-0.016, 0.14]], 0.006, {
        color: 'metal', kind: 'metal', at: [0, 0.062, 0], bevel: 0.002,
      });
    },
  },
  {
    id: 'sword_short',
    name: 'Short Sword',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade(), back: backBlade(0.55) },
    colors: { metal: '#c9ced6', grip: '#6b3f26', accent: '#b08d4a' },
    tags: ['melee', 'one-handed', 'blade'],
    build: (k) => {
      grip(k, -0.05, 0.055);
      k.sphere(0.028, { color: 'accent', at: [0, -0.07, 0], seg: 8 });
      k.cyl(0.03, 0.038, 0.03, { color: 'accent', at: [0, 0.07, 0], seg: 8, scale: [0.8, 1, 1.3] });
      // leaf-shaped gladius blade
      yz(k, [[-0.03, 0], [0.03, 0], [0.026, 0.14], [0.034, 0.34], [0.022, 0.44], [0, 0.52], [-0.022, 0.44], [-0.034, 0.34], [-0.026, 0.14]], 0.009, {
        color: 'metal', kind: 'metal', at: [0, 0.085, 0], bevel: 0.0035,
      });
    },
  },
  {
    id: 'sword_long',
    name: 'Longsword',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade(), back: backBlade(1.0) },
    colors: { metal: '#d3d8df', grip: '#2f2a3a', accent: '#9aa0a8' },
    tags: ['melee', 'blade', 'knight'],
    build: (k) => {
      grip(k, -0.13, 0.06);
      k.cyl(0.03, 0.03, 0.02, { color: 'accent', kind: 'metal', at: [0, -0.15, 0], rot: [0, 0, 90], seg: 10 });
      k.box([0.026, 0.02, 0.26], { color: 'accent', kind: 'metal', at: [0, 0.07, 0] });
      k.both((s) => k.box([0.028, 0.03, 0.03], { color: 'accent', kind: 'metal', at: [0, 0.07, s * 0.13] }));
      yz(k, straightBlade(0.92, 0.026, 0.11), 0.008, { color: 'metal', kind: 'metal', at: [0, 0.08, 0], bevel: 0.003 });
      k.box([0.01, 0.5, 0.012], { color: 'metal', kind: 'metal', shade: -0.25, at: [0, 0.34, 0] });
    },
  },
  {
    id: 'sword_great',
    name: 'Greatsword',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backBlade(1.35, 0.05) },
    colors: { metal: '#bfc5cd', grip: '#4a2b1c', accent: '#7d848d' },
    tags: ['melee', 'two-handed', 'blade', 'heavy'],
    build: (k) => {
      grip(k, -0.27, 0.07, 0.017);
      k.sphere(0.036, { color: 'accent', kind: 'metal', at: [0, -0.3, 0], seg: 8, scale: [0.8, 1.2, 1] });
      // long, down-swept crossguard
      yz(k, [[-0.2, -0.03], [-0.17, 0.012], [0, 0.03], [0.17, 0.012], [0.2, -0.03], [0.15, -0.012], [0, 0], [-0.15, -0.012]], 0.03, {
        color: 'accent', kind: 'metal', at: [0, 0.085, 0], bevel: 0.006,
      });
      // broad blade with parrying lugs above the ricasso
      yz(k, [[-0.036, 0], [0.036, 0], [0.036, 0.14], [0.075, 0.16], [0.05, 0.2], [0.048, 0.98], [0, 1.16], [-0.048, 0.98], [-0.05, 0.2], [-0.075, 0.16], [-0.036, 0.14]], 0.011, {
        color: 'metal', kind: 'metal', at: [0, 0.1, 0], bevel: 0.004,
      });
      k.box([0.014, 0.66, 0.02], { color: 'metal', kind: 'metal', shade: -0.25, at: [0, 0.64, 0] });
    },
  },
  {
    id: 'sabre',
    name: 'Sabre',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade(), back: backBlade(0.85) },
    colors: { metal: '#d3d8df', grip: '#26262b', accent: '#c9a13b' },
    tags: ['melee', 'one-handed', 'blade', 'pirate', 'cavalry'],
    build: (k) => {
      grip(k, -0.055, 0.055);
      k.sphere(0.02, { color: 'accent', kind: 'metal', at: [0, -0.065, -0.004], seg: 8 });
      k.box([0.03, 0.014, 0.1], { color: 'accent', kind: 'metal', at: [0, 0.062, 0.005] });
      // knuckle bow
      k.tube([[0, 0.062, 0.05], [0, 0.03, 0.075], [0, -0.03, 0.07], [0, -0.068, 0.012]], 0.007, { color: 'accent', kind: 'metal', seg: 8 });
      yz(k, curvedBlade(0.8, 0.02, 0.024, 0.1, 7, 0.12), 0.007, { color: 'metal', kind: 'metal', at: [0, 0.068, 0], bevel: 0.0025 });
    },
  },
  {
    id: 'katana',
    name: 'Katana',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade(0.03), back: backBlade(0.9) },
    colors: { metal: '#dfe3e8', grip: '#1f2430', accent: '#c9a13b', wrap: '#e8e2d2' },
    tags: ['melee', 'blade', 'samurai', 'ninja'],
    build: (k) => {
      k.cyl(0.015, 0.016, 0.26, { color: 'grip', at: [0, -0.06, 0], seg: 8, scale: [0.8, 1, 1.15] });
      // diamond wrap hints
      for (let i = 0; i < 5; i++) k.box([0.027, 0.014, 0.02], { color: 'wrap', at: [0, -0.16 + i * 0.05, 0], rot: [45, 0, 0] });
      k.cyl(0.016, 0.017, 0.02, { color: 'accent', kind: 'metal', at: [0, -0.195, 0], seg: 8, scale: [0.8, 1, 1.15] });
      k.cyl(0.042, 0.042, 0.008, { color: 'accent', kind: 'metal', at: [0, 0.075, 0], seg: 10 });
      k.box([0.012, 0.025, 0.03], { color: 'accent', kind: 'metal', at: [0, 0.09, 0] });
      yz(k, curvedBlade(0.74, 0.016, 0.014, 0.07, 7, 0.07), 0.007, { color: 'metal', kind: 'metal', at: [0, 0.08, 0.002], bevel: 0.0025 });
    },
  },
  {
    id: 'rapier',
    name: 'Rapier',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade() },
    colors: { metal: '#d9dde3', grip: '#3a2430', accent: '#c9a13b' },
    tags: ['melee', 'one-handed', 'blade', 'duelist'],
    build: (k) => {
      grip(k, -0.055, 0.045, 0.013);
      k.sphere(0.02, { color: 'accent', kind: 'metal', at: [0, -0.07, 0], seg: 8, scale: [1, 1.3, 1] });
      // cup guard, bowl opening towards the hand
      k.dome(0.062, { color: 'accent', kind: 'metal', at: [0, 0.035, 0], seg: 10, arc: 0.85 });
      k.cyl(0.007, 0.007, 0.2, { color: 'accent', kind: 'metal', at: [0, 0.05, 0], rot: [90, 0, 0], seg: 6 });
      k.tube([[0, 0.05, 0.06], [0, 0.0, 0.072], [0, -0.05, 0.05], [0, -0.07, 0.012]], 0.005, { color: 'accent', kind: 'metal', seg: 8 });
      k.cyl(0.0035, 0.008, 0.95, { color: 'metal', kind: 'metal', at: [0, 0.57, 0], seg: 5 });
    },
  },
  {
    id: 'cleaver',
    name: 'Cleaver',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { hip_r: { pos: [0, -0.04, 0.03], rot: [-90, -80, 90] } },
    colors: { metal: '#b9bfc7', wood: '#5a3a26' },
    tags: ['melee', 'one-handed', 'butcher', 'kitchen'],
    build: (k) => {
      k.box([0.026, 0.12, 0.032], { color: 'wood', at: [0, -0.005, 0] });
      k.both((s) => k.cyl(0.005, 0.005, 0.03, { color: 'metal', kind: 'metal', at: [0, s * 0.03, 0], rot: [0, 0, 90], seg: 6 }));
      yz(k, [[-0.022, 0], [0.02, 0], [0.095, 0.03], [0.1, 0.2], [0.08, 0.215], [-0.022, 0.215]], 0.008, {
        color: 'metal', kind: 'metal', at: [0, 0.055, 0], bevel: 0.003,
      });
      k.cyl(0.012, 0.012, 0.012, { color: 'metal', kind: 'metal', shade: -0.6, at: [0, 0.235, 0.0], rot: [0, 0, 90], seg: 8 });
    },
  },
  {
    id: 'machete',
    name: 'Machete',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade(), back: backBlade(0.6) },
    colors: { metal: '#aab0b8', grip: '#30302c' },
    tags: ['melee', 'one-handed', 'blade', 'survival', 'jungle'],
    build: (k) => {
      k.box([0.026, 0.125, 0.034], { color: 'grip', at: [0, -0.005, 0] });
      k.box([0.028, 0.02, 0.044], { color: 'grip', shade: -0.3, at: [0, -0.068, 0.004] });
      yz(k, [[-0.02, 0], [0.018, 0], [0.03, 0.16], [0.05, 0.38], [0.04, 0.47], [0.0, 0.52], [-0.03, 0.5], [-0.026, 0.3]], 0.006, {
        color: 'metal', kind: 'metal', at: [0, 0.058, 0], bevel: 0.002,
      });
    },
  },
  {
    id: 'axe_battle',
    name: 'Battle Axe',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.2, 0.05, 150), hip_r: { pos: [0, -0.36, 0.04], rot: [0, 90, 0] } },
    colors: { wood: '#5d4027', metal: '#aeb4bd', wrap: '#2e2a28' },
    tags: ['melee', 'axe', 'viking', 'heavy'],
    build: (k) => {
      shaft(k, -0.22, 0.62, 0.017);
      k.cyl(0.02, 0.02, 0.12, { color: 'wrap', at: [0, 0, 0], seg: 8 });
      k.cyl(0.021, 0.021, 0.04, { color: 'metal', kind: 'metal', at: [0, -0.22, 0], seg: 8 });
      // double-bitted head
      k.both((s) =>
        yz(k, [[0.015, -0.035], [0.07, -0.06], [0.15, -0.13], [0.175, 0], [0.15, 0.13], [0.07, 0.06], [0.015, 0.035]].map(([z, y]) => [s * z, y] as [number, number]), 0.02, {
          color: 'metal', kind: 'metal', at: [0, 0.5, 0], bevel: 0.007,
        }));
      k.box([0.04, 0.1, 0.05], { color: 'metal', kind: 'metal', shade: -0.2, at: [0, 0.5, 0] });
      k.cone(0.016, 0.09, { color: 'metal', kind: 'metal', at: [0, 0.62, 0], seg: 6 });
    },
  },
  {
    id: 'axe_great',
    name: 'Greataxe',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.25, 0.05, 155) },
    colors: { wood: '#4a3321', metal: '#9aa1ab', accent: '#7a2e2e' },
    tags: ['melee', 'two-handed', 'axe', 'heavy', 'barbarian'],
    build: (k) => {
      shaft(k, -0.5, 0.95, 0.019);
      k.cyl(0.022, 0.022, 0.2, { color: 'accent', at: [0, -0.02, 0], seg: 8 });
      k.cyl(0.022, 0.022, 0.16, { color: 'accent', at: [0, -0.38, 0], seg: 8 });
      k.sphere(0.028, { color: 'metal', kind: 'metal', at: [0, -0.5, 0], seg: 8 });
      // one huge bearded blade
      yz(k, [[0.01, -0.05], [0.08, -0.07], [0.2, -0.3], [0.27, -0.2], [0.3, 0], [0.26, 0.17], [0.19, 0.24], [0.08, 0.08], [0.01, 0.06]], 0.024, {
        color: 'metal', kind: 'metal', at: [0, 0.78, 0], bevel: 0.009,
      });
      k.box([0.046, 0.14, 0.06], { color: 'metal', kind: 'metal', shade: -0.25, at: [0, 0.785, 0] });
      k.cone(0.03, 0.13, { color: 'metal', kind: 'metal', at: [0, 0.785, -0.03], rot: [-90, 0, 0], seg: 6, scale: [0.6, 1, 1] });
    },
  },
  {
    id: 'hammer_war',
    name: 'War Hammer',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.2, 0.06, 150), hip_r: { pos: [0, -0.48, 0.05], rot: [0, 90, 0] } },
    colors: { wood: '#5d4027', metal: '#8f96a0', accent: '#c9a13b' },
    tags: ['melee', 'blunt', 'heavy', 'paladin'],
    build: (k) => {
      shaft(k, -0.2, 0.6, 0.017);
      k.cyl(0.02, 0.02, 0.13, { color: 'accent', at: [0, 0, 0], seg: 8, shade: -0.4 });
      k.cyl(0.022, 0.022, 0.03, { color: 'accent', kind: 'metal', at: [0, -0.2, 0], seg: 8 });
      k.box([0.075, 0.1, 0.11], { color: 'metal', kind: 'metal', at: [0, 0.56, 0.01] });
      k.box([0.095, 0.12, 0.05], { color: 'metal', kind: 'metal', shade: 0.12, at: [0, 0.56, 0.085] });
      k.both((s) => k.box([0.08, 0.016, 0.115], { color: 'accent', kind: 'metal', at: [0, 0.56 + s * 0.04, 0.01] }));
      k.cone(0.034, 0.14, { color: 'metal', kind: 'metal', at: [0, 0.56, -0.04], rot: [-90, 0, 0], seg: 4 });
      k.cone(0.02, 0.08, { color: 'metal', kind: 'metal', at: [0, 0.61, 0], seg: 6 });
    },
  },
  {
    id: 'mace',
    name: 'Flanged Mace',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { hip_r: { pos: [0, -0.36, 0.06], rot: [0, 90, 0] }, back: backPole(0.15, 0.07, 150) },
    colors: { metal: '#a3a9b3', grip: '#4a2b1c', accent: '#c9a13b' },
    tags: ['melee', 'one-handed', 'blunt', 'cleric'],
    build: (k) => {
      shaft(k, -0.1, 0.42, 0.014, 'metal', 'metal');
      k.cyl(0.018, 0.019, 0.14, { color: 'grip', at: [0, -0.01, 0], seg: 8 });
      k.sphere(0.024, { color: 'accent', kind: 'metal', at: [0, -0.1, 0], seg: 8 });
      k.cyl(0.022, 0.022, 0.016, { color: 'accent', kind: 'metal', at: [0, 0.07, 0], seg: 8 });
      k.cyl(0.03, 0.03, 0.15, { color: 'metal', kind: 'metal', shade: -0.25, at: [0, 0.45, 0], seg: 6 });
      for (let i = 0; i < 6; i++)
        k.extrude([[0.02, -0.08], [0.065, -0.045], [0.08, 0.02], [0.05, 0.075], [0.02, 0.085]], 0.014, {
          color: 'metal', kind: 'metal', at: [0, 0.45, 0], rot: [0, i * 60, 0], bevel: 0.004,
        });
      k.cone(0.022, 0.06, { color: 'accent', kind: 'metal', at: [0, 0.525, 0], seg: 6 });
    },
  },
  {
    id: 'morningstar',
    name: 'Morning Star',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { hip_r: { pos: [0, -0.41, 0.08], rot: [0, 90, 0] } },
    colors: { wood: '#4a3321', metal: '#7f8690', grip: '#2a2422' },
    tags: ['melee', 'one-handed', 'blunt', 'spiked'],
    build: (k) => {
      shaft(k, -0.1, 0.42, 0.016);
      k.cyl(0.019, 0.02, 0.13, { color: 'grip', at: [0, -0.01, 0], seg: 8 });
      k.cyl(0.022, 0.02, 0.06, { color: 'metal', kind: 'metal', at: [0, 0.41, 0], seg: 8 });
      const c: [number, number, number] = [0, 0.5, 0];
      k.sphere(0.07, { color: 'metal', kind: 'metal', at: c, seg: 10 });
      k.cone(0.02, 0.06, { color: 'metal', kind: 'metal', shade: 0.2, seg: 5, ...polar(0.062, 0, 0, c) });
      for (let i = 0; i < 6; i++) k.cone(0.02, 0.06, { color: 'metal', kind: 'metal', shade: 0.2, seg: 5, ...polar(0.062, i * 60, 90, c) });
      for (let i = 0; i < 4; i++) k.cone(0.02, 0.06, { color: 'metal', kind: 'metal', shade: 0.2, seg: 5, ...polar(0.062, i * 90 + 45, 42, c) });
      for (let i = 0; i < 4; i++) k.cone(0.02, 0.06, { color: 'metal', kind: 'metal', shade: 0.2, seg: 5, ...polar(0.062, i * 90, 135, c) });
    },
  },
  {
    id: 'club',
    name: 'Spiked Club',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { hip_r: { pos: [0, -0.3, 0.07], rot: [0, 90, 0] }, back: backPole(0.2, 0.08, 150) },
    colors: { wood: '#6e4a2c', metal: '#8f96a0', wrap: '#3a2c22' },
    tags: ['melee', 'one-handed', 'blunt', 'caveman', 'orc'],
    build: (k) => {
      k.lathe([[0, -0.1], [0.022, -0.095], [0.019, -0.07], [0.018, 0.08], [0.03, 0.25], [0.05, 0.42], [0.055, 0.52], [0.04, 0.575], [0, 0.585]], { color: 'wood', seg: 8 });
      k.cyl(0.021, 0.022, 0.12, { color: 'wrap', at: [0, 0, 0], seg: 8 });
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4; i++)
          k.cone(0.012, 0.035, { color: 'metal', kind: 'metal', seg: 4, ...polar(0.045 + j * 0.003, i * 90 + j * 45, 90, [0, 0.36 + j * 0.075, 0]) });
    },
  },
  {
    id: 'spear',
    name: 'Spear',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.2) },
    colors: { wood: '#7a5433', metal: '#c2c7cf', accent: '#8a2f2f' },
    tags: ['melee', 'polearm', 'thrown', 'reach'],
    build: (k) => {
      shaft(k, -0.8, 1.02, 0.014);
      k.cone(0.014, 0.06, { color: 'metal', kind: 'metal', at: [0, -0.8, 0], rot: [180, 0, 0], seg: 6 });
      k.cyl(0.018, 0.018, 0.07, { color: 'accent', at: [0, 0.95, 0], seg: 8 });
      k.cyl(0.014, 0.019, 0.07, { color: 'metal', kind: 'metal', at: [0, 1.03, 0], seg: 8 });
      yz(k, [[-0.012, 0], [0.012, 0], [0.04, 0.07], [0.03, 0.17], [0, 0.27], [-0.03, 0.17], [-0.04, 0.07]], 0.012, {
        color: 'metal', kind: 'metal', at: [0, 1.06, 0], bevel: 0.005,
      });
    },
  },
  {
    id: 'halberd',
    name: 'Halberd',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.25) },
    colors: { wood: '#4f3a28', metal: '#b4bac2', accent: '#7d848d' },
    tags: ['melee', 'two-handed', 'polearm', 'guard'],
    build: (k) => {
      shaft(k, -0.85, 1.12, 0.016);
      k.cyl(0.019, 0.014, 0.05, { color: 'accent', kind: 'metal', at: [0, -0.85, 0], seg: 8 });
      k.cyl(0.021, 0.021, 0.3, { color: 'accent', kind: 'metal', at: [0, 1.0, 0], seg: 8 });
      // axe blade
      yz(k, [[0.015, -0.06], [0.07, -0.05], [0.17, -0.15], [0.2, 0], [0.17, 0.15], [0.07, 0.05], [0.015, 0.06]], 0.016, {
        color: 'metal', kind: 'metal', at: [0, 1.0, 0], bevel: 0.006,
      });
      // back hook
      yz(k, [[-0.015, 0.04], [-0.015, -0.04], [-0.08, -0.02], [-0.14, -0.08], [-0.11, 0.02]], 0.014, { color: 'metal', kind: 'metal', at: [0, 1.0, 0], bevel: 0.005 });
      // top spike
      yz(k, [[-0.018, 0], [0.018, 0], [0.022, 0.06], [0, 0.34], [-0.022, 0.06]], 0.014, { color: 'metal', kind: 'metal', at: [0, 1.13, 0], bevel: 0.005 });
    },
  },
  {
    id: 'trident',
    name: 'Trident',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.2) },
    colors: { metal: '#c9a13b', grip: '#2d5a66' },
    tags: ['melee', 'polearm', 'sea', 'gladiator'],
    build: (k) => {
      shaft(k, -0.75, 0.9, 0.014, 'metal', 'metal');
      k.cyl(0.018, 0.018, 0.2, { color: 'grip', at: [0, 0, 0], seg: 8 });
      k.cyl(0.018, 0.018, 0.14, { color: 'grip', at: [0, -0.5, 0], seg: 8 });
      k.sphere(0.022, { color: 'metal', kind: 'metal', at: [0, -0.76, 0], seg: 8 });
      k.sphere(0.03, { color: 'metal', kind: 'metal', at: [0, 0.9, 0], seg: 8, scale: [0.8, 1, 1.2] });
      k.cyl(0.011, 0.014, 0.28, { color: 'metal', kind: 'metal', at: [0, 1.04, 0], seg: 6 });
      k.cone(0.022, 0.09, { color: 'metal', kind: 'metal', at: [0, 1.17, 0], seg: 6, scale: [0.6, 1, 1] });
      k.both((s) => {
        k.tube([[0, 0, 0.9], [0, 0, 0.94], [0, 0, 1.0], [0, 0, 1.12]].map(([, , y], i) => [0, y, s * [0.01, 0.07, 0.1, 0.1][i]] as [number, number, number]), [0.013, 0.012, 0.011, 0.01], { color: 'metal', kind: 'metal', seg: 8 });
        k.cone(0.02, 0.08, { color: 'metal', kind: 'metal', at: [0, 1.11, s * 0.1], seg: 6, scale: [0.6, 1, 1] });
      });
    },
  },
  {
    id: 'quarterstaff',
    name: 'Quarterstaff',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.15) },
    colors: { wood: '#8a6238', metal: '#8f96a0', wrap: '#3d2c20' },
    tags: ['melee', 'two-handed', 'blunt', 'monk'],
    build: (k) => {
      k.cyl(0.017, 0.017, 1.8, { color: 'wood', at: [0, 0.15, 0], seg: 8 });
      k.cyl(0.019, 0.019, 0.22, { color: 'wrap', at: [0, 0, 0], seg: 8 });
      k.cyl(0.019, 0.019, 0.22, { color: 'wrap', at: [0, 0.4, 0], seg: 8 });
      k.both((s) => {
        k.cyl(0.021, 0.021, 0.14, { color: 'metal', kind: 'metal', at: [0, 0.15 + s * 0.84, 0], seg: 8 });
        k.cyl(0.024, 0.024, 0.02, { color: 'metal', kind: 'metal', at: [0, 0.15 + s * 0.78, 0], seg: 8 });
      });
    },
  },
  {
    id: 'scythe',
    name: 'Scythe',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.25, 0.05, -20) },
    colors: { wood: '#3d2f26', metal: '#c5cad2', accent: '#55504a' },
    tags: ['melee', 'two-handed', 'reaper', 'farm'],
    build: (k) => {
      k.tube([[0, -0.75, 0], [0, -0.2, -0.015], [0, 0.5, 0.0], [0, 1.1, 0.03]], 0.016, { color: 'wood', seg: 10 });
      k.cyl(0.013, 0.013, 0.12, { color: 'wood', at: [0, -0.3, 0.06], rot: [90, 0, 0], seg: 6 });
      k.cyl(0.022, 0.022, 0.09, { color: 'accent', kind: 'metal', at: [0, 1.06, 0.028], seg: 8 });
      // long crescent blade sweeping forward and down
      yz(k, [[0, 0.045], [0.0, -0.035], [0.2, -0.04], [0.42, -0.12], [0.6, -0.27], [0.7, -0.45], [0.56, -0.24], [0.4, -0.1], [0.2, 0.01]], 0.01, {
        color: 'metal', kind: 'metal', at: [0, 1.06, 0.03], bevel: 0.004,
      });
    },
  },
  {
    id: 'bat_baseball',
    name: 'Baseball Bat',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.3, 0.06, 150) },
    colors: { wood: '#c79a5b', grip: '#2b2b2e' },
    tags: ['melee', 'blunt', 'modern', 'sport'],
    build: (k) => {
      k.lathe([[0, -0.13], [0.024, -0.125], [0.024, -0.11], [0.014, -0.1], [0.014, 0.1], [0.02, 0.3], [0.033, 0.5], [0.034, 0.7], [0.026, 0.735], [0, 0.745]], { color: 'wood', seg: 10 });
      k.cyl(0.0155, 0.0155, 0.2, { color: 'grip', at: [0, 0, 0], seg: 8 });
    },
  },
  {
    id: 'crowbar',
    name: 'Crowbar',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { back: backPole(0.2, 0.04, 150), hip_r: { pos: [0, -0.2, 0.03], rot: [0, 90, 0] } },
    colors: { primary: '#b3261e', metal: '#9aa1ab' },
    tags: ['melee', 'tool', 'modern', 'blunt'],
    build: (k) => {
      k.tube([[0, -0.2, 0], [0, 0.3, 0], [0, 0.42, 0], [0, 0.48, 0.02], [0, 0.49, 0.06], [0, 0.45, 0.09]], 0.011, { color: 'primary', kind: 'metal', seg: 10 });
      // split claw and chisel tip stay bare steel
      k.box([0.03, 0.012, 0.05], { color: 'metal', kind: 'metal', at: [0, 0.435, 0.105], rot: [50, 0, 0] });
      k.box([0.026, 0.07, 0.01], { color: 'metal', kind: 'metal', at: [0, -0.23, 0.004], rot: [8, 0, 0] });
    },
  },
  {
    id: 'pipe_wrench',
    name: 'Pipe Wrench',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { hip_r: { pos: [0, -0.2, 0.03], rot: [0, 90, 0] } },
    colors: { primary: '#b3261e', metal: '#9aa1ab' },
    tags: ['melee', 'tool', 'modern', 'blunt', 'plumber'],
    build: (k) => {
      k.box([0.022, 0.4, 0.036], { color: 'primary', at: [0, 0.1, 0] });
      k.box([0.024, 0.04, 0.04], { color: 'primary', shade: -0.3, at: [0, -0.1, 0] });
      // fixed lower jaw and hooked upper jaw
      k.box([0.026, 0.035, 0.075], { color: 'metal', kind: 'metal', at: [0, 0.3, 0.03] });
      yz(k, [[-0.03, 0], [0.0, 0], [0.0, 0.07], [0.07, 0.07], [0.07, 0.035], [0.085, 0.035], [0.085, 0.105], [-0.03, 0.105]], 0.026, {
        color: 'metal', kind: 'metal', at: [0, 0.3, -0.005], bevel: 0.004,
      });
      k.cyl(0.024, 0.024, 0.03, { color: 'metal', kind: 'metal', shade: -0.3, at: [0, 0.27, -0.02], seg: 8 });
    },
  },
  {
    id: 'sword_energy',
    name: 'Energy Sword',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { ...hipBlade(), back: backBlade(0.9) },
    colors: { glow: '#4de3ff', metal: '#5b616b', accent: '#20242b' },
    tags: ['melee', 'sci-fi', 'blade', 'energy'],
    build: (k) => {
      k.cyl(0.018, 0.02, 0.17, { color: 'metal', kind: 'metal', at: [0, -0.01, 0], seg: 8 });
      for (let i = 0; i < 3; i++) k.cyl(0.0215, 0.0215, 0.018, { color: 'accent', at: [0, -0.05 + i * 0.035, 0], seg: 8 });
      k.cyl(0.024, 0.02, 0.03, { color: 'accent', at: [0, -0.105, 0], seg: 8 });
      // emitter fork
      k.box([0.034, 0.03, 0.09], { color: 'metal', kind: 'metal', at: [0, 0.09, 0] });
      k.both((s) => k.box([0.026, 0.09, 0.016], { color: 'accent', at: [0, 0.14, s * 0.036] }));
      k.box([0.012, 0.012, 0.03], { color: 'glow', kind: 'glow', at: [0.018, 0.03, 0] });
      yz(k, [[-0.022, 0], [0.022, 0], [0.022, 0.72], [0, 0.82], [-0.022, 0.72]], 0.012, { color: 'glow', kind: 'glow', at: [0, 0.1, 0], bevel: 0.005 });
      yz(k, [[-0.008, 0], [0.008, 0], [0.008, 0.7], [0, 0.76], [-0.008, 0.7]], 0.018, { color: 'glow', kind: 'glow', shade: 0.6, at: [0, 0.11, 0] });
    },
  },
];
