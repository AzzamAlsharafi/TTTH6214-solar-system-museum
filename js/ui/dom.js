/* Small DOM helpers + the 2D "spinning sphere" token used in panels, stamps and games. */
import { BODY_BY_ID } from '../data/bodies.js';
import { moonThumbUrl } from '../three/textures.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Create element(s) from an HTML string. Returns the first element. */
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * A sphere drawn with CSS: the texture scrolls behind a round mask with shading.
 * kind: 'body' (planet id) or 'moon' (moon id).
 */
export function sphereHTML(id, { size = 64, kind = 'body', spin = true, extraClass = '' } = {}) {
  let tex, rings = false, isSun = false;
  if (kind === 'moon') tex = moonThumbUrl(id);
  else {
    const b = BODY_BY_ID[id];
    tex = new URL(b.thumb, document.baseURI).href; // absolute: url() inside a CSS variable resolves against the stylesheet
    rings = !!b.rings;
    isSun = id === 'sun';
  }
  const banded = kind === 'body' && (id === 'saturn' || id === 'uranus');
  return `<span class="sphere ${isSun ? 'is-sun' : ''} ${rings ? 'has-rings' : ''} ${banded ? 'banded' : ''} ${spin ? 'spin' : ''} ${extraClass}" style="--s:${size}px;--tex:url('${tex}');--spin-dur:${(14 + (id.length % 5) * 3)}s" data-id="${esc(id)}">
    ${rings ? '<span class="sphere-ring back"></span>' : ''}
    <span class="sphere-surface"></span><span class="sphere-shade"></span>
    ${rings ? '<span class="sphere-ring front"></span>' : ''}
  </span>`;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sample = (arr, n) => shuffle(arr).slice(0, n);

export function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

/** Focus trap-lite: focus the first focusable element in a container. */
export function focusFirst(root) {
  const el = root.querySelector('button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])');
  el?.focus({ preventScroll: true });
}
