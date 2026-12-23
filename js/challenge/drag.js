/*
 * Drag & drop for the mini-games. Works with mouse, touch and pen (Pointer Events).
 * Also supports tap-to-select then tap-a-target (and keyboard Enter/Space) for accessibility.
 *
 * onDrop(tokenEl, targetEl) must return true (accepted) or false (rejected).
 */
import { sfx } from '../audio/sfx.js';

export class DragGame {
  constructor(root, { tokenSelector, targetSelector, onDrop }) {
    this.root = root;
    this.tokenSelector = tokenSelector;
    this.targetSelector = targetSelector;
    this.onDrop = onDrop;
    this.selected = null;
    this.drag = null;
    this.disposed = false;
    this._down = this.down.bind(this);
    this._move = this.move.bind(this);
    this._up = this.up.bind(this);
    this._click = this.click.bind(this);
    root.addEventListener('pointerdown', this._down);
    root.addEventListener('click', this._click);
    window.addEventListener('pointermove', this._move, { passive: false });
    window.addEventListener('pointerup', this._up);
    window.addEventListener('pointercancel', this._up);
  }

  dispose() {
    this.disposed = true;
    this.root.removeEventListener('pointerdown', this._down);
    this.root.removeEventListener('click', this._click);
    window.removeEventListener('pointermove', this._move);
    window.removeEventListener('pointerup', this._up);
    window.removeEventListener('pointercancel', this._up);
    this.drag?.ghost.remove();
  }

  tokens() { return [...this.root.querySelectorAll(this.tokenSelector)].filter((t) => !t.classList.contains('placed')); }
  targets() { return [...this.root.querySelectorAll(this.targetSelector)].filter((t) => !t.classList.contains('full')); }

  down(e) {
    const token = e.target.closest(this.tokenSelector);
    if (!token || token.classList.contains('placed') || e.button > 0) return;
    e.preventDefault();
    this.drag = { token, x0: e.clientX, y0: e.clientY, active: false, id: e.pointerId };
  }

  move(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.active && Math.hypot(dx, dy) > 7) this.begin(d, e);
    if (!d.active) return;
    e.preventDefault();
    d.ghost.style.transform = `translate3d(${e.clientX - d.offX}px, ${e.clientY - d.offY}px, 0) scale(1.12) rotate(${Math.max(-12, Math.min(12, dx * 0.05))}deg)`;
    const over = this.targetAt(e.clientX, e.clientY);
    if (over !== d.over) {
      d.over?.classList.remove('drop-hover');
      over?.classList.add('drop-hover');
      d.over = over;
      if (over) sfx.hover();
    }
  }

  begin(d, e) {
    d.active = true;
    this.clearSelection();
    const r = d.token.getBoundingClientRect();
    d.rect = r;
    d.offX = e.clientX - r.left;
    d.offY = e.clientY - r.top;
    const ghost = d.token.cloneNode(true);
    ghost.classList.add('drag-ghost');
    ghost.style.width = `${r.width}px`;
    ghost.style.height = `${r.height}px`;
    document.body.appendChild(ghost);
    d.ghost = ghost;
    d.token.classList.add('dragging');
    this.root.classList.add('is-dragging');
    sfx.pop();
  }

  up(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (!d.active) return; // a tap: handled by click()
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false), 0);
    d.over?.classList.remove('drop-hover');
    this.root.classList.remove('is-dragging');
    const target = this.targetAt(e.clientX, e.clientY);
    const ok = target ? this.onDrop(d.token, target) : null;
    if (ok) {
      d.ghost.remove();
      d.token.classList.remove('dragging');
    } else {
      // fly back home
      d.ghost.style.transition = 'transform .35s cubic-bezier(.3,1.4,.5,1)';
      requestAnimationFrame(() => {
        d.ghost.style.transform = `translate3d(${d.rect.left}px, ${d.rect.top}px, 0) scale(1)`;
      });
      setTimeout(() => { d.ghost.remove(); d.token.classList.remove('dragging'); }, 380);
    }
  }

  click(e) {
    if (this.suppressClick) return;
    const token = e.target.closest(this.tokenSelector);
    if (token && !token.classList.contains('placed')) {
      if (this.selected === token) { this.clearSelection(); return; }
      this.clearSelection();
      this.selected = token;
      token.classList.add('selected');
      this.root.classList.add('has-selection');
      sfx.pop();
      return;
    }
    const target = e.target.closest(this.targetSelector);
    if (target && this.selected) {
      const tok = this.selected;
      this.clearSelection();
      this.onDrop(tok, target);
    }
  }

  clearSelection() {
    this.selected?.classList.remove('selected');
    this.selected = null;
    this.root.classList.remove('has-selection');
  }

  targetAt(x, y) {
    let best = null;
    for (const t of this.targets()) {
      const r = t.getBoundingClientRect();
      const pad = 12;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) best = t;
    }
    return best;
  }
}

/* Shared feedback helpers */
export function shake(el) {
  sfx.wrong();
  el.classList.remove('wrong-flash');
  void el.offsetWidth;
  el.classList.add('wrong-flash');
  window.gsap.fromTo(el, { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.25)' });
}

export function glow(el) {
  sfx.correct();
  el.classList.remove('correct-glow');
  void el.offsetWidth;
  el.classList.add('correct-glow');
  window.gsap.fromTo(el, { scale: 1.18 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.2, 0.4)' });
}
