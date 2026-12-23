/* Generic modal dialog with backdrop, ESC to close and an entrance animation. */
import { h, esc, focusFirst } from './dom.js';
import { icon } from './icons.js';
import { reducedMotion } from '../state.js';
import { sfx } from '../audio/sfx.js';

let layer = null;
export function setModalLayer(el) { layer = el; }

export function openModal({ title, icon: ico, content, className = '', onClose, closable = true }) {
  const el = h(`<div class="modal ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-backdrop"></div>
    <div class="modal-box panel">
      <header class="modal-head">
        <h2>${ico ? icon(ico) : ''}<span>${esc(title)}</span></h2>
        ${closable ? `<button class="icon-btn modal-close" type="button" aria-label="Close">${icon('close')}</button>` : ''}
      </header>
      <div class="modal-body"></div>
    </div>
  </div>`);
  el.querySelector('.modal-body').appendChild(content);
  (layer || document.body).appendChild(el);
  const prevFocus = document.activeElement;
  const box = el.querySelector('.modal-box');
  const gsap = window.gsap;
  gsap.from(el.querySelector('.modal-backdrop'), { opacity: 0, duration: 0.25 });
  gsap.from(box, reducedMotion() ? { opacity: 0, duration: 0.2 } : { opacity: 0, y: 40, scale: 0.92, duration: 0.42, ease: 'back.out(1.7)' });
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    gsap.to(box, { opacity: 0, y: 20, scale: 0.96, duration: 0.2 });
    gsap.to(el.querySelector('.modal-backdrop'), { opacity: 0, duration: 0.22, onComplete: () => el.remove() });
    prevFocus?.focus?.({ preventScroll: true });
    onClose?.();
  };
  const onKey = (e) => { if (e.key === 'Escape' && closable) { sfx.close(); close(); } };
  document.addEventListener('keydown', onKey);
  if (closable) {
    el.querySelector('.modal-close').addEventListener('click', () => { sfx.close(); close(); });
    el.querySelector('.modal-backdrop').addEventListener('click', () => { sfx.close(); close(); });
  }
  setTimeout(() => focusFirst(box), 50);
  return { el, close };
}

/** Simple yes/no confirmation. Resolves true/false. */
export function confirmModal({ title, text, yes = 'Yes', no = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const content = h(`<div class="confirm"><p>${esc(text)}</p>
      <div class="row end"><button class="btn ghost" data-a="no" type="button">${esc(no)}</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-a="yes" type="button">${esc(yes)}</button></div></div>`);
    let answered = false;
    const m = openModal({ title, icon: 'info', content, className: 'modal-small', onClose: () => { if (!answered) resolve(false); } });
    content.querySelector('[data-a="no"]').addEventListener('click', () => { answered = true; sfx.close(); m.close(); resolve(false); });
    content.querySelector('[data-a="yes"]').addEventListener('click', () => { answered = true; sfx.click(); m.close(); resolve(true); });
  });
}

export function toast(text, ms = 2600) {
  const host = document.getElementById('toasts') || document.body;
  const el = h(`<div class="toast panel" role="status">${esc(text)}</div>`);
  host.appendChild(el);
  window.gsap.fromTo(el, { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'back.out(2)' });
  setTimeout(() => window.gsap.to(el, { opacity: 0, y: -10, duration: 0.25, onComplete: () => el.remove() }), ms);
}
