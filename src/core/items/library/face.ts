/**
 * Face items. Slot `face`: origin between the eyes on the face surface, +Z
 * out of the face, +Y up, unit-head scale. Eyes sit at x ≈ ±0.41; the skull
 * centre is at HC (behind and slightly above the origin), ears at x ≈ ±1.
 */
import type { ItemDef, Kit, PartOpts, V3 } from '../kit';
import { shell, P2, onFace, FACE_SKULL } from './_shared';

/** skull centre in face space */
const HC: V3 = FACE_SKULL.centre;
const ZS = FACE_SKULL.zs;
const EYE = 0.41;

/** strap / band running right round the head at face-space height y */
const strap = (k: Kit, y: number, h: number, o: PartOpts & { r?: number; tilt?: number } = {}) => {
  const r = o.r ?? 1.12;
  return k.lathe([[r - 0.05, -h / 2], [r, -h / 2], [r, h / 2], [r - 0.05, h / 2]], { seg: 14, at: [HC[0], y, HC[2]], scale: [1, 1, ZS], rot: [0, 0, o.tilt ?? 0], ...o });
};
/** spectacle arms from the frame back over the ears */
const temples = (k: Kit, x: number, y: number, z: number, o: PartOpts = {}) =>
  k.both((s) => k.tube([[s * x, y, z], [s * 1.1, y + 0.02, -0.55], [s * 1.2, y, -1.3], [s * 1.16, y - 0.22, -1.5]], 0.03, { seg: 6, ...o }));
/** front-of-face shell (a wedge of a lathe around the skull centre); profile is [radius, y] in skull space */
const facePlate = (k: Kit, profile: P2[], half: number, o: PartOpts = {}) =>
  shell(k, profile, { openAt: 180, open: 180 - half, at: HC, scale: [1, 1, ZS], seg: 20, ...o });

/**
 * Front-of-face silhouette as a lathe profile ([radius, y] about the skull centre, before the onFace stretch):
 * chin, mouth, nose tip, brow, forehead. Slice it by height for partial masks.
 */
const FACE_PROFILE: P2[] = [[0.9, -1.6], [1.0, -1.35], [1.06, -1.13], [1.11, -0.9], [1.17, -0.68], [1.17, -0.46], [1.1, -0.24], [1.07, 0.0], [1.05, 0.43], [0.98, 0.66], [0.85, 0.85]];
const faceSlice = (y0: number, y1: number) => FACE_PROFILE.filter(([, y]) => y >= y0 && y <= y1);

export const FACE_ITEMS: ItemDef[] = [
  {
    id: 'glasses',
    name: 'Round Glasses',
    category: 'Face',
    slot: 'face',
    colors: { frame: '#2b2b2e', glass: '#cfe8ef' },
    tags: ['eyewear', 'scholar', 'casual'],
    build: (k) => {
      k.both((s) => {
        k.torus(0.25, 0.032, { color: 'frame', at: [s * EYE, 0, 0.13], rot: [90, 0, 0], seg: 8 });
        k.cyl(0.24, 0.24, 0.012, { color: 'glass', kind: 'metal', at: [s * EYE, 0, 0.13], rot: [90, 0, 0], seg: 12, shade: 0.2 });
      });
      k.tube([[-0.16, 0.06, 0.14], [0, 0.11, 0.18], [0.16, 0.06, 0.14]], 0.03, { color: 'frame', seg: 6 });
      temples(k, 0.66, 0.04, 0.12, { color: 'frame' });
    },
  },
  {
    id: 'sunglasses',
    name: 'Sunglasses',
    category: 'Face',
    slot: 'face',
    colors: { frame: '#16171a', lens: '#23272e' },
    tags: ['eyewear', 'modern', 'cool'],
    build: (k) => {
      k.both((s) => {
        k.extrude([[-0.27, 0.14], [0.27, 0.16], [0.3, -0.02], [0.2, -0.2], [-0.12, -0.2], [-0.27, -0.06]].map(([x, y]) => [s * x, y] as P2), 0.05, {
          color: 'lens', kind: 'metal', at: [s * 0.42, 0, 0.14], rot: [0, s * 10, 0], bevel: 0.015,
        });
        k.box([0.6, 0.05, 0.07], { color: 'frame', at: [s * 0.42, 0.16, 0.14], rot: [0, s * 10, 0] });
      });
      k.box([0.24, 0.05, 0.06], { color: 'frame', at: [0, 0.13, 0.19] });
      temples(k, 0.72, 0.13, 0.1, { color: 'frame' });
    },
  },
  {
    id: 'goggles',
    name: 'Goggles',
    category: 'Face',
    slot: 'face',
    alt: { head: { pos: [0, 0.85, 1.12], rot: [-28, 0, 0] }, neck: { pos: [0, 0.02, 0.07], rot: [60, 0, 0], scale: 1 } },
    colors: { frame: '#8a5a30', metal: '#c9a13b', glass: '#8fd0e8', strap: '#3b2a20' },
    tags: ['eyewear', 'steampunk', 'pilot', 'engineer'],
    build: (k) => {
      strap(k, 0.0, 0.2, { color: 'strap' });
      k.both((s) => {
        k.cyl(0.3, 0.34, 0.22, { color: 'frame', at: [s * 0.42, 0, 0.14], rot: [90, 0, 0], seg: 10 });
        k.cyl(0.33, 0.33, 0.06, { color: 'metal', kind: 'metal', at: [s * 0.42, 0, 0.25], rot: [90, 0, 0], seg: 10 });
        k.cyl(0.26, 0.26, 0.02, { color: 'glass', kind: 'glow', at: [s * 0.42, 0, 0.28], rot: [90, 0, 0], seg: 10, shade: -0.2 });
      });
      k.box([0.2, 0.14, 0.12], { color: 'frame', at: [0, 0.0, 0.16] });
    },
  },
  {
    id: 'monocle',
    name: 'Monocle',
    category: 'Face',
    slot: 'face',
    colors: { metal: '#c9a13b', glass: '#cfe8ef' },
    tags: ['eyewear', 'gentleman', 'formal'],
    build: (k) => {
      k.torus(0.25, 0.035, { color: 'metal', kind: 'metal', at: [-EYE, 0, 0.13], rot: [90, 0, 0], seg: 8 });
      k.cyl(0.24, 0.24, 0.012, { color: 'glass', kind: 'metal', at: [-EYE, 0, 0.13], rot: [90, 0, 0], seg: 12, shade: 0.2 });
      // chain drooping to the collar
      k.tube([[-0.66, -0.06, 0.1], [-0.85, -0.7, 0.05], [-0.8, -1.5, -0.2], [-0.55, -2.1, -0.45]], 0.018, { color: 'metal', kind: 'metal', seg: 6 });
    },
  },
  {
    id: 'eye_patch',
    name: 'Eye Patch',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#1c1c20' },
    tags: ['pirate', 'eyewear', 'villain'],
    build: (k) => {
      k.sphere(0.3, { at: [-EYE, -0.02, 0.06], scale: [1, 1.1, 0.4], seg: 8 });
      strap(k, 0.2, 0.09, { tilt: -16, r: 1.13 });
    },
  },
  {
    id: 'mask_domino',
    name: 'Domino Mask',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#1c1c20', accent: '#c9a13b' },
    tags: ['mask', 'hero', 'thief', 'masquerade'],
    build: (k) => {
      // a band of the face shell with the eyes left open: brow strip, cheek strip, bridge and temples
      const wedge = (y0: number, y1: number, yaw: number, half: number, r = 1.13) =>
        shell(k, [[r, y0], [r, y1]], { openAt: yaw + 180, open: 180 - half, at: HC, scale: [1, 1, ZS], seg: 24 });
      wedge(-0.02, 0.26, 0, 48);
      wedge(-0.5, -0.27, 0, 44);
      wedge(-0.29, 0.0, 0, 9);
      k.both((s) => wedge(-0.29, 0.0, s * 41, 8));
      // upswept outer corners
      k.both((s) => k.extrude([[0, 0], [0.3, 0.3], [0.08, 0.32]].map(([x, y]) => [s * x, y] as P2), 0.04, { at: [s * 0.84, 0.3, -0.34], rot: [0, s * 46, 0] }));
      k.sphere(0.06, { color: 'accent', kind: 'metal', at: [0, 0.22, 0.17], seg: 6 });
    },
  },
  {
    id: 'mask_plague',
    name: 'Plague Doctor Mask',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#4a3a2c', metal: '#8f8a7a', glass: '#b3261e', strap: '#2a2018' },
    tags: ['mask', 'plague', 'creepy', 'full-face'],
    build: (k0) => {
      const k = onFace(k0);
      facePlate(k, faceSlice(-1.6, 0.7), 60);
      // long curved beak
      k.tube([[0, -0.3, 0.0], [0, -0.42, 0.6], [0, -0.7, 1.25], [0, -1.15, 1.8]], [0.5, 0.4, 0.24, 0.05], { seg: 10 });
      k.tube([[0, -0.52, 0.25], [0, -0.74, 0.9], [0, -1.1, 1.55]], 0.03, { color: 'strap', seg: 5 });
      k.both((s) => {
        k.cyl(0.27, 0.27, 0.14, { color: 'metal', kind: 'metal', at: [s * 0.44, 0.02, 0.1], rot: [90, s * 14, 0], seg: 10 });
        k.cyl(0.2, 0.2, 0.03, { color: 'glass', kind: 'glow', at: [s * 0.46, 0.02, 0.18], rot: [90, s * 14, 0], seg: 10, shade: -0.25 });
      });
      strap(k, 0.1, 0.12, { color: 'strap', r: 1.14 });
    },
  },
  {
    id: 'mask_gas',
    name: 'Gas Mask',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#2f3338', metal: '#6f7680', glass: '#c9d94a', strap: '#1c1e22' },
    tags: ['mask', 'modern', 'apocalypse', 'military', 'full-face'],
    build: (k0) => {
      const k = onFace(k0);
      facePlate(k, faceSlice(-1.6, 0.7), 60);
      // snout + filter canister
      k.sphere(0.5, { at: [0, -0.72, 0.16], scale: [1, 1.05, 0.8], seg: 10 });
      k.cyl(0.26, 0.3, 0.2, { color: 'metal', kind: 'metal', at: [0, -0.74, 0.56], rot: [90, 0, 0], seg: 10 });
      k.cyl(0.36, 0.36, 0.34, { color: 'metal', kind: 'metal', shade: -0.3, at: [-0.55, -1.0, 0.25], rot: [90, -50, 0], seg: 10 });
      k.cyl(0.3, 0.3, 0.04, { color: 'primary', at: [-0.7, -1.0, 0.37], rot: [90, -50, 0], seg: 10 });
      k.both((s) => {
        k.cyl(0.3, 0.32, 0.12, { color: 'metal', kind: 'metal', at: [s * 0.44, 0.02, 0.09], rot: [90, s * 14, 0], seg: 10 });
        k.cyl(0.24, 0.24, 0.03, { color: 'glass', kind: 'glow', at: [s * 0.46, 0.02, 0.16], rot: [90, s * 14, 0], seg: 10, shade: -0.3 });
      });
      strap(k, 0.1, 0.14, { color: 'strap', r: 1.14 });
      
    },
  },
  {
    id: 'mask_hockey',
    name: 'Hockey Mask',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#ece6d6', accent: '#b3261e', dark: '#14161a', strap: '#2a2018' },
    tags: ['mask', 'horror', 'slasher', 'full-face'],
    build: (k0) => {
      const k = onFace(k0);
      facePlate(k, faceSlice(-1.6, 0.9), 54);
      k.both((s) => {
        k.sphere(0.2, { color: 'dark', at: [s * 0.42, 0.0, 0.06], scale: [1.2, 0.85, 0.3], seg: 8 });
        for (let i = 0; i < 3; i++) k.sphere(0.055, { color: 'dark', at: [s * (0.28 + i * 0.12), -0.75 - i * 0.2, 0.17 - i * 0.1], scale: [1, 1, 0.4], seg: 5 });
        k.box([0.1, 0.3, 0.03], { color: 'accent', at: [s * 0.62, -0.5, 0.06], rot: [0, s * 30, s * 24] });
      });
      k.extrude([[-0.1, 0], [0.1, 0], [0, -0.32]], 0.03, { color: 'accent', at: [0, 0.72, 0.03], rot: [-12, 0, 0] });
      for (let i = 0; i < 2; i++) k.sphere(0.05, { color: 'dark', at: [0, -0.5 - i * 0.2, 0.25], scale: [1, 1, 0.4], seg: 5 });
      strap(k, 0.2, 0.12, { color: 'strap', r: 1.14 });
    },
  },
  {
    id: 'bandana_bandit',
    name: 'Bandit Bandana',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#b3261e', accent: '#f1e6cf' },
    tags: ['mask', 'cloth', 'western', 'outlaw'],
    build: (k0) => {
      const k = onFace(k0);
      // wraps the head from the nose down, hanging to a point under the chin
      // its own ellipse: round the nose at the front, round the nape at the back
      k.lathe([[0.82, -1.62], [0.95, -1.35], [1.02, -1.13], [1.07, -0.9], [1.12, -0.68], [1.12, -0.5], [1.08, -0.42]], { seg: 14, at: [HC[0], HC[1], -1.13], scale: [1, 1, 1.2] });
      k.extrude([[-0.75, 0], [0.75, 0], [0, -0.95]], 0.05, { at: [0, -1.3, 0.02], rot: [18, 0, 0] });
      k.sphere(0.14, { at: [0.2, -0.5, -2.5], seg: 6, shade: -0.15 });
      k.box([0.18, 0.5, 0.04], { at: [0.34, -0.85, -2.55], rot: [10, 0, 18] });
      for (const x of [-0.5, 0, 0.5]) k.sphere(0.06, { color: 'accent', at: [x, -0.9, 0.2 - Math.abs(x) * 0.36], scale: [1, 1, 0.4], seg: 5 });
    },
  },
  {
    id: 'visor_cyber',
    name: 'Cyber Visor',
    category: 'Face',
    slot: 'face',
    colors: { glow: '#ff3d6e', frame: '#22262c' },
    tags: ['eyewear', 'sci-fi', 'cyberpunk', 'glow'],
    build: (k) => {
      k.tube([[-1.12, 0, -0.95], [-0.95, 0, -0.1], [-0.5, 0, 0.12], [0, 0, 0.2], [0.5, 0, 0.12], [0.95, 0, -0.1], [1.12, 0, -0.95]], 0.1, { color: 'glow', kind: 'glow', seg: 6, scale: [1, 1.5, 1] });
      for (const y of [0.17, -0.17])
        k.tube([[-1.14, y, -0.95], [-0.97, y, -0.08], [-0.5, y, 0.15], [0, y, 0.23], [0.5, y, 0.15], [0.97, y, -0.08], [1.14, y, -0.95]], 0.04, { color: 'frame', seg: 5 });
      k.both((s) => k.box([0.12, 0.42, 0.7], { color: 'frame', at: [s * 1.16, 0, -1.2] }));
    },
  },
  {
    id: 'nose_clown',
    name: 'Clown Nose',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#e0261e' },
    tags: ['fun', 'clown', 'costume'],
    build: (k0) => {
      const k = onFace(k0);
      k.sphere(0.21, { at: [0, -0.4, 0.2], seg: 10 });
      k.sphere(0.05, { color: '#ffffff', at: [0.07, -0.32, 0.37], seg: 5 });
    },
  },
  {
    id: 'moustache',
    name: 'Handlebar Moustache',
    category: 'Face',
    slot: 'face',
    colors: { primary: '#3a2a1e' },
    tags: ['fun', 'disguise', 'gentleman'],
    build: (k0) => {
      const k = onFace(k0);
      k.both((s) => k.tube([[0, -0.62, 0.14], [s * 0.2, -0.66, 0.13], [s * 0.42, -0.7, 0.04], [s * 0.6, -0.6, -0.06], [s * 0.66, -0.46, -0.1]], [0.085, 0.09, 0.07, 0.04, 0.012], { seg: 8 }));
    },
  },
  {
    id: 'pipe',
    name: 'Smoking Pipe',
    category: 'Face',
    slot: 'face',
    alt: { hand_r: { pos: [0.3, 0.7, -0.55], rot: [0, 90, 0] } },
    colors: { wood: '#5a3a26', accent: '#1c1c20', glow: '#ff9a2e' },
    tags: ['prop', 'gentleman', 'detective', 'sailor'],
    build: (k0) => {
      const k = onFace(k0);
      k.tube([[0.18, -0.86, 0.0], [0.26, -0.9, 0.3], [0.34, -1.06, 0.6], [0.38, -1.1, 0.74]], [0.035, 0.04, 0.05, 0.06], { color: 'accent', seg: 6 });
      k.cyl(0.15, 0.11, 0.3, { color: 'wood', at: [0.4, -0.98, 0.84], seg: 8 });
      k.cyl(0.11, 0.11, 0.02, { color: 'glow', kind: 'glow', at: [0.4, -0.83, 0.84], seg: 8 });
    },
  },
  {
    id: 'cigar',
    name: 'Cigar',
    category: 'Face',
    slot: 'face',
    alt: { hand_r: { pos: [0.3, 0.8, -0.3], rot: [0, 90, 0] } },
    colors: { primary: '#6b4226', band: '#c9a13b', glow: '#ff5a1e', ash: '#b9b9b9' },
    tags: ['prop', 'boss', 'soldier'],
    build: (k0) => {
      const k = onFace(k0);
      const r: V3 = [78, 0, -18];
      k.cyl(0.075, 0.065, 0.7, { at: [-0.3, -0.92, 0.36], rot: r, seg: 7 });
      k.cyl(0.08, 0.08, 0.1, { color: 'band', at: [-0.26, -0.9, 0.22], rot: r, seg: 7 });
      k.cyl(0.07, 0.075, 0.06, { color: 'ash', at: [-0.4, -0.99, 0.72], rot: r, seg: 7 });
      k.cyl(0.066, 0.066, 0.02, { color: 'glow', kind: 'glow', at: [-0.41, -1.0, 0.755], rot: r, seg: 7 });
    },
  },
];
