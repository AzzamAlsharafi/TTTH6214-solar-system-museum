/* Hub HUD: title, stamp card, challenge button, planet labels. */
import { BODIES } from '../data/bodies.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { store, dur } from '../state.js';
import { sfx } from '../audio/sfx.js';
import { StampCard } from './stamps.js';

export class HubUI {
  constructor(root, { hub, labels, onOpenBody, onChallenge }) {
    this.hub = hub;
    this.labels = labels;
    this.onOpenBody = onOpenBody;
    this.el = h(`<section class="hub-ui hidden" aria-label="Solar System hub">
      <header class="brand">
        <div class="brand-mark">${icon('orbit')}</div>
        <div class="brand-text"><span class="brand-kicker">Digital exhibition</span><span class="brand-title">Solar System Museum</span></div>
      </header>
      <div class="hub-corner"></div>
      <div class="hub-bottom">
        <button class="btn challenge-btn locked" type="button">
          <span class="cb-icon">${icon('lock')}</span>
          <span class="cb-text"><strong>Space Challenge</strong><small class="cb-sub"></small></span>
        </button>
      </div>
    </section>`);
    root.appendChild(this.el);
    this.stampCard = new StampCard(this.el.querySelector('.hub-corner'), { onVisit: (id) => onOpenBody(id) });

    this.challengeBtn = this.el.querySelector('.challenge-btn');
    this.challengeBtn.addEventListener('click', () => onChallenge());

    this.addLabels();
    this.updateChallenge();
    store.on('progress', () => { this.updateChallenge(); this.updateLabelState(); });
  }

  addLabels() {
    for (const it of this.hub.items) {
      this.labels.add(`hub:${it.id}`, {
        text: it.def.name,
        className: `hub-label label-${it.id}`,
        getPos: (out) => out.copy(it.pos),
        // Saturn: put the name below the rings, not on them
        getRadius: () => it.r * this.hub.k * (it.def.rings ? 1.6 : 1),
        onClick: (key) => this.onLabel(it.id),
        onEnter: () => this.hub.setHovered(it.id),
        onLeave: () => this.hub.setHovered(null),
      });
    }
    this.updateLabelState();
  }

  onLabel(id) {
    sfx.click();
    this.onOpenBody(id);
  }

  updateLabelState() {
    for (const b of BODIES) {
      const el = this.labels.get(`hub:${b.id}`);
      el?.classList.toggle('visited', store.hasStamp(b.id));
    }
  }

  updateChallenge() {
    const left = store.stampsLeft();
    const btn = this.challengeBtn;
    const unlocked = left === 0;
    btn.classList.toggle('locked', !unlocked);
    btn.classList.toggle('unlocked', unlocked);
    btn.querySelector('.cb-icon').innerHTML = unlocked ? icon('rocket') : icon('lock');
    btn.querySelector('.cb-sub').innerHTML = unlocked
      ? (store.progress.bestStars ? `Best: ${store.progress.bestStars} ${icon('star')} Play again!` : 'Unlocked! Tap to play')
      : `Collect ${left} more stamp${left === 1 ? '' : 's'}`;
    btn.setAttribute('aria-label', unlocked ? 'Start the Space Challenge' : `Space Challenge locked: collect ${left} more stamps`);
  }

  celebrateUnlock() {
    const btn = this.challengeBtn;
    sfx.unlock();
    const gsap = window.gsap;
    gsap.timeline()
      .to(btn, { scale: 1.2, duration: 0.25, ease: 'power2.out' })
      .to(btn, { scale: 1, duration: 0.7, ease: 'elastic.out(1.2,0.35)' });
    btn.classList.add('just-unlocked');
    setTimeout(() => btn.classList.remove('just-unlocked'), 4000);
  }

  shakeChallenge() {
    window.gsap.fromTo(this.challengeBtn, { x: -10 }, { x: 0, duration: 0.6, ease: 'elastic.out(1.3,0.25)' });
    sfx.wrong();
  }

  show() {
    this.el.classList.remove('hidden');
    this.labels.setVisible(true);
    const gsap = window.gsap;
    gsap.fromTo(this.el.querySelector('.brand'), { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: dur(0.6), ease: 'power3.out' });
    gsap.fromTo(this.el.querySelector('.hub-corner'), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: dur(0.6), delay: 0.1, ease: 'power3.out' });
    gsap.fromTo(this.el.querySelector('.hub-bottom'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: dur(0.6), delay: 0.2, ease: 'power3.out' });
    gsap.fromTo('#labels', { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.2 }); // fade the names in once, as a group
  }

  hide() {
    this.labels.setVisible(false);
    return new Promise((resolve) => {
      window.gsap.to(this.el, {
        opacity: 0, duration: 0.3,
        onComplete: () => { this.el.classList.add('hidden'); this.el.style.opacity = ''; resolve(); },
      });
    });
  }
}
