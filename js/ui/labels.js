/* HTML labels that follow 3D positions (planet names in the hub, moon names in the body view). */
import * as THREE from 'three';
import { h, esc } from './dom.js';

const TMP = new THREE.Vector3();

export class LabelLayer {
  constructor(engine, root) {
    this.engine = engine;
    this.root = root;
    this.items = new Map();
    this.visible = true;
    engine.add(this);
  }

  /**
   * @param id unique id
   * @param opts.text label text  opts.getPos(out)->Vector3  opts.getRadius()->world radius
   *        opts.onClick  opts.className  opts.sub (small second line)
   */
  add(id, opts) {
    const el = h(`<button class="label3d ${opts.className || ''}" type="button" data-id="${esc(id)}">
      <span class="label-dot"></span><span class="label-text">${esc(opts.text)}</span>${opts.sub ? `<span class="label-sub">${esc(opts.sub)}</span>` : ''}
    </button>`);
    if (opts.onClick) el.addEventListener('click', (e) => { e.stopPropagation(); opts.onClick(id, e); });
    if (opts.onEnter) el.addEventListener('pointerenter', () => opts.onEnter(id));
    if (opts.onLeave) el.addEventListener('pointerleave', () => opts.onLeave(id));
    this.root.appendChild(el);
    this.items.set(id, { el, ...opts, shown: false });
    return el;
  }

  get(id) { return this.items.get(id)?.el; }

  clear(prefix = '') {
    for (const [id, it] of this.items) {
      if (id.startsWith(prefix)) { it.el.remove(); this.items.delete(id); }
    }
  }

  setSub(id, sub) {
    const it = this.items.get(id);
    if (!it) return;
    let s = it.el.querySelector('.label-sub');
    if (!sub) { s?.remove(); return; }
    if (!s) { s = h('<span class="label-sub"></span>'); it.el.appendChild(s); }
    s.textContent = sub;
  }

  setEnabled(prefix, v) {
    for (const [id, it] of this.items) if (id.startsWith(prefix)) it.enabled = v;
  }

  setVisible(v) {
    this.visible = v;
    this.root.classList.toggle('hidden', !v);
  }

  afterRender() {
    if (!this.visible) return;
    const cam = this.engine.camera;
    const W = window.innerWidth, H = window.innerHeight;
    for (const it of this.items.values()) {
      if (it.enabled === false) { it.el.style.display = 'none'; continue; }
      const p = it.getPos(TMP);
      if (!p) { it.el.style.display = 'none'; continue; }
      const world = p.clone();
      const r = it.getRadius ? it.getRadius() : 0;
      const s = TMP.copy(world).project(cam);
      if (s.z > 1 || s.z < -1) { it.el.style.display = 'none'; continue; }
      let x = (s.x * 0.5 + 0.5) * W;
      let y = (-s.y * 0.5 + 0.5) * H;
      if (this.clipRight && x > W - this.clipRight - 30) { it.el.style.display = 'none'; continue; }
      if (this.clipBottom && y > H - this.clipBottom - 20) { it.el.style.display = 'none'; continue; }
      // offset below the body by its projected radius
      let offset = 0;
      if (r) {
        const dist = cam.position.distanceTo(world);
        const pxPerUnit = H / (2 * Math.tan((cam.fov * Math.PI) / 360) * dist);
        offset = Math.min(140, r * pxPerUnit);
      }
      it.el.style.display = '';
      it.el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + offset + 6).toFixed(1)}px, 0) translate(-50%, 0)`;
      it.el.classList.toggle('tiny', offset < 3);
    }
  }
}
