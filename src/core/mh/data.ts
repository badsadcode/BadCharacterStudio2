/**
 * Loader for the baked MakeHuman base mesh (public/mh/body.{json,bin}).
 * See tools/mh-bake.mjs for what is inside and how it is produced.
 *
 * The data is loaded once (async) and then read synchronously by the
 * sculpted-body builder, so `buildCharacter` can stay synchronous.
 */

export interface MHData {
  vertexCount: number;
  /** our skeleton's bone names, the order `skinIndex` refers to */
  bones: string[];
  /** base vertex positions, metres (MakeHuman A-pose) */
  pos: Float32Array;
  /** 4 influences per vertex */
  skinIndex: Uint8Array;
  /** 0..255, sums to 255 per vertex */
  skinWeight: Uint8Array;
  /** quad faces, 4 vertex indices each */
  quads: Uint16Array;
  /** face group -> [first quad, quad count] */
  groups: Record<string, [number, number]>;
  /** MakeHuman bone -> vertices whose centroid is its head / tail */
  joints: Record<string, { head: number[]; tail: number[] }>;
  /** morph target -> [first entry, entry count, int16 scale] */
  targets: Record<string, [number, number, number]>;
  targetIndex: Uint16Array;
  targetDelta: Int16Array;
}

let DATA: MHData | null = null;
let pending: Promise<MHData> | null = null;

type Reader = (file: string) => Promise<ArrayBuffer>;

const defaultReader: Reader = async (file) => {
  if (typeof document !== 'undefined') {
    const res = await fetch(new URL(`mh/${file}`, document.baseURI));
    if (!res.ok) throw new Error(`cannot load mh/${file}: ${res.status}`);
    return res.arrayBuffer();
  }
  // Node (CLI): read straight from the repo's public folder
  const fs = await import(/* @vite-ignore */ 'node:' + 'fs/promises');
  const buf = await fs.readFile(new URL(`../../../public/mh/${file}`, import.meta.url));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
};

/** Load the base mesh. Safe to call many times. */
export function loadBodyData(reader: Reader = defaultReader): Promise<MHData> {
  if (DATA) return Promise.resolve(DATA);
  pending ??= (async () => {
    const [jsonBuf, bin] = await Promise.all([reader('body.json'), reader('body.bin')]);
    const j = JSON.parse(new TextDecoder().decode(jsonBuf));
    const view = <T>(name: string, C: new (b: ArrayBuffer, o: number, n: number) => T): T => {
      const [offset, count] = j.sections[name];
      return new C(bin, offset, count);
    };
    DATA = {
      vertexCount: j.vertexCount,
      bones: j.bones,
      pos: view('pos', Float32Array),
      skinIndex: view('skinIndex', Uint8Array),
      skinWeight: view('skinWeight', Uint8Array),
      quads: view('quads', Uint16Array),
      groups: j.groups,
      joints: j.joints,
      targets: j.targets,
      targetIndex: view('targetIndex', Uint16Array),
      targetDelta: view('targetDelta', Int16Array),
    };
    return DATA;
  })();
  return pending;
}

/** The loaded data, or null when `loadBodyData()` has not finished yet. */
export function bodyData(): MHData | null {
  return DATA;
}
