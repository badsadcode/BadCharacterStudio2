/**
 * Attachment slots ("sockets"): named transforms parented to bones.
 * They are exported in the GLB as empty nodes called `slot_<id>` so a game
 * engine can parent items to them at runtime.
 *
 * How each slot orients ITEM SPACE (+Y up/along handle, +Z front/outward):
 *
 *  hand_r / hand_l   origin in the palm. +Y runs out of the thumb side of
 *                    the fist (a sword blade points that way), +Z is the
 *                    direction of the knuckles (the cutting edge).
 *                    1 unit = 1 m, scaled with hand size.
 *  forearm_*         origin on the outside of the forearm. +Z points away
 *                    from the arm (shield face), +Y towards the elbow.
 *  shoulder_*        origin on top of the shoulder. +Y up, +X away from
 *                    the neck (so author pauldrons extending along +X).
 *  head              origin at the CENTRE of the skull. Unit head: the
 *                    skull is ~1 unit wide to each side (x = ±1), ~1.2
 *                    deep (z = ±1.2), crown at y ≈ +1.25, brow y ≈ +0.35,
 *                    eyes y ≈ -0.1 at z ≈ 1.15, chin y ≈ -1.6.
 *  head_top          origin on the crown, same unit-head scale.
 *  face              origin between the eyes on the face surface, +Z out.
 *  neck              origin at the base of the neck (centre), +Z forward.
 *  chest             origin on the sternum surface, +Z forward.
 *  back              origin on the spine between the shoulder blades,
 *                    +Z pointing OUT of the back (backwards), +Y up.
 *  back_low          same, at the small of the back / belt line.
 *  belt_front        origin on the belly at belt height, +Z forward.
 *  hip_*             origin on the side of the pelvis at belt height,
 *                    +Z outward (sideways), +Y up.
 *  thigh_*           origin on the outside of the thigh, +Z outward.
 *  shin_*            origin on the front of the shin, +Z forward.
 *  tail_tip          end of the tail (only when the character has one).
 */
import * as THREE from 'three';
import type { Metrics, Rig } from './skeleton';
import type { BodyParts } from './body';

export interface SlotDef {
  id: string;
  label: string;
  group: string;
  bone: string;
  /** rest-space position (character space) */
  pos: (M: Metrics, P: BodyParts) => THREE.Vector3;
  /** XYZ euler in degrees; bones have identity rest rotation so this is character space */
  rot: [number, number, number];
  /** reference scale applied to library items */
  scale: (M: Metrics) => number;
  needsTail?: boolean;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const body = (M: Metrics) => M.b / 1.78;
const hand = (M: Metrics) => M.handLen / 0.178;
const headU = (M: Metrics) => M.headHalfW;

const sided = (
  id: string, label: string, group: string, bone: string,
  pos: (M: Metrics, P: BodyParts, s: number) => THREE.Vector3,
  rot: (s: number) => [number, number, number],
  scale: (M: Metrics) => number,
): SlotDef[] =>
  (['Right', 'Left'] as const).map((side) => {
    const s = side === 'Left' ? 1 : -1;
    return {
      id: `${id}_${side[0].toLowerCase()}`,
      label: `${label} ${side}`,
      group,
      bone: side + bone,
      pos: (M, P) => pos(M, P, s),
      rot: rot(s),
      scale,
    };
  });

export const SLOTS: SlotDef[] = [
  ...sided('hand', 'Hand', 'Hands', 'Hand',
    (M, _P, s) => V(s * (M.shoulderHalf + M.armLen + M.palmLen * 0.62), M.shoulderY - M.handT * 0.5 - 0.016 * hand(M), 0),
    (s) => [90, s * 90, 0], hand),
  ...sided('forearm', 'Forearm', 'Arms', 'LowerArm',
    (M, _P, s) => V(s * (M.shoulderHalf + M.upperArmLen + M.foreArmLen * 0.5), M.shoulderY + M.r.forearm * 0.9, 0),
    (s) => (s > 0 ? [-90, 0, 90] : [-90, 0, -90]) as [number, number, number], body),
  ...sided('shoulder', 'Shoulder', 'Arms', 'Shoulder',
    (M, _P, s) => V(s * M.shoulderHalf, M.shoulderY + M.r.delt * 0.95, 0),
    (s) => (s > 0 ? [0, 0, 0] : [0, 180, 0]) as [number, number, number], body),
  { id: 'head', label: 'Head', group: 'Head', bone: 'Head', pos: (M) => V(0, M.chinY + M.hh * 0.56, M.headZ), rot: [0, 0, 0], scale: headU },
  { id: 'head_top', label: 'Head Top', group: 'Head', bone: 'Head', pos: (M) => V(0, M.crownY, M.headZ - M.headHalfD * 0.03), rot: [0, 0, 0], scale: headU },
  { id: 'face', label: 'Face', group: 'Head', bone: 'Head', pos: (M, P) => P.facePoint(0.515 * M.body.eyeHeight, 0), rot: [0, 0, 0], scale: headU },
  { id: 'neck', label: 'Neck', group: 'Torso', bone: 'Neck', pos: (M) => V(0, M.neckY, 0), rot: [0, 0, 0], scale: body },
  { id: 'chest', label: 'Chest', group: 'Torso', bone: 'UpperChest', pos: (M, P) => V(0, M.U + (M.neckY - M.U) * 0.7, P.torsoAt(0.7)[2]), rot: [0, 0, 0], scale: body },
  { id: 'back', label: 'Back', group: 'Torso', bone: 'UpperChest', pos: (M, P) => V(0, M.U + (M.neckY - M.U) * 0.72, -P.torsoAt(0.72)[3]), rot: [0, 180, 0], scale: body },
  { id: 'back_low', label: 'Lower Back', group: 'Torso', bone: 'Hips', pos: (M, P) => V(0, M.U + (M.neckY - M.U) * 0.2, -P.torsoAt(0.2)[3]), rot: [0, 180, 0], scale: body },
  { id: 'belt_front', label: 'Belt Front', group: 'Torso', bone: 'Hips', pos: (M, P) => V(0, M.U + (M.neckY - M.U) * 0.2, P.torsoAt(0.2)[2]), rot: [0, 0, 0], scale: body },
  ...sided('hip', 'Hip', 'Legs', 'UpperLeg', (M, P, s) => V(s * P.torsoAt(0.2)[1], M.U + (M.neckY - M.U) * 0.2, 0), (s) => [0, s * 90, 0], body).map((d) => ({ ...d, bone: 'Hips' })),
  ...sided('thigh', 'Thigh', 'Legs', 'UpperLeg', (M, _P, s) => V(s * (M.hipHalf + M.r.thigh * 0.98), M.U - M.thighLen * 0.38, 0), (s) => [0, s * 90, 0], body),
  ...sided('shin', 'Shin', 'Legs', 'LowerLeg', (M, _P, s) => V(s * M.hipHalf, M.U - M.thighLen - M.shinLen * 0.4, M.r.calf * 0.85), () => [0, 0, 0], body),
  { id: 'tail_tip', label: 'Tail Tip', group: 'Torso', bone: 'Tail4', pos: (M) => V(0, M.U + M.b * 0.03, -M.r.hipsD * 0.75).addScaledVector(V(0, -0.32, -1).normalize(), M.tailLen * 0.95), rot: [0, 180, 0], scale: body, needsTail: true },
];

export const SLOT_BY_ID: Record<string, SlotDef> = Object.fromEntries(SLOTS.map((s) => [s.id, s]));

/** Create the slot nodes under their bones. */
export function buildSlots(M: Metrics, P: BodyParts, rig: Rig): Record<string, THREE.Object3D> {
  const out: Record<string, THREE.Object3D> = {};
  for (const def of SLOTS) {
    if (def.needsTail && !M.hasTail) continue;
    const bone = rig.byName[def.bone];
    if (!bone) continue;
    const node = new THREE.Object3D();
    node.name = `slot_${def.id}`;
    node.position.copy(def.pos(M, P)).sub(rig.rest[def.bone]);
    node.rotation.set(def.rot[0] * Math.PI / 180, def.rot[1] * Math.PI / 180, def.rot[2] * Math.PI / 180, 'XYZ');
    node.userData = { slot: def.id, itemScale: def.scale(M) };
    bone.add(node);
    out[def.id] = node;
  }
  return out;
}
