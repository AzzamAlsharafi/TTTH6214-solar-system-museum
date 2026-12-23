/* Renderer, post-processing, camera, controls, picking and the render loop. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GradeShader, createStarfield } from './shaders.js';
import { loadTexture, setMaxAnisotropy } from './textures.js';
import { THEME } from '../data/themes.js';
import { store, isTouch, isSmallScreen } from '../state.js';

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const renderer = new THREE.WebGLRenderer({
      canvas, antialias: false, logarithmicDepthBuffer: true, powerPreference: 'high-performance', alpha: false,
    });
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;
    setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#000000');
    // huge far plane: while visiting a world the whole system is scaled up around it (see Hub)
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.001, 1e8);
    this.camera.position.set(0, 30, 120);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.6;
    this.controls.zoomSpeed = 0.9;

    // lighting: one "sun" light that moves between hub (centre) and body view (far away)
    this.sunLight = new THREE.PointLight(0xfff4e6, 3.2, 0, 0);
    this.ambient = new THREE.AmbientLight(0x8ea3c7, 0.1);
    // soft fill light from just above the camera, used in a world view so the night side is not
    // pitch black (its strength is set by the Hub; its target is the camera focus, the origin)
    this.fillLight = new THREE.DirectionalLight(0xdfe8ff, 0);
    this.scene.add(this.sunLight, this.ambient, this.fillLight);

    // sky: Milky Way sphere + twinkling star points, both follow the camera
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(12000, 48, 32),
      new THREE.MeshBasicMaterial({ map: loadTexture('assets/textures/stars_milky_way.jpg'), side: THREE.BackSide, depthWrite: false, color: 0x8c8c8c })
    );
    this.sky.renderOrder = -20;
    this.stars = createStarfield(isTouch() || isSmallScreen() ? 3000 : 5500, 10000);
    this.scene.add(this.sky, this.stars);

    this.tickers = new Set();
    this.clockT = 0;
    this.last = performance.now();
    this.viewOffset = { x: 0, y: 0 };

    this.setupComposer();
    this.setupPointer();
    this.applyQuality();
    this.applyTheme();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    store.on('setting:quality', () => { this.applyQuality(); this.resize(); });
  }

  setupComposer() {
    const r = this.renderer;
    const size = r.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), { type: THREE.HalfFloatType, samples: 4 });
    this.rt = rt;
    this.composer = new EffectComposer(r, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 1.0, 0.5, 1.0);
    this.output = new OutputPass();
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.output);
    this.composer.addPass(this.grade);
  }

  get quality() {
    const q = store.settings.quality;
    if (q !== 'auto') return q;
    return isTouch() || isSmallScreen() ? 'medium' : 'high';
  }

  applyQuality() {
    const q = this.quality;
    this.bloom.enabled = q !== 'low';
    const samples = q === 'high' ? 4 : 0;
    for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) {
      if (t.samples !== samples) { t.samples = samples; t.dispose(); }
    }
    this.maxDpr = q === 'high' ? 2 : q === 'medium' ? 1.5 : 1;
  }

  applyTheme() {
    const th = THEME;
    this.theme = th;
    const g = th.grade;
    const u = this.grade.uniforms;
    u.uSat.value = g.saturation; u.uContrast.value = g.contrast; u.uVignette.value = g.vignette;
    u.uTint.value.set(...g.tint);
    this.bloom.strength = th.bloom.strength;
    this.bloom.radius = th.bloom.radius;
    this.stars.material.uniforms.uTint.value.set(...th.starTint);
    this.sky.material.color.setScalar(th.sky);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr || 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    const bloomScale = this.quality === 'high' ? 0.5 : 0.35;
    this.bloom.setSize(Math.round(w * dpr * bloomScale), Math.round(h * dpr * bloomScale));
    this.camera.aspect = w / h;
    this.applyViewOffset();
    this.stars.material.uniforms.uPixel.value = Math.max(1, dpr);
    this.width = w; this.height = h;
    this.tickers.forEach((t) => t.onResize?.(w, h));
  }

  /** Shift the rendered image so the 3D focus sits beside the side panel / above the bottom sheet. */
  setViewOffset(x, y) { this.viewOffset.x = x; this.viewOffset.y = y; this.applyViewOffset(); }
  applyViewOffset() {
    const w = window.innerWidth, h = window.innerHeight;
    if (this.viewOffset.x || this.viewOffset.y) this.camera.setViewOffset(w, h, this.viewOffset.x, this.viewOffset.y, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  /** Distance needed so a sphere of `radius` fits the visible area (taking aspect into account). */
  fitDistance(radius, margin = 1.15, availW = window.innerWidth, availH = window.innerHeight) {
    // the view offset shifts the image but keeps the full-canvas field of view, so scale it by the free fraction
    const W = window.innerWidth, H = window.innerHeight;
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    const tanFree = Math.min(tanV * (availH / H), tanV * (W / H) * (availW / W));
    return (radius * margin) / Math.sin(Math.atan(tanFree));
  }

  setupPointer() {
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.pickTargets = [];
    this.onPick = null;   // (object|null, event) on click/tap
    this.onHover = null;  // (object|null) on mouse move
    let down = null;
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    });
    c.addEventListener('pointerup', (e) => {
      if (!down || down.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 600;
      down = null;
      if (moved < 8 && quick) this.onPick?.(this.pick(e.clientX, e.clientY), e);
    });
    c.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const hit = this.pick(e.clientX, e.clientY);
      this.onHover?.(hit, e);
    });
    c.addEventListener('pointerleave', () => this.onHover?.(null));
  }

  pick(x, y) {
    if (!this.pickTargets.length) return null;
    this.ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickTargets, false);
    return hits.length ? hits[0].object : null;
  }

  /** Project a world position to screen pixels. Returns null if behind the camera. */
  project(v, out = { x: 0, y: 0, z: 0 }) {
    const p = PROJ.copy(v).project(this.camera);
    if (p.z > 1) return null;
    out.x = (p.x * 0.5 + 0.5) * window.innerWidth;
    out.y = (-p.y * 0.5 + 0.5) * window.innerHeight;
    out.z = p.z;
    return out;
  }

  add(ticker) { this.tickers.add(ticker); }
  remove(ticker) { this.tickers.delete(ticker); }

  setFade(v, color) {
    this.grade.uniforms.uFade.value = v;
    if (color) {
      const c = new THREE.Color(color);
      this.grade.uniforms.uFadeColor.value.set(c.r, c.g, c.b);
    }
  }

  start() {
    const loop = () => {
      requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (document.hidden) return;
      this.clockT += dt;
      const t = this.clockT;
      // controls only steer the camera when enabled (or auto-rotating); scripted camera moves own it otherwise
      if (this.controls.enabled || this.controls.autoRotate) this.controls.update(dt);
      this.tickers.forEach((tk) => tk.update?.(dt, t));
      if (this.fillLight.intensity > 0) {
        // from the camera, nudged up and to the left so the lit face still has some shape
        const cam = this.camera;
        cam.updateMatrixWorld();
        const len = cam.position.length();
        this.fillLight.position.copy(cam.position)
          .addScaledVector(FILL_UP.setFromMatrixColumn(cam.matrixWorld, 1), len * 0.45)
          .addScaledVector(FILL_RIGHT.setFromMatrixColumn(cam.matrixWorld, 0), -len * 0.3);
      }
      this.sky.position.copy(this.camera.position);
      this.stars.position.copy(this.camera.position);
      this.stars.material.uniforms.uTime.value = t;
      this.composer.render(dt);
      this.tickers.forEach((tk) => tk.afterRender?.(dt, t));
    };
    loop();
  }
}

const PROJ = new THREE.Vector3();
const FILL_UP = new THREE.Vector3();
const FILL_RIGHT = new THREE.Vector3();
