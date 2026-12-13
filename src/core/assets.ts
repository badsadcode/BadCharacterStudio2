/**
 * Custom assets: GLB files the user imported (modelled in Blender, etc.).
 * They live in the spec as base64 and are parsed once into templates here.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CharacterSpec } from './spec';

const cache = new Map<string, THREE.Object3D>();
const pending = new Map<string, Promise<void>>();

export function getAsset(id: string): THREE.Object3D | undefined {
  return cache.get(id);
}

export function base64ToBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

export function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(s);
}

/** Parse every custom asset referenced by the spec (no-op for cached ones). */
export async function ensureAssets(spec: CharacterSpec): Promise<void> {
  const jobs: Promise<void>[] = [];
  for (const [id, asset] of Object.entries(spec.assets)) {
    if (cache.has(id)) continue;
    if (!pending.has(id)) {
      const job = new Promise<void>((resolve) => {
        new GLTFLoader().parse(
          base64ToBuffer(asset.data),
          '',
          (gltf) => {
            const scene = gltf.scene;
            scene.name = asset.name;
            scene.traverse((o) => {
              o.userData.shared = true; // geometry is shared between clones; never dispose it
              const m = o as THREE.Mesh;
              if (m.isMesh) {
                m.castShadow = true;
                m.receiveShadow = true;
              }
            });
            cache.set(id, scene);
            resolve();
          },
          (err) => {
            console.warn(`Could not parse custom asset "${asset.name}"`, err);
            resolve();
          },
        );
      });
      pending.set(id, job);
    }
    jobs.push(pending.get(id)!);
  }
  await Promise.all(jobs);
}

export function newAssetId(): string {
  return 'asset_' + Math.random().toString(36).slice(2, 10);
}
