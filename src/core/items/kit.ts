/**
 * Kit — a tiny constructive-geometry DSL for building attachment items
 * (weapons, hats, backpacks...) out of coloured primitives.
 *
 * ITEM SPACE CONVENTIONS (see slots.ts for how each slot orients this):
 *   +Y  up / along the handle towards the business end
 *   +Z  "front": blade edge, the face of a shield, the outside of a pouch
 *   origin = where the item touches the character (grip centre for held
 *            items, contact point on the body for worn ones)
 *   units = metres on a 1.78 m human, EXCEPT head/face items which are
 *           authored for a "unit head" (see slots.ts).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type V3 = [number, number, number];
export type Kind = 'matte' | 'metal' | 'glow';

export interface PartOpts {
  /** palette key ('primary', 'metal', ...) or a literal '#rrggbb' */
  color?: string;
  at?: V3;
  /** XYZ euler, degrees */
  rot?: V3;
  scale?: V3 | number;
  kind?: Kind;
  /** radial segments for round primitives */
  seg?: number;
  /** brightness tweak: -1..1 (darken / lighten the colour) */
  shade?: number;
}

const D = Math.PI / 180;

export class Kit {
  private parts: Record<Kind, THREE.BufferGeometry[]> = { matte: [], metal: [], glow: [] };
  /** default radial segment count; lower for chunky low-poly items */
  seg = 12;

  constructor(private palette: Record<string, string>) {}

  private colorOf(o: PartOpts): THREE.Color {
    const key = o.color ?? 'primary';
    const hex = key.startsWith('#') ? key : this.palette[key] ?? this.palette.primary ?? '#888888';
    const c = new THREE.Color(hex);
    const s = o.shade ?? 0;
    if (s < 0) c.multiplyScalar(1 + s);
    else if (s > 0) c.lerp(new THREE.Color(1, 1, 1), s);
    return c;
  }

  /** Add any geometry (centred on its own origin) with the common options. */
  add(geo: THREE.BufferGeometry, o: PartOpts = {}): this {
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    const m = new THREE.Matrix4();
    const sc = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    const r = o.rot ?? [0, 0, 0];
    const p = o.at ?? [0, 0, 0];
    m.compose(
      new THREE.Vector3(p[0], p[1], p[2]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D, 'XYZ')),
      new THREE.Vector3(sc[0], sc[1], sc[2]),
    );
    g.applyMatrix4(m);
    if (sc[0] * sc[1] * sc[2] < 0) {
      // mirrored: restore outward winding
      const pos = g.attributes.position.array as Float32Array;
      const nor = g.attributes.normal.array as Float32Array;
      for (const arr of [pos, nor]) {
        for (let i = 0; i < arr.length; i += 9) {
          for (let k = 0; k < 3; k++) {
            const t = arr[i + 3 + k];
            arr[i + 3 + k] = arr[i + 6 + k];
            arr[i + 6 + k] = t;
          }
        }
      }
    }
    const c = this.colorOf(o);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts[o.kind ?? 'matte'].push(g);
    return this;
  }

  box(size: V3, o: PartOpts = {}) {
    return this.add(new THREE.BoxGeometry(size[0], size[1], size[2]), o);
  }
  /** Cylinder / cone frustum along +Y, centred. */
  cyl(rTop: number, rBottom: number, h: number, o: PartOpts = {}) {
    return this.add(new THREE.CylinderGeometry(rTop, rBottom, h, o.seg ?? this.seg), o);
  }
  /** Cone along +Y with its BASE at the origin. */
  cone(r: number, h: number, o: PartOpts = {}) {
    const g = new THREE.ConeGeometry(r, h, o.seg ?? this.seg);
    g.translate(0, h / 2, 0);
    return this.add(g, o);
  }
  sphere(r: number, o: PartOpts = {}) {
    const s = o.seg ?? this.seg;
    return this.add(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.7))), o);
  }
  /** Upper half of a sphere (dome), flat side at y = 0. `arc` < 1 makes a shallower cap. */
  dome(r: number, o: PartOpts & { arc?: number } = {}) {
    const s = o.seg ?? this.seg;
    return this.add(new THREE.SphereGeometry(r, s, Math.max(3, Math.round(s * 0.4)), 0, Math.PI * 2, 0, (Math.PI / 2) * (o.arc ?? 1)), o);
  }
  /** Torus lying in the XZ plane (a ring you could drop over a post along Y). */
  torus(R: number, r: number, o: PartOpts & { arc?: number } = {}) {
    const g = new THREE.TorusGeometry(R, r, 8, (o.seg ?? this.seg) * 2, (o.arc ?? 1) * Math.PI * 2);
    g.rotateX(Math.PI / 2);
    return this.add(g, o);
  }
  /** Revolve a profile of [radius, y] points around Y. */
  lathe(profile: [number, number][], o: PartOpts = {}) {
    return this.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), o.seg ?? this.seg), o);
  }
  /**
   * Extrude a 2D outline (in the XY plane, counter-clockwise) to `depth`
   * along Z, centred on Z. Great for blades, axe heads, shields, wings.
   */
  extrude(outline: [number, number][], depth: number, o: PartOpts & { bevel?: number } = {}) {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const b = o.bevel ?? 0;
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(1e-4, depth - 2 * b),
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 1,
      steps: 1,
    });
    g.translate(0, 0, -(depth - 2 * b) / 2);
    return this.add(g, o);
  }
  /** Round tube through points (ropes, straps, bows, horns). Radii may taper. */
  tube(points: V3[], radius: number | number[], o: PartOpts & { closed?: boolean } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), o.closed ?? false, 'centripetal');
    const steps = Math.max(8, points.length * 6);
    const seg = Math.max(5, Math.round((o.seg ?? this.seg) * 0.6));
    const r0 = typeof radius === 'number' ? radius : radius[0];
    const g = new THREE.TubeGeometry(curve, steps, r0, seg, o.closed ?? false);
    if (Array.isArray(radius)) {
      // taper: rescale each ring around its centre
      const pos = g.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const f = t * (radius.length - 1);
        const a = Math.floor(Math.min(radius.length - 2, f));
        const r = radius[a] + (radius[a + 1] - radius[a]) * (f - a);
        const c = curve.getPointAt(Math.min(1, t));
        for (let j = 0; j <= seg; j++) {
          const idx = i * (seg + 1) + j;
          v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r / r0).add(c);
          pos.setXYZ(idx, v.x, v.y, v.z);
        }
      }
      g.computeVertexNormals();
    }
    return this.add(g, o);
  }

  /** Mirror helper: run `fn` twice, with sign +1 and -1. */
  both(fn: (s: 1 | -1) => void) {
    fn(1);
    fn(-1);
    return this;
  }

  build(faceted = false): THREE.Group {
    const group = new THREE.Group();
    const mats: Record<Kind, THREE.MeshStandardMaterialParameters> = {
      matte: { roughness: 0.8, metalness: 0 },
      metal: { roughness: 0.38, metalness: 0.85 },
      glow: { roughness: 0.5, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1 },
    };
    for (const kind of ['matte', 'metal', 'glow'] as Kind[]) {
      const list = this.parts[kind];
      if (!list.length) continue;
      let geo = mergeGeometries(list, false)!;
      if (faceted) {
        geo.deleteAttribute('normal');
        geo.computeVertexNormals();
      }
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...mats[kind] });
      mat.name = `item_${kind}`;
      if (kind === 'glow') {
        // glTF has no "emissive = vertex colour"; keep white emissive * vertex colour look
        mat.emissiveIntensity = 0.6;
        // three.js adds emissive on top of the vertex colour instead of tinting it, which washes
        // every glow colour out to near-white; tint the emissive term by the vertex colour.
        mat.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor.rgb;',
          );
        };
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = kind;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

export type ItemCategory =
  | 'Weapons' | 'Ranged' | 'Shields' | 'Tools' | 'Headwear' | 'Face' | 'Back' | 'Belt' | 'Armor' | 'Magic' | 'Misc';

export interface SlotFit {
  pos?: V3;
  rot?: V3;
  scale?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  /** slot it goes to by default */
  slot: string;
  /** other slots it makes sense in, with an optional stowed transform (e.g. a sword on the back) */
  alt?: Record<string, SlotFit>;
  /** default palette; every key becomes a colour picker in the UI */
  colors: Record<string, string>;
  tags?: string[];
  build: (k: Kit) => void;
}
