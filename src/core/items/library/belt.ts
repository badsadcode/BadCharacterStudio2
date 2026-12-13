/**
 * Belt, hip and thigh items.
 *   belt_front / back_low: origin on the belly / small of the back, +Z out.
 *   hip_l / hip_r:  origin on the side of the pelvis at belt height, +Z out
 *                   sideways; +X is FORWARD on the right hip, BACKWARD on the left.
 *   thigh_l / thigh_r: same axes, on the outside of the thigh.
 * Things hang from the belt, so most geometry sits at y <= 0.
 */
import type { ItemDef, V3 } from '../kit';
import { sub, Draw } from './_shared';
import { buildPistol, buildRevolver } from './ranged';

/** placement following the curve of the waist for belt_front / back_low items; a = degrees round from the centre */
const waist = (a: number, y = 0, out = 0): { at: V3; rot: V3 } => {
  const r = (a * Math.PI) / 180;
  return { at: [Math.sin(r) * (0.168 + out), y, Math.cos(r) * (0.112 + out) - 0.112], rot: [0, a * 1.15, 0] };
};
/** a belt loop / hanger tab at the top of an item */
const loop = (k: Draw, color: string, w = 0.03, x = 0) => k.box([w, 0.05, 0.012], { color, at: [x, -0.005, 0.012] });
/** leather pouch with a flap, hanging from y = 0 */
const pouch = (k: Draw, w: number, h: number, d: number, body = 'primary', flap = 'flap', metal = 'metal') => {
  k.box([w, h, d], { color: body, at: [0, -h / 2 - 0.01, d / 2 + 0.008] });
  k.box([w + 0.008, h * 0.45, d + 0.008], { color: flap, at: [0, -h * 0.225 - 0.008, d / 2 + 0.008] });
  k.box([0.016, 0.02, 0.008], { color: metal, kind: 'metal', at: [0, -h * 0.45 - 0.006, d + 0.014] });
};

export const BELT_ITEMS: ItemDef[] = [
  {
    id: 'pouch_belt',
    name: 'Belt Pouch',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: {}, belt_front: { pos: [0.09, 0, -0.005], rot: [0, 28, 0] }, back_low: { pos: [0.08, 0, -0.005], rot: [0, 24, 0] } },
    colors: { primary: '#6b4a2e', flap: '#4f3520', metal: '#c9a13b' },
    tags: ['storage', 'adventurer'],
    build: (k) => {
      loop(k, 'flap', 0.06);
      pouch(k, 0.1, 0.11, 0.05);
    },
  },
  {
    id: 'pouches_ammo',
    name: 'Ammo Pouches',
    category: 'Belt',
    slot: 'belt_front',
    alt: { back_low: {} },
    colors: { primary: '#56613f', flap: '#444d32', metal: '#2e2f26' },
    tags: ['storage', 'modern', 'military', 'ammo'],
    build: (k) => {
      for (const a of [-34, 0, 34]) {
        const w = waist(a, 0.02);
        pouch(sub(k, w.rot, w.at), 0.065, 0.1, 0.035);
      }
    },
  },
  {
    id: 'potion_belt',
    name: 'Belt Potion',
    category: 'Belt',
    slot: 'hip_l',
    alt: { hip_r: {}, belt_front: { pos: [-0.1, 0, -0.008], rot: [0, -30, 0] } },
    colors: { glass: '#cfe8ef', liquid: '#3fbf6b', cork: '#b08a55', strap: '#4f3520' },
    tags: ['magic', 'consumable', 'alchemy'],
    build: (k) => {
      k.box([0.03, 0.07, 0.01], { color: 'strap', at: [0, -0.02, 0.008] });
      k.torus(0.024, 0.006, { color: 'strap', at: [0, -0.045, 0.036], seg: 6 });
      k.sphere(0.04, { color: 'liquid', kind: 'glow', at: [0, -0.105, 0.04], seg: 8, shade: -0.15 });
      k.dome(0.042, { color: 'glass', at: [0, -0.098, 0.04], seg: 8, arc: 0.7 });
      k.cyl(0.014, 0.018, 0.05, { color: 'glass', at: [0, -0.045, 0.04], seg: 6 });
      k.cyl(0.014, 0.012, 0.022, { color: 'cork', at: [0, -0.012, 0.04], seg: 6 });
    },
  },
  {
    id: 'holster_pistol',
    name: 'Thigh Holster',
    category: 'Belt',
    slot: 'thigh_r',
    alt: { thigh_l: { rot: [0, 0, 0] }, hip_r: { pos: [0, -0.1, 0] } },
    colors: { holster: '#2b2b2e', strap: '#1c1c20', primary: '#2b2f36', metal: '#4a4f58', grip: '#1c1e22' },
    tags: ['gun', 'modern', 'military', 'holster'],
    build: (k) => {
      // gun space: muzzle down, grip to the rear
      const g = sub(k, [90, 0, -90], [0.0, 0.05, 0.03]);
      buildPistol(g);
      g.box([0.042, 0.062, 0.17], { color: 'holster', at: [0, 0.058, 0.07] });
      g.box([0.046, 0.02, 0.05], { color: 'strap', at: [0, 0.095, -0.012] });
      // drop-leg plate, belt hanger and thigh strap
      k.box([0.11, 0.17, 0.012], { color: 'holster', at: [0.045, -0.03, 0.006] });
      k.box([0.035, 0.24, 0.01], { color: 'strap', at: [0.045, 0.17, 0.004] });
      k.torus(0.098, 0.012, { color: 'strap', at: [0, -0.07, -0.088], scale: [1, 1.8, 1], seg: 10 });
    },
  },
  {
    id: 'holster_revolver',
    name: 'Gunslinger Holster',
    category: 'Belt',
    slot: 'hip_r',
    alt: { thigh_r: { pos: [0, 0.12, 0] } },
    colors: { holster: '#6b4226', strap: '#4a2b1c', metal: '#aab0b8', grip: '#e8dcc0', accent: '#c9a13b' },
    tags: ['gun', 'western', 'holster'],
    build: (k) => {
      const g = sub(k, [90, 0, -90], [0.0, -0.06, 0.035]);
      buildRevolver(g);
      // open-top leather holster wrapping cylinder and barrel
      g.box([0.05, 0.075, 0.09], { color: 'holster', at: [0, 0.06, 0.04] });
      g.box([0.036, 0.05, 0.15], { color: 'holster', at: [0, 0.07, 0.15], shade: -0.1 });
      k.box([0.07, 0.11, 0.012], { color: 'strap', at: [0.05, -0.03, 0.008] });
      // cartridge loops
      for (let i = 0; i < 4; i++) k.cyl(0.007, 0.007, 0.035, { color: 'accent', kind: 'metal', at: [-0.03 - i * 0.02, 0.0, 0.012], seg: 5 });
      k.box([0.1, 0.02, 0.01], { color: 'strap', at: [-0.06, 0.0, 0.008] });
    },
  },
  {
    id: 'dagger_sheathed',
    name: 'Sheathed Dagger',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: { rot: [0, 0, 28] }, thigh_r: { pos: [0, 0.14, 0] }, back_low: { pos: [0.02, 0.02, 0], rot: [0, 0, -75] } },
    colors: { primary: '#4a2b1c', metal: '#c9a13b', grip: '#2a2422' },
    tags: ['blade', 'sheath', 'rogue'],
    build: (k0) => {
      const k = sub(k0, [0, 0, -14], [0.01, 0.0, 0.028]);
      k.box([0.05, 0.2, 0.02], { at: [0, -0.11, 0] });
      k.extrude([[-0.025, 0], [0.025, 0], [0, -0.06]], 0.02, { at: [0, -0.21, 0] });
      k.box([0.056, 0.03, 0.026], { color: 'metal', kind: 'metal', at: [0, -0.025, 0] });
      k.extrude([[-0.02, 0.01], [0.02, 0.01], [0, -0.035]], 0.026, { color: 'metal', kind: 'metal', at: [0, -0.245, 0] });
      k.box([0.09, 0.016, 0.022], { color: 'metal', kind: 'metal', at: [0, 0.0, 0] });
      k.cyl(0.012, 0.014, 0.09, { color: 'grip', at: [0, 0.05, 0], seg: 6 });
      k.sphere(0.018, { color: 'metal', kind: 'metal', at: [0, 0.1, 0], seg: 6 });
      loop(k0, 'primary', 0.04);
    },
  },
  {
    id: 'scabbard_sword',
    name: 'Sword & Scabbard',
    category: 'Belt',
    slot: 'hip_l',
    alt: { hip_r: { rot: [0, 0, -44] }, back: { pos: [0.16, 0.3, 0.02], rot: [0, 0, -52] } },
    colors: { primary: '#3b2a20', metal: '#c9a13b', grip: '#5a3a26', blade: '#c9ced6' },
    tags: ['blade', 'sheath', 'knight', 'adventurer'],
    build: (k0) => {
      // raked back so the tip trails behind the leg
      const k = sub(k0, [0, 0, 22], [-0.03, 0.01, 0.035]);
      k.box([0.062, 0.68, 0.022], { at: [0, -0.37, 0] });
      k.extrude([[-0.031, 0], [0.031, 0], [0, -0.08]], 0.022, { at: [0, -0.71, 0] });
      k.box([0.07, 0.05, 0.028], { color: 'metal', kind: 'metal', at: [0, -0.05, 0] });
      k.box([0.07, 0.03, 0.028], { color: 'metal', kind: 'metal', at: [0, -0.3, 0] });
      k.extrude([[-0.035, 0.02], [0.035, 0.02], [0, -0.07]], 0.028, { color: 'metal', kind: 'metal', at: [0, -0.73, 0] });
      // hilt
      k.box([0.2, 0.022, 0.03], { color: 'metal', kind: 'metal', at: [0, -0.012, 0] });
      k.cyl(0.014, 0.016, 0.11, { color: 'grip', at: [0, 0.055, 0], seg: 8 });
      k.sphere(0.024, { color: 'metal', kind: 'metal', at: [0, 0.125, 0], seg: 8, scale: [1, 0.8, 1] });
      // frog straps up to the belt
      k0.box([0.02, 0.11, 0.01], { color: 'primary', at: [-0.01, -0.03, 0.012], rot: [0, 0, -20] });
      k0.box([0.02, 0.2, 0.01], { color: 'primary', at: [0.045, -0.09, 0.012], rot: [0, 0, -42] });
    },
  },
  {
    id: 'canteen',
    name: 'Canteen',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: {}, back_low: { pos: [-0.09, 0, -0.005], rot: [0, -26, 0] } },
    colors: { primary: '#6f7d4a', strap: '#4a3321', metal: '#aeb4bd' },
    tags: ['survival', 'water', 'military', 'explorer'],
    build: (k) => {
      k.cyl(0.075, 0.075, 0.05, { at: [0, -0.12, 0.04], rot: [90, 0, 0], seg: 12, scale: [1, 1.1, 1] });
      k.torus(0.075, 0.012, { color: 'strap', at: [0, -0.12, 0.04], rot: [90, 0, 0], scale: [1, 1, 1.1], seg: 8 });
      k.cyl(0.02, 0.024, 0.035, { color: 'metal', kind: 'metal', at: [0, -0.025, 0.04], seg: 8 });
      k.box([0.03, 0.2, 0.008], { color: 'strap', at: [0, -0.09, 0.07] });
      k.box([0.03, 0.05, 0.012], { color: 'strap', at: [0, 0, 0.012] });
    },
  },
  {
    id: 'rope_coil',
    name: 'Rope Coil',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: {}, back_low: { pos: [0.08, 0, -0.005], rot: [0, 24, 0] }, back: { pos: [0, -0.12, 0], scale: 1.6 } },
    colors: { rope: '#c9a77a', strap: '#4a3321' },
    tags: ['survival', 'climbing', 'explorer', 'cowboy'],
    build: (k) => {
      for (let i = 0; i < 3; i++) k.torus(0.075 - i * 0.004, 0.013, { color: 'rope', at: [i === 1 ? 0.006 : 0, -0.1 - i * 0.004, 0.022 + i * 0.02], rot: [90, 0, 0], seg: 8, shade: i * -0.08 });
      k.box([0.035, 0.08, 0.085], { color: 'strap', at: [0, -0.035, 0.042] });
    },
  },
  {
    id: 'hammer_loop',
    name: 'Tool Loop & Hammer',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: {} },
    colors: { strap: '#4a3321', wood: '#b08a55', metal: '#8f96a0' },
    tags: ['tool', 'builder', 'crafting'],
    build: (k) => {
      k.box([0.07, 0.06, 0.012], { color: 'strap', at: [0, -0.01, 0.01] });
      k.torus(0.03, 0.008, { color: 'metal', kind: 'metal', at: [0, -0.045, 0.045], seg: 6 });
      // hammer hangs head-up through the ring
      k.cyl(0.014, 0.016, 0.3, { color: 'wood', at: [0, -0.17, 0.045], seg: 6 });
      k.box([0.1, 0.045, 0.04], { color: 'metal', kind: 'metal', at: [0.005, -0.005, 0.045] });
      k.box([0.03, 0.055, 0.05], { color: 'metal', kind: 'metal', shade: 0.15, at: [0.055, -0.005, 0.045] });
    },
  },
  {
    id: 'lantern_belt',
    name: 'Belt Lantern',
    category: 'Belt',
    slot: 'hip_l',
    alt: { hip_r: {}, back_low: { pos: [-0.1, 0, -0.005], rot: [0, -28, 0] } },
    colors: { metal: '#3e434b', glow: '#ffd36b', strap: '#4a3321' },
    tags: ['light', 'dungeon', 'adventurer'],
    build: (k) => {
      k.box([0.03, 0.05, 0.012], { color: 'strap', at: [0, 0, 0.01] });
      k.tube([[0, 0.0, 0.016], [0, 0.0, 0.05], [0, -0.03, 0.055]], 0.005, { color: 'metal', kind: 'metal', seg: 5 });
      k.torus(0.016, 0.004, { color: 'metal', kind: 'metal', at: [0, -0.04, 0.055], rot: [0, 0, 90], seg: 5 });
      k.cone(0.042, 0.035, { color: 'metal', kind: 'metal', at: [0, -0.085, 0.055], seg: 6 });
      k.cyl(0.03, 0.03, 0.09, { color: 'glow', kind: 'glow', at: [0, -0.13, 0.055], seg: 6 });
      for (let i = 0; i < 3; i++) k.box([0.006, 0.09, 0.006], { color: 'metal', kind: 'metal', at: [Math.cos(i * 2.094) * 0.032, -0.13, 0.055 + Math.sin(i * 2.094) * 0.032] });
      k.cyl(0.04, 0.042, 0.02, { color: 'metal', kind: 'metal', at: [0, -0.185, 0.055], seg: 6 });
    },
  },
  {
    id: 'keyring',
    name: 'Key Ring',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: {}, belt_front: { pos: [0.11, 0, -0.01], rot: [0, 36, 0] } },
    colors: { metal: '#c9a13b', iron: '#8f96a0' },
    tags: ['prop', 'jailer', 'dungeon', 'quest'],
    build: (k) => {
      k.torus(0.04, 0.006, { color: 'iron', kind: 'metal', at: [0, -0.04, 0.016], rot: [90, 0, 0], seg: 8 });
      const key = (x: number, r: number, len: number, color: string) => {
        const s = sub(k, [0, 0, r], [x, -0.08, 0.018]);
        s.torus(0.014, 0.005, { color, kind: 'metal', at: [0, 0, 0], rot: [90, 0, 0], seg: 5 });
        s.cyl(0.004, 0.004, len, { color, kind: 'metal', at: [0, -len / 2 - 0.012, 0], seg: 4 });
        s.box([0.02, 0.022, 0.005], { color, kind: 'metal', at: [0.012, -len, 0] });
      };
      key(-0.02, -18, 0.08, 'metal');
      key(0.005, 4, 0.1, 'iron');
      key(0.025, 22, 0.07, 'metal');
    },
  },
  {
    id: 'belt_buckle',
    name: 'Big Buckle',
    category: 'Belt',
    slot: 'belt_front',
    colors: { metal: '#c9a13b', accent: '#2e86de', strap: '#3b2a20' },
    tags: ['western', 'wrestler', 'fancy'],
    build: (k) => {
      for (const a of [-26, 26]) {
        const w = waist(a, 0, 0.002);
        k.box([0.08, 0.05, 0.01], { color: 'strap', at: w.at, rot: w.rot });
      }
      k.cyl(0.055, 0.055, 0.016, { color: 'metal', kind: 'metal', at: [0, 0, 0.012], rot: [90, 0, 0], seg: 12, scale: [1.3, 1, 1] });
      k.torus(0.05, 0.008, { color: 'metal', kind: 'metal', shade: 0.25, at: [0, 0, 0.02], rot: [90, 0, 0], scale: [1.3, 1, 1], seg: 8 });
      k.cyl(0.024, 0.024, 0.014, { color: 'accent', kind: 'glow', at: [0, 0, 0.022], rot: [90, 45, 0], seg: 4, shade: -0.15 });
    },
  },
  {
    id: 'satchel',
    name: 'Satchel',
    category: 'Belt',
    slot: 'hip_l',
    alt: { hip_r: {}, back_low: { pos: [0, -0.02, 0] } },
    colors: { primary: '#8a5a30', flap: '#6b4226', metal: '#c9a13b', strap: '#4a2b1c' },
    tags: ['storage', 'scholar', 'courier', 'adventurer'],
    build: (k) => {
      k.box([0.24, 0.17, 0.07], { at: [0, -0.16, 0.045] });
      k.box([0.25, 0.11, 0.08], { color: 'flap', at: [0, -0.115, 0.046] });
      k.both((s) => {
        k.box([0.03, 0.09, 0.012], { color: 'strap', at: [s * 0.07, -0.19, 0.088] });
        k.box([0.036, 0.02, 0.012], { color: 'metal', kind: 'metal', at: [s * 0.07, -0.17, 0.093] });
        k.box([0.025, 0.1, 0.012], { color: 'strap', at: [s * 0.1, -0.03, 0.014] });
      });
    },
  },
  {
    id: 'bum_bag',
    name: 'Bum Bag',
    category: 'Belt',
    slot: 'belt_front',
    alt: { back_low: {}, hip_r: { pos: [0, 0, -0.01], scale: 0.8 } },
    colors: { primary: '#7a3fbf', accent: '#f2c81c', strap: '#22262c' },
    tags: ['storage', 'modern', 'casual', 'tourist'],
    build: (k) => {
      k.sphere(0.1, { at: [0, -0.015, 0.03], scale: [1.15, 0.55, 0.5], seg: 10 });
      k.box([0.15, 0.008, 0.012], { color: 'accent', at: [0, 0.012, 0.076] });
      k.box([0.012, 0.022, 0.01], { color: 'accent', at: [0.07, 0.002, 0.078] });
      for (const a of [-40, 40]) {
        const w = waist(a, -0.01, 0.002);
        k.box([0.1, 0.04, 0.01], { color: 'strap', at: w.at, rot: w.rot });
      }
    },
  },
  {
    id: 'grenade_pair',
    name: 'Grenade Pair',
    category: 'Belt',
    slot: 'belt_front',
    alt: { hip_r: { pos: [0.11, 0, -0.01] }, chest: { pos: [0, -0.02, 0] } },
    colors: { primary: '#4a5a34', metal: '#8f96a0', strap: '#2e2f26' },
    tags: ['explosive', 'modern', 'military'],
    build: (k) => {
      for (const a of [-52, -28]) {
        const w = waist(a, -0.03, 0.03);
        const g = sub(k, w.rot, w.at);
        g.sphere(0.03, { at: [0, 0, 0], seg: 8, scale: [1, 1.2, 1] });
        g.cyl(0.032, 0.032, 0.008, { at: [0, 0, 0], seg: 8, shade: -0.3 });
        g.cyl(0.012, 0.015, 0.025, { color: 'metal', kind: 'metal', at: [0, 0.042, 0], seg: 6 });
        g.box([0.012, 0.06, 0.005], { color: 'metal', kind: 'metal', at: [0, 0.015, 0.03], rot: [-16, 0, 0] });
        g.box([0.03, 0.06, 0.01], { color: 'strap', at: [0, 0.03, -0.025] });
      }
    },
  },
  {
    id: 'scroll_case',
    name: 'Scroll Case',
    category: 'Belt',
    slot: 'back_low',
    alt: { hip_l: { pos: [0, -0.1, 0.0], rot: [0, 0, 70] }, back: { pos: [0, -0.05, 0], rot: [0, 0, 50] } },
    colors: { primary: '#7a2e3a', metal: '#c9a13b', strap: '#3b2a20', paper: '#f1e6cf' },
    tags: ['scholar', 'mage', 'map', 'quest'],
    build: (k) => {
      const r: V3 = [0, 0, 78];
      k.cyl(0.035, 0.035, 0.34, { at: [0, 0, 0.045], rot: r, seg: 10 });
      k.both((s) => {
        k.cyl(0.04, 0.04, 0.04, { color: 'metal', kind: 'metal', at: [s * 0.156, s * -0.033, 0.045], rot: r, seg: 10 });
        k.torus(0.037, 0.007, { color: 'strap', at: [s * 0.07, s * -0.015, 0.045], rot: r, seg: 7 });
      });
      k.cyl(0.02, 0.02, 0.05, { color: 'paper', at: [-0.2, 0.043, 0.045], rot: r, seg: 8 });
    },
  },
  {
    id: 'purse_coin',
    name: 'Coin Purse',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: {}, belt_front: { pos: [0.1, 0, -0.008], rot: [0, 30, 0] } },
    colors: { primary: '#8a2f2f', cord: '#c9a13b', coin: '#f2c81c' },
    tags: ['money', 'merchant', 'rogue'],
    build: (k) => {
      k.cyl(0.003, 0.003, 0.05, { color: 'cord', at: [0, -0.02, 0.02], seg: 4 });
      k.sphere(0.05, { at: [0, -0.1, 0.04], scale: [1, 1.05, 0.8], seg: 9 });
      k.cyl(0.03, 0.018, 0.03, { at: [0, -0.05, 0.036], seg: 8 });
      k.torus(0.02, 0.005, { color: 'cord', at: [0, -0.058, 0.036], seg: 6 });
      k.cyl(0.014, 0.014, 0.004, { color: 'coin', kind: 'metal', at: [0.01, -0.036, 0.04], rot: [70, 0, 20], seg: 8 });
    },
  },
  {
    id: 'radio_belt',
    name: 'Belt Radio',
    category: 'Belt',
    slot: 'hip_l',
    alt: { hip_r: {}, chest: { pos: [0.09, 0.05, 0.0] }, back_low: { pos: [0.1, 0, -0.005], rot: [0, 28, 0] } },
    colors: { primary: '#22262c', metal: '#6f7680', glow: '#5cf2c0' },
    tags: ['gadget', 'modern', 'sci-fi', 'police'],
    build: (k) => {
      k.box([0.06, 0.12, 0.035], { at: [0, -0.04, 0.026] });
      k.box([0.045, 0.035, 0.006], { color: 'glow', kind: 'glow', at: [0, -0.01, 0.046], shade: -0.2 });
      for (let i = 0; i < 3; i++) k.box([0.04, 0.006, 0.006], { color: 'metal', at: [0, -0.05 - i * 0.014, 0.046] });
      k.cyl(0.005, 0.007, 0.12, { color: 'metal', at: [-0.018, 0.08, 0.026], seg: 5 });
      k.cyl(0.01, 0.01, 0.015, { color: 'metal', at: [0.015, 0.027, 0.026], seg: 6 });
    },
  },
  {
    id: 'quiver_hip',
    name: 'Hip Quiver',
    category: 'Belt',
    slot: 'hip_r',
    alt: { hip_l: { rot: [0, 0, 44] } },
    colors: { primary: '#5a3a26', trim: '#c9a13b', wood: '#c9a77a', fletch: '#3f8f5a' },
    tags: ['archer', 'ranger', 'ammo'],
    build: (k0) => {
      // mouth forward, raked back along the thigh
      const k = sub(k0, [0, 0, -22], [-0.01, -0.02, 0.045]);
      k.cyl(0.045, 0.034, 0.4, { at: [0, -0.2, 0], seg: 8, scale: [1, 1, 0.7] });
      k.cyl(0.048, 0.048, 0.03, { color: 'trim', kind: 'metal', at: [0, -0.01, 0], seg: 8, scale: [1, 1, 0.7] });
      for (const [x, h] of [[-0.02, 0.14], [0.0, 0.18], [0.02, 0.12]] as [number, number][]) {
        k.cyl(0.004, 0.004, h + 0.1, { color: 'wood', at: [x, h / 2 - 0.05, 0], seg: 4 });
        for (const a of [0, 90]) k.box([0.03, 0.07, 0.003], { color: 'fletch', at: [x, h - 0.04, 0], rot: [0, a, 0] });
      }
      k0.box([0.03, 0.08, 0.012], { color: 'primary', at: [0.0, -0.02, 0.012] });
    },
  },
];
