/**
 * The studio application: owns the CharacterSpec, the undo history and all
 * the panels. Every edit mutates `this.spec` and schedules a rebuild.
 */
import * as THREE from 'three';
import {
  BODY_PARAMS, CharacterSpec, EAR_TYPES, HORN_TYPES, TAIL_TYPES, HAIR_TYPES, BEARD_TYPES, FACE_TYPES,
  defaultSpec, normalizeSpec, cloneSpec, PartialSpec, AttachmentInstance,
} from '../core/spec';
import { buildCharacter } from '../core/build';
import { loadBodyData } from '../core/mh/data';
import { ALL_CLIPS, CLIP_CATEGORIES } from '../core/anim';
import { GARMENTS, GARMENT_BY_ID, GARMENT_LAYERS } from '../core/garments';
import { ITEMS, ITEM_BY_ID } from '../core/items';
import { SLOTS, SLOT_BY_ID } from '../core/slots';
import { STYLE_PRESETS, BODY_PRESETS, SPECIES_PRESETS, OUTFIT_PRESETS, applyPreset, randomSpec, Preset } from '../core/presets';
import { ensureAssets, bufferToBase64, newAssetId } from '../core/assets';
import { exportGLB } from '../core/export';
import { catalog } from '../core/catalog';
import { Viewport } from './viewport';
import { itemThumb } from './thumbs';
import { h, clear, slider, section, chips, colorInput, download, pickFile, toast, pretty } from './dom';

const TABS = [
  ['body', 'Body'],
  ['look', 'Look'],
  ['outfit', 'Outfit'],
  ['gear', 'Gear'],
  ['export', 'Export'],
] as const;
type TabId = (typeof TABS)[number][0];
const STORE_KEY = 'bad-character-studio/spec/v1';

export class App {
  spec: CharacterSpec;
  viewport!: Viewport;
  private tab: TabId = 'body';
  private panel!: HTMLElement;
  private clipList!: HTMLElement;
  private statsEl!: HTMLElement;
  private nameInput!: HTMLInputElement;
  private scrub!: HTMLInputElement;
  private timeEl!: HTMLElement;
  private playBtn!: HTMLButtonElement;
  private past: string[] = [];
  private future: string[] = [];
  private pending = false;
  private selectedAtt: string | null = null;
  private gearFilter = { q: '', cat: 'All' };
  private scrubbing = false;

  constructor(private root: HTMLElement) {
    let saved: PartialSpec | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
    } catch {
      /* ignore */
    }
    this.spec = saved ? normalizeSpec(saved) : applyPreset(defaultSpec(), OUTFIT_PRESETS.find((p) => p.name === 'Adventurer')!);
    this.layout();
    this.renderPanel();
    this.renderClips();
    void this.rebuildNow();
    this.past.push(JSON.stringify(this.spec));
    window.addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? this.redo() : this.undo();
      } else if (e.key === ' ') {
        e.preventDefault();
        this.togglePlay();
      } else if (e.key.toLowerCase() === 'f') this.viewport.frame();
    });
  }

  // ------------------------------------------------------------ state
  /** Record an undo step and persist. Call after a completed edit. */
  commit() {
    const snap = JSON.stringify(this.spec);
    if (this.past[this.past.length - 1] === snap) return;
    this.past.push(snap);
    if (this.past.length > 80) this.past.shift();
    this.future = [];
    try {
      localStorage.setItem(STORE_KEY, snap);
    } catch {
      /* quota: big custom assets — skip autosave */
    }
  }

  undo() {
    if (this.past.length < 2) return;
    this.future.push(this.past.pop()!);
    this.load(JSON.parse(this.past[this.past.length - 1]), false);
  }

  redo() {
    const snap = this.future.pop();
    if (!snap) return;
    this.past.push(snap);
    this.load(JSON.parse(snap), false);
  }

  /** Replace the whole character. */
  load(spec: PartialSpec, commit = true) {
    this.spec = normalizeSpec(spec);
    this.nameInput.value = this.spec.name;
    this.renderPanel();
    this.rebuild();
    if (commit) this.commit();
  }

  /** Mutate + rebuild; `structural` re-renders the panel too. */
  edit(fn: (s: CharacterSpec) => void, o: { structural?: boolean; commit?: boolean } = {}) {
    fn(this.spec);
    if (o.structural) this.renderPanel();
    this.rebuild();
    if (o.commit ?? o.structural) this.commit();
  }

  rebuild() {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      void this.rebuildNow();
    });
  }

  private async rebuildNow() {
    if (Object.keys(this.spec.assets).length) await ensureAssets(this.spec);
    if (this.spec.style.body === 'sculpted') await loadBodyData();
    const built = buildCharacter(this.spec);
    this.viewport.setCharacter(built);
    this.viewport.select(this.selectedAtt);
    let tris = 0, verts = 0;
    built.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      verts += m.geometry.attributes.position.count;
      tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    });
    this.statsEl.textContent = `${Math.round(tris).toLocaleString()} tris · ${verts.toLocaleString()} verts · ${built.rig.bones.length} bones · ${built.metrics.H.toFixed(2)} m`;
  }

  // ----------------------------------------------------------- layout
  private layout() {
    const btn = (label: string, title: string, onclick: () => void, cls = '') => h('button', { class: 'btn ' + cls, title, onclick }, label);
    this.nameInput = h('input', {
      class: 'name', value: this.spec.name, spellcheck: false,
      onchange: () => { this.spec.name = this.nameInput.value || 'Character'; this.commit(); },
    });
    const top = h('header', { class: 'topbar' },
      h('div', { class: 'brand' }, h('span', { class: 'logo' }, 'BCS'), h('span', {}, 'Bad Character Studio')),
      this.nameInput,
      h('div', { class: 'spacer' }),
      btn('New', 'Start from a blank human', () => this.load(defaultSpec())),
      btn('🎲 Random', 'Random character (keeps the art style)', () => this.load(randomSpec(this.spec))),
      btn('↶', 'Undo (Ctrl+Z)', () => this.undo()),
      btn('↷', 'Redo (Ctrl+Shift+Z)', () => this.redo()),
      btn('Open', 'Open a character .json, or a .glb exported from here', () => void this.open()),
      btn('Save', 'Save the character recipe as .json', () => download(`${this.fileBase()}.json`, JSON.stringify(this.spec, null, 2), 'application/json')),
      btn('Export GLB', 'Export mesh + rig + animations', () => void this.exportGlb(), 'primary'),
    );

    this.panel = h('div', { class: 'panel-body' });
    const tabs = h('nav', { class: 'tabs' }, TABS.map(([id, label]) =>
      h('button', { class: 'tab' + (id === this.tab ? ' active' : ''), dataset: { tab: id }, onclick: () => {
        this.tab = id;
        tabs.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', (t as HTMLElement).dataset.tab === id));
        this.renderPanel();
      } }, label)));
    const left = h('aside', { class: 'panel left' }, tabs, this.panel);

    const view = h('div', { class: 'view' });
    this.statsEl = h('div', { class: 'stats' });
    const toggle = (label: string, title: string, get: () => boolean, set: (v: boolean) => void) => {
      const b = h('button', { class: 'tgl' + (get() ? ' on' : ''), title, onclick: () => { set(!get()); b.classList.toggle('on', get()); } }, label);
      return b;
    };
    const stage = h('main', { class: 'stage' }, view, this.statsEl);
    this.viewport = new Viewport(view);
    const vp = this.viewport;
    stage.append(h('div', { class: 'view-toggles' },
      toggle('Slots', 'Show attachment slots', () => vp.showSlots, (v) => { vp.showSlots = v; vp.applyView(); }),
      toggle('Bones', 'Show the skeleton', () => vp.showSkeleton, (v) => { vp.showSkeleton = v; vp.applyView(); }),
      toggle('Wire', 'Wireframe', () => vp.wireframe, (v) => { vp.wireframe = v; vp.applyView(); }),
      toggle('Spin', 'Turntable', () => vp.turntable, (v) => { vp.turntable = v; if (!v && vp.built) vp.built.root.rotation.y = 0; }),
      h('button', { class: 'tgl', title: 'Frame the character (F)', onclick: () => vp.frame() }, 'Frame'),
    ));

    // transport
    this.playBtn = h('button', { class: 'btn round', title: 'Play / pause (Space)', onclick: () => this.togglePlay() }, '❚❚');
    this.scrub = h('input', { type: 'range', min: 0, max: 1, step: 0.001, value: 0, class: 'scrub' });
    this.scrub.addEventListener('pointerdown', () => (this.scrubbing = true));
    this.scrub.addEventListener('pointerup', () => (this.scrubbing = false));
    this.scrub.addEventListener('input', () => vp.seek(parseFloat(this.scrub.value) * vp.duration));
    this.timeEl = h('span', { class: 'time' }, '0.00 s');
    const speed = h('select', { title: 'Playback speed', onchange: () => (vp.speed = parseFloat(speed.value)) },
      ['0.1', '0.25', '0.5', '1', '1.5', '2'].map((s) => h('option', { value: s, selected: s === '1' }, s + '×')));
    stage.append(h('div', { class: 'transport' }, this.playBtn, this.scrub, this.timeEl, speed));
    vp.onTick = (t, d) => {
      if (!this.scrubbing && d > 0) this.scrub.value = String((t % d) / d);
      this.timeEl.textContent = `${(d > 0 ? t % d : 0).toFixed(2)} / ${d.toFixed(2)} s`;
    };
    vp.onTransform = (uid, pos, rot) => {
      const a = this.spec.attachments.find((x) => x.uid === uid);
      if (!a) return;
      const R = 180 / Math.PI;
      a.pos = [pos.x, pos.y, pos.z];
      a.rot = [rot.x * R, rot.y * R, rot.z * R];
    };
    vp.gizmo.addEventListener('dragging-changed', (e: any) => {
      if (!e.value) { this.commit(); if (this.tab === 'gear') this.renderPanel(); }
    });

    this.clipList = h('div', { class: 'panel-body' });
    const right = h('aside', { class: 'panel right' }, h('div', { class: 'panel-title' }, 'Animations'), this.clipList);
    clear(this.root);
    this.root.append(top, h('div', { class: 'workspace' }, left, stage, right));
  }

  private togglePlay() {
    this.viewport.paused = !this.viewport.paused;
    this.playBtn.textContent = this.viewport.paused ? '▶' : '❚❚';
  }

  private fileBase() {
    return (this.spec.name || 'character').replace(/[^\w-]+/g, '_');
  }

  // -------------------------------------------------------- animations
  private renderClips() {
    clear(this.clipList);
    const item = (id: string | null, name: string, title?: string) =>
      h('button', { class: 'clip' + (this.viewport.clipId === id ? ' active' : ''), title: title ?? '', onclick: () => {
        this.viewport.play(id);
        if (this.viewport.paused) this.togglePlay();
        this.renderClips();
      } }, name);
    this.clipList.append(item(null, 'T-Pose (rest)'));
    for (const cat of CLIP_CATEGORIES) {
      const clips = ALL_CLIPS.filter((c) => c.category === cat);
      if (!clips.length) continue;
      this.clipList.append(h('div', { class: 'clip-cat' }, cat), ...clips.map((c) => item(c.id, c.name + (c.loop ? '' : ' ·'), (c.description ?? c.name) + (c.loop ? ' (loop)' : ' (one-shot)'))));
    }
  }

  // ------------------------------------------------------------ panels
  renderPanel() {
    const scroll = this.panel.scrollTop;
    clear(this.panel);
    ({ body: () => this.bodyTab(), look: () => this.lookTab(), outfit: () => this.outfitTab(), gear: () => this.gearTab(), export: () => this.exportTab() })[this.tab]();
    this.panel.scrollTop = scroll;
  }

  private presetChips(list: Preset[]) {
    return chips(list.map((p) => p.name), null, (name) => this.load(applyPreset(this.spec, list.find((p) => p.name === name)!)), (n) => n);
  }

  private bodyTab() {
    const s = this.spec;
    this.panel.append(
      section('Species', true, this.presetChips(SPECIES_PRESETS)),
      section('Body type', true, this.presetChips(BODY_PRESETS)),
    );
    const groups = [...new Set(BODY_PARAMS.map((p) => p.group))];
    for (const g of groups) {
      this.panel.append(section(g, g === 'Overall' || g === 'Torso', BODY_PARAMS.filter((p) => p.group === g).map((p) =>
        slider({
          label: p.label, min: p.min, max: p.max, value: s.body[p.id], def: p.def, hint: p.hint,
          onInput: (v) => this.edit((sp) => (sp.body[p.id] = v)),
          onCommit: () => this.commit(),
        }))));
    }
  }

  private lookTab() {
    const s = this.spec;
    const feat = <K extends keyof CharacterSpec['features']>(key: K, options: readonly string[]) =>
      chips(options as readonly string[], s.features[key], (v) => this.edit((sp) => ((sp.features as any)[key] = v), { structural: true }));
    const col = (key: 'skin' | 'skin2' | 'eyes' | 'hair' | 'mouth', label: string) =>
      colorInput(label, s.colors[key], (v) => this.edit((sp) => (sp.colors[key] = v)), () => this.commit());
    const swatches = (key: 'skin' | 'hair', list: string[]) => h('div', { class: 'swatches' }, list.map((c) =>
      h('button', { class: 'swatch', style: { background: c }, title: c, onclick: () => this.edit((sp) => (sp.colors[key] = c), { structural: true }) })));
    this.panel.append(
      section('Art style', true,
        this.presetChips(STYLE_PRESETS),
        slider({ label: 'Roundness segments', min: 4, max: 32, step: 2, digits: 0, value: s.style.segments, onInput: (v) => this.edit((sp) => (sp.style.segments = Math.round(v))), onCommit: () => this.commit() }),
        slider({ label: 'Squareness', min: 0, max: 1, value: s.style.squareness, onInput: (v) => this.edit((sp) => (sp.style.squareness = v)), onCommit: () => this.commit() }),
        slider({ label: 'Mesh detail', min: 0.4, max: 2, value: s.style.detail, onInput: (v) => this.edit((sp) => (sp.style.detail = v)), onCommit: () => this.commit() }),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s.style.faceted, onchange: (e: Event) => this.edit((sp) => (sp.style.faceted = (e.target as HTMLInputElement).checked), { commit: true }) }), 'Faceted (flat shaded)'),
        h('div', { class: 'sub' }, 'Face'),
        chips(FACE_TYPES, s.style.face, (v) => this.edit((sp) => (sp.style.face = v), { structural: true })),
      ),
      section('Colours', true,
        h('div', { class: 'colors' }, col('skin', 'Skin'), col('skin2', 'Secondary'), col('hair', 'Hair'), col('eyes', 'Eyes'), col('mouth', 'Mouth')),
        h('div', { class: 'sub' }, 'Skin tones'),
        swatches('skin', ['#f1d3b8', '#e7bd98', '#d9a47e', '#c68e64', '#a9714b', '#8a5a3a', '#6b4329', '#4f3020', '#6f8f4e', '#8fae5a', '#4f8a63', '#b0392f', '#7f8fc9', '#9fb0a8', '#aeb4bd']),
        h('div', { class: 'sub' }, 'Hair colours'),
        swatches('hair', ['#1c1416', '#3a2a1e', '#4a3223', '#6b4a2e', '#8a5a2b', '#c9a13b', '#d8c58a', '#a3482f', '#8f8f93', '#e8e4dc', '#3b3f8f', '#b0486a', '#3d7a5a', '#39d0ff']),
        slider({ label: 'Skin roughness', min: 0, max: 1, value: s.colors.roughness, onInput: (v) => this.edit((sp) => (sp.colors.roughness = v)), onCommit: () => this.commit() }),
        slider({ label: 'Skin metalness', min: 0, max: 1, value: s.colors.metalness, onInput: (v) => this.edit((sp) => (sp.colors.metalness = v)), onCommit: () => this.commit() }),
      ),
      section('Hair', true, feat('hair', HAIR_TYPES)),
      section('Facial hair', false, feat('beard', BEARD_TYPES)),
      section('Ears', false, feat('ears', EAR_TYPES)),
      section('Horns', false, feat('horns', HORN_TYPES)),
      section('Tail', false, feat('tail', TAIL_TYPES)),
    );
  }

  private outfitTab() {
    const s = this.spec;
    const worn = new Map(s.outfit.map((g) => [g.id, g]));
    const wornList = s.outfit.map((inst) => {
      const def = GARMENT_BY_ID[inst.id];
      if (!def) return null;
      return h('div', { class: 'row-card' },
        h('div', { class: 'row-head' }, h('b', {}, def.name), h('span', { class: 'muted' }, def.layer),
          h('button', { class: 'x', title: 'Take off', onclick: () => this.edit((sp) => (sp.outfit = sp.outfit.filter((g) => g.id !== inst.id)), { structural: true }) }, '✕')),
        h('div', { class: 'colors' }, Object.keys(def.colors).map((key) =>
          colorInput(pretty(key), inst.colors?.[key] ?? def.colors[key], (v) => this.edit(() => { inst.colors = { ...(inst.colors ?? {}), [key]: v }; }), () => this.commit()))),
      );
    });
    this.panel.append(
      section('Outfit presets', true, this.presetChips(OUTFIT_PRESETS)),
      section(`Wearing (${s.outfit.length})`, true, wornList.length ? wornList : h('div', { class: 'muted' }, 'Nothing. Bold choice.')),
    );
    for (const layer of GARMENT_LAYERS) {
      this.panel.append(section(layer, true, h('div', { class: 'chips' }, GARMENTS.filter((g) => g.layer === layer).map((g) =>
        h('button', { class: 'chip' + (worn.has(g.id) ? ' active' : ''), onclick: () => this.edit((sp) => {
          if (worn.has(g.id)) sp.outfit = sp.outfit.filter((x) => x.id !== g.id);
          else sp.outfit.push({ id: g.id });
        }, { structural: true }) }, g.name)))));
    }
  }

  private addAttachment(item: string, slot: string) {
    const uid = 'a' + Math.random().toString(36).slice(2, 9);
    this.selectedAtt = uid;
    this.edit((sp) => sp.attachments.push({ uid, item, slot, pos: [0, 0, 0], rot: [0, 0, 0], scale: 1 }), { structural: true });
  }

  private gearTab() {
    const s = this.spec;
    const slotOptions = (cur: string) => SLOTS.map((sl) => h('option', { value: sl.id, selected: sl.id === cur }, sl.label));
    const equipped = s.attachments.map((a) => {
      const def = ITEM_BY_ID[a.item];
      const custom = a.item.startsWith('custom:');
      const name = custom ? s.assets[a.item.slice(7)]?.name ?? 'Custom' : def?.name ?? a.item;
      const open = this.selectedAtt === a.uid;
      const upd = (fn: (x: AttachmentInstance) => void, structural = false) => this.edit(() => fn(a), { structural });
      const vec = (label: string, key: 'pos' | 'rot', i: number, min: number, max: number) =>
        slider({ label, min, max, value: (a[key] ?? [0, 0, 0])[i], def: 0, digits: key === 'rot' ? 0 : 3,
          onInput: (v) => upd((x) => { const arr = [...(x[key] ?? [0, 0, 0])] as [number, number, number]; arr[i] = v; x[key] = arr; }), onCommit: () => this.commit() });
      const card = h('div', { class: 'row-card' + (open ? ' open' : '') },
        h('div', { class: 'row-head', onclick: (e: Event) => {
          if ((e.target as HTMLElement).closest('select,button')) return;
          this.selectedAtt = open ? null : a.uid;
          this.viewport.select(this.selectedAtt);
          this.renderPanel();
        } },
          h('b', {}, name),
          h('select', { title: 'Slot', onchange: (e: Event) => upd((x) => { x.slot = (e.target as HTMLSelectElement).value; x.pos = [0, 0, 0]; x.rot = [0, 0, 0]; }, true) }, slotOptions(a.slot)),
          h('button', { class: 'x', title: 'Remove', onclick: () => this.edit((sp) => (sp.attachments = sp.attachments.filter((x) => x.uid !== a.uid)), { structural: true }) }, '✕')),
      );
      if (open) {
        card.append(
          h('div', { class: 'chips' },
            h('button', { class: 'chip', onclick: () => this.viewport.select(a.uid, 'translate') }, '✥ Move gizmo'),
            h('button', { class: 'chip', onclick: () => this.viewport.select(a.uid, 'rotate') }, '⟳ Rotate gizmo'),
            h('button', { class: 'chip', onclick: () => upd((x) => { x.pos = [0, 0, 0]; x.rot = [0, 0, 0]; x.scale = 1; }, true) }, 'Reset')),
          vec('Offset X', 'pos', 0, -0.6, 0.6), vec('Offset Y', 'pos', 1, -0.6, 0.6), vec('Offset Z', 'pos', 2, -0.6, 0.6),
          vec('Rotate X', 'rot', 0, -180, 180), vec('Rotate Y', 'rot', 1, -180, 180), vec('Rotate Z', 'rot', 2, -180, 180),
          slider({ label: 'Scale', min: 0.1, max: 4, value: a.scale ?? 1, def: 1, onInput: (v) => upd((x) => (x.scale = v)), onCommit: () => this.commit() }),
        );
        if (def) card.append(h('div', { class: 'colors' }, Object.keys(def.colors).map((key) =>
          colorInput(pretty(key), a.colors?.[key] ?? def.colors[key], (v) => upd((x) => { x.colors = { ...(x.colors ?? {}), [key]: v }; }), () => this.commit()))));
      }
      return card;
    });

    const cats = ['All', ...new Set(ITEMS.map((i) => i.category))];
    const grid = h('div', { class: 'item-grid' });
    const fill = () => {
      clear(grid);
      const q = this.gearFilter.q.toLowerCase();
      const list = ITEMS.filter((i) => (this.gearFilter.cat === 'All' || i.category === this.gearFilter.cat)
        && (!q || i.name.toLowerCase().includes(q) || i.id.includes(q) || (i.tags ?? []).some((t) => t.includes(q))));
      for (const def of list) {
        const img = h('img', { alt: def.name, loading: 'lazy' });
        itemThumb(def, img);
        grid.append(h('button', { class: 'item', title: `${def.name} → ${SLOT_BY_ID[def.slot]?.label ?? def.slot}`, onclick: () => this.addAttachment(def.id, def.slot) }, img, h('span', {}, def.name)));
      }
      if (!list.length) grid.append(h('div', { class: 'muted' }, 'No items match.'));
    };
    const catChips = h('div', { class: 'chips' });
    const fillCats = () => {
      clear(catChips);
      cats.forEach((c) => catChips.append(h('button', { class: 'chip' + (c === this.gearFilter.cat ? ' active' : ''), onclick: () => { this.gearFilter.cat = c; fillCats(); fill(); } }, c)));
    };
    fillCats();
    fill();
    const search = h('input', { class: 'search', placeholder: `Search ${ITEMS.length} items…`, value: this.gearFilter.q, oninput: () => { this.gearFilter.q = search.value; fill(); } });

    this.panel.append(
      section(`Equipped (${s.attachments.length})`, true,
        equipped.length ? equipped : h('div', { class: 'muted' }, 'Nothing equipped. Pick something from the library below.'),
        h('div', { class: 'chips' },
          h('button', { class: 'chip accent', title: 'Import your own model (.glb) and attach it to a slot', onclick: () => void this.importGlb() }, '⬆ Import GLB…'),
          h('button', { class: 'chip', onclick: () => { this.viewport.showSlots = !this.viewport.showSlots; this.viewport.applyView(); } }, 'Toggle slot markers')),
        h('div', { class: 'hint' }, 'Click an equipped item to tweak its slot, offset, rotation and colours — or drag the gizmo in the viewport. Custom models: +Y up, origin where it should touch the slot.'),
      ),
      section('Library', true, search, catChips, grid),
    );
  }

  private async importGlb() {
    const file = await pickFile('.glb');
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) return toast('That file is over 12 MB — too heavy for an attachment.', 'err');
    const id = newAssetId();
    this.spec.assets[id] = { name: file.name.replace(/\.glb$/i, ''), data: bufferToBase64(await file.arrayBuffer()) };
    await ensureAssets(this.spec);
    this.addAttachment(`custom:${id}`, 'hand_r');
    toast(`Imported ${file.name}. Pick its slot and nudge it into place.`);
  }

  private exportTab() {
    const s = this.spec;
    const e = s.export;
    const check = (label: string, key: 'rootMotion' | 'includeSlots' | 'includeAttachments', hint: string) =>
      h('label', { class: 'check', title: hint }, h('input', { type: 'checkbox', checked: e[key], onchange: (ev: Event) => { e[key] = (ev.target as HTMLInputElement).checked; this.commit(); } }), label);
    const selected = new Set(e.clips === 'all' ? ALL_CLIPS.map((c) => c.id) : e.clips);
    const setClips = () => { e.clips = selected.size === ALL_CLIPS.length ? 'all' : [...selected]; this.commit(); this.renderPanel(); };
    const clipChecks = CLIP_CATEGORIES.map((cat) => {
      const list = ALL_CLIPS.filter((c) => c.category === cat);
      if (!list.length) return null;
      const all = list.every((c) => selected.has(c.id));
      return h('div', { class: 'clip-pick' },
        h('label', { class: 'check head' }, h('input', { type: 'checkbox', checked: all, onchange: () => { list.forEach((c) => (all ? selected.delete(c.id) : selected.add(c.id))); setClips(); } }), cat),
        h('div', { class: 'chips' }, list.map((c) => h('button', { class: 'chip small' + (selected.has(c.id) ? ' active' : ''), onclick: () => { selected.has(c.id) ? selected.delete(c.id) : selected.add(c.id); setClips(); } }, c.name))));
    });
    const json = h('textarea', { class: 'json', spellcheck: false, rows: 12 });
    json.value = JSON.stringify({ ...s, assets: Object.fromEntries(Object.entries(s.assets).map(([k, v]) => [k, { name: v.name, data: `<${v.data.length} base64 chars>` }])) }, null, 2);
    this.panel.append(
      section('GLB export', true,
        check('Include attachment slots (slot_* empties)', 'includeSlots', 'Empty nodes parented to bones: attach items to them in your engine'),
        check('Include equipped attachments', 'includeAttachments', 'Bake the equipped items into the file'),
        check('Root motion', 'rootMotion', 'Put locomotion travel on the Root bone instead of animating in place'),
        slider({ label: 'Animation FPS', min: 10, max: 60, step: 1, digits: 0, value: e.fps, def: 30, onInput: (v) => (e.fps = Math.round(v)), onCommit: () => this.commit() }),
        h('button', { class: 'btn primary wide', onclick: () => void this.exportGlb() }, 'Export GLB'),
        h('div', { class: 'hint' }, 'One skeleton (Unity / Godot / VRM humanoid bone names), one skinned mesh per layer (Body, Hair, each garment) so you can toggle clothes in-engine, vertex colours instead of textures, one animation per clip.'),
      ),
      section(`Animations to include (${selected.size}/${ALL_CLIPS.length})`, false,
        h('div', { class: 'chips' },
          h('button', { class: 'chip', onclick: () => { ALL_CLIPS.forEach((c) => selected.add(c.id)); setClips(); } }, 'All'),
          h('button', { class: 'chip', onclick: () => { selected.clear(); setClips(); } }, 'None')),
        clipChecks),
      section('Character JSON (for AI & scripting)', false,
        h('div', { class: 'hint' }, 'The whole character is this JSON. Edit or paste a spec and press Apply. The same file drives the CLI: npm run generate -- --spec file.json'),
        json,
        h('div', { class: 'chips' },
          h('button', { class: 'chip accent', onclick: () => {
            try {
              const parsed = JSON.parse(json.value);
              parsed.assets = s.assets; // blobs are elided in the text box
              this.load(parsed);
              toast('Spec applied.');
            } catch (err) { toast('Not valid JSON: ' + (err as Error).message, 'err'); }
          } }, 'Apply'),
          h('button', { class: 'chip', onclick: () => { void navigator.clipboard?.writeText(json.value); toast('Copied.'); } }, 'Copy'),
          h('button', { class: 'chip', onclick: () => download('bcs-catalog.json', JSON.stringify(catalog(), null, 2), 'application/json') }, 'Download catalogue')),
      ),
    );
  }

  // ---------------------------------------------------------------- io
  async exportGlb() {
    toast('Baking animations…');
    await new Promise((r) => setTimeout(r, 30));
    try {
      await ensureAssets(this.spec);
      const { glb, stats } = await exportGLB(this.spec);
      download(`${this.fileBase()}.glb`, glb, 'model/gltf-binary');
      toast(`Exported ${this.fileBase()}.glb — ${Math.round(stats.triangles).toLocaleString()} tris, ${stats.clips} animations, ${(stats.bytes / 1048576).toFixed(1)} MB`);
      return glb;
    } catch (err) {
      console.error(err);
      toast('Export failed: ' + (err as Error).message, 'err');
      return null;
    }
  }

  private async open() {
    const file = await pickFile('.json,.glb');
    if (!file) return;
    try {
      if (/\.glb$/i.test(file.name)) {
        const buf = await file.arrayBuffer();
        const dv = new DataView(buf);
        const len = dv.getUint32(12, true);
        const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
        const holder = [...(gltf.nodes ?? []), ...(gltf.scenes ?? [])].find((n: any) => n.extras?.bcsSpec);
        if (!holder) throw new Error('this GLB was not exported from Bad Character Studio');
        this.load(holder.extras.bcsSpec);
      } else this.load(JSON.parse(await file.text()));
      toast(`Opened ${file.name}`);
    } catch (err) {
      toast('Could not open: ' + (err as Error).message, 'err');
    }
  }

  /** Scripting surface: `window.studio` (see docs/SPEC.md). */
  api() {
    return {
      getSpec: () => cloneSpec(this.spec),
      setSpec: (spec: PartialSpec) => this.load(spec),
      /** shallow-merge sections: patch({ body: { height: 2 }, features: { hair: 'afro' } }) */
      patch: (p: PartialSpec) => {
        const cur = cloneSpec(this.spec) as any;
        for (const [k, v] of Object.entries(p as any)) cur[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...cur[k], ...(v as object) } : v;
        this.load(cur);
      },
      preset: (kind: 'species' | 'body' | 'style' | 'outfit', name: string) => {
        const list = { species: SPECIES_PRESETS, body: BODY_PRESETS, style: STYLE_PRESETS, outfit: OUTFIT_PRESETS }[kind];
        const p = list.find((x) => x.name.toLowerCase() === name.toLowerCase());
        if (!p) throw new Error(`No ${kind} preset "${name}"`);
        this.load(applyPreset(this.spec, p));
      },
      randomize: (seed?: number) => this.load(randomSpec(this.spec, { seed })),
      play: (clipId: string | null) => { this.viewport.play(clipId); this.renderClips(); },
      seek: (seconds: number) => this.viewport.seek(seconds),
      catalog,
      exportGLB: async () => (await exportGLB(this.spec)).glb,
      screenshot: () => this.viewport.screenshot(),
      viewport: this.viewport,
    };
  }
}
