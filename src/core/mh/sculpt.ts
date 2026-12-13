/**
 * The "sculpted" body engine: a real, welded, anatomically modelled mesh
 * (the CC0 MakeHuman base mesh) driven by the same CharacterSpec sliders as
 * the primitive loft engine.
 *
 * Pipeline (all on plain Float32Arrays, ~19k vertices, a few ms):
 *
 *   1. MORPH       pos = base + Σ weight · target        (see morphs.ts)
 *   2. T-POSE      MakeHuman's rest pose is a relaxed A-pose with splayed
 *                  legs. We re-pose it with its own skin weights into the
 *                  strict T-pose the rest of the code base assumes (limbs
 *                  axis-aligned, palms down, identity bone rotations).
 *   3. PROPORTIONS per-bone, axis-aligned scaling blended with the skin
 *                  weights: limb lengths and girths, head / hand / foot size,
 *                  shoulder width ... no slider has a hard limit.
 *   4. FIT         uniform scale to the requested height, feet on the floor.
 *   5. MEASURE     joints + Metrics are read back from the result, so the
 *                  skeleton, the animation rig, slots and garments always
 *                  match the body.
 *
 * Helper geometry that comes with the base mesh (tights, skirt, hair cap,
 * eye sockets) goes through exactly the same pipeline, which is what lets
 * garments follow every body shape.
 */
import * as THREE from 'three';
import type { CharacterSpec } from '../spec';
import type { BoneDef, Metrics } from '../skeleton';
import { TAIL_BONES } from '../skeleton';
import type { MHData } from './data';
import { morphWeights, morphParams } from './morphs';

export const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'] as const;
export const PHALANGES = ['Proximal', 'Intermediate', 'Distal'] as const;
const SIDES = [['Left', 1, 'L'], ['Right', -1, 'R']] as const;

/** our bone -> parent */
function boneParents(): Record<string, string | null> {
  const P: Record<string, string | null> = {
    Root: null, Hips: 'Root', Spine: 'Hips', Chest: 'Spine', UpperChest: 'Chest', Neck: 'UpperChest', Head: 'Neck',
  };
  for (const [S] of SIDES) {
    P[`${S}Shoulder`] = 'UpperChest';
    P[`${S}UpperArm`] = `${S}Shoulder`;
    P[`${S}LowerArm`] = `${S}UpperArm`;
    P[`${S}Hand`] = `${S}LowerArm`;
    for (const f of FINGERS) {
      P[`${S}${f}Proximal`] = `${S}Hand`;
      P[`${S}${f}Intermediate`] = `${S}${f}Proximal`;
      P[`${S}${f}Distal`] = `${S}${f}Intermediate`;
    }
    P[`${S}UpperLeg`] = 'Hips';
    P[`${S}LowerLeg`] = `${S}UpperLeg`;
    P[`${S}Foot`] = `${S}LowerLeg`;
    P[`${S}Toes`] = `${S}Foot`;
  }
  return P;
}
const PARENT = boneParents();

/** our bone -> the MakeHuman joint(s) whose head marks its pivot */
function jointSource(bone: string): string[] {
  const m = /^(Left|Right)(.*)$/.exec(bone);
  if (!m) {
    return [{ Hips: 'spine05', Spine: 'spine04', Chest: 'spine03', UpperChest: 'spine02', Neck: 'neck01', Head: 'head' }[bone]!];
  }
  const s = m[1] === 'Left' ? '.L' : '.R';
  const simple: Record<string, string> = {
    Shoulder: 'clavicle', UpperArm: 'upperarm01', LowerArm: 'lowerarm01', Hand: 'wrist',
    UpperLeg: 'upperleg01', LowerLeg: 'lowerleg01', Foot: 'foot',
  };
  if (simple[m[2]]) return [simple[m[2]] + s];
  if (m[2] === 'Toes') return [1, 2, 3, 4, 5].map((i) => `toe${i}-1${s}`);
  const f = /^(Thumb|Index|Middle|Ring|Little)(Proximal|Intermediate|Distal)$/.exec(m[2])!;
  return [`finger${FINGERS.indexOf(f[1] as any) + 1}-${PHALANGES.indexOf(f[2] as any) + 1}${s}`];
}

export interface Sculpt {
  data: MHData;
  /** final vertex positions (every base-mesh vertex, helpers included) */
  pos: Float32Array;
  /** final joint positions by bone name, plus `<Side><Finger>Tip` and `HeadTop` */
  joints: Record<string, THREE.Vector3>;
  defs: BoneDef[];
  metrics: Metrics;
  /** per-finger-bone curl axis (character space, T-pose) and degrees at full grip */
  fingers: Record<'Left' | 'Right', { name: string; axis: THREE.Vector3; deg: number }[]>;
}

const BODY_VERTS = 13380; // the skin itself; helper geometry lives above this index

export function sculptBody(spec: CharacterSpec, data: MHData): Sculpt {
  const B = spec.body;
  const n = data.vertexCount;
  const pos = new Float32Array(data.pos);
  morphParams(data); // registers the signed sculpt sliders

  // ------------------------------------------------------------ 1. morph
  for (const [name, w] of Object.entries(morphWeights(spec))) {
    const t = data.targets[name];
    if (!t || Math.abs(w) < 1e-4) continue;
    const [start, count, scale] = t;
    const k = w * scale;
    for (let e = start; e < start + count; e++) {
      const v = data.targetIndex[e] * 3;
      pos[v] += data.targetDelta[e * 3] * k;
      pos[v + 1] += data.targetDelta[e * 3 + 1] * k;
      pos[v + 2] += data.targetDelta[e * 3 + 2] * k;
    }
  }

  const centroid = (list: number[]) => {
    const c = new THREE.Vector3();
    for (const i of list) c.x += pos[i * 3], c.y += pos[i * 3 + 1], c.z += pos[i * 3 + 2];
    return c.multiplyScalar(1 / list.length);
  };
  // joints: bone pivots + a few landmarks, each owned by a bone
  let J: Record<string, THREE.Vector3> = {};
  const owner: Record<string, string> = {};
  for (const b of data.bones) {
    if (b === 'Root') continue;
    const c = new THREE.Vector3();
    const src = jointSource(b);
    for (const s of src) c.add(centroid(data.joints[s].head));
    J[b] = c.multiplyScalar(1 / src.length);
    owner[b] = b;
  }
  J.Root = new THREE.Vector3();
  owner.Root = 'Root';
  J.HeadTop = centroid(data.joints.head.tail);
  owner.HeadTop = 'Head';
  for (const [S, , k] of SIDES) {
    FINGERS.forEach((f, i) => {
      J[`${S}${f}Tip`] = centroid(data.joints[`finger${i + 1}-3.${k}`].tail);
      owner[`${S}${f}Tip`] = `${S}${f}Distal`;
    });
  }
  for (const k of ['Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Head', 'HeadTop']) J[k].x = 0;

  /**
   * Apply one affine transform per bone, blended by the skin weights.
   * `linear[b]` maps offsets from the bone's old pivot; `nextJ[b]` is its new pivot.
   */
  const applyBones = (linear: Record<string, THREE.Matrix3>, nextJ: Record<string, THREE.Vector3>) => {
    const nb = data.bones.length;
    const m = new Float32Array(nb * 12);
    data.bones.forEach((b, i) => {
      const L = linear[b].elements; // column-major
      const o = J[b], t = nextJ[b];
      m.set([L[0], L[3], L[6], L[1], L[4], L[7], L[2], L[5], L[8]], i * 12);
      // translation = t - L·o
      m[i * 12 + 9] = t.x - (L[0] * o.x + L[3] * o.y + L[6] * o.z);
      m[i * 12 + 10] = t.y - (L[1] * o.x + L[4] * o.y + L[7] * o.z);
      m[i * 12 + 11] = t.z - (L[2] * o.x + L[5] * o.y + L[8] * o.z);
    });
    for (let v = 0; v < n; v++) {
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      let ox = 0, oy = 0, oz = 0;
      for (let k = 0; k < 4; k++) {
        const w = data.skinWeight[v * 4 + k] / 255;
        if (w === 0) continue;
        const o = data.skinIndex[v * 4 + k] * 12;
        ox += w * (m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 9]);
        oy += w * (m[o + 3] * x + m[o + 4] * y + m[o + 5] * z + m[o + 10]);
        oz += w * (m[o + 6] * x + m[o + 7] * y + m[o + 8] * z + m[o + 11]);
      }
      pos[v * 3] = ox, pos[v * 3 + 1] = oy, pos[v * 3 + 2] = oz;
    }
    // landmarks ride rigidly on their bone
    const out: Record<string, THREE.Vector3> = {};
    for (const k of Object.keys(J)) {
      const b = owner[k];
      out[k] = k === b ? nextJ[b].clone() : J[k].clone().sub(J[b]).applyMatrix3(linear[b]).add(nextJ[b]);
    }
    J = out;
  };

  // ----------------------------------------------------------- 2. T-pose
  {
    const G: Record<string, THREE.Quaternion> = {};
    const next: Record<string, THREE.Vector3> = {};
    const aim = (from: THREE.Vector3, to: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to);
    const place = (b: string) => {
      const p = PARENT[b]!;
      next[b] = J[b].clone().sub(J[p]).applyQuaternion(G[p]).add(next[p]);
    };
    for (const b of ['Root', 'Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Head']) {
      G[b] = new THREE.Quaternion();
      next[b] = J[b].clone();
    }
    for (const [S, s] of SIDES) {
      const N = (b: string) => `${S}${b}`;
      const X = new THREE.Vector3(s, 0, 0);
      const DOWN = new THREE.Vector3(0, -1, 0);
      // arm: straight out along ±X
      G[N('Shoulder')] = new THREE.Quaternion();
      place(N('Shoulder'));
      place(N('UpperArm'));
      G[N('UpperArm')] = aim(J[N('LowerArm')].clone().sub(J[N('UpperArm')]), X);
      place(N('LowerArm'));
      const fore = J[N('Hand')].clone().sub(J[N('LowerArm')]).applyQuaternion(G[N('UpperArm')]);
      G[N('LowerArm')] = aim(fore, X).multiply(G[N('UpperArm')]);
      place(N('Hand'));
      // hand: fingers along ±X, thumb side forward, palm down
      const hx = J[N('MiddleProximal')].clone().sub(J[N('Hand')]).normalize().multiplyScalar(s);
      const side = J[N('IndexProximal')].clone().sub(J[N('LittleProximal')]);
      const hy = new THREE.Vector3().crossVectors(side, hx).normalize();
      const hz = new THREE.Vector3().crossVectors(hx, hy);
      G[N('Hand')] = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, hz)).invert();
      for (const f of FINGERS) for (const ph of PHALANGES) {
        place(N(f + ph));
        G[N(f + ph)] = G[N('Hand')];
      }
      // leg: straight down, foot pointing forward and flat
      place(N('UpperLeg'));
      G[N('UpperLeg')] = aim(J[N('LowerLeg')].clone().sub(J[N('UpperLeg')]), DOWN);
      place(N('LowerLeg'));
      const shin = J[N('Foot')].clone().sub(J[N('LowerLeg')]).applyQuaternion(G[N('UpperLeg')]);
      G[N('LowerLeg')] = aim(shin, DOWN).multiply(G[N('UpperLeg')]);
      place(N('Foot'));
      const toe = J[N('Toes')].clone().sub(J[N('Foot')]);
      G[N('Foot')] = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(toe.x, toe.z));
      place(N('Toes'));
      G[N('Toes')] = G[N('Foot')];
    }
    const linear: Record<string, THREE.Matrix3> = {};
    for (const b of data.bones) linear[b] = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(G[b]));
    applyBones(linear, next);
  }

  // ------------------------------------------------------ 3. proportions
  {
    const g = B.bulk;
    const S: Record<string, [number, number, number]> = {};
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    S.Hips = [B.hips * g, 1, g * (0.6 + 0.4 * B.hips)];
    S.Spine = [B.waist * g, B.torsoLength, B.waist * g];
    S.Chest = [mix(B.waist, B.chestSize, 0.6) * g, B.torsoLength, mix(B.waist, B.chestDepth, 0.6) * g];
    S.UpperChest = [B.chestSize * g, B.torsoLength, B.chestDepth * g];
    const nk = B.neckThickness * Math.sqrt(g);
    S.Neck = [nk, B.neckLength, nk];
    S.Head = [B.headSize * B.headWidth, B.headSize, B.headSize * B.headDepth];
    const sh = B.shoulderWidth * (1 + 0.5 * (B.chestSize * g - 1));
    for (const [side] of SIDES) {
      const N = (b: string) => `${side}${b}`;
      S[N('Shoulder')] = [sh, 1, mix(1, B.chestDepth * g, 0.5)];
      S[N('UpperArm')] = [B.armLength, B.upperArm * g, B.upperArm * g];
      S[N('LowerArm')] = [B.armLength, B.forearm * g, B.forearm * g];
      const hs = B.handSize;
      S[N('Hand')] = [hs, hs, hs];
      for (const f of FINGERS) for (const ph of PHALANGES) S[N(f + ph)] = [hs, hs, hs];
      S[N('UpperLeg')] = [B.thigh * g, B.legLength, B.thigh * g];
      S[N('LowerLeg')] = [B.calf * g, B.legLength, B.calf * g];
      S[N('Foot')] = [B.footSize, B.footSize, B.footSize];
      S[N('Toes')] = [B.footSize, B.footSize, B.footSize];
    }
    S.Root = [1, 1, 1];
    const linear: Record<string, THREE.Matrix3> = {};
    const next: Record<string, THREE.Vector3> = {};
    for (const b of data.bones) {
      const s = S[b];
      linear[b] = new THREE.Matrix3().set(s[0], 0, 0, 0, s[1], 0, 0, 0, s[2]);
      const p = PARENT[b];
      next[b] = p ? J[b].clone().sub(J[p]).applyMatrix3(linear[p]).add(next[p]) : J[b].clone();
    }
    applyBones(linear, next);
  }

  // ------------------------------------------------------------- 4. fit
  {
    let minY = Infinity, maxY = -Infinity;
    for (let v = 0; v < BODY_VERTS; v++) {
      const y = pos[v * 3 + 1];
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const k = B.height / (maxY - minY);
    const oz = (J.LeftUpperLeg.z + J.RightUpperLeg.z) / 2;
    for (let v = 0; v < n; v++) {
      pos[v * 3] *= k;
      pos[v * 3 + 1] = (pos[v * 3 + 1] - minY) * k;
      pos[v * 3 + 2] = (pos[v * 3 + 2] - oz) * k;
    }
    for (const key of Object.keys(J)) {
      const p = J[key];
      p.set(p.x * k, (p.y - minY) * k, (p.z - oz) * k);
    }
    J.Root.set(0, 0, 0);
  }

  // --------------------------------------------------------- 5. measure
  const metrics = measure(spec, data, pos, J);
  const defs: BoneDef[] = data.bones.map((name) => ({ name, parent: PARENT[name], pos: J[name].clone() }));
  if (metrics.hasTail) {
    const dir = new THREE.Vector3(0, -0.32, -1).normalize();
    const start = new THREE.Vector3(0, metrics.U + metrics.b * 0.03, -metrics.r.hipsD * 0.75);
    const seg = metrics.tailLen / TAIL_BONES.length;
    TAIL_BONES.forEach((name, i) => {
      defs.push({ name, parent: i === 0 ? 'Hips' : TAIL_BONES[i - 1], pos: start.clone().addScaledVector(dir, seg * i) });
    });
  }

  // finger curl axes: fingers roll towards the palm, the thumb across it
  const fingers = { Left: [], Right: [] } as Sculpt['fingers'];
  const palmNormal = new THREE.Vector3(0, -1, 0);
  for (const [S] of SIDES) {
    for (const f of FINGERS) {
      const tip = J[`${S}${f}Tip`];
      const dir = tip.clone().sub(J[`${S}${f}Proximal`]).normalize();
      let axis: THREE.Vector3;
      if (f === 'Thumb') {
        const across = J[`${S}LittleProximal`].clone().sub(J[`${S}ThumbIntermediate`]).normalize().add(new THREE.Vector3(0, -0.6, 0));
        axis = new THREE.Vector3().crossVectors(dir, across).normalize();
      } else {
        axis = new THREE.Vector3().crossVectors(dir, palmNormal).normalize();
      }
      const degs = f === 'Thumb' ? [22, 28, 45] : [72, 88, 62];
      PHALANGES.forEach((ph, i) => fingers[S].push({ name: `${S}${f}${ph}`, axis, deg: degs[i] }));
    }
  }

  return { data, pos, joints: J, defs, metrics, fingers };
}

/** Read the classic Metrics back from the finished mesh. */
function measure(spec: CharacterSpec, data: MHData, pos: Float32Array, J: Record<string, THREE.Vector3>): Metrics {
  const B = spec.body;
  const bi = Object.fromEntries(data.bones.map((b, i) => [b, i]));
  /** summed weight of a vertex on a set of bones */
  const weightOn = (v: number, set: Set<number>) => {
    let w = 0;
    for (let k = 0; k < 4; k++) if (set.has(data.skinIndex[v * 4 + k])) w += data.skinWeight[v * 4 + k];
    return w / 255;
  };
  const bones = (...names: string[]) => new Set(names.map((nm) => bi[nm]));
  /** bounding box of skin vertices that pass a filter */
  const box = (set: Set<number>, min: number, pass?: (x: number, y: number, z: number) => boolean) => {
    const bb = new THREE.Box3();
    const p = new THREE.Vector3();
    for (let v = 0; v < BODY_VERTS; v++) {
      if (weightOn(v, set) < min) continue;
      p.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      if (pass && !pass(p.x, p.y, p.z)) continue;
      bb.expandByPoint(p);
    }
    return bb;
  };
  /** mean distance from a limb axis inside a thin slab */
  const radius = (set: Set<number>, axis: 'x' | 'y', at: number, c: THREE.Vector3, slab: number) => {
    let sum = 0, cnt = 0;
    for (let v = 0; v < BODY_VERTS; v++) {
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      if (Math.abs((axis === 'x' ? x : y) - at) > slab) continue;
      if (weightOn(v, set) < 0.5) continue;
      sum += axis === 'x' ? Math.hypot(y - c.y, z - c.z) : Math.hypot(x - c.x, z - c.z);
      cnt++;
    }
    return cnt ? sum / cnt : 0.03;
  };

  const H = B.height;
  const b = H / (0.53 * B.legLength + 0.3 * B.torsoLength + 0.04 * B.neckLength + 0.13 * B.headSize);
  const slab = 0.012 * b;
  const hip = J.LeftUpperLeg, knee = J.LeftLowerLeg, ankle = J.LeftFoot;
  const sh = J.LeftUpperArm, elbow = J.LeftLowerArm, wrist = J.LeftHand;
  const U = hip.y;
  const thighLen = hip.y - knee.y, shinLen = knee.y - ankle.y;
  const upperArmLen = elbow.x - sh.x, foreArmLen = wrist.x - elbow.x;

  const footBox = box(bones('LeftFoot', 'LeftToes'), 0.6);
  const handBox = box(bones('LeftHand', ...FINGERS.flatMap((f) => PHALANGES.map((p) => `Left${f}${p}`))), 0.7);
  const headSet = bones('Head');
  const headBox = box(headSet, 0.95);
  const chinY = box(headSet, 0.6, (_x, _y, z) => z > J.Head.z + 0.02 * b).min.y;
  const hh = H - chinY;
  const skull = box(headSet, 0.95, (_x, y) => y > chinY + hh * 0.62);

  const torso = bones('Hips', 'Spine', 'Chest', 'UpperChest');
  const torsoAt = (y: number) => {
    const bb = box(torso, 0.75, (_x, vy) => Math.abs(vy - y) < slab * 1.5);
    return bb.isEmpty() ? [0.1 * b, 0.07 * b] : [bb.max.x, (bb.max.z - bb.min.z) / 2];
  };
  const hipsM = torsoAt(U + 0.02 * b);
  const waistM = torsoAt((J.Spine.y + J.Chest.y) / 2);
  const chestM = torsoAt(J.UpperChest.y + (J.Neck.y - J.UpperChest.y) * 0.35);

  const arm = bones('LeftUpperArm', 'LeftLowerArm', 'LeftShoulder');
  const leg = bones('LeftUpperLeg', 'LeftLowerLeg');
  const armR = (t: number) => radius(arm, 'x', sh.x + (wrist.x - sh.x) * t, sh, slab);
  const legR = (t: number) => radius(leg, 'y', hip.y + (ankle.y - hip.y) * t, hip, slab);

  return {
    H, b, U,
    hipHalf: hip.x,
    thighLen, shinLen,
    ankleH: ankle.y,
    footLen: footBox.max.z - footBox.min.z,
    footW: (footBox.max.x - footBox.min.x) / 2,
    ballZ: J.LeftToes.z - ankle.z,
    heelZ: ankle.z - footBox.min.z,
    hipsY: J.Hips.y, spineY: J.Spine.y, chestY: J.Chest.y, upperChestY: J.UpperChest.y,
    neckY: J.Neck.y, headY: J.Head.y, chinY, crownY: H, hh,
    headHalfW: skull.max.x,
    headHalfD: (skull.max.z - skull.min.z) / 2,
    headZ: (headBox.max.z + headBox.min.z) / 2,
    shoulderY: sh.y, shoulderHalf: sh.x, claviclePos: J.LeftShoulder.x,
    upperArmLen, foreArmLen, armLen: upperArmLen + foreArmLen,
    handLen: handBox.max.x - wrist.x,
    palmLen: J.LeftMiddleProximal.x - wrist.x,
    handW: handBox.max.z - handBox.min.z,
    handT: (handBox.max.y - handBox.min.y) * 0.6,
    r: {
      neck: radius(bones('Neck'), 'y', J.Neck.y + (J.Head.y - J.Neck.y) * 0.4, J.Neck, slab),
      delt: armR(0.1), upperArm: armR(0.25), elbow: armR(0.5), forearm: armR(0.62), wrist: armR(0.96),
      thighTop: legR(0.12), thigh: legR(0.25), knee: legR(0.5), calf: legR(0.66), ankle: legR(0.95),
      hipsW: hipsM[0], hipsD: hipsM[1], waistW: waistM[0], waistD: waistM[1], chestW: chestM[0], chestD: chestM[1],
    },
    tailLen: 0.42 * b * B.tailLength,
    tailR: 0.022 * b * B.bulk * B.tailThickness,
    hasTail: spec.features.tail !== 'none',
    body: B,
  };
}

// ---------------------------------------------------------------- meshes

/** Small accumulator for skinned, vertex-coloured triangle soup. */
export class Geo {
  pos: number[] = [];
  col: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  idx: number[] = [];
  get count() { return this.pos.length / 3; }
  vert(p: THREE.Vector3, c: THREE.Color, si: number[], sw: number[]) {
    this.pos.push(p.x, p.y, p.z);
    this.col.push(c.r, c.g, c.b);
    this.si.push(...si);
    this.sw.push(...sw);
    return this.count - 1;
  }
  build(faceted: boolean): THREE.BufferGeometry {
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    if (faceted) g = g.toNonIndexed();
    g.computeVertexNormals();
    return g;
  }
}

/**
 * Copy a face group of the sculpt into a Geo.
 * `color(v)` gives the vertex colour, `keep(a,b,c,d)` can drop quads,
 * `offset` pushes the surface out along its normal (garment shells).
 */
export function addGroup(
  geo: Geo,
  sc: Sculpt,
  group: string,
  boneIndex: Record<string, number>,
  color: (v: number) => THREE.Color,
  keep?: (a: number, b: number, c: number, d: number) => boolean,
) {
  const d = sc.data;
  const [start, count] = d.groups[group];
  const remap = new Map<number, number>();
  const map = d.bones.map((nm) => boneIndex[nm] ?? 0);
  const p = new THREE.Vector3();
  const get = (v: number) => {
    let i = remap.get(v);
    if (i === undefined) {
      p.set(sc.pos[v * 3], sc.pos[v * 3 + 1], sc.pos[v * 3 + 2]);
      const si: number[] = [], sw: number[] = [];
      for (let k = 0; k < 4; k++) {
        si.push(map[d.skinIndex[v * 4 + k]]);
        sw.push(d.skinWeight[v * 4 + k] / 255);
      }
      i = geo.vert(p, color(v), si, sw);
      remap.set(v, i);
    }
    return i;
  };
  for (let q = start; q < start + count; q++) {
    const a = d.quads[q * 4], b = d.quads[q * 4 + 1], c = d.quads[q * 4 + 2], e = d.quads[q * 4 + 3];
    if (keep && !keep(a, b, c, e)) continue;
    const ia = get(a), ib = get(b), ic = get(c), ie = get(e);
    geo.idx.push(ia, ib, ic, ia, ic, ie);
  }
}

/** bounding box of a face group */
export function groupBox(sc: Sculpt, group: string): THREE.Box3 {
  const [start, count] = sc.data.groups[group];
  const bb = new THREE.Box3();
  const p = new THREE.Vector3();
  for (let i = start * 4; i < (start + count) * 4; i++) {
    const v = sc.data.quads[i];
    bb.expandByPoint(p.set(sc.pos[v * 3], sc.pos[v * 3 + 1], sc.pos[v * 3 + 2]));
  }
  return bb;
}

/** A forward-looking eyeball with iris + pupil painted in vertex colours. */
function addEye(geo: Geo, c: THREE.Vector3, r: number, head: number, iris: THREE.Color) {
  const white = new THREE.Color('#f1eee8');
  const pupil = new THREE.Color('#0b0b0d');
  const dark = iris.clone().multiplyScalar(0.55);
  // [angle from the forward pole, colour]
  const rings: [number, THREE.Color][] = [
    [7, pupil], [12.5, pupil], [14, iris], [24, iris], [27, dark], [28.5, white], [45, white], [70, white], [100, white],
  ];
  const seg = 14;
  const si = [head, 0, 0, 0], sw = [1, 0, 0, 0];
  const pole = geo.vert(c.clone().add(new THREE.Vector3(0, 0, r)), pupil, si, sw);
  let prev: number[] = [];
  rings.forEach(([deg, col], ri) => {
    const a = (deg * Math.PI) / 180;
    const row: number[] = [];
    for (let s = 0; s < seg; s++) {
      const t = (s / seg) * Math.PI * 2;
      row.push(geo.vert(new THREE.Vector3(c.x + r * Math.sin(a) * Math.cos(t), c.y + r * Math.sin(a) * Math.sin(t), c.z + r * Math.cos(a)), col, si, sw));
    }
    for (let s = 0; s < seg; s++) {
      const s1 = (s + 1) % seg;
      if (ri === 0) geo.idx.push(pole, row[s], row[s1]);
      else geo.idx.push(prev[s], row[s], row[s1], prev[s], row[s1], prev[s1]);
    }
    prev = row;
  });
}

/** soft 0..1 mask: how strongly a morph target moves each vertex */
function targetMask(d: MHData, names: string[], floor = 0.15): Float32Array {
  const out = new Float32Array(BODY_VERTS);
  for (const nm of names) {
    const t = d.targets[nm];
    if (!t) continue;
    const [start, count] = t;
    let max = 0;
    const mag = (e: number) => Math.hypot(d.targetDelta[e * 3], d.targetDelta[e * 3 + 1], d.targetDelta[e * 3 + 2]);
    for (let e = start; e < start + count; e++) max = Math.max(max, mag(e));
    for (let e = start; e < start + count; e++) {
      const v = d.targetIndex[e];
      if (v >= BODY_VERTS) continue;
      const k = Math.min(1, Math.max(0, (mag(e) / max - floor) / (0.6 - floor)));
      out[v] = Math.max(out[v], k * k * (3 - 2 * k));
    }
  }
  return out;
}
const maskCache = new WeakMap<MHData, Record<string, Float32Array>>();

/** The skin (+ eyes) as one skinned, vertex-coloured geometry. */
export function buildSculptBody(sc: Sculpt, spec: CharacterSpec, boneIndex: Record<string, number>, hidden?: Float32Array): THREE.BufferGeometry {
  const d = sc.data;
  let masks = maskCache.get(d);
  if (!masks) {
    masks = { lips: targetMask(d, ['mouth-upperlip-volume-incr', 'mouth-lowerlip-volume-incr'], 0.3) };
    maskCache.set(d, masks);
  }
  const skin = new THREE.Color(spec.colors.skin);
  const lip = skin.clone().lerp(new THREE.Color(spec.colors.mouth), 0.6);
  const tmp = new THREE.Color();
  const geo = new Geo();
  const keep = hidden ? (a: number, b: number, c: number, e: number) => !(hidden[a] > 0 && hidden[b] > 0 && hidden[c] > 0 && hidden[e] > 0) : undefined;
  addGroup(geo, sc, 'body', boneIndex, (v) => tmp.copy(skin).lerp(lip, masks!.lips[v]), keep);
  const iris = new THREE.Color(spec.colors.eyes);
  for (const g of ['eyeL', 'eyeR']) {
    const bb = groupBox(sc, g);
    const size = bb.getSize(new THREE.Vector3());
    addEye(geo, bb.getCenter(new THREE.Vector3()), Math.max(size.x, size.y) / 2, boneIndex.Head, iris);
  }
  return geo.build(spec.style.faceted);
}
