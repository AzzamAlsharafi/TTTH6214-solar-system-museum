/*
 * Space Challenge controller: 4 modular rounds → star award after each → results screen.
 * To cut a round, remove it from ROUNDS. Stars per round: 3 = no mistakes, 2 = 1–2 mistakes, 1 = finished.
 */
import roundOrder from './roundOrder.js';
import roundGuess from './roundGuess.js';
import roundSort from './roundSort.js';
import roundMatch from './roundMatch.js';
import { shake, glow } from './drag.js';
import { h, esc, wait } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { sfx } from '../audio/sfx.js';
import { store, reducedMotion, dur } from '../state.js';
import { confetti } from '../ui/confetti.js';
import { confirmModal } from '../ui/modal.js';

export const ROUNDS = [roundOrder, roundGuess, roundSort, roundMatch];

export function starsFor(mistakes) {
  if (mistakes === 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}

const starSVG = (cls = '') => `<span class="star ${cls}">${icon('star')}</span>`;

export class Challenge {
  constructor(root, { onExit }) {
    this.onExit = onExit;
    this.el = h(`<section class="challenge hidden" aria-label="Space Challenge">
      <div class="ch-backdrop"></div>
      <header class="ch-head">
        <button class="btn ch-quit" type="button">${icon('home')}<span>Museum</span></button>
        <div class="ch-progress"></div>
        <div class="ch-stars-total">${icon('star')}<span>0</span></div>
      </header>
      <main class="ch-main panel">
        <div class="ch-round-head">
          <div class="ch-kicker"></div>
          <h2 class="ch-title"></h2>
          <p class="ch-instr"></p>
        </div>
        <div class="ch-area"></div>
      </main>
    </section>`);
    root.appendChild(this.el);
    this.area = this.el.querySelector('.ch-area');
    this.el.querySelector('.ch-quit').addEventListener('click', async () => {
      sfx.click();
      if (this.finished) { this.exit(); return; }
      const ok = await confirmModal({ title: 'Leave the challenge?', text: 'Your stars for this run will not be saved.', yes: 'Leave', no: 'Keep playing' });
      if (ok) this.exit();
    });
  }

  async start() {
    this.results = [];
    this.finished = false;
    this.el.classList.remove('hidden');
    const gsap = window.gsap;
    gsap.fromTo(this.el.querySelector('.ch-backdrop'), { opacity: 0 }, { opacity: 1, duration: 0.5 });
    gsap.fromTo(this.el.querySelector('.ch-head'), { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
    this.renderProgress(0);
    this.el.querySelector('.ch-stars-total span').textContent = '0';
    await this.intro();
    for (let i = 0; i < ROUNDS.length; i++) {
      if (this.aborted) return;
      const mistakes = await this.playRound(i);
      if (this.aborted) return;
      const stars = starsFor(mistakes);
      this.results.push(stars);
      await this.awardStars(i, stars, mistakes);
    }
    if (!this.aborted) this.showResults();
  }

  renderProgress(current) {
    this.el.querySelector('.ch-progress').innerHTML = ROUNDS.map((r, i) => {
      const s = this.results[i];
      const state = i < current ? 'done' : i === current ? 'now' : '';
      return `<div class="ch-step ${state}" title="${esc(r.title)}"><span>${i + 1}</span>${s ? `<em>${s}${icon('star')}</em>` : ''}</div>`;
    }).join('<i class="ch-step-line"></i>');
  }

  async intro() {
    const main = this.el.querySelector('.ch-main');
    main.classList.add('intro-mode');
    this.el.querySelector('.ch-kicker').textContent = 'Space Challenge';
    this.el.querySelector('.ch-title').textContent = 'Ready, explorer?';
    this.el.querySelector('.ch-instr').textContent = `${ROUNDS.length} quick games. Win up to 3 stars in each one — no mistakes means 3 stars!`;
    this.area.innerHTML = '';
    const list = h(`<div class="ch-intro">
      <ol class="ch-round-list">${ROUNDS.map((r) => `<li>${icon(r.icon)}<span>${esc(r.title)}</span></li>`).join('')}</ol>
      <button class="btn primary big ch-go" type="button">${icon('rocket')} Start!</button>
    </div>`);
    this.area.appendChild(list);
    window.gsap.fromTo(main, { y: 40, opacity: 0, scale: 0.95 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.5)' });
    window.gsap.from(list.querySelectorAll('li'), { x: -20, opacity: 0, stagger: 0.08, duration: 0.35, delay: 0.2 });
    list.querySelector('.ch-go').focus({ preventScroll: true });
    await new Promise((r) => list.querySelector('.ch-go').addEventListener('click', () => { sfx.unlock(); r(); }, { once: true }));
    main.classList.remove('intro-mode');
  }

  playRound(i) {
    const round = ROUNDS[i];
    this.renderProgress(i);
    this.el.querySelector('.ch-kicker').textContent = `Round ${i + 1} of ${ROUNDS.length}`;
    this.el.querySelector('.ch-title').innerHTML = `${icon(round.icon)} ${esc(round.title)}`;
    this.el.querySelector('.ch-instr').textContent = round.instruction;
    this.area.innerHTML = '';
    const head = this.el.querySelector('.ch-round-head');
    window.gsap.fromTo(head.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.4 });
    return new Promise((resolve) => {
      let mistakes = 0;
      let cleanup = null;
      this.cancelRound = () => { cleanup?.(); resolve(mistakes); };
      const api = {
        mistake: (el, visualOnly = false) => { if (!visualOnly) mistakes += 1; shake(el); },
        correct: (el) => glow(el),
        complete: () => { cleanup?.(); this.cancelRound = null; resolve(mistakes); },
      };
      cleanup = round.mount(this.area, api);
      window.gsap.from(this.area.firstElementChild, { opacity: 0, y: 24, duration: 0.45, ease: 'power2.out' });
    });
  }

  async awardStars(i, stars, mistakes) {
    const overlay = h(`<div class="star-award">
      <div class="award-box panel">
        <div class="award-kicker">Round ${i + 1} complete!</div>
        <div class="award-stars">${[0, 1, 2].map(() => starSVG('off')).join('')}</div>
        <p class="award-text">${mistakes === 0 ? 'Perfect — no mistakes!' : mistakes <= 2 ? `Great! Only ${mistakes} mistake${mistakes === 1 ? '' : 's'}.` : 'You finished it — well done!'}</p>
        <button class="btn primary award-next" type="button">${i === ROUNDS.length - 1 ? `${icon('trophy')} See results` : `Next round ${icon('arrowRight')}`}</button>
      </div>
    </div>`);
    this.el.appendChild(overlay);
    const gsap = window.gsap;
    const btn = overlay.querySelector('.award-next');
    gsap.set(btn, { opacity: 0, y: 10 });
    gsap.fromTo(overlay.querySelector('.award-box'), { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.8)' });
    await wait(400);
    await popStars(overlay.querySelectorAll('.award-stars .star'), stars);
    const total = this.results.reduce((a, b) => a + b, 0);
    const tot = this.el.querySelector('.ch-stars-total');
    tot.querySelector('span').textContent = total;
    gsap.fromTo(tot, { scale: 1.4 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2,0.4)' });
    gsap.to(btn, { opacity: 1, y: 0, duration: 0.3 });
    btn.focus({ preventScroll: true });
    await new Promise((r) => btn.addEventListener('click', () => { sfx.click(); r(); }, { once: true }));
    gsap.to(overlay, { opacity: 0, duration: 0.25, onComplete: () => overlay.remove() });
  }

  showResults() {
    this.finished = true;
    const total = this.results.reduce((a, b) => a + b, 0);
    const max = ROUNDS.length * 3;
    const prevBest = store.progress.bestStars;
    store.recordChallenge(total);
    this.renderProgress(ROUNDS.length);
    const msg = total === max ? 'PERFECT! You are a Solar System expert!'
      : total >= max * 0.75 ? 'Stellar work, explorer!'
        : total >= max * 0.5 ? 'Great job! You know your way around space.'
          : 'Nice try! Explore the museum again and come back for more stars.';
    this.el.querySelector('.ch-kicker').textContent = 'Results';
    this.el.querySelector('.ch-title').innerHTML = `${icon('trophy')} Challenge complete!`;
    this.el.querySelector('.ch-instr').textContent = '';
    this.area.innerHTML = '';
    const res = h(`<div class="results">
      <div class="results-total"><span class="rt-num">0</span><span class="rt-of">/ ${max}</span>${icon('star')}</div>
      <p class="results-msg">${msg}</p>
      ${total > prevBest && prevBest > 0 ? `<p class="results-best">${icon('sparkle')} New best score!</p>` : ''}
      <div class="results-rounds">${ROUNDS.map((r, i) => `<div class="rr"><span class="rr-title">${icon(r.icon)} ${esc(r.title)}</span><span class="rr-stars">${[0, 1, 2].map((k) => starSVG(k < this.results[i] ? 'on static' : 'off')).join('')}</span></div>`).join('')}</div>
      <div class="row center results-actions">
        <button class="btn primary big again" type="button">${icon('reset')} Play again</button>
        <button class="btn ghost big back" type="button">${icon('home')} Back to museum</button>
      </div>
    </div>`);
    this.area.appendChild(res);
    const gsap = window.gsap;
    const num = res.querySelector('.rt-num');
    const c = { v: 0 };
    sfx.fanfare();
    confetti({ count: total === max ? 220 : 140 });
    gsap.to(c, { v: total, duration: dur(1.4, 0.3), ease: 'power2.out', onUpdate: () => { num.textContent = Math.round(c.v); } });
    gsap.from(res.querySelector('.results-total'), { scale: 0.3, opacity: 0, duration: 0.7, ease: 'back.out(2)' });
    if (!reducedMotion()) gsap.from(res.querySelectorAll('.rr'), { x: -30, opacity: 0, stagger: 0.1, duration: 0.4, delay: 0.4 });
    res.querySelector('.again').addEventListener('click', () => { sfx.click(); this.aborted = false; this.start(); });
    res.querySelector('.back').addEventListener('click', () => { sfx.click(); this.exit(); });
  }

  exit() {
    this.aborted = true;
    this.cancelRound?.();
    this.cancelRound = null;
    this.el.querySelectorAll('.star-award').forEach((x) => x.remove());
    window.gsap.to(this.el, {
      opacity: 0, duration: 0.35, onComplete: () => {
        this.el.classList.add('hidden');
        this.el.style.opacity = '';
        this.area.innerHTML = '';
        this.aborted = false;
        this.onExit?.();
      },
    });
  }
}

/** Stars pop in one by one: scale-up with overshoot, a spin and a sparkle burst. */
export async function popStars(nodes, count) {
  const gsap = window.gsap;
  for (let k = 0; k < nodes.length; k++) {
    const s = nodes[k];
    if (k < count) {
      s.classList.remove('off');
      s.classList.add('on');
      if (reducedMotion()) {
        gsap.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      } else {
        gsap.fromTo(s, { scale: 0, rotation: -40 }, { scale: 1, rotation: 0, duration: 0.6, ease: 'elastic.out(1.1, 0.45)' });
        burst(s);
      }
      sfx.star(k);
      await wait(reducedMotion() ? 150 : 380);
    } else {
      gsap.fromTo(s, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3 });
      sfx.starMissing();
      await wait(200);
    }
  }
}

function burst(el) {
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 10; i++) {
    const p = document.createElement('span');
    p.className = 'star-spark';
    document.body.appendChild(p);
    const a = (i / 10) * Math.PI * 2;
    const d = r.width * (0.7 + Math.random() * 0.5);
    window.gsap.fromTo(p, { x: cx, y: cy, scale: 1, opacity: 1 }, {
      x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, scale: 0, opacity: 0, duration: 0.6, ease: 'power2.out', onComplete: () => p.remove(),
    });
  }
}
