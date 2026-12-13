/**
 * Bakes the MakeHuman (CC0) base mesh into the compact assets the studio loads
 * at runtime:  public/mh/body.json (manifest)  +  public/mh/body.bin (data).
 *
 *   node tools/mh-bake.mjs <path to makehuman/makehuman/data>
 *
 * Source: https://github.com/makehumancommunity/makehuman  (data is CC0).
 * Only needed when you want to change WHAT is baked (more morph targets, a
 * different weight mapping, ...). The baked files are committed.
 *
 * What ends up in the bake
 *  - pos       all 19158 base vertices, metres (MakeHuman works in decimetres)
 *  - quads     the quad faces of the groups we use (body, helper meshes)
 *  - skin      4 bone influences per vertex, remapped from MakeHuman's
 *              163-bone "default" rig onto our Unity-humanoid game skeleton
 *  - joints    for every MakeHuman bone: the vertices whose centroid is the
 *              bone's head / tail. They morph with the mesh, so the skeleton
 *              always fits the body.
 *  - targets   sparse morph targets (index + int16 delta), l-/r- pairs merged
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = process.argv[2];
if (!DATA) throw new Error('usage: node tools/mh-bake.mjs <makehuman/data>');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'mh');
const DM = 0.1; // decimetres -> metres

// ------------------------------------------------------------------ mesh
const pos = [];
const groups = {}; // name -> flat quad vertex indices
{
  let cur = '';
  for (const line of fs.readFileSync(path.join(DATA, '3dobjs/base.obj'), 'utf8').split('\n')) {
    if (line.startsWith('v ')) {
      const p = line.split(/\s+/);
      pos.push(+p[1] * DM, +p[2] * DM, +p[3] * DM);
    } else if (line.startsWith('g ')) {
      cur = line.split(/\s+/)[1];
    } else if (line.startsWith('f ')) {
      const p = line.trim().split(/\s+/).slice(1).map((s) => parseInt(s, 10) - 1);
      if (p.length !== 4) throw new Error('expected quads only');
      (groups[cur] ??= []).push(...p);
    }
  }
}
const NV = pos.length / 3;
const KEEP_GROUPS = {
  body: ['body'],
  tights: ['helper-tights'],
  skirt: ['helper-skirt'],
  hair: ['helper-hair'],
  eyeL: ['helper-l-eye'],
  eyeR: ['helper-r-eye'],
  teeth: ['helper-upper-teeth', 'helper-lower-teeth'],
  tongue: ['helper-tongue'],
};

// ------------------------------------------------------------- skeleton
const skel = JSON.parse(fs.readFileSync(path.join(DATA, 'rigs/default.mhskel'), 'utf8'));
const mhw = JSON.parse(fs.readFileSync(path.join(DATA, 'rigs/default_weights.mhw'), 'utf8')).weights;

const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
const PHALANX = ['Proximal', 'Intermediate', 'Distal'];
/** MakeHuman bone -> [[ourBone, share], ...]; bones not listed inherit from their parent. */
function mapBone(name) {
  const m = /^(.*)\.([LR])$/.exec(name);
  const side = m ? (m[2] === 'L' ? 'Left' : 'Right') : '';
  const base = m ? m[1] : name;
  const one = (b) => [[b, 1]];
  if (!side) {
    if (base === 'root' || base === 'spine05') return one('Hips');
    if (base === 'spine04') return one('Spine');
    if (base === 'spine03') return one('Chest');
    if (base === 'spine02' || base === 'spine01') return one('UpperChest');
    if (base === 'neck01' || base === 'neck02') return one('Neck');
    if (base === 'neck03') return [['Neck', 0.5], ['Head', 0.5]];
    if (base === 'head') return one('Head');
    return null;
  }
  if (base === 'pelvis') return one('Hips');
  if (base === 'breast') return one('UpperChest');
  if (base === 'clavicle') return one(side + 'Shoulder');
  if (base === 'shoulder01') return [[side + 'Shoulder', 0.5], [side + 'UpperArm', 0.5]];
  if (/^upperarm0[12]$/.test(base)) return one(side + 'UpperArm');
  if (/^lowerarm0[12]$/.test(base)) return one(side + 'LowerArm');
  if (base === 'wrist' || /^metacarpal/.test(base)) return one(side + 'Hand');
  const f = /^finger([1-5])-([1-3])$/.exec(base);
  if (f) return one(side + FINGERS[+f[1] - 1] + PHALANX[+f[2] - 1]);
  if (/^upperleg0[12]$/.test(base)) return one(side + 'UpperLeg');
  if (/^lowerleg0[12]$/.test(base)) return one(side + 'LowerLeg');
  if (base === 'foot') return one(side + 'Foot');
  if (/^toe/.test(base)) return one(side + 'Toes');
  return null;
}
const resolve = (name) => {
  for (let n = name; n; n = skel.bones[n].parent) {
    const r = mapBone(n);
    if (r) return r;
  }
  throw new Error('unmapped bone ' + name);
};
const BONES = ['Root', 'Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Head'];
for (const side of ['Left', 'Right']) {
  BONES.push(...['Shoulder', 'UpperArm', 'LowerArm', 'Hand'].map((b) => side + b));
  for (const f of FINGERS) for (const ph of PHALANX) BONES.push(side + f + ph);
  BONES.push(...['UpperLeg', 'LowerLeg', 'Foot', 'Toes'].map((b) => side + b));
}
const boneIndex = Object.fromEntries(BONES.map((b, i) => [b, i]));
const perVert = Array.from({ length: NV }, () => new Map());
for (const [mhBone, list] of Object.entries(mhw)) {
  const to = resolve(mhBone);
  for (const [v, w] of list) for (const [b, share] of to) perVert[v].set(b, (perVert[v].get(b) ?? 0) + w * share);
}
const skinIdx = new Uint8Array(NV * 4);
const skinW = new Uint8Array(NV * 4);
perVert.forEach((m, v) => {
  const top = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (!top.length) top.push(['Hips', 1]);
  const sum = top.reduce((s, e) => s + e[1], 0);
  let acc = 0;
  top.forEach(([b, w], i) => {
    const q = i === top.length - 1 ? 255 - acc : Math.round((w / sum) * 255);
    acc += q;
    skinIdx[v * 4 + i] = boneIndex[b];
    skinW[v * 4 + i] = Math.max(0, q);
  });
});

const joints = {};
for (const [name, b] of Object.entries(skel.bones)) {
  joints[name] = { head: skel.joints[b.head], tail: skel.joints[b.tail] };
}

// -------------------------------------------------------------- targets
function readTarget(rel) {
  const out = new Map();
  const file = path.join(DATA, 'targets', rel + '.target');
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line || line[0] === '#') continue;
    const p = line.trim().split(/\s+/);
    if (p.length < 4) continue;
    out.set(+p[0], [+p[1] * DM, +p[2] * DM, +p[3] * DM]);
  }
  return out;
}
/** weighted sum of several target files */
function combine(parts) {
  const out = new Map();
  for (const [rel, k] of parts) {
    for (const [i, d] of readTarget(rel)) {
      const o = out.get(i) ?? [0, 0, 0];
      o[0] += d[0] * k; o[1] += d[1] * k; o[2] += d[2] * k;
      out.set(i, o);
    }
  }
  return out;
}
const T = {}; // name -> Map
const lv = ['min', 'average', 'max'];
const RACES = ['african', 'asian', 'caucasian'];
for (const g of ['female', 'male']) {
  for (const m of lv) for (const w of lv) {
    T[`macro-${g}-${m}-${w}`] = combine([[`macrodetails/universal-${g}-young-${m}muscle-${w}weight`, 1]]);
  }
  // age lives in the ethnicity targets; store it as a delta from "young"
  for (const age of ['child', 'old']) {
    T[`age-${g}-${age}`] = combine(RACES.flatMap((r) => [[`macrodetails/${r}-${g}-${age}`, 1 / 3], [`macrodetails/${r}-${g}-young`, -1 / 3]]));
  }
  T[`race-${g}`] = combine(RACES.map((r) => [`macrodetails/${r}-${g}-young`, 1 / 3]));
}
for (const cup of ['min', 'max']) {
  T[`bust-${cup}`] = combine([[`breast/female-young-averagemuscle-averageweight-${cup}cup-averagefirmness`, 1]]);
}
const DETAIL_DIRS = ['head', 'nose', 'mouth', 'eyes', 'eyebrows', 'forehead', 'ears', 'chin', 'cheek', 'neck', 'torso', 'hip', 'stomach', 'buttocks', 'armslegs', 'measure'];
for (const dir of DETAIL_DIRS) {
  for (const f of fs.readdirSync(path.join(DATA, 'targets', dir))) {
    if (!f.endsWith('.target')) continue;
    const base = f.slice(0, -7);
    if (base.startsWith('r-')) continue; // merged into its l- twin below
    if (base.startsWith('l-')) {
      T[base.slice(2)] = combine([[`${dir}/${base}`, 1], [`${dir}/r-${base.slice(2)}`, 1]]);
    } else {
      T[base] = combine([[`${dir}/${base}`, 1]]);
    }
  }
}

// ---------------------------------------------------------------- write
const chunks = [];
let offset = 0;
const sections = {};
function put(name, typed) {
  const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  const pad = (4 - (offset % 4)) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
  sections[name] = [offset, typed.length, typed.constructor.name];
  chunks.push(bytes);
  offset += bytes.length;
}
put('pos', new Float32Array(pos));
put('skinIndex', skinIdx);
put('skinWeight', skinW);
const groupOut = {};
{
  const all = [];
  for (const [name, src] of Object.entries(KEEP_GROUPS)) {
    const start = all.length / 4;
    for (const g of src) all.push(...groups[g]);
    groupOut[name] = [start, all.length / 4 - start];
  }
  put('quads', new Uint16Array(all));
}
const targets = {};
{
  const idx = [], dq = [];
  for (const [name, map] of Object.entries(T)) {
    const entries = [...map.entries()].filter(([, d]) => Math.hypot(d[0], d[1], d[2]) > 2e-5).sort((a, b) => a[0] - b[0]);
    if (!entries.length) continue;
    let max = 0;
    for (const [, d] of entries) max = Math.max(max, Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2]));
    const scale = max / 32767;
    targets[name] = [idx.length, entries.length, scale];
    for (const [i, d] of entries) {
      idx.push(i);
      dq.push(Math.round(d[0] / scale), Math.round(d[1] / scale), Math.round(d[2] / scale));
    }
  }
  put('targetIndex', new Uint16Array(idx));
  put('targetDelta', new Int16Array(dq));
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'body.bin'), Buffer.concat(chunks));
fs.writeFileSync(
  path.join(OUT, 'body.json'),
  JSON.stringify({
    source: 'MakeHuman base mesh hm08 + targets + default rig weights (CC0) — makehumancommunity/makehuman',
    vertexCount: NV,
    bones: BONES,
    sections,
    groups: groupOut,
    joints,
    targets,
  }),
);
console.log(`baked ${NV} verts, ${Object.keys(targets).length} targets, ${(offset / 1e6).toFixed(2)} MB`);
