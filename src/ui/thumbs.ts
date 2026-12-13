/** Lazy item thumbnails rendered with one small shared offscreen renderer. */
import * as THREE from 'three';
import { ItemDef, buildItem } from '../core/items';

const cache = new Map<string, string>();
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene, camera: THREE.PerspectiveCamera;
const queue: [ItemDef, HTMLImageElement][] = [];
let busy = false;

function setup() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(128, 128);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  scene.add(new THREE.HemisphereLight('#ffffff', '#555566', 2.2));
  const d = new THREE.DirectionalLight('#ffffff', 2.5);
  d.position.set(2, 3, 4);
  scene.add(d);
}

function render(def: ItemDef): string {
  if (!renderer) setup();
  const g = buildItem(def);
  scene.add(g);
  const box = new THREE.Box3().setFromObject(g);
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).length() / 2 || 1;
  camera.position.set(c.x + r * 1.9, c.y + r * 1.1, c.z + r * 2.9);
  camera.lookAt(c);
  renderer!.render(scene, camera);
  const url = renderer!.domElement.toDataURL('image/png');
  scene.remove(g);
  g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  return url;
}

function pump() {
  if (busy) return;
  busy = true;
  const step = () => {
    for (let i = 0; i < 4 && queue.length; i++) {
      const [def, img] = queue.shift()!;
      if (!cache.has(def.id)) {
        try { cache.set(def.id, render(def)); } catch (e) { console.warn('thumb failed', def.id, e); cache.set(def.id, ''); }
      }
      img.src = cache.get(def.id)!;
    }
    if (queue.length) requestAnimationFrame(step);
    else busy = false;
  };
  requestAnimationFrame(step);
}

export function itemThumb(def: ItemDef, img: HTMLImageElement) {
  const hit = cache.get(def.id);
  if (hit) { img.src = hit; return; }
  queue.push([def, img]);
  pump();
}
