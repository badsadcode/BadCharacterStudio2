/**
 * Parametric gait generator. One function produces walking, running,
 * sprinting, sneaking, crouch-walking, strafing and backpedalling.
 */
import type { Metrics } from '../skeleton';
import type { ClipDef, Pose } from './rig';

const TAU = Math.PI * 2;
const sm = (x: number) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export interface Gait {
  /** seconds for a full cycle (two steps) */
  period: number;
  /** distance a foot travels on the ground per step, in U */
  stride: number;
  /** direction of travel: [x (left), z (forward)] */
  dir: [number, number];
  /** fraction of the cycle a foot is on the ground (walk .6, run .36) */
  duty: number;
  stepH: number;
  /** extra heel kick during swing, degrees (running) */
  kick: number;
  hipH: number;
  bob: number;
  sway: number;
  pelvisYaw: number;
  pelvisRoll: number;
  lean: number;
  twist: number;
  armSwing: number;
  elbow: number;
  armOut: number;
  stanceW: number;
  footOut: number;
  /** 0 = arms swing freely, 1 = arms held in a guard in front of the body */
  guard: number;
  grip: number;
  headPitch: number;
  kneeOut: number;
}

export const WALK: Gait = {
  period: 1.05, stride: 0.72, dir: [0, 1], duty: 0.62, stepH: 0.085, kick: 0, hipH: 0.975, bob: 0.018,
  sway: 0.022, pelvisYaw: 7, pelvisRoll: 3.5, lean: 3, twist: 9, armSwing: 24, elbow: 16, armOut: 0.17,
  stanceW: 0, footOut: 7, guard: 0, grip: 0.3, headPitch: 0, kneeOut: 0.1,
};

export function gaitPose(g: Gait, t: number): Pose {
  const [dx, dz] = g.dir;
  const fwd = dz; // -1..1
  const side = dx;
  const roll = Math.max(0, fwd); // heel-toe roll only when going forwards
  const foot = (phase: number, s: 1 | -1) => {
    const ph = ((phase % 1) + 1) % 1;
    let along: number, y = 0, pitch = 0, toe = 0;
    const v = -g.stride / g.duty; // foot speed relative to body while planted (per cycle)
    if (ph < g.duty) {
      const u = ph / g.duty;
      along = g.stride * (0.5 - u);
      const strike = 1 - sm(u / 0.16);
      const push = sm((u - 0.55) / 0.45);
      pitch = roll * (-16 * strike + (30 + g.kick * 0.35) * push) + (1 - roll) * 14 * push;
      toe = Math.max(0, pitch) * 0.85;
    } else {
      const u = (ph - g.duty) / (1 - g.duty);
      const m = v * (1 - g.duty);
      const u2 = u * u, u3 = u2 * u;
      // hermite so the foot leaves and meets the ground at ground speed
      along =
        (2 * u3 - 3 * u2 + 1) * (-g.stride / 2) + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * (g.stride / 2) + (u3 - u2) * m;
      y = g.stepH * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.3);
      const off = roll * (30 + g.kick * 0.35) + (1 - roll) * 14;
      pitch = off * (1 - sm(u / 0.5)) + g.kick * Math.sin(Math.PI * Math.min(1, u / 0.75)) * (1 - sm((u - 0.5) / 0.4)) - 16 * roll * sm((u - 0.6) / 0.4);
      toe = Math.max(0, off * (1 - sm(u / 0.25))) * 0.5;
    }
    // strafing: keep feet from crossing by widening the stance
    const x = s * side * along + g.stanceW + Math.abs(side) * 0.06;
    return {
      p: [x, y, fwd * along],
      r: [pitch, g.footOut, 0, toe],
    };
  };
  const L = foot(t, 1);
  const R = foot(t + 0.5, -1);

  const running = g.duty < 0.5;
  const d0 = running ? g.duty / 2 : 0.06;
  const hipY = g.hipH - g.bob * Math.cos(2 * TAU * (t - d0));
  const swayX = g.sway * Math.cos(TAU * (t - g.duty / 2));
  const c = Math.cos(TAU * t);
  const cLag = Math.cos(TAU * (t - 0.04));
  const yaw = -g.pelvisYaw * c * fwd;
  const pr = -g.pelvisRoll * Math.cos(TAU * (t - g.duty / 2));

  const arm = (sign: 1 | -1): { h: number[]; e: number[] } => {
    // sign +1: left arm (swings back when the left leg is forward)
    const swing = -sign * g.armSwing * cLag * (fwd >= 0 ? 1 : 0.7) * (Math.abs(fwd) * 0.8 + 0.2);
    const bend = g.elbow + Math.max(0, swing) * 0.45 + (running ? 0 : Math.max(0, -swing) * 0.1);
    const a = (swing + bend / 2) * (Math.PI / 180);
    const r = Math.cos((bend / 2) * (Math.PI / 180));
    const free = [g.armOut + 0.02 * Math.abs(Math.sin(a)), -Math.cos(a) * r, Math.sin(a) * r];
    const guard = [0.1 + 0.03 * sign * c, -0.42 + 0.03 * Math.cos(2 * TAU * t), 0.52];
    return {
      h: free.map((v, i) => lerp(v, guard[i], g.guard)),
      e: [lerp(0.45, 0.9, g.guard), lerp(-0.3, -0.8, g.guard), -1],
    };
  };
  const aL = arm(1), aR = arm(-1);
  return {
    hips: [swayX + side * 0.0, hipY, fwd * g.lean * 0.0012],
    hipsRot: [g.lean * 0.35, yaw, pr + side * -1.5],
    spine: [g.lean * 0.65, -yaw - g.twist * c * fwd, -pr * 0.9],
    head: [g.headPitch - g.lean * 0.5, 0, 0],
    stab: [0.75],
    fL: L.p, fLr: L.r, fR: R.p, fRr: R.r,
    kL: [g.kneeOut, 0, 1], kR: [g.kneeOut, 0, 1],
    hL: aL.h, hR: aR.h, eL: aL.e, eR: aR.e,
    gL: [g.grip], gR: [g.grip],
    root: [side * (g.stride * 2 * t), 0, fwd * (g.stride * 2 * t)],
  };
}

const gaitClip = (id: string, name: string, category: string, over: Partial<Gait>, description?: string): ClipDef => {
  const g: Gait = { ...WALK, ...over };
  return {
    id,
    name,
    category,
    loop: true,
    duration: g.period,
    description,
    build: (_M: Metrics) => (t: number) => gaitPose(g, t),
  };
};

const RUN: Partial<Gait> = {
  period: 0.68, stride: 1.05, duty: 0.37, stepH: 0.2, kick: 55, hipH: 0.93, bob: 0.035, sway: 0.012,
  pelvisYaw: 10, pelvisRoll: 4, lean: 11, twist: 14, armSwing: 38, elbow: 85, armOut: 0.2, grip: 0.8, footOut: 3,
};
const CROUCH: Partial<Gait> = {
  period: 1.15, stride: 0.52, duty: 0.64, stepH: 0.1, hipH: 0.64, bob: 0.012, sway: 0.03, pelvisYaw: 6,
  pelvisRoll: 3, lean: 34, twist: 5, guard: 1, headPitch: -22, kneeOut: 0.3, footOut: 12, stanceW: 0.03,
};

export const LOCOMOTION_CLIPS: ClipDef[] = [
  gaitClip('walk', 'Walk', 'Locomotion', {}),
  gaitClip('walk_back', 'Walk Backward', 'Locomotion', {
    dir: [0, -1], stride: 0.5, period: 1.1, armSwing: 14, lean: -1, stepH: 0.07, twist: 5, pelvisYaw: 4,
  }),
  gaitClip('strafe_left', 'Strafe Left', 'Locomotion', {
    dir: [1, 0], stride: 0.38, period: 0.95, armSwing: 0, lean: 1, stepH: 0.08, sway: 0.01, guard: 0.25, pelvisRoll: 2,
  }),
  gaitClip('strafe_right', 'Strafe Right', 'Locomotion', {
    dir: [-1, 0], stride: 0.38, period: 0.95, armSwing: 0, lean: 1, stepH: 0.08, sway: 0.01, guard: 0.25, pelvisRoll: 2,
  }),
  gaitClip('jog', 'Jog', 'Locomotion', { ...RUN, period: 0.78, stride: 0.8, kick: 35, stepH: 0.14, lean: 7, armSwing: 30, duty: 0.42 }),
  gaitClip('run', 'Run', 'Locomotion', RUN),
  gaitClip('sprint', 'Sprint', 'Locomotion', {
    ...RUN, period: 0.54, stride: 1.3, duty: 0.3, stepH: 0.28, kick: 80, lean: 20, armSwing: 55, elbow: 95, bob: 0.04, twist: 18,
  }),
  gaitClip('run_back', 'Run Backward', 'Locomotion', {
    ...RUN, dir: [0, -1], stride: 0.7, period: 0.7, kick: 10, lean: -4, armSwing: 22, stepH: 0.12, duty: 0.42,
  }),
  gaitClip('run_strafe_left', 'Run Strafe Left', 'Locomotion', {
    ...RUN, dir: [1, 0], stride: 0.55, period: 0.62, kick: 10, lean: 3, armSwing: 0, guard: 0.3, stepH: 0.13, duty: 0.44,
  }),
  gaitClip('run_strafe_right', 'Run Strafe Right', 'Locomotion', {
    ...RUN, dir: [-1, 0], stride: 0.55, period: 0.62, kick: 10, lean: 3, armSwing: 0, guard: 0.3, stepH: 0.13, duty: 0.44,
  }),
  gaitClip('crouch_walk', 'Crouch Walk', 'Crouch', CROUCH),
  gaitClip('crouch_walk_back', 'Crouch Walk Backward', 'Crouch', { ...CROUCH, dir: [0, -1], stride: 0.4 }),
  gaitClip('crouch_strafe_left', 'Crouch Strafe Left', 'Crouch', { ...CROUCH, dir: [1, 0], stride: 0.32 }),
  gaitClip('crouch_strafe_right', 'Crouch Strafe Right', 'Crouch', { ...CROUCH, dir: [-1, 0], stride: 0.32 }),
  gaitClip('sneak', 'Sneak', 'Crouch', {
    period: 1.7, stride: 0.6, duty: 0.66, stepH: 0.2, hipH: 0.8, bob: 0.02, sway: 0.04, lean: 18, twist: 6,
    guard: 0.75, headPitch: -10, kneeOut: 0.22, footOut: 10, pelvisRoll: 5, armSwing: 8,
  }, 'Slow, careful, high-stepping tiptoe'),
];
