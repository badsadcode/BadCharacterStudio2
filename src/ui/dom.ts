/** Minimal DOM helpers — the whole UI is plain TypeScript, no framework. */

type Child = Node | string | null | undefined | false;
type Props = Record<string, any>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && k !== 'list') (el as any)[k] = v;
    else el.setAttribute(k, String(v));
  }
  for (const c of children.flat()) if (c) el.append(c);
  return el;
}

export function clear(el: Element) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export interface SliderOpts {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  def?: number;
  hint?: string;
  digits?: number;
  onInput: (v: number) => void;
  /** fired when the user lets go (history checkpoint) */
  onCommit?: () => void;
}

export function slider(o: SliderOpts): HTMLElement {
  const digits = o.digits ?? (o.max - o.min > 20 ? 0 : 2);
  const range = h('input', { type: 'range', min: o.min, max: o.max, step: o.step ?? (o.max - o.min) / 200, value: o.value });
  const num = h('input', { type: 'number', class: 'num', min: o.min, max: o.max, step: o.step ?? 0.01, value: o.value.toFixed(digits) });
  const set = (v: number, from: 'range' | 'num') => {
    v = Math.min(o.max, Math.max(o.min, v));
    if (from !== 'range') range.value = String(v);
    if (from !== 'num') num.value = v.toFixed(digits);
    row.classList.toggle('changed', o.def !== undefined && Math.abs(v - o.def) > 1e-6);
    o.onInput(v);
  };
  range.addEventListener('input', () => set(parseFloat(range.value), 'range'));
  range.addEventListener('change', () => o.onCommit?.());
  num.addEventListener('change', () => {
    set(parseFloat(num.value) || 0, 'num');
    o.onCommit?.();
  });
  const label = h('label', { title: (o.hint ? o.hint + ' — ' : '') + 'double-click to reset' }, o.label);
  label.addEventListener('dblclick', () => {
    if (o.def === undefined) return;
    set(o.def, 'num');
    num.value = o.def.toFixed(digits);
    o.onCommit?.();
  });
  const row = h('div', { class: 'slider' }, label, range, num);
  row.classList.toggle('changed', o.def !== undefined && Math.abs(o.value - o.def) > 1e-6);
  return row;
}

export function section(title: string, open: boolean, ...children: (Child | Child[])[]): HTMLDetailsElement {
  const d = h('details', { class: 'section', open }, h('summary', {}, title), h('div', { class: 'section-body' }, ...children));
  return d;
}

export function chips<T extends string>(options: readonly T[], current: T | null, onPick: (v: T) => void, labels?: (v: T) => string): HTMLElement {
  return h(
    'div',
    { class: 'chips' },
    options.map((o) => h('button', { class: 'chip' + (o === current ? ' active' : ''), onclick: () => onPick(o) }, labels ? labels(o) : pretty(o))),
  );
}

export function pretty(id: string) {
  return id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function colorInput(label: string, value: string, onInput: (v: string) => void, onCommit?: () => void): HTMLElement {
  const input = h('input', { type: 'color', value });
  input.addEventListener('input', () => onInput(input.value));
  input.addEventListener('change', () => onCommit?.());
  return h('label', { class: 'color', title: label }, input, h('span', {}, label));
}

export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = h('a', { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept, style: { display: 'none' } });
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
    document.body.appendChild(input);
    input.click();
    setTimeout(() => input.remove(), 60000);
  });
}

let toastTimer = 0;
export function toast(msg: string, kind: 'ok' | 'err' = 'ok') {
  let el = document.querySelector('.toast') as HTMLElement | null;
  if (!el) {
    el = h('div', { class: 'toast' });
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el!.classList.remove('show'), 3200);
}
