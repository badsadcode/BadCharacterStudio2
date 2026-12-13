/**
 * Tools and everyday hand props. Same conventions as weapons: grip on the
 * origin along Y, working end towards +Y / +Z. Things carried by a top handle
 * hang along +Z (see `carried` in _shared.ts).
 */
import type { ItemDef, Kit } from '../kit';
import { yz, arcXY, backPole, carried, P2 } from './_shared';

const shaft = (k: Kit, y0: number, y1: number, r = 0.016, color = 'wood') =>
  k.cyl(r * 0.94, r, y1 - y0, { color, at: [0, (y0 + y1) / 2, 0], seg: 8 });

const HIP_TOOL = (drop: number, out = 0.04) => ({ hip_r: { pos: [0, drop, out] as [number, number, number], rot: [0, 90, 0] as [number, number, number] } });

export const TOOL_ITEMS: ItemDef[] = [
  {
    id: 'pickaxe',
    name: 'Pickaxe',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: backPole(0.2, 0.05, 150) },
    colors: { wood: '#7a5433', metal: '#8f96a0' },
    tags: ['tool', 'mining', 'crafting'],
    build: (k) => {
      shaft(k, -0.25, 0.62, 0.018);
      yz(k, [[-0.3, -0.09], [-0.16, 0.0], [0, 0.035], [0.16, 0.0], [0.3, -0.09], [0.16, -0.045], [0.03, -0.02], [-0.03, -0.02], [-0.16, -0.045]], 0.03, {
        color: 'metal', kind: 'metal', at: [0, 0.57, 0], bevel: 0.01,
      });
      k.box([0.046, 0.07, 0.06], { color: 'metal', kind: 'metal', shade: -0.25, at: [0, 0.575, 0] });
    },
  },
  {
    id: 'shovel',
    name: 'Shovel',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: backPole(0.1, 0.05, 150) },
    colors: { wood: '#7a5433', metal: '#8f96a0', grip: '#b3261e' },
    tags: ['tool', 'digging', 'farm'],
    build: (k) => {
      shaft(k, -0.42, 0.42, 0.016);
      // D-handle
      k.tube([[0, -0.42, 0], [0.05, -0.47, 0], [0.05, -0.54, 0], [-0.05, -0.54, 0], [-0.05, -0.47, 0], [0, -0.42, 0]], 0.012, { color: 'grip', seg: 8 });
      k.cyl(0.019, 0.016, 0.12, { color: 'metal', kind: 'metal', at: [0, 0.44, 0], seg: 8 });
      k.extrude([[-0.1, 0.0], [-0.11, 0.2], [-0.07, 0.3], [0, 0.35], [0.07, 0.3], [0.11, 0.2], [0.1, 0.0], [0.03, 0.02], [-0.03, 0.02]], 0.01, {
        color: 'metal', kind: 'metal', at: [0, 0.47, 0.006], bevel: 0.004,
      });
    },
  },
  {
    id: 'hoe',
    name: 'Hoe',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: backPole(0.2, 0.05, 150) },
    colors: { wood: '#8a6238', metal: '#7f8690' },
    tags: ['tool', 'farm'],
    build: (k) => {
      shaft(k, -0.45, 0.85, 0.015);
      k.cyl(0.018, 0.018, 0.06, { color: 'metal', kind: 'metal', at: [0, 0.84, 0], seg: 8 });
      k.box([0.02, 0.02, 0.08], { color: 'metal', kind: 'metal', at: [0, 0.85, 0.04] });
      k.box([0.15, 0.13, 0.008], { color: 'metal', kind: 'metal', at: [0, 0.79, 0.085], rot: [12, 0, 0] });
    },
  },
  {
    id: 'sledgehammer',
    name: 'Sledgehammer',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: backPole(0.2, 0.07, 150) },
    colors: { wood: '#b08a55', metal: '#4d535c', grip: '#2b2b2e' },
    tags: ['tool', 'two-handed', 'heavy', 'blunt', 'melee'],
    build: (k) => {
      shaft(k, -0.35, 0.62, 0.018);
      k.cyl(0.02, 0.021, 0.3, { color: 'grip', at: [0, -0.2, 0], seg: 8 });
      k.box([0.09, 0.09, 0.2], { color: 'metal', kind: 'metal', at: [0, 0.6, 0] });
      k.both((s) => k.box([0.1, 0.1, 0.03], { color: 'metal', kind: 'metal', shade: 0.15, at: [0, 0.6, s * 0.1] }));
    },
  },
  {
    id: 'hammer_smith',
    name: 'Smith Hammer',
    category: 'Tools',
    slot: 'hand_r',
    alt: HIP_TOOL(-0.24, 0.05),
    colors: { wood: '#6b4a2e', metal: '#5b616b' },
    tags: ['tool', 'crafting', 'forge', 'blunt'],
    build: (k) => {
      shaft(k, -0.1, 0.27, 0.017);
      k.box([0.06, 0.07, 0.1], { color: 'metal', kind: 'metal', at: [0, 0.27, 0.01] });
      k.box([0.068, 0.078, 0.03], { color: 'metal', kind: 'metal', shade: 0.15, at: [0, 0.27, 0.065] });
      // cross peen
      yz(k, [[-0.04, -0.035], [-0.04, 0.035], [-0.085, 0.01], [-0.085, -0.01]], 0.06, { color: 'metal', kind: 'metal', at: [0, 0.27, 0] });
    },
  },
  {
    id: 'hammer_claw',
    name: 'Claw Hammer',
    category: 'Tools',
    slot: 'hand_r',
    alt: HIP_TOOL(-0.2),
    colors: { grip: '#d9a520', metal: '#aeb4bd', accent: '#2b2b2e' },
    tags: ['tool', 'crafting', 'modern', 'builder'],
    build: (k) => {
      k.cyl(0.011, 0.012, 0.2, { color: 'metal', kind: 'metal', at: [0, 0.17, 0], seg: 6 });
      k.cyl(0.017, 0.019, 0.17, { color: 'grip', at: [0, 0, 0], seg: 8, scale: [0.85, 1, 1.15] });
      k.cyl(0.02, 0.02, 0.03, { color: 'accent', at: [0, -0.09, 0], seg: 8, scale: [0.85, 1, 1.15] });
      k.box([0.03, 0.04, 0.04], { color: 'metal', kind: 'metal', at: [0, 0.27, 0] });
      k.cyl(0.014, 0.014, 0.04, { color: 'metal', kind: 'metal', at: [0, 0.27, 0.035], rot: [90, 0, 0], seg: 8 });
      k.cyl(0.019, 0.019, 0.016, { color: 'metal', kind: 'metal', at: [0, 0.27, 0.06], rot: [90, 0, 0], seg: 8 });
      // curved claw
      yz(k, [[-0.015, 0.29], [-0.015, 0.25], [-0.05, 0.245], [-0.085, 0.21], [-0.075, 0.25], [-0.05, 0.285]], 0.026, { color: 'metal', kind: 'metal', bevel: 0.004 });
    },
  },
  {
    id: 'wrench',
    name: 'Wrench',
    category: 'Tools',
    slot: 'hand_r',
    alt: HIP_TOOL(-0.12, 0.03),
    colors: { metal: '#aeb4bd' },
    tags: ['tool', 'mechanic', 'modern', 'crafting'],
    build: (k) => {
      k.box([0.01, 0.26, 0.028], { color: 'metal', kind: 'metal', at: [0, 0.04, 0] });
      // open jaw
      yz(k, [[-0.014, 0.16], [-0.042, 0.19], [-0.042, 0.25], [-0.018, 0.255], [-0.018, 0.21], [0.018, 0.21], [0.018, 0.255], [0.042, 0.25], [0.042, 0.19], [0.014, 0.16]], 0.012, { color: 'metal', kind: 'metal', bevel: 0.003 });
      // ring end
      k.torus(0.024, 0.009, { color: 'metal', kind: 'metal', at: [0, -0.11, 0], rot: [0, 0, 90], seg: 6 });
    },
  },
  {
    id: 'saw',
    name: 'Hand Saw',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back_low: { pos: [0.1, 0.0, 0.02], rot: [0, 90, 80] } },
    colors: { wood: '#8a5a30', metal: '#c2c7cf' },
    tags: ['tool', 'crafting', 'carpenter'],
    build: (k) => {
      // closed D-grip: the fist holds the rear bar
      k.box([0.024, 0.12, 0.03], { color: 'wood', at: [0, 0, 0] });
      k.box([0.024, 0.03, 0.09], { color: 'wood', at: [0, 0.065, 0.03] });
      k.box([0.024, 0.03, 0.09], { color: 'wood', at: [0, -0.065, 0.03] });
      k.box([0.024, 0.15, 0.04], { color: 'wood', at: [0, 0.0, 0.08], rot: [-8, 0, 0] });
      // tapering blade along +Y... teeth along the +Z edge
      const teeth: P2[] = [];
      for (let i = 0; i <= 9; i++) teeth.push([0.1 - i * 0.004 + (i % 2 ? 0.008 : 0), 0.08 + i * 0.05]);
      yz(k, [[0.06, -0.07], [0.1, -0.05], ...teeth, [0.02, 0.53], [0.0, 0.5], [0.05, 0.07]], 0.004, { color: 'metal', kind: 'metal' });
    },
  },
  {
    id: 'fishing_rod',
    name: 'Fishing Rod',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: backPole(0.6, 0.04, 20) },
    colors: { wood: '#6b4a2e', grip: '#c9a77a', metal: '#8f96a0', line: '#e8e8e8', float: '#d83a2e' },
    tags: ['tool', 'fishing', 'survival'],
    build: (k) => {
      k.cyl(0.018, 0.02, 0.24, { color: 'grip', at: [0, -0.03, 0], seg: 8 });
      k.tube([[0, 0.09, 0], [0, 0.8, 0], [0, 1.4, 0.03], [0, 1.75, 0.1]], [0.012, 0.008, 0.005, 0.003], { color: 'wood', seg: 8 });
      // reel
      k.cyl(0.035, 0.035, 0.025, { color: 'metal', kind: 'metal', at: [0.025, 0.13, 0.03], rot: [0, 0, 90], seg: 10 });
      k.cyl(0.006, 0.006, 0.04, { color: 'metal', kind: 'metal', at: [0.045, 0.13, 0.05], rot: [0, 0, 90], seg: 5 });
      // line and float hanging off the tip (+Z is down on a lowered arm)
      k.tube([[0, 1.75, 0.1], [0, 1.74, 0.3], [0, 1.72, 0.55]], 0.002, { color: 'line', seg: 6 });
      k.sphere(0.028, { color: 'float', at: [0, 1.72, 0.57], seg: 8 });
      k.dome(0.0285, { color: 'line', at: [0, 1.72, 0.57], rot: [-90, 0, 0], seg: 8 });
      k.cyl(0.003, 0.003, 0.07, { color: 'metal', kind: 'metal', at: [0, 1.72, 0.62], rot: [90, 0, 0], seg: 4 });
    },
  },
  {
    id: 'torch',
    name: 'Torch',
    category: 'Tools',
    slot: 'hand_r',
    alt: { hand_l: {} },
    colors: { wood: '#5d4027', wrap: '#3a2c22', glow: '#ff9a2e', core: '#ffe27a' },
    tags: ['tool', 'light', 'fire', 'dungeon'],
    build: (k) => {
      k.cyl(0.02, 0.015, 0.42, { color: 'wood', at: [0, 0.07, 0], seg: 8 });
      k.cyl(0.034, 0.024, 0.11, { color: 'wrap', at: [0, 0.31, 0], seg: 8 });
      k.cyl(0.037, 0.037, 0.02, { color: 'wrap', shade: -0.4, at: [0, 0.29, 0], seg: 8 });
      // layered flame
      k.lathe([[0.028, 0.36], [0.052, 0.41], [0.042, 0.48], [0.018, 0.55], [0, 0.6]], { color: 'glow', kind: 'glow', seg: 7 });
      k.lathe([[0.016, 0.37], [0.03, 0.42], [0.02, 0.48], [0, 0.53]], { color: 'core', kind: 'glow', seg: 6, at: [0, 0.012, 0.004], scale: [1.05, 1, 1.05] });
      k.cone(0.016, 0.07, { color: 'glow', kind: 'glow', at: [0.03, 0.44, -0.01], rot: [0, 0, -14], seg: 5 });
    },
  },
  {
    id: 'lantern',
    name: 'Lantern',
    category: 'Tools',
    slot: 'hand_l',
    alt: { hand_r: {}, hip_l: { pos: [0, -0.04, 0.07], rot: [90, 0, 0] }, back_low: { pos: [0.1, -0.02, 0.07], rot: [90, 0, 0] } },
    colors: { metal: '#3e434b', glow: '#ffd36b', accent: '#c9a13b' },
    tags: ['tool', 'light', 'dungeon'],
    build: (k0) => {
      const k = carried(k0);
      k.tube([[0, -0.09, -0.055], [0, -0.03, -0.045], [0, 0, 0], [0, -0.03, 0.045], [0, -0.09, 0.055]], 0.006, { color: 'metal', kind: 'metal', seg: 8 });
      k.cone(0.07, 0.05, { color: 'metal', kind: 'metal', at: [0, -0.12, 0], seg: 6 });
      k.cyl(0.02, 0.02, 0.02, { color: 'accent', kind: 'metal', at: [0, -0.065, 0], seg: 6 });
      k.cyl(0.05, 0.05, 0.15, { color: 'glow', kind: 'glow', at: [0, -0.195, 0], seg: 6 });
      for (let i = 0; i < 6; i++) k.box([0.008, 0.15, 0.008], { color: 'metal', kind: 'metal', at: [Math.cos((i * Math.PI) / 3) * 0.052, -0.195, Math.sin((i * Math.PI) / 3) * 0.052] });
      k.cyl(0.068, 0.072, 0.03, { color: 'metal', kind: 'metal', at: [0, -0.285, 0], seg: 6 });
    },
  },
  {
    id: 'sickle',
    name: 'Sickle',
    category: 'Tools',
    slot: 'hand_r',
    alt: HIP_TOOL(-0.02, 0.03),
    colors: { wood: '#6b4a2e', metal: '#c2c7cf' },
    tags: ['tool', 'farm', 'blade', 'druid'],
    build: (k) => {
      k.cyl(0.016, 0.018, 0.13, { color: 'wood', at: [0, -0.005, 0], seg: 8 });
      k.cyl(0.02, 0.02, 0.02, { color: 'metal', kind: 'metal', at: [0, 0.065, 0], seg: 8 });
      // crescent: outer arc then inner arc back, in [z, y]
      const outer = arcXY(0.15, -115, 100, 10, 0.12, 0.2);
      const inner = arcXY(0.125, 95, -100, 10, 0.125, 0.205);
      yz(k, [[-0.012, 0.06], [0.012, 0.06], ...outer, ...inner], 0.006, { color: 'metal', kind: 'metal', bevel: 0.002 });
    },
  },
  {
    id: 'axe_wood',
    name: 'Woodcutter Axe',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: backPole(0.2, 0.05, 150), ...HIP_TOOL(-0.42) },
    colors: { wood: '#b08a55', metal: '#aeb4bd', primary: '#b3261e' },
    tags: ['tool', 'axe', 'crafting', 'survival', 'lumberjack'],
    build: (k) => {
      k.tube([[0, -0.3, -0.015], [0, -0.1, 0.004], [0, 0.25, 0], [0, 0.58, 0]], [0.019, 0.016, 0.017, 0.019], { color: 'wood', seg: 8 });
      yz(k, [[-0.035, -0.04], [0.04, -0.045], [0.13, -0.08], [0.15, 0.0], [0.13, 0.075], [0.04, 0.04], [-0.035, 0.04]], 0.034, { color: 'primary', at: [0, 0.52, 0], bevel: 0.01 });
      yz(k, [[0.1, -0.075], [0.135, -0.09], [0.158, 0.0], [0.135, 0.085], [0.1, 0.07]], 0.018, { color: 'metal', kind: 'metal', at: [0, 0.52, 0], bevel: 0.007 });
    },
  },
  {
    id: 'screwdriver',
    name: 'Screwdriver',
    category: 'Tools',
    slot: 'hand_r',
    alt: { chest: { pos: [0.09, 0, 0.02], rot: [180, 0, 0] }, ...HIP_TOOL(0.02, 0.025) },
    colors: { grip: '#d83a2e', metal: '#aeb4bd', accent: '#22262c' },
    tags: ['tool', 'mechanic', 'modern'],
    build: (k) => {
      k.lathe([[0, -0.06], [0.016, -0.055], [0.019, -0.02], [0.017, 0.03], [0.012, 0.05], [0, 0.052]], { color: 'grip', seg: 8 });
      k.cyl(0.0195, 0.0195, 0.012, { color: 'accent', at: [0, -0.03, 0], seg: 8 });
      k.cyl(0.004, 0.004, 0.14, { color: 'metal', kind: 'metal', at: [0, 0.12, 0], seg: 5 });
      k.box([0.003, 0.02, 0.011], { color: 'metal', kind: 'metal', at: [0, 0.195, 0] });
    },
  },
  {
    id: 'flashlight',
    name: 'Flashlight',
    category: 'Tools',
    slot: 'hand_l',
    alt: { hand_r: {}, hip_l: { pos: [0, -0.06, 0.03], rot: [180, 0, 0] } },
    colors: { primary: '#22262c', metal: '#8f96a0', glow: '#fff3c4' },
    tags: ['tool', 'light', 'modern'],
    build: (k) => {
      k.cyl(0.018, 0.018, 0.16, { color: 'primary', at: [0, -0.01, 0], seg: 8 });
      k.cyl(0.02, 0.02, 0.02, { color: 'metal', kind: 'metal', at: [0, -0.09, 0], seg: 8 });
      k.cyl(0.032, 0.019, 0.05, { color: 'primary', at: [0, 0.09, 0], seg: 10 });
      k.cyl(0.034, 0.034, 0.025, { color: 'metal', kind: 'metal', at: [0, 0.125, 0], seg: 10 });
      k.cyl(0.028, 0.028, 0.006, { color: 'glow', kind: 'glow', at: [0, 0.137, 0], seg: 10 });
      k.box([0.008, 0.02, 0.012], { color: 'metal', at: [0, 0.03, 0.019] });
    },
  },
  {
    id: 'paint_brush',
    name: 'Paint Brush',
    category: 'Tools',
    slot: 'hand_r',
    alt: {},
    colors: { wood: '#c79a5b', metal: '#aeb4bd', bristle: '#3a2c22', paint: '#2e86de' },
    tags: ['tool', 'art', 'builder'],
    build: (k) => {
      yz(k, [[-0.014, -0.08], [0.014, -0.08], [0.018, 0.04], [0.04, 0.08], [-0.04, 0.08], [-0.018, 0.04]], 0.016, { color: 'wood', bevel: 0.004 });
      k.box([0.02, 0.035, 0.086], { color: 'metal', kind: 'metal', at: [0, 0.097, 0] });
      k.box([0.017, 0.06, 0.08], { color: 'bristle', at: [0, 0.14, 0] });
      k.box([0.018, 0.035, 0.082], { color: 'paint', at: [0, 0.172, 0] });
    },
  },
  {
    id: 'frying_pan',
    name: 'Frying Pan',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: { pos: [0, -0.2, 0.03], rot: [0, 180, 0] }, ...HIP_TOOL(-0.3, 0.03) },
    colors: { metal: '#555b65', grip: '#1d1f23' },
    tags: ['tool', 'kitchen', 'blunt', 'melee', 'cook'],
    build: (k) => {
      k.cyl(0.015, 0.017, 0.15, { color: 'grip', at: [0, 0, 0], seg: 8, scale: [0.8, 1, 1.1] });
      k.box([0.014, 0.1, 0.02], { color: 'metal', kind: 'metal', at: [0, 0.12, 0] });
      // pan: open side faces -Z, flat bottom +Z (it faces down on a lowered arm)
      k.lathe([[0, -0.016], [0.105, -0.016], [0.13, 0.02], [0.125, 0.02], [0.1, -0.008], [0, -0.008]], { color: 'metal', kind: 'metal', at: [0, 0.29, 0], rot: [-90, 0, 0], seg: 14 });
    },
  },
  {
    id: 'bucket',
    name: 'Bucket',
    category: 'Tools',
    slot: 'hand_r',
    alt: { hand_l: {} },
    colors: { metal: '#9aa1ab', water: '#4aa3d8', grip: '#6b4a2e' },
    tags: ['tool', 'farm', 'container', 'water'],
    build: (k0) => {
      const k = carried(k0);
      k.tube([[0, -0.15, -0.135], [0, -0.06, -0.1], [0, -0.01, -0.035], [0, -0.01, 0.035], [0, -0.06, 0.1], [0, -0.15, 0.135]], 0.005, { color: 'metal', kind: 'metal', seg: 8 });
      k.cyl(0.014, 0.014, 0.08, { color: 'grip', at: [0, -0.005, 0], rot: [90, 0, 0], seg: 8 });
      k.lathe([[0, -0.38], [0.1, -0.38], [0.135, -0.14], [0.125, -0.14], [0.095, -0.37], [0, -0.37]], { color: 'metal', kind: 'metal', seg: 12 });
      k.torus(0.135, 0.007, { color: 'metal', kind: 'metal', shade: 0.15, at: [0, -0.14, 0], seg: 6 });
      k.cyl(0.126, 0.122, 0.01, { color: 'water', at: [0, -0.18, 0], seg: 12 });
    },
  },
  {
    id: 'watering_can',
    name: 'Watering Can',
    category: 'Tools',
    slot: 'hand_r',
    alt: { hand_l: {} },
    colors: { primary: '#3f8f5a', metal: '#c9a13b' },
    tags: ['tool', 'farm', 'garden', 'water'],
    build: (k0) => {
      const k = carried(k0);
      // top handle (local Z is the fist axis = towards the spout)
      k.tube([[0, -0.07, -0.09], [0, -0.01, -0.05], [0, 0, 0], [0, -0.01, 0.05], [0, -0.07, 0.09]], 0.01, { color: 'metal', kind: 'metal', seg: 8 });
      k.cyl(0.1, 0.11, 0.2, { color: 'primary', at: [0, -0.17, 0], seg: 12 });
      k.cyl(0.103, 0.103, 0.02, { color: 'metal', kind: 'metal', at: [0, -0.08, 0], seg: 12 });
      // spout and rose
      k.tube([[0, -0.24, 0.09], [0, -0.14, 0.2], [0, -0.07, 0.29]], [0.025, 0.018, 0.015], { color: 'primary', seg: 8 });
      k.cyl(0.04, 0.02, 0.04, { color: 'metal', kind: 'metal', at: [0, -0.06, 0.305], rot: [50, 0, 0], seg: 8 });
      // back grab handle
      k.tube([[0, -0.1, -0.1], [0, -0.13, -0.17], [0, -0.22, -0.16], [0, -0.24, -0.1]], 0.009, { color: 'metal', kind: 'metal', seg: 8 });
    },
  },
  {
    id: 'broom',
    name: 'Broom',
    category: 'Tools',
    slot: 'hand_r',
    alt: { back: backPole(-0.3, 0.05, 20) },
    colors: { wood: '#8a6238', straw: '#d9b45a', band: '#8a2f2f' },
    tags: ['tool', 'witch', 'cleaning'],
    build: (k) => {
      // head hangs down the pinky side of the fist
      shaft(k, -0.75, 0.5, 0.014);
      k.cyl(0.03, 0.022, 0.06, { color: 'band', at: [0, -0.76, 0], seg: 8 });
      k.lathe([[0.03, -0.78], [0.075, -0.95], [0.1, -1.12], [0.06, -1.14], [0, -1.13]], { color: 'straw', seg: 8, scale: [0.7, 1, 1.25] });
      k.cyl(0.062, 0.058, 0.02, { color: 'band', at: [0, -0.88, 0], seg: 8, scale: [0.7, 1, 1.25] });
    },
  },
  {
    id: 'tankard',
    name: 'Tankard',
    category: 'Tools',
    slot: 'hand_r',
    alt: { hand_l: {}, hip_r: { pos: [0.02, -0.08, 0.0], rot: [0, 0, 0] } },
    colors: { wood: '#7a5433', metal: '#8f96a0', foam: '#f4ecd8' },
    tags: ['prop', 'drink', 'tavern'],
    build: (k) => {
      // the fist holds the handle; the mug sits in front of the knuckles
      k.tube([[0, 0.05, 0.03], [0, 0.045, 0], [0, -0.045, 0], [0, -0.05, 0.03]], 0.011, { color: 'metal', kind: 'metal', seg: 8 });
      k.cyl(0.055, 0.06, 0.15, { color: 'wood', at: [0, 0, 0.09], seg: 10 });
      k.both((s) => k.cyl(0.062, 0.062, 0.016, { color: 'metal', kind: 'metal', at: [0, s * 0.05, 0.09], seg: 10 }));
      k.cyl(0.05, 0.05, 0.02, { color: 'foam', at: [0, 0.075, 0.09], seg: 10 });
      k.sphere(0.022, { color: 'foam', at: [0.02, 0.085, 0.1], seg: 6 });
      k.sphere(0.018, { color: 'foam', at: [-0.02, 0.085, 0.07], seg: 6 });
    },
  },
  {
    id: 'potion',
    name: 'Potion Flask',
    category: 'Tools',
    slot: 'hand_l',
    alt: { hand_r: {}, belt_front: { pos: [0.1, -0.02, 0.05] }, hip_r: { pos: [0, -0.03, 0.055] }, hip_l: { pos: [0, -0.03, 0.055] } },
    colors: { glass: '#cfe8ef', liquid: '#d8324a', cork: '#b08a55', accent: '#c9a13b' },
    tags: ['prop', 'magic', 'consumable', 'alchemy'],
    build: (k) => {
      // held by the neck; the round belly hangs below the fist
      k.sphere(0.055, { color: 'liquid', kind: 'glow', at: [0, -0.085, 0], seg: 10, shade: -0.15 });
      k.dome(0.057, { color: 'glass', at: [0, -0.075, 0], seg: 10, arc: 0.75 });
      k.cyl(0.018, 0.024, 0.09, { color: 'glass', at: [0, 0, 0], seg: 8 });
      k.cyl(0.024, 0.024, 0.012, { color: 'accent', kind: 'metal', at: [0, 0.04, 0], seg: 8 });
      k.cyl(0.017, 0.014, 0.03, { color: 'cork', at: [0, 0.058, 0], seg: 6 });
    },
  },
  {
    id: 'bottle',
    name: 'Bottle',
    category: 'Tools',
    slot: 'hand_r',
    alt: { hand_l: {}, hip_r: { pos: [0, -0.03, 0.04] } },
    colors: { glass: '#3f6b3a', label: '#f1e6cf', cork: '#b08a55' },
    tags: ['prop', 'drink', 'tavern', 'blunt'],
    build: (k) => {
      k.lathe([[0, -0.1], [0.034, -0.1], [0.036, 0.06], [0.03, 0.09], [0.014, 0.13], [0.013, 0.19], [0.016, 0.195], [0.016, 0.205], [0, 0.205]], { color: 'glass', seg: 10 });
      k.cyl(0.037, 0.037, 0.07, { color: 'label', at: [0, -0.02, 0], seg: 10 });
      k.cyl(0.011, 0.011, 0.02, { color: 'cork', at: [0, 0.213, 0], seg: 6 });
    },
  },
  {
    id: 'book',
    name: 'Book',
    category: 'Tools',
    slot: 'hand_l',
    alt: { hand_r: {}, hip_l: { pos: [0, -0.12, 0.03], rot: [0, 90, 0] }, belt_front: { pos: [-0.1, -0.1, 0.03], rot: [0, 90, 0] } },
    colors: { primary: '#7a2e3a', pages: '#f1e6cf', accent: '#c9a13b' },
    tags: ['prop', 'scholar', 'reading'],
    build: (k) => {
      // clutched by the spine edge: spine towards -Z, covers face ±X
      k.box([0.036, 0.23, 0.16], { color: 'pages', at: [0, 0.06, 0.055] });
      k.both((s) => k.box([0.006, 0.245, 0.172], { color: 'primary', at: [s * 0.021, 0.06, 0.052] }));
      k.box([0.048, 0.245, 0.01], { color: 'primary', at: [0, 0.06, -0.03] });
      k.both((s) => k.box([0.05, 0.012, 0.012], { color: 'accent', kind: 'metal', at: [0, 0.06 + s * 0.08, -0.031] }));
      k.both((s) => k.box([0.004, 0.09, 0.07], { color: 'accent', kind: 'metal', at: [s * 0.025, 0.06, 0.055], rot: [45, 0, 0], scale: [1, 0.7, 0.9] }));
    },
  },
  {
    id: 'key',
    name: 'Dungeon Key',
    category: 'Tools',
    slot: 'hand_r',
    alt: { belt_front: { pos: [0.11, -0.12, 0.02], rot: [0, 90, 180] }, hip_r: { pos: [0, -0.12, 0.02], rot: [0, 0, 180] }, neck: { pos: [0, -0.2, 0.12], rot: [0, 90, 180], scale: 0.6 } },
    colors: { metal: '#c9a13b' },
    tags: ['prop', 'quest', 'dungeon'],
    build: (k) => {
      k.cyl(0.009, 0.009, 0.25, { color: 'metal', kind: 'metal', at: [0, 0.055, 0], seg: 6 });
      k.torus(0.034, 0.009, { color: 'metal', kind: 'metal', at: [0, -0.1, 0], rot: [0, 0, 90], seg: 6 });
      k.torus(0.014, 0.006, { color: 'metal', kind: 'metal', at: [0, -0.1, 0], rot: [0, 0, 90], seg: 4 });
      k.cyl(0.014, 0.014, 0.012, { color: 'metal', kind: 'metal', at: [0, -0.058, 0], seg: 6 });
      // bit
      yz(k, [[0, 0.11], [0.05, 0.11], [0.05, 0.13], [0.03, 0.13], [0.03, 0.145], [0.05, 0.145], [0.05, 0.175], [0, 0.175]], 0.008, { color: 'metal', kind: 'metal' });
    },
  },
];
