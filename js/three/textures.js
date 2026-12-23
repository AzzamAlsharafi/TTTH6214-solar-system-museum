/*
 * Texture loading (with progress) and moon map paths.
 * Every moon uses a real NASA / USGS global map (see CREDITS.md for each source and how it was prepared).
 */
import * as THREE from 'three';

export const manager = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(manager);
const cache = new Map();
let maxAniso = 4;

export function setMaxAnisotropy(n) { maxAniso = Math.min(8, n || 4); }

export function loadTexture(url, { srgb = true } = {}) {
  if (cache.has(url)) return cache.get(url);
  const tex = loader.load(url);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  cache.set(url, tex);
  return tex;
}

/* ---------- moons ---------- */
const MOON_DIR = 'assets/textures/moons/';

/** Map used on the 3D moon sphere. Earth's Moon shares the Solar System Scope map. */
export function moonTextureUrl(id) {
  return id === 'moon' ? 'assets/textures/moon.jpg' : `${MOON_DIR}${id}.jpg`;
}

export function moonTexture(id) {
  return loadTexture(moonTextureUrl(id));
}

/** Small map for the 2D sphere tokens in panels and games (absolute URL: used inside a CSS variable). */
export function moonThumbUrl(id) {
  const rel = id === 'moon' ? 'assets/textures/thumbs/moon.jpg' : `${MOON_DIR}thumbs/${id}.jpg`;
  return new URL(rel, document.baseURI).href;
}
