/*
 * Body view UI: back button, facts panel (side panel / bottom sheet), My Weight Here, Compare With,
 * and moon labels + tooltips. (The narration is spoken by Orbi in the guide bubble.)
 */
import * as THREE from 'three';
import {
  BODIES, BODY_BY_ID, FAMOUS_MOONS, smallMoonCount, sizeText, distanceText, gravityRatio, formatNumber, FACT_SOURCES,
} from '../data/bodies.js';
import { h, esc, sphereHTML } from './dom.js';
import { icon } from './icons.js';
import { store, reducedMotion, dur } from '../state.js';
import { sfx } from '../audio/sfx.js';
import { stampSVG } from './stamps.js';

const TYPE_CLASS = { star: 'type-star', rocky: 'type-rocky', gas: 'type-gas', ice: 'type-ice', dwarf: 'type-dwarf' };

export class BodyPanel {
  constructor(root, { engine, bodyView, labels, onBack }) {
    this.engine = engine;
    this.bodyView = bodyView;
    this.labels = labels;
    this.onBack = onBack;
    this.el = h(`<section class="body-ui hidden" aria-label="World view">
      <div class="body-top">
        <button class="btn back-btn" type="button">${icon('back')}<span>Solar System</span></button>      </div>
      <aside class="body-panel panel" aria-live="polite"></aside>
      <div class="body-hint"><span>${icon('hand')}</span> Drag to spin · Pinch or scroll to zoom</div>
    </section>`);
    root.appendChild(this.el);
    this.panel = this.el.querySelector('.body-panel');
    // the moon card sits in the top UI layer (not inside the world view), so it shows above Orbi
    this.tip = h('<div class="moon-tip panel hidden" role="dialog" aria-label="Moon info"></div>');
    root.appendChild(this.tip);
    this.el.querySelector('.back-btn').addEventListener('click', () => { sfx.click(); this.onBack?.(); });    this.selectedMoon = null;
    this.sheet = 'half';
    this.weightKg = Number(sessionStorage.getItem('ssm.weight')) || '';
    engine.add(this);
    window.addEventListener('resize', () => { if (!this.el.classList.contains('hidden')) this.layout(false); });
    this.tip.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('pointerdown', (e) => {
      if (this.ddOpen && !e.target.closest('.dd')) this.closeDropdown();
    });
  }

  get isSheet() { return window.innerWidth < 900; }
  /**
   * Show the panel while the camera glides in. The 3D view shifts beside the panel over `glide`
   * seconds (same time as the camera move), and the panel slides in near the end.
   */
  show(id, { glide = 0 } = {}) {
    this.id = id;
    this.def = BODY_BY_ID[id];
    this.sheet = 'half';
    this.render();    this.el.classList.remove('hidden');
    this.layout(glide > 0, glide || 0.6);
    const gsap = window.gsap;
    const delay = Math.max(0.2, glide * 0.45);
    if (this.isSheet) gsap.fromTo(this.panel, { yPercent: 100 }, { yPercent: 0, duration: dur(0.8), ease: 'power3.out', delay });
    else gsap.fromTo(this.panel, { xPercent: 110 }, { xPercent: 0, duration: dur(0.9), ease: 'power3.out', delay });
    gsap.fromTo(this.el.querySelector('.body-top'), { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: delay + 0.1 });
    const hint = this.el.querySelector('.body-hint');
    gsap.killTweensOf(hint);
    gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: glide + 0.4 });
    gsap.to(hint, { opacity: 0, duration: 0.8, delay: glide + 6 });
    if (!reducedMotion()) {
      gsap.from(this.panel.querySelectorAll('.stat'), { opacity: 0, y: 14, stagger: 0.04, duration: 0.4, delay: delay + 0.35, ease: 'power2.out' });
    }
  }

  /** Slide the panel away; the 3D view re-centres over `glide` seconds. */
  hide({ glide = 0.6 } = {}) {
    this.labels.clipRight = 0;
    this.labels.clipBottom = 0;
    this.closeTip();
    this.closeDropdown();
    this.selectedMoon = null;
    this.labels.clear('moon:');
    this.bodyView.setPanelInset(0, 0, true, glide);
    const gsap = window.gsap;
    return new Promise((resolve) => {
      const tw = this.isSheet ? { yPercent: 100 } : { xPercent: 110 };
      gsap.to(this.panel, { ...tw, duration: dur(0.45), ease: 'power2.in', onComplete: () => { this.el.classList.add('hidden'); resolve(); } });
      gsap.to(this.el.querySelector('.body-top'), { opacity: 0, y: -30, duration: 0.3 });
      gsap.to(this.el.querySelector('.body-hint'), { opacity: 0, duration: 0.3 });
    });
  }

  /** Tell the 3D view how much space the panel covers so the body stays centred in the free area. */
  layout(animate = true, duration = 0.6) {
    if (!this.def) return;
    const sheet = this.isSheet;
    this.el.classList.toggle('sheet', sheet);
    this.panel.dataset.sheet = this.sheet;
    if (sheet) {
      const hgt = this.sheet === 'full' ? window.innerHeight * 0.4 : this.sheet === 'peek' ? 120 : window.innerHeight * 0.46;
      this.bodyView.setPanelInset(0, hgt, animate, duration);
      this.labels.clipRight = 0;
      this.labels.clipBottom = this.sheet === 'full' ? window.innerHeight * 0.86 : this.sheet === 'peek' ? 128 : window.innerHeight * 0.46;
    } else {
      const w = Math.min(440, window.innerWidth * 0.42) + 24;
      this.bodyView.setPanelInset(w, 0, animate, duration);
      this.labels.clipRight = w;
      this.labels.clipBottom = 0;
    }
  }

  /** Update the stamp in the header after it was collected. */
  updateStamp() {
    const slot = this.panel.querySelector('.bp-stamp');
    if (!slot || !store.hasStamp(this.id)) return;
    slot.classList.add('on');
    slot.innerHTML = stampSVG(this.id);
    if (!reducedMotion()) window.gsap.fromTo(slot, { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'power4.in' });
  }

  setSheet(state) {
    this.sheet = state;
    this.layout(true);
  }

  render() {
    const b = this.def;
    const st = sizeText(b);
    const g = gravityRatio(b);
    const famous = FAMOUS_MOONS[b.id] || [];
    const small = smallMoonCount(b.id);
    const collected = store.hasStamp(b.id);
    this.panel.innerHTML = `
      <button class="sheet-handle" type="button" aria-label="Expand or collapse the facts panel"><span></span></button>
      <header class="bp-head">
        ${sphereHTML(b.id, { size: 56 })}
        <div class="bp-title">
          <h1>${esc(b.name)}</h1>
          <span class="type-badge ${TYPE_CLASS[b.type]}">${esc(b.typeLabel)}</span>
        </div>
        <div class="bp-stamp ${collected ? 'on' : ''}" title="${collected ? 'Stamp collected' : ''}">${collected ? stampSVG(b.id) : ''}</div>
      </header>
      <nav class="tabs" role="tablist">
        <button role="tab" type="button" data-tab="facts" aria-selected="true">${icon('info')}<span>Facts</span></button>
        <button role="tab" type="button" data-tab="weight" aria-selected="false">${icon('weight')}<span>My Weight</span></button>
        <button role="tab" type="button" data-tab="compare" aria-selected="false">${icon('compare')}<span>Compare</span></button>
      </nav>
      <div class="tab-body">
        <section class="tab-panel" data-panel="facts">
          ${b.id === 'pluto' ? `<div class="callout">${icon('info')}<p><strong>Was a planet until 2006!</strong> Pluto was called the ninth planet for 76 years. In 2006 scientists reclassified it as a <em>dwarf planet</em>, because it shares its orbit with many other icy objects.</p></div>` : ''}          <div class="stats">
            ${stat('ruler', 'Size', st.main, st.rel)}
            ${stat('sun', 'Distance from Sun', distanceText(b))}
            ${stat('clock', 'Day length', b.dayText)}
            ${stat('orbit', b.id === 'sun' ? 'Big trip' : 'Year length', b.yearText)}
            ${stat('thermo', 'Temperature', b.tempText)}
            ${stat('weight', 'Gravity', `${g >= 10 ? g.toFixed(0) : g.toFixed(2)} × Earth`, b.type === 'gas' || b.type === 'ice' ? 'at the cloud tops' : b.id === 'sun' ? 'at the surface' : '')}
          </div>
          ${b.id === 'sun' ? '' : `
          <h3 class="sec-title">${icon('moon')} Moons <span class="count-pill">${b.moons}</span></h3>
          <p class="moon-text">${esc(b.moonText)}</p>
          ${famous.length ? `<div class="moon-chips">${famous.map((m) => `<button class="moon-chip" type="button" data-moon="${m.id}">${sphereHTML(m.id, { size: 30, kind: 'moon' })}<span>${esc(m.name)}</span></button>`).join('')}</div>` : ''}
          ${small > 0 ? `<p class="small-moons">${icon('sparkle')} Plus ${small === 1 ? '1 smaller moon' : `about ${formatNumber(small)} smaller moons`}: the tiny dots circling ${b.id === 'pluto' ? 'Pluto' : 'the planet'}.</p>` : ''}
          ${famous.length ? `<p class="hint">${icon('hand')} Tap a moon (or its name) to meet it.</p>` : ''}`}
          <h3 class="sec-title">${icon('sparkle')} Fun facts</h3>
          <ul class="fun-facts">${b.funFacts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          <p class="source">Source: ${FACT_SOURCES.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</p>
        </section>
        <section class="tab-panel hidden" data-panel="weight">${this.weightHTML()}</section>
        <section class="tab-panel hidden" data-panel="compare">${this.compareHTML()}</section>
      </div>`;
    this.bind();
  }

  bind() {
    const p = this.panel;
    p.querySelectorAll('[role="tab"]').forEach((t) => t.addEventListener('click', () => { sfx.click(); this.selectTab(t.dataset.tab); }));
    p.querySelector('.sheet-handle').addEventListener('click', () => {
      sfx.click();
      this.setSheet(this.sheet === 'full' ? 'peek' : this.sheet === 'peek' ? 'half' : 'full');
    });
    this.bindSheetDrag(p.querySelector('.sheet-handle'));
    p.querySelectorAll('.moon-chip').forEach((c) => c.addEventListener('click', () => { sfx.click(); this.selectMoon(c.dataset.moon, true); }));
    this.bindWeight();
    this.bindCompare();
  }

  bindSheetDrag(handle) {
    let startY = null;
    handle.addEventListener('pointerdown', (e) => { startY = e.clientY; handle.setPointerCapture(e.pointerId); });
    handle.addEventListener('pointerup', (e) => {
      if (startY === null) return;
      const dy = e.clientY - startY;
      startY = null;
      if (Math.abs(dy) < 25) return; // treat as click
      const order = ['peek', 'half', 'full'];
      let i = order.indexOf(this.sheet);
      i = Math.max(0, Math.min(2, i + (dy < 0 ? 1 : -1)));
      this.setSheet(order[i]);
    });
  }

  selectTab(tab) {
    const p = this.panel;
    p.querySelectorAll('[role="tab"]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
    p.querySelectorAll('.tab-panel').forEach((s) => {
      const on = s.dataset.panel === tab;
      s.classList.toggle('hidden', !on);
      if (on) window.gsap.fromTo(s, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3 });
    });
    if (this.isSheet && this.sheet === 'peek') this.setSheet('half');
    if (tab === 'compare') this.updateCompare(true);
  }

  /* ---------------- My Weight Here ---------------- */
  weightHTML() {
    const b = this.def;
    const note = b.id === 'sun'
      ? 'You could never stand on the Sun — it is super-hot glowing gas! This is just for fun: your weight at its surface.'
      : b.type === 'gas' || b.type === 'ice'
        ? `${b.name} has no solid ground to stand on. This is your weight at the cloud tops.`
        : b.id === 'earth' ? 'This is home, so the number stays the same!' : '';
    return `<div class="weight">
      <p class="lead">How much would you weigh on <strong>${esc(b.name)}</strong>?</p>
      <label class="field-label" for="w-in">Your weight on Earth</label>
      <div class="weight-row">
        <button class="icon-btn step" data-step="-1" type="button" aria-label="Less">−</button>
        <div class="weight-input"><input id="w-in" type="number" inputmode="decimal" min="5" max="250" step="1" value="${this.weightKg}" placeholder="40"><span>kg</span></div>
        <button class="icon-btn step" data-step="1" type="button" aria-label="More">+</button>
        <button class="btn primary weigh-btn" type="button">${icon('weight')} Weigh me!</button>
      </div>
      <div class="weight-result hidden">
        <div class="dial">
          <svg viewBox="0 0 200 116" aria-hidden="true">
            <path class="dial-track" d="M20 100 A80 80 0 0 1 180 100"/>
            <path class="dial-fill" d="M20 100 A80 80 0 0 1 180 100" pathLength="100"/>
            ${Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return `<line class="dial-tick" x1="${100 + Math.cos(a) * 70}" y1="${100 - Math.sin(a) * 70}" x2="${100 + Math.cos(a) * 62}" y2="${100 - Math.sin(a) * 62}"/>`; }).join('')}
            <g class="dial-needle"><line x1="100" y1="100" x2="100" y2="34"/><circle cx="100" cy="100" r="7"/></g>
          </svg>
          <div class="dial-readout"><span class="w-num">0</span><small>kg</small></div>
        </div>
        <p class="weight-line"></p>
        <div class="w-bars">
          <div class="w-bar"><span class="w-bar-label">Earth</span><span class="w-bar-track"><i class="earth"></i></span><span class="w-bar-val w-earth"></span></div>
          <div class="w-bar"><span class="w-bar-label">${esc(b.name)}</span><span class="w-bar-track"><i class="here"></i></span><span class="w-bar-val w-here"></span></div>
        </div>
        <p class="hint">Your body stays the same — only the pull of gravity changes (${gravityRatio(b) >= 10 ? gravityRatio(b).toFixed(0) : gravityRatio(b).toFixed(2)} × Earth’s).</p>
        ${note ? `<p class="note">${icon('info')} ${esc(note)}</p>` : ''}
      </div>
    </div>`;
  }

  bindWeight() {
    const p = this.panel.querySelector('[data-panel="weight"]');
    const input = p.querySelector('input');
    p.querySelectorAll('.step').forEach((s) => s.addEventListener('click', () => {
      const v = Number(input.value) || 40;
      input.value = Math.max(5, Math.min(250, v + Number(s.dataset.step)));
      sfx.click();
    }));
    const go = () => {
      let v = Number(input.value);
      if (!v || v < 5 || v > 250) {
        input.classList.add('invalid');
        window.gsap.fromTo(input.parentElement, { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1.2,0.3)' });
        sfx.wrong();
        input.focus();
        return;
      }
      input.classList.remove('invalid');
      this.weightKg = v;
      sessionStorage.setItem('ssm.weight', String(v));
      this.showWeight(v);
    };
    p.querySelector('.weigh-btn').addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  showWeight(kg) {
    const b = this.def;
    const ratio = gravityRatio(b);
    const here = kg * ratio;
    const p = this.panel.querySelector('[data-panel="weight"]');
    const res = p.querySelector('.weight-result');
    res.classList.remove('hidden');
    const gsap = window.gsap;
    const max = Math.max(kg, here) * 1.15;
    const num = p.querySelector('.w-num');
    const counter = { v: 0 };
    sfx.open();
    gsap.fromTo(res, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.35 });
    gsap.to(counter, {
      v: here, duration: dur(1.4, 0.3), ease: 'power3.out',
      onUpdate: () => { num.textContent = counter.v >= 100 ? Math.round(counter.v).toLocaleString('en-US') : counter.v.toFixed(1); },
      onComplete: () => { sfx.correct(); gsap.fromTo(p.querySelector('.dial-readout'), { scale: 1.25 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.2,0.4)' }); },
    });
    const frac = Math.min(1, here / max);
    gsap.fromTo(p.querySelector('.dial-needle'), { rotation: -90, svgOrigin: '100 100' }, { rotation: -90 + 180 * frac, svgOrigin: '100 100', duration: dur(1.6, 0.3), ease: 'elastic.out(1, 0.45)' });
    gsap.fromTo(p.querySelector('.dial-fill'), { strokeDasharray: '0 100' }, { strokeDasharray: `${frac * 100} 100`, duration: dur(1.4, 0.3), ease: 'power3.out' });
    gsap.fromTo(p.querySelector('.w-bar-track .earth'), { width: '0%' }, { width: `${(kg / max) * 100}%`, duration: 0.8, ease: 'power2.out' });
    gsap.fromTo(p.querySelector('.w-bar-track .here'), { width: '0%' }, { width: `${(here / max) * 100}%`, duration: 1.2, ease: 'power3.out', delay: 0.15 });
    p.querySelector('.w-earth').textContent = `${kg} kg`;
    p.querySelector('.w-here').textContent = `${here >= 100 ? Math.round(here).toLocaleString('en-US') : here.toFixed(1)} kg`;
    p.querySelector('.weight-line').innerHTML = weightLine(b, kg, here, ratio);
  }

  /* ---------------- Compare With ---------------- */
  compareHTML() {
    const b = this.def;
    const def = b.id === 'earth' ? 'jupiter' : 'earth';
    this.compareWith = this.compareWith && this.compareWith !== b.id ? this.compareWith : def;
    return `<div class="compare">
      <p class="lead">See real sizes side by side.</p>
      <span class="field-label" id="cmp-label">Compare ${esc(b.name)} with</span>
      <div class="dd">
        <button class="dd-btn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="cmp-label">
          <span class="dd-value"></span><span class="dd-chev">${icon('back')}</span>
        </button>
        <ul class="dd-list panel hidden" role="listbox" aria-labelledby="cmp-label" tabindex="-1">
          ${BODIES.filter((x) => x.id !== b.id).map((x) => `<li role="option" data-id="${x.id}" aria-selected="${x.id === this.compareWith}">${sphereHTML(x.id, { size: 26, spin: false })}<span>${esc(x.name)}</span></li>`).join('')}
        </ul>
      </div>
      <div class="compare-stage">
        <div class="cmp-item a"><div class="cmp-ball"></div><span class="cmp-name">${esc(b.name)}</span></div>
        <div class="cmp-item b"><div class="cmp-ball"></div><span class="cmp-name"></span></div>
        <div class="cmp-tiny hidden"></div>
      </div>
      <p class="compare-line"></p>
      <p class="compare-sub hint"></p>
    </div>`;
  }

  /* A styled dropdown (native <select> menus cannot be styled consistently). */
  bindCompare() {
    const dd = this.panel.querySelector('.dd');
    const btn = dd.querySelector('.dd-btn');
    const list = dd.querySelector('.dd-list');
    const opts = [...list.querySelectorAll('[role="option"]')];
    this.dd = { dd, btn, list, opts };
    this.renderDropdownValue();
    btn.addEventListener('click', () => { sfx.click(); this.ddOpen ? this.closeDropdown() : this.openDropdown(); });
    btn.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); this.openDropdown(); }
    });
    opts.forEach((o) => {
      o.addEventListener('click', () => this.pickCompare(o.dataset.id));
      o.addEventListener('pointermove', () => this.focusOption(opts.indexOf(o)));
    });
    list.addEventListener('keydown', (e) => {
      const i = this.ddIndex ?? 0;
      if (e.key === 'ArrowDown') { e.preventDefault(); this.focusOption(Math.min(opts.length - 1, i + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); this.focusOption(Math.max(0, i - 1)); }
      else if (e.key === 'Home') { e.preventDefault(); this.focusOption(0); }
      else if (e.key === 'End') { e.preventDefault(); this.focusOption(opts.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pickCompare(opts[i].dataset.id); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); this.closeDropdown(); btn.focus(); }
    });
  }

  renderDropdownValue() {
    const x = BODY_BY_ID[this.compareWith];
    this.dd.btn.querySelector('.dd-value').innerHTML = `${sphereHTML(x.id, { size: 26, spin: false })}<span>${esc(x.name)}</span>`;
    this.dd.opts.forEach((o) => o.setAttribute('aria-selected', String(o.dataset.id === this.compareWith)));
  }

  openDropdown() {
    if (!this.dd || this.ddOpen) return;
    const { dd, btn, list, opts } = this.dd;
    this.ddOpen = true;
    dd.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    list.classList.remove('hidden');
    // open upwards if there is no room below (inside the scrolling panel)
    const room = this.panel.getBoundingClientRect().bottom - btn.getBoundingClientRect().bottom;
    dd.classList.toggle('up', room < Math.min(300, list.scrollHeight + 20));
    list.focus({ preventScroll: true });
    this.focusOption(Math.max(0, opts.findIndex((o) => o.dataset.id === this.compareWith)));
    if (!reducedMotion()) window.gsap.fromTo(list, { opacity: 0, y: dd.classList.contains('up') ? 8 : -8 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' });
  }

  closeDropdown() {
    if (!this.ddOpen) return;
    this.ddOpen = false;
    const { dd, btn, list } = this.dd;
    dd.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    list.classList.add('hidden');
  }

  focusOption(i) {
    this.ddIndex = i;
    this.dd.opts.forEach((o, j) => o.classList.toggle('active', i === j));
    this.dd.opts[i]?.scrollIntoView({ block: 'nearest' });
  }

  pickCompare(id) {
    this.compareWith = id;
    sfx.click();
    this.renderDropdownValue();
    this.closeDropdown();
    this.dd.btn.focus({ preventScroll: true });
    this.updateCompare(true);
  }

  updateCompare(animate) {
    const wrap = this.panel.querySelector('[data-panel="compare"]');
    if (!wrap || wrap.classList.contains('hidden')) return;
    const a = this.def;
    const b = BODY_BY_ID[this.compareWith];
    const stage = wrap.querySelector('.compare-stage');
    const W = stage.clientWidth || 320;
    const H = 210;
    const big = Math.max(a.diameterKm, b.diameterKm);
    // full drawn width of each world: Saturn's rings make it 2.24 × wider than the planet
    const span = (x) => x.diameterKm * (x.rings ? 2.24 : 1);
    const GAP = 30; // .compare-stage gap
    const avail = W - GAP - 24;
    let scale = Math.min((H - 30) / big, avail / (span(a) + span(b)));
    const smallOne = a.diameterKm < b.diameterKm ? a : b;
    if (smallOne.diameterKm * scale < 10) {
      // the small one becomes a marked dot: keep room for its marker and name, give the rest to the big one
      const bigOne = smallOne === a ? b : a;
      scale = Math.min((H - 30) / big, (avail - 56) / span(bigOne));
    }
    const set = (cls, body) => {
      const item = wrap.querySelector(`.cmp-item.${cls}`);
      const d = Math.max(2, body.diameterKm * scale);
      const ball = item.querySelector('.cmp-ball');
      ball.innerHTML = sphereHTML(body.id, { size: Math.round(d) });
      item.querySelector('.cmp-name').textContent = body.name;
      item.classList.toggle('is-tiny', d < 10);
      if (animate && !reducedMotion()) window.gsap.fromTo(ball.firstElementChild, { scale: 0 }, { scale: 1, duration: 0.7, ease: 'back.out(1.6)', delay: cls === 'b' ? 0.12 : 0 });
      return d;
    };
    const da = set('a', a);
    const db = set('b', b);
    const tiny = wrap.querySelector('.cmp-tiny');
    const small = da < db ? a : b;
    if (Math.min(da, db) < 10) {
      tiny.classList.remove('hidden');
      tiny.innerHTML = `${icon('target')} ${esc(small.name)} is the tiny dot!`;
    } else tiny.classList.add('hidden');
    wrap.querySelector('.compare-line').innerHTML = compareLine(a, b);
    const r = Math.max(a.diameterKm, b.diameterKm) / Math.min(a.diameterKm, b.diameterKm);
    const bigB = a.diameterKm >= b.diameterKm ? a : b;
    const smallB = bigB === a ? b : a;
    const vol = Math.pow(r, 3);
    wrap.querySelector('.compare-sub').textContent = r >= 1.5
      ? `About ${roundNice(vol)} ${smallB.id === 'sun' ? 'Suns' : plural(smallB.name)} could fit inside ${bigB.id === 'sun' ? 'the Sun' : bigB.name}.`
      : '';
  }

  /* ---------------- Moons: labels, selection, tooltip ---------------- */
  addMoonLabels() {
    this.labels.clear('moon:');
    for (const m of this.bodyView.moons) {
      this.labels.add(`moon:${m.def.id}`, {
        text: m.def.name, className: 'moon-label',
        getPos: (out) => (this.bodyView.isOccluded(m.pos) ? null : out.copy(m.pos)),
        getRadius: () => m.radius,
        onClick: (id) => { sfx.click(); this.selectMoon(m.def.id, true); },
      });
    }
  }

  onHoverMoon(id) {
    if (this.selectedMoon) return;
    this.bodyView.setHoveredMoon(id);
    if (id) { if (this.hoverMoon !== id) sfx.hover(); this.openTip(id, false); } else this.closeTip();
    this.hoverMoon = id;
  }

  selectMoon(id, fromUI = false) {
    if (!id) { this.selectedMoon = null; this.bodyView.setHoveredMoon(null); this.closeTip(); return; }
    this.selectedMoon = id;
    this.bodyView.setHoveredMoon(id);
    this.openTip(id, true);
    if (fromUI && this.isSheet && this.sheet === 'full') this.setSheet('half');
  }

  openTip(id, pinned) {
    const m = (FAMOUS_MOONS[this.id] || []).find((x) => x.id === id);
    if (!m) return;
    if (this.tipId !== id) {
      this.tip.innerHTML = `
        <div class="tip-head">${sphereHTML(m.id, { size: 40, kind: 'moon' })}<div><div class="tip-kicker">Moon of ${esc(this.def.name)}</div><h3>${esc(m.name)}</h3></div>
        <button class="icon-btn tiny tip-close" type="button" aria-label="Close">${icon('close')}</button></div>
        <p>${esc(m.fact)}</p>
        <p class="tip-meta">${formatNumber(m.diameterKm)} km wide</p>`;
      this.tip.querySelector('.tip-close').addEventListener('click', () => { sfx.close(); this.selectMoon(null); });
      this.tipId = id;
      this.tip.classList.remove('hidden');
      this.positionTip(); // place it next to the moon BEFORE it becomes visible
      window.gsap.fromTo(this.tip, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.25, ease: 'back.out(2)' });
    }
    this.tip.classList.toggle('pinned', pinned);
  }

  closeTip() {
    this.tipId = null;
    this.tip.classList.add('hidden');
  }

  /** The tip is positioned with left/top; GSAP animates only its scale/opacity (transform). */
  positionTip() {
    const pos = this.bodyView.moonWorldPos(this.tipId, TMP);
    if (!pos) return;
    const s = this.engine.project(pos);
    if (!s) return;
    const tw = this.tip.offsetWidth, th = this.tip.offsetHeight;
    const W = window.innerWidth, H = window.innerHeight;
    const rightLimit = this.isSheet ? W : W - (this.bodyView.panelInset.right || 0);
    const bottomLimit = H - (this.bodyView.panelInset.bottom || 0);
    let x = s.x + 26, y = s.y - th / 2;
    const left = x + tw > rightLimit - 10;
    if (left) x = s.x - tw - 26;
    x = Math.max(10, Math.min(x, rightLimit - tw - 10));
    y = Math.max(70, Math.min(y, bottomLimit - th - 10));
    this.tip.style.left = `${x.toFixed(1)}px`;
    this.tip.style.top = `${y.toFixed(1)}px`;
    this.tip.style.transformOrigin = left ? 'right center' : 'left center';
  }

  afterRender() {
    if (!this.tipId || this.el.classList.contains('hidden')) return;
    this.positionTip();
  }
}

const TMP = new THREE.Vector3();

function stat(ico, label, value, sub = '') {
  return `<div class="stat">${icon(ico)}<div><div class="stat-label">${esc(label)}</div><div class="stat-value">${esc(value)}</div>${sub ? `<div class="stat-sub">${esc(sub)}</div>` : ''}</div></div>`;
}

function plural(name) {
  if (name.startsWith('The ')) return name.slice(4) + 's';
  return name + 's';
}

function roundNice(n) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} million`;
  if (n >= 1000) return formatNumber(Math.round(n / 100) * 100);
  if (n >= 100) return formatNumber(Math.round(n / 10) * 10);
  return formatNumber(Math.round(n));
}

function compareLine(a, b) {
  const ra = a.diameterKm / b.diameterKm;
  const big = ra >= 1 ? a : b;
  const small = ra >= 1 ? b : a;
  const r = Math.max(ra, 1 / ra);
  const nm = (x) => (x.id === 'sun' ? 'the Sun' : x.name);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  if (r < 1.12) return `<strong>${esc(cap(nm(a)))}</strong> and <strong>${esc(nm(b))}</strong> are almost the same size!`;
  const times = r >= 10 ? Math.round(r).toLocaleString('en-US') : r < 2 ? r.toFixed(1) : (Math.round(r * 2) / 2).toString();
  return `<strong>${esc(cap(nm(big)))}</strong> is about <strong>${times} times</strong> wider than ${esc(nm(small))}.`;
}

function weightLine(b, kg, here, ratio) {
  const fmt = (v) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1));
  let fun;
  if (b.id === 'earth') fun = 'Same as always. Welcome home!';
  else if (ratio < 0.2) fun = `Super light! You could jump about ${Math.round(1 / ratio)} times higher than on Earth.`;
  else if (ratio < 0.6) fun = 'You would feel much lighter: perfect for giant leaps!';
  else if (ratio < 0.96) fun = 'A little lighter than on Earth.';
  else if (ratio <= 1.05) fun = 'Almost exactly the same as on Earth!';
  else if (ratio < 1.6) fun = 'A bit heavier, like wearing a full school backpack.';
  else if (ratio < 5) fun = 'Heavy! Every step would feel like hard work.';
  else fun = 'WAY too heavy to even stand up. You would be squashed flat!';
  return `On ${b.id === 'sun' ? 'the Sun' : esc(b.name)} you would weigh about <strong>${fmt(here)} kg</strong>. ${fun}`;
}
