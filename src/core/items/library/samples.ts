/**
 * Reference items — these define the house style for the library:
 * chunky, readable silhouettes, 2-4 colours, real-world proportions.
 */
import type { ItemDef } from '../kit';

export const SAMPLE_ITEMS: ItemDef[] = [
  {
    id: 'sword_arming',
    name: 'Arming Sword',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { hip_l: { pos: [0, 0.02, 0.03], rot: [195, 0, 0] }, back: { pos: [0.05, 0.12, 0.04], rot: [0, 0, 215] } },
    colors: { metal: '#c9ced6', grip: '#5a3a26', accent: '#c9a13b' },
    tags: ['melee', 'one-handed', 'blade'],
    build: (k) => {
      // grip is centred on the origin, blade runs up +Y, edges face ±Z
      k.cyl(0.014, 0.016, 0.11, { color: 'grip' });
      k.sphere(0.024, { color: 'accent', kind: 'metal', at: [0, -0.07, 0], scale: [1, 0.8, 1] });
      k.box([0.03, 0.022, 0.2], { color: 'accent', kind: 'metal', at: [0, 0.065, 0] });
      k.extrude(
        [[-0.026, 0], [0.026, 0], [0.022, 0.62], [0, 0.72], [-0.022, 0.62]],
        0.008,
        { color: 'metal', kind: 'metal', at: [0, 0.075, 0], rot: [0, 90, 0], bevel: 0.003 },
      );
    },
  },
  {
    id: 'axe_hand',
    name: 'Hand Axe',
    category: 'Weapons',
    slot: 'hand_r',
    alt: { hip_r: { pos: [0, -0.1, 0.03], rot: [180, 90, 0] } },
    colors: { wood: '#7a5433', metal: '#aeb4bd', wrap: '#3b2a20' },
    tags: ['melee', 'one-handed', 'tool'],
    build: (k) => {
      k.cyl(0.015, 0.018, 0.5, { color: 'wood', at: [0, 0.15, 0] });
      k.cyl(0.019, 0.019, 0.1, { color: 'wrap', at: [0, 0, 0] });
      // head: outline drawn in the YZ plane (extrude is XY, so rotate it)
      k.extrude(
        [[0, -0.035], [0.05, -0.05], [0.13, -0.085], [0.145, 0], [0.13, 0.085], [0.05, 0.05], [0, 0.035]],
        0.022,
        { color: 'metal', kind: 'metal', at: [0, 0.34, 0.0], rot: [0, -90, 0], bevel: 0.006 },
      );
      k.box([0.03, 0.06, 0.05], { color: 'metal', kind: 'metal', at: [0, 0.34, -0.02] });
    },
  },
  {
    id: 'shield_round',
    name: 'Round Shield',
    category: 'Shields',
    slot: 'forearm_l',
    alt: { back: { pos: [0, 0, 0.03], rot: [0, 0, 0] } },
    colors: { primary: '#8a2f2f', wood: '#7a5433', metal: '#aeb4bd' },
    tags: ['defence'],
    build: (k) => {
      // disc facing +Z, sitting just off the arm
      k.cyl(0.3, 0.3, 0.025, { color: 'wood', at: [0, 0, 0.035], rot: [90, 0, 0], seg: 20 });
      k.cyl(0.26, 0.27, 0.012, { color: 'primary', at: [0, 0, 0.052], rot: [90, 0, 0], seg: 20 });
      k.torus(0.3, 0.018, { color: 'metal', kind: 'metal', at: [0, 0, 0.04], rot: [90, 0, 0], seg: 14 });
      k.dome(0.075, { color: 'metal', kind: 'metal', at: [0, 0, 0.055], rot: [90, 0, 0] });
    },
  },
  {
    id: 'hat_wizard',
    name: 'Wizard Hat',
    category: 'Headwear',
    slot: 'head',
    colors: { primary: '#3b3f8f', band: '#c9a13b' },
    tags: ['magic', 'hat'],
    build: (k) => {
      // unit head: brim sits at brow height (y ≈ 0.45), skull is ~1 wide, ~1.2 deep
      k.cyl(1.75, 1.9, 0.07, { at: [0, 0.48, -0.05], seg: 20, scale: [1, 1, 1.1] });
      k.lathe([[1.02, 0.5], [0.9, 0.95], [0.6, 1.7], [0.32, 2.5], [0.1, 3.1], [0, 3.25]], { at: [0, 0, -0.05], seg: 16, scale: [1, 1, 1.12] });
      k.cyl(1.0, 1.05, 0.22, { color: 'band', at: [0, 0.63, -0.05], seg: 16, scale: [1, 1, 1.12] });
    },
  },
  {
    id: 'backpack_adventurer',
    name: 'Adventurer Backpack',
    category: 'Back',
    slot: 'back',
    colors: { primary: '#6b4a2e', flap: '#4f3520', metal: '#c9a13b', roll: '#5d6b4a' },
    tags: ['storage'],
    build: (k) => {
      // back slot: +Z points away from the spine
      k.box([0.3, 0.36, 0.16], { at: [0, -0.12, 0.09] });
      k.box([0.31, 0.14, 0.17], { color: 'flap', at: [0, 0.0, 0.09] });
      k.box([0.2, 0.14, 0.05], { color: 'flap', at: [0, -0.2, 0.19] });
      k.box([0.04, 0.03, 0.02], { color: 'metal', kind: 'metal', at: [0, -0.07, 0.18] });
      k.cyl(0.07, 0.07, 0.36, { color: 'roll', at: [0, 0.12, 0.09], rot: [0, 0, 90] });
      k.both((s) => k.box([0.035, 0.34, 0.02], { color: 'flap', at: [s * 0.1, -0.02, -0.005] }));
    },
  },
];
