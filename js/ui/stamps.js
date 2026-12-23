/* Stamp artwork (crisp vector "ink"), the stamp card (hub corner + big view), and the stamp moment. */
import { BODY_BY_ID, STAMP_IDS } from '../data/bodies.js';
import { h, esc, wait } from './dom.js';
import { icon } from './icons.js';
import { store, reducedMotion } from '../state.js';
import { sfx } from '../audio/sfx.js';
import { openModal } from './modal.js';

/* Line-art glyph per body, drawn in "ink" (currentColor). Centre at 60,60. */
const GLYPHS = {
  sun: `<circle cx="60" cy="60" r="12"/>${Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `<line x1="${60 + Math.cos(a) * 16}" y1="${60 + Math.sin(a) * 16}" x2="${60 + Math.cos(a) * 22}" y2="${60 + Math.sin(a) * 22}"/>`;
  }).join('')}`,
  mercury: '<circle cx="60" cy="60" r="14"/><circle cx="55" cy="55" r="3"/><circle cx="65" cy="64" r="4"/><circle cx="57" cy="67" r="1.8"/>',
  venus: '<circle cx="60" cy="60" r="16"/><path d="M47 54q13-6 26 0M45 61q15 5 30 0M48 68q12-4 24 0"/>',
  earth: '<circle cx="60" cy="60" r="16"/><path d="M50 50q5-3 8 1t-2 7q-4 2-3 7M64 48q6 2 8 8-4 1-6 5t2 9"/>',
  mars: '<circle cx="60" cy="60" r="13"/><path d="M52 50q8-4 16 0"/><path d="M55 66l4-7 4 7z"/>',
  jupiter: '<circle cx="60" cy="60" r="19"/><path d="M42 53h36M41 60h38M43 67h34"/><ellipse cx="66" cy="64" rx="4.5" ry="2.6"/>',
  saturn: '<circle cx="60" cy="60" r="12"/><ellipse cx="60" cy="60" rx="25" ry="7" transform="rotate(-18 60 60)"/>',
  uranus: '<circle cx="60" cy="60" r="15"/><path d="M47 55q13 4 26 0M46.5 64q13.5 4 27 0"/>',
  neptune: '<circle cx="60" cy="60" r="14"/><ellipse cx="55" cy="56" rx="4" ry="2.5"/><path d="M52 66q8 3 16-1M60 50q5 1 8 4"/>',
  pluto: '<circle cx="60" cy="60" r="12"/><path d="M60 68l-5.5-5.5a3.2 3.2 0 0 1 5.5-4.3 3.2 3.2 0 0 1 5.5 4.3z"/>',
};

const INK = {
  sun: '#d9480f', mercury: '#6b6f76', venus: '#b7791f', earth: '#1c6dd0', mars: '#c2410c',
  jupiter: '#a16207', saturn: '#a87b1c', uranus: '#0e8a96', neptune: '#2b50c8', pluto: '#9a5b48',
};

let stampUid = 0;
export function stampSVG(id) {
  const b = BODY_BY_ID[id];
  const u = `${id}-${++stampUid}`;
  // bold and simple, so it stays readable even as a small stamp on the card
  const star = (a) => {
    const x = 60 + Math.cos(a) * 47, y = 60 + Math.sin(a) * 47;
    return `<path class="stamp-star" d="M${x} ${y - 4.2}l1.3 2.9 2.9 1.3-2.9 1.3-1.3 2.9-1.3-2.9-2.9-1.3 2.9-1.3z"/>`;
  };
  return `<svg class="stamp-svg" viewBox="0 0 120 120" style="--ink:${INK[id]}" role="img" aria-label="${esc(b.name)} stamp">
    <defs><path id="st-top-${u}" d="M 20 60 A 40 40 0 0 1 100 60"/></defs>
    <g class="stamp-ink">
      <circle class="stamp-disc" cx="60" cy="60" r="56"/>
      <circle class="stamp-ring-o" cx="60" cy="60" r="56"/>
      <circle class="stamp-ring-c" cx="60" cy="60" r="35.5"/>
      <text class="stamp-name"><textPath href="#st-top-${u}" startOffset="50%" text-anchor="middle">${esc(b.name.toUpperCase())}</textPath></text>
      ${star(Math.PI * 0.5)}${star(Math.PI * 0.72)}${star(Math.PI * 0.28)}
      <g class="stamp-glyph" transform="translate(60 60) scale(1.35) translate(-60 -60)">${GLYPHS[id]}</g>
    </g>
  </svg>`;
}

function slotHTML(id, big = false) {
  const has = store.hasStamp(id);
  const b = BODY_BY_ID[id];
  return `<div class="stamp-slot ${has ? 'filled' : ''}" data-id="${id}" title="${esc(b.name)}${has ? ' — collected' : ''}">
    <div class="slot-empty"><span>${big ? esc(b.name) : '?'}</span></div>
    <div class="slot-stamp" style="--rot:${stampRot(id)}deg">${stampSVG(id)}</div>
    ${big ? `<div class="slot-label">${esc(b.name)}</div>` : ''}
  </div>`;
}

export function stampGridHTML(big = false) {
  return `<div class="stamp-grid ${big ? 'big' : ''}">${STAMP_IDS.map((id) => slotHTML(id, big)).join('')}</div>`;
}

/* ---------- Stamp card in the hub corner ---------- */
export class StampCard {
  constructor(root, { onVisit } = {}) {
    this.onVisit = onVisit;
    this.el = h(`<button class="stamp-card panel" type="button" aria-label="Open your stamp card">
      <div class="stamp-card-head">${icon('stamp')}<span class="stamp-card-title">Stamp Card</span><span class="stamp-count"></span></div>
      <div class="stamp-card-body"></div>
      <div class="stamp-progress"><span></span></div>
    </button>`);
    root.appendChild(this.el);
    this.el.addEventListener('click', () => { sfx.open(); this.openBig(); });
    this.render();
    store.on('progress', () => this.render());
  }

  render() {
    const n = store.stampCount();
    this.el.querySelector('.stamp-count').textContent = `${n}/${STAMP_IDS.length}`;
    this.el.querySelector('.stamp-card-body').innerHTML = stampGridHTML(false);
    this.el.querySelector('.stamp-progress span').style.width = `${(n / STAMP_IDS.length) * 100}%`;
    this.el.classList.toggle('complete', n === STAMP_IDS.length);
  }

  pulse() {
    window.gsap.fromTo(this.el, { scale: 1 }, { scale: 1.08, duration: 0.2, yoyo: true, repeat: 1, ease: 'power2.out' });
  }

  openBig() {
    const n = store.stampCount();
    const content = h(`<div class="stamp-big">
      <p class="lead">${n === STAMP_IDS.length ? 'Your card is full! The Space Challenge is open.' : `Visit every world to fill your card. ${STAMP_IDS.length - n} to go!`}</p>
      ${stampGridHTML(true)}
    </div>`);
    const m = openModal({ title: 'My Stamp Card', icon: 'stamp', content, className: 'modal-stamps' });
    content.querySelectorAll('.stamp-slot').forEach((slot) => {
      slot.setAttribute('tabindex', '0');
      slot.setAttribute('role', 'button');
      const go = () => { m.close(); this.onVisit?.(slot.dataset.id); };
      slot.addEventListener('click', go);
      slot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(); });
    });
    if (!reducedMotion()) {
      window.gsap.from(content.querySelectorAll('.stamp-slot'), { scale: 0.6, opacity: 0, stagger: 0.04, duration: 0.35, ease: 'back.out(2)' });
    }
  }
}


/** Each stamp sits at a slightly different angle, like a real rubber stamp. */
export function stampRot(id) { return ((id.charCodeAt(0) * 7) % 17) - 8; }

/* ---------- Stamp moment: the ink mark slams onto the card (no stamper) ---------- */
export async function playStampMoment(id, root) {
  const b = BODY_BY_ID[id];
  const n = store.stampCount();
  const total = STAMP_IDS.length;
  const el = h(`<div class="stamp-moment" role="dialog" aria-modal="true" aria-label="New stamp collected">
    <div class="sm-backdrop"></div>
    <div class="sm-stage">
      <div class="sm-banner">${icon('sparkle')} New stamp! ${icon('sparkle')}</div>
      <div class="sm-card panel">
        <div class="sm-card-title">${icon('stamp')} Stamp Card <span>${n - 1}/${total}</span></div>
        ${stampGridHTML(true)}
      </div>
      <div class="sm-caption"><strong>${esc(b.name)}</strong> collected! <span class="sm-left">${total - n === 0 ? 'Your card is full!' : `${total - n} to go`}</span></div>
      <button class="btn primary sm-continue" type="button">Continue ${icon('arrowRight')}</button>
    </div>
  </div>`);
  root.appendChild(el);
  const gsap = window.gsap;
  const slot = el.querySelector(`.sm-card .stamp-slot[data-id="${id}"]`);
  slot.classList.remove('filled');
  const slotStamp = slot.querySelector('.slot-stamp');
  const caption = el.querySelector('.sm-caption');
  const btn = el.querySelector('.sm-continue');
  const banner = el.querySelector('.sm-banner');
  const card = el.querySelector('.sm-card');
  gsap.set([caption, btn], { opacity: 0, y: 10 });

  let resolveDone;
  const done = new Promise((r) => (resolveDone = r));
  let closing = false;
  const finish = () => {
    if (closing) return;
    closing = true;
    sfx.close();
    gsap.to(el, { opacity: 0, duration: 0.3, onComplete: () => { el.remove(); resolveDone(); } });
  };
  btn.addEventListener('click', finish);
  el.querySelector('.sm-backdrop').addEventListener('click', () => { if (btn.style.opacity !== '0') finish(); });

  gsap.from(el.querySelector('.sm-backdrop'), { opacity: 0, duration: 0.3 });
  gsap.from(card, { scale: 0.8, opacity: 0, y: 30, duration: 0.45, ease: 'back.out(1.6)' });
  gsap.from(banner, { scale: 0.4, opacity: 0, duration: 0.5, ease: 'back.out(2.2)', delay: 0.1 });
  await wait(600);

  const rot = stampRot(id);
  slot.classList.add('filled');
  if (reducedMotion()) {
    gsap.fromTo(slotStamp, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    sfx.stampThump();
  } else {
    const ring = h(`<span class="ink-ring" style="--ink:${INK[id]}"></span>`);
    slot.appendChild(ring);
    gsap.set(slotStamp, { rotation: rot });
    const tl = gsap.timeline();
    // the ink mark drops from above the card and hits it hard...
    tl.fromTo(slotStamp, { scale: 2.6, opacity: 0, rotation: rot + 16 }, {
      scale: 1, opacity: 1, rotation: rot, duration: 0.3, ease: 'power4.in',
    })
      // ...thump: the card dips, ink spreads in a ring, the mark settles
      .add(() => { sfx.stampThump(); sfx.ink(); })
      .fromTo(slotStamp, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' })
      .fromTo(ring, { scale: 0.7, opacity: 0.85 }, { scale: 1.5, opacity: 0, duration: 0.55, ease: 'power2.out' }, '<')
      .fromTo(card, { scale: 0.985, y: 4 }, { scale: 1, y: 0, duration: 0.5, ease: 'elastic.out(1.1, 0.35)' }, '<');
    await tl.then();
    ring.remove();
  }
  el.querySelector('.sm-card-title span').textContent = `${n}/${total}`;
  gsap.to(caption, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' });
  gsap.to(btn, { opacity: 1, y: 0, duration: 0.35, delay: 0.25 });
  btn.focus({ preventScroll: true });
  const auto = setTimeout(finish, 6500);
  await done;
  clearTimeout(auto);
}
