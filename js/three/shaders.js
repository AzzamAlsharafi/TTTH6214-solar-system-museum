/* Custom shaders: Sun, corona, atmosphere, rings, starfield, small moons, colour grade. */
import * as THREE from 'three';

const LOG_V_PARS = '#include <common>\n#include <logdepthbuf_pars_vertex>\n';
const LOG_V = '#include <logdepthbuf_vertex>\n';
const LOG_F_PARS = '#include <logdepthbuf_pars_fragment>\n';
const LOG_F = '#include <logdepthbuf_fragment>\n';

const NOISE = /* glsl */ `
float hash3(vec3 p){ p = fract(p*0.3183099+vec3(0.1,0.2,0.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i+vec3(0,0,0)),hash3(i+vec3(1,0,0)),f.x),
                 mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
                 mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
`;

/* ---------------- Sun ---------------- */
export function createSunMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uTime: { value: 0 }, uBoost: { value: 1 } },
    vertexShader: LOG_V_PARS + /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vObj;
      void main(){
        vUv = uv; vObj = position;
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal); vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
        ${LOG_V}
      }`,
    fragmentShader: LOG_F_PARS + NOISE + /* glsl */ `
      uniform sampler2D map; uniform float uTime; uniform float uBoost;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vObj;
      void main(){
        ${LOG_F}
        vec3 p = normalize(vObj);
        float n = fbm(p*4.0 + vec3(0.0, uTime*0.06, uTime*0.03));
        float n2 = fbm(p*11.0 - vec3(uTime*0.09));
        vec2 uv = vUv + vec2(uTime*0.0025 + (n-0.5)*0.02, (n2-0.5)*0.012);
        vec3 tex = texture2D(map, uv).rgb;
        float mu = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
        vec3 col = tex * (1.35 + 0.9*n) + vec3(1.0,0.55,0.15)*pow(n2,3.0)*0.9;
        // limb darkening and reddening towards the edge
        col *= mix(0.55, 1.15, pow(mu, 0.45));
        col = mix(col*vec3(1.0,0.62,0.3), col, smoothstep(0.0, 0.5, mu));
        gl_FragColor = vec4(col * 1.6 * uBoost, 1.0);
      }`,
  });
}

/* Soft glow sprite texture (canvas radial gradient). */
export function createGlowTexture(stops) {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Animated flame shell around the Sun (body view). */
export function createSunFlareMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uK: { value: 0.6 }, uOpacity: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    vertexShader: LOG_V_PARS + /* glsl */ `
      varying vec3 vNw; varying vec3 vPw; varying vec3 vObj;
      void main(){
        vObj = position;
        vec4 w = modelMatrix * vec4(position,1.0); vPw = w.xyz;
        vNw = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
        ${LOG_V}
      }`,
    fragmentShader: LOG_F_PARS + NOISE + /* glsl */ `
      uniform float uTime; uniform float uK; uniform float uOpacity;
      varying vec3 vNw; varying vec3 vPw; varying vec3 vObj;
      void main(){
        ${LOG_F}
        vec3 v = normalize(cameraPosition - vPw);
        float d = dot(normalize(vNw), v);
        float a = clamp(-d / uK, 0.0, 1.0);
        float f = fbm(normalize(vObj)*5.0 + vec3(0.0, -uTime*0.25, uTime*0.1));
        float glow = pow(a, 3.5) * (0.55 + 1.2*f);
        vec3 col = mix(vec3(1.0,0.35,0.05), vec3(1.0,0.85,0.4), pow(a,6.0));
        gl_FragColor = vec4(col * glow * 0.9 * uOpacity, 1.0);
      }`,
  });
}

/* ---------------- Atmosphere ---------------- */
/** Outer halo: back-side shell, brightest at the planet's limb, fading outward. */
export function createHaloMaterial(color, intensity = 1, scale = 1.12) {
  const k = Math.sqrt(1 - 1 / (scale * scale));
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
      uK: { value: k },
      uSunPos: { value: new THREE.Vector3() },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    vertexShader: LOG_V_PARS + /* glsl */ `
      varying vec3 vNw; varying vec3 vPw;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0); vPw = w.xyz;
        vNw = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
        ${LOG_V}
      }`,
    fragmentShader: LOG_F_PARS + /* glsl */ `
      uniform vec3 uColor; uniform float uIntensity; uniform float uK; uniform vec3 uSunPos;
      varying vec3 vNw; varying vec3 vPw;
      void main(){
        ${LOG_F}
        vec3 n = normalize(vNw);
        vec3 v = normalize(cameraPosition - vPw);
        float d = dot(n, v);
        float a = pow(clamp(-d / uK, 0.0, 1.0), 2.6);
        vec3 s = normalize(uSunPos - vPw);
        float day = smoothstep(-0.45, 0.6, dot(n, s));
        gl_FragColor = vec4(uColor * a * uIntensity * mix(0.12, 1.0, day), 1.0);
      }`,
  });
}

/** Inner rim light: thin front-side fresnel shell over the planet surface. */
export function createRimMaterial(color, intensity = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
      uSunPos: { value: new THREE.Vector3() },
      uHighlight: { value: 0 },
      uHiColor: { value: new THREE.Color('#ffffff') },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: LOG_V_PARS + /* glsl */ `
      varying vec3 vNw; varying vec3 vPw;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0); vPw = w.xyz;
        vNw = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
        ${LOG_V}
      }`,
    fragmentShader: LOG_F_PARS + /* glsl */ `
      uniform vec3 uColor; uniform float uIntensity; uniform vec3 uSunPos;
      uniform float uHighlight; uniform vec3 uHiColor;
      varying vec3 vNw; varying vec3 vPw;
      void main(){
        ${LOG_F}
        vec3 n = normalize(vNw);
        vec3 v = normalize(cameraPosition - vPw);
        float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
        vec3 s = normalize(uSunPos - vPw);
        float day = smoothstep(-0.3, 0.5, dot(n, s));
        vec3 col = uColor * f * uIntensity * mix(0.08, 1.0, day);
        col += uHiColor * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.0) * uHighlight * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/* ---------------- Saturn rings (with the planet's shadow) ---------------- */
export function createRingMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      uPlanetPos: { value: new THREE.Vector3() },
      uPlanetR: { value: 1 },
      uSunPos: { value: new THREE.Vector3() },
      uBright: { value: 1.0 },
      uAlpha: { value: 1.0 },
    },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: LOG_V_PARS + /* glsl */ `
      varying vec2 vUv; varying vec3 vPw; varying vec3 vNw;
      void main(){
        vUv = uv;
        vec4 w = modelMatrix * vec4(position,1.0); vPw = w.xyz;
        vNw = normalize(mat3(modelMatrix) * vec3(0.0,0.0,1.0));
        gl_Position = projectionMatrix * viewMatrix * w;
        ${LOG_V}
      }`,
    fragmentShader: LOG_F_PARS + /* glsl */ `
      uniform sampler2D map; uniform vec3 uPlanetPos; uniform float uPlanetR; uniform vec3 uSunPos; uniform float uBright; uniform float uAlpha;
      varying vec2 vUv; varying vec3 vPw; varying vec3 vNw;
      void main(){
        ${LOG_F}
        vec4 t = texture2D(map, vec2(vUv.x, 0.5));
        vec3 toSun = normalize(uSunPos - vPw);
        vec3 oc = vPw - uPlanetPos;
        float b = dot(oc, toSun);
        float c = dot(oc, oc) - uPlanetR*uPlanetR;
        float h = b*b - c;
        float shadow = 1.0;
        if (b < 0.0) shadow = 1.0 - 0.88 * smoothstep(-0.02*uPlanetR*uPlanetR, 0.04*uPlanetR*uPlanetR, h);
        vec3 v = normalize(cameraPosition - vPw);
        float sameSide = sign(dot(vNw, toSun)) * sign(dot(vNw, v));
        float lit = sameSide > 0.0 ? 1.0 : 0.55;
        vec3 col = t.rgb * vec3(1.75, 1.6, 1.4) * lit * shadow * uBright;
        gl_FragColor = vec4(col, t.a * 0.95 * uAlpha);
      }`,
  });
}

/** RingGeometry with UVs mapped radially (u = 0 inner edge, 1 outer edge). */
export function createRingGeometry(inner, outer, segments = 160) {
  const geo = new THREE.RingGeometry(inner, outer, segments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
  }
  return geo;
}

/* ---------------- Starfield ---------------- */
export function createStarfield(count = 5000, radius = 9000) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const palette = [
    [0.62, 0.74, 1.0], [0.8, 0.86, 1.0], [1, 1, 1], [1, 0.95, 0.85], [1, 0.84, 0.66], [1, 0.72, 0.55],
  ];
  for (let i = 0; i < count; i++) {
    // uniform on sphere, with a denser band (our galaxy's plane)
    let u = Math.random() * 2 - 1;
    if (Math.random() < 0.35) u *= 0.18;
    const th = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    pos[i * 3] = r * Math.cos(th) * radius;
    pos[i * 3 + 1] = u * radius;
    pos[i * 3 + 2] = r * Math.sin(th) * radius;
    const c = palette[Math.floor(Math.random() * palette.length)];
    col.set(c, i * 3);
    size[i] = Math.random() < 0.03 ? 3.2 + Math.random() * 2 : 0.8 + Math.pow(Math.random(), 3) * 2.2;
    phase[i] = Math.random() * 100;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uPixel: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
      uReveal: { value: 1 },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: LOG_V_PARS + /* glsl */ `
      attribute vec3 aColor; attribute float aSize; attribute float aPhase;
      uniform float uTime; uniform float uPixel; uniform float uReveal;
      varying vec3 vCol; varying float vTw;
      void main(){
        vCol = aColor;
        float tw = 0.72 + 0.28*sin(uTime*(0.6+fract(aPhase)*2.2) + aPhase);
        float reveal = smoothstep(fract(aPhase*7.13)*0.9, fract(aPhase*7.13)*0.9+0.1, uReveal);
        vTw = tw * reveal;
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_PointSize = aSize * uPixel * (0.6 + 0.4*tw) * (0.5 + 0.5*reveal) * 1.6;
        gl_Position = projectionMatrix * mv;
        ${LOG_V}
      }`,
    fragmentShader: LOG_F_PARS + /* glsl */ `
      uniform vec3 uTint;
      varying vec3 vCol; varying float vTw;
      void main(){
        ${LOG_F}
        vec2 d = gl_PointCoord - 0.5;
        float a = pow(smoothstep(0.5, 0.0, length(d)), 1.6);
        gl_FragColor = vec4(vCol * uTint * a * vTw * 1.3, 1.0);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = -10;
  return pts;
}

/* ---------------- Small moons (GPU-animated dots) ---------------- */
export function createMoonSwarm(count, minR, maxR, color = '#cfc8bd', seed = 1) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3); // unused, but required
  const a = new Float32Array(count * 4); // radius, speed, phase, size
  const b = new Float32Array(count * 2); // inclination, node
  for (let i = 0; i < count; i++) {
    const r = minR + Math.pow(rnd(), 0.8) * (maxR - minR);
    a[i * 4] = r;
    a[i * 4 + 1] = (0.35 / Math.pow(r / minR, 1.5)) * (rnd() < 0.45 ? -1 : 1); // many irregular moons orbit backwards
    a[i * 4 + 2] = rnd() * Math.PI * 2;
    a[i * 4 + 3] = 1.2 + rnd() * 1.8;
    b[i * 2] = (rnd() - 0.5) * (r > minR * 1.6 ? 1.6 : 0.5);
    b[i * 2 + 1] = rnd() * Math.PI * 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aOrbit', new THREE.BufferAttribute(a, 4));
  geo.setAttribute('aTilt', new THREE.BufferAttribute(b, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixel: { value: 1 }, uColor: { value: new THREE.Color(color) }, uFade: { value: 1 } },
    transparent: true, depthWrite: false,
    vertexShader: LOG_V_PARS + /* glsl */ `
      attribute vec4 aOrbit; attribute vec2 aTilt;
      uniform float uTime; uniform float uPixel;
      varying float vA;
      void main(){
        float ang = aOrbit.z + uTime * aOrbit.y;
        vec3 p = vec3(cos(ang)*aOrbit.x, 0.0, sin(ang)*aOrbit.x);
        float ci = cos(aTilt.x), si = sin(aTilt.x);
        p = vec3(p.x, p.y*ci - p.z*si, p.y*si + p.z*ci);
        float cn = cos(aTilt.y), sn = sin(aTilt.y);
        p = vec3(p.x*cn + p.z*sn, p.y, -p.x*sn + p.z*cn);
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_PointSize = max(1.5, aOrbit.w * uPixel * (14.0 / -mv.z));
        vA = clamp(14.0 / -mv.z, 0.35, 1.0);
        gl_Position = projectionMatrix * mv;
        ${LOG_V}
      }`,
    fragmentShader: LOG_F_PARS + /* glsl */ `
      uniform vec3 uColor; uniform float uFade; varying float vA;
      void main(){
        ${LOG_F}
        vec2 d = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.2, length(d));
        if (a < 0.02) discard;
        gl_FragColor = vec4(uColor, a * vA * uFade);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

/* ---------------- Asteroid belt (static points in a ring, rotated as a group) ---------------- */
export function createBelt(count, inner, outer, thickness, color, size = 1.2) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = inner + Math.random() * (outer - inner);
    const a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * thickness;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color, size, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

/* ---------------- Colour-grade pass (Holo Deck look: cool tint, vignette, fade) ---------------- */
export const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSat: { value: 1 }, uContrast: { value: 1 }, uVignette: { value: 0.4 },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uFade: { value: 0 }, uFadeColor: { value: new THREE.Vector3(0, 0, 0) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSat; uniform float uContrast; uniform float uVignette; uniform vec3 uTint;
    uniform float uFade; uniform vec3 uFadeColor;
    varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float L = dot(c, vec3(0.299,0.587,0.114));
      c = mix(vec3(L), c, uSat);
      c = (c - 0.5) * uContrast + 0.5;
      c *= uTint;
      vec2 d = vUv - 0.5;
      c *= 1.0 - uVignette * dot(d, d) * 1.8;
      c = mix(c, uFadeColor, uFade);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};
