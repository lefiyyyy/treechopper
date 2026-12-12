import * as THREE from 'three';
import { q } from './quality.js';

// The original lights its world with a three-colour sky light plus one sun, mixed directly in screen colours.
THREE.ColorManagement.enabled = false;

export const light = {
  sky: { value: new THREE.Color(0.921, 0.938, 0.972) },
  side: { value: new THREE.Color(0.575, 0.575, 0.575) },
  ground: { value: new THREE.Color(0.792, 0.766, 0.714) },
  sun: { value: new THREE.Color(0.55, 0.521, 0.444) },
  sunDir: { value: new THREE.Vector3(-0.32, 0.766, -0.556).normalize() },
  time: { value: 0 },
  gloom: { value: 0 },
};

const vertexShader = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
uniform vec4 uTile; uniform float uGrow; uniform float uSway; uniform float uTime;
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vL;
#ifdef FLAT_LIGHT
uniform vec3 uSky, uSide, uGround, uSun, uSunDir; uniform float uLit; varying vec3 vLit;
#endif
#ifdef TINTED
varying vec3 vTint; attribute vec3 tint;
#endif
#if SKIN == 6
attribute float hair; varying float vHair;
#endif
void main() {
  vUv = uv * uTile.xy + uTile.zw;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  vL = position;
  transformed += objectNormal * uGrow;
  #include <skinning_vertex>
  vec3 n = objectNormal;
  vec4 w = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
  #endif
  w = modelMatrix * w;
  float bend = uSway * max(position.y, 0.0);
  w.x += bend * sin(uTime * 1.4 + w.z * 0.12); w.z += bend * 0.6 * cos(uTime * 1.1 + w.x * 0.1);
  vN = normalize(mat3(modelMatrix) * n); vW = w.xyz;
  #ifdef FLAT_LIGHT
  // Phones work out the light once per corner instead of once per pixel.
  vec3 amb = vN.y > 0. ? mix(uSide, uSky, vN.y) : mix(uSide, uGround, -vN.y);
  vLit = mix(vec3(1.), amb + uSun * max(dot(vN, uSunDir), 0.), uLit);
  #endif
  #ifdef TINTED
  vTint = tint;
  #endif
  #if SKIN == 6
  vHair = hair;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D uMap; uniform vec4 uColor; uniform vec3 uGlow; uniform vec3 uFlash; uniform float uFlashK;
uniform vec3 uSky, uSide, uGround, uSun, uSunDir; uniform float uTime; uniform float uLit; uniform float uCut; uniform float uGloom, uDim, uFade; uniform vec3 uRim;
uniform vec3 uSkinA, uSkinB;
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vL;
#ifdef FLAT_LIGHT
varying vec3 vLit;
#endif
#ifdef TINTED
varying vec3 vTint;
#endif
#if SKIN == 6
varying float vHair;
#endif
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
void main() {
  #ifdef HOLES
  if (uFade > 0.) { vec2 g = mod(floor(gl_FragCoord.xy * .5), 2.); if ((g.x * 2. + g.y * 3. - g.x * g.y * 4. + .5) / 4. < uFade) discard; }
  #endif
  vec4 c = uColor;
  #ifdef MAPPED
  c *= texture2D(uMap, vUv);
  #endif
  #ifdef TINTED
  c.rgb *= vTint;
  #endif
  #ifdef CUTOUT
  if (c.a < 0.5) discard;
  #endif
  vec3 glow = uGlow;
  vec3 n = normalize(vN);
  #ifndef SOLID_SIDE
  if (!gl_FrontFacing) n = -n;
  #endif
  // Special skins keep the face readable: bright skin tones stay, clothes get the effect.
  #if SKIN > 0
  float skinTone = smoothstep(.12, .3, c.r - c.b) * smoothstep(.45, .7, c.r);
  float k = 1. - skinTone;
  vec2 q = vL.xy * 1.6 + vL.z;
  #if SKIN == 1
  float f = fbm(q * 1.3 + vec2(uTime * .12, -uTime * .07));
  float stars = step(.985, h21(floor(q * 14.))) * (.6 + .4 * sin(uTime * 4. + h21(floor(q * 14.) + 3.) * 30.));
  vec3 g = mix(uSkinA, uSkinB, smoothstep(.25, .75, f)); c.rgb = mix(c.rgb, g, k); glow += k * (g * .45 + stars);
  #elif SKIN == 2
  float f = fbm(q * 2.2 + vec2(0., -uTime * .45)); float crack = smoothstep(.11, .0, abs(f - .5));
  c.rgb = mix(c.rgb, uSkinA, k); glow += k * crack * uSkinB * 1.6;
  #elif SKIN == 3
  float scan = .5 + .5 * sin(vW.y * 22. - uTime * 7.); float grid = max(step(.9, fract(q.x * 3.)), step(.9, fract(q.y * 3.)));
  c.rgb = mix(c.rgb, uSkinA, k); glow += k * (grid * uSkinB * 1.2 + scan * uSkinB * .12);
  #elif SKIN == 4
  vec3 v = normalize(cameraPosition - vW); float s = pow(max(dot(reflect(-v, n), normalize(vec3(.4, .8, -.5))), 0.), 14.);
  float lum = dot(c.rgb, vec3(.3, .6, .1)); c.rgb = mix(c.rgb, mix(uSkinA, uSkinB, lum * .8 + .25 * n.y + .2), k); glow += k * s * vec3(1., .95, .7);
  #elif SKIN == 6
  // Dye: only the dark cloth and the dark hair change colour, shading and bright details stay.
  float lum = dot(c.rgb, vec3(.3, .59, .11)); float dark = k * (1. - smoothstep(.3, .6, lum));
  vec3 dye = mix(uSkinA, uSkinB, step(.5, vHair)); c.rgb = mix(c.rgb, dye * (.5 + lum * 2.4), dark);
  #elif SKIN == 5
  vec3 r = .5 + .5 * cos(6.28 * (vW.y * .16 - uTime * .35 + vec3(0., .33, .67))); c.rgb = mix(c.rgb, r, k); glow += k * r * .25;
  #endif
  #endif
  #ifdef FLAT_LIGHT
  vec3 col = c.rgb * vLit + glow;
  #else
  vec3 amb = n.y > 0. ? mix(uSide, uSky, n.y) : mix(uSide, uGround, -n.y);
  vec3 lit = amb + uSun * max(dot(n, uSunDir), 0.);
  vec3 col = c.rgb * mix(vec3(1.), lit, uLit) + glow;
  #endif
  #ifdef RIM
  float rim = pow(1. - max(dot(normalize(cameraPosition - vW), n), 0.), 3.);
  col += uRim * rim;
  #endif
  #ifdef HOLES
  if (uCut > 0.) { float d = fbm(vL.xy * .8 + vL.z * .5); if (d < uCut) discard; col += smoothstep(uCut + .08, uCut, d) * uFlash * 2.; }
  #endif
  col = mix(col, col * vec3(.15, .15, .3), uGloom * uDim);
  col = mix(col, uFlash, uFlashK);
  gl_FragColor = vec4(min(col, 1.), c.a);
}`;

export const WHITE = new THREE.Color(1, 1, 1);

/** The one surface material used by everything solid in the world. */
export function surface({ map = null, color = [1, 1, 1, 1], tile = [1, 1, 0, 0], transparent = false, tinted = false, glow = [0, 0, 0], lit = 1, sway = 0, side = THREE.FrontSide, skin = 0, skinA = [0, 0, 0], skinB = [1, 1, 1], cutout = false, rim = null, dim = 1, holes = false } = {}) {
  const defines = { SKIN: skin };
  // "discard" is slow on phones, so only things that can fade or dissolve get it.
  if (holes) defines.HOLES = 1;
  if (rim) defines.RIM = 1;
  if (q.flatLight) defines.FLAT_LIGHT = 1;
  if (map) defines.MAPPED = 1;
  if (tinted) defines.TINTED = 1;
  if (cutout) defines.CUTOUT = 1;
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, defines, transparent, side, depthWrite: !transparent,
    uniforms: {
      uMap: { value: map }, uColor: { value: new THREE.Vector4(color[0], color[1], color[2], color[3] ?? 1) },
      uTile: { value: new THREE.Vector4(...tile) }, uGlow: { value: new THREE.Color(...glow) }, uRim: { value: new THREE.Color(...(rim || [0, 0, 0])) },
      uFlash: { value: new THREE.Color(1, 1, 1) }, uFlashK: { value: 0 }, uGrow: { value: 0 }, uSway: { value: sway }, uLit: { value: lit }, uCut: { value: 0 }, uFade: { value: 0 }, uGloom: light.gloom, uDim: { value: dim },
      uSkinA: { value: new THREE.Color(...skinA) }, uSkinB: { value: new THREE.Color(...skinB) },
      uSky: light.sky, uSide: light.side, uGround: light.ground, uSun: light.sun, uSunDir: light.sunDir, uTime: light.time,
    },
  });
}

/** A dark shell drawn behind a model, which gives the cartoon outline. */
export function outline(width = 0.03, color = [0.05, 0.05, 0.1]) {
  const m = surface({ color: [...color, 1], lit: 0, side: THREE.BackSide });
  m.uniforms.uGrow.value = width;
  return m;
}

export function glowMaterial(map, { color = [1, 1, 1, 1], additive = true, depthTest = true } = {}) {
  return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(color[0], color[1], color[2]), opacity: color[3] ?? 1, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
}
