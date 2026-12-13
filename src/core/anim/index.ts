import type { ClipDef } from './rig';
import { LOCOMOTION_CLIPS } from './locomotion';
import { TRAVERSAL_CLIPS } from './traversal';
import { ACTION_CLIPS } from './actions';

const ORDER = ['Idle', 'Locomotion', 'Crouch', 'Air', 'Climb', 'Parkour', 'Interact', 'Combat', 'Emote'];

export const ALL_CLIPS: ClipDef[] = [...ACTION_CLIPS, ...LOCOMOTION_CLIPS, ...TRAVERSAL_CLIPS].sort(
  (a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category),
);
export const CLIP_BY_ID: Record<string, ClipDef> = Object.fromEntries(ALL_CLIPS.map((c) => [c.id, c]));
export const CLIP_CATEGORIES = ORDER;
export * from './rig';
