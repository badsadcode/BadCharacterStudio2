/**
 * Traversal clips: jumping, ladders, rock walls, scrambling, vaulting,
 * mantling and sliding.
 *
 * World assumptions an engine should match (all in U = hip height, so they
 * scale with the character; see docs/ANIMATIONS.md):
 *   ladder      rails 0.42 U in front of the root, rungs every 0.32 U
 *   rock wall   0.38 U in front of the root
 *   vault       obstacle 0.95 U tall, centred 0.75 U ahead of the start
 *   mantle      ledge 1.6 U above the start, its edge 0.35 U ahead
 */
import type { Metrics } from '../skeleton';
import { ClipDef, Pose, keyed, mirrorPose } from './rig';
import { gaitPose, WALK } from './locomotion';

const TAU = Math.PI * 2;
const sm = (x: number) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
const wrap = (x: number) => ((x % 1) + 1) % 1;

/**
 * A limb on a climbing surface: holds (moving down relative to the body as
 * the body climbs) for `duty` of the cycle, then reaches up to the next hold.
 * Returns [height 0..1 between lo and hi, lift 0..1 while reaching].
 */
function climbLimb(phase: number, duty: number): [number, number] {
  const ph = wrap(phase);
  if (ph < duty) return [1 - ph / duty, 0];
  const u = (ph - duty) / (1 - duty);
  return [sm(u), Math.sin(Math.PI * u)];
}

function ladderPose(t: number): Pose {
  const duty = 0.7;
  const hand = (phase: number) => {
    const [k, lift] = climbLimb(phase, duty);
    return { w: [0.2, 1.3 + 0.64 * k, 0.42 - 0.09 * lift], g: [1 - 0.6 * lift] };
  };
  const foot = (phase: number) => {
    const [k, lift] = climbLimb(phase, duty);
    return { p: [0.02, 0.06 + 0.64 * k, 0.33 - 0.1 * lift], r: [10 + 20 * lift, 4, 0, 0] };
  };
  const hL = hand(t), hR = hand(t + 0.5);
  const fR = foot(t + 0.08), fL = foot(t + 0.58);
  const c = Math.cos(TAU * t);
  return {
    hips: [0.025 * c, 1.02 + 0.03 * Math.cos(2 * TAU * t), 0.02],
    hipsRot: [4, 3 * c, 3 * c],
    spine: [8, -5 * c, -2 * c],
    head: [-14, 0, 0],
    stab: [0.5],
    fL: fL.p, fLr: fL.r, fR: fR.p, fRr: fR.r,
    kL: [0.35, 0, 1], kR: [0.35, 0, 1],
    hLw: hL.w, hRw: hR.w, wL: [1], wR: [1], gL: hL.g, gR: hR.g,
    eL: [0.7, -1, -0.2], eR: [0.7, -1, -0.2],
    hLr: [-70, -10, 0], hRr: [-70, -10, 0],
  };
}

function wallPose(t: number): Pose {
  const duty = 0.78;
  const hand = (phase: number, x: number) => {
    const [k, lift] = climbLimb(phase, duty);
    return { w: [x, 1.42 + 0.56 * k, 0.4 - 0.1 * lift], g: [0.9 - 0.5 * lift] };
  };
  const foot = (phase: number, x: number) => {
    const [k, lift] = climbLimb(phase, duty);
    return { p: [x, 0.1 + 0.52 * k, 0.3 - 0.1 * lift], r: [25 + 10 * lift, 38, 0, 20] };
  };
  // four beat: left hand, right foot, right hand, left foot
  const hL = hand(t, 0.36), fR = foot(t + 0.78, 0.2), hR = hand(t + 0.5, 0.42), fL = foot(t + 0.28, 0.16);
  const c = Math.cos(TAU * (t - 0.1));
  return {
    hips: [0.07 * c, 1.0 + 0.035 * Math.cos(2 * TAU * t), 0.1],
    hipsRot: [2, 9 * c, 7 * c],
    spine: [4, -8 * c, -9 * c],
    head: [-22, 10 * c, 0],
    stab: [0.3],
    fL: fL.p, fLr: fL.r, fR: fR.p, fRr: fR.r,
    kL: [1, 0, 0.35], kR: [1, 0, 0.35],
    hLw: hL.w, hRw: hR.w, wL: [1], wR: [1], gL: hL.g, gR: hR.g,
    eL: [1, -0.8, -0.1], eR: [1, -0.8, -0.1],
    hLr: [-75, -25, 0], hRr: [-75, -25, 0],
  };
}

function scramblePose(t: number): Pose {
  const g = gaitPose(
    { ...WALK, period: 1.2, stride: 0.5, stepH: 0.34, hipH: 0.84, lean: 38, bob: 0.035, sway: 0.04, kneeOut: 0.3, pelvisRoll: 7, headPitch: -24, footOut: 14, stanceW: 0.05 },
    t,
  );
  // hands reach for holds ahead, opposite to the stepping leg
  const hand = (phase: number) => {
    const ph = wrap(phase);
    const reach = Math.sin(Math.PI * Math.min(1, ph / 0.55));
    const pull = ph < 0.55 ? ph / 0.55 : 1 - (ph - 0.55) / 0.45;
    return { h: [0.22, -0.55 + 0.5 * pull, 0.55 + 0.25 * reach], g: [0.3 + 0.6 * (1 - reach)] };
  };
  const a = hand(t + 0.5), b = hand(t);
  return { ...g, hL: a.h, hR: b.h, gL: a.g, gR: b.g, eL: [0.8, -0.7, -0.5], eR: [0.8, -0.7, -0.5] };
}

const SLIDE: Pose = {
  hips: [0, 0.34, -0.12],
  hipsRot: [-42, -12, 0],
  spine: [26, 8, 0],
  head: [8, 0, 0],
  stab: [0.6],
  fL: [0.02, 0.04, 0.78], fLr: [-38, 4, 0, 0], kL: [0.1, 1, 0.3],
  fR: [0.12, 0, 0.2], fRr: [0, 20, 0, 0], kR: [0.5, 1, 0.5],
  hL: [0.35, -0.75, -0.55], eL: [0.6, 0.2, -1], gL: [0.1],
  hR: [0.3, -0.3, 0.62], eR: [0.8, -0.6, -0.3], gR: [0.4],
};

const RUN_A: Pose = {
  hips: [0, 0.93, 0], hipsRot: [5, -8, 0], spine: [8, 12, 0], stab: [0.7],
  fL: [0, 0, 0.36], fLr: [-10, 4, 0, 0], fR: [0, 0.14, -0.4], fRr: [50, 4, 0, 10],
  hL: [0.2, -0.62, -0.25], hR: [0.2, -0.45, 0.5], gL: [0.8], gR: [0.8],
};

export const TRAVERSAL_CLIPS: ClipDef[] = [
  {
    id: 'jump', name: 'Jump', category: 'Air', loop: false, duration: 0.95,
    description: 'Full standing jump: anticipation, launch, apex, landing',
    build: () =>
      keyed([
        [0, { root: [0, 0, 0], hips: [0, 0.985, 0], spine: [0, 0, 0], hL: [0.17, -0.95, 0.06], hR: [0.17, -0.95, 0.06], fL: [0.02, 0, 0], fR: [0.02, 0, 0], fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0], head: [0, 0, 0] }],
        [0.2, { hips: [0, 0.66, -0.06], hipsRot: [22, 0, 0], spine: [24, 0, 0], hL: [0.25, -0.7, -0.6], hR: [0.25, -0.7, -0.6], head: [-18, 0, 0] }],
        [0.3, { root: [0, 0, 0], fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0] }],
        [0.36, { root: [0, 0.1, 0], hips: [0, 1, 0], hipsRot: [0, 0, 0], spine: [-6, 0, 0], hL: [0.3, 0.55, 0.6], hR: [0.3, 0.55, 0.6], fLr: [55, 8, 0, 0], fRr: [55, 8, 0, 0], fL: [0.02, 0, 0], fR: [0.02, 0, 0] }],
        [0.55, { root: [0, 0.52, 0], hips: [0, 0.9, 0], spine: [6, 0, 0], hL: [0.5, 0.6, 0.3], hR: [0.5, 0.6, 0.3], fL: [0.04, 0.22, 0.06], fR: [0.04, 0.16, -0.06], fLr: [30, 8, 0, 0], fRr: [35, 8, 0, 0], head: [0, 0, 0] }],
        [0.74, { root: [0, 0.08, 0], hips: [0, 0.97, 0], fL: [0.03, 0, 0.02], fR: [0.03, 0, -0.02], fLr: [30, 8, 0, 0], fRr: [30, 8, 0, 0], hL: [0.45, -0.3, 0.25], hR: [0.45, -0.3, 0.25] }],
        [0.78, { root: [0, 0, 0], fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0] }],
        [0.86, { hips: [0, 0.72, -0.04], hipsRot: [16, 0, 0], spine: [20, 0, 0], hL: [0.3, -0.75, 0.3], hR: [0.3, -0.75, 0.3], head: [-10, 0, 0] }],
        [1, { root: [0, 0, 0], hips: [0, 0.985, 0], hipsRot: [0, 0, 0], spine: [0, 0, 0], hL: [0.17, -0.95, 0.06], hR: [0.17, -0.95, 0.06], fL: [0.02, 0, 0], fR: [0.02, 0, 0], head: [0, 0, 0] }],
      ]),
  },
  {
    id: 'jump_start', name: 'Jump Start', category: 'Air', loop: false, duration: 0.4,
    description: 'Anticipation and launch; blend into fall',
    build: () =>
      keyed([
        [0, { hips: [0, 0.985, 0], spine: [0, 0, 0], hL: [0.17, -0.95, 0.06], hR: [0.17, -0.95, 0.06], fL: [0.02, 0, 0], fR: [0.02, 0, 0], fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0] }],
        [0.5, { hips: [0, 0.66, -0.06], hipsRot: [22, 0, 0], spine: [24, 0, 0], hL: [0.25, -0.7, -0.6], hR: [0.25, -0.7, -0.6], fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0] }],
        [0.85, { hips: [0, 1, 0], hipsRot: [0, 0, 0], spine: [-6, 0, 0], hL: [0.3, 0.5, 0.6], hR: [0.3, 0.5, 0.6], fLr: [55, 8, 0, 0], fRr: [55, 8, 0, 0], fL: [0.02, 0, 0], fR: [0.02, 0, 0] }],
        [1, { hips: [0, 0.95, 0], spine: [4, 0, 0], hL: [0.5, 0.5, 0.3], hR: [0.5, 0.5, 0.3], fL: [0.04, 0.16, 0.08], fR: [0.05, 0.08, -0.1], fLr: [28, 8, 0, 0], fRr: [34, 8, 0, 0] }],
      ]),
  },
  {
    id: 'fall', name: 'Fall Loop', category: 'Air', loop: true, duration: 0.9,
    build: () =>
      keyed([
        [0, { hips: [0, 0.95, 0], spine: [5, 0, 0], hL: [0.62, 0.32, 0.22], hR: [0.6, 0.22, 0.28], fL: [0.04, 0.16, 0.1], fR: [0.05, 0.08, -0.12], fLr: [28, 8, 0, 0], fRr: [34, 8, 0, 0], head: [8, 0, 0] }],
        [0.5, { hips: [0, 0.95, 0], spine: [8, 0, 0], hL: [0.64, 0.22, 0.26], hR: [0.64, 0.34, 0.2], fL: [0.05, 0.1, 0.04], fR: [0.04, 0.13, -0.06], fLr: [34, 8, 0, 0], fRr: [26, 8, 0, 0], head: [10, 0, 0] }],
      ], true),
  },
  {
    id: 'land', name: 'Land', category: 'Air', loop: false, duration: 0.55,
    build: () =>
      keyed([
        [0, { hips: [0, 0.95, 0], hipsRot: [0, 0, 0], spine: [5, 0, 0], hL: [0.6, 0.1, 0.25], hR: [0.6, 0.1, 0.25], fL: [0.03, 0, 0.03], fR: [0.03, 0, -0.03], fLr: [25, 8, 0, 0], fRr: [25, 8, 0, 0], head: [8, 0, 0] }],
        [0.12, { fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0] }],
        [0.35, { hips: [0, 0.6, -0.06], hipsRot: [22, 0, 0], spine: [26, 0, 0], hL: [0.3, -0.8, 0.35], hR: [0.3, -0.8, 0.35], head: [-16, 0, 0] }],
        [1, { hips: [0, 0.985, 0], hipsRot: [0, 0, 0], spine: [0, 0, 0], hL: [0.17, -0.95, 0.06], hR: [0.17, -0.95, 0.06], fL: [0.02, 0, 0], fR: [0.02, 0, 0], head: [0, 0, 0] }],
      ]),
  },
  { id: 'ladder_up', name: 'Ladder Climb Up', category: 'Climb', loop: true, duration: 1.15, build: () => ladderPose },
  { id: 'ladder_down', name: 'Ladder Climb Down', category: 'Climb', loop: true, duration: 1.25, build: () => (t) => ladderPose(1 - t) },
  {
    id: 'ladder_idle', name: 'Ladder Idle', category: 'Climb', loop: true, duration: 3,
    build: () => (t) => {
      const p = ladderPose(0.3);
      const b = Math.sin(TAU * t);
      return { ...p, hips: [0.02, 1.0 + 0.008 * b, 0.0 - 0.02 * b], spine: [8 + 2 * b, 0, 0], head: [-10, 6 * Math.sin(TAU * t + 1), 0] };
    },
  },
  { id: 'wall_climb_up', name: 'Rock Wall Climb Up', category: 'Climb', loop: true, duration: 2.3, build: () => wallPose },
  { id: 'wall_climb_down', name: 'Rock Wall Climb Down', category: 'Climb', loop: true, duration: 2.5, build: () => (t) => wallPose(1 - t) },
  {
    id: 'wall_climb_left', name: 'Rock Wall Traverse Left', category: 'Climb', loop: true, duration: 1.8,
    build: () => traverse,
  },
  {
    id: 'wall_climb_right', name: 'Rock Wall Traverse Right', category: 'Climb', loop: true, duration: 1.8,
    build: () => (t) => mirrorPose(traverse(t)),
  },
  {
    id: 'wall_hang', name: 'Rock Wall Hang', category: 'Climb', loop: true, duration: 3.2,
    build: () => (t) => {
      const p = wallPose(0.18);
      const b = Math.sin(TAU * t);
      return { ...p, hips: [0.04, 0.97 + 0.01 * b, 0.07 - 0.03 * b], spine: [5 + 2 * b, 0, -3], head: [-18, 12 * Math.sin(TAU * t + 0.7), 0] };
    },
  },
  {
    id: 'climb_rocks', name: 'Scramble Up Rocks', category: 'Climb', loop: true, duration: 1.2,
    description: 'Hands-and-feet scramble up steep, broken ground',
    build: () => scramblePose,
  },
  {
    id: 'vault', name: 'Vault', category: 'Parkour', loop: false, duration: 1.0,
    description: 'One-handed vault over a hip-high obstacle 0.75 U ahead. Travels 1.7 U.',
    build: () =>
      keyed([
        [0, { abs: [1], root: [0, 0, 0], ...RUN_A, fL: [0, 0, 0.36], fR: [0, 0.14, -0.4], wL: [0], hLw: [0.1, 0.97, 0.72], hLr: [0, 0, 0] }],
        [0.2, { root: [0, 0, 0.4], hips: [0, 0.86, 0], hipsRot: [12, 0, 4], spine: [18, 0, 0], fL: [0, 0, 0.42], fLr: [20, 4, 0, 15], fR: [0.05, 0.3, 0.55], fRr: [10, 4, 0, 0], wL: [1], hLw: [0.1, 0.97, 0.72], gL: [0.2], hR: [0.5, -0.2, 0.3], hLr: [-60, -40, 0] }],
        [0.42, { root: [0, 0, 0.78], hips: [-0.12, 1.3, 0], hipsRot: [18, 20, 30], spine: [14, 6, -18], fL: [-0.22, 1.08, 0.72], fLr: [20, 0, 0, 0], kL: [0.1, 1, 0.6], fR: [0.38, 1.12, 0.98], fRr: [10, 0, 0, 0], kR: [0.4, 1, 0.5], wL: [1], hLw: [0.1, 0.97, 0.72], gL: [0.2], hR: [0.75, 0.35, 0.1] }],
        [0.62, { root: [0, 0, 1.1], hips: [-0.04, 1.08, 0], hipsRot: [0, 8, 10], spine: [10, 0, -6], fL: [0, 0.5, 1.15], fLr: [25, 4, 0, 0], kL: [0.12, 0, 1], fR: [0.05, 0.22, 1.42], fRr: [5, 4, 0, 0], kR: [0.12, 0, 1], wL: [0.6], hLw: [0.1, 0.97, 0.72], hR: [0.6, 0.0, 0.25] }],
        [0.8, { root: [0, 0, 1.38], hips: [0, 0.78, 0], hipsRot: [14, 0, 0], spine: [22, 0, 0], fL: [0.02, 0.1, 1.3], fLr: [20, 4, 0, 0], fR: [0.02, 0, 1.5], fRr: [0, 4, 0, 0], wL: [0], hL: [0.3, -0.6, 0.2], hR: [0.35, -0.6, 0.3], hLr: [0, 0, 0] }],
        [1, { root: [0, 0, 1.7], hips: [0, 0.95, 0], hipsRot: [5, 8, 0], spine: [8, -12, 0], fL: [0, 0, 2.02], fLr: [-10, 4, 0, 0], fR: [0, 0, 1.5], fRr: [35, 4, 0, 20], hL: [0.2, -0.5, 0.45], hR: [0.2, -0.62, -0.25], gL: [0.8], gR: [0.8] }],
      ]),
  },
  {
    id: 'mantle', name: 'Mantle', category: 'Parkour', loop: false, duration: 1.9,
    description: 'Pull up onto a ledge 1.6 U high whose edge is 0.35 U ahead. Ends standing on it.',
    build: () =>
      keyed([
        [0, { abs: [1], root: [0, 0, 0], hips: [0, 0.97, 0.06], hipsRot: [0, 0, 0], spine: [-4, 0, 0], head: [-25, 0, 0], fL: [0.02, 0, 0.05], fR: [0.02, 0, 0.05], fLr: [0, 6, 0, 0], fRr: [0, 6, 0, 0], wL: [1], wR: [1], hLw: [0.2, 1.62, 0.42], hRw: [0.2, 1.62, 0.42], gL: [0.8], gR: [0.8], hLr: [-80, -30, 0], hRr: [-80, -30, 0], eL: [0.8, -1, -0.2], eR: [0.8, -1, -0.2], kL: [0.12, 0, 1], kR: [0.12, 0, 1] }],
        [0.1, { hips: [0, 0.84, 0.06], spine: [4, 0, 0] }],
        [0.18, { root: [0, 0, 0], fLr: [40, 6, 0, 20], fRr: [40, 6, 0, 20], fL: [0.02, 0, 0.05], fR: [0.02, 0, 0.05] }],
        [0.38, { root: [0, 0.72, 0.05], hips: [0, 1.04, 0.08], hipsRot: [14, 0, 0], spine: [26, 0, 0], head: [-10, 0, 0], fL: [0.02, 0.8, 0.2], fR: [0.04, 0.7, 0.12], fLr: [30, 6, 0, 0], fRr: [35, 6, 0, 0], eL: [1, 0.3, -0.6], eR: [1, 0.3, -0.6] }],
        [0.56, { root: [0, 1.12, 0.22], hips: [-0.05, 0.84, 0.1], hipsRot: [34, -10, -8], spine: [34, 0, 0], fL: [0, 1.05, 0.22], fR: [0.16, 1.62, 0.52], fRr: [0, 30, 0, 0], kR: [1, 0.3, 0.6], wL: [1], wR: [1] }],
        [0.76, { root: [0, 1.5, 0.48], hips: [-0.03, 0.7, 0.06], hipsRot: [30, 0, 0], spine: [30, 0, 0], head: [-14, 0, 0], fL: [0.03, 1.62, 0.46], fLr: [10, 8, 0, 0], fR: [0.08, 1.62, 0.56], fRr: [0, 14, 0, 0], kR: [0.4, 0, 1], wL: [0.3], wR: [0.5], hL: [0.3, -0.7, 0.4], hR: [0.3, -0.7, 0.4], hLr: [0, 0, 0], hRr: [0, 0, 0] }],
        [1, { root: [0, 1.6, 0.6], hips: [0, 0.985, 0], hipsRot: [0, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], fL: [0.02, 1.6, 0.6], fR: [0.02, 1.6, 0.6], fLr: [0, 8, 0, 0], fRr: [0, 8, 0, 0], wL: [0], wR: [0], hL: [0.17, -0.95, 0.06], hR: [0.17, -0.95, 0.06], gL: [0.25], gR: [0.25], eL: [0.45, -0.35, -1], eR: [0.45, -0.35, -1] }],
      ]),
  },
  {
    id: 'ledge_hang', name: 'Ledge Hang', category: 'Parkour', loop: true, duration: 3,
    description: 'Hanging from a ledge 2.25 U above the feet',
    build: () => (t) => {
      const b = Math.sin(TAU * t);
      return {
        hips: [0.01 * b, 1.02, 0.1 + 0.015 * b], spine: [-3 + b, 0, 0], head: [-28, 5 * b, 0],
        fL: [0.02, 0.08, 0.22], fR: [0.03, 0.14, 0.2], fLr: [35, 6, 0, 0], fRr: [35, 6, 0, 0],
        wL: [1], wR: [1], hLw: [0.2, 2.25, 0.36], hRw: [0.2, 2.25, 0.36], gL: [0.9], gR: [0.9],
        hLr: [-80, -30, 0], hRr: [-80, -30, 0], eL: [0.8, -1, -0.2], eR: [0.8, -1, -0.2],
      };
    },
  },
  {
    id: 'crouch_slide', name: 'Crouch Slide', category: 'Parkour', loop: false, duration: 1.15,
    description: 'Run into a slide and back up into a run. Travels 3 U.',
    build: () =>
      keyed([
        [0, { root: [0, 0, 0], ...RUN_A, kL: [0.12, 0, 1], kR: [0.12, 0, 1], eL: [0.45, -0.35, -1], eR: [0.45, -0.35, -1], head: [0, 0, 0] }],
        [0.24, { root: [0, 0, 0.85], ...SLIDE }],
        [0.66, { root: [0, 0, 2.2], ...SLIDE, hips: [0, 0.32, -0.14], spine: [22, 8, 0] }],
        [0.86, { root: [0, 0, 2.7], hips: [0, 0.62, 0], hipsRot: [14, 0, 0], spine: [26, 0, 0], fL: [0.02, 0, 0.4], fLr: [0, 4, 0, 0], fR: [0.04, 0, -0.2], fRr: [45, 6, 0, 25], kL: [0.12, 0, 1], kR: [0.12, 0, 1], hL: [0.25, -0.7, -0.1], hR: [0.25, -0.6, 0.4], eL: [0.45, -0.35, -1], eR: [0.45, -0.35, -1] }],
        [1, { root: [0, 0, 3.0], ...mirrorPose(RUN_A), kL: [0.12, 0, 1], kR: [0.12, 0, 1], head: [0, 0, 0] }],
      ]),
  },
  {
    id: 'slide_loop', name: 'Slide Loop', category: 'Parkour', loop: true, duration: 0.8,
    build: () => (t) => {
      const b = Math.sin(TAU * t);
      return { ...SLIDE, hips: [0, 0.34 + 0.008 * b, -0.12], spine: [26 + 2 * b, 8, 0], hR: [0.3, -0.3 + 0.03 * b, 0.62] };
    },
  },
];

function traverse(t: number): Pose {
  // shuffle sideways to the character's left: left limbs lead, right limbs follow
  const lead = (phase: number) => {
    const ph = wrap(phase);
    const moving = ph < 0.3;
    const u = moving ? sm(ph / 0.3) : 1 - (ph - 0.3) / 0.7;
    return [u, moving ? Math.sin((Math.PI * ph) / 0.3) : 0];
  };
  const [aL, liftL] = lead(t), [aR, liftR] = lead(t + 0.5);
  const [bL, flL] = lead(t + 0.2), [bR, flR] = lead(t + 0.7);
  const c = Math.cos(TAU * (t - 0.15));
  return {
    hips: [0.06 * c, 0.98, 0.1], hipsRot: [2, 0, 5 * c], spine: [4, 0, -6 * c], head: [-12, 35, 0], stab: [0.2],
    hLw: [0.2 + 0.3 * aL, 1.75 + 0.06 * liftL, 0.4 - 0.08 * liftL], hRw: [0.5 - 0.3 * aR, 1.7 + 0.06 * liftR, 0.4 - 0.08 * liftR],
    wL: [1], wR: [1], gL: [0.9 - 0.5 * liftL], gR: [0.9 - 0.5 * liftR],
    fL: [0.05 + 0.26 * bL, 0.3 + 0.06 * flL, 0.3 - 0.08 * flL], fR: [0.3 - 0.26 * bR, 0.26 + 0.06 * flR, 0.3 - 0.08 * flR],
    fLr: [25, 38, 0, 20], fRr: [25, 38, 0, 20], kL: [1, 0, 0.35], kR: [1, 0, 0.35],
    eL: [1, -0.8, -0.1], eR: [1, -0.8, -0.1], hLr: [-75, -25, 0], hRr: [-75, -25, 0],
    root: [0.56 * t, 0, 0],
  };
}
