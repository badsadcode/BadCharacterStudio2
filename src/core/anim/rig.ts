/**
 * Animation rig: a tiny pose language + IK solver + baker.
 *
 * Animations are NOT stored as bone rotations. They are authored as
 * proportion-independent poses ("left foot half a leg-length ahead, hips
 * at 62% height, right hand reaching the ground") and solved against the
 * actual skeleton of each character. A dwarf and an ogre therefore both
 * get clips that plant their feet correctly.
 *
 * A Pose is a flat bag of numeric channels (all optional):
 *
 *   root   [x,y,z]   travel of the character, units of U (hip height)
 *   rootYaw[deg]
 *   hips   [x,y,z]   pelvis offset in U. y = 1 is standing height
 *   hipsRot[pitch,yaw,roll] degrees. +pitch leans forward, +yaw turns left,
 *                    +roll leans to the character's left
 *   spine  [pitch,yaw,roll] total bend spread over the three spine bones
 *   head   [pitch,yaw,roll]
 *   stab   [0..1]    how much the head ignores the torso and stays level
 *   fL/fR  [x,y,z]   foot ground point, U. x is OUTWARD for both sides
 *   fLr/fRr[pitch,yaw,roll,toe] +pitch = heel up, +yaw = toe out
 *   kL/kR  [x,y,z]   knee pole direction (x outward)
 *   hL/hR  [x,y,z]   hand target relative to the shoulder, rotating with
 *                    the chest, in arm lengths (x outward)
 *   hLw/hRw[x,y,z]   hand target in root space, units of U (x outward)
 *   wL/wR  [0..1]    blend between the two hand targets (1 = root space)
 *   eL/eR  [x,y,z]   elbow pole direction (x outward)
 *   hLr/hRr[twist,flex,dev] wrist rotation, degrees
 *   gL/gR  [0..1]    grip (finger curl)
 *   cL/cR  [deg]     extra shoulder shrug
 *   tail   [lift,sway] degrees
 *   abs    [0|1]     when 1, feet and hLw/hRw are absolute (clip space) instead
 *                    of relative to the travelling root — for vaults, mantles...
 */
import * as THREE from 'three';
import type { Metrics, Rig } from '../skeleton';
import { TAIL_BONES } from '../skeleton';
import { profile } from '../loft';

export type Pose = Record<string, number[]>;

export const POSE_DEFAULTS: Pose = {
  root: [0, 0, 0],
  rootYaw: [0],
  hips: [0, 0.985, 0],
  hipsRot: [0, 0, 0],
  spine: [0, 0, 0],
  head: [0, 0, 0],
  stab: [0],
  fL: [0.02, 0, 0], fR: [0.02, 0, 0],
  fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0],
  kL: [0.12, 0, 1], kR: [0.12, 0, 1],
  hL: [0.17, -0.95, 0.06], hR: [0.17, -0.95, 0.06],
  hLw: [0.3, 1, 0.3], hRw: [0.3, 1, 0.3],
  wL: [0], wR: [0],
  eL: [0.45, -0.35, -1], eR: [0.45, -0.35, -1],
  hLr: [0, 0, 0], hRr: [0, 0, 0],
  gL: [0.25], gR: [0.25],
  cL: [0], cR: [0],
  tail: [0, 0],
  abs: [0],
};

const SWAP: [string, string][] = [
  ['fL', 'fR'], ['fLr', 'fRr'], ['kL', 'kR'], ['hL', 'hR'], ['hLw', 'hRw'], ['wL', 'wR'],
  ['eL', 'eR'], ['hLr', 'hRr'], ['gL', 'gR'], ['cL', 'cR'],
];

/** Mirror a pose left <-> right. */
export function mirrorPose(p: Pose): Pose {
  const out: Pose = { ...p };
  for (const [a, b] of SWAP) {
    delete out[a];
    delete out[b];
    if (p[a]) out[b] = p[a];
    if (p[b]) out[a] = p[b];
  }
  if (p.root) out.root = [-p.root[0], p.root[1], p.root[2]];
  if (p.rootYaw) out.rootYaw = [-p.rootYaw[0]];
  if (p.hips) out.hips = [-p.hips[0], p.hips[1], p.hips[2]];
  for (const k of ['hipsRot', 'spine', 'head']) if (p[k]) out[k] = [p[k][0], -p[k][1], -p[k][2]];
  if (p.tail) out.tail = [p.tail[0], -p.tail[1]];
  return out;
}

/**
 * Keyframed pose track. Each key is [time 0..1, partial pose]. Every channel
 * is interpolated on its own (Catmull-Rom) across the keys that mention it.
 */
export function keyed(keys: [number, Pose][], loop = false): (t: number) => Pose {
  const channels = new Map<string, number[][]>();
  for (const [t, pose] of keys) {
    for (const [name, v] of Object.entries(pose)) {
      if (!channels.has(name)) channels.set(name, []);
      channels.get(name)!.push([t, ...v]);
    }
  }
  const tracks: [string, (f: number) => number[]][] = [];
  for (const [name, rows] of channels) {
    rows.sort((a, b) => a[0] - b[0]);
    if (loop && rows.length > 1) {
      // wrap so tangents are continuous across the loop point
      const first = rows[0], last = rows[rows.length - 1];
      const pre = rows.filter((r) => r[0] > 0.5).map((r) => [r[0] - 1, ...r.slice(1)]);
      const post = rows.filter((r) => r[0] < 0.5).map((r) => [r[0] + 1, ...r.slice(1)]);
      const all = [...pre, ...rows, ...post].filter((r, i, arr) => i === 0 || r[0] - arr[i - 1][0] > 1e-6);
      void first; void last;
      tracks.push([name, profile(all)]);
    } else {
      tracks.push([name, profile(rows)]);
    }
  }
  return (t: number) => {
    const out: Pose = {};
    for (const [name, fn] of tracks) out[name] = fn(t).slice(1);
    return out;
  };
}

const D = Math.PI / 180;
const _x = new THREE.Vector3(1, 0, 0);
const _y = new THREE.Vector3(0, 1, 0);
const _z = new THREE.Vector3(0, 0, 1);
const qAxis = (axis: THREE.Vector3, deg: number) => new THREE.Quaternion().setFromAxisAngle(axis, deg * D);
/** +pitch forward, +yaw left, +roll leaning left */
export const qEuler = (pitch: number, yaw: number, roll: number) =>
  qAxis(_y, yaw).multiply(qAxis(_x, pitch)).multiply(qAxis(_z, -roll));
const qBasis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) =>
  new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));

function twoBone(a: THREE.Vector3, target: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
  const to = target.clone().sub(a);
  let d = to.length();
  const max = (l1 + l2) * 0.9985;
  const min = Math.abs(l1 - l2) + 1e-4;
  const dir = d > 1e-6 ? to.multiplyScalar(1 / d) : new THREE.Vector3(0, -1, 0);
  d = Math.min(max, Math.max(min, d));
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(dir.y, dir.z, dir.x).addScaledVector(dir, -perp.dot(dir));
  perp.normalize();
  const mid = a.clone().addScaledVector(dir, along).addScaledVector(perp, h);
  const end = a.clone().addScaledVector(dir, d);
  return { mid, end, perp };
}

export interface SolvedPose {
  rootPos: THREE.Vector3;
  rootQuat: THREE.Quaternion;
  /** world-space (character space) hips position */
  hipsPos: THREE.Vector3;
  /** local rotations per bone name (Hips is relative to Root) */
  local: Record<string, THREE.Quaternion>;
}

export interface SolveOptions {
  /** force the fingers of a hand closed (something is being held) */
  gripL?: number;
  gripR?: number;
}

export function solvePose(input: Pose, M: Metrics, rig: Rig, opts: SolveOptions = {}): SolvedPose {
  const p: Pose = { ...POSE_DEFAULTS, ...input };
  const U = M.U;
  const rest = rig.rest;
  const off = (child: string, parent: string) => rest[child].clone().sub(rest[parent]);
  const local: Record<string, THREE.Quaternion> = {};

  const rootQ = qAxis(_y, p.rootYaw[0]);
  const rootP = new THREE.Vector3(p.root[0], p.root[1], p.root[2]).multiplyScalar(U);
  const abs = p.abs[0] > 0.5;
  const baseQ = abs ? new THREE.Quaternion() : rootQ;
  const baseP = abs ? new THREE.Vector3() : rootP;
  const hipsLocalQ = qEuler(p.hipsRot[0], p.hipsRot[1], p.hipsRot[2]);
  const hipsQ = rootQ.clone().multiply(hipsLocalQ);
  const hipsP = new THREE.Vector3(p.hips[0] * U, rest.Hips.y + (p.hips[1] - 1) * U, p.hips[2] * U)
    .applyQuaternion(rootQ)
    .add(rootP);

  // ------------------------------------------------------------- feet
  const legs = ([['Left', 1, 'L'], ['Right', -1, 'R']] as const).map(([side, s, k]) => {
    const f = p['f' + k], fr = p['f' + k + 'r'], kn = p['k' + k];
    const yawQ = baseQ.clone().multiply(qAxis(_y, s * fr[1]));
    const footQ = yawQ.clone().multiply(qAxis(_x, fr[0])).multiply(qAxis(_z, s * fr[2]));
    const ground = new THREE.Vector3(s * (M.hipHalf + f[0] * U), f[1] * U, f[2] * U).applyQuaternion(baseQ).add(baseP);
    const flat = ground.clone().add(new THREE.Vector3(0, M.ankleH, 0));
    const pivot = new THREE.Vector3(0, -M.ankleH, fr[0] > 0 ? M.ballZ : -M.heelZ * 0.85);
    const ankle = flat.clone().add(pivot.clone().applyQuaternion(yawQ)).sub(pivot.clone().applyQuaternion(footQ));
    const pole = new THREE.Vector3(s * kn[0], kn[1], kn[2]).applyQuaternion(baseQ.clone().multiply(qAxis(_y, s * fr[1] * 0.6)));
    return { side, s, ankle, footQ, pole, toe: fr[3] };
  });
  // lower the pelvis until both ankles are reachable (never hyper-extend)
  const reach = (M.thighLen + M.shinLen) * 0.992;
  let drop = 0;
  for (const leg of legs) {
    const j = hipsP.clone().add(off(`${leg.side}UpperLeg`, 'Hips').applyQuaternion(hipsQ));
    const dh = Math.hypot(leg.ankle.x - j.x, leg.ankle.z - j.z);
    if (dh < reach) drop = Math.max(drop, j.y - (leg.ankle.y + Math.sqrt(reach * reach - dh * dh)));
  }
  hipsP.y -= drop;
  for (const leg of legs) {
    const { side } = leg;
    const j = hipsP.clone().add(off(`${side}UpperLeg`, 'Hips').applyQuaternion(hipsQ));
    const ik = twoBone(j, leg.ankle, M.thighLen, M.shinLen, leg.pole);
    const y1 = j.clone().sub(ik.mid).normalize();
    const x1 = new THREE.Vector3().crossVectors(y1, ik.perp).normalize();
    const z1 = new THREE.Vector3().crossVectors(x1, y1);
    const thighQ = qBasis(x1, y1, z1);
    const y2 = ik.mid.clone().sub(ik.end).normalize();
    const z2 = new THREE.Vector3().crossVectors(x1, y2).normalize();
    const shinQ = qBasis(x1, y2, z2);
    local[`${side}UpperLeg`] = hipsQ.clone().invert().multiply(thighQ);
    local[`${side}LowerLeg`] = thighQ.clone().invert().multiply(shinQ);
    local[`${side}Foot`] = shinQ.clone().invert().multiply(leg.footQ);
    local[`${side}Toes`] = qAxis(_x, -leg.toe);
  }

  // ------------------------------------------------------------ spine
  local.Hips = hipsLocalQ;
  let q = hipsQ.clone();
  let pos = hipsP.clone();
  let prev = 'Hips';
  const split = [0.25, 0.35, 0.4];
  ['Spine', 'Chest', 'UpperChest'].forEach((name, i) => {
    pos = pos.clone().add(off(name, prev).applyQuaternion(q));
    const l = qEuler(p.spine[0] * split[i], p.spine[1] * split[i], p.spine[2] * split[i]);
    local[name] = l;
    q = q.clone().multiply(l);
    prev = name;
  });
  const chestQ = q;
  const chestP = pos;
  // head
  const wantLocal = qEuler(p.head[0], p.head[1], p.head[2]);
  const wantWorld = chestQ.clone().invert().multiply(rootQ).multiply(wantLocal);
  const total = wantLocal.clone().slerp(wantWorld, Math.min(1, Math.max(0, p.stab[0])));
  local.Neck = new THREE.Quaternion().slerp(total, 0.4);
  local.Head = local.Neck.clone().invert().multiply(total);

  // ------------------------------------------------------------- arms
  for (const [side, s, k] of [['Left', 1, 'L'], ['Right', -1, 'R']] as const) {
    const h = p['h' + k], hw = p['h' + k + 'w'], w = Math.min(1, Math.max(0, p['w' + k][0]));
    const clavP = chestP.clone().add(off(`${side}Shoulder`, 'UpperChest').applyQuaternion(chestQ));
    const armOff = off(`${side}UpperArm`, `${side}Shoulder`);
    const targetFor = (joint: THREE.Vector3) => {
      const a = new THREE.Vector3(s * h[0], h[1], h[2]).multiplyScalar(M.armLen).applyQuaternion(chestQ).add(joint);
      if (w <= 0) return a;
      const b = new THREE.Vector3(s * hw[0], hw[1], hw[2]).multiplyScalar(U).applyQuaternion(baseQ).add(baseP);
      return a.lerp(b, w);
    };
    // the collar bone follows the arm a little: shrug when reaching up, protract forward
    const joint0 = clavP.clone().add(armOff.clone().applyQuaternion(chestQ));
    const dir0 = targetFor(joint0).sub(joint0).applyQuaternion(chestQ.clone().invert()).normalize();
    const shrug = Math.max(0, dir0.y) * 24 + p['c' + k][0];
    const fwd = Math.max(-0.4, dir0.z) * 12;
    const clavL = qAxis(_z, s * shrug).multiply(qAxis(_y, -s * fwd));
    local[`${side}Shoulder`] = clavL;
    const clavQ = chestQ.clone().multiply(clavL);
    const joint = clavP.clone().add(armOff.applyQuaternion(clavQ));
    const target = targetFor(joint);
    const e = p['e' + k];
    const pole = new THREE.Vector3(s * e[0], e[1], e[2]).applyQuaternion(chestQ.clone().slerp(rootQ, w));
    const ik = twoBone(joint, target, M.upperArmLen, M.foreArmLen, pole);
    const d1 = ik.mid.clone().sub(joint).normalize();
    const d2 = ik.end.clone().sub(ik.mid).normalize();
    const flex = ik.perp.clone().negate();
    const x1 = d1.clone().multiplyScalar(s);
    const y1 = new THREE.Vector3().crossVectors(flex, x1).normalize();
    const z1 = new THREE.Vector3().crossVectors(x1, y1);
    const upperQ = qBasis(x1, y1, z1);
    const x2 = d2.clone().multiplyScalar(s);
    const z2 = new THREE.Vector3().crossVectors(x2, y1).normalize();
    const foreQ = qBasis(x2, y1, z2);
    local[`${side}UpperArm`] = clavQ.clone().invert().multiply(upperQ);
    local[`${side}LowerArm`] = upperQ.clone().invert().multiply(foreQ);
    const r = p['h' + k + 'r'];
    local[`${side}Hand`] = qAxis(_x, s * r[0]).multiply(qAxis(_z, -s * r[1])).multiply(qAxis(_y, s * r[2]));
    const grip = Math.max(p['g' + k][0], (k === 'L' ? opts.gripL : opts.gripR) ?? 0);
    if (rig.fingers) {
      for (const f of rig.fingers[side]) local[f.name] = qAxis(f.axis, grip * f.deg);
    } else {
      local[`${side}Fingers1`] = qAxis(_z, -s * grip * 80);
      local[`${side}Fingers2`] = qAxis(_z, -s * grip * 85);
      local[`${side}Thumb`] = qAxis(_y, -s * grip * 30).multiply(qAxis(_x, s * grip * 35));
    }
  }

  // ------------------------------------------------------------- tail
  if (M.hasTail) {
    TAIL_BONES.forEach((name, i) => {
      local[name] = qAxis(_x, p.tail[0] / TAIL_BONES.length).multiply(qAxis(_y, p.tail[1 + i] ?? p.tail[1] ?? 0));
    });
  }

  return { rootPos: rootP, rootQuat: rootQ, hipsPos: hipsP, local };
}

/** Pose the live skeleton directly (editor preview without a mixer). */
export function applySolved(sp: SolvedPose, rig: Rig) {
  for (const b of rig.bones) {
    const lq = sp.local[b.name];
    if (lq) b.quaternion.copy(lq);
  }
  rig.byName.Root.position.copy(sp.rootPos);
  rig.byName.Root.quaternion.copy(sp.rootQuat);
  rig.byName.Hips.position.copy(sp.hipsPos.clone().sub(sp.rootPos).applyQuaternion(sp.rootQuat.clone().invert()));
}

export interface ClipDef {
  id: string;
  name: string;
  category: string;
  loop: boolean;
  /** seconds; may depend on the character's proportions */
  duration: number | ((M: Metrics) => number);
  /** forward speed in U per second for locomotion loops (metadata + root motion) */
  build: (M: Metrics) => (t: number) => Pose;
  description?: string;
}

export interface BakeOptions extends SolveOptions {
  fps: number;
  rootMotion: boolean;
}

/** Sample a clip and bake it to a THREE.AnimationClip for this skeleton. */
export function bakeClip(def: ClipDef, M: Metrics, rig: Rig, o: BakeOptions): THREE.AnimationClip {
  const duration = typeof def.duration === 'function' ? def.duration(M) : def.duration;
  const frames = Math.max(2, Math.round(duration * o.fps));
  const fn = def.build(M);
  const times = new Float32Array(frames + 1);
  const names = rig.bones.map((b) => b.name).filter((n) => n !== 'Root');
  const quats: Record<string, Float32Array> = {};
  for (const n of names) quats[n] = new Float32Array((frames + 1) * 4);
  const hipsPos = new Float32Array((frames + 1) * 3);
  const rootPos = new Float32Array((frames + 1) * 3);
  const rootQuat = new Float32Array((frames + 1) * 4);
  const last: Record<string, THREE.Quaternion> = {};
  const tailCycles = Math.max(1, Math.round(duration / 1.6));
  const inv = new THREE.Quaternion();
  for (let f = 0; f <= frames; f++) {
    const t = f / frames;
    times[f] = t * duration;
    const pose = { ...fn(def.loop && f === frames ? 0 : t) };
    if (M.hasTail) {
      const tl = pose.tail ?? [0, 0];
      const a = t * Math.PI * 2 * tailCycles;
      pose.tail = [tl[0] + 10 + 5 * Math.sin(a), ...TAIL_BONES.map((_, i) => (tl[1] ?? 0) + 9 * Math.sin(a - i * 0.9))];
    }
    // looping clips never travel unless root motion is requested
    if (def.loop && !o.rootMotion) {
      pose.root = [0, 0, 0];
      pose.rootYaw = [0];
    }
    const sp = solvePose(pose, M, rig, o);
    for (const n of names) {
      const lq = sp.local[n] ?? new THREE.Quaternion();
      if (last[n] && last[n].dot(lq) < 0) lq.set(-lq.x, -lq.y, -lq.z, -lq.w);
      last[n] = lq;
      lq.toArray(quats[n], f * 4);
    }
    if (o.rootMotion) {
      sp.rootPos.toArray(rootPos, f * 3);
      sp.rootQuat.toArray(rootQuat, f * 4);
      inv.copy(sp.rootQuat).invert();
      sp.hipsPos.clone().sub(sp.rootPos).applyQuaternion(inv).toArray(hipsPos, f * 3);
    } else {
      // travel (one-shots only) stays on the hips, like an "in place: off" mocap clip
      sp.hipsPos.toArray(hipsPos, f * 3);
      const hq = sp.rootQuat.clone().multiply(sp.local.Hips);
      if (f > 0) {
        const prevQ = new THREE.Quaternion().fromArray(quats.Hips, (f - 1) * 4);
        if (prevQ.dot(hq) < 0) hq.set(-hq.x, -hq.y, -hq.z, -hq.w);
      }
      hq.toArray(quats.Hips, f * 4);
    }
  }
  const tracks: THREE.KeyframeTrack[] = [];
  if (o.rootMotion) {
    tracks.push(new THREE.VectorKeyframeTrack('Root.position', times as any, rootPos as any));
    tracks.push(new THREE.QuaternionKeyframeTrack('Root.quaternion', times as any, rootQuat as any));
  }
  tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times as any, hipsPos as any));
  for (const n of names) tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times as any, quats[n] as any));
  const clip = new THREE.AnimationClip(def.id, duration, tracks);
  clip.userData = { loop: def.loop, category: def.category };
  return clip;
}
