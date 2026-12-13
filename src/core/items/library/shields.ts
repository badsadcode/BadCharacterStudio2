/**
 * Shields. forearm slot: +Z is the shield face, +Y runs towards the elbow.
 * In a guard pose the forearm lies across the body, so tall shields are
 * authored upright in a local frame and then tilted by TILT about Z so they
 * hang sensibly on a relaxed arm and stand near-vertical when blocking.
 */
import type { ItemDef, SlotFit } from '../kit';
import { sub, arcXY, P2 } from './_shared';

const TILT = 60;
const upright = (k: Parameters<ItemDef['build']>[0], drop = 0) => sub(k, [0, 0, TILT], [Math.sin((TILT * Math.PI) / 180) * drop, -Math.cos((TILT * Math.PI) / 180) * drop, 0]);
/** stowed on the back, upright again */
const onBack = (y = 0, out = 0.03): SlotFit => ({ pos: [0, y, out], rot: [0, 0, -TILT] });
const inset = (pts: P2[], s: number, dy = 0): P2[] => pts.map(([x, y]) => [x * s, y * s + dy]);

export const SHIELD_ITEMS: ItemDef[] = [
  {
    id: 'shield_heater',
    name: 'Heater Shield',
    category: 'Shields',
    slot: 'forearm_l',
    alt: { back: onBack(-0.05) },
    colors: { primary: '#2f4f8f', accent: '#e8e2d2', metal: '#aeb4bd' },
    tags: ['defence', 'knight'],
    build: (k0) => {
      const k = upright(k0);
      const o: P2[] = [[-0.25, 0.28], [-0.25, 0.02], [-0.19, -0.18], [0, -0.38], [0.19, -0.18], [0.25, 0.02], [0.25, 0.28]];
      k.extrude(o, 0.03, { color: 'metal', kind: 'metal', at: [0, 0, 0.04], bevel: 0.008 });
      k.extrude(inset(o, 0.88, -0.005), 0.016, { color: 'primary', at: [0, 0, 0.056] });
      // cross emblem
      k.box([0.07, 0.5, 0.008], { color: 'accent', at: [0, -0.03, 0.066] });
      k.box([0.4, 0.07, 0.008], { color: 'accent', at: [0, 0.09, 0.066] });
    },
  },
  {
    id: 'shield_kite',
    name: 'Kite Shield',
    category: 'Shields',
    slot: 'forearm_l',
    alt: { back: onBack(0.1) },
    colors: { primary: '#8a2f2f', accent: '#c9a13b', metal: '#8f96a0' },
    tags: ['defence', 'knight', 'norman'],
    build: (k0) => {
      const k = upright(k0, 0.16);
      const o: P2[] = [...arcXY(0.26, 0, 180, 8, 0, 0.2), [-0.22, -0.1], [0, -0.78], [0.22, -0.1]];
      k.extrude(o, 0.03, { color: 'metal', kind: 'metal', at: [0, 0, 0.04], bevel: 0.008 });
      k.extrude(inset(o, 0.88, 0.01), 0.016, { color: 'primary', at: [0, 0, 0.056] });
      k.dome(0.07, { color: 'accent', kind: 'metal', at: [0, 0.18, 0.06], rot: [90, 0, 0], seg: 10 });
      // chevron
      k.both((s) => k.box([0.2, 0.05, 0.008], { color: 'accent', at: [s * 0.075, -0.12, 0.066], rot: [0, 0, s * 35] }));
    },
  },
  {
    id: 'shield_tower',
    name: 'Tower Shield',
    category: 'Shields',
    slot: 'forearm_l',
    alt: { back: onBack(-0.12, 0.05) },
    colors: { primary: '#7a2424', accent: '#c9a13b', metal: '#8f96a0' },
    tags: ['defence', 'heavy', 'legion'],
    build: (k0) => {
      const k = upright(k0, 0.1);
      // curved scutum: three facets wrapping towards the bearer
      k.box([0.24, 1.05, 0.026], { color: 'primary', at: [0, 0, 0.07] });
      k.both((s) => {
        k.box([0.2, 1.05, 0.026], { color: 'primary', at: [s * 0.208, 0, 0.038], rot: [0, s * 24, 0], shade: -0.08 });
        k.box([0.67, 0.035, 0.03], { color: 'metal', kind: 'metal', at: [0, s * 0.525, 0.045], scale: [0.9, 1, 1] });
        k.box([0.05, 0.3, 0.008], { color: 'accent', at: [0, s * 0.3, 0.086] });
      });
      k.box([0.2, 0.2, 0.02], { color: 'accent', kind: 'metal', at: [0, 0, 0.09] });
      k.dome(0.075, { color: 'metal', kind: 'metal', at: [0, 0, 0.098], rot: [90, 0, 0], seg: 10 });
    },
  },
  {
    id: 'shield_buckler',
    name: 'Buckler',
    category: 'Shields',
    slot: 'forearm_l',
    alt: { back: { pos: [0, 0, 0.02] }, hip_l: { pos: [0, -0.1, 0.02] }, back_low: { pos: [0, 0, 0.02] } },
    colors: { metal: '#aeb4bd', accent: '#c9a13b', primary: '#3b2a20' },
    tags: ['defence', 'light', 'duelist'],
    build: (k) => {
      // sits over the wrist end of the forearm
      const c = -0.07;
      k.cyl(0.17, 0.17, 0.016, { color: 'metal', kind: 'metal', at: [0, c, 0.035], rot: [90, 0, 0], seg: 16 });
      k.cyl(0.13, 0.13, 0.006, { color: 'primary', at: [0, c, 0.045], rot: [90, 0, 0], seg: 16 });
      k.torus(0.168, 0.012, { color: 'accent', kind: 'metal', at: [0, c, 0.038], rot: [90, 0, 0], seg: 10 });
      k.dome(0.075, { color: 'metal', kind: 'metal', at: [0, c, 0.044], rot: [90, 0, 0], seg: 10 });
      k.cone(0.02, 0.05, { color: 'accent', kind: 'metal', at: [0, c, 0.112], rot: [90, 0, 0], seg: 6 });
    },
  },
  {
    id: 'shield_riot',
    name: 'Riot Shield',
    category: 'Shields',
    slot: 'forearm_l',
    alt: { back: onBack(-0.1, 0.05) },
    colors: { glass: '#9fc6d8', primary: '#22262c', accent: '#f1f3f5' },
    tags: ['defence', 'modern', 'police'],
    build: (k0) => {
      const k = upright(k0, 0.08);
      k.box([0.26, 0.95, 0.012], { color: 'glass', at: [0, 0, 0.07] });
      k.both((s) => {
        k.box([0.17, 0.95, 0.012], { color: 'glass', at: [s * 0.205, 0, 0.045], rot: [0, s * 20, 0], shade: -0.06 });
        k.box([0.58, 0.035, 0.022], { color: 'primary', at: [0, s * 0.475, 0.058] });
        k.box([0.02, 0.95, 0.03], { color: 'primary', at: [s * 0.285, 0, 0.022] });
      });
      // view slot frame + label plate
      k.box([0.24, 0.1, 0.006], { color: 'glass', shade: 0.35, at: [0, 0.28, 0.079] });
      k.box([0.24, 0.085, 0.008], { color: 'primary', at: [0, 0.05, 0.08] });
      k.box([0.18, 0.03, 0.004], { color: 'accent', at: [0, 0.05, 0.086] });
      // arm bracket
      k.box([0.06, 0.2, 0.04], { color: 'primary', at: [0, 0.1, 0.045] });
    },
  },
  {
    id: 'shield_energy',
    name: 'Energy Shield',
    category: 'Shields',
    slot: 'forearm_l',
    alt: {},
    colors: { glow: '#4de3ff', metal: '#4a4f58', accent: '#e3e6ea' },
    tags: ['defence', 'sci-fi', 'energy'],
    build: (k) => {
      // projector cuff on the arm
      k.box([0.075, 0.15, 0.03], { color: 'metal', at: [0, 0, 0.012] });
      k.box([0.05, 0.1, 0.014], { color: 'accent', at: [0, 0, 0.03] });
      k.cyl(0.02, 0.026, 0.04, { color: 'metal', at: [0, 0, 0.045], rot: [90, 0, 0], seg: 6 });
      k.cyl(0.014, 0.014, 0.03, { color: 'glow', kind: 'glow', at: [0, 0, 0.065], rot: [90, 0, 0], seg: 6 });
      // hexagonal hard-light pane with a brighter rim and ribs
      k.cyl(0.38, 0.38, 0.006, { color: 'glow', kind: 'glow', at: [0, 0, 0.085], rot: [90, 30, 0], seg: 6, shade: -0.45 });
      k.torus(0.375, 0.012, { color: 'glow', kind: 'glow', shade: 0.45, at: [0, 0, 0.085], rot: [90, 0, 0], seg: 3 });
      k.torus(0.2, 0.006, { color: 'glow', kind: 'glow', shade: 0.45, at: [0, 0, 0.09], rot: [90, 0, 0], seg: 3 });
      for (let i = 0; i < 3; i++) k.box([0.006, 0.74, 0.004], { color: 'glow', kind: 'glow', shade: 0.3, at: [0, 0, 0.09], rot: [0, 0, i * 60] });
    },
  },
];
