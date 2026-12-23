/** h('div.klas', {onclick}, kind, 'tekst') - tekst gaat altijd als tekst de pagina in, nooit als html. */
export function h(sel, props, ...kids) {
  if (props instanceof Node || typeof props !== 'object' || props === null || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null) continue;
    if (k === 'style') for (const [n, x] of Object.entries(v)) n.startsWith('--') ? el.style.setProperty(n, x) : el.style[n] = x;
    else if (k.startsWith('on')) el[k] = v;
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}
export const svg = markup => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild; };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const LETTERS = ['A', 'B', 'C', 'D'];
export const HUE = ['var(--a)', 'var(--b)', 'var(--c)', 'var(--d)'];
