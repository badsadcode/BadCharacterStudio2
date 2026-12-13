/**
 * Headless character generator.
 *
 *   npm run generate -- --spec hero.json --out hero.glb
 *   npm run generate -- --random 42 --out out/random.glb
 *   npm run generate -- --species Orc --body Heroic --outfit Knight --style "Low Poly" --out orc.glb
 *   npm run generate -- --list                 # JSON catalogue of every id an AI may use
 *   npm run generate -- --spec hero.json --print-spec   # the normalised, complete spec
 *
 * Options: --clips walk,run,idle   --root-motion   --no-slots   --no-attachments   --fps 30
 */
import './polyfill';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { normalizeSpec, defaultSpec, CharacterSpec } from '../src/core/spec';
import { applyPreset, randomSpec, STYLE_PRESETS, BODY_PRESETS, SPECIES_PRESETS, OUTFIT_PRESETS, Preset } from '../src/core/presets';
import { exportGLB } from '../src/core/export';
import { ensureAssets } from '../src/core/assets';
import { catalog } from '../src/core/catalog';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : undefined;
};

async function main() {
  if (flag('help') || args.length === 0) {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^\/\*\*?/, '').replace(/^ \* ?/gm, ''));
    return;
  }
  if (flag('list')) {
    console.log(JSON.stringify(catalog(), null, 2));
    return;
  }
  let spec: CharacterSpec = defaultSpec();
  const specPath = opt('spec');
  if (specPath) spec = normalizeSpec(JSON.parse(readFileSync(resolve(specPath), 'utf8')));
  if (flag('random')) spec = randomSpec(spec, { seed: opt('random') ? Number(opt('random')) : undefined, species: opt('species') });
  const layer = (list: Preset[], name: string | undefined, kind: string) => {
    if (!name) return;
    const p = list.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!p) throw new Error(`Unknown ${kind} preset "${name}". Options: ${list.map((x) => x.name).join(', ')}`);
    spec = applyPreset(spec, p);
  };
  if (!flag('random')) layer(SPECIES_PRESETS, opt('species'), 'species');
  layer(BODY_PRESETS, opt('body'), 'body');
  layer(STYLE_PRESETS, opt('style'), 'style');
  layer(OUTFIT_PRESETS, opt('outfit'), 'outfit');
  if (opt('name')) spec.name = opt('name')!;
  if (opt('clips')) spec.export.clips = opt('clips') === 'all' ? 'all' : opt('clips')!.split(',');
  if (flag('root-motion')) spec.export.rootMotion = true;
  if (flag('no-slots')) spec.export.includeSlots = false;
  if (flag('no-attachments')) spec.export.includeAttachments = false;
  if (opt('fps')) spec.export.fps = Number(opt('fps'));
  spec = normalizeSpec(spec);

  if (flag('print-spec')) {
    console.log(JSON.stringify(spec, null, 2));
    if (!opt('out')) return;
  }
  const out = resolve(opt('out') ?? `out/${spec.name.replace(/[^\w-]+/g, '_')}.glb`);
  await ensureAssets(spec);
  const { glb, stats } = await exportGLB(spec);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(glb));
  console.error(
    `Wrote ${out}\n  ${stats.triangles} triangles, ${stats.vertices} vertices, ${stats.meshes} meshes, ${stats.bones} bones, ${stats.clips} animations, ${(stats.bytes / 1024).toFixed(0)} KB`,
  );
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
