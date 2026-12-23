/*
 * World view: the visited body (Sun, planet or Pluto) with its moons.
 * The body itself is the SAME mesh as in the hub (see Hub.enterBody), so going in and out is one
 * continuous camera move. This class adds the moon system around it and handles the framing.
 * Famous moons are textured, labelled and tappable; the many small moons are tiny orbiting dots.
 */
import * as THREE from 'three';
import { FAMOUS_MOONS, smallMoonCount } from '../data/bodies.js';
import { THEME } from '../data/themes.js';
import { createMoonMesh, createOrbitLine } from './factory.js';
import { createMoonSwarm } from './shaders.js';
import { moonTexture } from './textures.js';
import { reducedMotion } from '../state.js';

export const BODY_R = 2.5; // the visited body's radius in world units
const OCC = new THREE.Vector3();
const V = () => new THREE.Vector3();

export class BodyView {
  constructor(engine) {
    this.engine = engine;
    this.group = new THREE.Group();
    this.group.visible = false;
    engine.scene.add(this.group);
    this.current = null;
    this.moons = [];
    this.paused = null; // moon id whose orbit is paused (hover/selected)
    this.panelInset = { right: 0, bottom: 0 };
    engine.add(this);
  }

  setVisible(v) { this.group.visible = v; }

  clear() {
    this.group.traverse((o) => {
      if ((o.isMesh || o.isPoints || o.isLine) && o.material) o.material.dispose?.();
    });
    this.group.clear();
    this.moons = [];
    this.swarm = null;
    this.moonSystem = null;
    this.current = null;
    this.item = null;
    this.parts = null;
  }

  /** @param item the hub item of the body (its mesh is reused) */
  build(item) {
    this.clear();
    const def = item.def;
    const id = def.id;
    this.current = id;
    this.def = def;
    this.item = item;
    this.parts = item.parts;
    this.group.position.copy(item.pos);

    // moons orbit around the equator, so the moon system shares the body's tilt (even sideways Uranus)
    const sys = new THREE.Group();
    this.group.add(sys);
    this.moonSystem = sys;
    this.syncTilt();

    const famous = [...(FAMOUS_MOONS[id] || [])].sort((a, b) => a.orbitKm - b.orbitKm);
    const start = def.rings ? 2.75 : id === 'pluto' ? 2.9 : id === 'earth' ? 3.1 : 2.1;
    const step = famous.length > 2 ? 0.62 : 0.85;
    famous.forEach((m, i) => {
      const ratio = m.diameterKm / def.diameterKm;
      const radius = ratio > 0.2 ? BODY_R * ratio : BODY_R * Math.max(0.05, 0.35 * Math.sqrt(ratio));
      const orbitR = BODY_R * (start + i * step);
      const mesh = createMoonMesh(moonTexture(m.id), 48);
      const squash = m.id === 'phobos' || m.id === 'deimos' ? [1.25, 0.9, 1] : [1, 1, 1];
      mesh.scale.set(radius * squash[0], radius * squash[1], radius * squash[2]);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.scale.setScalar(Math.max(radius * 1.9, 0.42));
      hit.userData.moonId = m.id;
      const holder = new THREE.Group();
      holder.add(mesh, hit);
      const plane = new THREE.Group();
      plane.rotation.x = m.id === 'triton' ? 0.4 : (i % 2 ? 0.05 : -0.04);
      plane.add(holder);
      const line = createOrbitLine(THEME.orbitColor, THEME.orbitOpacity * 0.7, 160);
      line.scale.setScalar(orbitR);
      plane.add(line);
      sys.add(plane);
      const speed = (0.42 / Math.pow(orbitR / BODY_R, 1.5)) * (m.id === 'triton' ? -1 : 1);
      this.moons.push({
        def: m, mesh, hit, holder, plane, line, orbitR, radius, squash, speed,
        angle: 0.6 + i * 2.1, pos: V(),
      });
    });

    const small = smallMoonCount(id);
    if (small > 0) {
      const minR = BODY_R * (def.rings ? 2.45 : 1.7);
      const maxR = BODY_R * (def.rings ? 5.6 : id === 'pluto' ? 4.4 : 5.2);
      this.swarm = createMoonSwarm(small, minR, maxR, '#d9d2c6', id.length * 13);
      sys.add(this.swarm);
    }

    // Pluto and Charon face each other: start Charon where Pluto's current spin says it is
    const charon = id === 'pluto' && this.moons.find((m) => m.def.id === 'charon');
    if (charon) charon.angle = this.parts.spin.rotation.y - Math.PI;

    this.engine.pickTargets = this.moons.map((m) => m.hit);
    return this;
  }

  syncTilt() {
    const sys = this.moonSystem;
    if (!sys) return;
    if (this.def.poleSunward) sys.quaternion.copy(this.parts.tilt.quaternion);
    else sys.rotation.set(0, 0, (this.def.tilt || 0) * Math.PI / 180);
  }

  /** How far out the main moons go (world units), so the framing can show every orbit. */
  extent() {
    let r = BODY_R * (this.def?.rings ? 2.35 : 1.0);
    for (const m of this.moons) r = Math.max(r, m.orbitR + m.radius * 1.4);
    return r;
  }

  /** Distance that frames the body and all its main moon orbits in the free area beside the panel. */
  defaultDistance() {
    const e = this.engine;
    const availW = window.innerWidth - this.panelInset.right;
    const availH = window.innerHeight - this.panelInset.bottom;
    const margin = this.moons.length ? 1.06 : this.def?.rings ? 1.12 : 1.75;
    return e.fitDistance(this.extent(), margin, availW, availH);
  }

  setControlLimits() {
    const c = this.engine.controls;
    c.enabled = true;
    c.enableRotate = true;
    c.enableZoom = true;
    c.minDistance = BODY_R * 1.45;
    c.maxDistance = Math.max(BODY_R * 16, this.defaultDistance() * 1.8);
    c.minPolarAngle = 0.15;
    c.maxPolarAngle = Math.PI - 0.15;
  }

  /** Keep the body centred in the free area when the panel opens/closes. */
  setPanelInset(right, bottom, animate = true, duration = 0.6) {
    this.panelInset = { right, bottom };
    const e = this.engine;
    const target = { x: right / 2, y: bottom / 2 };
    window.gsap.killTweensOf(e.viewOffset);
    if (!animate || reducedMotion()) { e.setViewOffset(target.x, target.y); return; }
    window.gsap.to(e.viewOffset, {
      x: target.x, y: target.y, duration, ease: 'power2.inOut',
      onUpdate: () => e.applyViewOffset(),
    });
  }

  /** Hovered/selected moon grows a little (no colour change) and pauses on its orbit. */
  setHoveredMoon(id) {
    for (const m of this.moons) {
      const s = m.radius * (m.def.id === id ? 1.2 : 1);
      window.gsap.to(m.mesh.scale, { x: s * m.squash[0], y: s * m.squash[1], z: s * m.squash[2], duration: 0.25 });
    }
    this.paused = id;
  }

  /** True if the body hides this world position from the camera (used to hide moon labels behind it). */
  isOccluded(p) {
    const cam = this.engine.camera.position;
    const c = this.group.position;
    const d = OCC.copy(p).sub(cam);
    const len = d.length();
    d.divideScalar(len);
    const toC = TMPC.copy(c).sub(cam);
    const b = toC.dot(d); // closest approach to the body centre along the ray
    if (b <= 0 || b >= len) return false;
    const dist2 = toC.lengthSq() - b * b;
    return dist2 < BODY_R * BODY_R * 0.98;
  }

  moonWorldPos(id, out = V()) {
    const m = this.moons.find((x) => x.def.id === id);
    if (!m) return null;
    return m.holder.getWorldPosition(out);
  }

  update(dt, t) {
    if (!this.group.visible || !this.item) return;
    const k = reducedMotion() ? 0.3 : 1;
    this.group.position.copy(this.item.pos);
    this.syncTilt();
    for (const m of this.moons) {
      if (this.paused !== m.def.id) m.angle += m.speed * dt * k;
      m.holder.position.set(Math.cos(m.angle) * m.orbitR, 0, -Math.sin(m.angle) * m.orbitR);
      // Tidally locked: every moon map is centred on 0° longitude, which by convention is the point
      // facing the planet. The map centre sits on the sphere's local +x, so turn +x towards the planet.
      m.mesh.rotation.y = m.angle + Math.PI;
      m.holder.getWorldPosition(m.pos);
    }
    // Pluto and Charon are locked to EACH OTHER: Pluto always shows Charon its 0° meridian.
    // Pluto's map is centred on 180° (Sputnik Planitia, the "heart", faces away from Charon), so the
    // sub-Charon point is the map edge = local -x; turning by angle + PI points -x at Charon.
    if (this.current === 'pluto') {
      const charon = this.moons.find((m) => m.def.id === 'charon');
      if (charon) this.parts.spin.rotation.y = charon.angle + Math.PI;
    }
    if (this.swarm) {
      this.swarm.material.uniforms.uTime.value = t * k;
      this.swarm.material.uniforms.uPixel.value = this.engine.renderer.getPixelRatio();
    }
  }
}

const TMPC = new THREE.Vector3();
