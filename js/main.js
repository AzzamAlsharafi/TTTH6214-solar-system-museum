/*
 * Solar System Museum: app entry point.
 * Screens: loading, welcome, hub, world view (Orbi narrates; stamp after "Got it"), challenge, results.
 */
import { Engine } from './three/engine.js';
import { Hub } from './three/hub.js';
import { BodyView, BODY_R } from './three/bodyview.js';
import { manager, moonTexture } from './three/textures.js';
import { ALL_FAMOUS_MOONS, BODY_BY_ID } from './data/bodies.js';
import { store, reducedMotion, dur } from './state.js';
import { NARRATION } from './data/narration.js';
import { sfx } from './audio/sfx.js';
import { $, h, wait } from './ui/dom.js';
import { icon } from './ui/icons.js';
import { LabelLayer } from './ui/labels.js';
import { Guide } from './ui/guide.js';
import { playStampMoment } from './ui/stamps.js';
import { HubUI } from './ui/hubUI.js';
import { BodyPanel } from './ui/bodyPanel.js';
import { setModalLayer } from './ui/modal.js';
import { openSettings } from './ui/settings.js';
import { Challenge } from './challenge/challenge.js';

const GLIDE_IN = 2.4;   // seconds: hub → world view (one continuous camera move)
const GLIDE_OUT = 2.2;  // seconds: world view → hub

const app = {
  busy: false,
  bodyId: null,
  _mode: 'loading',
  get mode() { return this._mode; },
  set mode(m) { this._mode = m; document.body.dataset.mode = m; },
};
window.__ssm = app; // handy for debugging in the console

/* ---------------- helpers ---------------- */
function applyMotion() {
  document.body.classList.toggle('reduced-motion', reducedMotion());
}
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

/* ---------------- boot ---------------- */
async function boot() {
  applyMotion();
  const loadBar = $('#loading .load-bar span');
  const loadText = $('#loading .load-pct');

  if (!webglAvailable()) {
    $('#loading .load-msg').textContent = 'Sorry! This museum needs a browser with 3D (WebGL) support. Please try a recent Chrome, Edge, Firefox or Safari.';
    return;
  }
  if (!window.gsap) {
    $('#loading .load-msg').textContent = 'Could not load the animation library. Please check your internet connection and reload.';
    return;
  }

  let loaded = false;
  const texturesDone = new Promise((resolve) => {
    manager.onProgress = (url, n, total) => {
      const p = Math.round((n / total) * 100);
      loadBar.style.width = `${p}%`;
      loadText.textContent = `${p}%`;
    };
    manager.onLoad = () => { loaded = true; resolve(); };
    manager.onError = (url) => console.warn('Could not load', url);
  });

  const engine = new Engine($('#scene'));
  app.engine = engine;
  // preload every moon map with the rest of the textures (so world views open without pop-in)
  ALL_FAMOUS_MOONS.forEach((m) => moonTexture(m.id));
  const hub = new Hub(engine);
  const bodyView = new BodyView(engine);
  app.hub = hub;
  app.bodyView = bodyView;

  const ui = $('#ui');
  setModalLayer($('#modals'));
  app.labels = new LabelLayer(engine, $('#labels'));
  app.guide = new Guide(ui);
  app.guide.onAvatar = () => {
    if (app.mode !== 'body' || app.busy) return false;
    narrate(app.bodyId); // tap Orbi in a world view: hear about this world again
    return true;
  };
  app.hubUI = new HubUI(ui, {
    hub, labels: app.labels,
    onOpenBody: (id) => openBody(id),
    onChallenge: () => openChallenge(),
  });
  app.bodyPanel = new BodyPanel(ui, {
    engine, bodyView, labels: app.labels,
    onBack: () => closeBody(),  });
  app.challenge = new Challenge(ui, { onExit: () => closeChallenge() });
  setupTopBar();
  setupPointer();
  setupKeys();

  store.on('setting:motion', applyMotion);
  store.on('motion', applyMotion);
  store.on('reset', () => onReset());

  // welcome camera pose + start rendering behind the loading screen
  hub.onResize(window.innerWidth, window.innerHeight);
  hub.jumpTo(hub.welcomePose());
  app.labels.setVisible(false);
  engine.controls.enabled = false;
  engine.controls.autoRotate = true;
  engine.controls.autoRotateSpeed = 0.25;
  engine.start();

  await Promise.race([texturesDone, wait(20000)]);
  if (!loaded) console.warn('Continuing before every texture finished loading.');
  await wait(250);
  showWelcome();
}

/* ---------------- top bar ---------------- */
function setupTopBar() {
  const bar = $('#topbar');
  bar.innerHTML = `
    <button class="icon-btn sound-btn" type="button" aria-label="Sound on or off">${icon(store.settings.sound ? 'soundOn' : 'soundOff')}</button>
    <button class="icon-btn settings-btn" type="button" aria-label="Settings">${icon('gear')}</button>`;
  const soundBtn = bar.querySelector('.sound-btn');
  soundBtn.addEventListener('click', () => {
    store.setSetting('sound', !store.settings.sound);
    sfx.click();
  });
  store.on('setting:sound', (v) => { soundBtn.innerHTML = icon(v ? 'soundOn' : 'soundOff'); });
  bar.querySelector('.settings-btn').addEventListener('click', () => {
    sfx.open();
    openSettings({ onFillStamps: () => onStampsFilled() });
  });
}

/* ---------------- pointer on the 3D canvas ---------------- */
function setupPointer() {
  const e = app.engine;
  e.onHover = (obj) => {
    if (app.busy) return;
    if (app.mode === 'hub') {
      const id = obj?.userData.bodyId || null;
      if (id !== app.hub.hovered && id) sfx.hover();
      app.hub.setHovered(id);
      document.body.style.cursor = id ? 'pointer' : '';
      app.labels.items.forEach((it, key) => it.el.classList.toggle('hover', key === `hub:${id}`));
    } else if (app.mode === 'body') {
      const id = obj?.userData.moonId || null;
      app.bodyPanel.onHoverMoon(id);
      document.body.style.cursor = id ? 'pointer' : '';
    }
  };
  e.onPick = (obj) => {
    if (app.busy) return;
    if (app.mode === 'hub' && obj?.userData.bodyId) {
      sfx.click();
      openBody(obj.userData.bodyId);
    } else if (app.mode === 'body') {
      const id = obj?.userData.moonId || null;
      if (id) sfx.click();
      app.bodyPanel.selectMoon(id);
    }
  };
}

function setupKeys() {
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && app.mode === 'body' && !document.querySelector('.modal, .stamp-moment') && !app.bodyPanel.ddOpen) closeBody();
  });
}

/* ---------------- welcome ---------------- */
function showWelcome() {
  app.mode = 'welcome';
  const loading = $('#loading');
  window.gsap.to(loading, { opacity: 0, duration: 0.6, onComplete: () => loading.remove() });
  const hasProgress = store.hasAnyProgress();
  const w = h(`<section class="welcome" aria-label="Welcome">
    <div class="welcome-inner">
      <div class="welcome-kicker">${icon('sparkle')} Interactive digital exhibition</div>
      <h1 class="welcome-title"><span class="wt-1">Solar System</span><span class="wt-2">Museum</span></h1>
      <p class="welcome-intro">Fly through space, explore the Sun, eight planets and Pluto, collect a stamp for every world, and unlock the Space Challenge!</p>
      <div class="welcome-actions">
        ${hasProgress ? `<button class="btn primary big continue-btn" type="button">${icon('rocket')} Continue tour <small>${store.stampCount()}/10 stamps</small></button>` : ''}
        <button class="btn ${hasProgress ? 'ghost' : 'primary'} big start-btn" type="button">${icon(hasProgress ? 'reset' : 'rocket')} ${hasProgress ? 'Start over' : 'Start tour'}</button>
      </div>
    </div>
  </section>`);
  $('#ui').appendChild(w);
  const gsap = window.gsap;
  // starfield pops in, title letters rise in
  gsap.fromTo(app.engine.stars.material.uniforms.uReveal, { value: 0 }, { value: 1, duration: dur(2.4, 0.2), ease: 'power1.out' });
  gsap.from(w.querySelector('.welcome-kicker'), { y: -20, opacity: 0, duration: 0.6, delay: 0.3 });
  splitLetters(w.querySelector('.wt-1'));
  splitLetters(w.querySelector('.wt-2'));
  if (!reducedMotion()) {
    gsap.from(w.querySelectorAll('.welcome-title .ch'), { y: 50, opacity: 0, rotateX: -80, stagger: 0.035, duration: 0.7, ease: 'back.out(2)', delay: 0.4 });
  }
  gsap.from(w.querySelector('.welcome-intro'), { y: 20, opacity: 0, duration: 0.6, delay: 0.9 });
  gsap.from(w.querySelectorAll('.welcome-actions .btn'), { y: 24, opacity: 0, scale: 0.9, stagger: 0.1, duration: 0.5, delay: 1.1, ease: 'back.out(2)' });

  const go = async (reset) => {
    sfx.unlockAudio();
    sfx.whoosh();
    if (reset) store.resetProgress();
    await new Promise((r) => gsap.to(w, { opacity: 0, y: -30, duration: 0.5, ease: 'power2.in', onComplete: r }));
    w.remove();
    enterHub(true);
  };
  w.querySelector('.start-btn').addEventListener('click', async () => {
    if (hasProgress) {
      const { confirmModal } = await import('./ui/modal.js');
      const ok = await confirmModal({ title: 'Start over?', text: 'This clears your stamps so you can collect them again.', yes: 'Start over', no: 'Cancel', danger: true });
      if (!ok) return;
      go(true);
    } else go(false);
  });
  w.querySelector('.continue-btn')?.addEventListener('click', () => go(false));
}

function splitLetters(el) {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  let i = 0;
  el.innerHTML = text.split(' ').map((word) =>
    `<span class="word" aria-hidden="true">${[...word].map((c) => `<span class="ch" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' ');
}

/* ---------------- hub ---------------- */
async function enterHub(fromWelcome = false) {
  const { hub, engine } = app;
  app.mode = 'transition';
  app.busy = true;
  engine.controls.autoRotate = false;
  engine.pickTargets = hub.pickTargets;
  app.labels.setEnabled('hub:', true);
  await hub.goOverview(fromWelcome ? dur(2.6, 0.4) : 1.6);
  app.mode = 'hub';
  app.busy = false;
  app.hubUI.show(); // planet names fade in once, together with the HUD
  // first visit only: Orbi flies in and introduces the museum
  if (!store.progress.introDone) {
    await wait(reducedMotion() ? 100 : 500);
    app.guide.say(NARRATION.welcome.text);
    store.progress.introDone = true;
    store.saveProgress();
  }
}

/* ---------------- world view ---------------- */
async function openBody(id) {
  if (app.busy || app.mode !== 'hub') return;
  const { hub, bodyView, engine } = app;
  app.busy = true;
  app.mode = 'transition';
  app.bodyId = id;
  hub.setHovered(null);
  document.body.style.cursor = '';
  app.guide.hide();
  app.hubUI.hide();
  app.labels.setEnabled('hub:', false);
  sfx.whoosh();

  // the moon system appears around the planet while the camera glides in
  const item = hub.bodies.get(id);
  bodyView.build(item);
  bodyView.setVisible(true);
  const glide = dur(GLIDE_IN, 0.4);
  bodyView.moonSystem.scale.setScalar(0.001);
  window.gsap.to(bodyView.moonSystem.scale, { x: 1, y: 1, z: 1, duration: glide * 0.6, ease: 'power3.out', delay: glide * 0.4 });
  app.bodyPanel.show(id, { glide }); // the view shifts beside the panel during the same move

  await hub.enterBody(id, { bodyR: BODY_R, getEndDist: () => bodyView.defaultDistance(), duration: GLIDE_IN });
  bodyView.setControlLimits();
  app.mode = 'body';
  app.busy = false;
  app.labels.setVisible(true);
  app.bodyPanel.addMoonLabels();
  const moonLabels = document.querySelectorAll('#labels .moon-label');
  if (moonLabels.length) window.gsap.fromTo(moonLabels, { opacity: 0 }, { opacity: 1, duration: 0.5 });
  app.guide.setPinned(true); // in a world view Orbi stays; tap Orbi to hear the story again
  narrate(id);
}

/** Orbi tells the story of this world in the speech bubble. "Got it" collects the stamp. */
function narrate(id) {
  const nar = NARRATION[BODY_BY_ID[id].narrationId];
  app.guide.say(nar.text, {
    onDone: () => {
      if (!store.hasStamp(id) && app.mode === 'body' && app.bodyId === id) awardStamp(id);
    },
  });
}

async function awardStamp(id) {
  const { engine } = app;
  store.addStamp(id);
  app.busy = true;
  engine.controls.enabled = false;
  await playStampMoment(id, $('#modals'));
  if (app.mode === 'body') engine.controls.enabled = true;
  app.busy = false;
  app.bodyPanel.updateStamp();
}

async function closeBody() {
  if (app.busy || app.mode !== 'body') return;
  const { hub, bodyView, engine } = app;
  app.busy = true;
  app.mode = 'transition';
  app.guide.setPinned(false);
  app.guide.hide(); // Orbi flies out with the world view
  sfx.whooshBack();
  const glide = dur(GLIDE_OUT, 0.4);
  app.bodyPanel.hide({ glide });
  window.gsap.to(bodyView.moonSystem.scale, { x: 0.001, y: 0.001, z: 0.001, duration: Math.min(0.8, glide * 0.4), ease: 'power2.in' });
  app.labels.setVisible(false);
  await hub.exitBody(app.bodyId, { duration: GLIDE_OUT });
  bodyView.setVisible(false);
  bodyView.clear();
  engine.pickTargets = hub.pickTargets;
  app.labels.setEnabled('hub:', true);
  app.mode = 'hub';
  app.busy = false;
  app.hubUI.show();
  afterReturnToHub();
}

function afterReturnToHub() {
  const p = store.progress;
  if (store.allStamps() && !p.challengeAnnounced) {
    p.challengeAnnounced = true;
    store.saveProgress();
    app.hubUI.celebrateUnlock();
    app.guide.say(NARRATION.challengeUnlock.text);
  }
}

/** Settings → "Fill all stamps" (demo shortcut). */
function onStampsFilled() {
  app.hubUI.updateChallenge();
  if (app.mode === 'body') app.bodyPanel.updateStamp();
  if (app.mode === 'hub') afterReturnToHub();
}

/* ---------------- challenge ---------------- */
async function openChallenge() {
  if (app.busy || app.mode !== 'hub') return;
  if (!store.allStamps()) {
    app.hubUI.shakeChallenge();
    app.guide.say(NARRATION.challengeLocked.text);
    return;
  }
  sfx.open();
  app.mode = 'challenge';
  app.guide.hide();
  await app.hubUI.hide();
  app.engine.controls.enabled = false;
  app.engine.controls.autoRotate = true;
  app.engine.controls.autoRotateSpeed = 0.35;
  app.challenge.start();
}

function closeChallenge() {
  app.engine.controls.autoRotate = false;
  app.hub.setControlLimits();
  app.mode = 'hub';
  app.hubUI.show();
}

/* ---------------- reset ---------------- */
function onReset() {
  app.hubUI.updateChallenge();
  if (app.mode === 'body') app.bodyPanel.render();
}

boot().catch((err) => {
  console.error(err);
  const msg = document.querySelector('#loading .load-msg');
  if (msg) msg.textContent = 'Something went wrong while starting the museum. Please reload the page.';
});
