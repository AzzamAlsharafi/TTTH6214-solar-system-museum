/*
 * Orbi the guide: avatar + speech bubble. Orbi "speaks" in text, typed in with a soft typing sound.
 *
 * Orbi is only on screen while speaking (flies in, flies out when the bubble closes), except while
 * pinned (a world view): then Orbi stays, and tapping Orbi replays that world's story (onAvatar).
 */
import { h } from './dom.js';
import { icon, ORBI_SVG } from './icons.js';
import { reducedMotion } from '../state.js';
import { sfx } from '../audio/sfx.js';

const TYPE_MS = 11; // typing speed, per character

export class Guide {
  constructor(root) {
    this.el = h(`<aside class="guide hidden" aria-live="polite">
      <button class="guide-avatar" type="button" aria-label="Orbi the guide" disabled>
        <span class="orbi">${ORBI_SVG}</span>
      </button>
      <div class="guide-bubble panel" role="status">
        <div class="guide-name">Orbi</div>
        <p class="guide-text"></p>
        <div class="guide-actions">
          <span class="guide-count"></span>
          <button class="btn small guide-next" type="button">Next ${icon('arrowRight')}</button>
        </div>
        <button class="icon-btn tiny guide-close" type="button" aria-label="Close message">${icon('close')}</button>
      </div>
    </aside>`);
    root.appendChild(this.el);
    this.textEl = this.el.querySelector('.guide-text');
    this.nextBtn = this.el.querySelector('.guide-next');
    this.countEl = this.el.querySelector('.guide-count');
    this.queue = [];
    this.open = false;
    this.typing = null;
    this.hideTimer = null;
    this.current = null;
    this.pinned = false; // stays visible even when not speaking (world views)
    this.shown = false;  // avatar currently on screen
    this.nextBtn.addEventListener('click', () => { sfx.click(); this.next(true); });
    this.el.querySelector('.guide-close').addEventListener('click', () => {
      sfx.close();
      const done = this.current?.opts.onDone;
      this.queue = [];
      this.hide();
      done?.();
    });
    // tapping Orbi only does something in a world view: replay that world's story
    this.el.querySelector('.guide-avatar').addEventListener('click', () => {
      if (this.onAvatar?.()) sfx.click();
    });
  }

  /**
   * Show one or more lines.
   * opts.autoHide (ms): close the bubble after the last line.
   * opts.onDone: called when the visitor dismisses the last line (Got it, or the close button).
   */
  say(lines, opts = {}) {
    const arr = Array.isArray(lines) ? lines : [lines];
    this.queue = arr.map((text) => ({ text, opts }));
    this.total = this.queue.length;
    this.index = 0;
    this.next(false);
  }

  next(byUser) {
    clearTimeout(this.hideTimer);
    const prev = this.current;
    const item = this.queue.shift();
    if (!item) {
      this.hide();
      if (byUser) prev?.opts.onDone?.();
      return;
    }
    this.current = item;
    this.index += 1;
    this.show();
    const more = this.queue.length > 0;
    this.nextBtn.innerHTML = more ? `Next ${icon('arrowRight')}` : `Got it ${icon('check')}`;
    this.countEl.textContent = this.total > 1 ? `${this.index} / ${this.total}` : '';
    this.el.classList.toggle('long', item.text.length > 160);
    this.type(item.text, TYPE_MS);
    if (!more && item.opts.autoHide) this.hideTimer = setTimeout(() => this.hide(), item.opts.autoHide + item.text.length * 25);
    window.gsap.fromTo(this.el.querySelector('.guide-avatar'), { y: 0 }, { y: -10, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' });
  }

  /** Typewriter: reveal the text letter by letter, with a soft typing blip every few letters. */
  type(text, msPerChar) {
    clearInterval(this.typing);
    const chars = [...text];
    if (reducedMotion()) { this.textEl.textContent = text; return; }
    this.textEl.textContent = '';
    const t0 = performance.now();
    let shown = 0;
    this.typing = setInterval(() => {
      const n = Math.min(chars.length, Math.floor((performance.now() - t0) / msPerChar) + 1);
      if (n === shown) return;
      if (Math.floor(n / 6) !== Math.floor(shown / 6)) sfx.type();
      shown = n;
      this.textEl.textContent = chars.slice(0, n).join('');
      this.textEl.scrollTop = this.textEl.scrollHeight;
      if (n >= chars.length) clearInterval(this.typing);
    }, 16);
  }

  show() {
    if (this.open) return;
    this.open = true;
    this.el.classList.add('open');
    this.updateVisibility();
    const b = this.el.querySelector('.guide-bubble');
    window.gsap.fromTo(b, { opacity: 0, scale: 0.85, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: reducedMotion() ? 0.15 : 0.35, ease: 'back.out(1.8)' });
  }

  hide() {
    clearTimeout(this.hideTimer);
    clearInterval(this.typing);
    this.current = null;
    this.queue = [];
    if (!this.open) return;
    this.open = false;
    const b = this.el.querySelector('.guide-bubble');
    window.gsap.to(b, { opacity: 0, scale: 0.9, y: 8, duration: 0.2, onComplete: () => { if (!this.open) this.el.classList.remove('open'); } });
    this.updateVisibility();
  }

  /** World views pin Orbi on screen (always visible, tap to replay); elsewhere Orbi only shows while speaking. */
  setPinned(p) {
    this.pinned = p;
    const av = this.el.querySelector('.guide-avatar');
    av.disabled = !p; // only tappable in a world view
    av.setAttribute('aria-label', p ? 'Hear Orbi tell this story again' : 'Orbi the guide');
    this.updateVisibility();
  }

  /** Orbi flies in when needed (speaking or pinned) and flies out otherwise. */
  updateVisibility() {
    const want = this.open || this.pinned;
    if (want === this.shown) return;
    this.shown = want;
    const gsap = window.gsap;
    const av = this.el.querySelector('.guide-avatar');
    gsap.killTweensOf(av);
    if (want) {
      this.el.classList.remove('hidden');
      if (reducedMotion()) gsap.set(av, { x: 0, opacity: 1, rotation: 0 });
      else gsap.fromTo(av, { x: -120, opacity: 0, rotation: -25 }, { x: 0, opacity: 1, rotation: 0, duration: 0.7, ease: 'back.out(1.6)' });
    } else {
      gsap.to(av, {
        x: -90, opacity: 0, rotation: -15, duration: reducedMotion() ? 0.1 : 0.35, ease: 'power2.in',
        onComplete: () => { if (!this.shown) this.el.classList.add('hidden'); },
      });
    }
  }
}
