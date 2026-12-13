/**
 * Shared helpers for the item library: outline generators, radial placement
 * and the stowed-fit transforms that many items have in common.
 */
import * as THREE from 'three';
import type { Kit, PartOpts, SlotFit, V3 } from '../kit';

export type P2 = [number, number];

/**
 * Extrude an outline drawn in the item's ZY plane (points are [z, y]) with
 * `thick` along X. This is the natural plane for blades, axe heads and guns:
 * +Z is the edge / muzzle direction, +Y is up the handle.
 */
export function yz(k: Draw, pts: P2[], thick: number, o: PartOpts & { bevel?: number } = {}) {
  return k.extrude(pts, thick, { ...o, rot: [0, -90, 0] });
}

/** Symmetric double-edged blade outline ([z, y]), base at y = 0. */
export function straightBlade(len: number, w: number, tip = w * 3, taper = 0.82): P2[] {
  return [[-w, 0], [w, 0], [w * taper, len - tip], [0, len], [-w * taper, len - tip]];
}

/**
 * Curved single-edged blade outline ([z, y]); the edge is the convex +Z side
 * and the blade sweeps back towards -Z by `curve` at the tip.
 */
export function curvedBlade(len: number, w0: number, w1: number, curve: number, n = 6, tip = 0.14): P2[] {
  const front: P2[] = [];
  const back: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = t * len * (1 - tip);
    const c = -curve * t * t;
    const w = w0 + (w1 - w0) * t;
    front.push([c + w, y]);
    back.push([c - w * 0.75, y]);
  }
  return [...front, [-curve * 1.05 - w1 * 0.75, len], ...back.reverse()];
}

/** Position + rotation that points a part's +Y along a direction given by yaw (around Y) and pitch (from +Y). */
export function polar(r: number, yaw: number, pitch: number, centre: V3 = [0, 0, 0]): { at: V3; rot: V3 } {
  const D = Math.PI / 180;
  const sp = Math.sin(pitch * D), cp = Math.cos(pitch * D);
  return {
    at: [centre[0] + r * sp * Math.cos(yaw * D), centre[1] + r * cp, centre[2] - r * sp * Math.sin(yaw * D)],
    rot: [0, yaw, -pitch],
  };
}

/** Points of an arc in the XY plane (angles in degrees, 0 = +X, CCW). */
export function arcXY(r: number, a0: number, a1: number, n: number, cx = 0, cy = 0): P2[] {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/* ------------------------------------------------------------------ fits */

/** Blade worn at the hip: point down, raked backwards, flat against the leg. */
export const hipBlade = (drop = 0.02): Record<string, SlotFit> => ({
  hip_l: { pos: [0, drop, 0.035], rot: [90, -70, -90] },
  hip_r: { pos: [0, drop, 0.035], rot: [-90, -70, 90] },
});

/** Blade slung across the back, hilt over the right shoulder. `len` = overall length above the grip. */
export const backBlade = (len: number, out = 0.04): SlotFit => ({
  pos: [0.57 * 0.42 * len, 0.82 * 0.42 * len - 0.05, out],
  rot: [-90, -55, 90],
});

/** Pole (spear, staff...) slung across the back. `mid` = y of the pole's middle in item space. */
export const backPole = (mid: number, out = 0.05, lean = 24): SlotFit => {
  const a = (lean * Math.PI) / 180;
  return { pos: [mid * Math.sin(a), -mid * Math.cos(a) - 0.05, out], rot: [0, 0, lean] };
};

/** Long gun slung across the back, muzzle up over the left shoulder. `mid` = z of the gun's middle. */
export const backGun = (mid: number, out = 0.05): SlotFit => ({
  pos: [0.5 * mid - 0.02, -0.87 * mid - 0.08, out],
  rot: [-90, -30, 90],
});

/** Handgun in a thigh / hip position: muzzle down, grip to the rear. */
export const holstered = (out = 0.03): Record<string, SlotFit> => ({
  thigh_r: { pos: [0, 0.04, out], rot: [90, 0, -90] },
  thigh_l: { pos: [0, 0.04, out], rot: [90, 0, 90] },
  hip_r: { pos: [0, -0.06, out], rot: [90, 0, -90] },
});

/* ------------------------------------------------------- sub-assemblies */

type TubeOpts = PartOpts & { closed?: boolean };
/** The drawing subset of Kit, so builders can target either a Kit or a `sub()` view of one. */
export type Draw = Pick<Kit, 'box' | 'cyl' | 'cone' | 'sphere' | 'dome' | 'torus' | 'lathe' | 'extrude' | 'tube' | 'both'>;

/**
 * A view of `k` in which everything drawn is first rotated by `rot` (XYZ
 * euler, degrees) and then moved by `at`. Lets a builder be re-used inside
 * another item (a pistol in its holster, a tilted shield...).
 */
export function sub(k: Draw, rot: V3 = [0, 0, 0], at: V3 = [0, 0, 0], scale = 1): Draw {
  const D = Math.PI / 180;
  const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D, rot[1] * D, rot[2] * D, 'XYZ'));
  const pt = (p: V3 = [0, 0, 0]): V3 => {
    const v = new THREE.Vector3(p[0], p[1], p[2]).multiplyScalar(scale).applyQuaternion(Q);
    return [v.x + at[0], v.y + at[1], v.z + at[2]];
  };
  const T = <O extends PartOpts>(o: O = {} as O): O => {
    const r = o.rot ?? [0, 0, 0];
    const q = Q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D, 'XYZ')));
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    const s = o.scale === undefined ? scale : typeof o.scale === 'number' ? o.scale * scale : (o.scale.map((v) => v * scale) as V3);
    return { ...o, at: pt(o.at), rot: [e.x / D, e.y / D, e.z / D] as V3, scale: s };
  };
  const self: Draw = {
    box: (s, o) => (k.box(s, T(o)), self as Kit),
    cyl: (a, b, h, o) => (k.cyl(a, b, h, T(o)), self as Kit),
    cone: (r, h, o) => (k.cone(r, h, T(o)), self as Kit),
    sphere: (r, o) => (k.sphere(r, T(o)), self as Kit),
    dome: (r, o) => (k.dome(r, T(o)), self as Kit),
    torus: (R, r, o) => (k.torus(R, r, T(o)), self as Kit),
    lathe: (p, o) => (k.lathe(p, T(o)), self as Kit),
    extrude: (p, d, o) => (k.extrude(p, d, T(o)), self as Kit),
    tube: (pts, r, o: TubeOpts = {}) => {
      // tubes are drawn through absolute points: move the points, keep any local transform on top
      k.tube(pts.map((p) => pt(p)), typeof r === 'number' ? r * scale : r.map((v) => v * scale), o);
      return self as Kit;
    },
    both: (fn) => (fn(1), fn(-1), self as Kit),
  };
  return self;
}

/**
 * View for things CARRIED by a top handle (bucket, lantern, briefcase...).
 * A relaxed arm hangs with the knuckles (+Z) pointing at the ground, so the
 * item hangs along +Z. Inside this view: +Y is the item's own up, the origin
 * is the top of the handle, and the handle bar must run along local Z (the
 * axis of the fist).
 */
export const carried = (k: Draw): Draw => sub(k, [-90, 0, 0]);

/* ------------------------------------------------------------ head shells */

export interface ShellOpts extends PartOpts {
  /** half-angle (degrees) of an opening centred on +Z (the face); 0 = closed all round */
  open?: number;
  /** centre the opening on this yaw instead (degrees, 0 = +Z, 90 = +X) */
  openAt?: number;
}

/**
 * Lathe a [radius, y] profile like `k.lathe`, but optionally leave a wedge
 * open (helmet face openings, hoods, half shells). List the profile bottom →
 * top for an outward-facing surface.
 */
export function shell(k: Pick<Kit, 'add'>, profile: P2[], o: ShellOpts = {}) {
  const D = Math.PI / 180;
  const open = (o.open ?? 0) * D;
  const g = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)),
    o.seg ?? 14,
    (o.openAt ?? 0) * D + open,
    Math.PI * 2 - open * 2,
  );
  return k.add(g, o);
}

/* ---------------------------------------------------------- head fitting */

/**
 * A Kit view that bakes an axis-aligned stretch + offset into everything
 * drawn through it (unlike `scale` on a part, this also stretches rotated
 * parts correctly). Used to fit head items to the real head proportions.
 */
export function stretched(k: Kit, scale: V3, offset: V3 = [0, 0, 0]): Kit {
  const A = new THREE.Matrix4().makeScale(scale[0], scale[1], scale[2]).setPosition(offset[0], offset[1], offset[2]);
  const D = Math.PI / 180;
  const view = Object.create(k) as Kit;
  view.add = function (geo: THREE.BufferGeometry, o: PartOpts = {}) {
    const sc = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    const r = o.rot ?? [0, 0, 0];
    const p = o.at ?? [0, 0, 0];
    const M = new THREE.Matrix4().compose(
      new THREE.Vector3(p[0], p[1], p[2]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D, 'XYZ')),
      new THREE.Vector3(sc[0], sc[1], sc[2]),
    );
    const g = geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(M.premultiply(A));
    g.normalizeNormals();
    k.add(g, { color: o.color, kind: o.kind, shade: o.shade });
    return this;
  };
  return view;
}

/**
 * The nominal "unit head" documented in slots.ts (skull ±1 wide, ±1.2 deep,
 * crown at 1.25, chin at -1.6) versus the head the character generator
 * actually builds, measured in head-slot units: the real skull runs from
 * z ≈ -1.5 to +1.27 and its crown is at y ≈ 1.4 (chin ≈ -1.78).
 * Head items are AUTHORED for the nominal head and mapped through this fit,
 * so if head proportions change again this is the one place to retune.
 */
export const HEAD_FIT = { sx: 1.03, sy: 1.12, sz: 1.11, oz: 0.03 };

/** Draw in nominal unit-head space (slot `head`). */
export const onHead = (k: Kit): Kit => stretched(k, [HEAD_FIT.sx, HEAD_FIT.sy, HEAD_FIT.sz], [0, 0, HEAD_FIT.oz]);
/** Draw in face space (slot `face`), stretching vertically with the head so lower-face parts reach nose, mouth and chin. */
export const onFace = (k: Kit): Kit => stretched(k, [1, HEAD_FIT.sy, 1]);
/** Skull centre and depth scale as seen from the `face` slot (for straps and face plates that wrap the head). */
export const FACE_SKULL = { centre: [0, 0.14, -1.4] as V3, zs: 1.385 };
