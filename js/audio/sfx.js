/*
 * Sound effects, synthesised live with the Web Audio API (no audio files, no licences needed).
 * Soft "glass" sine tones with a light echo, matching the Holo Deck style.
 */
import { store } from '../state.js';
import { THEME } from '../data/themes.js';

let ctx = null;
let master = null;
let echoSend = null;

function ensure() {
  if (!store.settings.sound) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    // simple echo bus
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.18;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    echoSend = ctx.createGain();
    echoSend.gain.value = 0;
    echoSend.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(master);
  }
  if (ctx.state === 'suspended') ctx.resume();
  const flav = flavour();
  echoSend.gain.value = flav.echo;
  return ctx;
}

const flavour = () => THEME.sound;

function tone({ freq = 440, to = null, type, dur = 0.15, vol = 0.3, delay = 0, attack = 0.005 }) {
  const c = ensure();
  if (!c) return;
  const f = flavour();
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type || f.wave;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  g.connect(echoSend);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.3, vol = 0.2, from = 400, to = 4000, delay = 0, q = 1.2, type = 'bandpass' }) {
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = type;
  filt.Q.value = q;
  filt.frequency.setValueAtTime(from, t0);
  filt.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filt); filt.connect(g); g.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

const b = () => flavour().bright;

export const sfx = {
  unlockAudio() { ensure(); },
  click() { tone({ freq: 660 * b(), to: 880 * b(), dur: 0.07, vol: 0.12 }); },
  hover() { tone({ freq: 1200 * b(), dur: 0.04, vol: 0.04 }); },
  open() { tone({ freq: 420 * b(), to: 760 * b(), dur: 0.14, vol: 0.12 }); },
  close() { tone({ freq: 700 * b(), to: 380 * b(), dur: 0.12, vol: 0.1 }); },
  whoosh() { noise({ dur: 0.9, vol: 0.22, from: 200, to: 3200, q: 0.8 }); },
  whooshBack() { noise({ dur: 0.8, vol: 0.18, from: 3000, to: 220, q: 0.8 }); },
  stampThump() {
    tone({ freq: 160, to: 45, type: 'sine', dur: 0.35, vol: 0.7, attack: 0.002 });
    noise({ dur: 0.18, vol: 0.35, from: 1800, to: 300, q: 0.6, type: 'lowpass' });
  },
  ink() { noise({ dur: 0.25, vol: 0.08, from: 5000, to: 1500, q: 2 }); },
  star(i = 0) {
    const base = [784, 988, 1175, 1568][i % 4] * b();
    tone({ freq: base, to: base * 1.5, dur: 0.18, vol: 0.2 });
    tone({ freq: base * 2, dur: 0.12, vol: 0.06, delay: 0.05 });
  },
  starMissing() { tone({ freq: 240, dur: 0.12, vol: 0.06 }); },
  correct() {
    tone({ freq: 660 * b(), dur: 0.12, vol: 0.18 });
    tone({ freq: 990 * b(), dur: 0.2, vol: 0.18, delay: 0.09 });
  },
  wrong() {
    tone({ freq: 220, to: 150, dur: 0.22, vol: 0.18, type: 'sawtooth' });
  },
  unlock() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f * b(), dur: 0.25, vol: 0.18, delay: i * 0.1 }));
  },
  fanfare() {
    [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) =>
      tone({ freq: f * b(), dur: 0.22, vol: 0.18, delay: i * 0.11 })
    );
  },
  pop() { tone({ freq: 500 * b(), to: 1100 * b(), dur: 0.08, vol: 0.12 }); },
  type() { tone({ freq: 1500 * b() + Math.random() * 200, dur: 0.025, vol: 0.07 }); },
};
