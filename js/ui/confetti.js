/* Lightweight confetti / sparkle burst on a canvas overlay (glowing holo sparks). */
import { reducedMotion } from '../state.js';

export function confetti({ count = 140, duration = 3200 } = {}) {
  if (reducedMotion()) count = Math.round(count * 0.25);
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  document.body.appendChild(canvas);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  const css = getComputedStyle(document.body);
  const colors = (css.getPropertyValue('--confetti') || '#ffd23f,#ff5fa2,#29e7ff,#7cff6b').split(',').map((s) => s.trim());
  const parts = Array.from({ length: count }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.45,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 15 - 6,
    r: 4 + Math.random() * 6,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  const tick = (now) => {
    const t = now - t0;
    g.clearRect(0, 0, W, H);
    const fade = Math.max(0, 1 - Math.max(0, t - duration * 0.6) / (duration * 0.4));
    for (const p of parts) {
      p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      g.save();
      g.globalAlpha = fade;
      g.fillStyle = p.c;
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.shadowColor = p.c; g.shadowBlur = 10; g.fillRect(-p.r, -1, p.r * 2, 2); g.fillRect(-1, -p.r, 2, p.r * 2);
      g.restore();
    }
    if (t < duration) requestAnimationFrame(tick);
    else canvas.remove();
  };
  requestAnimationFrame(tick);
}
