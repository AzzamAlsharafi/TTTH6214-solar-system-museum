/*
 * The Solar System hub: Sun + planets + Pluto on their real (slightly tilted) orbit planes,
 * with textbook-compressed sizes/distances (a museum model, not to scale).
 *
 * Floating origin: the camera always orbits the world origin (0,0,0), and the whole Solar System is
 * moved so the point the camera looks at sits at the origin (world = (local - origin) * k).
 * k rescales the whole system: a world view uses k so that the visited planet is BODY_R wide,
 * which lets the hub and the world view share the same meshes: no swap, no jump. Keeping the focus
 * at the origin keeps the numbers near the camera small, so the scaled-up scene never jitters.
 */
import * as THREE from 'three';
import { BODIES } from '../data/bodies.js';
import { THEME } from '../data/themes.js';
import { createBody, createDynamicOrbitLine, ORBIT_K } from './factory.js';
import { createBelt } from './shaders.js';
import { reducedMotion, dur } from '../state.js';

const DEG = Math.PI / 180;
const geo = (a, b, t) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * t);
const V = () => new THREE.Vector3();

export class Hub {
  constructor(engine) {
    this.engine = engine;
    this.group = new THREE.Group();       // the Solar System (scaled by k, shifted by -origin)
    this.orbitGroup = new THREE.Group();  // orbit lines, computed directly in world space
    engine.scene.add(this.group, this.orbitGroup);
    this.origin = V();   // local point shown at the world origin (the camera's focus)
    this.k = 1;          // world units per local unit
    this.timeScale = 1;
    this.follow = null;  // id of the world the camera stays centred on (while visiting it)
    this.hovered = null;
    this.portraitBoost = 1;
    this.focusT = 0;     // 0..1 while visiting a world: everything else fades out
    this.focusId = null;
    this.items = [];
    this.bodies = new Map();
    this.camAnim = null;
    this.sunWorld = V();
    BODIES.forEach((def, i) => {
      const parts = createBody(def);
      const item = {
        id: def.id, def, parts,
        hubR: def.hub.r, hubD: def.hub.dist,
        angle: 1.3 + i * 2.39996, // golden-angle spread
        omega: def.periodDays ? (2 * Math.PI / 60) * Math.sqrt(365.2 / def.periodDays) : 0,
        incl: (def.orbit?.incl || 0) * DEG,
        node: (def.orbit?.node || 0) * DEG,
        r: def.hub.r, d: def.hub.dist,
        local: V(), pos: V(),
      };
      this.group.add(parts.root);
      if (def.periodDays) {
        item.orbit = createDynamicOrbitLine(THEME.orbitColor, THEME.orbitOpacity);
        this.orbitGroup.add(item.orbit);
      }
      this.items.push(item);
      this.bodies.set(def.id, item);
    });

    // asteroid belt (between Mars and Jupiter) and Kuiper belt (beyond Neptune)
    this.belt = createBelt(2600, 20.9, 23.2, 0.7, '#b9a58f', 1.4);
    this.kuiper = createBelt(1800, 50.5, 62, 2.2, '#9fb4c9', 1.2);
    this.group.add(this.belt, this.kuiper);

    this.pickTargets = this.items.map((it) => it.parts.hit);
    this.highlightColor = THEME.highlightColor;
    this.computeLocals(0);
    this.applyWorld();
    engine.add(this);
  }

  onResize(w, h) {
    this.portraitBoost = w < h ? 1.3 : 1;
  }

  /** Point on a body's orbit (local coordinates). Real inclination and ascending node. */
  orbitPoint(it, angle, d, out) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const cn = Math.cos(it.node), sn = Math.sin(it.node);
    const ci = Math.cos(it.incl), si = Math.sin(it.incl);
    const X = cn * c - sn * s * ci;      // ecliptic coordinates
    const Y = sn * c + cn * s * ci;
    const Z = s * si;
    return out.set(X * d, Z * d, -Y * d); // ecliptic → scene (y up)
  }

  /** Local positions and sizes for the current orbit angles. */
  computeLocals(dt) {
    for (const it of this.items) {
      it.angle += it.omega * dt * this.timeScale * (reducedMotion() ? 0.35 : 1);
      it.r = it.hubR * (it.id === 'sun' ? 1 : this.portraitBoost);
      it.d = it.hubD || 0;
      if (it.d) this.orbitPoint(it, it.angle, it.d, it.local);
      else it.local.set(0, 0, 0);
    }
    this.belt.rotation.y += dt * 0.01 * this.timeScale;
    this.kuiper.rotation.y += dt * 0.002 * this.timeScale;
  }

  /** local → world */
  toWorld(local, out) { return out.copy(local).sub(this.origin).multiplyScalar(this.k); }

  /** Place everything in world space (after the origin/scale for this frame are known). */
  applyWorld() {
    const k = this.k;
    this.group.scale.setScalar(k);
    this.group.position.copy(this.origin).multiplyScalar(-k);
    this.group.updateMatrixWorld(true);
    this.toWorld(ZERO, this.sunWorld);
    const fadeOthers = 1 - this.focusT;
    for (const it of this.items) {
      this.toWorld(it.local, it.pos);
      it.parts.root.position.copy(it.local);
      it.parts.root.scale.setScalar(it.r);
      if (it.def.poleSunward) orientPoleSunward(it.parts.tilt, it.local, it.def.tilt);
      if (it.orbit) this.updateOrbitLine(it, fadeOthers);
      const keep = it.id === this.focusId || (it.id === 'sun' && this.focusId !== null);
      it.parts.setFade(keep ? 1 : fadeOthers);
    }
    this.belt.material.opacity = 0.55 * fadeOthers;
    this.kuiper.material.opacity = 0.55 * fadeOthers;
    this.belt.visible = this.kuiper.visible = fadeOthers > 0.01;
    const e = this.engine;
    e.sunLight.position.copy(this.sunWorld);
    // in a world view a soft fill keeps the night side visible (a bit more when we look at the night
    // side, as the camera arrives along a straight line from wherever it was)
    let soft = FILL_SOFT;
    const f = this.focusId && this.bodies.get(this.focusId);
    if (f && this.focusT > 0 && f.id !== 'sun') {
      TMP.copy(e.camera.position).sub(f.pos).normalize();
      TMP2.copy(this.sunWorld).sub(f.pos).normalize();
      soft += FILL_NIGHT * Math.max(0, -TMP.dot(TMP2));
    }
    e.fillLight.intensity = this.focusT * soft;
    // visiting a planet: tone the Sun's glow and the bloom down, so a Sun behind the planet does not
    // turn the whole view orange (the Sun's own world view keeps its full glow)
    const calm = this.focusId && this.focusId !== 'sun' ? this.focusT : 0;
    this.bodies.get('sun').parts.setGlare(1 - 0.85 * calm);
    e.bloom.strength = THEME.bloom.strength * (1 - 0.45 * calm);
  }

  /** Orbit points packed densely around the planet (cubic spacing), computed in world space. */
  updateOrbitLine(it, fade) {
    const line = it.orbit;
    line.material.opacity = THEME.orbitOpacity * fade;
    line.visible = fade > 0.01;
    if (!line.visible) return;
    const arr = line.geometry.attributes.position.array;
    const k = this.k, o = this.origin;
    let idx = 0;
    for (let j = -ORBIT_K; j <= ORBIT_K; j++) {
      const u = Math.abs(j) / ORBIT_K;
      const delta = Math.PI * (0.8 * u * u * u + 0.2 * u * u) * Math.sign(j);
      this.orbitPoint(it, it.angle + delta, it.d, TMP);
      arr[idx++] = (TMP.x - o.x) * k;
      arr[idx++] = (TMP.y - o.y) * k;
      arr[idx++] = (TMP.z - o.z) * k;
    }
    line.geometry.attributes.position.needsUpdate = true;
  }

  update(dt, t) {
    this.computeLocals(dt);
    if (this.camAnim) this.camAnim.apply();
    else if (this.follow) this.origin.copy(this.bodies.get(this.follow).local);
    this.applyWorld();
    const cam = this.engine.camera;
    for (const it of this.items) {
      it.parts.update(dt, t, this.sunWorld, cam);
      // hit sphere: never smaller than ~2.5% of the camera distance, so tiny planets stay tappable
      const camDist = cam.position.distanceTo(it.pos);
      it.parts.hit.scale.setScalar(Math.max(1.25, (camDist * 0.028) / (it.r * this.k)));
    }
  }

  /* ---------------- hover / highlight ---------------- */
  setHovered(id) {
    if (this.hovered === id) return;
    const prev = this.hovered && this.bodies.get(this.hovered);
    if (prev) window.gsap.to(prev.parts.rim.material.uniforms.uHighlight, { value: 0, duration: 0.3 });
    this.hovered = id;
    const it = id && this.bodies.get(id);
    if (it) {
      it.parts.rim.material.uniforms.uHiColor.value.set(this.highlightColor);
      window.gsap.to(it.parts.rim.material.uniforms.uHighlight, { value: 1, duration: 0.3 });
    }
  }

  /* ---------------- camera ---------------- */
  /** Overview pose in LOCAL units: { target (local point), dir (unit), dist (local) }. */
  overviewPose() {
    const w = window.innerWidth, h = window.innerHeight;
    const portrait = w < h;
    const elev = (portrait ? 58 : 30) * DEG;
    const radius = portrait ? 36 : 57;
    const vfov = this.engine.camera.fov * DEG / 2;
    const hfov = Math.atan(Math.tan(vfov) * (w / h));
    const dH = (radius / Math.tan(hfov)) * 1.04;
    const dV = (radius * Math.sin(elev) + 9) / Math.tan(vfov);
    const dist = Math.max(dH, dV, 40);
    const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev)).normalize();
    return { target: new THREE.Vector3(0, 0, 0), dir, dist };
  }

  welcomePose() {
    const p = this.overviewPose();
    // look above the Sun, so the Sun sits low on the screen and not behind the title and text
    p.dist *= 1.35;
    p.dir = new THREE.Vector3(0.35, 0.2, 1).normalize();
    p.target = new THREE.Vector3(0, p.dist * 0.26, 0);
    return p;
  }

  setControlLimits() {
    const c = this.engine.controls;
    const k = this.k;
    c.enabled = true;
    c.enableZoom = true;
    c.enableRotate = true;
    c.minPolarAngle = 0.05;
    c.maxPolarAngle = Math.PI - 0.05;
    c.minDistance = 8 * k;
    c.maxDistance = 420 * k;
  }

  /** Change the world scale without changing the picture (the camera scales about the focus). */
  setK(k) {
    this.engine.camera.position.multiplyScalar(k / this.k);
    this.k = k;
    this.applyWorld();
  }

  stopCamera() {
    this.camTween?.kill();
    this.camTween = null;
    this.camAnim = null;
    const resolve = this.camResolve;
    this.camResolve = null;
    resolve?.(false);
  }

  /**
   * Smooth camera move, applied inside the hub's update (after the planets move, so a moving target
   * never lags or shakes). getTarget() returns a LOCAL point (can be a moving body); dist is the end
   * distance from it in LOCAL units.
   *
   * The camera travels along a straight line from where it is to its end point. With dir = null the
   * end point lies on the line from the target to the camera, so the camera simply zooms straight in
   * (or out) without turning around anything. Speed along the line is geometric (equal zoom factor
   * per moment), which keeps big zooms even.
   * Resolves true when finished, false if another move replaced it.
   */
  animateCamera({ getTarget, dist, dir = null, duration = 1.6, ease = 'power2.inOut', onProgress }) {
    this.stopCamera();
    const cam = this.engine.camera;
    const c = this.engine.controls;
    const startLook = this.origin.clone();                                     // local point looked at now
    const startCam = cam.position.clone().divideScalar(this.k).add(startLook); // camera, local
    const startDist = Math.max(cam.position.length() / this.k, 1e-9);
    const endDist = Math.max(dist, 1e-9);
    const target0 = getTarget().clone();
    const endDir = (dir ? dir.clone() : startCam.clone().sub(target0)).normalize();
    // geometric pacing: s goes 0 → 1 so that the distance changes by the same factor every moment
    const pace = (p) => {
      if (Math.abs(endDist - startDist) < 1e-9 * startDist) return p;
      return (geo(startDist, endDist, p) - startDist) / (endDist - startDist);
    };
    const proxy = { p: 0 };
    const tgt = V(), end = V(), camL = V();
    c.enabled = false;
    if (reducedMotion()) duration = Math.min(duration, 0.6);
    return new Promise((resolve) => {
      this.camResolve = resolve;
      const anim = {
        apply: () => {
          const p = proxy.p;
          tgt.copy(getTarget());
          const s = pace(p);
          end.copy(tgt).addScaledVector(endDir, endDist);
          camL.lerpVectors(startCam, end, s);                 // straight line
          this.origin.lerpVectors(startLook, tgt, s);         // the view turns to the target
          cam.position.copy(camL).sub(this.origin).multiplyScalar(this.k);
          cam.lookAt(0, 0, 0);
          onProgress?.(p);
        },
      };
      this.camAnim = anim;
      this.camTween = window.gsap.to(proxy, {
        p: 1, duration, ease,
        onComplete: () => {
          proxy.p = 1;
          anim.apply();
          this.applyWorld();
          this.camAnim = null;
          this.camTween = null;
          this.camResolve = null;
          c.enabled = true;
          resolve(true);
        },
      });
    });
  }

  goOverview(duration = 1.8) {
    this.follow = null;
    const pose = this.overviewPose();
    return this.animateCamera({ getTarget: () => pose.target, dist: pose.dist, dir: pose.dir, duration })
      .then((ok) => { if (ok) this.setControlLimits(); return ok; });
  }

  jumpTo(pose) {
    this.stopCamera();
    this.origin.copy(pose.target);
    this.engine.camera.position.copy(pose.dir).multiplyScalar(pose.dist * this.k);
    this.engine.camera.lookAt(0, 0, 0);
    this.applyWorld();
  }

  /**
   * Visit a world: one continuous camera move from wherever we are to the world view's framing.
   * The world is rescaled first so the planet is `bodyR` wide (invisible: the camera scales with it),
   * then everything else fades away while the camera glides in.
   */
  enterBody(id, { bodyR, getEndDist, duration = 2.4, onProgress }) {
    const it = this.bodies.get(id);
    this.follow = null;
    this.setK(bodyR / it.r);
    this.focusId = id;
    window.gsap.to(this, { timeScale: 0.05, duration: 1 });
    const endDist = getEndDist() / this.k;
    // dir: null = a straight zoom along the line from the camera to the world (no swing around it)
    return this.animateCamera({
      getTarget: () => it.local, dist: endDist, duration: dur(duration, 0.4), ease: 'power3.inOut',
      onProgress: (p) => {
        this.focusT = Math.min(1, p * 1.6);
        if (id === 'sun') it.parts.setDetail(p);
        onProgress?.(p);
      },
    }).then((ok) => { if (ok) this.follow = id; return ok; });
  }

  /** Leave a world: glide straight back out to the overview. */
  exitBody(id, { duration = 2.2, onProgress } = {}) {
    const it = this.bodies.get(id);
    this.follow = null;
    const pose = this.overviewPose();
    window.gsap.to(this, { timeScale: 1, duration: 1.5, delay: 0.8 });
    return this.animateCamera({
      getTarget: () => pose.target, dist: pose.dist, dir: pose.dir, duration: dur(duration, 0.4), ease: 'power3.inOut',
      onProgress: (p) => {
        this.focusT = Math.max(0, 1 - p * 1.4);
        if (id === 'sun') it.parts.setDetail(1 - p);
        onProgress?.(p);
      },
    }).then((ok) => {
      this.focusT = 0;
      this.focusId = null;
      if (id === 'sun') it.parts.setDetail(0);
      this.setK(1);
      this.setControlLimits();
      return ok;
    });
  }
}

const ZERO = new THREE.Vector3();
const TMP = new THREE.Vector3();
const FILL_SOFT = 0.45;  // world view: night side dim but visible
const FILL_NIGHT = 0.55; // extra soft fill when the camera looks at the night side
const TMP2 = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const POLE = new THREE.Vector3();

/**
 * Tilt a body's north pole by its obliquity TOWARDS the Sun (used for Uranus and Pluto, whose
 * north poles face the Sun in the 2020s). Obliquity > 90° leaves the pole below the orbit plane.
 * bodyPos is the body's position relative to the Sun.
 */
export function orientPoleSunward(tiltGroup, bodyPos, obliquityDeg) {
  const e = obliquityDeg * DEG;
  POLE.set(-bodyPos.x, 0, -bodyPos.z);
  if (POLE.lengthSq() < 1e-9) POLE.set(1, 0, 0);
  POLE.normalize().multiplyScalar(Math.sin(e)).addScaledVector(UP, Math.cos(e)).normalize();
  tiltGroup.quaternion.setFromUnitVectors(UP, POLE);
}
