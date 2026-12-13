/**
 * Surface garments — clothing cut out of the body's own surface.
 *
 * The base mesh ships with clean, low-poly "helper" surfaces that hug the
 * body (a full-body `tights` suit incl. socks, and a long `skirt` tube).
 * They go through the same morph / proportion pipeline as the skin, so a
 * garment made from them fits EVERY body and inherits real skin weights.
 *
 * A garment is described with the same vocabulary as the loft garments
 * (`shell(part, from, to)`, `skirt(...)`), see GarmentCtx. Here that becomes:
 *
 *   1. a scalar "inside-ness" field per vertex (metres; > 0 = cloth)
 *        vertical shells  : a height range (torso, legs, feet, neck)
 *        arm shells       : a range along the T-posed arm
 *      blended by how much a vertex belongs to the arm, so sleeves, armholes
 *      and crotches come out as smooth curves instead of ring seams
 *   2. the helper surface is CLIPPED along field = 0  -> clean hems
 *   3. pushed out along its normal by the garment thickness (thicker
 *      garments are also relaxed a little so they read as cloth, not paint)
 *   4. open edges get a rim back down to the skin
 *   5. skin that is well inside the cloth is reported as hidden, so the body
 *      mesh can drop those faces (no poke-through, fewer triangles)
 */
import * as THREE from 'three';
import type { BodyParts } from '../body';
import type { Part } from '../loft';
import { Geo, Sculpt } from './sculpt';

const K = 0.04; // field clamp (m): the blend zone between arm and body shells

interface VShell { yMin: number; yMax: number; side: number; off: number; grow?: (y: number) => number }
interface AShell { xMin: number; xMax: number; side: number; off: number; grow?: (x: number) => number }
interface SkirtReq { yTop: number; hemY: number; off: number; flare: number; openFront: boolean }
export interface Piece { color: THREE.Color; v: VShell[]; a: AShell[]; skirt?: SkirtReq }

const ARM_BONE = /UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little/;
const normalCache = new WeakMap<Sculpt, Record<string, Float32Array>>();

/** area-weighted vertex normals of one face group (indexed by base vertex) */
function groupNormals(sc: Sculpt, group: string): Float32Array {
  let cache = normalCache.get(sc);
  if (!cache) normalCache.set(sc, (cache = {}));
  if (cache[group]) return cache[group];
  const { quads, groups, vertexCount } = sc.data;
  const N = new Float32Array(vertexCount * 3);
  const p = sc.pos;
  const [start, count] = groups[group];
  for (let q = start; q < start + count; q++) {
    const a = quads[q * 4] * 3, b = quads[q * 4 + 1] * 3, c = quads[q * 4 + 2] * 3, d = quads[q * 4 + 3] * 3;
    // quad normal from its diagonals
    const ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2];
    const vx = p[d] - p[b], vy = p[d + 1] - p[b + 1], vz = p[d + 2] - p[b + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c, d]) N[i] += nx, N[i + 1] += ny, N[i + 2] += nz;
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l, N[i + 1] /= l, N[i + 2] /= l;
  }
  return (cache[group] = N);
}

export class SurfaceGarment {
  private pieces = new Map<string, Piece>();
  private armW: Float32Array;
  private xS: number; private xE: number; private xW: number;
  /** > 0 where the skin is safely covered by this garment (per base vertex) */
  hide: Float32Array;
  doubleSided = false;
  private soleColor?: THREE.Color;
  private covered!: Float32Array;

  constructor(private sc: Sculpt, private P: BodyParts) {
    const d = sc.data;
    const isArm = d.bones.map((b) => ARM_BONE.test(b));
    let armW = armCache.get(d);
    if (!armW) {
      armW = new Float32Array(d.vertexCount);
      for (let v = 0; v < d.vertexCount; v++) {
        let w = 0;
        for (let k = 0; k < 4; k++) if (isArm[d.skinIndex[v * 4 + k]]) w += d.skinWeight[v * 4 + k];
        armW[v] = w / 255;
      }
      armCache.set(d, armW);
    }
    this.armW = armW;
    this.xS = sc.joints.LeftUpperArm.x;
    this.xE = sc.joints.LeftLowerArm.x;
    this.xW = sc.joints.LeftHand.x;
    this.hide = new Float32Array(d.vertexCount).fill(-1);
  }

  /** can this loft part be expressed on the surface? */
  accepts(part: Part) {
    return /^(torso|neck|arm[LR]|leg[LR]|foot[LR]|thumb[LR])$/.test(part.name);
  }

  private piece(color: THREE.Color, off: number): Piece {
    const key = `${color.getHexString()}`;
    let p = this.pieces.get(key);
    if (!p) this.pieces.set(key, (p = { color, v: [], a: [] }));
    void off;
    return p;
  }

  /** `off` in metres; from/to in the loft part's own t */
  shell(part: Part, off: number, color: THREE.Color, from: number | undefined, to: number | undefined, grow?: (t: number) => number) {
    const M = this.sc.metrics;
    const name = part.name;
    const t0 = from ?? part.rings[0].t, t1 = to ?? part.rings[part.rings.length - 1].t;
    const side = name.endsWith('L') ? 1 : name.endsWith('R') ? -1 : 0;
    const piece = this.piece(color, off);
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    if (name === 'torso') {
      const y = (t: number) => M.U + (t * 1.13 - 0.1) * (M.neckY - M.U);
      const tOf = (yy: number) => ((yy - M.U) / (M.neckY - M.U) + 0.1) / 1.13;
      // t = 0 is the crotch: reach a little below it so the underside is closed
      piece.v.push({ yMin: t0 <= 0.001 ? y(0) - 0.035 * M.b : y(t0), yMax: y(t1), side: 0, off, grow: grow && ((yy) => grow(tOf(yy))) });
    } else if (name === 'neck') {
      const y = (t: number) => lerp(M.neckY, M.headY, t);
      piece.v.push({ yMin: y(t0) - 0.01, yMax: y(t1), side: 0, off });
    } else if (name.startsWith('leg')) {
      const knee = part.marks.knee;
      const kOf = (t: number) => (t <= knee ? t / knee : 1 + (t - knee) / (1 - knee));
      const y = (t: number) => { const k = kOf(t); return k <= 1 ? M.U - k * M.thighLen : M.U - M.thighLen - (k - 1) * M.shinLen; };
      const tOf = (yy: number) => { const k = yy > M.U - M.thighLen ? (M.U - yy) / M.thighLen : 1 + (M.U - M.thighLen - yy) / M.shinLen; return k <= 1 ? k * knee : knee + (k - 1) * (1 - knee); };
      // a leg that starts at the hip joins the torso shell: reach up to the waist
      piece.v.push({ yMin: y(t1), yMax: t0 <= 0.001 ? M.U + 0.05 * (M.neckY - M.U) : y(t0), side, off, grow: grow && ((yy) => grow(tOf(yy))) });
    } else if (name.startsWith('foot')) {
      piece.v.push({ yMin: -1, yMax: M.ankleH * 1.25, side, off });
    } else if (name.startsWith('arm')) {
      const { elbow, wrist } = part.marks;
      const kOf = (t: number) => (t <= elbow ? t / elbow : t <= wrist ? 1 + (t - elbow) / (wrist - elbow) : 2 + (t - wrist) / (1 - wrist));
      const x = (t: number) => { const k = kOf(t); return k <= 1 ? lerp(this.xS, this.xE, k) : k <= 2 ? lerp(this.xE, this.xW, k - 1) : this.xW + (k - 2) * M.handLen * 1.2; };
      const tOf = (xx: number) => (xx <= this.xE ? ((xx - this.xS) / (this.xE - this.xS)) * elbow : lerp(elbow, wrist, (xx - this.xE) / (this.xW - this.xE)));
      piece.a.push({ xMin: t0 <= 0.001 ? -1 : x(t0), xMax: x(t1), side, off, grow: grow && ((xx) => grow(tOf(xx))) });
    }
    // thumbs are part of the hand surface: nothing to add
  }

  skirt(yTop: number, hemY: number, off: number, flare: number, color: THREE.Color, openFront: boolean) {
    this.pieces.set(`skirt-${this.pieces.size}`, { color, v: [], a: [], skirt: { yTop, hemY, off, flare, openFront } });
    this.doubleSided = true;
  }

  private tightsTop() {
    const d = this.sc.data;
    const [start, count] = d.groups.tights;
    let top = -Infinity;
    for (let i = start * 4; i < (start + count) * 4; i++) top = Math.max(top, this.sc.pos[d.quads[i] * 3 + 1]);
    return top;
  }

  /** shoes: paint the underside of the foot shells as a sole and give it a welt */
  sole(color: THREE.Color) {
    this.soleColor = color;
  }

  /** field + thickness of a shell piece at a base vertex */
  private field(p: Piece, v: number, out: { off: number }): number {
    const pos = this.sc.pos;
    const x = pos[v * 3], y = pos[v * 3 + 1];
    const sx = x >= 0 ? 1 : -1;
    let fV = -K, offV = 0, fA = -K, offA = 0;
    for (const s of p.v) {
      if (s.side && x * s.side < -0.004) continue;
      const f = Math.min(y - s.yMin, s.yMax - y);
      if (f > fV) fV = f, offV = s.off * (s.grow ? s.grow(y) : 1);
    }
    const pa = this.armW[v];
    if (pa > 0) {
      const ax = Math.abs(x);
      for (const s of p.a) {
        if (s.side && s.side !== sx) continue;
        const f = Math.min(ax - s.xMin, s.xMax - ax);
        if (f > fA) fA = f, offA = s.off * (s.grow ? s.grow(ax) : 1);
      }
    }
    fV = Math.min(K, fV), fA = Math.min(K, fA);
    out.off = fA > fV && pa > 0.3 ? offA || offV : offV || offA;
    return pa * fA + (1 - pa) * fV;
  }

  /** this garment's pieces with their thickness (m); the outfit builds ALL pieces outermost-first */
  list(): { piece: Piece; off: number }[] {
    return [...this.pieces.values()].map((piece) => ({ piece, off: pieceOff(piece) }));
  }

  /**
   * Build one piece into `geo`.
   * `covered` (> 0 = under an outer layer) is shared by the whole outfit:
   * cloth that is safely underneath thicker cloth is dropped, then this
   * piece adds its own coverage for the layers below it.
   */
  build(geo: Geo, boneIndex: Record<string, number>, piece: Piece, covered: Float32Array) {
    this.covered = covered;
    this.buildPieces(geo, boneIndex, [piece]);
  }

  private buildPieces(geo: Geo, boneIndex: Record<string, number>, order: Piece[]) {
    const sc = this.sc;
    const M = sc.metrics;
    const n = sc.data.vertexCount;
    const tmp = { off: 0 };
    for (const p of order) {
      if (p.skirt) {
        const s = p.skirt;
        const f = new Float32Array(n), off = new Float32Array(n).fill(s.off);
        const gap = 0.022 * M.b;
        for (let v = 0; v < n; v++) {
          const x = sc.pos[v * 3], y = sc.pos[v * 3 + 1], z = sc.pos[v * 3 + 2];
          f[v] = Math.min(y - s.hemY, s.yTop - y);
          if (s.openFront && z > 0) f[v] = Math.min(f[v], Math.abs(x) - gap);
        }
        const flare = (pos: THREE.Vector3) => {
          const below = Math.min(1, Math.max(0, (M.U - pos.y) / (M.U - s.hemY + 1e-6)));
          const g = 1 + s.flare * below * below * (3 - 2 * below);
          pos.x *= g, pos.z *= g;
        };
        this.emit(geo, 'skirt', f, off, p.color, boneIndex, flare);
        // skin under a skirt stays (you can see up to the knees), except near the waist
        for (let v = 0; v < n; v++) this.hide[v] = Math.max(this.hide[v], Math.min(f[v] - 0.02, sc.pos[v * 3 + 1] - (M.U + 0.02 * M.b)));
        continue;
      }
      const f = new Float32Array(n), off = new Float32Array(n);
      let maxOff = 0;
      for (let v = 0; v < n; v++) {
        f[v] = this.field(p, v, tmp);
        off[v] = tmp.off;
        if (f[v] > 0 && tmp.off > maxOff) maxOff = tmp.off;
      }
      this.emit(geo, 'tights', f, off, p.color, boneIndex);
      // hands are not part of the tights: take them from the skin itself
      const hands = p.a.filter((s) => s.xMax > this.xW + 0.03);
      if (hands.length) {
        const fh = new Float32Array(n), oh = new Float32Array(n);
        const glove: Piece = { color: p.color, v: [], a: hands.map((s) => ({ ...s, xMin: Math.max(s.xMin, this.xW - 0.035) })) };
        for (let v = 0; v < n; v++) {
          fh[v] = this.armW[v] > 0.5 ? this.field(glove, v, tmp) : -1;
          oh[v] = tmp.off * 0.5;
        }
        this.emit(geo, 'body', fh, oh, p.color, boneIndex);
      }
      // only skin that the tights surface really covers may be dropped (it ends mid-neck)
      const margin = 0.012;
      const top = this.tightsTop() - 0.012;
      for (let v = 0; v < n; v++) {
        const h = Math.min(f[v] - margin, top - sc.pos[v * 3 + 1]);
        if (h > this.hide[v]) this.hide[v] = h;
        if (h > this.covered[v]) this.covered[v] = h;
      }
    }
  }

  /** clip a source group by `f`, offset it, add rims, append to geo */
  private emit(geo: Geo, group: string, f: Float32Array, off: Float32Array, color: THREE.Color, boneIndex: Record<string, number>, warp?: (p: THREE.Vector3) => void) {
    const sc = this.sc, d = sc.data;
    const N = groupNormals(sc, group);
    const map = d.bones.map((nm) => boneIndex[nm] ?? 0);
    // local vertex soup (before offsetting)
    const P0: number[] = [], NN: number[] = [], OFF: number[] = [], SI: number[] = [], SW: number[] = [];
    const tris: number[] = [];
    const vmap = new Map<number, number>();
    const emap = new Map<number, number>();
    const orig = (v: number) => {
      let i = vmap.get(v);
      if (i === undefined) {
        i = OFF.length;
        P0.push(sc.pos[v * 3], sc.pos[v * 3 + 1], sc.pos[v * 3 + 2]);
        NN.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
        OFF.push(off[v]);
        for (let k = 0; k < 4; k++) SI.push(map[d.skinIndex[v * 4 + k]]), SW.push(d.skinWeight[v * 4 + k] / 255);
        vmap.set(v, i);
      }
      return i;
    };
    /** new vertex where the field crosses zero between an inside (a) and outside (b) vertex */
    const cut = (a: number, b: number) => {
      const key = a < b ? a * 32768 + b : b * 32768 + a;
      let i = emap.get(key);
      if (i !== undefined) return i;
      const t = f[a] / (f[a] - f[b]);
      i = OFF.length;
      for (let k = 0; k < 3; k++) P0.push(sc.pos[a * 3 + k] + (sc.pos[b * 3 + k] - sc.pos[a * 3 + k]) * t);
      const nx = N[a * 3] + (N[b * 3] - N[a * 3]) * t, ny = N[a * 3 + 1] + (N[b * 3 + 1] - N[a * 3 + 1]) * t, nz = N[a * 3 + 2] + (N[b * 3 + 2] - N[a * 3 + 2]) * t;
      const l = Math.hypot(nx, ny, nz) || 1;
      NN.push(nx / l, ny / l, nz / l);
      OFF.push(off[a] || off[b]);
      const acc = new Map<number, number>();
      for (let k = 0; k < 4; k++) {
        acc.set(map[d.skinIndex[a * 4 + k]], (acc.get(map[d.skinIndex[a * 4 + k]]) ?? 0) + (d.skinWeight[a * 4 + k] / 255) * (1 - t));
        acc.set(map[d.skinIndex[b * 4 + k]], (acc.get(map[d.skinIndex[b * 4 + k]]) ?? 0) + (d.skinWeight[b * 4 + k] / 255) * t);
      }
      const top = [...acc.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4);
      const sum = top.reduce((s, e) => s + e[1], 0) || 1;
      for (let k = 0; k < 4; k++) SI.push(top[k]?.[0] ?? 0), SW.push((top[k]?.[1] ?? 0) / sum);
      emap.set(key, i);
      return i;
    };
    const tri = (a: number, b: number, c: number) => {
      const ia = f[a] > 0, ib = f[b] > 0, ic = f[c] > 0;
      const cnt = +ia + +ib + +ic;
      if (cnt === 0) return;
      if (cnt === 3) { tris.push(orig(a), orig(b), orig(c)); return; }
      // rotate so that `a` is the odd one out
      if (cnt === 1) {
        if (ib) [a, b, c] = [b, c, a]; else if (ic) [a, b, c] = [c, a, b];
        tris.push(orig(a), cut(a, b), cut(a, c));
      } else {
        if (!ib) [a, b, c] = [b, c, a]; else if (!ic) [a, b, c] = [c, a, b];
        // a is outside, b and c inside
        const ab = cut(b, a), ac = cut(c, a);
        tris.push(ab, orig(b), orig(c), ab, orig(c), ac);
      }
    };
    const cov = this.covered;
    const [start, count] = d.groups[group];
    for (let q = start; q < start + count; q++) {
      const a = d.quads[q * 4], b = d.quads[q * 4 + 1], c = d.quads[q * 4 + 2], e = d.quads[q * 4 + 3];
      if (f[a] <= 0 && f[b] <= 0 && f[c] <= 0 && f[e] <= 0) continue;
      if (group === 'tights' && cov[a] > 0 && cov[b] > 0 && cov[c] > 0 && cov[e] > 0) continue;
      tri(a, b, c);
      tri(a, c, e);
    }
    const nv = OFF.length;
    if (!tris.length) return;

    // offset
    const pos = new Float32Array(nv * 3);
    const v3 = new THREE.Vector3();
    for (let i = 0; i < nv; i++) {
      v3.set(P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]);
      if (warp) { warp(v3); P0[i * 3] = v3.x; P0[i * 3 + 1] = v3.y; P0[i * 3 + 2] = v3.z; }
      pos[i * 3] = v3.x + NN[i * 3] * OFF[i];
      pos[i * 3 + 1] = v3.y + NN[i * 3 + 1] * OFF[i];
      pos[i * 3 + 2] = v3.z + NN[i * 3 + 2] * OFF[i];
    }
    // boundary edges (used by exactly one triangle)
    const edges = new Map<number, [number, number]>();
    for (let t = 0; t < tris.length; t += 3) {
      for (let k = 0; k < 3; k++) {
        const a = tris[t + k], b = tris[t + (k + 1) % 3];
        const rev = b * 65536 + a;
        if (edges.has(rev)) edges.delete(rev); else edges.set(a * 65536 + b, [a, b]);
      }
    }
    const onEdge = new Uint8Array(nv);
    for (const [a, b] of edges.values()) onEdge[a] = onEdge[b] = 1;

    // relax thick garments so they read as cloth / plate instead of body paint
    const avgOff = OFF.reduce((s, x) => s + x, 0) / nv;
    const iters = avgOff > 0.012 ? 4 : avgOff > 0.008 ? 2 : avgOff > 0.0055 ? 1 : 0;
    if (iters) {
      const nb: number[][] = Array.from({ length: nv }, () => []);
      for (let t = 0; t < tris.length; t += 3) {
        for (let k = 0; k < 3; k++) nb[tris[t + k]].push(tris[t + (k + 1) % 3], tris[t + (k + 2) % 3]);
      }
      const next = new Float32Array(nv * 3);
      for (let it = 0; it < iters; it++) {
        for (let i = 0; i < nv; i++) {
          const l = nb[i];
          if (onEdge[i] || !l.length) { next[i * 3] = pos[i * 3]; next[i * 3 + 1] = pos[i * 3 + 1]; next[i * 3 + 2] = pos[i * 3 + 2]; continue; }
          let x = 0, y = 0, z = 0;
          for (const j of l) x += pos[j * 3], y += pos[j * 3 + 1], z += pos[j * 3 + 2];
          x = (pos[i * 3] + x / l.length) / 2; y = (pos[i * 3 + 1] + y / l.length) / 2; z = (pos[i * 3 + 2] + z / l.length) / 2;
          // never sink back towards the skin
          const dot = (x - P0[i * 3]) * NN[i * 3] + (y - P0[i * 3 + 1]) * NN[i * 3 + 1] + (z - P0[i * 3 + 2]) * NN[i * 3 + 2];
          const lack = OFF[i] - dot;
          if (lack > 0) x += NN[i * 3] * lack, y += NN[i * 3 + 1] * lack, z += NN[i * 3 + 2] * lack;
          next[i * 3] = x; next[i * 3 + 1] = y; next[i * 3 + 2] = z;
        }
        pos.set(next);
      }
    }

    // append
    const base = geo.count;
    const rimColor = color.clone().multiplyScalar(0.72);
    const soleH = this.soleColor && group === 'tights' ? this.sc.metrics.ankleH * 0.45 : -1;
    const skin = (i: number) => [SI.slice(i * 4, i * 4 + 4), SW.slice(i * 4, i * 4 + 4)] as const;
    const place = (i: number) => {
      const sole = P0[i * 3 + 1] < soleH;
      const welt = sole ? 0.004 : 0;
      return v3.set(pos[i * 3] + NN[i * 3] * welt, Math.max(0.0015, pos[i * 3 + 1]), pos[i * 3 + 2] + NN[i * 3 + 2] * welt);
    };
    for (let i = 0; i < nv; i++) {
      const p = place(i);
      geo.vert(p, P0[i * 3 + 1] < soleH ? this.soleColor! : color, ...skin(i));
    }
    for (const t of tris) geo.idx.push(base + t);
    // rims use their own copies of the edge vertices, so the hem stays crisp
    const outer = new Map<number, number>();
    const outerOf = (i: number) => {
      let j = outer.get(i);
      if (j === undefined) outer.set(i, (j = geo.vert(place(i), rimColor, ...skin(i))));
      return j;
    };
    const inner = new Map<number, number>();
    const innerOf = (i: number) => {
      let j = inner.get(i);
      if (j === undefined) {
        v3.set(P0[i * 3] - NN[i * 3] * 0.002, Math.max(0.001, P0[i * 3 + 1] - NN[i * 3 + 1] * 0.002), P0[i * 3 + 2] - NN[i * 3 + 2] * 0.002);
        j = geo.vert(v3, rimColor, ...skin(i));
        inner.set(i, j);
      }
      return j;
    };
    for (const [a, b] of edges.values()) {
      const oa = outerOf(a), ob = outerOf(b), ia = innerOf(a), ib = innerOf(b);
      geo.idx.push(ob, oa, ia, ob, ia, ib);
    }
  }
}

const armCache = new WeakMap<object, Float32Array>();
const pieceOff = (p: Piece) => Math.max(0, ...p.v.map((s) => s.off), ...p.a.map((s) => s.off), p.skirt ? p.skirt.off + 0.02 : 0);
