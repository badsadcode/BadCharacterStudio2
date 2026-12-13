import * as THREE from 'three';
import { Kit, ItemDef } from './kit';
import { SAMPLE_ITEMS } from './library/samples';
import { MELEE_ITEMS } from './library/melee';
import { RANGED_ITEMS } from './library/ranged';
import { SHIELD_ITEMS } from './library/shields';
import { TOOL_ITEMS } from './library/tools';
import { HEADWEAR_ITEMS } from './library/headwear';
import { FACE_ITEMS } from './library/face';
import { BACK_ITEMS } from './library/back';
import { BELT_ITEMS } from './library/belt';
import { ARMOR_ITEMS } from './library/armor';

/** The whole attachment library. New library files register here. */
export const ITEMS: ItemDef[] = [
  ...SAMPLE_ITEMS,
  ...MELEE_ITEMS,
  ...RANGED_ITEMS,
  ...SHIELD_ITEMS,
  ...TOOL_ITEMS,
  ...HEADWEAR_ITEMS,
  ...FACE_ITEMS,
  ...BACK_ITEMS,
  ...BELT_ITEMS,
  ...ARMOR_ITEMS,
];

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export function buildItem(def: ItemDef, colors: Record<string, string> = {}, faceted = false): THREE.Group {
  const kit = new Kit({ ...def.colors, ...colors });
  def.build(kit);
  const g = kit.build(faceted);
  g.name = def.id;
  return g;
}

export * from './kit';
