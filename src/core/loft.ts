/**
 * Lofting: every organic shape in the studio (limbs, torso, head, clothes,
 * hair) is a "tube" — a stack of superellipse rings skinned to bones.
 *
 * Because clothes are built from the very same rings as the body (just
 * offset outwards) they fit every body shape and deform identically,
 * so nothing ever pokes through.
 */
import * as THREE from 'three';

export type Weights = [bone: string, weight: number][];
export type WeightFn = (cu: number, sv: number) => Weights;

export interface Ring {
  /** centre */
  c: THREE.Vector3;
  /** unit axes spanning the ring plane */
  u: THREE.Vector3;
  v: THREE.Vector3;
  /** radii along u / v; a pair is [negative side, positive side] */
  ru: number | [number, number];
  rv: number | [number, number];
  /** bone weights — constant for the ring or a function of the angle */
  w: Weights | WeightFn;
  /** 0..1 parameter along the part (used to crop garments) */
  t: number;
  /** superellipse exponent multiplier for this ring */
  e?: number;
  /** optional per-vertex displacement */
  mod?: (p: THREE.Vector3, cu: number, sv: number) => void;
  color?: THREE.Color;
}

export interface Part {
  name: string;
  rings: Ring[];
  /** depth of a rounded cap at the start / end; 0 = flat cap, undefined = open */
  domeStart?: number;
  domeEnd?: number;
  /** named t positions, e.g. { elbow: 0.45, wrist: 0.8 } */
  marks: Record<string, number>;
}

const pair = (r: number | [number, number]): [number, number] => (typeof r === 'number' ? [r, r] : r);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function evalWeights(w: Weights | WeightFn, cu: number, sv: number): Weights {
  return typeof w === 'function' ? w(cu, sv) : w;
}

export function mixWeights(a: Weights, b: Weights, k: number): Weights {
  const m = new Map<string, number>();
  for (const [n, x] of a) m.set(n, (m.get(n) ?? 0) + x * (1 - k));
  for (const [n, x] of b) m.set(n, (m.get(n) ?? 0) + x * k);
  return [...m.entries()].filter(([, x]) => x > 1e-4);
}

export function lerpRing(a: Ring, b: Ring, k: number): Ring {
  const [au0, au1] = pair(a.ru);
  const [bu0, bu1] = pair(b.ru);
  const [av0, av1] = pair(a.rv);
  const [bv0, bv1] = pair(b.rv);
  const mods = [a.mod, b.mod];
  return {
    c: a.c.clone().lerp(b.c, k),
    u: a.u.clone().lerp(b.u, k).normalize(),
    v: a.v.clone().lerp(b.v, k).normalize(),
    ru: [lerp(au0, bu0, k), lerp(au1, bu1, k)],
    rv: [lerp(av0, bv0, k), lerp(av1, bv1, k)],
    w: (cu, sv) => mixWeights(evalWeights(a.w, cu, sv), evalWeights(b.w, cu, sv), k),
    t: lerp(a.t, b.t, k),
    e: lerp(a.e ?? 1, b.e ?? 1, k),
    mod: mods[k < 0.5 ? 0 : 1],
    color: a.color,
  };
}

/** Keep only the rings between t0 and t1 (interpolating new end rings). */
export function cropRings(rings: Ring[], t0: number, t1: number): Ring[] {
  const out: Ring[] = [];
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    const prev = rings[i - 1];
    if (prev && prev.t < t0 && r.t > t0) out.push(lerpRing(prev, r, (t0 - prev.t) / (r.t - prev.t)));
    if (prev && prev.t < t1 && r.t > t1) out.push(lerpRing(prev, r, (t1 - prev.t) / (r.t - prev.t)));
    if (r.t >= t0 - 1e-6 && r.t <= t1 + 1e-6) out.push(r);
  }
  out.sort((a, b) => a.t - b.t);
  return out;
}

/** Grow (or shrink) a ring outwards — the basis of every garment. */
export function offsetRing(r: Ring, d: number | ((cu: number, sv: number) => number)): Ring {
  if (typeof d === 'function') {
    const base = r.mod;
    return {
      ...r,
      mod: (p, cu, sv) => {
        base?.(p, cu, sv);
        const n = p.clone().sub(r.c);
        const len = n.length() || 1;
        p.addScaledVector(n, d(cu, sv) / len);
      },
    };
  }
  const [u0, u1] = pair(r.ru);
  const [v0, v1] = pair(r.rv);
  return { ...r, ru: [Math.max(1e-4, u0 + d), Math.max(1e-4, u1 + d)], rv: [Math.max(1e-4, v0 + d), Math.max(1e-4, v1 + d)] };
}

export interface TubeOptions {
  segments: number;
  /** base superellipse exponent (2 = ellipse, large = box) */
  exponent: number;
  color: THREE.Color;
  /** number of extra rings in rounded caps */
  domeSteps?: number;
  /** drop quads whose centre fails the mask (t along part, cu/sv around) */
  mask?: (t: number, cu: number, sv: number) => boolean;
  /** render both sides (emits reversed faces too) — for open sheets like capes */
  doubleSided?: boolean;
}

/**
 * Accumulates skinned, vertex-coloured triangles.
 * One builder becomes one SkinnedMesh (body, a garment, hair...).
 */
export class MeshBuilder {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  private vw: Weights[] = [];

  get vertexCount() {
    return this.pos.length / 3;
  }

  vertex(p: THREE.Vector3, w: Weights, c: THREE.Color): number {
    this.pos.push(p.x, p.y, p.z);
    this.col.push(c.r, c.g, c.b);
    this.vw.push(w);
    return this.vw.length - 1;
  }

  tri(a: number, b: number, c: number, flip = false) {
    if (flip) this.idx.push(a, c, b);
    else this.idx.push(a, b, c);
  }

  quad(a: number, b: number, c: number, d: number, flip = false) {
    this.tri(a, b, c, flip);
    this.tri(a, c, d, flip);
  }

  /** Loft a tube through the rings of a part. */
  tube(part: Pick<Part, 'rings' | 'domeStart' | 'domeEnd'>, o: TubeOptions) {
    let rings = part.rings;
    if (rings.length < 2) return;
    const steps = o.domeSteps ?? 3;
    const axisOf = (r: Ring) => new THREE.Vector3().crossVectors(r.u, r.v);
    const dome = (r: Ring, depth: number, sign: number): Ring[] => {
      const out: Ring[] = [];
      const ax = axisOf(r);
      const [u0, u1] = pair(r.ru);
      const [v0, v1] = pair(r.rv);
      for (let i = 1; i <= steps; i++) {
        const a = (i / (steps + 0.35)) * (Math.PI / 2);
        const k = Math.cos(a);
        out.push({
          ...r,
          c: r.c.clone().addScaledVector(ax, sign * depth * Math.sin(a)),
          ru: [u0 * k, u1 * k],
          rv: [v0 * k, v1 * k],
          t: r.t + sign * 1e-4 * i,
          mod: undefined,
        });
      }
      return out;
    };
    // tube direction relative to ring axis decides the winding
    const dir = rings[rings.length - 1].c.clone().sub(rings[0].c);
    const along = Math.sign(dir.dot(axisOf(rings[0]))) || 1;
    const head = part.domeStart ? dome(rings[0], part.domeStart, -along).reverse() : [];
    const tail = part.domeEnd ? dome(rings[rings.length - 1], part.domeEnd, along) : [];
    rings = [...head, ...rings, ...tail];

    const n = Math.max(3, o.segments);
    const phase = Math.PI / n - Math.PI / 2; // symmetric left/right, seam at the back
    const rows: number[][] = [];
    const tmp = new THREE.Vector3();
    const cs: [number, number][] = [];
    for (let j = 0; j < n; j++) {
      const th = phase + (j / n) * Math.PI * 2;
      cs.push([Math.cos(th), Math.sin(th)]);
    }
    for (const r of rings) {
      const row: number[] = [];
      const ex = Math.max(1.2, o.exponent * (r.e ?? 1));
      const [u0, u1] = pair(r.ru);
      const [v0, v1] = pair(r.rv);
      for (let j = 0; j < n; j++) {
        const [cu, sv] = cs[j];
        const pu = Math.sign(cu) * Math.pow(Math.abs(cu), 2 / ex);
        const pv = Math.sign(sv) * Math.pow(Math.abs(sv), 2 / ex);
        tmp.copy(r.c)
          .addScaledVector(r.u, pu * (pu < 0 ? u0 : u1))
          .addScaledVector(r.v, pv * (pv < 0 ? v0 : v1));
        r.mod?.(tmp, cu, sv);
        row.push(this.vertex(tmp, evalWeights(r.w, cu, sv), r.color ?? o.color));
      }
      rows.push(row);
    }
    // back faces get their own vertices so normals don't cancel out
    const backRows: number[][] = o.doubleSided
      ? rows.map((row) => row.map((i) => {
          this.pos.push(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
          this.col.push(this.col[i * 3] * 0.7, this.col[i * 3 + 1] * 0.7, this.col[i * 3 + 2] * 0.7);
          this.vw.push(this.vw[i]);
          return this.vw.length - 1;
        }))
      : [];
    const flip = along < 0;
    for (let i = 0; i < rows.length - 1; i++) {
      const tm = (rings[i].t + rings[i + 1].t) / 2;
      for (let j = 0; j < n; j++) {
        const j2 = (j + 1) % n;
        if (o.mask) {
          const mc = (cs[j][0] + cs[j2][0]) / 2;
          const ms = (cs[j][1] + cs[j2][1]) / 2;
          const l = Math.hypot(mc, ms) || 1;
          if (!o.mask(tm, mc / l, ms / l)) continue;
        }
        const a = rows[i][j], b = rows[i][j2], c = rows[i + 1][j2], d = rows[i + 1][j];
        this.quad(a, b, c, d, flip);
        if (o.doubleSided) this.quad(backRows[i][j], backRows[i][j2], backRows[i + 1][j2], backRows[i + 1][j], !flip);
      }
    }
    const cap = (ringIdx: number, reverse: boolean) => {
      const r = rings[ringIdx];
      if (o.mask && !o.mask(r.t, 0, 0)) return;
      const centre = this.vertex(r.c, evalWeights(r.w, 0, 0), r.color ?? o.color);
      const row = rows[ringIdx];
      for (let j = 0; j < n; j++) this.tri(centre, row[(j + 1) % n], row[j], reverse !== flip);
    };
    if (part.domeStart !== undefined) cap(0, false);
    if (part.domeEnd !== undefined) cap(rings.length - 1, true);
  }

  /** Rigid ellipsoid bound to one bone. */
  ellipsoid(
    centre: THREE.Vector3,
    radii: THREE.Vector3,
    bone: string,
    color: THREE.Color,
    segments = 10,
    rot?: THREE.Quaternion,
  ) {
    const rings: Ring[] = [];
    const u = new THREE.Vector3(1, 0, 0);
    const v = new THREE.Vector3(0, 0, 1);
    const ax = new THREE.Vector3(0, 1, 0);
    if (rot) [u, v, ax].forEach((a) => a.applyQuaternion(rot));
    const stacks = Math.max(3, Math.round(segments / 2));
    for (let i = 1; i < stacks; i++) {
      const a = (i / stacks) * Math.PI;
      const k = Math.sin(a);
      rings.push({
        c: centre.clone().addScaledVector(ax, -Math.cos(a) * radii.y),
        u,
        v,
        ru: radii.x * k,
        rv: radii.z * k,
        w: [[bone, 1]],
        t: i / stacks,
      });
    }
    this.tube({ rings, domeStart: 0, domeEnd: 0 }, { segments, exponent: 2, color });
    // pull cap centres out to the poles
    const nV = this.vertexCount;
    const setV = (i: number, p: THREE.Vector3) => {
      this.pos[i * 3] = p.x;
      this.pos[i * 3 + 1] = p.y;
      this.pos[i * 3 + 2] = p.z;
    };
    setV(nV - 2, centre.clone().addScaledVector(ax, -radii.y));
    setV(nV - 1, centre.clone().addScaledVector(ax, radii.y));
  }

  /** Tapered tube along a polyline (horns, tails, pony tails, mouth lines...). */
  curve(
    points: THREE.Vector3[],
    radii: (number | [number, number])[],
    weights: (Weights | WeightFn)[] | Weights,
    color: THREE.Color,
    segments = 6,
    opts: { domeStart?: number; domeEnd?: number; up?: THREE.Vector3; exponent?: number } = {},
  ) {
    const rings: Ring[] = [];
    const up = opts.up ?? new THREE.Vector3(0, 0, 1);
    let prevU: THREE.Vector3 | null = null;
    for (let i = 0; i < points.length; i++) {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(points.length - 1, i + 1)];
      const ax = b.clone().sub(a).normalize();
      let u: THREE.Vector3 = prevU ? (prevU as THREE.Vector3).clone() : new THREE.Vector3().crossVectors(up, ax);
      u.addScaledVector(ax, -u.dot(ax));
      if (u.lengthSq() < 1e-8) u = new THREE.Vector3().crossVectors(new THREE.Vector3(1, 0, 0), ax);
      u.normalize();
      const v = new THREE.Vector3().crossVectors(ax, u).normalize();
      prevU = u;
      const r = radii[Math.min(i, radii.length - 1)];
      const [ru, rv] = typeof r === 'number' ? [r, r] : r;
      const w = (Array.isArray(weights[0]) && typeof weights[0][0] === 'string'
        ? weights
        : (weights as (Weights | WeightFn)[])[Math.min(i, weights.length - 1)]) as Weights | WeightFn;
      rings.push({ c: points[i], u, v, ru, rv, w, t: i / (points.length - 1) });
    }
    this.tube(
      { rings, domeStart: opts.domeStart ?? 0, domeEnd: opts.domeEnd ?? 0 },
      { segments, exponent: opts.exponent ?? 2, color },
    );
  }

  /** Axis aligned (optionally rotated) rigid box. */
  box(centre: THREE.Vector3, half: THREE.Vector3, bone: string, color: THREE.Color, rot?: THREE.Quaternion) {
    const q = rot ?? new THREE.Quaternion();
    const corner = (x: number, y: number, z: number) =>
      this.vertex(new THREE.Vector3(x * half.x, y * half.y, z * half.z).applyQuaternion(q).add(centre), [[bone, 1]], color);
    const faces: [number, number, number][][] = [
      [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]],
      [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]],
      [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]],
      [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]],
      [[1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, 1]],
      [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]],
    ];
    for (const f of faces) {
      const [a, b, c, d] = f.map((p) => corner(p[0], p[1], p[2]));
      this.quad(a, b, c, d);
    }
  }

  get isEmpty() {
    return this.idx.length === 0;
  }

  toGeometry(boneIndex: Record<string, number>, faceted: boolean): THREE.BufferGeometry {
    const n = this.vertexCount;
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const w = this.vw[i]
        .filter(([name, x]) => boneIndex[name] !== undefined && x > 2e-3)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4);
      let total = 0;
      for (const [, x] of w) total += x;
      if (!w.length || total <= 0) {
        si[i * 4] = boneIndex.Hips ?? 0;
        sw[i * 4] = 1;
        continue;
      }
      w.forEach(([name, x], k) => {
        si[i * 4 + k] = boneIndex[name];
        sw[i * 4 + k] = x / total;
      });
    }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setIndex(this.idx);
    if (faceted) g = g.toNonIndexed();
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/** Non-uniform Catmull-Rom through rows of numbers; column 0 is the parameter. */
export function profile(keys: number[][]): (f: number) => number[] {
  const n = keys.length;
  const cols = keys[0].length;
  return (f: number) => {
    if (f <= keys[0][0]) return keys[0];
    if (f >= keys[n - 1][0]) return keys[n - 1];
    let i = 0;
    while (i < n - 2 && keys[i + 1][0] < f) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
    const h = k2[0] - k1[0];
    const s = (f - k1[0]) / h;
    const out = [f];
    for (let c = 1; c < cols; c++) {
      const m1 = i === 0 ? (k2[c] - k1[c]) / h : (k2[c] - k0[c]) / (k2[0] - k0[0]);
      const m2 = i + 2 > n - 1 ? (k2[c] - k1[c]) / h : (k3[c] - k1[c]) / (k3[0] - k1[0]);
      const s2 = s * s, s3 = s2 * s;
      out.push(
        (2 * s3 - 3 * s2 + 1) * k1[c] + (s3 - 2 * s2 + s) * h * m1 + (-2 * s3 + 3 * s2) * k2[c] + (s3 - s2) * h * m2,
      );
    }
    return out;
  };
}

/**
 * Weights for a point at arclength `s` along a bone chain.
 * joints[i] is where bones[i] starts; the chain blends smoothly at joints.
 */
export function chainWeights(s: number, joints: number[], bones: string[], blend: number): Weights {
  let i = 0;
  while (i < joints.length - 1 && s >= joints[i + 1]) i++;
  const sm = (x: number) => x * x * (3 - 2 * x);
  const out: Weights = [];
  let main = 1;
  if (i > 0) {
    const d = s - joints[i];
    if (d < blend) {
      const k = 0.5 * (1 - sm(d / blend));
      out.push([bones[i - 1], k]);
      main -= k;
    }
  }
  if (i < joints.length - 1) {
    const d = joints[i + 1] - s;
    if (d < blend) {
      const k = 0.5 * (1 - sm(d / blend));
      out.push([bones[i + 1], k]);
      main -= k;
    }
  }
  out.push([bones[i], main]);
  return out;
}

/** n+1 samples in 0..1, clustered towards both ends (i.e. towards joints). */
export function clustered(n: number, amount = 0.6): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    out.push(lerp(x, 0.5 - 0.5 * Math.cos(Math.PI * x), amount));
  }
  return out;
}
