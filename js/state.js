/* Progress + settings, persisted in localStorage, with a tiny event emitter. */
import { STAMP_IDS } from './data/bodies.js';

const PROGRESS_KEY = 'ssm.progress.v1';
const SETTINGS_KEY = 'ssm.settings.v1';

const defaultProgress = () => ({
  stamps: {},              // { earth: 1733000000000, ... } timestamp of first visit
  introDone: false,
  challengeAnnounced: false,
  challengeRuns: 0,
  bestStars: 0,
  lastStars: null,
});

const defaultSettings = () => ({
  sound: true,
  motion: 'auto',   // auto | reduced | full
  quality: 'auto',  // auto | high | low
});

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return { ...fallback(), ...JSON.parse(raw) };
  } catch {
    return fallback();
  }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: ignore */ }
}

const listeners = new Map();

export const store = {
  progress: load(PROGRESS_KEY, defaultProgress),
  settings: load(SETTINGS_KEY, defaultSettings),

  on(evt, fn) {
    if (!listeners.has(evt)) listeners.set(evt, new Set());
    listeners.get(evt).add(fn);
    return () => listeners.get(evt).delete(fn);
  },
  emit(evt, payload) {
    listeners.get(evt)?.forEach((fn) => fn(payload));
  },

  saveProgress() { save(PROGRESS_KEY, this.progress); this.emit('progress', this.progress); },
  saveSettings() { save(SETTINGS_KEY, this.settings); this.emit('settings', this.settings); },

  setSetting(key, value) {
    this.settings[key] = value;
    this.saveSettings();
    this.emit(`setting:${key}`, value);
  },

  hasStamp(id) { return !!this.progress.stamps[id]; },
  stampCount() { return STAMP_IDS.filter((id) => this.progress.stamps[id]).length; },
  stampsLeft() { return STAMP_IDS.length - this.stampCount(); },
  allStamps() { return this.stampsLeft() === 0; },
  hasAnyProgress() { return this.stampCount() > 0 || this.progress.introDone; },

  /** Returns true if this was a NEW stamp. */
  addStamp(id) {
    if (this.progress.stamps[id]) return false;
    this.progress.stamps[id] = Date.now();
    this.saveProgress();
    this.emit('stamp', id);
    return true;
  },

  recordChallenge(stars) {
    this.progress.challengeRuns += 1;
    this.progress.lastStars = stars;
    this.progress.bestStars = Math.max(this.progress.bestStars, stars);
    this.saveProgress();
  },

  resetProgress() {
    this.progress = defaultProgress();
    this.saveProgress();
    this.emit('reset');
  },
};

/* ---------- motion preference ---------- */
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
export function reducedMotion() {
  const m = store.settings.motion;
  if (m === 'reduced') return true;
  if (m === 'full') return false;
  return mq.matches;
}
mq.addEventListener?.('change', () => store.emit('motion'));

/** Duration helper: calmer, shorter animations when reduced motion is on. */
export function dur(seconds, reducedFactor = 0.35) {
  return reducedMotion() ? seconds * reducedFactor : seconds;
}

export const isTouch = () => window.matchMedia('(pointer: coarse)').matches;
export const isSmallScreen = () => Math.min(window.innerWidth, window.innerHeight) < 600;
