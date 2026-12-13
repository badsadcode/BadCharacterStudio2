/**
 * GLB export. Works in the browser and (with cli/polyfill.ts) in Node.
 *
 * File layout:
 *   <character name>
 *   ├─ Root (bone) ─ Hips ─ ...           one shared skeleton
 *   │    └─ slot_* empties under bones    attachment sockets
 *   │         └─ att_* / item meshes      equipped items (optional)
 *   ├─ Body, Hair, Garment_*              SkinnedMeshes, vertex coloured
 *   animations: one glTF animation per clip, named by clip id
 */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { CharacterSpec, cloneSpec } from './spec';
import { buildCharacter } from './build';
import { loadBodyData } from './mh/data';
import { ALL_CLIPS, bakeClip } from './anim';

export interface ExportResult {
  glb: ArrayBuffer;
  stats: { triangles: number; vertices: number; bones: number; meshes: number; clips: number; bytes: number };
}

export function bakeClips(spec: CharacterSpec, built: ReturnType<typeof buildCharacter>): THREE.AnimationClip[] {
  const wanted = spec.export.clips === 'all' ? null : new Set(spec.export.clips);
  return ALL_CLIPS.filter((c) => !wanted || wanted.has(c.id)).map((def) =>
    bakeClip(def, built.metrics, built.rig, { fps: spec.export.fps, rootMotion: spec.export.rootMotion, ...built.grip }),
  );
}

export async function exportGLB(input: CharacterSpec): Promise<ExportResult> {
  if (input.style?.body !== 'primitive') await loadBodyData();
  const spec = cloneSpec(input);
  if (!spec.export.includeAttachments) spec.attachments = [];
  const built = buildCharacter(spec);
  const root = built.root;
  if (!spec.export.includeSlots) {
    for (const slot of Object.values(built.slots)) if (slot.children.length === 0) slot.removeFromParent();
  }
  const clips = bakeClips(spec, built);
  // embed the recipe so the file can be re-opened in the studio (custom asset blobs left out)
  root.userData = { generator: 'Bad Character Studio', bcsSpec: { ...spec, assets: {} } };
  root.updateMatrixWorld(true);

  let triangles = 0, vertices = 0, meshes = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    meshes++;
    vertices += m.geometry.attributes.position.count;
    triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  });

  const exporter = new GLTFExporter();
  const glb = (await exporter.parseAsync(root, { binary: true, animations: clips, onlyVisible: false })) as ArrayBuffer;
  built.dispose();
  return { glb, stats: { triangles, vertices, bones: built.rig.bones.length, meshes, clips: clips.length, bytes: glb.byteLength } };
}
