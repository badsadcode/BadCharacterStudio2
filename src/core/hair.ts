/**
 * Hair and beards: shells grown from the head rings plus a few extras.
 */
import * as THREE from 'three';
import type { CharacterSpec } from './spec';
import type { Metrics } from './skeleton';
import { MeshBuilder, offsetRing, Weights } from './loft';
import { BodyParts, partSegments, shade, styleExponent } from './body';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sm = (x: number) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
const HEAD: Weights = [['Head', 1]];

export function buildHair(mb: MeshBuilder, P: BodyParts, M: Metrics, spec: CharacterSpec) {
  const style = spec.features.hair;
  const col = new THREE.Color(spec.colors.hair);
  const hh = M.hh;
  const seg = partSegments(spec, 'head');
  const exponent = styleExponent(spec);
  const domeSteps = Math.max(1, Math.round(3 * spec.style.detail * Math.min(1, seg / 10)));
  const cr = M.body.cranium;

  /** scalp shell; `line` returns the lowest f covered at a given angle */
  const scalp = (thick: number, line: (cu: number, sv: number) => number, puff = 0) => {
    const rings = P.head.rings
      .filter((r) => r.t > 0.05)
      .map((r) => offsetRing(r, thick * hh * (1 + puff * sm((r.t - 0.5) / 0.4))));
    mb.tube(
      { rings, domeEnd: (P.head.domeEnd ?? 0) + thick * hh },
      { segments: seg, exponent, color: col, domeSteps, mask: (t, cu, sv) => t >= line(cu, sv) },
    );
  };
  const line = (front: number, side: number, back: number) => (_cu: number, sv: number) =>
    sv > 0 ? lerp(side, front, sm(sv * 1.15)) : lerp(side, back, sm(-sv * 1.3));
  const backOfHead = (f: number, out = 1) => V(0, M.chinY + f * hh, M.headZ - M.headHalfD * out * cr);

  switch (style) {
    case 'bald':
      break;
    case 'buzz':
      scalp(0.012, line(0.76, 0.56, 0.3));
      break;
    case 'short':
      scalp(0.04, line(0.74, 0.54, 0.26), 0.3);
      break;
    case 'sidepart': {
      const base = line(0.74, 0.52, 0.24);
      scalp(0.055, (cu, sv) => base(cu, sv) - (sv > 0.2 && cu > -0.1 ? 0.09 * sm(cu + 0.4) : 0), 0.5);
      break;
    }
    case 'bob':
      scalp(0.07, line(0.68, 0.14, 0.1), 0.2);
      break;
    case 'long': {
      scalp(0.06, line(0.7, 0.2, 0.12), 0.2);
      const w = M.headHalfW * 1.05;
      const pts = [
        backOfHead(0.42, 0.72),
        V(0, M.headY - hh * 0.05, -M.headHalfD * 0.75),
        V(0, M.neckY - hh * 0.02, -M.r.chestD * 0.82),
        V(0, M.upperChestY + (M.neckY - M.upperChestY) * 0.45, -M.r.chestD * 1.06),
        V(0, M.upperChestY - hh * 0.25, -M.r.chestD * 1.1),
      ];
      mb.curve(
        pts,
        [[w * 0.92, hh * 0.1], [w * 0.95, hh * 0.09], [w * 1.0, hh * 0.07], [w * 0.92, hh * 0.05], [w * 0.6, hh * 0.03]],
        [HEAD, [['Head', 0.6], ['Neck', 0.4]], [['Neck', 0.5], ['UpperChest', 0.5]], [['UpperChest', 1]], [['UpperChest', 0.6], ['Chest', 0.4]]],
        col,
        Math.max(6, seg - 4),
        { up: V(0, 0, -1), exponent: 2.6 },
      );
      break;
    }
    case 'ponytail': {
      scalp(0.035, line(0.74, 0.5, 0.24), 0.2);
      const a = backOfHead(0.72, 0.92);
      const pts = [a, a.clone().add(V(0, hh * 0.06, -hh * 0.16)), a.clone().add(V(0, -hh * 0.14, -hh * 0.3)), a.clone().add(V(0, -hh * 0.5, -hh * 0.3)), a.clone().add(V(0, -hh * 0.82, -hh * 0.2))];
      mb.curve(pts, [hh * 0.07, hh * 0.1, hh * 0.11, hh * 0.085, hh * 0.02], HEAD, col, 8);
      mb.ellipsoid(a.clone().add(V(0, hh * 0.02, -hh * 0.07)), V(hh * 0.085, hh * 0.085, hh * 0.05), 'Head', shade(col, -0.3), 8);
      break;
    }
    case 'bun': {
      scalp(0.035, line(0.74, 0.5, 0.24), 0.2);
      mb.ellipsoid(backOfHead(0.84, 0.72).add(V(0, hh * 0.06, -hh * 0.04)), V(hh * 0.17, hh * 0.15, hh * 0.16), 'Head', col, 10);
      break;
    }
    case 'topknot': {
      scalp(0.014, line(0.78, 0.58, 0.34));
      const c = V(0, M.crownY + hh * 0.05 * cr, M.headZ - M.headHalfD * 0.12);
      mb.ellipsoid(c, V(hh * 0.1, hh * 0.12, hh * 0.1), 'Head', col, 8);
      break;
    }
    case 'mohawk': {
      scalp(0.01, line(0.78, 0.6, 0.36));
      const pts: THREE.Vector3[] = [];
      const rad: [number, number][] = [];
      const n = 8;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const a = lerp(-0.95, 1.95, k);
        const h = hh * 0.2 * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.08)) ** 0.6;
        const dir = V(0, Math.cos(a), -Math.sin(a));
        const base = V(0, M.chinY + hh * 0.6 + Math.cos(a) * hh * 0.38 * cr, M.headZ - M.headHalfD * 0.03 - Math.sin(a) * M.headHalfD * 0.96 * cr);
        pts.push(base.addScaledVector(dir, h * 0.5));
        rad.push([hh * 0.035, h * 0.5 + hh * 0.03]);
      }
      mb.curve(pts, rad, HEAD, col, 6, { up: V(0, 1, 0.01), exponent: 2.4 });
      break;
    }
    case 'spiky': {
      scalp(0.03, line(0.74, 0.52, 0.26), 0.2);
      const spikes: [number, number, number][] = [
        [0, 0.15, 1], [0.5, 0.25, 0.9], [-0.5, 0.25, 0.9], [0.25, 0.75, 1.1], [-0.25, 0.75, 1.1], [0.75, 0.8, 0.9], [-0.75, 0.8, 0.9],
        [0, 1.25, 1.1], [0.5, 1.4, 1], [-0.5, 1.4, 1], [0, 1.9, 0.9], [0.45, 2.0, 0.8], [-0.45, 2.0, 0.8],
      ];
      for (const [side, a0, len] of spikes) {
        const a = a0 - 0.75;
        const dir = V(side * 0.7, Math.cos(a), -Math.sin(a)).normalize();
        const base = V(dir.x * M.headHalfW * 0.75, M.chinY + hh * 0.62 + dir.y * hh * 0.33 * cr, M.headZ + dir.z * M.headHalfD * 0.85 * cr);
        mb.curve([base, base.clone().addScaledVector(dir, hh * 0.24 * len)], [hh * 0.085, hh * 0.006], HEAD, col, 5);
      }
      break;
    }
    case 'afro':
      mb.ellipsoid(
        V(0, M.chinY + hh * 0.8, M.headZ - M.headHalfD * 0.24),
        V(M.headHalfW * 1.5 * cr, hh * 0.44 * cr, M.headHalfD * 1.36 * cr),
        'Head', col, Math.max(8, seg),
      );
      break;
  }

  // ------------------------------------------------------------ beards
  const beard = spec.features.beard;
  if (beard === 'none') return;
  const face = (tMax: number, front: number, thick: number, c = col, side = 2) => {
    const rings = P.head.rings.filter((r) => r.t < tMax + 0.12).map((r) => offsetRing(r, thick * hh));
    mb.tube(
      { rings, domeStart: (P.head.domeStart ?? 0) + thick * hh },
      {
        segments: seg, exponent, color: c, domeSteps,
        mask: (t, cu, sv) => sv > front && Math.abs(cu) < side && t < tMax - (1 - sv) * 0.1,
      },
    );
  };
  const mustache = () => {
    for (const s of [1, -1]) {
      const pts = [0.02, 0.14, 0.26, 0.34].map((x, i) => P.facePoint(0.262 - [0, 0.004, 0.02, 0.045][i], s * x * M.body.mouthWidth, hh * 0.012));
      mb.curve(pts, [[hh * 0.03, hh * 0.022], [hh * 0.03, hh * 0.022], [hh * 0.022, hh * 0.016], [hh * 0.006, hh * 0.005]], HEAD, col, 5, { up: V(0, 1, 0) });
    }
  };
  if (beard === 'stubble') face(0.36, -0.1, 0.004, new THREE.Color(spec.colors.skin).lerp(col, 0.45));
  if (beard === 'goatee') { face(0.19, 0.55, 0.03, col, 0.5); mustache(); }
  if (beard === 'full' || beard === 'long') { face(0.36, -0.15, 0.035); mustache(); }
  if (beard === 'long') {
    const a = P.facePoint(0.05, 0, -hh * 0.06);
    mb.curve(
      [a, a.clone().add(V(0, -hh * 0.2, hh * 0.02)), a.clone().add(V(0, -hh * 0.48, hh * 0.03))],
      [[M.headHalfW * 0.6, hh * 0.13], [M.headHalfW * 0.5, hh * 0.1], [hh * 0.02, hh * 0.02]],
      HEAD, col, 8, { up: V(0, 0, 1) },
    );
  }
  if (beard === 'mustache') mustache();
}
