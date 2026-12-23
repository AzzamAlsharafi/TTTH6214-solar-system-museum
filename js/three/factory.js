/* Builds a 3D body: sphere + atmosphere halo + rim light (+ clouds, night lights, rings, corona). */
import * as THREE from 'three';
import { loadTexture } from './textures.js';
import {
  createSunMaterial, createGlowTexture, createHaloMaterial, createRimMaterial,
  createRingMaterial, createRingGeometry, createSunFlareMaterial,
} from './shaders.js';

const DEG = Math.PI / 180;
const geoCache = new Map();
function sphereGeo(seg) {
  if (!geoCache.has(seg)) geoCache.set(seg, new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6)));
  return geoCache.get(seg);
}

let glowTex = null;
let glowTex2 = null;
function sunGlowTextures() {
  if (!glowTex) {
    glowTex = createGlowTexture([
      [0, 'rgba(255,236,190,1)'], [0.18, 'rgba(255,200,110,0.85)'], [0.38, 'rgba(255,140,40,0.32)'],
      [0.65, 'rgba(255,100,20,0.08)'], [1, 'rgba(255,80,0,0)'],
    ]);
    glowTex2 = createGlowTexture([
      [0, 'rgba(255,210,150,0.5)'], [0.3, 'rgba(255,160,80,0.14)'], [1, 'rgba(255,120,40,0)'],
    ]);
  }
  return [glowTex, glowTex2];
}

const SUN_VIEW = new THREE.Vector3();
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * One body is used everywhere (hub and world view), so moving between views never swaps
 * meshes. parts.setDetail(t) blends the Sun between its hub look (0) and its close-up look (1);
 * parts.setFade(f) fades a body out (0) when another world is being visited.
 * @param def body definition from data/bodies.js
 * @param opts.segments sphere detail
 */
export function createBody(def, { segments = 96 } = {}) {
  const root = new THREE.Group();
  root.name = def.id;
  const tilt = new THREE.Group();
  tilt.rotation.z = (def.tilt || 0) * DEG;
  root.add(tilt);
  const spin = new THREE.Group();
  tilt.add(spin);

  const parts = { root, tilt, spin, def, updaters: [], fade: 1, detail: 0 };
  const geo = sphereGeo(segments);
  const fadeables = []; // { mat, kind: 'std'|'uniform', key, base }

  if (def.id === 'sun') {
    const mat = createSunMaterial(loadTexture(def.texture));
    const mesh = new THREE.Mesh(geo, mat);
    spin.add(mesh);
    parts.mesh = mesh;
    const [g1, g2] = sunGlowTextures();
    const corona = new THREE.Sprite(new THREE.SpriteMaterial({
      map: g1, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: new THREE.Color(1.15, 0.9, 0.7),
    }));
    const corona2 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: g2, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.22,
    }));
    root.add(corona, corona2);
    parts.corona = corona;
    parts.corona2 = corona2;
    // animated flame shell, shown in the Sun's close-up
    const flare = new THREE.Mesh(geo, createSunFlareMaterial());
    flare.scale.setScalar(1.35);
    flare.material.uniforms.uK.value = Math.sqrt(1 - 1 / (1.35 * 1.35));
    root.add(flare);
    parts.flare = flare;
    // rim mesh used only for the hover highlight
    const rim = new THREE.Mesh(geo, createRimMaterial('#ffffff', 0));
    rim.scale.setScalar(1.004);
    root.add(rim);
    parts.rim = rim;
    // detail: 0 = hub look, 1 = the Sun's own close-up.
    // glare: 1 = full glow, lower = toned down (while another world is visited, so the Sun behind it
    // does not flood the view with orange)
    parts.glare = 1;
    const applySun = () => {
      const t = parts.detail, g = parts.glare;
      corona.material.opacity = lerp(1, 0.55, t) * g;
      corona2.material.opacity = lerp(0.22, 0.12, t) * g;
      corona2.scale.setScalar(lerp(7, 4.2, t));
      mat.uniforms.uBoost.value = lerp(1, 0.72, t) * lerp(0.6, 1, g);
      flare.material.uniforms.uOpacity.value = t;
      flare.visible = t > 0.002;
    };
    parts.setDetail = (t) => { parts.detail = t; applySun(); };
    parts.setGlare = (g) => { if (g !== parts.glare) { parts.glare = g; applySun(); } };
    parts.setDetail(0);
    parts.updaters.push((dt, t) => {
      mat.uniforms.uTime.value = t;
      flare.material.uniforms.uTime.value = t;
      const pulse = 1 + Math.sin(t * 1.3) * 0.025 + Math.sin(t * 3.1) * 0.012;
      corona.material.rotation = t * 0.02;
      corona.scale.setScalar(lerp(5.2, 3.1, parts.detail) * pulse);
    });
  } else {
    const mat = new THREE.MeshStandardMaterial({
      map: loadTexture(def.texture), roughness: 1, metalness: 0,
    });
    if (def.id === 'earth') {
      mat.emissiveMap = loadTexture('assets/textures/earth_nightmap.jpg');
      mat.emissive = new THREE.Color(1.0, 0.85, 0.6);
      mat.emissiveIntensity = 1.4;
      mat.roughness = 0.85;
      const uniforms = { uSunView: { value: new THREE.Vector3() } };
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uSunView = uniforms.uSunView;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform vec3 uSunView;')
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             float sunDot = dot(normal, normalize(uSunView + vViewPosition));
             totalEmissiveRadiance *= smoothstep(0.12, -0.25, sunDot);`
          );
      };
      parts.nightUniforms = uniforms;
      const clouds = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        alphaMap: loadTexture('assets/textures/earth_clouds.jpg', { srgb: false }),
        color: 0xffffff, transparent: true, depthWrite: false, roughness: 1, opacity: 0.85,
      }));
      clouds.scale.setScalar(1.012);
      spin.add(clouds);
      parts.clouds = clouds;
      fadeables.push({ mat: clouds.material, kind: 'std', base: 0.85, alwaysTransparent: true });
    }
    const mesh = new THREE.Mesh(geo, mat);
    spin.add(mesh);
    parts.mesh = mesh;
    fadeables.push({ mat, kind: 'std', base: 1 });

    const atm = def.atmosphere;
    const giant = def.type === 'gas';
    const rimI = atm ? atm.intensity * (giant ? 0.45 : 0.8) : 0.25;
    const rim = new THREE.Mesh(geo, createRimMaterial(atm?.color || '#9fb3c8', rimI));
    rim.scale.setScalar(1.004);
    root.add(rim);
    parts.rim = rim;
    fadeables.push({ mat: rim.material, kind: 'uniform', key: 'uIntensity', base: rimI });
    if (atm) {
      const scale = def.id === 'earth' || def.id === 'venus' ? 1.1 : 1.08;
      const haloI = atm.intensity * (giant ? 0.35 : 0.85);
      const halo = new THREE.Mesh(geo, createHaloMaterial(atm.color, haloI, scale));
      halo.scale.setScalar(scale);
      root.add(halo);
      parts.halo = halo;
      fadeables.push({ mat: halo.material, kind: 'uniform', key: 'uIntensity', base: haloI });
    }
    if (def.rings) {
      const ringMat = createRingMaterial(loadTexture(def.rings.texture));
      const ring = new THREE.Mesh(createRingGeometry(def.rings.inner, def.rings.outer), ringMat);
      ring.rotation.x = -Math.PI / 2;
      tilt.add(ring);
      parts.rings = ring;
      fadeables.push({ mat: ringMat, kind: 'uniform', key: 'uAlpha', base: 1 });
    }
  }

  parts.setFade = (f) => {
    if (f === parts.fade) return;
    parts.fade = f;
    root.visible = f > 0.002;
    for (const x of fadeables) {
      if (x.kind === 'uniform') { x.mat.uniforms[x.key].value = x.base * f; continue; }
      const transparent = x.alwaysTransparent || f < 0.999;
      if (x.mat.transparent !== transparent) { x.mat.transparent = transparent; x.mat.needsUpdate = true; }
      x.mat.opacity = x.base * f;
    }
  };

  // invisible, larger hit sphere for easy clicking/tapping
  const hit = new THREE.Mesh(sphereGeo(16), new THREE.MeshBasicMaterial({ visible: false }));
  hit.userData.bodyId = def.id;
  root.add(hit);
  parts.hit = hit;

  // visual spin speed (radians/second)
  const sh = def.spinHours || 24;
  // Backwards spin (Venus, Uranus, Pluto) is already produced by their axial tilt being over 90°
  // (the NASA fact sheet's negative rotation period expresses the same thing), so use the magnitude.
  parts.spinSpeed = THREE.MathUtils.clamp(24 / Math.abs(sh), 0.12, 2.2) * 0.22;

  const wp = new THREE.Vector3();
  /** Per-frame update. sunPos is the light position in world space. */
  parts.update = (dt, t, sunPos, camera) => {
    spin.rotation.y += parts.spinSpeed * dt;
    if (parts.clouds) parts.clouds.rotation.y += dt * 0.012;
    if (!root.visible) return;
    root.getWorldPosition(wp);
    const s = root.getWorldScale(SCALE).x;
    if (parts.halo) parts.halo.material.uniforms.uSunPos.value.copy(sunPos);
    if (parts.rim) parts.rim.material.uniforms.uSunPos.value.copy(sunPos);
    if (parts.rings) {
      const u = parts.rings.material.uniforms;
      u.uPlanetPos.value.copy(wp);
      u.uPlanetR.value = s;
      u.uSunPos.value.copy(sunPos);
    }
    if (parts.nightUniforms && camera) {
      SUN_VIEW.copy(sunPos).applyMatrix4(camera.matrixWorldInverse);
      parts.nightUniforms.uSunView.value.copy(SUN_VIEW);
    }
    parts.updaters.forEach((fn) => fn(dt, t));
  };

  parts.setHighlight = (v, color) => {
    const u = parts.rim.material.uniforms;
    u.uHighlight.value = v;
    if (color) u.uHiColor.value.set(color);
  };
  return parts;
}
const SCALE = new THREE.Vector3();

export function createMoonMesh(texture, segments = 32) {
  return new THREE.Mesh(sphereGeo(segments), new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 }));
}

export function createOrbitLine(color, opacity, segments = 256) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  return line;
}

/**
 * Planet orbit drawn in high precision around the planet: points are packed densely next to the
 * planet and computed every frame relative to the camera focus (see Hub.updateOrbitLine), so the line
 * runs exactly through the planet even when the scene is scaled up around it, without float jitter.
 */
export const ORBIT_K = 200; // points on each side of the planet
export function createDynamicOrbitLine(color, opacity) {
  const n = ORBIT_K * 2 + 1;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  return line;
}
