/**
 * buildCharacter(spec) — turns a CharacterSpec into a three.js scene graph:
 * a skeleton plus one SkinnedMesh per logical layer (Body, Hair, each garment).
 */
import * as THREE from 'three';
import type { CharacterSpec } from './spec';
import { computeMetrics, buildRig, Metrics, Rig } from './skeleton';
import { MeshBuilder } from './loft';
import { buildBodyParts, buildBodyMesh, BodyParts } from './body';
import { buildSlots, SLOT_BY_ID } from './slots';
import { ITEM_BY_ID, buildItem } from './items';
import { getAsset } from './assets';
import { buildHair } from './hair';
import { GARMENT_BY_ID, GarmentCtx } from './garments';
import { bodyData } from './mh/data';
import { sculptBody, buildSculptBody, Geo } from './mh/sculpt';
import { SurfaceGarment } from './mh/surface';

export interface BuiltCharacter {
  spec: CharacterSpec;
  root: THREE.Group;
  rig: Rig;
  metrics: Metrics;
  parts: BodyParts;
  meshes: THREE.SkinnedMesh[];
  slots: Record<string, THREE.Object3D>;
  /** attachment uid -> holder node (for gizmos / selection) */
  attachments: Record<string, THREE.Object3D>;
  /** hands that hold something keep their fingers closed in every clip */
  grip: { gripL: number; gripR: number };
  dispose(): void;
}

export function buildCharacter(spec: CharacterSpec): BuiltCharacter {
  // the sculpted engine needs its base mesh (loadBodyData()); until that has
  // arrived — or for toy styles — the primitive loft engine builds the body
  const data = spec.style.body === 'sculpted' ? bodyData() : null;
  const sculpt = data ? sculptBody(spec, data) : null;
  const M = sculpt ? sculpt.metrics : computeMetrics(spec);
  const rig = sculpt ? buildRig(M, sculpt.defs) : buildRig(M);
  if (sculpt) rig.fingers = sculpt.fingers;
  // lofted proxy of the body: garments, hair and slots are fitted to it
  const P = buildBodyParts(M, spec);
  const root = new THREE.Group();
  root.name = spec.name || 'Character';
  root.add(rig.root);
  const meshes: THREE.SkinnedMesh[] = [];

  const addMesh = (name: string, mb: MeshBuilder, mat: THREE.MeshStandardMaterialParameters) => {
    if (mb.isEmpty) return;
    addGeometry(name, mb.toGeometry(rig.index, spec.style.faceted), mat);
  };
  const addGeometry = (name: string, geo: THREE.BufferGeometry, mat: THREE.MeshStandardMaterialParameters) => {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, ...mat });
    material.name = name;
    const mesh = new THREE.SkinnedMesh(geo, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    mesh.bind(rig.skeleton, new THREE.Matrix4());
    meshes.push(mesh);
    return mesh;
  };

  const seen = new Set<string>();
  /** > 0 where a garment safely covers the skin (sculpted body only) */
  const hidden = sculpt ? new Float32Array(sculpt.data.vertexCount).fill(-1) : null;
  const worn: { def: (typeof GARMENT_BY_ID)[string]; ctx: GarmentCtx; mb: MeshBuilder }[] = [];
  for (const inst of spec.outfit) {
    const def = GARMENT_BY_ID[inst.id];
    if (!def || seen.has(inst.id)) continue;
    seen.add(inst.id);
    const mb = new MeshBuilder();
    const ctx = new GarmentCtx(mb, P, M, spec, { ...def.colors, ...(inst.colors ?? {}) });
    if (sculpt) ctx.surface = new SurfaceGarment(sculpt, P);
    def.build(ctx);
    worn.push({ def, ctx, mb });
  }
  // all pieces of all garments, outermost first, so every layer knows what
  // is hidden underneath thicker cloth
  const covered = sculpt ? new Float32Array(sculpt.data.vertexCount).fill(-1) : null;
  const geos = new Map<GarmentCtx, Geo>();
  worn
    .flatMap((w) => (w.ctx.surface ? w.ctx.surface.list().map((p) => ({ ...p, ctx: w.ctx })) : []))
    .sort((a, b) => b.off - a.off)
    .forEach(({ piece, ctx }) => {
      if (!geos.has(ctx)) geos.set(ctx, new Geo());
      ctx.surface!.build(geos.get(ctx)!, rig.index, piece, covered!);
    });
  for (const { def, ctx, mb } of worn) {
    const mat = { roughness: def.material?.roughness ?? 0.85, metalness: def.material?.metalness ?? 0 };
    if (ctx.surface) {
      const geo = geos.get(ctx);
      for (let v = 0; v < hidden!.length; v++) hidden![v] = Math.max(hidden![v], ctx.surface.hide[v]);
      if (geo?.count) {
        const mesh = addGeometry(`Garment_${def.id}`, geo.build(spec.style.faceted), mat);
        if (ctx.surface.doubleSided) (mesh.material as THREE.Material).side = THREE.DoubleSide;
      }
      // buckles, hoods ... stay lofted detail pieces
      addMesh(`Garment_${def.id}_detail`, mb, mat);
    } else {
      addMesh(`Garment_${def.id}`, mb, mat);
    }
  }

  const skinMat = { roughness: spec.colors.roughness, metalness: spec.colors.metalness };
  if (sculpt) {
    addGeometry('Body', buildSculptBody(sculpt, spec, rig.index, hidden!), skinMat);
  } else {
    const body = new MeshBuilder();
    buildBodyMesh(body, P, M, spec);
    addMesh('Body', body, skinMat);
  }

  const hair = new MeshBuilder();
  buildHair(hair, P, M, spec);
  addMesh('Hair', hair, { roughness: 0.7, metalness: 0 });

  // ------------------------------------------------- slots + attachments
  const slots = buildSlots(M, P, rig);
  const attachments: Record<string, THREE.Object3D> = {};
  const grip = { gripL: 0, gripR: 0 };
  const D = Math.PI / 180;
  for (const att of spec.attachments) {
    const slot = slots[att.slot];
    if (!slot) continue;
    const holder = new THREE.Group();
    holder.name = `att_${att.uid}`;
    let content: THREE.Object3D | null = null;
    let scale = att.scale ?? 1;
    if (att.item.startsWith('custom:')) {
      const tpl = getAsset(att.item.slice(7));
      if (tpl) content = tpl.clone(true);
    } else {
      const def = ITEM_BY_ID[att.item];
      if (def) {
        content = buildItem(def, att.colors, spec.style.faceted);
        // library items are authored for a reference human / unit head
        const natural = slot.userData.itemScale as number;
        const home = SLOT_BY_ID[def.slot]?.group === 'Head' ? 'head' : def.slot.startsWith('hand') ? 'hand' : 'body';
        const here = SLOT_BY_ID[att.slot]?.group === 'Head' ? 'head' : att.slot.startsWith('hand') ? 'hand' : 'body';
        // a hat moved to a body slot (or a sword onto the head) keeps a sensible size
        const fix = home === here ? 1 : home === 'head' ? M.headHalfW / natural : here === 'head' ? (M.b / 1.78) / natural : 1;
        scale *= natural * fix;
        const fit = att.slot !== def.slot ? def.alt?.[att.slot] : undefined;
        if (fit) {
          const inner = new THREE.Group();
          inner.add(content);
          if (fit.pos) content.position.set(fit.pos[0], fit.pos[1], fit.pos[2]);
          if (fit.rot) content.rotation.set(fit.rot[0] * D, fit.rot[1] * D, fit.rot[2] * D, 'XYZ');
          if (fit.scale) content.scale.setScalar(fit.scale);
          content = inner;
        }
      }
    }
    if (!content) continue;
    holder.add(content);
    const p = att.pos ?? [0, 0, 0];
    const r = att.rot ?? [0, 0, 0];
    holder.position.set(p[0], p[1], p[2]);
    holder.rotation.set(r[0] * D, r[1] * D, r[2] * D, 'XYZ');
    holder.scale.setScalar(scale);
    holder.userData = { attachment: att.uid };
    slot.add(holder);
    attachments[att.uid] = holder;
    if (att.slot === 'hand_l') grip.gripL = 1;
    if (att.slot === 'hand_r') grip.gripR = 1;
  }

  return {
    spec,
    root,
    rig,
    metrics: M,
    parts: P,
    meshes,
    slots,
    attachments,
    grip,
    dispose() {
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        if (m.userData.shared) return;
        m.geometry?.dispose();
      });
    },
  };
}
