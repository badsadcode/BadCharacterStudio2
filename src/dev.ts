import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { defaultSpec, normalizeSpec } from './core/spec';
import { buildCharacter } from './core/build';
import { loadBodyData } from './core/mh/data';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.style.margin = '0';
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#2a2d35');
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 100);
camera.position.set(1.6, 1.4, 4);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.95, 0);
controls.update();
scene.add(new THREE.HemisphereLight('#ffffff', '#40444f', 1.6));
const sun = new THREE.DirectionalLight('#fff', 2.2);
sun.position.set(2, 4, 3);
scene.add(sun);
scene.add(new THREE.GridHelper(6, 12, '#555', '#3a3d45'));
await loadBodyData();
let built = buildCharacter(defaultSpec());
scene.add(built.root);
(window as any).dbg = {
  THREE, scene, camera, controls,
  set(spec: any) {
    scene.remove(built.root);
    built = buildCharacter(normalizeSpec(spec));
    scene.add(built.root);
    return built;
  },
  get built() { return built; },
};
renderer.setAnimationLoop(() => renderer.render(scene, camera));

import { ALL_CLIPS, CLIP_BY_ID, solvePose, applySolved } from './core/anim';
let strip: any[] = [];
(window as any).dbg.strip = (clipId: string, n = 6, spec: any = {}, spacing = 0.9, t0 = 0, t1 = 1, rotY = Math.PI / 2) => {
  scene.remove(built.root);
  strip.forEach((b) => scene.remove(b.root));
  strip = [];
  const def = CLIP_BY_ID[clipId];
  for (let i = 0; i < n; i++) {
    const b = buildCharacter(normalizeSpec(spec));
    const fn = def.build(b.metrics);
    const pose = { ...fn(t0 + ((t1 - t0) * i) / (def.loop ? n : n - 1)) };
    if (def.loop) { pose.root = [0, 0, 0]; }
    applySolved(solvePose(pose, b.metrics, b.rig), b.rig);
    b.root.position.x = (i - (n - 1) / 2) * spacing;
    b.root.rotation.y = rotY;
    scene.add(b.root);
    strip.push(b);
  }
  return ALL_CLIPS.length;
};

// --- item preview helpers -------------------------------------------------
import { ITEMS, ITEM_BY_ID, buildItem } from './core/items';
let extra: THREE.Object3D[] = [];
const clearAll = () => {
  scene.remove(built.root);
  strip.forEach((b) => scene.remove(b.root));
  extra.forEach((o) => scene.remove(o));
  strip = [];
  extra = [];
};
Object.assign((window as any).dbg, {
  items: () => ITEMS.map((i) => `${i.id} [${i.category}] -> ${i.slot}`),
  /** show one item alone at the origin with axes (red X, green Y, blue Z); size = metres or head units */
  item(id: string) {
    clearAll();
    const g = buildItem(ITEM_BY_ID[id]);
    const ax = new THREE.AxesHelper(0.5);
    scene.add(g, ax);
    extra.push(g, ax);
    const box = new THREE.Box3().setFromObject(g);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const r = Math.max(size.x, size.y, size.z) || 1;
    camera.position.set(c.x + r * 1.3, c.y + r * 0.7, c.z + r * 1.8);
    controls.target.copy(c);
    controls.update();
    return { size: size.toArray().map((v) => +v.toFixed(3)), min: box.min.toArray().map((v) => +v.toFixed(3)), max: box.max.toArray().map((v) => +v.toFixed(3)) };
  },
  /** put items on a character: wear([{item:'sword_arming'}, {item:'hat_wizard', slot:'head'}], 'idle', 0.2, spec) */
  wear(list: { item: string; slot?: string }[], clip = 'idle', t = 0, spec: any = {}) {
    clearAll();
    spec = { ...spec, attachments: list.map((a, i) => ({ uid: 'u' + i, item: a.item, slot: a.slot ?? ITEM_BY_ID[a.item].slot })) };
    built = buildCharacter(normalizeSpec(spec));
    const def = CLIP_BY_ID[clip];
    const pose = { ...def.build(built.metrics)(t) };
    if (def.loop) pose.root = [0, 0, 0];
    applySolved(solvePose(pose, built.metrics, built.rig, built.grip), built.rig);
    scene.add(built.root);
    return Object.keys(built.attachments).length;
  },
});

/** several different characters side by side: lineup([{outfit:[{id:'tshirt'}]}, ...], 0.9, 'idle', 0) */
(window as any).dbg.lineup = (specs: any[], spacing = 0.9, clip = '', t = 0, rotY = 0) => {
  (window as any).dbg.strip('idle', 0);
  scene.remove(built.root);
  specs.forEach((sp, i) => {
    const b = buildCharacter(normalizeSpec(sp));
    if (clip) {
      const def = CLIP_BY_ID[clip];
      const pose = { ...def.build(b.metrics)(t) };
      if (def.loop) pose.root = [0, 0, 0];
      applySolved(solvePose(pose, b.metrics, b.rig, b.grip), b.rig);
    }
    b.root.position.x = (i - (specs.length - 1) / 2) * spacing;
    b.root.rotation.y = rotY;
    scene.add(b.root);
    strip.push(b);
  });
  return specs.length;
};
