/**
 * Ranged weapons. Guns: the pistol grip is at the origin (roughly along Y),
 * the barrel points along +Z (knuckle direction) and the sights are up +Y.
 * Bows: grip at the origin, limbs along ±Y, string towards -Z (the archer).
 */
import type { ItemDef } from '../kit';
import { yz, Draw, backGun, holstered, hipBlade } from './_shared';

/** Semi-automatic pistol; also used holstered in belt.ts. */
export function buildPistol(k: Draw) {
  k.box([0.028, 0.115, 0.042], { color: 'grip', at: [0, -0.012, -0.006], rot: [12, 0, 0] });
  k.box([0.026, 0.024, 0.15], { color: 'primary', at: [0, 0.046, 0.04] });
  k.box([0.03, 0.034, 0.185], { color: 'metal', kind: 'metal', at: [0, 0.072, 0.042] });
  k.cyl(0.007, 0.007, 0.02, { color: 'primary', shade: -0.5, at: [0, 0.07, 0.14], rot: [90, 0, 0], seg: 6 });
  // trigger guard + sights
  yz(k, [[0.02, 0.036], [0.075, 0.036], [0.075, 0.0], [0.03, -0.004], [0.03, 0.004], [0.066, 0.008], [0.066, 0.03], [0.02, 0.03]], 0.012, { color: 'primary' });
  k.box([0.008, 0.008, 0.012], { color: 'primary', at: [0, 0.092, 0.125] });
  k.box([0.018, 0.008, 0.012], { color: 'primary', at: [0, 0.092, -0.04] });
}

/** Revolver; also used holstered in belt.ts. */
export function buildRevolver(k: Draw) {
  // curved wooden grip
  yz(k, [[-0.012, 0.045], [0.02, 0.045], [0.014, -0.02], [0.004, -0.075], [-0.04, -0.07], [-0.032, -0.02]], 0.028, { color: 'grip', bevel: 0.006 });
  k.box([0.024, 0.045, 0.085], { color: 'metal', kind: 'metal', at: [0, 0.062, 0.03] });
  k.cyl(0.026, 0.026, 0.05, { color: 'metal', kind: 'metal', shade: -0.2, at: [0, 0.066, 0.035], rot: [90, 0, 0], seg: 8 });
  k.cyl(0.0095, 0.0095, 0.15, { color: 'metal', kind: 'metal', at: [0, 0.076, 0.145], rot: [90, 0, 0], seg: 8 });
  k.box([0.008, 0.012, 0.1], { color: 'metal', kind: 'metal', at: [0, 0.06, 0.12] });
  k.box([0.006, 0.012, 0.008], { color: 'metal', kind: 'metal', at: [0, 0.09, 0.212] });
  k.box([0.008, 0.02, 0.016], { color: 'metal', kind: 'metal', shade: -0.3, at: [0, 0.09, -0.02], rot: [-30, 0, 0] });
  yz(k, [[0.02, 0.042], [0.07, 0.042], [0.066, 0.008], [0.026, 0.004], [0.026, 0.011], [0.058, 0.014], [0.06, 0.036], [0.02, 0.036]], 0.01, { color: 'metal', kind: 'metal' });
}

export const RANGED_ITEMS: ItemDef[] = [
  {
    id: 'bow_short',
    name: 'Short Bow',
    category: 'Ranged',
    slot: 'hand_l',
    alt: { back: { pos: [0.03, -0.02, 0.04], rot: [-90, 60, 90] } },
    colors: { wood: '#7a4f2a', grip: '#3b2a20', string: '#e8e2d2' },
    tags: ['ranged', 'bow', 'archer'],
    build: (k) => {
      // recurve: tips curl forward again
      k.tube([[0, -0.56, -0.09], [0, -0.5, -0.13], [0, -0.3, -0.05], [0, -0.1, 0], [0, 0.1, 0], [0, 0.3, -0.05], [0, 0.5, -0.13], [0, 0.56, -0.09]],
        [0.007, 0.011, 0.014, 0.016, 0.016, 0.014, 0.011, 0.007], { color: 'wood', seg: 10 });
      k.cyl(0.019, 0.019, 0.13, { color: 'grip', seg: 8 });
      k.cyl(0.0025, 0.0025, 1.1, { color: 'string', at: [0, 0, -0.105], seg: 4 });
    },
  },
  {
    id: 'bow_long',
    name: 'Longbow',
    category: 'Ranged',
    slot: 'hand_l',
    alt: { back: { pos: [0.05, -0.02, 0.04], rot: [-90, 60, 90] } },
    colors: { wood: '#5b3c22', grip: '#274a3a', string: '#e8e2d2', accent: '#c9a13b' },
    tags: ['ranged', 'bow', 'archer', 'two-handed'],
    build: (k) => {
      k.tube([[0, -0.86, -0.2], [0, -0.6, -0.07], [0, -0.25, 0], [0, 0.25, 0], [0, 0.6, -0.07], [0, 0.86, -0.2]],
        [0.007, 0.013, 0.017, 0.017, 0.013, 0.007], { color: 'wood', seg: 10 });
      k.cyl(0.02, 0.02, 0.15, { color: 'grip', seg: 8 });
      k.both((s) => k.cyl(0.011, 0.009, 0.04, { color: 'accent', kind: 'metal', at: [0, s * 0.845, -0.19], rot: [s * -30, 0, 0], seg: 6 }));
      k.cyl(0.0025, 0.0025, 1.7, { color: 'string', at: [0, 0, -0.195], seg: 4 });
    },
  },
  {
    id: 'crossbow',
    name: 'Crossbow',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { back: { pos: [0.02, -0.12, 0.06], rot: [-90, -30, 90] } },
    colors: { wood: '#6b4a2e', metal: '#8f96a0', string: '#e8e2d2' },
    tags: ['ranged', 'bolt', 'hunter'],
    build: (k) => {
      // tiller with a dropped grip and a shoulder stock
      yz(k, [[-0.3, 0.02], [-0.3, 0.1], [-0.1, 0.11], [0.42, 0.11], [0.42, 0.07], [0.06, 0.06], [0.03, -0.05], [-0.02, -0.05], [-0.03, 0.045], [-0.2, 0.04]], 0.04, { color: 'wood', bevel: 0.008 });
      // prod (the bow) lies across X at the front
      k.tube([[-0.33, 0.1, 0.27], [-0.2, 0.1, 0.36], [0, 0.1, 0.4], [0.2, 0.1, 0.36], [0.33, 0.1, 0.27]], [0.008, 0.013, 0.016, 0.013, 0.008], { color: 'metal', kind: 'metal', seg: 8 });
      k.tube([[-0.33, 0.1, 0.27], [0, 0.118, 0.06], [0.33, 0.1, 0.27]], 0.003, { color: 'string', seg: 6 });
      k.box([0.012, 0.012, 0.34], { color: 'metal', kind: 'metal', shade: 0.2, at: [0, 0.122, 0.25] });
      k.cone(0.012, 0.04, { color: 'metal', kind: 'metal', at: [0, 0.122, 0.42], rot: [90, 0, 0], seg: 4 });
      // stirrup + trigger
      k.torus(0.04, 0.007, { color: 'metal', kind: 'metal', at: [0, 0.09, 0.45], seg: 6, arc: 0.5, rot: [0, 180, 0] });
      k.box([0.008, 0.05, 0.012], { color: 'metal', kind: 'metal', at: [0, 0.03, 0.06], rot: [20, 0, 0] });
    },
  },
  {
    id: 'pistol',
    name: 'Pistol',
    category: 'Ranged',
    slot: 'hand_r',
    alt: holstered(),
    colors: { primary: '#2b2f36', metal: '#4a4f58', grip: '#1c1e22' },
    tags: ['ranged', 'gun', 'modern', 'one-handed'],
    build: (k) => buildPistol(k),
  },
  {
    id: 'revolver',
    name: 'Revolver',
    category: 'Ranged',
    slot: 'hand_r',
    alt: holstered(),
    colors: { metal: '#aab0b8', grip: '#6b3f26' },
    tags: ['ranged', 'gun', 'western', 'one-handed'],
    build: (k) => buildRevolver(k),
  },
  {
    id: 'smg',
    name: 'Submachine Gun',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { back: backGun(0.05), thigh_r: { pos: [0, 0.02, 0.04], rot: [90, 0, -90] } },
    colors: { primary: '#30343b', metal: '#555b65', grip: '#1c1e22' },
    tags: ['ranged', 'gun', 'modern', 'automatic'],
    build: (k) => {
      k.box([0.03, 0.11, 0.042], { color: 'grip', at: [0, -0.012, -0.006], rot: [12, 0, 0] });
      k.box([0.04, 0.062, 0.3], { color: 'primary', at: [0, 0.075, 0.07] });
      k.box([0.03, 0.02, 0.2], { color: 'metal', kind: 'metal', at: [0, 0.112, 0.05] });
      k.box([0.026, 0.19, 0.036], { color: 'metal', kind: 'metal', shade: -0.3, at: [0, -0.04, 0.125], rot: [-6, 0, 0] });
      k.cyl(0.011, 0.011, 0.09, { color: 'metal', kind: 'metal', at: [0, 0.08, 0.26], rot: [90, 0, 0], seg: 8 });
      k.cyl(0.016, 0.016, 0.04, { color: 'primary', shade: -0.4, at: [0, 0.08, 0.31], rot: [90, 0, 0], seg: 8 });
      // wire stock
      k.tube([[0, 0.095, -0.08], [0, 0.095, -0.28], [0, 0.02, -0.29], [0, 0.03, -0.2]], 0.006, { color: 'metal', kind: 'metal', seg: 8 });
      k.box([0.008, 0.018, 0.012], { color: 'metal', kind: 'metal', at: [0, 0.13, 0.13] });
      k.box([0.012, 0.012, 0.07], { color: 'primary', shade: -0.4, at: [0, 0.035, 0.045] });
    },
  },
  {
    id: 'rifle_assault',
    name: 'Assault Rifle',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { back: backGun(0.12) },
    colors: { primary: '#2f3338', accent: '#5a4a34', metal: '#4d535c' },
    tags: ['ranged', 'gun', 'modern', 'military', 'two-handed'],
    build: (k) => {
      k.box([0.03, 0.105, 0.042], { color: 'accent', at: [0, -0.012, -0.008], rot: [14, 0, 0] });
      k.box([0.042, 0.07, 0.3], { color: 'primary', at: [0, 0.075, 0.08] });
      // stock
      yz(k, [[-0.07, 0.11], [-0.07, 0.06], [-0.32, 0.01], [-0.34, 0.01], [-0.34, 0.11]], 0.034, { color: 'accent', bevel: 0.006 });
      // handguard, barrel, muzzle
      k.box([0.044, 0.05, 0.2], { color: 'accent', at: [0, 0.078, 0.33] });
      k.cyl(0.009, 0.009, 0.2, { color: 'metal', kind: 'metal', at: [0, 0.085, 0.52], rot: [90, 0, 0], seg: 6 });
      k.cyl(0.013, 0.013, 0.05, { color: 'metal', kind: 'metal', shade: -0.3, at: [0, 0.085, 0.63], rot: [90, 0, 0], seg: 6 });
      // curved magazine
      yz(k, [[0.08, 0.045], [0.14, 0.045], [0.175, -0.12], [0.12, -0.135]], 0.026, { color: 'metal', kind: 'metal', bevel: 0.004 });
      // carry handle / sights
      k.box([0.014, 0.014, 0.2], { color: 'primary', shade: -0.3, at: [0, 0.135, 0.09] });
      k.both((s) => k.box([0.014, 0.03, 0.016], { color: 'primary', shade: -0.3, at: [0, 0.12, 0.09 + s * 0.09] }));
      k.box([0.008, 0.04, 0.012], { color: 'metal', kind: 'metal', at: [0, 0.11, 0.56] });
      k.box([0.012, 0.012, 0.06], { color: 'primary', shade: -0.4, at: [0, 0.034, 0.045] });
    },
  },
  {
    id: 'rifle_hunting',
    name: 'Hunting Rifle',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { back: backGun(0.15) },
    colors: { wood: '#6b4226', metal: '#3e434b', glass: '#7fc4e8' },
    tags: ['ranged', 'gun', 'sniper', 'hunter', 'two-handed'],
    build: (k) => {
      // one-piece wooden stock: butt, wrist (the grip) and fore-end
      yz(k, [[-0.38, 0.0], [-0.38, 0.1], [-0.12, 0.095], [-0.04, 0.06], [0.03, 0.07], [0.5, 0.075], [0.5, 0.04], [0.1, 0.03], [0.02, 0.0], [-0.02, -0.03], [-0.1, 0.01], [-0.3, -0.03]], 0.04, { color: 'wood', bevel: 0.01 });
      k.cyl(0.011, 0.012, 0.72, { color: 'metal', kind: 'metal', at: [0, 0.09, 0.42], rot: [90, 0, 0], seg: 8 });
      k.box([0.03, 0.03, 0.18], { color: 'metal', kind: 'metal', at: [0, 0.085, 0.06] });
      // bolt handle
      k.cyl(0.005, 0.005, 0.05, { color: 'metal', kind: 'metal', at: [0.03, 0.08, 0.0], rot: [0, 0, 60], seg: 5 });
      k.sphere(0.011, { color: 'metal', kind: 'metal', at: [0.052, 0.068, 0.0], seg: 6 });
      // scope
      k.cyl(0.016, 0.016, 0.22, { color: 'metal', kind: 'metal', at: [0, 0.135, 0.08], rot: [90, 0, 0], seg: 8 });
      k.cyl(0.022, 0.017, 0.05, { color: 'metal', kind: 'metal', at: [0, 0.135, 0.2], rot: [90, 0, 0], seg: 8 });
      k.cyl(0.019, 0.019, 0.004, { color: 'glass', kind: 'glow', at: [0, 0.135, 0.226], rot: [90, 0, 0], seg: 8 });
      k.both((s) => k.box([0.012, 0.03, 0.014], { color: 'metal', kind: 'metal', at: [0, 0.112, 0.08 + s * 0.06] }));
      k.box([0.01, 0.03, 0.05], { color: 'metal', kind: 'metal', at: [0, 0.02, 0.04] });
    },
  },
  {
    id: 'shotgun',
    name: 'Pump Shotgun',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { back: backGun(0.12) },
    colors: { wood: '#5a3a26', metal: '#3a3f47' },
    tags: ['ranged', 'gun', 'modern', 'two-handed'],
    build: (k) => {
      yz(k, [[-0.36, 0.0], [-0.36, 0.1], [-0.1, 0.1], [-0.03, 0.065], [0.03, 0.065], [0.02, 0.0], [-0.02, -0.035], [-0.09, 0.02], [-0.3, -0.03]], 0.038, { color: 'wood', bevel: 0.009 });
      k.box([0.04, 0.062, 0.24], { color: 'metal', kind: 'metal', at: [0, 0.078, 0.11] });
      k.cyl(0.013, 0.013, 0.5, { color: 'metal', kind: 'metal', at: [0, 0.095, 0.47], rot: [90, 0, 0], seg: 8 });
      k.cyl(0.012, 0.012, 0.4, { color: 'metal', kind: 'metal', shade: -0.25, at: [0, 0.066, 0.42], rot: [90, 0, 0], seg: 8 });
      // pump fore-end
      k.cyl(0.024, 0.024, 0.16, { color: 'wood', at: [0, 0.066, 0.38], rot: [90, 0, 0], seg: 8 });
      k.box([0.006, 0.01, 0.01], { color: 'metal', kind: 'metal', shade: 0.3, at: [0, 0.112, 0.7] });
      k.box([0.01, 0.03, 0.05], { color: 'metal', kind: 'metal', at: [0, 0.03, 0.04] });
    },
  },
  {
    id: 'blaster',
    name: 'Blaster Pistol',
    category: 'Ranged',
    slot: 'hand_r',
    alt: holstered(0.035),
    colors: { primary: '#d9dde3', accent: '#e0672e', metal: '#4a4f58', glow: '#5cf2c0' },
    tags: ['ranged', 'gun', 'sci-fi', 'energy', 'one-handed'],
    build: (k) => {
      k.box([0.03, 0.11, 0.045], { color: 'metal', at: [0, -0.012, -0.006], rot: [14, 0, 0] });
      // bulbous body with a tail fin
      yz(k, [[-0.07, 0.04], [-0.09, 0.12], [-0.03, 0.105], [0.14, 0.1], [0.16, 0.075], [0.14, 0.045], [0.05, 0.035]], 0.044, { color: 'primary', bevel: 0.01 });
      k.box([0.048, 0.016, 0.1], { color: 'accent', at: [0, 0.07, 0.04] });
      // barrel with glowing coils and emitter
      k.cyl(0.012, 0.012, 0.1, { color: 'metal', kind: 'metal', at: [0, 0.074, 0.2], rot: [90, 0, 0], seg: 8 });
      for (let i = 0; i < 3; i++) k.cyl(0.019, 0.019, 0.012, { color: 'glow', kind: 'glow', at: [0, 0.074, 0.175 + i * 0.026], rot: [90, 0, 0], seg: 8 });
      k.cone(0.026, 0.035, { color: 'accent', at: [0, 0.074, 0.275], rot: [-90, 0, 0], seg: 8 });
      k.sphere(0.012, { color: 'glow', kind: 'glow', at: [0, 0.074, 0.262], seg: 6 });
      k.box([0.01, 0.03, 0.05], { color: 'metal', at: [0, 0.028, 0.045] });
    },
  },
  {
    id: 'rifle_scifi',
    name: 'Pulse Rifle',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { back: backGun(0.08) },
    colors: { primary: '#e3e6ea', accent: '#2c5fa8', metal: '#3a3f47', glow: '#4de3ff' },
    tags: ['ranged', 'gun', 'sci-fi', 'energy', 'two-handed'],
    build: (k) => {
      k.box([0.03, 0.1, 0.042], { color: 'metal', at: [0, -0.012, -0.008], rot: [14, 0, 0] });
      // bullpup shell
      yz(k, [[-0.34, 0.01], [-0.34, 0.13], [-0.2, 0.15], [0.3, 0.14], [0.44, 0.11], [0.44, 0.07], [0.3, 0.04], [0.05, 0.04], [-0.06, 0.05], [-0.12, 0.0]], 0.05, { color: 'primary', bevel: 0.012 });
      k.box([0.054, 0.03, 0.3], { color: 'accent', at: [0, 0.09, 0.12] });
      k.both((s) => k.box([0.004, 0.012, 0.22], { color: 'glow', kind: 'glow', at: [s * 0.027, 0.09, 0.14] }));
      // energy cell
      k.box([0.04, 0.09, 0.07], { color: 'metal', at: [0, 0.0, -0.2] });
      k.box([0.044, 0.02, 0.05], { color: 'glow', kind: 'glow', at: [0, -0.01, -0.2] });
      // twin-rail muzzle
      k.both((s) => k.box([0.016, 0.016, 0.16], { color: 'metal', kind: 'metal', at: [0, 0.09 + s * 0.022, 0.5] }));
      k.box([0.01, 0.02, 0.14], { color: 'glow', kind: 'glow', at: [0, 0.09, 0.49] });
      // scope
      k.box([0.03, 0.03, 0.14], { color: 'metal', at: [0, 0.172, 0.02] });
      k.box([0.02, 0.02, 0.004], { color: 'glow', kind: 'glow', at: [0, 0.172, 0.092] });
      k.box([0.012, 0.02, 0.05], { color: 'metal', at: [0, 0.03, 0.045] });
    },
  },
  {
    id: 'slingshot',
    name: 'Slingshot',
    category: 'Ranged',
    slot: 'hand_l',
    alt: { hip_r: { pos: [0, -0.02, 0.03], rot: [0, 90, 0] }, back_low: { pos: [0.08, -0.02, 0.02], rot: [0, 90, 15] } },
    colors: { wood: '#7a5433', band: '#b3261e', pouch: '#3b2a20' },
    tags: ['ranged', 'toy', 'kid'],
    build: (k) => {
      k.cyl(0.015, 0.017, 0.12, { color: 'wood', at: [0, -0.01, 0], seg: 8 });
      k.both((s) => {
        k.tube([[0, 0.04, 0], [s * 0.035, 0.08, 0], [s * 0.05, 0.16, 0]], [0.015, 0.013, 0.011], { color: 'wood', seg: 8 });
        k.tube([[s * 0.05, 0.15, 0], [s * 0.04, 0.14, -0.08], [s * 0.014, 0.13, -0.14]], 0.004, { color: 'band', seg: 6 });
      });
      k.box([0.04, 0.03, 0.008], { color: 'pouch', at: [0, 0.13, -0.142] });
    },
  },
  {
    id: 'knife_throwing',
    name: 'Throwing Knife',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { thigh_r: { pos: [0, 0.08, 0.02], rot: [-90, -80, 90] }, chest: { pos: [0.08, 0, 0.015], rot: [-90, -60, 90] }, ...hipBlade(0) },
    colors: { metal: '#8d939c', wrap: '#b3261e' },
    tags: ['ranged', 'thrown', 'ninja', 'blade'],
    build: (k) => {
      k.torus(0.016, 0.005, { color: 'metal', kind: 'metal', at: [0, -0.07, 0], rot: [0, 0, 90], seg: 6 });
      k.cyl(0.008, 0.008, 0.1, { color: 'wrap', at: [0, -0.005, 0], seg: 6 });
      yz(k, [[-0.008, 0], [0.008, 0], [0.026, 0.05], [0, 0.17], [-0.026, 0.05]], 0.007, { color: 'metal', kind: 'metal', at: [0, 0.04, 0], bevel: 0.0025 });
    },
  },
  {
    id: 'grenade',
    name: 'Frag Grenade',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { chest: { pos: [0.09, -0.04, 0.035] }, hip_r: { pos: [0, -0.04, 0.04] }, belt_front: { pos: [0.1, -0.03, 0.035] } },
    colors: { primary: '#4a5a34', metal: '#8f96a0' },
    tags: ['ranged', 'thrown', 'explosive', 'military'],
    build: (k) => {
      k.sphere(0.038, { color: 'primary', seg: 10, scale: [1, 1.2, 1] });
      for (let i = -1; i <= 1; i++) k.cyl(0.04 - Math.abs(i) * 0.005, 0.04 - Math.abs(i) * 0.005, 0.008, { color: 'primary', shade: -0.3, at: [0, i * 0.021, 0], seg: 10 });
      for (let i = 0; i < 5; i++) k.box([0.006, 0.075, 0.082], { color: 'primary', shade: -0.3, rot: [0, i * 36, 0] });
      k.cyl(0.014, 0.018, 0.03, { color: 'metal', kind: 'metal', at: [0, 0.052, 0], seg: 8 });
      // spoon lever + pin ring
      k.box([0.014, 0.075, 0.005], { color: 'metal', kind: 'metal', at: [0, 0.02, 0.038], rot: [-16, 0, 0] });
      k.box([0.014, 0.006, 0.03], { color: 'metal', kind: 'metal', at: [0, 0.066, 0.016] });
      k.torus(0.014, 0.003, { color: 'metal', kind: 'metal', shade: 0.3, at: [0.03, 0.055, 0], rot: [90, 0, 0], seg: 4 });
    },
  },
  {
    id: 'boomerang',
    name: 'Boomerang',
    category: 'Ranged',
    slot: 'hand_r',
    alt: { back: { pos: [-0.03, -0.12, 0.03], rot: [-90, 20, 90] }, back_low: { pos: [0, -0.1, 0.03], rot: [-90, 40, 90] } },
    colors: { wood: '#b9824a', accent: '#8a2f2f', stripe: '#f1e6cf' },
    tags: ['ranged', 'thrown', 'returning'],
    build: (k) => {
      // held by one arm; the elbow is up at y ≈ 0.25 and the far arm reaches forward and back down
      yz(k, [[-0.026, -0.07], [0.026, -0.07], [0.03, 0.2], [0.06, 0.24], [0.3, 0.08], [0.33, 0.12], [0.07, 0.31], [0.0, 0.31], [-0.03, 0.25]], 0.014, { color: 'wood', bevel: 0.006 });
      k.box([0.0155, 0.03, 0.058], { color: 'accent', at: [0, 0.07, 0] });
      k.box([0.0155, 0.03, 0.062], { color: 'stripe', at: [0, 0.14, 0.002] });
      k.box([0.0155, 0.03, 0.07], { color: 'accent', at: [0, 0.205, 0.205], rot: [56, 0, 0] });
    },
  },
];
