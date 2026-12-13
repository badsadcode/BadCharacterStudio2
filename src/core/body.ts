/**
 * Body parts: torso, head, limbs, hands, feet, tail — all as lofted Parts.
 * Garments and hair reuse these parts (see garments.ts / hair.ts).
 */
import * as THREE from 'three';
import type { CharacterSpec } from './spec';
import type { Metrics } from './skeleton';
import { TAIL_BONES } from './skeleton';
import { Part, Ring, Weights, chainWeights, clustered, profile, MeshBuilder } from './loft';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sm = (x: number) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
const gauss = (x: number) => Math.exp(-x * x);

export interface BodyParts {
  torso: Part;
  neck: Part;
  head: Part;
  armL: Part;
  armR: Part;
  thumbL: Part;
  thumbR: Part;
  legL: Part;
  legR: Part;
  footL: Part;
  footR: Part;
  tail?: Part;
  /** point on the front of the face: f = 0 chin .. 1 crown, x = -1..1 across */
  facePoint: (f: number, x: number, lift?: number) => THREE.Vector3;
  /** half width of the head at height f */
  headWidthAt: (f: number) => number;
  /** torso radii at f (0 hip joint .. 1 neck base): [f, rx, rzFront, rzBack] */
  torsoAt: (f: number) => number[];
}

export function buildBodyParts(M: Metrics, spec: CharacterSpec): BodyParts {
  const B = M.body;
  const detail = spec.style.detail;
  const R = M.r;
  const torsoH = M.neckY - M.U;

  // ---------------------------------------------------------------- torso
  const shW = Math.max(R.chestW * 0.9, M.shoulderHalf - R.delt * 0.35);
  const torsoProf = profile([
    [-0.1, R.hipsW * 0.8, R.hipsD * 0.72, R.hipsD * (0.8 + 0.5 * B.butt)],
    [0.03, R.hipsW, R.hipsD * (0.95 + 0.3 * B.belly), R.hipsD * (1.0 + 0.6 * B.butt)],
    [0.16, R.hipsW * 0.97, R.hipsD * (1 + 0.7 * B.belly), R.hipsD * (0.95 + 0.3 * B.butt)],
    [0.38, R.waistW * (1 + 0.25 * B.belly), R.waistD * (1 + 1.5 * B.belly), R.waistD * 0.95],
    [0.62, R.chestW, R.chestD * (1 + 0.35 * B.belly), R.chestD * 0.95],
    [0.76, Math.max(R.chestW * 1.02, shW * 0.95), R.chestD, R.chestD],
    [0.885, shW, R.chestD * 0.8, R.chestD * 0.9],
    [0.96, lerp(shW, R.neck, 0.55), R.neck * 1.3, R.neck * 1.35],
    [1.03, R.neck * 1.15, R.neck * 1.05, R.neck * 1.05],
  ]);
  const fSpine = (M.spineY - M.U) / torsoH;
  const fChest = (M.chestY - M.U) / torsoH;
  const fUpper = (M.upperChestY - M.U) / torsoH;
  const spineJoints = [-1, fSpine, fChest, fUpper, 1.0];
  const spineBones = ['Hips', 'Spine', 'Chest', 'UpperChest', 'Neck'];
  const torsoRings: Ring[] = [];
  const nT = Math.max(7, Math.round(15 * detail));
  for (let i = 0; i <= nT; i++) {
    const f = lerp(-0.1, 1.03, i / nT);
    const [, rx, rzF, rzB] = torsoProf(f);
    const base = chainWeights(f, spineJoints, spineBones, 0.09);
    const shoulderK = sm((f - 0.7) / 0.14) * (1 - sm((f - 0.97) / 0.06));
    const legK = 1 - sm((f + 0.02) / 0.1);
    const w = (cu: number): Weights => {
      const side = sm((Math.abs(cu) - 0.3) / 0.6);
      const out: Weights = [];
      let rest = 1;
      if (shoulderK > 0) {
        const k = shoulderK * side * 0.6;
        out.push([cu > 0 ? 'LeftShoulder' : 'RightShoulder', k]);
        rest -= k;
      }
      if (legK > 0) {
        const k = legK * side * 0.45;
        out.push([cu > 0 ? 'LeftUpperLeg' : 'RightUpperLeg', k]);
        rest -= k;
      }
      for (const [n, x] of base) out.push([n, x * rest]);
      return out;
    };
    const y = M.U + f * torsoH;
    const bust = B.bust * 0.05 * M.b * gauss((f - 0.66) / 0.085);
    const pec = B.muscle * 0.014 * M.b * gauss((f - 0.72) / 0.07);
    torsoRings.push({
      c: V(0, y, 0),
      u: X,
      v: Z,
      ru: rx,
      rv: [rzB, rzF],
      w,
      t: i / nT,
      e: 1.25,
      mod:
        bust + pec > 1e-5
          ? (p, cu, sv) => {
              if (sv <= 0) return;
              const lat = gauss((Math.abs(p.x) - rx * 0.48) / (rx * 0.36));
              p.z += (bust + pec) * lat * sv;
              p.y -= bust * lat * sv * 0.35;
            }
          : undefined,
    });
  }
  const torso: Part = {
    name: 'torso',
    rings: torsoRings,
    domeStart: 0.04 * M.b,
    domeEnd: 0,
    marks: {
      crotch: 0,
      hips: (0.03 + 0.1) / 1.13,
      waist: (0.38 + 0.1) / 1.13,
      chest: (0.66 + 0.1) / 1.13,
      shoulder: (0.885 + 0.1) / 1.13,
      neck: (1.0 + 0.1) / 1.13,
    },
  };

  // ----------------------------------------------------------------- neck
  const neckRings: Ring[] = [];
  const y0 = M.neckY - torsoH * 0.06;
  const y1 = M.headY + M.hh * 0.14;
  const nN = Math.max(3, Math.round(5 * detail));
  for (let i = 0; i <= nN; i++) {
    const k = i / nN;
    const y = lerp(y0, y1, k);
    const s = (y - M.neckY) / Math.max(1e-4, M.headY - M.neckY);
    neckRings.push({
      c: V(0, y, lerp(0, M.headZ * 0.6, k)),
      u: X,
      v: Z,
      ru: R.neck * lerp(1.12, 0.98, sm(k * 2)),
      rv: R.neck * lerp(1.08, 1.0, sm(k * 2)),
      w: chainWeights(s, [-9, 0, 1], ['UpperChest', 'Neck', 'Head'], 0.45),
      t: k,
    });
  }
  const neck: Part = { name: 'neck', rings: neckRings, marks: {} };

  // ----------------------------------------------------------------- head
  const j = B.jaw * (1 + 0.25 * B.weight);
  const jm = (j + 1) / 2;
  const cr = B.cranium;
  const headProf = profile([
    // f, rx, rzFront, rzBack, zc
    [0.0, 0.3 * j, 0.3, 0.12, 0.3 * B.chin],
    [0.07, 0.55 * j, 0.6, 0.36, 0.17 * lerp(1, B.chin, 0.6)],
    [0.2, 0.77 * jm, 0.83, 0.66, 0.07],
    [0.36, 0.91 * lerp(1, jm, 0.4), 0.95, 0.87, 0.02],
    [0.52, 0.98, 0.99, 0.98, 0],
    [0.68, 1.0 * cr, 1.0 * cr, 1.0 * cr, -0.02],
    [0.82, 0.9 * cr, 0.89 * cr, 0.92 * cr, -0.03],
    [0.92, 0.7 * cr, 0.68 * cr, 0.72 * cr, -0.03],
    [0.975, 0.4 * cr, 0.39 * cr, 0.42 * cr, -0.03],
  ]);
  const snoutAt = (f: number) => B.snout * M.hh * 0.42 * gauss((f - 0.27) / 0.15);
  const headRings: Ring[] = [];
  const nH = Math.max(7, Math.round(13 * detail));
  for (let i = 0; i <= nH; i++) {
    const f = lerp(0, 0.975, i / nH);
    const [, rx, rzF, rzB, zc] = headProf(f);
    const sn = snoutAt(f);
    headRings.push({
      c: V(0, M.chinY + f * M.hh, M.headZ + zc * M.headHalfD),
      u: X,
      v: Z,
      ru: rx * M.headHalfW,
      rv: [rzB * M.headHalfD, rzF * M.headHalfD],
      w: [['Head', 1]],
      t: f,
      e: 1.12,
      mod:
        sn > 1e-5
          ? (p, cu, sv) => {
              if (sv <= 0) return;
              const k = sv * sv;
              p.z += sn * k;
              p.x *= 1 - 0.3 * B.snout * k * gauss((f - 0.27) / 0.15);
            }
          : undefined,
    });
  }
  const head: Part = {
    name: 'head',
    rings: headRings,
    domeStart: 0.03 * M.hh * B.chin,
    domeEnd: 0.03 * M.hh * cr,
    marks: {},
  };
  const exH = (2 + 10 * Math.pow(spec.style.squareness, 1.5)) * 1.12;
  const facePoint = (f: number, x: number, lift = 0) => {
    const [, rx, rzF, , zc] = headProf(f);
    const xx = Math.min(0.98, Math.abs(x));
    const z = Math.pow(1 - Math.pow(xx, exH), 1 / exH);
    const k = z; // matches sv^2-ish falloff well enough for placing features
    return V(
      x * rx * M.headHalfW * (1 - 0.3 * B.snout * k * k * gauss((f - 0.27) / 0.15)),
      M.chinY + f * M.hh,
      M.headZ + zc * M.headHalfD + rzF * M.headHalfD * z + snoutAt(f) * k * k + lift,
    );
  };
  const headWidthAt = (f: number) => headProf(f)[1] * M.headHalfW;

  // ----------------------------------------------------------------- arms
  const arm = (s: 1 | -1): Part => {
    const side = s > 0 ? 'Left' : 'Right';
    const La = M.upperArmLen, Lf = M.foreArmLen, Lp = M.palmLen, Lg = M.handLen - M.palmLen;
    const wr = La + Lf;
    const total = wr + M.handLen;
    const hw = M.handW / 2, ht = M.handT / 2;
    const prof = profile([
      // x, r forward, r up, exponent multiplier
      [0, R.delt * 0.96, R.delt, 1],
      [0.18 * La, R.delt, R.delt * 1.03, 1],
      [0.5 * La, R.upperArm, R.upperArm * 1.03, 1],
      [0.86 * La, lerp(R.upperArm, R.elbow, 0.75), lerp(R.upperArm, R.elbow, 0.8), 1],
      [La, R.elbow, R.elbow * 0.96, 1],
      [La + 0.22 * Lf, R.forearm * 1.05, R.forearm, 1],
      [La + 0.62 * Lf, lerp(R.forearm, R.wrist, 0.55), lerp(R.forearm, R.wrist, 0.6), 1],
      [wr, R.wrist * 1.15, R.wrist * 0.82, 1.25],
      [wr + 0.4 * Lp, hw * 0.92, ht * 1.1, 1.9],
      [wr + Lp, hw, ht, 2.1],
      [wr + Lp + 0.5 * Lg, hw * 0.96, ht * 0.9, 2.1],
      [total, hw * 0.82, ht * 0.72, 2],
    ]);
    const xs: number[] = [];
    const nU = Math.max(3, Math.round(6 * detail));
    clustered(nU).forEach((k) => xs.push(k * La));
    clustered(nU).slice(1).forEach((k) => xs.push(La + k * Lf));
    [0.2, 0.45, 0.75, 1].forEach((k) => xs.push(wr + k * Lp));
    [0.25, 0.5, 0.75, 1].forEach((k) => xs.push(wr + Lp + k * Lg));
    const joints = [0, La, wr, wr + Lp, wr + Lp + Lg / 2];
    const bones = ['UpperArm', 'LowerArm', 'Hand', 'Fingers1', 'Fingers2'].map((n) => side + n);
    const rings: Ring[] = xs.map((x) => {
      const [, rf, ru, e] = prof(x);
      const blend = x < La + Lf * 0.5 ? 0.2 * La : x < wr + Lp * 0.5 ? 0.14 * Lf : 0.22 * Lg;
      return {
        c: V(s * (M.shoulderHalf + x), M.shoulderY, 0),
        u: Z,
        v: Y,
        ru: rf,
        rv: ru,
        w: chainWeights(x, joints, bones, blend),
        t: x / total,
        e,
      };
    });
    return {
      name: `arm${side[0]}`,
      rings,
      domeStart: R.delt * 0.9,
      domeEnd: ht * 0.7,
      marks: { elbow: La / total, wrist: wr / total, knuckle: (wr + Lp) / total },
    };
  };
  const thumb = (s: 1 | -1): Part => {
    const side = s > 0 ? 'Left' : 'Right';
    const base = V(s * (M.shoulderHalf + M.armLen + M.palmLen * 0.3), M.shoulderY - M.handT * 0.2, M.handW * 0.36);
    const dir = V(s * 0.62, -0.12, 0.78).normalize();
    const len = M.handLen * 0.4;
    const u = new THREE.Vector3().crossVectors(Y, dir).normalize();
    const v = new THREE.Vector3().crossVectors(dir, u).normalize();
    const r = M.handT * 0.58;
    const rings: Ring[] = [0, 0.35, 0.7, 1].map((k) => ({
      c: base.clone().addScaledVector(dir, k * len),
      u,
      v,
      ru: r * lerp(1.05, 0.8, k),
      rv: r * lerp(1.0, 0.75, k),
      w: k === 0 ? [[`${side}Hand`, 0.5], [`${side}Thumb`, 0.5]] : [[`${side}Thumb`, 1]],
      t: k,
      e: 1.3,
    }));
    return { name: `thumb${side[0]}`, rings, domeStart: 0, domeEnd: r * 0.7, marks: {} };
  };

  // ----------------------------------------------------------------- legs
  const leg = (s: 1 | -1): Part => {
    const side = s > 0 ? 'Left' : 'Right';
    const Lt = M.thighLen, Ls = M.shinLen;
    const total = Lt + Ls;
    const tt = R.thighTop, th = R.thigh, kn = R.knee, ca = R.calf, an = R.ankle;
    const prof = profile([
      // s, rx, rz front, rz back
      [0, tt, tt, tt * (1.05 + 0.25 * B.butt)],
      [0.25 * Lt, tt * 0.98, tt, tt * 1.03],
      [0.6 * Lt, th * 0.93, th * 0.96, th * 0.93],
      [0.9 * Lt, kn * 1.06, kn * 1.1, kn],
      [Lt, kn, kn * 1.06, kn * 0.98],
      [Lt + 0.12 * Ls, kn * 0.96, kn * 0.95, lerp(kn, ca * 1.1, 0.5)],
      [Lt + 0.3 * Ls, ca * 0.96, ca * 0.86, ca * 1.2],
      [Lt + 0.66 * Ls, lerp(ca, an, 0.62), lerp(ca, an, 0.7), lerp(ca, an, 0.55)],
      [total, an, an * 1.05, an * 1.1],
    ]);
    const ys: number[] = [];
    const nL = Math.max(3, Math.round(7 * detail));
    clustered(nL).forEach((k) => ys.push(k * Lt));
    clustered(nL).slice(1).forEach((k) => ys.push(Lt + k * Ls));
    const joints = [-9, 0, Lt, total];
    const bones = ['Hips', `${side}UpperLeg`, `${side}LowerLeg`, `${side}Foot`];
    const rings: Ring[] = ys.map((d) => {
      const [, rx, rzF, rzB] = prof(d);
      return {
        c: V(s * M.hipHalf, M.U - d, 0),
        u: X,
        v: Z,
        ru: rx,
        rv: [rzB, rzF],
        w: chainWeights(d, joints, bones, d < Lt * 0.5 ? 0.14 * Lt : 0.2 * Lt),
        t: d / total,
      };
    });
    return {
      name: `leg${side[0]}`,
      rings,
      domeStart: tt * 0.85,
      domeEnd: an * 0.4,
      marks: { knee: Lt / total, ankle: 1 },
    };
  };

  const foot = (s: 1 | -1): Part => {
    const side = s > 0 ? 'Left' : 'Right';
    const L = M.footLen, W = M.footW, aH = M.ankleH;
    const prof = profile([
      // q, half width, top height
      [0, 0.6 * W, 0.8 * aH],
      [0.14, 0.82 * W, 1.22 * aH],
      [0.27, 0.9 * W, 1.32 * aH],
      [0.5, 1.0 * W, 0.92 * aH],
      [0.75, 1.06 * W, 0.66 * aH],
      [0.92, 0.94 * W, 0.56 * aH],
      [1, 0.72 * W, 0.48 * aH],
    ]);
    const n = Math.max(5, Math.round(8 * detail));
    const qBall = (M.heelZ + M.ballZ) / L;
    const rings: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n;
      const [, hw, top] = prof(q);
      rings.push({
        c: V(s * M.hipHalf, top / 2, -M.heelZ + q * L),
        u: X,
        v: Y,
        ru: hw,
        rv: top / 2,
        w: chainWeights(q, [-9, qBall], [`${side}Foot`, `${side}Toes`], 0.12),
        t: q,
        e: 1.6,
      });
    }
    return { name: `foot${side[0]}`, rings, domeStart: W * 0.22, domeEnd: W * 0.32, marks: { ball: qBall } };
  };

  // ----------------------------------------------------------------- tail
  let tail: Part | undefined;
  if (M.hasTail) {
    const kind = spec.features.tail;
    const dir = V(0, -0.32, -1).normalize();
    const start = V(0, M.U + M.b * 0.03, -R.hipsD * 0.75);
    const u = X;
    const v = new THREE.Vector3().crossVectors(dir, u).normalize();
    const n = Math.max(6, Math.round(12 * detail));
    const seg = M.tailLen / TAIL_BONES.length;
    const joints = [-9, ...TAIL_BONES.map((_, i) => i * seg)];
    const bones = ['Hips', ...TAIL_BONES];
    const rings: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      let r = M.tailR;
      if (kind === 'thin') r *= lerp(1, 0.55, k);
      else if (kind === 'thick') r *= lerp(2.6, 0.25, Math.pow(k, 0.8));
      else r *= lerp(1.2, 2.6, sm(k * 1.6)) * (1 - 0.45 * sm((k - 0.7) / 0.3));
      rings.push({
        c: start.clone().addScaledVector(dir, (k - 0.08) * M.tailLen),
        u,
        v,
        ru: r,
        rv: r,
        w: chainWeights(k * M.tailLen, joints, bones, seg * 0.45),
        t: k,
      });
    }
    tail = { name: 'tail', rings, domeStart: 0, domeEnd: rings[n].ru as number, marks: {} };
  }

  return {
    torso,
    neck,
    head,
    armL: arm(1),
    armR: arm(-1),
    thumbL: thumb(1),
    thumbR: thumb(-1),
    legL: leg(1),
    legR: leg(-1),
    footL: foot(1),
    footR: foot(-1),
    tail,
    facePoint,
    headWidthAt,
    torsoAt: torsoProf,
  };
}

/** Darken / lighten a colour in a perceptually-OK way. */
export function shade(c: THREE.Color, k: number): THREE.Color {
  const out = c.clone();
  if (k < 0) out.multiplyScalar(1 + k);
  else out.lerp(new THREE.Color(1, 1, 1), k);
  return out;
}

export function styleExponent(spec: CharacterSpec) {
  return 2 + 10 * Math.pow(spec.style.squareness, 1.5);
}

const even = (n: number) => Math.max(4, Math.round(n / 2) * 2);
/** Radial segment count used for a body part — garments must match it. */
export function partSegments(spec: CharacterSpec, part: string): number {
  const seg = spec.style.segments;
  if (part === 'torso' || part === 'head') return Math.max(4, seg);
  if (part.startsWith('thumb')) return even(seg * 0.4);
  return even(seg * 0.75);
}

/** Skin: all body parts + face + ears + horns + tusks. */
export function buildBodyMesh(mb: MeshBuilder, P: BodyParts, M: Metrics, spec: CharacterSpec) {
  const B = M.body;
  const seg = spec.style.segments;
  const skin = new THREE.Color(spec.colors.skin);
  const skin2 = new THREE.Color(spec.colors.skin2);
  const exponent = styleExponent(spec);
  const domeSteps = Math.max(1, Math.round(3 * spec.style.detail * Math.min(1, seg / 10)));
  const opt = (segments: number) => ({ segments: Math.max(4, segments), exponent, color: skin, domeSteps });
  const small = Math.max(4, Math.round(seg * 0.6 / 2) * 2);

  for (const part of [P.torso, P.neck, P.head, P.armL, P.armR, P.legL, P.legR, P.footL, P.footR, P.thumbL, P.thumbR]) {
    mb.tube(part, opt(partSegments(spec, part.name)));
  }
  if (P.tail) {
    const tipColor = spec.features.tail === 'fluffy' ? skin2 : skin;
    P.tail.rings.forEach((r) => (r.color = r.t > 0.72 ? tipColor : skin));
    mb.tube(P.tail, opt(small));
  }

  // ------------------------------------------------------------- face
  const hh = M.hh;
  const head: Weights = [['Head', 1]];
  const dark = new THREE.Color('#1b1512');
  const white = new THREE.Color('#f4f1ea');
  const eyeCol = new THREE.Color(spec.colors.eyes);
  const mouthCol = new THREE.Color(spec.colors.mouth);
  const hairCol = new THREE.Color(spec.colors.hair);
  const face = spec.style.face;
  const fEye = 0.515 * B.eyeHeight;
  const ex = 0.41 * B.eyeSpacing;
  const er = 0.058 * hh * B.eyeSize;
  const fs = Math.max(6, Math.round(seg * 0.5));
  const sn = B.snout;

  if (face === 'full' || face === 'dots') {
    for (const s of [1, -1]) {
      const c = P.facePoint(fEye, s * ex);
      const yaw = new THREE.Quaternion().setFromAxisAngle(Y, s * 0.28);
      if (face === 'full') {
        mb.ellipsoid(c.clone().add(V(0, 0, -er * 0.45)), V(er * 1.25, er, er * 0.75), 'Head', white, fs, yaw);
        const fwd = V(0, 0, 1).applyQuaternion(yaw);
        mb.ellipsoid(c.clone().addScaledVector(fwd, er * 0.1), V(er * 0.62, er * 0.66, er * 0.3), 'Head', eyeCol, fs, yaw);
        mb.ellipsoid(c.clone().addScaledVector(fwd, er * 0.27), V(er * 0.32, er * 0.34, er * 0.18), 'Head', dark, fs, yaw);
      } else {
        mb.ellipsoid(c.clone().add(V(0, 0, -er * 0.25)), V(er * 0.62, er * 0.85, er * 0.5), 'Head', dark, fs, yaw);
      }
    }
  } else if (face === 'visor') {
    const pts: THREE.Vector3[] = [];
    for (let i = -6; i <= 6; i++) pts.push(P.facePoint(fEye, (i / 6) * 0.78, -er * 0.3));
    mb.curve(pts, [[er * 1.0, er * 1.1]], head, eyeCol, 6, { up: Y });
  }

  if (face === 'full') {
    // brows
    if (B.browSize > 0.05) {
      const browCol = shade(hairCol, -0.25);
      for (const s of [1, -1]) {
        const pts = [0.5, 0.9, 1.3, 1.65].map((k, i) =>
          P.facePoint(fEye + (0.085 + [0.0, 0.012, 0.01, -0.004][i]) * B.eyeSize ** 0.5, s * ex * k, hh * 0.004),
        );
        mb.curve(pts, [[hh * 0.012 * B.browSize, hh * 0.016 * B.browSize]], head, browCol, 4, { up: Y });
      }
    }
    // mouth
    const mw = 0.3 * B.mouthWidth * (1 - 0.3 * sn);
    const mpts: THREE.Vector3[] = [];
    for (let i = -4; i <= 4; i++) {
      const x = (i / 4) * mw;
      const p = P.facePoint(0.2 + 0.035 * (x / mw) ** 2, x, -hh * 0.004);
      mpts.push(p);
    }
    mb.curve(mpts, [[hh * 0.012, hh * 0.011]], head, mouthCol, 4, { up: Y });
  }
  // nose
  if (B.noseSize > 0.05 && face !== 'visor' && face !== 'none') {
    const ns = B.noseSize;
    if (sn > 0.3) {
      const c = P.facePoint(0.33, 0, -hh * 0.01);
      mb.ellipsoid(c, V(hh * 0.05 * ns, hh * 0.035 * ns, hh * 0.035 * ns), 'Head', dark, fs);
    } else if (face === 'full') {
      const c = P.facePoint(0.36, 0, -hh * 0.03 * ns);
      mb.ellipsoid(
        c,
        V(hh * 0.042 * ns, hh * 0.075 * ns, hh * 0.062 * ns),
        'Head',
        shade(skin, -0.06),
        fs,
        new THREE.Quaternion().setFromAxisAngle(X, -0.35),
      );
    }
  }
  // tusks
  if (B.tusks > 0.05) {
    for (const s of [1, -1]) {
      const base = P.facePoint(0.19, s * 0.3 * B.mouthWidth, -hh * 0.01);
      const tip = base.clone().add(V(s * hh * 0.02, hh * 0.13 * B.tusks, hh * 0.03));
      const mid = base.clone().lerp(tip, 0.5).add(V(0, 0, hh * 0.02 * B.tusks));
      const r = hh * 0.022 * (0.6 + 0.6 * B.tusks);
      mb.curve([base, mid, tip], [r, r * 0.7, r * 0.2], head, white, 5, { up: X });
    }
  }

  // ------------------------------------------------------------- ears
  const ears = spec.features.ears;
  const es = B.earSize;
  const earInner = shade(skin, -0.22);
  if (ears !== 'none') {
    for (const s of [1, -1]) {
      if (ears === 'cat') {
        const base = V(s * P.headWidthAt(0.86) * 0.62, M.chinY + 0.86 * hh, M.headZ - M.headHalfD * 0.05);
        const tip = base.clone().add(V(s * hh * 0.07 * es, hh * 0.3 * es, 0));
        mb.curve([base, base.clone().lerp(tip, 0.5), tip], [[hh * 0.13 * es, hh * 0.05 * es], [hh * 0.08 * es, hh * 0.035 * es], [hh * 0.01, hh * 0.008]], head, skin, 6, { up: Z });
        const ib = base.clone().add(V(0, hh * 0.03, hh * 0.028 * es));
        const it = tip.clone().add(V(0, -hh * 0.06 * es, hh * 0.012 * es));
        mb.curve([ib, ib.clone().lerp(it, 0.5), it], [[hh * 0.085 * es, hh * 0.03 * es], [hh * 0.05 * es, hh * 0.02 * es], [hh * 0.006, hh * 0.005]], head, earInner, 5, { up: Z });
        continue;
      }
      const fE = 0.47;
      const c = V(s * P.headWidthAt(fE) * 0.97, M.chinY + fE * hh, M.headZ - M.headHalfD * 0.08);
      const q = new THREE.Quaternion().setFromAxisAngle(Y, -s * 0.45);
      if (ears === 'round' || ears === 'pointed') {
        mb.ellipsoid(c, V(hh * 0.035 * es, hh * 0.085 * es, hh * 0.055 * es), 'Head', skin, fs, q);
      }
      if (ears === 'pointed') {
        const tip = c.clone().add(V(s * hh * 0.07 * es, hh * 0.2 * es, -hh * 0.1 * es));
        mb.curve([c, c.clone().lerp(tip, 0.5), tip], [[hh * 0.05 * es, hh * 0.022 * es], [hh * 0.032 * es, hh * 0.016 * es], [hh * 0.006, hh * 0.005]], head, skin, 5, { up: Z });
      }
      if (ears === 'long') {
        const tip = c.clone().add(V(s * hh * 0.42 * es, hh * 0.1 * es, -hh * 0.12 * es));
        const mid = c.clone().lerp(tip, 0.45).add(V(0, hh * 0.03 * es, 0));
        mb.curve([c, mid, tip], [[hh * 0.07 * es, hh * 0.025 * es], [hh * 0.055 * es, hh * 0.018 * es], [hh * 0.008, hh * 0.005]], head, skin, 6, { up: Y });
      }
      if (ears === 'fin') {
        const tip = c.clone().add(V(s * hh * 0.25 * es, hh * 0.18 * es, -hh * 0.2 * es));
        mb.curve([c, c.clone().lerp(tip, 0.5), tip], [[hh * 0.16 * es, hh * 0.015], [hh * 0.12 * es, hh * 0.012], [hh * 0.02, hh * 0.006]], head, skin2, 6, { up: Y });
      }
    }
  }

  // ------------------------------------------------------------ horns
  const horns = spec.features.horns;
  const hs = B.hornSize;
  if (horns !== 'none') {
    const top = (f: number, x: number) => {
      const w = P.headWidthAt(f);
      return V(x * w, M.chinY + f * hh, M.headZ);
    };
    if (horns === 'spikes') {
      for (let i = 0; i < 5; i++) {
        const a = lerp(-0.25, 1.25, i / 4);
        const base = V(0, M.chinY + hh * (0.62 + 0.36 * Math.cos(a)), M.headZ - M.headHalfD * 0.95 * Math.sin(a) * B.cranium);
        const n = V(0, Math.cos(a), -Math.sin(a));
        const tip = base.clone().addScaledVector(n, hh * 0.2 * hs * (1 - 0.12 * Math.abs(i - 1.5)));
        base.addScaledVector(n, -hh * 0.05);
        mb.curve([base, tip], [[hh * 0.03 * hs, hh * 0.075 * hs], [hh * 0.004, hh * 0.006]], head, skin2, 4, { up: X });
      }
    } else {
      for (const s of [1, -1]) {
        if (horns === 'nubs') {
          const base = top(0.86, s * 0.55).add(V(0, 0, M.headHalfD * 0.35));
          const tip = base.clone().add(V(s * hh * 0.03, hh * 0.14 * hs, hh * 0.03));
          mb.curve([base, tip], [hh * 0.045 * hs, hh * 0.006], head, skin2, 6);
        } else if (horns === 'curved') {
          const base = top(0.84, s * 0.62).add(V(0, 0, M.headHalfD * 0.15));
          const pts: THREE.Vector3[] = [];
          const rad: number[] = [];
          for (let i = 0; i <= 6; i++) {
            const k = i / 6;
            pts.push(base.clone().add(V(s * hh * 0.22 * hs * Math.sin(k * 1.9), hh * 0.42 * hs * k, hh * 0.2 * hs * k * k)));
            rad.push(hh * 0.055 * hs * (1 - k * 0.92));
          }
          mb.curve(pts, rad, head, skin2, 6);
        } else if (horns === 'ram') {
          const base = top(0.74, s * 0.8).add(V(0, 0, -M.headHalfD * 0.1));
          const pts: THREE.Vector3[] = [];
          const rad: number[] = [];
          const R0 = hh * 0.2 * hs;
          for (let i = 0; i <= 10; i++) {
            const k = i / 10;
            const a = k * Math.PI * 1.55;
            const rr = R0 * (1 - 0.35 * k);
            pts.push(base.clone().add(V(s * (hh * 0.04 + k * hh * 0.16 * hs), -R0 + Math.cos(a) * rr + hh * 0.02, -Math.sin(a) * rr)));
            rad.push(hh * 0.07 * hs * (1 - k * 0.88));
          }
          mb.curve(pts, rad, head, skin2, 6, { up: X });
        } else if (horns === 'antenna') {
          const base = top(0.9, s * 0.45);
          const tip = base.clone().add(V(s * hh * 0.12, hh * 0.38 * hs, hh * 0.08));
          mb.curve([base, base.clone().lerp(tip, 0.5).add(V(0, hh * 0.03, -hh * 0.03)), tip], [hh * 0.012], head, skin2, 4);
          mb.ellipsoid(tip, V(hh * 0.035, hh * 0.035, hh * 0.035), 'Head', new THREE.Color(spec.colors.eyes), 6);
        }
      }
    }
  }
}
