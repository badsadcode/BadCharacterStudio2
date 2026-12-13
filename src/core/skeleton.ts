/**
 * Skeleton + body metrics.
 *
 * Conventions (shared by the whole code base):
 *  - metres, Y up, character faces +Z, character's LEFT is +X (glTF convention)
 *  - rest pose is a T-pose
 *  - every bone has an IDENTITY rest rotation (bones are only translated),
 *    so a bone's local rotation is simply "world rotation relative to parent".
 *  - bone names follow the Unity/VRM/Godot humanoid profile so engines can
 *    auto-map and retarget (Hips, Spine, Chest, UpperChest, LeftUpperArm, ...).
 */
import * as THREE from 'three';
import type { CharacterSpec } from './spec';

export interface BoneDef {
  name: string;
  parent: string | null;
  /** rest position in character space (metres) */
  pos: THREE.Vector3;
}

/** All the measurements the mesh generators and the animation rig need. */
export interface Metrics {
  H: number; // total height
  b: number; // body scale: metres per "unit body"
  // legs
  U: number; // hip joint height when standing — the animation length unit
  hipHalf: number;
  thighLen: number;
  shinLen: number;
  ankleH: number;
  footLen: number;
  footW: number;
  ballZ: number; // ankle -> ball of foot (toe joint)
  heelZ: number; // ankle -> back of heel (positive number)
  // spine
  hipsY: number;
  spineY: number;
  chestY: number;
  upperChestY: number;
  neckY: number;
  headY: number;
  chinY: number;
  crownY: number;
  hh: number; // head height
  headHalfW: number;
  headHalfD: number;
  headZ: number; // forward offset of the skull centre
  // arms
  shoulderY: number;
  shoulderHalf: number;
  claviclePos: number; // x of clavicle bone
  upperArmLen: number;
  foreArmLen: number;
  armLen: number; // upper + fore
  handLen: number;
  palmLen: number;
  handW: number;
  handT: number;
  // girths (radii)
  r: {
    neck: number;
    delt: number;
    upperArm: number;
    elbow: number;
    forearm: number;
    wrist: number;
    thighTop: number;
    thigh: number;
    knee: number;
    calf: number;
    ankle: number;
    hipsW: number;
    hipsD: number;
    waistW: number;
    waistD: number;
    chestW: number;
    chestD: number;
  };
  tailLen: number;
  tailR: number;
  hasTail: boolean;
  /** raw slider values for generators that need them */
  body: Record<string, number>;
}

export function computeMetrics(spec: CharacterSpec): Metrics {
  const B = spec.body;
  const H = B.height;
  const raw = {
    leg: 0.53 * B.legLength,
    torso: 0.3 * B.torsoLength,
    neck: 0.04 * B.neckLength,
    head: 0.13 * B.headSize,
  };
  const sum = raw.leg + raw.torso + raw.neck + raw.head;
  const b = H / sum;
  const m = B.muscle;
  const w = B.weight;
  const g = b * B.bulk; // girth scale

  const U = raw.leg * b;
  const ankleH = 0.039 * b * (0.7 + 0.3 * B.footSize);
  const legSeg = U - ankleH;
  const thighLen = legSeg * 0.505;
  const shinLen = legSeg * 0.495;
  const footLen = 0.15 * b * B.footSize;

  const torso = raw.torso * b;
  const hipsY = U + 0.035 * b;
  const neckY = U + torso;
  const headY = neckY + raw.neck * b;
  const hh = raw.head * b;
  const chinY = headY - hh * 0.1;

  const upperArmLen = 0.165 * b * B.armLength;
  const foreArmLen = 0.148 * b * B.armLength;
  const handLen = 0.1 * b * B.handSize;

  const hipsW = 0.094 * g * B.hips * (1 + 0.25 * w);
  const shoulderHalf = 0.108 * b * B.shoulderWidth * (1 + 0.08 * m);
  const upperArm = 0.026 * g * B.upperArm * (1 + 0.45 * m + 0.35 * w);

  return {
    H,
    b,
    U,
    hipHalf: Math.max(0.048 * b * B.hips, hipsW * 0.5),
    thighLen,
    shinLen,
    ankleH,
    footLen,
    footW: 0.03 * b * B.footSize * (1 + 0.15 * w),
    ballZ: footLen * 0.5,
    heelZ: footLen * 0.26,
    hipsY,
    spineY: U + torso * 0.18,
    chestY: U + torso * 0.42,
    upperChestY: U + torso * 0.66,
    neckY,
    headY,
    chinY,
    crownY: chinY + hh,
    hh,
    headHalfW: hh * 0.345 * B.headWidth,
    headHalfD: hh * 0.42 * B.headDepth,
    headZ: hh * 0.05,
    shoulderY: neckY - torso * 0.115,
    shoulderHalf,
    claviclePos: shoulderHalf * 0.22,
    upperArmLen,
    foreArmLen,
    armLen: upperArmLen + foreArmLen,
    handLen,
    palmLen: handLen * 0.52,
    handW: handLen * 0.46,
    handT: handLen * 0.17,
    r: {
      neck: 0.03 * g * B.neckThickness * (1 + 0.3 * m + 0.25 * w),
      delt: upperArm * (1.12 + 0.25 * m),
      upperArm,
      elbow: 0.021 * g * (0.5 + 0.5 * B.upperArm) * (1 + 0.15 * m + 0.25 * w),
      forearm: 0.0235 * g * B.forearm * (1 + 0.35 * m + 0.25 * w),
      wrist: 0.0155 * g * (0.6 + 0.4 * B.forearm) * (1 + 0.1 * w),
      thighTop: 0.05 * g * B.thigh * (1 + 0.25 * m + 0.45 * w),
      thigh: 0.044 * g * B.thigh * (1 + 0.3 * m + 0.4 * w),
      knee: 0.03 * g * (0.5 + 0.5 * B.thigh) * (1 + 0.1 * m + 0.25 * w),
      calf: 0.033 * g * B.calf * (1 + 0.3 * m + 0.25 * w),
      ankle: 0.02 * g * (0.6 + 0.4 * B.calf) * (1 + 0.15 * w),
      hipsW,
      hipsD: 0.06 * g * (0.6 + 0.4 * B.hips) * (1 + 0.3 * w),
      waistW: 0.074 * g * B.waist * (1 + 0.1 * m + 0.55 * w),
      waistD: 0.052 * g * B.waist * (1 + 0.1 * m + 0.6 * w),
      chestW: 0.088 * g * B.chestSize * (1 + 0.14 * m + 0.2 * w),
      chestD: 0.06 * g * B.chestDepth * (1 + 0.16 * m + 0.25 * w),
    },
    tailLen: 0.42 * b * B.tailLength,
    tailR: 0.022 * g * B.tailThickness,
    hasTail: spec.features.tail !== 'none',
    body: B,
  };
}

export const TAIL_BONES = ['Tail1', 'Tail2', 'Tail3', 'Tail4'];

export function buildBoneDefs(M: Metrics): BoneDef[] {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const defs: BoneDef[] = [
    { name: 'Root', parent: null, pos: V(0, 0, 0) },
    { name: 'Hips', parent: 'Root', pos: V(0, M.hipsY, 0) },
    { name: 'Spine', parent: 'Hips', pos: V(0, M.spineY, 0) },
    { name: 'Chest', parent: 'Spine', pos: V(0, M.chestY, 0) },
    { name: 'UpperChest', parent: 'Chest', pos: V(0, M.upperChestY, 0) },
    { name: 'Neck', parent: 'UpperChest', pos: V(0, M.neckY, 0) },
    { name: 'Head', parent: 'Neck', pos: V(0, M.headY, 0) },
  ];
  for (const [side, s] of [['Left', 1], ['Right', -1]] as const) {
    const sx = M.shoulderHalf * s;
    const y = M.shoulderY;
    const wristX = sx + s * M.armLen;
    defs.push(
      { name: `${side}Shoulder`, parent: 'UpperChest', pos: V(M.claviclePos * s, y + M.b * 0.012, 0) },
      { name: `${side}UpperArm`, parent: `${side}Shoulder`, pos: V(sx, y, 0) },
      { name: `${side}LowerArm`, parent: `${side}UpperArm`, pos: V(sx + s * M.upperArmLen, y, 0) },
      { name: `${side}Hand`, parent: `${side}LowerArm`, pos: V(wristX, y, 0) },
      { name: `${side}Fingers1`, parent: `${side}Hand`, pos: V(wristX + s * M.palmLen, y, 0) },
      {
        name: `${side}Fingers2`,
        parent: `${side}Fingers1`,
        pos: V(wristX + s * (M.palmLen + (M.handLen - M.palmLen) * 0.5), y, 0),
      },
      { name: `${side}Thumb`, parent: `${side}Hand`, pos: V(wristX + s * M.palmLen * 0.3, y - M.handT * 0.2, M.handW * 0.42) },
    );
    const hx = M.hipHalf * s;
    defs.push(
      { name: `${side}UpperLeg`, parent: 'Hips', pos: V(hx, M.U, 0) },
      { name: `${side}LowerLeg`, parent: `${side}UpperLeg`, pos: V(hx, M.U - M.thighLen, 0) },
      { name: `${side}Foot`, parent: `${side}LowerLeg`, pos: V(hx, M.ankleH, 0) },
      { name: `${side}Toes`, parent: `${side}Foot`, pos: V(hx, M.ankleH * 0.35, M.ballZ) },
    );
  }
  if (M.hasTail) {
    const dir = V(0, -0.32, -1).normalize();
    const start = V(0, M.U + M.b * 0.03, -M.r.hipsD * 0.75);
    const seg = M.tailLen / TAIL_BONES.length;
    TAIL_BONES.forEach((name, i) => {
      defs.push({
        name,
        parent: i === 0 ? 'Hips' : TAIL_BONES[i - 1],
        pos: start.clone().addScaledVector(dir, seg * i),
      });
    });
  }
  return defs;
}

export interface Rig {
  defs: BoneDef[];
  bones: THREE.Bone[];
  byName: Record<string, THREE.Bone>;
  index: Record<string, number>;
  rest: Record<string, THREE.Vector3>;
  skeleton: THREE.Skeleton;
  root: THREE.Bone;
  /** articulated fingers (sculpted body): curl axis + degrees at full grip, per side */
  fingers?: Record<'Left' | 'Right', { name: string; axis: THREE.Vector3; deg: number }[]>;
}

export function buildRig(M: Metrics, defs: BoneDef[] = buildBoneDefs(M)): Rig {
  const byName: Record<string, THREE.Bone> = {};
  const index: Record<string, number> = {};
  const rest: Record<string, THREE.Vector3> = {};
  const bones: THREE.Bone[] = [];
  defs.forEach((d, i) => {
    const bone = new THREE.Bone();
    bone.name = d.name;
    byName[d.name] = bone;
    index[d.name] = i;
    rest[d.name] = d.pos;
    bones.push(bone);
    if (d.parent) {
      bone.position.copy(d.pos).sub(rest[d.parent]);
      byName[d.parent].add(bone);
    } else {
      bone.position.copy(d.pos);
    }
  });
  const root = byName.Root;
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  // the loft generators skin to mitten-hand bones; map them onto real fingers
  for (const side of ['Left', 'Right']) {
    const alias = { Fingers1: 'MiddleProximal', Fingers2: 'MiddleIntermediate', Thumb: 'ThumbProximal' };
    for (const [a, b] of Object.entries(alias)) {
      if (index[side + a] === undefined && index[side + b] !== undefined) {
        index[side + a] = index[side + b];
        rest[side + a] = rest[side + b];
      }
    }
  }
  return { defs, bones, byName, index, rest, skeleton, root };
}
