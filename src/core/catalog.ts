/** Machine-readable description of everything a spec can reference. */
import { BODY_PARAMS, EAR_TYPES, HORN_TYPES, TAIL_TYPES, HAIR_TYPES, BEARD_TYPES, FACE_TYPES } from './spec';
import { GARMENTS } from './garments';
import { ITEMS } from './items';
import { SLOTS } from './slots';
import { ALL_CLIPS } from './anim';
import { STYLE_PRESETS, BODY_PRESETS, SPECIES_PRESETS, OUTFIT_PRESETS } from './presets';

export function catalog() {
  return {
    bodyParams: BODY_PARAMS.map(({ id, label, group, min, max, def, hint }) => ({ id, label, group, min, max, default: def, hint })),
    features: { ears: EAR_TYPES, horns: HORN_TYPES, tail: TAIL_TYPES, hair: HAIR_TYPES, beard: BEARD_TYPES, face: FACE_TYPES },
    garments: GARMENTS.map((g) => ({ id: g.id, name: g.name, layer: g.layer, colors: g.colors })),
    slots: SLOTS.map((s) => ({ id: s.id, label: s.label, bone: s.bone })),
    items: ITEMS.map((i) => ({ id: i.id, name: i.name, category: i.category, slot: i.slot, altSlots: Object.keys(i.alt ?? {}), colors: i.colors, tags: i.tags ?? [] })),
    clips: ALL_CLIPS.map((c) => ({ id: c.id, name: c.name, category: c.category, loop: c.loop, description: c.description })),
    presets: {
      style: STYLE_PRESETS.map((p) => p.name),
      body: BODY_PRESETS.map((p) => p.name),
      species: SPECIES_PRESETS.map((p) => p.name),
      outfit: OUTFIT_PRESETS.map((p) => p.name),
    },
  };
}
