import * as THREE from 'three';
import { model, modelMat, texOf, skyMaterial, SKIES } from './assets.js';
import { grassTex, sandTex, rockTex, woodTex, brassTex, neonTileTex, runeTex, crackTex, spriteTex, starTex, labelTex, roundedBox, islandBody, gearShape, puzzleShape, rep, rng, toyBlockMat, boulderGeo, blobTex } from './tex.js';
import { makeBot, makeCrab, makeSpiky, makeHoverbot, makeBeetle, wearHat, coinGeo, coinMat } from './robot.js';
import { sfx, hoverHum, startMusic } from './audio.js';
import { WORLDS, TOASTS } from './worlds.js';
import { installProps } from './props.js';
import { tr, tf } from './i18n.js';
import { decorate, biomeOf, landmark } from './detail.js';
import { buildPalm } from './trees.js';
import { NEW_ACCENT, createFX } from './skins.js';

export const input = { mx: 0, my: 0, jump: false, punch: false, gadget: false, grab: false, hint: false, camDX: 0, camDY: 0, camKey: 0, lastCamInput: -10 };
export const isTouch = (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches;

const G = 34, JUMP_V = 12.9, RUN = 7.4, HOVER_TIME = 1.85, PR = 0.4, MAX_HP = 4, INV_TIME = 2.0, PUNCH_TIME = 0.34, SPIN_TIME = 0.8, COYOTE = 0.24, JUMP_BUF = 0.16;
const V3 = THREE.Vector3; const tmpV = new V3(), tmpV2 = new V3();
let renderer, hooks, scene, camera, sun, hemi, skyMat, seaMat, sky, sea;
export const S = { active: false, wi: 0, t: 0, solids: [], coins: [], bots: [], enemies: [], crates: [], chests: [], rings: [], pads: [], lasers: [], walls: [], pylons: [], magnets: [], switches: [], toasts: [], movers: [], decorAnim: [], pieces: [], goal: null, boss: null, P: null, hero: null, cam: { yaw: 0, pitch: 0.42, dist: 9.5, tx: 0, ty: 0, tz: 0 }, stats: {}, flowers: [], paused: false, done: false };
export function getScene() { return scene; } export function getCamera() { return camera; }

// ---------- Materialer per stil ----------
const matCache = {}; const SHG = new Set(), geoC = {};
function gmc(k, f) { if (!geoC[k]) { geoC[k] = f(); SHG.add(geoC[k]); } return geoC[k]; }
const crateMat = () => M('crateP', () => new THREE.MeshStandardMaterial({ map: texOf('crate'), roughness: 0.65 }));
function M(key, f) { return matCache[key] || (matCache[key] = f()); }
function pmat(name, R, o = {}) { const { glow, ...q } = o; const m = new THREE.MeshStandardMaterial(Object.assign({ map: rep(texOf(name), R), roughness: 0.85 }, q)); if (glow) { m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = glow; } return m; }
function styleMats(style, r = 3) {
  const R = Math.max(1, Math.round(r / 3));
  switch (style) {
    case 'grass': return { top: M('g' + R, () => pmat('grass', R, { roughness: 0.95, color: '#dcdcc8' })), rim: M('grim', () => new THREE.MeshStandardMaterial({ color: '#4ea636', roughness: 0.85 })), body: ['#ffd09a', '#b8623a'] };
    case 'sand': return { top: M('s' + R, () => pmat('sand', R, { roughness: 0.95 })), rim: M('srim', () => new THREE.MeshStandardMaterial({ color: '#ffdc8a', roughness: 0.9 })), body: ['#ffd694', '#b8703e'] };
    case 'jungle': return { top: M('j' + R, () => pmat('grass', R, { color: '#8dffe0', roughness: 0.85, glow: 0.12 })), rim: M('jrim', () => new THREE.MeshStandardMaterial({ color: '#1fc79c', roughness: 0.8, emissive: '#05463c' })), body: ['#4a8fc8', '#2b2a72'] };
    case 'rune': return { top: M('r' + R, () => pmat('cosmic', R, { color: '#a8f0ff', roughness: 0.6, glow: 0.35 })), rim: M('rrim', () => new THREE.MeshStandardMaterial({ color: '#3f9fc0', roughness: 0.7 })), body: ['#4a88c0', '#262a70'] };
    case 'brass': return { top: M('b' + R, () => pmat('stone', R, { color: '#ffe6b8', roughness: 0.7 })), rim: M('brim', () => new THREE.MeshStandardMaterial({ color: '#e8924a', metalness: 0.55, roughness: 0.35 })), body: ['#ffc46a', '#a4562a'] };
    case 'cloud': return { top: M('c', () => new THREE.MeshStandardMaterial({ color: '#efe4f6', roughness: 1, emissive: '#ffe0f0', emissiveIntensity: 0.08 })), rim: M('crim', () => new THREE.MeshStandardMaterial({ color: '#f4e6f6', roughness: 1, emissive: '#ffdcea', emissiveIntensity: 0.1 })), body: null, cloud: true };
    case 'neon': return { top: M('n' + R, () => pmat('cosmic', R, { color: '#e6c8ff', roughness: 0.45, glow: 0.55 })), rim: M('nrim', () => new THREE.MeshStandardMaterial({ color: '#ffb84a', emissive: '#ff9a2e', emissiveIntensity: 0.9, roughness: 0.3 })), body: ['#5a3fc0', '#231668'] };
    case 'wood': return { top: M('w', () => pmat('wood', 1, { roughness: 0.75 })), rim: M('w', () => null), body: ['#a06a3c', '#5a3a22'] };
    case 'snow': return { top: M('sn' + R, () => pmat('snow', R, { roughness: 0.75, glow: 0.1 })), rim: M('snrim', () => new THREE.MeshStandardMaterial({ color: '#eefaff', roughness: 0.7 })), body: ['#a8e0ff', '#4a68c0'] };
    case 'ice': return { top: M('ice', () => new THREE.MeshPhysicalMaterial({ color: '#8fe8ff', emissive: '#1a6ab0', emissiveIntensity: 0.3, roughness: 0.08, clearcoat: 1, metalness: 0.1 })), rim: M('icerim', () => new THREE.MeshPhysicalMaterial({ color: '#d8fbff', roughness: 0.1, clearcoat: 1, emissive: '#5fb8e8', emissiveIntensity: 0.3 })), body: ['#7fd6ff', '#1d3a9a'] };
    case 'coral': return { top: M('co' + R, () => pmat('sand', R, { color: '#ffd2c4', roughness: 0.9 })), rim: M('corim', () => new THREE.MeshStandardMaterial({ color: '#ff9ab0', roughness: 0.7 })), body: ['#ff9a92', '#a83a72'] };
    case 'basalt': return { top: M('ba' + R, () => pmat('lava', R, { roughness: 0.78, glow: 0.26, color: '#d3c6d6' })), rim: M('barim', () => new THREE.MeshStandardMaterial({ color: '#d9793a', metalness: 0.35, roughness: 0.42, emissive: '#7a2600', emissiveIntensity: 0.55 })), body: ['#8a5a5c', '#3a2030'] };
    case 'candy': return { top: M('ca' + R, () => pmat('candy', R, { roughness: 0.5, color: '#f3d3e2' })), rim: M('carim', () => new THREE.MeshStandardMaterial({ color: '#ffd3e6', roughness: 0.32 })), body: ['#ffe2b0', '#f0649f'] };
    case 'mint': return { top: M('mi' + R, () => pmat('candy', R, { color: '#8fe8c6', roughness: 0.5 })), rim: M('mirim', () => new THREE.MeshStandardMaterial({ color: '#d6f7e6', roughness: 0.3 })), body: ['#fff2c8', '#4fd0a8'] };
    case 'lemon': return { top: M('le' + R, () => pmat('sand', R, { color: '#fff2a0', roughness: 0.6 })), rim: M('lerim', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })), body: ['#fff2c8', '#ffb84a'] };
    case 'moon': return { top: M('mo' + R, () => pmat('snow', R, { color: '#d6ccf4', roughness: 0.95 })), rim: M('morim', () => new THREE.MeshStandardMaterial({ color: '#efeaff', roughness: 0.8 })), body: ['#c4bce0', '#56508a'] };
    case 'cosmic': return { top: M('cs' + R, () => pmat('cosmic', R, { roughness: 0.5, glow: 0.4 })), rim: M('csrim', () => new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 0.6, roughness: 0.3, emissive: '#8a5a00', emissiveIntensity: 0.6 })), body: ['#6a58c8', '#2a1e70'] };
    case 'crystal': return { top: M('cr', () => new THREE.MeshPhysicalMaterial({ color: '#00a8ff', emissive: '#0050c8', emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.85 })) };
    case 'glass': return { top: M('gl', () => new THREE.MeshPhysicalMaterial({ color: '#ff4fe0', emissive: '#9a107e', emissiveIntensity: 0.5, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82 })) };
  }
  return styleMats('grass', r);
}
const bodyMat = (a, b, metal) => M('body' + a + b, () => new THREE.MeshStandardMaterial({ vertexColors: true, map: texOf('rock'), roughness: 0.9 }));
const glowMat = c => M('glow' + c, () => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
const addMat = (c, o = 0.6) => M('add' + c + o, () => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }, o));
function shadowAll(o, recv = true) { o.traverse(m => { if (m.isMesh && !(m.material && m.material.blending === THREE.AdditiveBlending)) { m.castShadow = true; m.receiveShadow = recv; } }); return o; }
function add(o) { scene.add(o); return o; }

// ---------- Himmel & hav ----------
export function skyKeyOf(def) { const g = def.galaxy ?? 0, id = def.id; if (g === 3 || id === 'neon') return 'space'; if (g === 1) return 'ice'; if (g === 2) return id === 'candy' || id === 'rainbow' ? 'candy' : 'fire'; return 'sunny'; }
const SEAS = { sunny: { deep: '#0d74c8', shallow: '#2fd0dc' }, jungle: { deep: '#0b5f8c', shallow: '#22c4ae', spark: '#ffffff', glow: 0.15 }, space: { deep: '#3a2a86', shallow: '#8464d6', spark: '#fff0c0', glow: 0.12 } };
function makeSky(env) {
  skyMat = skyMaterial(env.skyKey, { sun: env.sun, sunDir: env.sunDir });




  sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; return sky;
}
function makeSea(env) {
  const s = env.sea;
  seaMat = new THREE.ShaderMaterial({ fog: false, transparent: false,
    uniforms: { t: { value: 0 }, deep: { value: new THREE.Color(s.deep) }, shallow: { value: new THREE.Color(s.shallow) }, spark: { value: new THREE.Color(s.spark) }, fogC: { value: new THREE.Color(env.fog) }, fogN: { value: env.fogNear }, fogF: { value: env.fogFar * 1.2 }, sp: { value: s.speed }, cloud: { value: s.cloud ? 1 : 0 }, glow: { value: s.glow || 0 }, sunDir: { value: new V3(...env.sunDir).normalize() } },
    vertexShader: 'uniform float t,sp,cloud; varying vec3 vW; varying float vH; void main(){ vec4 w = modelMatrix*vec4(position,1.0); float h = sin(w.x*0.22+t*sp*1.3)*0.18 + cos(w.z*0.27+t*sp)*0.16 + sin((w.x+w.z)*0.6+t*sp*2.0)*0.05; if(cloud>0.5) h*=4.0; w.y += h; vH=h; vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: [
      'uniform float t,sp,fogN,fogF,cloud,glow; uniform vec3 deep,shallow,spark,fogC,sunDir; varying vec3 vW; varying float vH;',
      'float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
      'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }',
      'float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }',
      'void main(){ vec2 p = vW.xz*0.08; float tt = t*sp;',
      ' float n = fbm(p*1.5 + vec2(tt*0.1, tt*0.07));',
      ' vec3 c = mix(deep, shallow, smoothstep(0.25,0.85,n) );',
      ' float cau = abs(sin(vW.x*1.5+tt*1.4+n*9.0)*sin(vW.z*1.3-tt*1.1+n*8.0));',
      ' if(cloud<0.5){ c += shallow*pow(cau,6.0)*0.45; float sp1 = step(0.985, noise(vW.xz*3.2 + vec2(tt*1.6,-tt))); c += spark*sp1*0.9; c += (shallow*0.6+spark*0.4)*glow*pow(cau,3.0)*0.6; }',
      ' else { float puff = fbm(vW.xz*0.05 + vec2(tt*0.05,0.0)); c = mix(deep, shallow, smoothstep(0.3,0.75,puff + vH*0.08)); c += spark*0.15*pow(puff,2.0); }',
      ' vec3 d = normalize(vW - cameraPosition); vec3 r = reflect(d, vec3(0,1,0)); c += vec3(1.0,0.97,0.9)*pow(max(dot(r,sunDir),0.0),120.0)*1.2*(1.0-cloud);',
      ' float dist = length(vW - cameraPosition); c = mix(c, fogC, smoothstep(fogN, fogF, dist));',
      ' gl_FragColor = vec4(c,1.0);', '#include <colorspace_fragment>', '}'].join('\n') });
  sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 160, 160), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = s.y; sea.receiveShadow = false; return sea;
}
function cloudPuff(scale = 1, col = '#ffffff') {
  const g = new THREE.Group(); const m = M('cloudm' + col, () => new THREE.MeshStandardMaterial({ color: col, roughness: 1, emissive: col, emissiveIntensity: 0.35, transparent: true, opacity: 0.96 }));
  const r = rng(Math.floor(scale * 1000));
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m); const k = (0.8 + r() * 0.9) * scale; s.scale.set(k * 1.3, k * 0.9, k); s.position.set((i - 2.5) * 1.3 * scale, r() * 0.6 * scale, (r() - 0.5) * 1.2 * scale); g.add(s); }
  return g;
}


// ---------- Byggeklosser (W) ----------
function solid(o) { const s = Object.assign({ active: true, dx: 0, dy: 0, dz: 0, dYaw: 0, h: 1, kind: 'static' }, o); S.solids.push(s); return s; }
function islandMesh(x, y, z, r, style, depth) {
  const sm = styleMats(style, r); const g = new THREE.Group(); g.position.set(x, y, z);
  if (sm.cloud) {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, 0.5, 48), [sm.rim, sm.top, sm.rim]); top.position.y = -0.25; g.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.05, 0.26, 12, 64), sm.rim); rim.rotation.x = Math.PI / 2; rim.position.y = -0.08; g.add(rim);
    const rr = rng(Math.floor(x * 13 + z * 7)); const n = Math.max(5, Math.round(r * 2.4));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rr(); const p = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), sm.rim); const k = r * (0.32 + rr() * 0.22); p.scale.set(k, k * 0.75, k); p.position.set(Math.cos(a) * r * 0.72, -0.14 - rr() * 0.4 - k * 0.75, Math.sin(a) * r * 0.72); g.add(p); }
    for (let i = 0, m = Math.round(r * 6.5); i < m; i++) { const a = (i + rr() * 0.5) / m * Math.PI * 2, k = 0.36 + rr() * 0.26, p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), sm.rim); p.scale.set(k * 1.25, k * 0.85, k * 1.25); p.position.set(Math.cos(a) * (r + 0.02), -0.16, Math.sin(a) * (r + 0.02)); g.add(p); }
    const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 20, 14), sm.rim); c.scale.y = 0.55; c.position.y = -0.2 - r * 0.45; g.add(c);
  } else {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.985, 0.5, 56), [sm.rim, sm.top, sm.rim]); top.position.y = -0.25; g.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.02, 0.22, 12, 72), sm.rim); rim.rotation.x = Math.PI / 2; rim.position.y = -0.1; g.add(rim);
    const body = new THREE.Mesh(islandBody(r * 1.02, depth, Math.floor(Math.abs(x * 3 + z * 5)) + 1, sm.body[0], sm.body[1]), bodyMat(sm.body[0], sm.body[1], sm.metal)); body.position.y = -0.4; g.add(body);
    if (style === 'neon' || style === 'brass' || style === 'basalt' || style === 'cosmic' || style === 'ice') { const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.93, 0.07, 8, 72), style === 'neon' ? glowMat('#ff4fd8') : style === 'basalt' ? glowMat('#ff7a1a') : style === 'cosmic' ? glowMat('#ffd23f') : style === 'ice' ? glowMat('#bff8ff') : M('brassband', () => new THREE.MeshStandardMaterial({ color: '#ffe08a', metalness: 1, roughness: 0.2 }))); band.rotation.x = Math.PI / 2; band.position.y = -0.9; g.add(band); }
    if (style === 'grass' || style === 'jungle' || style === 'snow' || style === 'candy' || style === 'mint') { const rr = rng(Math.floor(x * 11 + z * 3)); for (let i = 0; i < Math.round(r * 1.6); i++) { const a = rr() * Math.PI * 2; const tuft = new THREE.Mesh(gmc('drip', () => new THREE.SphereGeometry(0.24, 8, 6)), sm.rim); tuft.scale.set(1, 1.2 + rr() * 0.9, 0.8); tuft.position.set(Math.cos(a) * (r + 0.05), -0.3 - rr() * 0.12, Math.sin(a) * (r + 0.05)); tuft.rotation.y = -a; g.add(tuft); } }
  }
  shadowAll(g); add(g); return g;
}
function boxMesh(x, y, z, w, d, style, h) {
  const sm = styleMats(style, Math.max(w, d));
  let mat = sm.top;
  if (style === 'wood') mat = M('wood' + w + 'x' + d, () => new THREE.MeshStandardMaterial({ map: rep(texOf('wood'), Math.max(1, w / 3), Math.max(1, d / 3)), roughness: 0.7 }));
  else if (style !== 'glass' && style !== 'ice' && style !== 'crystal' && style !== 'cloud') { const base = sm.top; mat = M(style + 'box' + w + 'x' + d, () => { const m = base.clone(); m.map = rep(base.map, Math.max(1, w / 3), Math.max(1, d / 3)); if (base.emissiveMap) m.emissiveMap = rep(base.emissiveMap, Math.max(1, w / 2.5), Math.max(1, d / 2.5)); return m; }); }
  const m = new THREE.Mesh(roundedBox(w, h, d, Math.min(0.2, h / 2.2), 3), mat); m.position.set(x, y - h / 2, z); m.castShadow = true; m.receiveShadow = true; add(m); return m;
}
const BOSSK = {
  beetle: { name: 'Mecha-billen', cap: 'KAPTEIN-BOT!', capCol: '#ffd23f', wave: '#ff4fd8' },
  frost: { name: 'Frost-Golemen', cap: 'FROST-KAPTEIN!', capCol: '#5fd8ff', wave: '#bff4ff' },
  vulkan: { name: 'Vulkan-Mecha', cap: 'LAVA-KAPTEIN!', capCol: '#ff7a1a', wave: '#ffb02e' },
  emperor: { name: 'Stjerne-Keiseren', cap: 'GALAKSE-KAPTEIN!', capCol: '#a26bff', wave: '#ffd23f' },
};
function bossStyle(B, kind) {
  if (kind === 'beetle') return; const m = B.mats;
  const P = { frost: ['#5fd0ff', '#2a4a9a', '#d8f8ff', '#7ff7ff', '#3fe0ff', ['#bff8ff', '#ffffff']], vulkan: ['#ff4a1a', '#2a1410', '#ffb02e', '#ffd23f', '#ffe36b', ['#ff7a1a', '#ffd23f']], emperor: ['#3a2aa8', '#141040', '#ffd23f', '#ffe36b', '#7ff7ff', ['#ffd23f', '#a26bff']] }[kind];
  m.shell.color.set(P[0]); m.dark.color.set(P[1]); m.gold.color.set(P[2]); m.pink.color.set(P[3]); m.eyeM.color.set(P[4]); B.vents.forEach((v, i) => v.material.color.set(P[5][i % 2]));
  if (kind === 'frost') { const ice = new THREE.MeshPhysicalMaterial({ color: '#bff8ff', emissive: '#3a9ae8', emissiveIntensity: 0.6, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9 });
    B.plates.forEach((h, i) => { const sd = i ? -1 : 1; for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.2 + (k % 2) * 0.5, 6), ice); c.position.set(sd * 0.9, 0.2, -2 + k * 1.3); c.rotation.z = -sd * 0.5; h.add(c); } });
    for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8 + (k === 2 ? 0.5 : 0), 6), ice); c.position.set((k - 2) * 0.35, 0.95 + (k === 2 ? 0.2 : 0), 0.1); B.head.add(c); } }
  if (kind === 'vulkan') { const fl = new THREE.MeshBasicMaterial({ color: '#ff8a1a', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6 + (k % 2) * 0.7, 10), fl); c.position.set(0, 3.5, -1.8 + k * 0.8); B.body.add(c); S.decorAnim.push({ o: c, type: 'sway', ph: k }); }
    for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 12), m.gold); h.position.set(sd * 0.85, 0.75, 0.3); h.rotation.z = -sd * 0.6; B.head.add(h); } }
  if (kind === 'emperor') { const cr = new THREE.Group(); cr.position.set(0, 0.95, 0.05); B.head.add(cr); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.45, 10, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffd23f', metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide, emissive: '#6a4a00' })); cr.add(band);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), band.material); p.scale.y = 2; p.position.set(Math.cos(a) * 0.9, 0.55, Math.sin(a) * 0.9); cr.add(p); const j = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glowMat(['#ff3a6a', '#7ff7ff', '#7cff6b'][i % 3])); j.position.set(Math.cos(a) * 0.93, 0.05, Math.sin(a) * 0.93); cr.add(j); }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 8, 64), glowMat('#ffd23f')); halo.position.set(0, 3.6, -2.4); B.body.add(halo); S.decorAnim.push({ o: halo, type: 'spinZ', speed: 0.6 }); for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), glowMat('#ffffff')); const a = i / 8 * Math.PI * 2; st.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0); halo.add(st); } }
}
function bossWaves(b) { const n = b.kind === 'beetle' ? 1 : b.kind === 'vulkan' ? 2 : Math.min(3, b.hits + 1); b.wq = []; for (let i = 0; i < n; i++) b.wq.push({ r: 2.5, d: i * 0.42, dir: 1, m: b.wv[i] }); if (b.kind === 'vulkan') b.wq.push({ r: b.R - 0.6, d: 0.6, dir: -1, m: b.wv[2] }); }
export const W = {
  island(x, y, z, r, style, o = {}) { const mesh = islandMesh(x, y, z, r, style, o.depth || 4); return solid({ type: 'cyl', x, y, z, r, h: 1.0, mesh, style, arena: o.arena }); },
  box(x, y, z, w, d, style, o = {}) {
    const h = o.h || 0.5; const mesh = boxMesh(x, y, z, w, d, style, h);
    const s = solid({ type: 'box', x, y, z, hx: w / 2, hz: d / 2, h: Math.max(h, 0.5), mesh, style, kind: o.crumble ? 'crumble' : 'static' });
    if (o.crumble) { s.ct = 0; s.home = mesh.position.clone(); s.fallV = 0; s.respawn = 0; const glint = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.7, d * 0.7), addMat(style === 'glass' ? '#ff9cf0' : '#9ffcff', 0.35)); glint.rotation.x = -Math.PI / 2; glint.position.y = h / 2 + 0.01; mesh.add(glint); }
    return s;
  },
  mover(x, y, z, w, d, style, o) {
    const mesh = boxMesh(x, y, z, w, d, style, 0.6); const arrows = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 24), addMat('#ffffff', 0.35)); arrows.rotation.x = -Math.PI / 2; arrows.position.y = 0.31; mesh.add(arrows);
    const s = solid({ type: 'box', x, y, z, hx: w / 2, hz: d / 2, h: 0.6, mesh, style, kind: 'mover', base: [x, y, z], path: o, on: !o.off, id: o.id, ph: o.phase || 0, tt: 0 });
    if (o.base === 'min') s.ph = -Math.PI / 2; S.movers.push(s); return s;
  },
  spinner(x, y, z, r, o) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const gear = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape(r + 0.35, r, 16), { depth: 0.6, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 6 }), M('gearmat', () => new THREE.MeshStandardMaterial({ color: '#f0a850', metalness: 0.3, roughness: 0.45 }))); gear.rotation.x = -Math.PI / 2; gear.position.y = -0.62; g.add(gear);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.05, r - 0.05, 0.1, 48), M('spintop', () => new THREE.MeshStandardMaterial({ map: rep(texOf('stone'), 2), color: '#ffe6b8', roughness: 0.6 }))); top.position.y = -0.05; g.add(top);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 0.3, 24), M('hubm', () => new THREE.MeshStandardMaterial({ color: '#3fd0ff', metalness: 0.5, roughness: 0.2, emissive: '#0a6a8a' }))); hub.position.y = 0.1; g.add(hub);
    shadowAll(g); add(g);
    return solid({ type: 'cyl', x, y, z, r: r + 0.2, h: 0.8, mesh: g, kind: 'spinner', speed: o.speed || 0.6 });
  },
  spring(x, y, z, o) {
    const g = new THREE.Group(); g.position.set(x, y, z); const kind = o.kind || 'pad'; let top = 0.6;
    if (kind === 'mushroom' || kind === 'flower') {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.7, 16), gloss('#fff4e0')); stem.position.y = 0.35; g.add(stem);
      const capCol = kind === 'flower' ? '#ff5ee8' : '#ff4f6a';
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), gloss(capCol, kind === 'flower' ? { emissive: '#a0158f', emissiveIntensity: 0.8 } : {})); cap.scale.set(1.15, 0.55, 1.15); cap.position.y = 0.7; g.add(cap); g.userData.cap = cap;
      const dm = glowMat(kind === 'flower' ? '#7ff7ff' : '#ffffff'); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const dot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), kind === 'flower' ? dm : gloss('#ffffff')); dot.position.set(Math.cos(a) * 0.7, 0.98, Math.sin(a) * 0.7); dot.scale.y = 0.5; cap.add(dot); dot.position.set(Math.cos(a) * 0.62, 0.62, Math.sin(a) * 0.62); }
      top = 1.25;
    } else {
      const m = model('spring', 1); m.scale.set(1.75, 1.0, 1.75); g.add(m); g.userData.cap = m;



      top = 0.9;
    }
    shadowAll(g); add(g);
    return solid({ type: 'cyl', x, y: y + top, z, r: 0.95, h: top, mesh: g, kind: 'spring', power: o.power || 22, squash: 0 });
  },
  coin(x, y, z) { S.coins.push({ x, y, z, alive: true, ph: Math.random() * 6, fly: 0 }); },
  coinLine(x1, y1, z1, x2, y2, z2, n) { const sw = n >= 3 && Math.abs(x2 - x1) < 0.4 ? 0.75 : 0; for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); W.coin(x1 + (x2 - x1) * t + Math.sin(i * 1.25 + 0.8) * sw, y1 + (y2 - y1) * t, z1 + (z2 - z1) * t); } },
  coinArc(x1, y1, z1, x2, y2, z2, n, hgt) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); W.coin(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * hgt, z1 + (z2 - z1) * t); } },
  coinRing(x, y, z, r, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; W.coin(x + Math.cos(a) * r, y, z + Math.sin(a) * r); } },
  crate(x, y, z, o = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const b = new THREE.Mesh(gmc('crate', () => new THREE.BoxGeometry(0.94, 0.94, 0.94)), crateMat()); b.position.y = 0.47; g.add(b);




    shadowAll(g); add(g);
    const s = solid({ type: 'box', x, y: y + 0.9, z, hx: 0.47, hz: 0.47, h: 0.9, mesh: g, kind: 'crate' });
    const c = { x, y, z, g, s, coins: o.coins || 5, alive: true, hp: 1, laser: 0 }; S.crates.push(c); return c;
  },
  chest(x, y, z, o = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(-x, 3);
    const wood = M('chestw', () => new THREE.MeshStandardMaterial({ color: '#b5652b', map: woodTex(), roughness: 0.6 })), gold = M('chestg', () => new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: 1, roughness: 0.25, emissive: '#5a3a00' }));
    const base = new THREE.Mesh(roundedBox(1.2, 0.7, 0.85, 0.08, 2), wood); base.position.y = 0.35; g.add(base);
    const lidG = new THREE.Group(); lidG.position.set(0, 0.7, -0.42); g.add(lidG);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 20, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.z = 0.42; lidG.add(lid);
    for (const xx of [-0.45, 0.45]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 6, 16, Math.PI), gold); band.rotation.y = Math.PI / 2; band.position.set(xx, 0, 0.42); lidG.add(band); }
    const lock = new THREE.Mesh(roundedBox(0.22, 0.26, 0.08, 0.04, 1), gold); lock.position.set(0, 0.62, 0.44); g.add(lock);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), addMat('#ffe36b', 0.0)); glow.position.y = 0.8; g.add(glow);
    shadowAll(g); add(g);
    const s = solid({ type: 'box', x, y: y + 0.75, z, hx: 0.6, hz: 0.45, h: 0.75, mesh: g, kind: 'static' });
    S.chests.push({ x, y, z, g, lidG, glow, coins: o.coins || 15, open: false, t: 0, s });
  },
  bot(x, y, z, o = {}) {
    const golden = !!o.golden;
    const b = makeBot({ accent: golden ? '#ffb800' : (o.color || '#ff7eb6'), eye: golden ? '#fff27a' : '#ffc94a', shell: golden ? '#ffd84a' : '#ffffff', scale: o.captain ? 0.85 : 0.62, jet: false });

    if (o.captain) wearHat(b, 'kaptein');
    b.root.position.set(x, y, z); b.root.rotation.y = Math.atan2(-x * 0.2, 1) + Math.PI * 0; b.setEye('sad'); add(b.root);
    const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(golden ? '★!' : tr('Hjelp!'), golden ? '#fff3b0' : '#ffffff', golden ? '#a06a00' : '#1d3b6b'), depthWrite: false })); bub.scale.set(1.3, 0.65, 1); bub.position.set(0, (o.captain ? 2.1 : 1.65), 0); b.root.add(bub);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 14, 16, 1, true), addMat(golden ? '#ffe36b' : '#7ff7ff', 0.12)); beam.position.y = 7; b.root.add(beam);
    const idx = golden || o.captain ? -1 : S.bots.filter(q => !q.golden && !q.captain).length;
    const m = { b, x, y, z, golden, captain: !!o.captain, idx, state: 'stuck', t: Math.random() * 5, bub, beam }; S.bots.push(m); return m;
  },
  piece(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(puzzleShape(), { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#7ff0ff', emissive: '#1aa8d0', emissiveIntensity: 1.1, metalness: 0.4, roughness: 0.2 })); m.scale.setScalar(0.7); m.position.z = -0.06; g.add(m);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#7ff0ff', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })); halo.scale.setScalar(2.2); g.add(halo);
    add(g); S.pieces.push({ x, y, z, g, alive: true });
  },
  enemy(type, x, y, z, o = {}) {
    const g = type === 'crab' ? makeCrab(o.color) : type === 'spiky' ? makeSpiky(o.color) : makeHoverbot(o.color);
    g.position.set(x, y, z); add(g);
    S.enemies.push({ type, g, x, y, z, baseY: y, a: o.a || [x, z], b: o.b || [x, z], t: Math.random(), dir: 1, alive: true, r: type === 'hover' ? 0.6 : 0.65, laser: 0, dieT: 0, stun: 0 });
  },
  ring(x, y, z, o) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const d = new V3(...o.dir).normalize(); g.quaternion.setFromUnitVectors(new V3(0, 0, 1), d);
    const t = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.16, 16, 48), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff9a00', emissiveIntensity: 1.4, metalness: 0.6, roughness: 0.2 })); g.add(t);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), addMat('#ffe9a0', 0.18)); g.add(inner);
    for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), glowMat('#ffffff')); const a = i / 8 * Math.PI * 2; st.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0.18); t.add(st); }
    add(g); S.rings.push({ x, y, z, d, power: o.power || 15, g, t, cd: 0, used: false });
  },
  boostPad(x, y, z, o) {
    const g = new THREE.Group(); g.position.set(x, y + 0.03, z); g.rotation.y = Math.atan2(o.dir[0], o.dir[2]);
    const base = new THREE.Mesh(roundedBox(2.6, 0.08, 2.6, 0.04, 1), gloss('#1a1240', { metalness: 0.5 })); g.add(base);
    const am = new THREE.MeshBasicMaterial({ color: '#40e8ff', transparent: true, toneMapped: false });
    const arrows = [];
    for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(-0.8, 0); s.lineTo(0, 0.55); s.lineTo(0.8, 0); s.lineTo(0.8, -0.25); s.lineTo(0, 0.3); s.lineTo(-0.8, -0.25); s.closePath(); const a = new THREE.Mesh(new THREE.ShapeGeometry(s), am.clone()); a.rotation.x = -Math.PI / 2; a.position.set(0, 0.06, 0.7 - i * 0.7); a.rotation.z = 0; a.scale.set(1, 1, 1); g.add(a); arrows.push(a); }
    g.children.forEach(c => { if (c !== base) c.rotation.set(-Math.PI / 2, 0, Math.PI); });
    add(g); S.pads.push({ x, y, z, d: new V3(...o.dir).normalize(), g, arrows, cd: 0 });
  },
  laser(x, y, z, o) {
    const g = new THREE.Group(); add(g);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 10, 1, true), M('laserbeam', () => new THREE.MeshBasicMaterial({ color: '#ff3b8a', toneMapped: false })));
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1, 12, 1, true), addMat('#ff5fa8', 0.35)); g.add(beam); g.add(glow);
    const post = new THREE.Group(); const pm = gloss('#2a2440', { metalness: 0.7 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.4, 16), pm); p1.position.y = 0.7; post.add(p1);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), glowMat('#ff3b8a')); lens.position.y = 1.4; post.add(lens);
    const posts = [];
    if (o.mode === 'rotate') { post.position.set(x, y - 0.75, z); add(post); posts.push(post); p1.scale.y = 0.55; p1.position.y = 0.38; lens.position.y = 0.75; }
    else { for (const s of [-1, 1]) { const pp = post.clone(); pp.scale.set(1, (y + o.amp + 0.8) / 1.4 * 1.0, 1); pp.position.set(x + s * (o.len / 2 + 0.2), y - o.amp - 0.6, z); add(pp); posts.push(pp); } }
    posts.forEach(p => shadowAll(p));
    S.lasers.push(Object.assign({ x, y, z, g, beam, glow, posts, ph: o.phase || 0, a: new V3(), b: new V3() }, o));
  },
  crackWall(x, y, z, w, h) {
    const m = new THREE.Mesh(roundedBox(w, h, 0.6, 0.12, 2), M('crackm', () => new THREE.MeshStandardMaterial({ map: crackTex(), roughness: 0.8, emissive: '#3a2000', emissiveIntensity: 0.3 }))); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; add(m);
    const s = solid({ type: 'box', x, y: y + h, z, hx: w / 2, hz: 0.32, h: h, mesh: m, kind: 'wall' });
    S.walls.push({ x, y, z, w, h, m, s, alive: true });
  },
  switchBox(x, y, z, id) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const base = new THREE.Mesh(roundedBox(0.9, 1.1, 0.9, 0.12, 2), gloss('#2c3550', { metalness: 0.5 })); base.position.y = 0.55; g.add(base);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), new THREE.MeshStandardMaterial({ color: '#ff3b5c', emissive: '#ff1030', emissiveIntensity: 1.2 })); btn.position.y = 1.15; btn.scale.y = 0.6; g.add(btn);
    const wire = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.05, 6, 24, Math.PI * 0.8), gloss('#ffd23f')); wire.rotation.set(0, 0, 0); wire.position.set(1.6, 0.2, 0); g.add(wire);
    shadowAll(g); add(g); solid({ type: 'box', x, y: y + 1.0, z, hx: 0.45, hz: 0.45, h: 1.0, mesh: g });
    S.switches.push({ x, y, z, g, btn, id, on: false });
  },
  pylon(x, y, z, id) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2.2, 12), gloss('#2a2a44', { metalness: 0.6 })); pole.position.y = 1.1; g.add(pole);
    const mag = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 12, 24, Math.PI), gloss('#ff3b5c')); mag.position.y = 2.6; mag.rotation.z = Math.PI; g.add(mag);
    for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.25, 12), gloss('#e8eef8', { metalness: 1 })); tip.position.set(s * 0.42, 2.58 + 0.1, 0); g.add(tip); }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), glowMat('#7ff7ff')); orb.position.y = 2.25; g.add(orb);
    shadowAll(g); add(g); S.pylons.push({ x, y, z, g, orb, id, on: false });
  },
  magnetBox(x, y, z, w, d, id) {
    const m = boxMesh(x, y, z, w, d, 'neon', 0.45); const ghost = M('ghostm', () => new THREE.MeshBasicMaterial({ color: '#7ff7ff', transparent: true, opacity: 0.22, wireframe: true, toneMapped: false })); m.userData.real = m.material; m.material = ghost; m.castShadow = false;
    const s = solid({ type: 'box', x, y, z, hx: w / 2, hz: d / 2, h: 0.5, mesh: m, active: false });
    S.magnets.push({ s, m, id, on: false, t: 0, home: m.position.clone() });
  },
  goal(x, y, z, hidden) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const ring = model('goal', 4.5); ring.material = modelMat('goal'); g.add(ring);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.9, 40), addMat('#ffd86b', 0.45)); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.05; g.add(pad);

    const portal = new THREE.Mesh(new THREE.CircleGeometry(1.36, 48), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); portal.position.y = 2.15; g.add(portal);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 30, 24, 1, true), addMat('#ffe6a0', 0.16)); col.position.y = 15; g.add(col);
    const star = new THREE.Mesh(coinGeo, coinMat); star.scale.setScalar(1.3); star.position.y = 5.1; g.add(star);
    g.rotation.y = Math.atan2(-x, 2);
    shadowAll(g); add(g); if (hidden) g.visible = false;
    S.goal = { x, y, z, g, ring, portal, star, active: !hidden };
  },
  // Velkomst-port: gå gjennom buen og få gnist-jubel (første belønning i bane 1)
  gate(x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); g.add(model('goal', 4)); add(g); S.gates.push({ x, y, z, g, done: false }); },
  setRoute(r) { S.route = r; },
  setLayout(l) { S.layout = l; },
  // Sjekkpunkt-flagg: fyller hjerter og flytter gjenoppstartspunktet
  checkpoint(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    g.add(model('beacon', 2.5));

    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42).translate(0.42, 0, 0), new THREE.MeshStandardMaterial({ color: '#9aa6c8', side: THREE.DoubleSide, roughness: 0.5, emissive: '#000000' })); flag.position.y = 1.3; g.add(flag);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), glowMat('#ffb84a')); orb.position.y = 2.85; g.add(orb);
    shadowAll(g); add(g); S.checkpoints.push({ x, y, z, g, flag, orb, on: false, ph: x + z });
  },
  // Stort landemerke (vindmølle, fyrtårn, radar, vindhjul, parabol) som synlig siktepunkt på tvers av den åpne banen
  bigMark(x, y, z, style, s = 2.3) {
    const lm = landmark(biomeOf(style, S.def.galaxy ?? 0), Math.round(Math.abs(x * 7 + z))); lm.g.scale.setScalar(s); lm.g.position.set(x, y, z); lm.g.rotation.y = Math.atan2(-x, 6);
    lm.g.userData.noCull = true; add(lm.g); for (const a of lm.anims) S.decorAnim.push(a); solid({ type: 'cyl', x, y: y + 2.0 * s, z, r: 0.42 * s, h: 2.0 * s, mesh: null }); S.marks = (S.marks || 0) + 1;
  },
  // Blinkbane-oppsett (plasseres etter at kastesystemet er nullstilt i enrichLevel)
  rangeTarget(x, y, z, yaw) { S.pendThrow.push(['t', x, y, z, yaw]); },
  rangeStack(x, y, z, style) { S.pendThrow.push(['s', x, y, z, style]); },
  rangeItem(x, y, z, style) { S.pendThrow.push(['o', x, y, z, style]); },
  toast(x, y, z, r, key, o = {}) { S.toasts.push({ x, y, z, r, key, done: false, auto: o.auto }); },
  boss(x, y, z, R, o = {}) {
    const kind = o.kind || 'beetle', BK = BOSSK[kind];
    const B = makeBeetle(); B.g.scale.setScalar(kind === 'emperor' ? 0.95 : 0.85); B.g.position.set(x, y, z); B.g.rotation.y = 0; bossStyle(B, kind); add(B.g);
    const wv = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 8, 64), new THREE.MeshBasicMaterial({ color: i === 2 && kind === 'vulkan' ? '#ff3a1a' : BK.wave, transparent: true, opacity: 0.9, toneMapped: false })); m.rotation.x = Math.PI / 2; m.visible = false; add(m); return m; }); const wave = wv[0];
    let beam = null; if (kind === 'emperor') { beam = new THREE.Group(); beam.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.16, 0.16), glowMat('#fff6c0'))); beam.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.5), addMat('#ffd23f', 0.45))); beam.visible = false; add(beam); }
    const s = solid({ type: 'cyl', x, y: y + 2.9, z, r: 2.2, h: 2.9, mesh: B.g, kind: 'boss' });
    const dizzy = new THREE.Group(); for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), glowMat('#ffe36b')); st.position.set(Math.cos(i * 1.57) * 0.9, 0, Math.sin(i * 1.57) * 0.9); dizzy.add(st); } dizzy.visible = false; add(dizzy);
    S.boss = { B, kind, name: BK.name, cap: BK.cap, capCol: BK.capCol, x, y, z, cx: x, cz: z + 2, R, yaw: Math.PI, state: 'sleep', t: 0, hits: 0, s, wave, wv, wq: [], waveR: 0, waveOn: false, laser: 0, dizzy, lower: 0, flash: 0, beam, beamA: 0 };
  },
};


// ---------- Pynt ----------
Object.assign(W, {
  palm(x, y, z, s = 1) {
    const g = buildPalm(s, Math.abs(Math.round(x * 7 + z * 3)) % 10); g.position.set(x, y, z); g.rotation.y = (x * 7 + z) % 6;
    shadowAll(g, false); add(g); S.decorAnim.push({ o: g.userData.crown, type: 'sway', ph: x + z });
    solid({ type: 'cyl', x, y: y + 3.6 * s, z, r: 0.25 * s, h: 3.6 * s, mesh: g });
  },
  rock(x, y, z, s = 1) { const green = biomeOf('grass', S.def.galaxy ?? 0) === 'tropic', v = Math.floor(Math.abs(x * 7 + z * 3)) % 3; const m = new THREE.Mesh(boulderGeo(v, green ? '#5fa336' : '#f4eadc'), M('rockm', () => new THREE.MeshStandardMaterial({ map: texOf('rock'), color: '#f0dcc6', vertexColors: true, roughness: 0.88 }))); m.scale.setScalar(s); m.position.set(x, y + s * 0.42, z); m.rotation.set(0, x * 2 + z, 0); m.castShadow = m.receiveShadow = true; add(m); },
  flowers(cx, y, cz, R, n) { const r = rng(Math.floor(cx * 31 + cz * 17 + n)); for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; S.flowers.push([cx + Math.cos(a) * d, y, cz + Math.sin(a) * d, r()]); } },
  mushroomDeco(x, y, z, s, c) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); const m = model('shroom', 1.7); m.rotation.y = Math.sin(x * 1.7 + z * 0.9) * 0.35; g.add(m); add(g); S.shrooms.push({ g, x, y, z, s, r: 1.1 * s + 0.5, h: 1.2 * s, cd: 0, sq: 0, note: S.shrooms.length * 2, cols: [c, '#ffffff'] }); },
  posts(x, y, z, w, d) { const pm = M('postm', () => new THREE.MeshStandardMaterial({ color: '#8a5a32', map: woodTex(), roughness: 0.8 })); for (let k = -d / 2 + 1; k <= d / 2 - 1; k += 3.2) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.4, 10), pm); p.position.set(x + s * (w / 2 + 0.05), y - 1.6, z + k); p.castShadow = true; add(p); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), pm); cap.position.set(p.position.x, y + 0.6, p.position.z); add(cap); }
    const rope = M('rope', () => new THREE.MeshStandardMaterial({ color: '#f1d9a6', roughness: 0.9 })); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, d - 2, 6), rope); r.rotation.x = Math.PI / 2; r.position.set(x + s * (w / 2 + 0.05), y + 0.45, z); add(r); } },
  rails(x, y, z, w, d, c = '#ffd23f') { const m = c === '#ffd23f' ? M('railb', () => new THREE.MeshStandardMaterial({ color: '#f0b04a', metalness: 0.4, roughness: 0.35 })) : glowMat(c); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, d - 0.6, 8), m); r.rotation.x = Math.PI / 2; r.position.set(x + s * (w / 2 - 0.1), y + 0.55, z); add(r); for (let k = -d / 2 + 0.5; k <= d / 2 - 0.5; k += 2.4) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6), m); p.position.set(x + s * (w / 2 - 0.1), y + 0.27, z + k); add(p); } } },
  gearDeco(x, y, z, r, axis, speed) { const g = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape(r + 0.4, r, 12 + Math.round(r * 2)), { depth: 0.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 6 }), M('geardeco', () => new THREE.MeshStandardMaterial({ color: '#f0a850', metalness: 0.3, roughness: 0.45 }))); g.position.set(x, y, z); if (axis === 'x') g.rotation.y = Math.PI / 2; g.castShadow = true; add(g); S.decorAnim.push({ o: g, type: 'spinZ', speed }); },
  pipe(x, y, z, l) { const m = M('pipem', () => new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 0.9, roughness: 0.3 })); const p = new THREE.Mesh(new THREE.TorusGeometry(l / 2, 0.18, 10, 24, Math.PI), m); p.position.set(x, y, z); p.castShadow = true; add(p); },
  lamp(x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.2, 8), gloss('#2c3550', { metalness: 0.7 })); p.position.y = 1.1; g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), glowMat('#fff0b0')); b.position.y = 2.35; g.add(b); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#ffe08a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 })); h.scale.setScalar(1.8); h.position.y = 2.35; g.add(h); shadowAll(g); add(g); },
  balloon(x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); const b = new THREE.Mesh(new THREE.SphereGeometry(2, 24, 18), gloss('#ff6b8a')); b.scale.y = 1.2; g.add(b); for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(new THREE.SphereGeometry(2.02, 4, 18, i * Math.PI / 3, 0.25), gloss('#ffe36b')); st.scale.y = 1.2; g.add(st); } const bk = new THREE.Mesh(roundedBox(1, 0.8, 1, 0.12, 2), M('cratem2', () => new THREE.MeshStandardMaterial({ map: woodTex() }))); bk.position.y = -3.4; g.add(bk); add(g); S.decorAnim.push({ o: g, type: 'bob', ph: x, base: y, bx: x }); },
  crystal(x, y, z, s, c) { const g = new THREE.Group(); g.position.set(x, y, z); const m = M('crysm' + c, () => { const q = modelMat('crystal').clone(); q.color.set(c).lerp(new THREE.Color('#ffffff'), 0.45); q.emissive.set(c).lerp(new THREE.Color('#ffffff'), 0.35); return q; }); const k = model('crystal', 1.75 * s, { material: m }); k.rotation.y = x * 3 + z; g.add(k); if ((S.plights = (S.plights || 0) + 1) <= 3) { const l = new THREE.PointLight(c, 6, 7, 2); l.position.y = 1.2 * s; g.add(l); } add(g); },
  fern(x, y, z, s) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); const m = M('fern', () => new THREE.MeshStandardMaterial({ color: '#0fd08a', side: THREE.DoubleSide, roughness: 0.7, emissive: '#05302a' })); for (let i = 0; i < 6; i++) { const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.quadraticCurveTo(0.35, 0.6, 0, 1.6); shp.quadraticCurveTo(-0.35, 0.6, 0, 0); const leaf = new THREE.Mesh(new THREE.ShapeGeometry(shp, 6), m); leaf.rotation.y = i / 6 * Math.PI * 2; leaf.rotation.x = -0.5; g.add(leaf); } shadowAll(g, false); add(g); },
  glowShroom(x, y, z, s) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.5 + i * 0.25, 8), gloss('#d8f8ff')); st.position.set(i * 0.3 - 0.3, 0.25 + i * 0.12, (i % 2) * 0.25); g.add(st); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), glowMat(i % 2 ? '#ff7cf0' : '#7ff7ff')); cap.position.set(st.position.x, 0.5 + i * 0.25 + 0.0, st.position.z); cap.scale.y = 0.6; g.add(cap); } add(g); S.shrooms.push({ g, x, y, z, s, r: 0.9 * s + 0.6, h: 0.9 * s, cd: 0, sq: 0, note: S.shrooms.length * 2 + 1, cols: ['#ff7cf0', '#7ff7ff'] }); },
  ruinArch(x, y, z, s) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); const m = M('ruinm', () => new THREE.MeshStandardMaterial({ map: texOf('rock'), color: '#b8d0cc', roughness: 0.9 })); for (const sx of [-1, 1]) { const p = new THREE.Mesh(roundedBox(0.7, 3.2, 0.7, 0.1, 2), m); p.position.set(sx * 1.8, 1.6, 0); g.add(p); } const top = new THREE.Mesh(roundedBox(4.6, 0.6, 0.9, 0.12, 2), m); top.position.y = 3.4; g.add(top); const rune = new THREE.Mesh(new THREE.CircleGeometry(0.3, 6), glowMat('#3ff7e0')); rune.position.set(0, 3.4, 0.46); g.add(rune); shadowAll(g); add(g); for (const sx of [-1, 1]) solid({ type: 'box', x: x + sx * 1.8 * s, y: y + 3.2 * s, z, hx: 0.35 * s, hz: 0.35 * s, h: 3.2 * s, mesh: g }); },
  neonPillar(x, y, z, c, s = 1.6) { const g = new THREE.Group(); g.position.set(x, y, z); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.6 * s, 6), gloss('#2a1a50', { metalness: 0.7 })); p.position.y = 1.3 * s; g.add(p); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 6), glowMat(c)); r.rotation.x = Math.PI / 2; r.position.y = (0.6 + i * 0.8) * s; g.add(r); } const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), glowMat(c)); orb.position.y = 2.9 * s; g.add(orb); S.decorAnim.push({ o: orb, type: 'spinY', speed: 1.5 }); shadowAll(g, false); add(g); solid({ type: 'cyl', x, y: y + 2.6 * s, z, r: 0.36, h: 2.6 * s, mesh: g }); },
  decorIsland(x, y, z, r) { const s = W.island(x, y, z, r, 'grass', { depth: 5 }); W.palm(x - r * 0.3, y, z + r * 0.2, 1.3); W.palm(x + r * 0.35, y, z - r * 0.25, 1.1); W.rock(x, y, z + r * 0.5, 1); W.flowers(x, y, z, r * 0.8, 10); },
  jungleBackdrop() { const r = rng(77); const trunk = M('jtrunk', () => new THREE.MeshStandardMaterial({ vertexColors: true, map: texOf('wood'), roughness: 0.92 })), can = M('jcan', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })), vine = M('jvine', () => new THREE.MeshStandardMaterial({ color: '#3f9a58', roughness: 0.85 }));
    // Avsmalnende stammer med rotføtter, mose og løvkroner i klynger. Fargene går mot tåka med avstanden.
    const tint = (g, lo, hi, hz) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(lo), b = new THREE.Color(hi), q = new THREE.Color(); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; for (let i = 0; i < p.count; i++) { q.copy(a).lerp(b, Math.pow((p.getY(i) - y0) / (y1 - y0), 0.8)).lerp(HZ, hz); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }, HZ = new THREE.Color('#8fc8c4'), all = new THREE.Group();
    for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1; const dx = 30 + r() * 25, x = side * dx, z = 10 - i * 7.5, h = 18 + r() * 14, hz = Math.min(0.42, (dx - 28) / 70), ph = r() * 6, w = 1.05 + r() * 0.35, bend = (r() - 0.5) * 4;
      const g = new THREE.CylinderGeometry(1, 1, h, 20, 14); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const f = p.getY(k) / h + 0.5, a = Math.atan2(p.getZ(k), p.getX(k)); const root = Math.exp(-f * 11), rad = w * (0.62 + 0.38 * (1 - f)) * (1 + root * (1.0 + 0.7 * Math.max(0, Math.cos(a * 5 + ph)))) * (1 + Math.sin(a * 3 + f * 9 + ph) * 0.045); p.setXYZ(k, Math.cos(a) * rad + bend * f * f, p.getY(k), Math.sin(a) * rad); } g.computeVertexNormals();
      const t = new THREE.Mesh(tint(g, '#4f6a48', '#9a7350', hz), trunk); t.position.set(x, -2 + h / 2, z); t.receiveShadow = true; all.add(t);
      const cx = x + bend, cy = h - 3;
      for (let k = 0; k < 6; k++) { const s = (k === 0 ? 5.2 : 2.8 + r() * 1.8), a = k / 5 * 6.28 + ph, d = k === 0 ? 0 : 4.2; const cg = new THREE.IcosahedronGeometry(s, 6), q = cg.attributes.position; for (let m = 0; m < q.count; m++) { const X = q.getX(m), Y = q.getY(m), Z = q.getZ(m), n = 1 + (Math.sin(X * 1.7 + ph) * Math.sin(Y * 1.9 + k) * Math.sin(Z * 1.6)) * 0.16; q.setXYZ(m, X * n, Y * n * 0.66, Z * n); } cg.deleteAttribute('uv'); cg.computeVertexNormals(); const nn = cg.attributes.normal; for (let m = 0; m < q.count; m++) { const l = Math.hypot(q.getX(m), q.getY(m) * 1.6, q.getZ(m)) || 1; nn.setXYZ(m, nn.getX(m) * 0.3 + q.getX(m) / l * 0.7, nn.getY(m) * 0.3 + q.getY(m) * 1.6 / l * 0.7, nn.getZ(m) * 0.3 + q.getZ(m) / l * 0.7); }
        const c = new THREE.Mesh(tint(cg, '#1f6a52', k % 2 ? '#62b84a' : '#46a65a', hz), can); c.position.set(cx + Math.cos(a) * d, cy + (k === 0 ? 2 : r() * 1.6 - 0.6), z + Math.sin(a) * d); all.add(c); }
      for (let k = 0; k < 3; k++) { const vh = 4 + r() * 6, a = r() * 6.28; const v = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.03, vh, 5), vine); v.position.set(cx + Math.cos(a) * 3.4, cy - vh / 2, z + Math.sin(a) * 3.4); all.add(v); }
      if (i % 3 === 0) W.crystal(x * 0.8, -2, z, 2.5, i % 2 ? '#ff5ee8' : '#3ff7e0'); } add(all); },
  neonBackdrop() { const r = rng(55); const m = M('ntower', () => new THREE.MeshStandardMaterial({ color: '#241449', metalness: 0.6, roughness: 0.4 }));
    for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1; const x = side * (34 + r() * 30), z = 10 - i * 9, h = 20 + r() * 30; const t = new THREE.Mesh(new THREE.CylinderGeometry(2 + r() * 2, 3 + r() * 2, h, 6), m); t.position.set(x, -8 + h / 2, z); add(t); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(3 + r(), 0.12, 6, 6), glowMat(k % 2 ? '#ff4fd8' : '#40e8ff')); b.rotation.x = Math.PI / 2; b.position.set(x, -8 + h * (0.3 + k * 0.18), z); add(b); } const tip = new THREE.Mesh(new THREE.ConeGeometry(2.5, 6, 6), m); tip.position.set(x, -8 + h + 3, z); add(tip); }
    const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 20), new THREE.MeshBasicMaterial({ color: '#ffd6f2', fog: false, toneMapped: false })); moon.position.set(-80, 70, -260); add(moon); },
});

installProps(W, { add, M, gloss, glowMat, addMat, shadowAll, S });
// ---------- Partikler ----------
const PN = 900; let pts, pPos, pCol, pSize, pAlpha, pVel, pLife, pMax, pGrav, pIdx = 0;
const CN = 260; let conf, cPos, cVel, cRot, cRV, cLife, cIdx = 0; const dummy = new THREE.Object3D();

// ---------- Leketøy, kabler, popups, ringer, splinter, haptikk ----------
export function buzz(p) { try { if (isTouch && navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
const popTexCache = {};
function popTex(text, col) {
  const k = text + col; if (popTexCache[k]) return popTexCache[k];
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.font = '700 76px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 16; g.strokeStyle = 'rgba(24,14,70,0.92)'; g.strokeText(text, 256, 68); g.fillStyle = col; g.fillText(text, 256, 68);
  g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 30, 0, 100); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; popTexCache[k] = t; return t;
}
export function popup(text, x, y, z, col = '#ffe36b', scale = 1) {
  if (!scene) return; let p = S.popups.find(q => q.life <= 0);
  if (!p) { if (S.popups.length >= 7) p = S.popups.reduce((a, b) => a.life < b.life ? a : b); else { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); sp.renderOrder = 20; scene.add(sp); p = { sp, life: 0 }; S.popups.push(p); } }
  p.sp.material.map = popTex(text, col); p.sp.material.needsUpdate = true; p.x = x; p.y = y; p.z = z; p.life = 1; p.s = scale; p.sp.visible = true; S.lastPopup = text; S.popupLog.push(text); if (S.popupLog.length > 30) S.popupLog.shift();
}
function ringFx(x, y, z, col, size = 1, life = 0.6, grow = 2.5) {
  let r = S.rfx.find(q => q.life <= 0);
  if (!r) { if (S.rfx.length >= 24) return; const m = new THREE.Mesh(S.ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; scene.add(m); r = { m, life: 0 }; S.rfx.push(r); }
  r.m.material.color.set(col); r.m.position.set(x, y, z); r.life = 1; r.max = life; r.size = size; r.grow = grow; r.m.visible = true; r.m.scale.setScalar(size);
}
function splinters(x, y, z, n = 14) {
  const SP = S.spl; if (!SP) return;
  for (let k = 0; k < n; k++) { const i = SP.idx = (SP.idx + 1) % SP.N; const a = Math.random() * Math.PI * 2, sp = 2.5 + Math.random() * 4; SP.p[i * 3] = x + (Math.random() - 0.5) * 0.5; SP.p[i * 3 + 1] = y + Math.random() * 0.5; SP.p[i * 3 + 2] = z + (Math.random() - 0.5) * 0.5; SP.v[i * 3] = Math.cos(a) * sp; SP.v[i * 3 + 1] = 4 + Math.random() * 5; SP.v[i * 3 + 2] = Math.sin(a) * sp; for (let j = 0; j < 3; j++) { SP.r[i * 3 + j] = Math.random() * 6; SP.rv[i * 3 + j] = (Math.random() - 0.5) * 18; } SP.l[i] = 1.1 + Math.random() * 0.4; SP.gy[i] = groundBelow(x, y + 0.5, z); }
}
function updateSplinters(dt) {
  const SP = S.spl; if (!SP) return; let any = false;
  for (let i = 0; i < SP.N; i++) { if (SP.l[i] <= 0) continue; any = true; SP.l[i] -= dt; SP.v[i * 3 + 1] -= 20 * dt; for (let j = 0; j < 3; j++) { SP.p[i * 3 + j] += SP.v[i * 3 + j] * dt; SP.r[i * 3 + j] += SP.rv[i * 3 + j] * dt; }
    if (SP.p[i * 3 + 1] < SP.gy[i] + 0.05 && SP.v[i * 3 + 1] < 0) { SP.p[i * 3 + 1] = SP.gy[i] + 0.05; SP.v[i * 3 + 1] *= -0.35; SP.v[i * 3] *= 0.6; SP.v[i * 3 + 2] *= 0.6; for (let j = 0; j < 3; j++) SP.rv[i * 3 + j] *= 0.5; }
    dummy.position.set(SP.p[i * 3], SP.p[i * 3 + 1], SP.p[i * 3 + 2]); dummy.rotation.set(SP.r[i * 3], SP.r[i * 3 + 1], SP.r[i * 3 + 2]); dummy.scale.setScalar(Math.max(0, Math.min(1, SP.l[i] * 2.5))); dummy.updateMatrix(); SP.mesh.setMatrixAt(i, dummy.matrix); }
  if (any || SP.dirty) { SP.mesh.instanceMatrix.needsUpdate = true; SP.dirty = any; }
}
function initJuice() {
  S.ringGeo = new THREE.RingGeometry(0.8, 1, 40);
  const N = 56; const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.08, 0.32), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.8 }), N); mesh.castShadow = true; mesh.frustumCulled = false;
  for (let i = 0; i < N; i++) { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
  scene.add(mesh); S.spl = { mesh, N, idx: 0, p: new Float32Array(N * 3), v: new Float32Array(N * 3), r: new Float32Array(N * 3), rv: new Float32Array(N * 3), l: new Float32Array(N), gy: new Float32Array(N), dirty: true };
}
const TOY = {
  ball: { cols: ['#ff7cf0', '#ffd23f', '#3fd0ff'], note: 0 }, orb: { cols: ['#ffd23f', '#ffffff', '#ff9a2e'], note: 2 },
  spore: { cols: ['#7ff7ff', '#ff7cf0', '#ffffff'], note: 4 }, holo: { cols: ['#40e8ff', '#ff4fd8', '#ffffff'], note: 1 },
  pearl: { cols: ['#ffffff', '#ffd9e8', '#7ff7ff'], note: 3 }, snowball: { cols: ['#ffffff', '#bfefff', '#7ff0ff'], note: 5 }, magma: { cols: ['#ff7a1a', '#ffd23f', '#ffffff'], note: 0 }, gummy: { cols: ['#ff3a6a', '#ffd23f', '#7cff6b'], note: 2 }, moon: { cols: ['#ffd23f', '#c9b8ff', '#ffffff'], note: 6 },
};
let ballTex = null;
function beachTex() { if (ballTex) return ballTex; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); const cols = ['#ff3b5c', '#ffffff', '#1e8bff', '#ffd21f', '#ffffff', '#1fc23a']; cols.forEach((cl, i) => { g.fillStyle = cl; g.fillRect(i * 256 / 6, 0, 256 / 6 + 1, 128); }); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 118, 256, 10); ballTex = new THREE.CanvasTexture(c); ballTex.colorSpace = THREE.SRGBColorSpace; return ballTex; }
function toyHit(t, punched) {
  if (t.cd > 0) return false; t.cd = 0.22; S.stats.kicks++; const P = S.P; const info = TOY[t.kind];
  if (punched) { const dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz) || 1; t.vx = dx / d * 11; t.vz = dz / d * 11; t.vy = 7; }
  sfx.toy(info.note + (t.hits++ % 5)); emit(t.x, t.y, t.z, { n: punched ? 22 : 10, color: info.cols, speed: punched ? 6 : 3.5, size: 0.42, life: 0.6 }); t.sq = 1;
  if (punched) { ringFx(t.x, t.y, t.z, info.cols[0], 0.4, 0.4, 2.5); buzz(10); }
  progress(); return true;
}
function pullCable(c) {
  if (c.pulled) return; const P = S.P; c.pulled = true; c.t = 0; S.stats.cables++; sfx.zip(); hooks.shake && hooks.shake(0.14); buzz([15, 30, 15]);
  if (P.hp < MAX_HP) { P.hp++; updateHud(); popup('+1 ♥', c.x, c.y + 2.6, c.z, '#ff6a8a', 0.8); }
  c.fT = 0.22;
  popup(tr('HEMMELIG!'), c.x, c.y + 3.2, c.z, '#ffe36b', 1); progress();
}
Object.assign(W, {
  toy(x, y, z, kind) {
    const R = 0.5; let m;
    if (kind === 'ball') m = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 18), new THREE.MeshPhysicalMaterial({ map: beachTex(), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
    else if (kind === 'orb') { m = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 18), gloss('#ffb81f', { metalness: 0.85, roughness: 0.2 })); const band = new THREE.Mesh(new THREE.TorusGeometry(R * 1.01, 0.05, 8, 36), glowMat('#40e8ff')); m.add(band); const band2 = band.clone(); band2.rotation.y = Math.PI / 2; m.add(band2); }
    else if (kind === 'spore') { m = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 1), new THREE.MeshPhysicalMaterial({ color: '#ff5ee8', emissive: '#c01aa8', emissiveIntensity: 0.9, roughness: 0.1, clearcoat: 1, flatShading: true })); const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.55, 14, 10), glowMat('#7ff7ff')); m.add(core); }
    else if (W.toyMesh && W.toyMesh[kind]) m = W.toyMesh[kind](R);
    else { m = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#2a0a6a', emissive: '#7a1aff', emissiveIntensity: 0.6, roughness: 0.1, clearcoat: 1 })); const w = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 1.04, 1), new THREE.MeshBasicMaterial({ color: '#40e8ff', wireframe: true, toneMapped: false })); m.add(w); }
    m.castShadow = true; m.position.set(x, y + R, z); add(m);
    S.toys.push({ m, x, y: y + R, z, vx: 0, vy: 0, vz: 0, r: R, home: [x, y + R, z], kind, cd: 0, hits: 0, sq: 0, pop: 1 });
  },
  cable(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.12, 20), gloss('#3a2a60', { metalness: 0.6 })); base.position.y = 0.06; g.add(base);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 28), glowMat('#ffe36b')); glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 0.13; g.add(glowRing);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10), gloss('#ffc23a', { metalness: 0.7, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.4 })); cable.position.y = 0.38; cable.scale.y = 0.5; g.add(cable);
    const handle = new THREE.Group(); handle.position.y = 0.72; g.add(handle);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 12, 28), gloss('#ffd23f', { metalness: 0.9, roughness: 0.15, emissive: '#a06a00', emissiveIntensity: 0.5 })); ring.position.y = 0.18; handle.add(ring);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#ffe36b', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 })); halo.scale.setScalar(1.3); halo.position.y = 0.18; handle.add(halo);
    shadowAll(g, false); add(g); S.cables.push({ g, x, y, z, cable, handle, halo, pulled: false, t: 0 });
  },
  birds(cx, cy, cz, R, n) {
    const m = M('birdm', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide })), tip = M('birdt', () => new THREE.MeshStandardMaterial({ color: '#ffb02e', roughness: 0.6 }));
    for (let i = 0; i < n; i++) { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 4, 8), m); body.rotation.x = Math.PI / 2; g.add(body); const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 8), tip); beak.rotation.x = Math.PI / 2; beak.position.z = 0.45; g.add(beak); const wings = []; for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.position.x = s * 0.1; const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.32), m); w.rotation.x = -Math.PI / 2; w.position.x = s * 0.45; wg.add(w); g.add(wg); wings.push(wg); } add(g); S.decorAnim.push({ o: g, type: 'bird', cx, cy: cy + (i % 3) * 1.5, cz, R: R * (0.7 + (i % 3) * 0.2), sp: 0.18 + (i % 2) * 0.06, ph: i * 1.3, wings }); }
  },
  butterflies(cx, cy, cz, R, n) {
    const cols = ['#ff5fa8', '#ffd23f', '#3fd0ff', '#a18bff', '#ff9a2e'];
    for (let i = 0; i < n; i++) { const g = new THREE.Group(); const wings = []; const mat = new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }); for (const s of [-1, 1]) { const wg = new THREE.Group(); const w = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10), mat); w.scale.set(1, 1.3, 1); w.rotation.x = -Math.PI / 2; w.position.x = s * 0.15; wg.add(w); g.add(wg); wings.push(wg); } add(g); S.decorAnim.push({ o: g, type: 'fly', cx, cy, cz, R, ph: i * 2.1, sp: 0.35 + (i % 3) * 0.12, wings }); }
  },
  steam(x, y, z) { S.emitters.push({ x, y, z, t: Math.random() }); },
  eqRing(cx, y, cz, R, n, cols) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 1, 0.32), new THREE.MeshBasicMaterial({ toneMapped: false }), n); mesh.frustumCulled = false; const c = new THREE.Color();
    for (let i = 0; i < n; i++) mesh.setColorAt(i, c.set(cols ? cols[i % 2] : (i % 2 ? '#ff4fd8' : '#40e8ff'))); add(mesh); S.eq = { mesh, cx, y, cz, R, n, hot: false, cols };
  },
});
function updateJuice(dt, P) {
  const t = S.t;
  // popups
  for (const p of S.popups) { if (p.life <= 0) continue; p.life -= dt / 0.95; const k = 1 - p.life; const pop = k < 0.14 ? k / 0.14 * 1.25 : 1.25 - Math.min(0.25, (k - 0.14) * 1.4); p.sp.position.set(p.x, p.y + k * 1.3, p.z); p.sp.scale.set(2.3 * pop * p.s, 0.575 * pop * p.s, 1); p.sp.material.opacity = Math.min(1, p.life * 3); if (p.life <= 0) p.sp.visible = false; }
  for (const r of S.rfx) { if (r.life <= 0) continue; r.life -= dt / r.max; r.m.scale.setScalar(r.size * (1 + (1 - r.life) * r.grow)); r.m.material.opacity = Math.max(0, r.life) * 0.85; if (r.life <= 0) r.m.visible = false; }
  updateSplinters(dt);
  // leker
  for (const o of S.toys) {
    o.cd -= dt; const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz);
    if (d < o.r + 0.48 && P.y < o.y + o.r && P.y + 1.3 > o.y - o.r) { const sp = Math.hypot(P.vx, P.vz), nx = dx / (d || 1), nz = dz / (d || 1); const push = Math.max(3.5, sp * 1.35); if (o.vx * nx + o.vz * nz < push) { o.vx = nx * push; o.vz = nz * push; o.vy = Math.max(o.vy, 2.5 + sp * 0.4); } o.x = P.x + nx * (o.r + 0.5); o.z = P.z + nz * (o.r + 0.5); toyHit(o, false); }
    o.vy -= 22 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
    const gy = groundBelow(o.x, o.y - o.r + 0.45, o.z);
    if (o.y - o.r < gy && o.y - o.r > gy - 0.9 && gy > S.def.env.sea.y + 0.01) { o.y = gy + o.r; if (o.vy < -3) { o.vy = -o.vy * 0.55; o.sq = Math.min(1, o.sq + 0.6); if (o.vy > 3) sfx.bonk(); } else o.vy = 0; const fr = Math.exp(-dt * 1.4); o.vx *= fr; o.vz *= fr; }
    if (o.y < S.def.env.sea.y - 1) { if (!S.def.env.sea.cloud) emit(o.x, S.def.env.sea.y + 0.2, o.z, { n: 16, color: ['#ffffff', S.def.env.sea.shallow], speed: 3, up: 4, size: 0.4 }); [o.x, o.y, o.z] = o.home; o.vx = o.vy = o.vz = 0; o.pop = 0; }
    const v = Math.hypot(o.vx, o.vz); if (v > 0.01) { tmpV.set(o.vz / v, 0, -o.vx / v); o.m.rotateOnWorldAxis(tmpV, v * dt / o.r); }
    o.sq = Math.max(0, o.sq - dt * 4); o.pop = Math.min(1, o.pop + dt * 3); const q = Math.sin(o.sq * Math.PI * 2) * o.sq * 0.25;
    o.m.position.set(o.x, o.y - q * 0.3, o.z); o.m.scale.set(o.pop * (1 + q), o.pop * (1 - q), o.pop * (1 + q));
  }
  // kabler
  for (const c of S.cables) {
    if (c.fT > 0) { c.fT -= dt; if (c.fT <= 0) { popCoins(c.x, c.y + 2.4, c.z, 10); confetti(c.x, c.y + 2.4, c.z, 40, 6); emit(c.x, c.y + 2.4, c.z, { n: 30, color: ['#ffe36b', '#ffffff'], speed: 6, size: 0.34 }); } }
    if (!c.pulled) { c.handle.position.y = 0.72 + Math.sin(t * 3 + c.x) * 0.06; c.handle.rotation.y = t * 1.2; c.halo.material.opacity = 0.45 + Math.sin(t * 5 + c.z) * 0.25; if (Math.hypot(P.x - c.x, P.z - c.z) < 4 && S.t % 0.5 < dt) emit(c.x, c.y + 0.9, c.z, { n: 1, color: '#ffe36b', speed: 0.6, grav: -0.8, size: 0.3, life: 0.6 }); continue; }
    if (c.t > 2) continue; c.t += dt; const e = 1 - Math.pow(1 - Math.min(1, c.t / 0.35), 3);
    c.cable.scale.y = 0.5 + e * 4; c.cable.position.y = 0.12 + c.cable.scale.y / 2; c.handle.position.y = 0.2 + c.cable.scale.y; c.handle.rotation.y += dt * 20;
    if (c.t > 0.9) { const s = Math.max(0.001, 1 - (c.t - 0.9) * 2.5); c.cable.scale.x = c.cable.scale.z = s; c.handle.scale.setScalar(s); if (s <= 0.001) { c.cable.visible = false; c.handle.visible = false; } }
  }
  // sopper som spiller marimba
  for (const m of S.shrooms) { m.cd -= dt; if (m.cd <= 0 && Math.hypot(P.x - m.x, P.z - m.z) < m.r && Math.abs(P.y - m.y) < 2.4) { m.cd = 0.55; m.sq = 1; sfx.marimba(m.note); S.stats.notes++; emit(m.x, m.y + m.h, m.z, { n: 10, color: m.cols, speed: 2.5, grav: -0.5, size: 0.4, life: 0.7 }); } m.sq = Math.max(0, m.sq - dt * 2.2); const q = Math.sin(m.sq * Math.PI * 3) * m.sq; m.g.scale.set(m.s * (1 + q * 0.18), m.s * (1 - q * 0.28), m.s * (1 + q * 0.18)); }
  // damp fra rør
  for (const e of S.emitters) { e.t -= dt; if (e.t <= 0) { e.t = 0.35 + Math.random() * 0.5; emit(e.x, e.y, e.z, { n: 2, color: ['#ffffff', '#ffe9f4'], speed: 0.4, grav: -2.2, up: 0.6, size: 0.9, life: 1.3 }); } }
  // neon-equalizer
  if (S.eq) { const Q = S.eq, hot = S.boss && S.boss.hits >= 2 && S.boss.state !== 'dead'; if (hot !== Q.hot) { Q.hot = hot; const c = new THREE.Color(); for (let i = 0; i < Q.n; i++) Q.mesh.setColorAt(i, c.set(hot ? (i % 2 ? '#ff2a2a' : '#ffc21a') : (Q.cols ? Q.cols[i % 2] : (i % 2 ? '#ff4fd8' : '#40e8ff')))); Q.mesh.instanceColor.needsUpdate = true; }
    const beat = Math.pow(Math.abs(Math.sin(t * Math.PI / 0.48)), 3), spd = hot ? 14 : 8;
    for (let i = 0; i < Q.n; i++) { const a = i / Q.n * Math.PI * 2; const h = 0.25 + (0.5 + 0.5 * Math.sin(t * spd + i * 0.9)) * (0.6 + beat * 1.4) * (hot ? 1.4 : 1); dummy.position.set(Q.cx + Math.cos(a) * Q.R, Q.y + h / 2, Q.cz + Math.sin(a) * Q.R); dummy.rotation.set(0, -a, 0); dummy.scale.set(1, h, 1); dummy.updateMatrix(); Q.mesh.setMatrixAt(i, dummy.matrix); }
    Q.mesh.instanceMatrix.needsUpdate = true; }
  // fyrverkeri etter sjefen
  if (S.fwT > 0) { S.fwT -= dt; S.fwAcc = (S.fwAcc || 0) - dt; if (S.fwAcc <= 0) { S.fwAcc = 0.22; const b = S.boss; const x = b.cx + (Math.random() - 0.5) * 16, z = b.cz + (Math.random() - 0.5) * 12, y = b.y + 7 + Math.random() * 5; const pal = [['#ff4f8a', '#ffffff'], ['#ffd23f', '#ff9a2e'], ['#3fd0ff', '#ffffff'], ['#7ce36b', '#ffe36b'], ['#a18bff', '#ff4fd8']][Math.floor(Math.random() * 5)]; emit(x, y, z, { n: 60, color: pal, speed: 9, grav: 3, size: 0.55, life: 1.3 }); sfx.firework(); } }
}

function initParticles() {
  const geo = new THREE.BufferGeometry(); pPos = new Float32Array(PN * 3); pCol = new Float32Array(PN * 3); pSize = new Float32Array(PN); pAlpha = new Float32Array(PN); pVel = new Float32Array(PN * 3); pLife = new Float32Array(PN); pMax = new Float32Array(PN); pGrav = new Float32Array(PN);
  geo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(pCol, 3)); geo.setAttribute('size', new THREE.BufferAttribute(pSize, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(pAlpha, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: spriteTex() } },
    vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; void main(){ vC=color; vA=alpha; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = size*(420.0/-mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC*1.4, t.a*vA); }' });
  pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.12), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, metalness: 0.2 }), CN); conf.frustumCulled = false;
  cPos = new Float32Array(CN * 3); cVel = new Float32Array(CN * 3); cRot = new Float32Array(CN * 3); cRV = new Float32Array(CN * 3); cLife = new Float32Array(CN);
  const cols = ['#ff4f8a', '#ffd23f', '#3fd0ff', '#7ce36b', '#a18bff', '#ffffff', '#ff9a2e']; const c = new THREE.Color();
  for (let i = 0; i < CN; i++) { conf.setColorAt(i, c.set(cols[i % cols.length])); dummy.scale.setScalar(0); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); }
}
const tc = new THREE.Color();
export function emit(x, y, z, o = {}) {
  const n = o.n || 12, cols = [].concat(o.color || '#ffffff');
  for (let k = 0; k < n; k++) { const i = pIdx = (pIdx + 1) % PN; const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, sp = (o.speed || 3) * (0.4 + Math.random() * 0.6), s = Math.sqrt(1 - u * u);
    pPos[i * 3] = x + (Math.random() - 0.5) * (o.spread || 0); pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z + (Math.random() - 0.5) * (o.spread || 0);
    pVel[i * 3] = Math.cos(a) * s * sp + (o.vx || 0); pVel[i * 3 + 1] = u * sp * (o.flat ? 0.2 : 1) + (o.up || 0); pVel[i * 3 + 2] = Math.sin(a) * s * sp + (o.vz || 0);
    tc.set(cols[k % cols.length]); pCol[i * 3] = tc.r; pCol[i * 3 + 1] = tc.g; pCol[i * 3 + 2] = tc.b; pMax[i] = pLife[i] = (o.life || 0.8) * (0.6 + Math.random() * 0.5); pSize[i] = (o.size || 0.35) * (0.6 + Math.random() * 0.6); pGrav[i] = o.grav ?? 4; }
}
export function confetti(x, y, z, n = 60, power = 7) {
  for (let k = 0; k < n; k++) { const i = cIdx = (cIdx + 1) % CN; cPos[i * 3] = x; cPos[i * 3 + 1] = y; cPos[i * 3 + 2] = z; const a = Math.random() * Math.PI * 2, sp = power * (0.3 + Math.random() * 0.7); cVel[i * 3] = Math.cos(a) * sp * 0.6; cVel[i * 3 + 1] = sp * (0.8 + Math.random()); cVel[i * 3 + 2] = Math.sin(a) * sp * 0.6; for (let j = 0; j < 3; j++) { cRot[i * 3 + j] = Math.random() * 6; cRV[i * 3 + j] = (Math.random() - 0.5) * 14; } cLife[i] = 2.5 + Math.random(); }
}
function updateParticles(dt) {
  for (let i = 0; i < PN; i++) { if (pLife[i] <= 0) { pAlpha[i] = 0; continue; } pLife[i] -= dt; pVel[i * 3 + 1] -= pGrav[i] * dt; const dr = Math.exp(-dt * 1.5); pVel[i * 3] *= dr; pVel[i * 3 + 2] *= dr; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; pAlpha[i] = Math.max(0, pLife[i] / pMax[i]); }
  const g = pts.geometry; g.attributes.position.needsUpdate = g.attributes.alpha.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true;
  let any = false;
  for (let i = 0; i < CN; i++) { if (cLife[i] <= 0) continue; any = true; cLife[i] -= dt; cVel[i * 3 + 1] -= 9 * dt; const dr = Math.exp(-dt * 2.2); cVel[i * 3] *= dr; cVel[i * 3 + 2] *= dr; if (cVel[i * 3 + 1] < -2.2) cVel[i * 3 + 1] = -2.2; for (let j = 0; j < 3; j++) { cPos[i * 3 + j] += cVel[i * 3 + j] * dt; cRot[i * 3 + j] += cRV[i * 3 + j] * dt; }
    dummy.position.set(cPos[i * 3], cPos[i * 3 + 1], cPos[i * 3 + 2]); dummy.rotation.set(cRot[i * 3], cRot[i * 3 + 1], cRot[i * 3 + 2]); dummy.scale.setScalar(cLife[i] > 0 ? Math.min(1, cLife[i]) : 0); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); }
  if (any || conf.userData.dirty) { conf.instanceMatrix.needsUpdate = true; conf.userData.dirty = any; }
}


// ---------- Oppsett av verden ----------
let coinMesh, flowerMesh, heroBlob, landRing, landDot, hintArrow, magnetWave, heroLight;
// Myke kontaktskygger under gnistene (statiske, slukkes når gnisten flyr mot helten)
let coinBlob = null, blobDirty = false; const NOBLOB = new THREE.Matrix4().makeScale(0, 0, 0);
function coinShadows() {
  const list = []; for (const c of S.coins) { c.si = -1; const y = groundBelow(c.x, c.y, c.z), h = c.y - y; if (y > S.def.env.sea.y + 0.05 && h < 3.2) { c.si = list.length; list.push([c, y, h]); } }
  coinBlob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), color: '#24142e', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), Math.max(1, list.length)); coinBlob.count = list.length; coinBlob.frustumCulled = false; coinBlob.renderOrder = 1;
  const d = new THREE.Object3D(); list.forEach(([c, y, h], i) => { d.position.set(c.x, y + 0.035, c.z); d.scale.setScalar(Math.max(0.35, 0.92 - h * 0.17)); d.updateMatrix(); coinBlob.setMatrixAt(i, d.matrix); }); scene.add(coinBlob);
}
export let hero = null; let equipped = {}; let fxS = null; export const gameFx = () => fxS;
export function init(r, h) { renderer = r; hooks = h; initParticles(); camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 900); }
function disposeScene(sc) { if (!sc) return; sc.traverse(o => { if (o.geometry && o.geometry !== coinGeo && !o.geometry.userData.shared && !SHG.has(o.geometry)) o.geometry.dispose(); }); }
export function buildHero(eq) {
  hero = makeBot({  }); equipped = eq || {}; applyCostume(hero, equipped); return hero;
}
export const COLORS = {
  accent: { kobolt: '#2fc2a6', korall: '#ff7a5f', lilla: '#a98bf0', mint: '#8af0cf', gull: '#ffc21f', rosa: '#ff7eb0', ...NEW_ACCENT },
  visor: { cyan: '#ffc94a', rosa: '#ff8ad8', lime: '#b4f05a', gull: '#fff6d8', oransje: '#ff9a3a' },
  jet: { blaa: '#ffb02e', flamme: '#ff6a2e', gronn: '#7cf08a', regnbue: 'rainbow', lilla: '#c79bff' },
};
export function applyCostume(b, eq) {
  b.setAccent(COLORS.accent[eq.accent] || COLORS.accent.kobolt); b.setEyeColor(COLORS.visor[eq.visor] || COLORS.visor.cyan);
  wearHat(b, eq.hat);
  const jc = COLORS.jet[eq.jet] || COLORS.jet.blaa; b.jetColor = jc;
  b.jetBeams.forEach(g => g.children[0].material.color.set(jc === 'rainbow' ? '#ff5fa8' : jc));
}
export function loadWorld(wi, opts = {}) {
  disposeScene(scene);
  const def = WORLDS[wi]; if (!def.env.skyKey) { const k = skyKeyOf(def); def.env = Object.assign({}, def.env, { skyKey: k, fog: SKIES[k].fog, fogNear: 75, fogFar: 270, sea: Object.assign({}, def.env.sea, SEAS[k === 'space' ? 'space' : def.id === 'jungle' ? 'jungle' : k === 'sunny' && !def.env.sea.cloud ? 'sunny' : ''] || {}) }); } const env = def.env;
  Object.assign(S, { active: true, wi, def, t: 0, solids: [], coins: [], bots: [], enemies: [], crates: [], chests: [], rings: [], pads: [], lasers: [], walls: [], pylons: [], magnets: [], switches: [], toasts: [], movers: [], decorAnim: [], pieces: [], checkpoints: [], pendThrow: [], layout: null, marks: 0, goal: null, boss: null, route: null, flowers: [], done: false, paused: false, plights: 0, toys: [], cables: [], shrooms: [], gates: [], emitters: [], popups: [], rfx: [], popupLog: [], eq: null, spl: null, fovKick: 0, slowT: 0, fwT: 0, combo: 0, lastCoinT: -9, hitStop: 0 });
  S.stats = { coins: 0, bots: 0, enemies: 0, golden: false, piece: false, captain: false, time: 0, chests: 0, kicks: 0, cables: 0, maxCombo: 0, notes: 0 };
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(env.fog, env.fogNear, env.fogFar);
  scene.add(makeSky(env)); scene.add(makeSea(env));
  hemi = new THREE.HemisphereLight(env.hemiSky, env.hemiGround, env.hemiI); scene.add(hemi);
  sun = new THREE.DirectionalLight(env.sun, env.sunI); sun.castShadow = true; const sm = isTouch ? 1024 : 2048; sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 120; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  const amb = new THREE.AmbientLight('#ffffff', 0.15); scene.add(amb);
  // miljøkart for glans
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat));
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(envScene, 0.02); scene.environment = rt.texture; scene.environmentIntensity = 0.9; pm.dispose();
  // skyer
  const r = rng(wi * 31 + 5);
  for (let i = 0; i < env.clouds; i++) { const c = cloudPuff(1.4 + r() * 2.4, wi === 1 ? (i % 3 ? '#ffffff' : '#ffe0ee') : '#ffffff'); const a = r() * Math.PI * 2, d = 35 + r() * 80; c.position.set(Math.cos(a) * d, 8 + r() * 26, -50 + Math.sin(a) * d * 1.3); scene.add(c); S.decorAnim.push({ o: c, type: 'drift', speed: 0.4 + r() * 0.6 }); }
  if (env.sea.cloud) for (let i = 0; i < 26; i++) { const c = cloudPuff(1.4 + r() * 1.6, '#ffffff'); c.position.set((r() - 0.5) * 120, -9.5 + r() * 1.5, 20 - r() * 150); scene.add(c); S.decorAnim.push({ o: c, type: 'drift', speed: 0.25 }); }
  const preBuild = scene.children.length;
  def.build(W);
  enrichLevel(wi);
  mergeStatic(0);
  buildCull(preBuild);
  // gnister (instansiert)
  coinMesh = new THREE.InstancedMesh(coinGeo, coinMat, 1400); coinMesh.castShadow = true; coinMesh.frustumCulled = false; scene.add(coinMesh);
  // blomster (instansiert)
  if (S.flowers.length) { const fg = new THREE.SphereGeometry(0.11, 8, 6); flowerMesh = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: wi === 2 ? '#ffffff' : '#000000', emissiveIntensity: wi === 2 ? 0.5 : 0 }), S.flowers.length * 2); const cols = wi === 2 ? ['#ff7cf0', '#7ff7ff', '#ffe36b'] : ['#ff7eb6', '#fff7a8', '#ffffff', '#ff9a2e', '#a18bff']; const c = new THREE.Color(); let k = 0; for (const [x, y, z, q] of S.flowers) { dummy.position.set(x, y + 0.25, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1.3, 0.7, 1.3); dummy.updateMatrix(); flowerMesh.setMatrixAt(k, dummy.matrix); flowerMesh.setColorAt(k++, c.set(cols[Math.floor(q * cols.length)])); dummy.position.set(x, y + 0.11, z); dummy.scale.set(0.35, 1.2, 0.35); dummy.updateMatrix(); flowerMesh.setMatrixAt(k, dummy.matrix); flowerMesh.setColorAt(k++, c.set('#1fc23a')); } scene.add(flowerMesh); }
  scene.add(pts); scene.add(conf); initJuice(); fxS = createFX(scene);
  // helten
  scene.add(hero.root); hero.root.scale.setScalar(1); hero.body.rotation.set(0, 0, 0);
  const st = def.start; S.P = { x: st[0], y: st[1], z: st[2], vx: 0, vy: 0, vz: 0, yaw: Math.PI, grounded: true, ground: null, coyote: 0, jumpBuf: 0, hoverT: HOVER_TIME, hovering: false, jumpHeld: false, hoverReady: false, punchT: 0, punchSide: 1, punchHold: 0, spinT: 0, spinUsed: false, punchHits: new Set(), spinHits: new Set(), happyT: 0, bank: 0, hp: MAX_HP, inv: 0, dashT: 0, gadgetCD: 0, magnetT: 0, boostT: 0, safe: [st[0], st[1], st[2]], safeT: 0, danceT: 0, hurtT: 0, landSq: 0, walkPh: 0, idleT: 0, lastProg: 0, prevJump: false, prevPunch: false, prevGadget: false, prevHint: false, hintT: 0, fallT: 0 };
  heroBlob = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.MeshBasicMaterial({ map: blobTex(), alphaMap: null, color: '#1c1030', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); heroBlob.rotation.x = -Math.PI / 2; heroBlob.renderOrder = 1; scene.add(heroBlob);
  coinShadows();
  landRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.6, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); landRing.rotation.x = -Math.PI / 2; landRing.visible = false; landRing.renderOrder = 3; scene.add(landRing);
  landDot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshBasicMaterial({ color: '#5ff4ff', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })); landRing.add(landDot);
  hintArrow = new THREE.Group(); const ah = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 16), glowMat('#ffe36b')); ah.rotation.x = Math.PI / 2; ah.position.z = 0.5; hintArrow.add(ah); const ab = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 10), glowMat('#ffe36b')); ab.rotation.x = Math.PI / 2; hintArrow.add(ab); hintArrow.visible = false; scene.add(hintArrow);
  magnetWave = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 64), new THREE.MeshBasicMaterial({ color: '#ff5f7a', transparent: true, opacity: 0.8, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })); magnetWave.rotation.x = Math.PI / 2; magnetWave.visible = false; scene.add(magnetWave);
  heroLight = new THREE.PointLight('#5fd8ff', 0, 6, 2); scene.add(heroLight);
  S.cam.yaw = 0; S.cam.pitch = 0.42; S.cam.dist = camDist(); S.cam.tx = st[0]; S.cam.ty = st[1] + 1.4; S.cam.tz = st[2];
  if (opts.hard) {}
  startMusic(def.music); updateHud(); return S;
}
function camDist() { return innerHeight > innerWidth ? 11.5 : 9.5; }
function totalBots() { return S.bots.filter(b => !b.golden && !b.captain).length; }
function rescued() { return S.bots.filter(b => !b.golden && !b.captain && b.state !== 'stuck').length; }
function updateHud() { if (!S.P) return; hooks.hud({ coins: S.stats.coins, bots: rescued(), total: totalBots(), hp: S.P.hp, maxHp: MAX_HP, gadget: S.def.gadget, cd: S.P.gadgetCD, golden: S.stats.golden, piece: S.stats.piece }); }
export function setEquipped(eq) { equipped = eq; applyCostume(hero, eq); }

// ---------- Hjelpere ----------
function groundBelow(x, y, z) { let best = S.def.env.sea.y; for (const s of S.solids) { if (!s.active) continue; if (s.y > y + 0.3) continue; if (s.type === 'cyl') { if (Math.hypot(x - s.x, z - s.z) > s.r) continue; } else if (Math.abs(x - s.x) > s.hx || Math.abs(z - s.z) > s.hz) continue; if (s.y > best) best = s.y; } return best; }
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function hurt(fromX, fromZ, src) {
  const P = S.P; if (P.inv > 0 || S.done) return;
  if (P.held) dropHeld(P); P.hp--; P.inv = INV_TIME; P.hurtT = 0.6; const dx = P.x - fromX, dz = P.z - fromZ, d = Math.hypot(dx, dz) || 1; P.vx = dx / d * 9; P.vz = dz / d * 9; P.vy = 9; P.grounded = false; P.hovering = false; hoverHum(false);
  sfx.hurt(); buzz(60); emit(P.x, P.y + 1, P.z, { n: 14, color: ['#ffffff', '#ff5f7a'], speed: 4 }); hooks.shake && hooks.shake(0.3);
  if (P.hp <= 0) { setTimeout(() => respawn(true), 500); }
  updateHud();
}
function respawn(full) { const P = S.P; if (P.held) dropHeld(P); P.x = P.safe[0]; P.y = P.safe[1] + 0.2; P.z = P.safe[2]; P.vx = P.vy = P.vz = 0; if (full) P.hp = MAX_HP; P.inv = INV_TIME; P.hovering = false; hoverHum(false); emit(P.x, P.y + 0.8, P.z, { n: 24, color: ['#7ff7ff', '#ffffff'], speed: 3 }); updateHud(); }
function addCoins(n, x, y, z) { S.stats.coins += n; if (S.P) S.P.happyT = 0.45; if (S.t - S.lastCoinT < 1.4) S.combo++; else S.combo = 1; S.lastCoinT = S.t; S.stats.maxCombo = Math.max(S.stats.maxCombo, S.combo); sfx.coinCombo(S.combo); if (S.combo === 3 && S.P) popup('NICE!', S.P.x, S.P.y + 3.4, S.P.z, '#8ff5dc', 0.8); if (S.combo >= 5 && S.combo % 5 === 0 && S.P) { popup(tr('KOMBO x') + S.combo + '!', S.P.x, S.P.y + 2.3, S.P.z, '#7ff7ff', 0.85); buzz(12); } updateHud(); }
function popCoins(x, y, z, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 3; S.coins.push({ x, y, z, alive: true, pop: true, ph: Math.random() * 6, fly: 0.55, vx: Math.cos(a) * sp, vy: 7 + Math.random() * 4, vz: Math.sin(a) * sp }); } }
function breakCrate(c) { if (!c.alive) return; c.alive = false; c.s.active = false; c.g.visible = false; sfx.crate(); sfx.crunch(); splinters(c.x, c.y + 0.5, c.z, 16); popup('+' + c.coins, c.x, c.y + 1.6, c.z, '#ffe36b', 0.7); hooks.shake && hooks.shake(0.12); ringFx(c.x, c.y + 0.1, c.z, '#ffd23f', 0.6, 0.45, 2.2); emit(c.x, c.y + 0.5, c.z, { n: 22, color: ['#c98a4a', '#ffd23f', '#ffffff'], speed: 5, size: 0.4 }); popCoins(c.x, c.y + 0.6, c.z, c.coins); progress(); }
function openChest(c) { if (c.open) return; c.open = true; sfx.chest(); const lucky = Math.random() < 0.35; popCoins(c.x, c.y + 1, c.z, lucky ? c.coins * 2 : c.coins); confetti(c.x, c.y + 1.2, c.z, 50, 6); emit(c.x, c.y + 1, c.z, { n: 40, color: ['#ffe36b', '#ffffff'], speed: 6, size: 0.5 }); S.stats.chests++; hooks.toast(lucky ? tr('GYLLEN SKATT! Doble gnister!') : tf('Skattekiste! +{0} gnister', c.coins), 1800); progress(); }
function killEnemy(e, bounce) { if (!e.alive) return; popup(bounce ? 'BONK!' : 'ZAP!', e.g.position.x, e.g.position.y + 2.1, e.g.position.z, bounce ? '#ff9a7c' : '#ffe36b', 1.05); if (bounce) sfx.bonk(); else sfx.zap(); e.alive = false; e.dieT = 0.75; if (e.g.userData.mat) e.g.userData.mat.emissive.setRGB(0.45, 0.45, 0.45); emit(e.g.position.x, e.g.position.y + 1.3, e.g.position.z, { n: 10, color: ['#ffe36b', '#ffffff'], speed: 3, size: 0.5, grav: 0 }); sfx.pop(); emit(e.g.position.x, e.g.position.y + 0.6, e.g.position.z, { n: 26, color: ['#ffffff', '#ffd23f', '#ff9a2e'], speed: 6, size: 0.45 }); popCoins(e.g.position.x, e.g.position.y + 0.8, e.g.position.z, 3); S.stats.enemies++; hooks.shake && hooks.shake(0.15); buzz(20); if (bounce) { S.P.vy = 13; S.P.hoverT = HOVER_TIME; } progress(); }
function progress() { S.P.lastProg = S.t; }
function rescue(m) {
  if (m.state !== 'stuck') return; m.state = 'cheer'; m.t = 0; m.b.setEye('happy'); m.bub.visible = false;
  sfx.rescue(); popup('NICE!', m.x, m.y + 2.3, m.z, '#ffe36b', 1.1); buzz([30, 40, 40]); confetti(m.x, m.y + 1.5, m.z, 70, 8); emit(m.x, m.y + 1, m.z, { n: 40, color: m.golden ? ['#ffe36b', '#ffffff'] : ['#7ff7ff', '#ffd23f', '#ff7cf0'], speed: 7, size: 0.5 });
  setTimeout(() => { for (let k = 0; k < 3; k++) setTimeout(() => { const fx = m.x + (Math.random() - 0.5) * 6, fz = m.z + (Math.random() - 0.5) * 6; emit(fx, m.y + 9 + Math.random() * 3, fz, { n: 50, color: ['#ff4f8a', '#ffd23f', '#3fd0ff', '#7ce36b'][k] , speed: 7, grav: 2, size: 0.55, life: 1.2 }); sfx.pop(); }, k * 260); }, 300);
  S.P.danceT = 1.2; progress();
  if (m.golden) { S.stats.golden = true; hooks.toast(tr('GYLDEN BOT funnet! Superhemmelig! ★'), 2600); popCoins(m.x, m.y + 1, m.z, 20); }
  else if (m.captain) { S.stats.captain = true; hooks.toast(tr('Kaptein-Bot er reddet! Hopp inn i stjerneportalen!'), 3000); if (S.goal) { S.goal.g.visible = true; S.goal.active = true; } }
  else { S.stats.bots++; const n = rescued(), t = totalBots(); hooks.toast(n === t ? tf('Alle {0} mini-botene er reddet! Finn stjerneportalen!', t) : tf('Mini-bot reddet! {0}/{1}', n, t), 2200); }
  updateHud(); hooks.rescue && hooks.rescue(m);
}
function nearestTarget() { const P = S.P; let best = null, bd = 1e9; for (const m of S.bots) { if (m.state !== 'stuck' || m.golden) continue; const d = Math.hypot(m.x - P.x, m.z - P.z) + Math.abs(m.y - P.y) * 0.5; if (d < bd) { bd = d; best = m; } } if (!best && S.boss && S.boss.state !== 'dead') return S.boss.s; if (!best && S.goal && S.goal.active) return S.goal; return best; }
export function useHint() { const t = nearestTarget(); if (!t) return; S.P.hintT = 4.5; S.hintTarget = t; sfx.chime(); const P = S.P; for (let i = 1; i <= 12; i++) { const k = i / 12; emit(P.x + (t.x - P.x) * k, P.y + 1 + (t.y - P.y) * k + Math.sin(k * Math.PI) * 2, P.z + (t.z - P.z) * k, { n: 3, color: '#ffe36b', speed: 0.4, grav: 0, life: 1.6 + k, size: 0.5 }); } hooks.toast(tr('Følg de gylne gnistene!'), 1500); }


// ---------- Spill-løkke ----------
export function update(dt) {
  if (!S.active || S.paused) return;
  if (S.hitStop > 0) { S.hitStop -= dt; dt *= 0.25; }
  if (S.slowT > 0) { S.slowT -= dt; dt *= 0.3; }
  S.t += dt; if (!S.done) S.stats.time += dt;
  const P = S.P;
  // inn-kanter
  const jPress = input.jump && !P.prevJump, pPress = input.punch && !P.prevPunch, gPress = input.gadget && !P.prevGadget, hPress = input.hint && !P.prevHint;
  P.prevJump = input.jump; P.prevPunch = input.punch; P.prevGadget = input.gadget; P.prevHint = input.hint;
  const grPress = input.grab && !P.prevGrab; P.prevGrab = input.grab; const [ePunch, eGadget] = throwInput(P, grPress, pPress); if (!input.punch) P.throwLock = false;
  if (hPress) useHint();
  // bevegelige plattformer
  for (const s of S.movers) {
    const o = s.path; const old = [s.x, s.y, s.z];
    if (s.on) s.tt += dt; const v = Math.sin(s.tt * o.speed * 2 + s.ph) * o.amp;
    s.x = s.base[0] + (o.axis === 'x' ? v : 0); s.y = s.base[1] + (o.axis === 'y' ? v + (o.base === 'min' ? o.amp : 0) : 0); s.z = s.base[2] + (o.axis === 'z' ? v : 0);
    if (o.base === 'min' && !s.on) s.y = s.base[1];
    s.dx = s.x - old[0]; s.dy = s.y - old[1]; s.dz = s.z - old[2]; s.mesh.position.set(s.x, s.y - 0.3, s.z);
  }
  for (const s of S.solids) if (s.kind === 'spinner') { s.dYaw = s.speed * dt; s.mesh.rotation.y += s.dYaw; }
  // bæres av plattform
  if (P.grounded && P.ground) { const g = P.ground; if (g.kind === 'mover') { P.x += g.dx; P.y += g.dy; P.z += g.dz; } if (g.kind === 'spinner') { const dx = P.x - g.x, dz = P.z - g.z, c = Math.cos(-g.dYaw), s = Math.sin(-g.dYaw); P.x = g.x + dx * c - dz * s; P.z = g.z + dx * s + dz * c; P.yaw += g.dYaw; } }
  // kamera-retning og input
  const yaw = S.cam.yaw; const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  let mx = input.mx * rx + input.my * fx, mz = input.mx * rz + input.my * fz; const mag = Math.min(1, Math.hypot(mx, mz)); if (mag > 0.01) { const l = Math.hypot(mx, mz); mx /= l; mz /= l; }
  const locked = P.hurtT > 0 || P.dashT > 0 || S.done;
  const maxSp = RUN * (P.boostT > 0 ? 1.8 : 1);
  if (!locked) {
    const acc = P.grounded ? 60 : 30;
    const tvx = mx * mag * maxSp, tvz = mz * mag * maxSp;
    const k = Math.min(1, acc * dt / Math.max(1, maxSp));
    if (P.boostT > 0 && mag < 0.1) { /* behold fart */ } else { P.vx += (tvx - P.vx) * Math.min(1, k * 1.6); P.vz += (tvz - P.vz) * Math.min(1, k * 1.6); }
    if (mag > 0.1) { const ty = Math.atan2(mx, mz); P.yaw += angDiff(P.yaw, ty) * Math.min(1, dt * 14); }
  }
  P.hurtT -= dt; P.inv -= dt; P.boostT -= dt; P.gadgetCD = Math.max(0, P.gadgetCD - dt); P.danceT -= dt; P.hintT -= dt; P.magnetT -= dt;
  // hopp / sveve
  if (jPress) P.jumpBuf = JUMP_BUF; P.jumpBuf -= dt; P.coyote = P.grounded ? COYOTE : P.coyote - dt;
  if (P.jumpBuf > 0 && P.coyote > 0 && !S.done) { P.vy = JUMP_V; P.grounded = false; P.coyote = 0; P.jumpBuf = 0; P.jumpHeld = true; P.landSq = -0.4; sfx.jump(); buzz(8); emit(P.x, P.y + 0.1, P.z, { n: 8, color: '#ffffff', speed: 2, flat: true, size: 0.3 }); }
  else if (!P.grounded && !S.done) {
    if (jPress && P.hoverT > 0.05) P.hovering = true;
    if (input.jump && P.jumpHeld && P.vy < 0 && P.hoverT > 0.05) P.hovering = true;
  }
  if (!input.jump) { P.hovering = false; P.jumpHeld = false; }
  if (P.hovering) { P.hoverT -= dt; if (P.hoverT <= 0) { P.hovering = false; } }
  hoverHum(P.hovering);
  // gadget
  if (gPress && eGadget && S.def.gadget && P.gadgetCD <= 0 && !S.done) {
    if (S.def.gadget === 'turbo') { P.dashT = 0.42; P.gadgetCD = 1.1; S.fovKick = Math.max(S.fovKick, 10); buzz(20); const s = 23; P.vx = Math.sin(P.yaw) * s; P.vz = Math.cos(P.yaw) * s; P.vy = Math.max(P.vy, 1.5); sfx.gadget(); hooks.shake && hooks.shake(0.15); }
    else if (S.def.gadget === 'magnet') { P.magnetT = 0.9; P.gadgetCD = 1.4; sfx.magnet(); magnetWave.visible = true; magnetWave.userData.t = 0;
      for (const p of S.pylons) if (!p.on && Math.hypot(p.x - P.x, p.z - P.z) < 10) { p.on = true; sfx.chime(); hooks.toast(tr('Magnetbroen bygges!'), 1600); for (const m of S.magnets) if (m.id === p.id && !m.on) { m.on = true; m.t = -Math.random() * 0.4; m.m.material = m.m.userData.real; m.m.castShadow = true; m.s.active = true; } }
      for (const c of S.coins) if (c.alive && Math.hypot(c.x - P.x, c.y - P.y, c.z - P.z) < 10) c.mag = true; }
    updateHud();
  }
  if (P.dashT > 0) { P.dashT -= dt; P.vy = Math.max(P.vy, 0.5); if (S.t % 0.04 < dt) emit(P.x, P.y + 0.7, P.z, { n: 4, color: [hero.jetColor === 'rainbow' ? '#ff5fa8' : hero.jetColor, '#ffffff'], speed: 1, grav: 0, size: 0.5, life: 0.5 }); }
  // slag / spinn
  if (pPress && ePunch && !S.done) { if (P.spinT <= 0) { P.punchT = PUNCH_TIME; P.punchHits = new Set(); P.punchFx = false; sfx.punch(); } P.punchHold = 0; P.spinUsed = false; }
  if (input.punch && !P.held && !P.throwLock) { P.punchHold += dt; if (P.punchHold > 0.28 && !P.spinUsed && P.spinT <= 0) { P.spinT = SPIN_TIME; P.spinUsed = true; P.punchT = 0; popup(tr('SUPERSPINN!'), P.x, P.y + 2.5, P.z, '#ffd23f', 0.85); P.spinHits = new Set(); sfx.spin(); if (!P.grounded) P.vy = Math.max(P.vy, 3); } }
  P.punchT -= dt; P.spinT -= dt;
  // gravitasjon
  if (P.hovering) { P.vy += (0.9 - P.vy) * Math.min(1, dt * 9); }
  else P.vy -= G * dt * (P.vy < 0 ? 1.0 : 1);
  if (P.vy < -26) P.vy = -26;
  // integrasjon med 2 delsteg
  const prevGround = P.ground; P.grounded = false; P.ground = null;
  const sub = 2; for (let k = 0; k < sub; k++) { const prevY = P.y; P.x += P.vx * dt / sub; P.y += P.vy * dt / sub; P.z += P.vz * dt / sub; collide(prevY); }
  if (P.grounded) {
    const g = P.ground;
    if (!prevGround || prevGround !== g) { if (P.vyLand < -6) { P.landSq = Math.min(0.5, -P.vyLand * 0.028); emit(P.x, P.y + 0.1, P.z, { n: 12, color: '#ffffff', speed: 2.8, flat: true, size: 0.38 }); emit(P.x, P.y + 0.3, P.z, { n: 8, color: ['#ffe36b', '#7ff7ff'], speed: 2.2, grav: 2, size: 0.3, life: 0.5 }); if (P.vyLand < -12) { buzz(10); ringFx(P.x, P.y + 0.06, P.z, '#ffffff', 0.4, 0.35, 1.8); } } }
    P.hoverT = HOVER_TIME; P.hovering = false;
    if (g.kind === 'spring') { popup('BOING!', g.x, g.y + 2.4, g.z, '#8ff5dc', 0.95); S.fovKick = Math.max(S.fovKick, 6); buzz(25); P.vy = g.power; P.grounded = false; P.ground = null; g.squash = 1; P.hoverT = HOVER_TIME; P.jumpHeld = false; sfx.boing(); emit(g.x, g.y, g.z, { n: 16, color: ['#ffffff', '#ffd23f'], speed: 4, size: 0.4 }); }
    else if (g.kind === 'crumble') { g.ct += dt; }
    else if (g.kind === 'boss') { bossStomp(); }
    else if (g.kind === 'static' || g.kind === 'spinner') { P.safeT += dt; if (P.safeT > 0.25 && (g.type === 'cyl' ? Math.hypot(P.x - g.x, P.z - g.z) < g.r - 0.8 : true)) { P.safe = [P.x, P.y, P.z]; } }
    else P.safeT = 0;
  } else P.safeT = 0;
  if (P.y < S.def.env.sea.y - 1.5) { if (S.def.env.sea.cloud) sfx.pop(); else sfx.splash(); emit(P.x, S.def.env.sea.y + 0.2, P.z, { n: 30, color: ['#ffffff', S.def.env.sea.shallow], speed: 5, up: 4, size: 0.5 }); respawn(false); hooks.toast(tr('Plask! Prøv igjen – du har uendelig med forsøk.'), 1500); }
  // falleffekt
  if (P.vy < -14 && !P.grounded) P.fallT += dt; else P.fallT = 0;
  updateEntities(dt, P);
  updateHero(dt, P);
  updateThrow(dt, P);
  updateCamera(dt, P);
  updCull(false);
  updateParticles(dt);
  if (fxS) { fxS.update(dt, innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 1.75)); if (equipped.trail && equipped.trail !== 'ingen' && !S.done) fxS.trail('hero', equipped.trail, P.x, P.y, P.z, P.vx, P.vz, dt, S.t); }
  updCheckpoints(dt, P);
  // toasts
  for (const t of S.toasts) { if (t.done) continue; if (t.auto && S.t > 0.6 || Math.hypot(P.x - t.x, P.z - t.z) < t.r && Math.abs(P.y - t.y) < 3) { t.done = true; const m = TOASTS[t.key]; if (m) hooks.toast(tr(isTouch ? m.touch : m.key), 3200); } }
  if (S.t - P.lastProg > 25) { hooks.hintPulse && hooks.hintPulse(true); } else hooks.hintPulse && hooks.hintPulse(false);
}
function collide(prevY) {
  const P = S.P; let landed = null, landY = -1e9;
  for (const s of S.solids) {
    if (!s.active) continue;
    let inTop, dxs = 0, dzs = 0, d = 0;
    if (s.type === 'cyl') { dxs = P.x - s.x; dzs = P.z - s.z; d = Math.hypot(dxs, dzs); inTop = d < s.r + 0.3; }
    else { inTop = Math.abs(P.x - s.x) < s.hx + 0.3 && Math.abs(P.z - s.z) < s.hz + 0.3; }
    if (inTop && P.vy <= 0.01 && prevY >= s.y - 0.3 && P.y <= s.y + 0.02) { if (s.y > landY) { landY = s.y; landed = s; } continue; }
    // sidekollisjon
    const bot = s.y - s.h - 1.35;
    if (P.y < s.y - 0.3 && P.y > bot) {
      if (s.type === 'cyl') { const R = s.r + PR; if (d < R && d > 0.0001) { if (s.kind === 'boss') { bossTouch(); } P.x = s.x + dxs / d * R; P.z = s.z + dzs / d * R; const vn = (P.vx * dxs + P.vz * dzs) / d; if (vn < 0) { P.vx -= vn * dxs / d; P.vz -= vn * dzs / d; } } }
      else { const ax = s.hx + PR - Math.abs(P.x - s.x), az = s.hz + PR - Math.abs(P.z - s.z); if (ax > 0 && az > 0) { if (s.kind === 'wall' && P.dashT > 0) { smashWall(s); continue; } if (s.kind === 'crate' && (P.dashT > 0)) { const c = S.crates.find(c => c.s === s); if (c) breakCrate(c); continue; } if (ax < az) { P.x += Math.sign(P.x - s.x || 1) * ax; P.vx = 0; } else { P.z += Math.sign(P.z - s.z || 1) * az; P.vz = 0; } } }
    }
    // tak
    if (s.type === 'box' && P.vy > 0 && Math.abs(P.x - s.x) < s.hx && Math.abs(P.z - s.z) < s.hz) { const under = s.y - s.h; if (P.y + 1.35 > under && prevY + 1.35 <= under + 0.05) { P.y = under - 1.35; P.vy = 0; } }
  }
  if (landed) { P.vyLand = P.vy; P.y = landY; P.vy = 0; P.grounded = true; P.ground = landed; }
}
function smashWall(s) { const w = S.walls.find(w => w.s === s); if (!w || !w.alive) return; w.alive = false; s.active = false; w.m.visible = false; sfx.shatter(); hooks.shake && hooks.shake(0.35); emit(w.x, w.y + w.h / 2, w.z, { n: 60, color: ['#c9a77c', '#ffd23f', '#ffffff'], speed: 9, size: 0.6 }); confetti(w.x, w.y + 1.5, w.z, 20, 5); popCoins(w.x, w.y + 1, w.z, 5); hooks.toast(tr('KRASJ! Turbo-Raketten knuste veggen!'), 1600); progress(); }


function hitTargets(P, range, arc, spin) {
  // returnerer true hvis noe ble truffet
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let hit = false;
  const test = (x, y, z, r = 0) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > range + r || Math.abs(y - (P.y + 0.6)) > 1.6) return false; if (spin) return true; return d < 0.6 || (dx * fx + dz * fz) / d > Math.cos(arc); };
  for (const e of S.enemies) if (e.alive && test(e.g.position.x, e.g.position.y + 0.5, e.g.position.z, 0.3)) { const hs = spin === 'tap' ? P.punchHits : P.spinHits; if (spin && hs) { if (hs.has(e)) continue; hs.add(e); } killEnemy(e); hit = true; }
  for (const c of S.crates) if (c.alive && test(c.x, c.y + 0.45, c.z, 0.3)) { breakCrate(c); hit = true; }
  for (const c of S.chests) if (!c.open && test(c.x, c.y + 0.4, c.z, 0.5)) { openChest(c); hit = true; }
  for (const o of S.toys) if (test(o.x, o.y, o.z, o.r) && toyHit(o, true)) hit = true;
  for (const t of (S.throwTargets || [])) if (t.type === 'stack' && t.alive && test(t.x, t.y + 0.5, t.z, 0.5)) { breakStack(t); hit = true; }
  for (const c of S.cables) if (!c.pulled && test(c.x, c.y + 0.8, c.z, 0.5)) { pullCable(c); hit = true; }
  for (const sw of S.switches) if (!sw.on && test(sw.x, sw.y + 0.8, sw.z, 0.4)) { sw.on = true; sw.btn.material.color.set('#5aff9a'); sw.btn.material.emissive.set('#1fd060'); sw.btn.scale.y = 0.25; sfx.chime(); for (const m of S.movers) if (m.id === sw.id) m.on = true; hooks.toast(tr('Heisen er i gang! Hopp på!'), 1800); hit = true; progress(); }
  if (hit) { emit(P.x + fx * 0.9, P.y + 0.7, P.z + fz * 0.9, { n: 18, color: ['#ffffff', '#ffe36b', '#7ff7ff'], speed: 6, size: 0.5 }); hooks.shake && hooks.shake(0.14); S.hitStop = 0.07; P.landSq = 0.25; buzz(18); }
  return hit;
}
function laserBelow(P, x, y, z, r) { return Math.hypot(x - P.x, z - P.z) < r + 0.5 && y < P.y + 0.2 && y > P.y - 7; }
function updateEntities(dt, P) {
  const t = S.t; const pc = P.y + 0.7;
  // slag
  if (P.punchT > PUNCH_TIME * 0.25 && P.spinT <= 0) hitTargets(P, 2.15, 0, 'tap');
  if (P.spinT > 0) hitTargets(P, 2.6, 0, true);
  if (P.dashT > 0) hitTargets(P, 1.3, 1.3, false);
  // gnister
  let ci = 0;
  for (const c of S.coins) {
    if (c.si >= 0 && (!c.alive || c.mag) && coinBlob) { coinBlob.setMatrixAt(c.si, NOBLOB); c.si = -1; blobDirty = true; }
    if (!c.alive) continue;
    if (c.fly > 0) { c.fly -= dt; c.vy -= 20 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.fly <= 0) c.mag = true; }
    if (c.mag) { const dx = P.x - c.x, dy = pc - c.y, dz = P.z - c.z, d = Math.hypot(dx, dy, dz) || 1; const sp = Math.min(d / dt, 16 + (c.magT = (c.magT || 0) + dt) * 30); c.x += dx / d * sp * dt; c.y += dy / d * sp * dt; c.z += dz / d * sp * dt; }
    if (!c.mag && !(c.fly > 0) && Math.hypot(c.x - P.x, c.y - pc, c.z - P.z) < 2.6) c.mag = true;
    if (Math.abs(c.x - P.x) < 1.35 && Math.abs(c.z - P.z) < 1.35 && Math.abs(c.y - pc) < 1.5) { c.alive = false; addCoins(1); emit(c.x, c.y, c.z, { n: 5, color: ['#ffe36b', '#ffffff'], speed: 2, size: 0.3, grav: 0 }); continue; }
    if (ci < 1400) { dummy.position.set(c.x, c.y + Math.sin(t * 3 + c.ph) * 0.1, c.z); dummy.rotation.set(0, t * 3 + c.ph, 0); dummy.scale.setScalar(c.pop ? 0.72 : 1); dummy.updateMatrix(); coinMesh.setMatrixAt(ci++, dummy.matrix); }
  }
  coinMesh.count = ci; coinMesh.instanceMatrix.needsUpdate = true; if (blobDirty) { blobDirty = false; coinBlob.instanceMatrix.needsUpdate = true; }
  // mini-boter
  for (const m of S.bots) {
    const b = m.b; m.t += dt;
    if (m.state === 'stuck') {
      const dN = Math.hypot(P.x - m.x, P.z - m.z); const ex = dN < 8 && Math.abs(P.y - m.y) < 6; m.ex = (m.ex || 0) + ((ex ? 1 : 0) - (m.ex || 0)) * Math.min(1, dt * 5);
      const hop = ex ? Math.abs(Math.sin(m.t * 7)) * 0.38 : Math.abs(Math.sin(m.t * 3)) * 0.05; if (m.drop > 0) { m.drop = Math.max(0, m.drop - dt * 9); if (m.drop === 0) { sfx.fanfare(); confetti(m.x, m.y + 2, m.z, 80, 8); ringFx(m.x, m.y + 0.1, m.z, '#ffe36b', 1, 0.8, 4); hooks.shake && hooks.shake(0.3); buzz(40); popup(tr(m.capName || 'KAPTEIN-BOT!'), m.x, m.y + 3, m.z, '#ffe36b', 1); } } b.root.position.y = m.y + hop + (m.drop || 0);
      if (ex) { const w = Math.sin(m.t * 18) * 0.45; b.arms[0].rotation.z = -2.5 - w; b.arms[1].rotation.z = 2.5 + w; b.legs[0].rotation.x = Math.sin(m.t * 14) * 0.3; b.legs[1].rotation.x = -Math.sin(m.t * 14) * 0.3; b.body.rotation.z = Math.sin(m.t * 9) * 0.12; }
      else { b.arms[1].rotation.z = 2.4 + Math.sin(m.t * 9) * 0.5; b.arms[0].rotation.z = -0.35; b.legs[0].rotation.x = 0; b.legs[1].rotation.x = 0; b.body.rotation.z = 0; }
      b.root.rotation.y += angDiff(b.root.rotation.y, Math.atan2(P.x - m.x, P.z - m.z)) * Math.min(1, dt * 3);
      b.look(Math.sin(m.t * 0.8) * (ex ? 0 : 0.5), ex ? 0.35 : -0.2, dt);
      b.bulb.scale.setScalar(1 + m.ex * 0.5 + Math.sin(m.t * 10) * 0.15 * m.ex);
      m.bub.position.y = (m.captain ? 2.1 : 1.65) + Math.sin(m.t * 2.5) * 0.06; const bs = 1 + m.ex * (0.15 + Math.sin(m.t * 12) * 0.05); m.bub.scale.set(1.3 * bs, 0.65 * bs, 1); m.beam.material.opacity = 0.1 + Math.sin(m.t * 2) * 0.03;
      b.blinkT -= dt; b.setEye(b.blinkT < 0.12 ? 'blink' : (ex ? 'sparkle' : 'sad')); if (b.blinkT < 0) b.blinkT = 2 + Math.random() * 2;
      if (ex && S.t % 0.4 < dt) emit(m.x, m.y + 1.6 + hop, m.z, { n: 1, color: ['#ffe36b', '#7ff7ff'], speed: 0.8, grav: -1, size: 0.35, life: 0.6 });
      if (!(m.drop > 0) && Math.hypot(P.x - m.x, P.z - m.z) < 1.5 && Math.abs(P.y - m.y) < 1.8) rescue(m);
    } else if (m.state === 'cheer') {
      const k = Math.min(1, m.t / 0.75);
      b.root.position.y = m.y + Math.sin(k * Math.PI) * 1.6 + (m.t > 0.75 ? Math.abs(Math.sin((m.t - 0.75) * 9)) * 0.5 : 0);
      b.body.rotation.x = m.t < 0.75 ? -easeOut(k) * Math.PI * 2 : 0; b.body.rotation.z = 0;
      b.arms[0].rotation.z = -2.6 + Math.sin(m.t * 14) * 0.4; b.arms[1].rotation.z = 2.6 - Math.sin(m.t * 14) * 0.4; b.legs[0].rotation.x = Math.sin(m.t * 12) * 0.5; b.legs[1].rotation.x = -Math.sin(m.t * 12) * 0.5;
      if (m.t > 0.75) b.root.rotation.y += dt * 7;
      b.setEye('happy');
      if (S.t % 0.07 < dt) emit(b.root.position.x, b.root.position.y + 1, b.root.position.z, { n: 3, color: ['#ff5fa8', '#ffd23f', '#ff8ad8', '#ffffff'], speed: 2.5, grav: -1.5, size: 0.5, life: 0.8 });
      if (m.t > 1.6) { m.state = 'beam'; m.t = 0; }
    } else if (m.state === 'beam') {
      b.body.rotation.set(0, 0, 0); b.root.position.y = m.y + m.t * m.t * 6; b.root.rotation.y += dt * 10; const s = Math.max(0.01, 1 - m.t * 0.6); b.root.scale.setScalar(s); m.beam.material.opacity = 0.35;
      if (S.t % 0.05 < dt) emit(b.root.position.x, b.root.position.y + 0.5, b.root.position.z, { n: 3, color: ['#7ff7ff', '#ffffff'], speed: 1, grav: -1, size: 0.4 });
      if (m.t > 1.6) { m.state = 'gone'; b.root.visible = false; }
    }
  }
  // fiender
  for (const e of S.enemies) {
    const g = e.g;
    if (!e.alive) { if (e.dieT > 0) { e.dieT -= dt; const k = 1 - e.dieT / 0.75;
        if (!e.dz) { e.dz = new THREE.Group(); for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), glowMat('#ffe36b')); st.position.set(Math.cos(i * 2.09) * 0.55, 0, Math.sin(i * 2.09) * 0.55); e.dz.add(st); } e.dz.position.y = 1.35; g.add(e.dz); }
        e.dz.rotation.y += dt * 9;
        if (k < 0.6) { const w = Math.sin(k * 40) * 0.15 * (1 - k); g.scale.set(1.25 + w, 0.65 - w, 1.25 + w); g.rotation.z = Math.sin(k * 30) * 0.2; }
        else { const q = (k - 0.6) / 0.4; g.scale.set(1.25 + q * 0.6, Math.max(0.01, 0.65 * (1 - q)), 1.25 + q * 0.6); }
        if (e.dieT <= 0) g.visible = false; } continue; }
    e.t += dt * (e.type === 'spiky' ? 0.22 : 0.3) * 0.85;
    const k = (Math.sin(e.t * Math.PI) + 1) / 2; const nx = e.a[0] + (e.b[0] - e.a[0]) * k, nz = e.a[1] + (e.b[1] - e.a[1]) * k;
    const dx = nx - g.position.x, dz = nz - g.position.z; g.position.x = nx; g.position.z = nz;
    const hd0 = Math.hypot(P.x - nx, P.z - nz); const near = hd0 < 4.5; e.tele = near ? (e.tele || 0) + dt : 0; const cyc = e.tele % 1.8;
    const wind = near && cyc < 0.7 ? cyc / 0.7 : 0, lunge = near && cyc >= 0.7 && cyc < 0.95 ? Math.sin((cyc - 0.7) / 0.25 * Math.PI) : 0;
    const U = g.userData;
    if (e.type === 'crab') { g.rotation.y = Math.atan2(P.x - nx, P.z - nz) * 0.6; g.position.y = e.baseY + Math.abs(Math.sin(t * 10)) * 0.06 + lunge * 0.15; U['arm1'].rotation.x = Math.sin(t * 6) * 0.4 - wind * 0.6 + lunge * 0.8; U['arm-1'].rotation.x = -Math.sin(t * 6) * 0.4 - wind * 0.6 + lunge * 0.8; U.legs.forEach((l, i) => l.rotation.x = Math.sin(t * 12 + i * 1.3) * (Math.hypot(dx, dz) > 0.001 ? 0.4 : 0.1)); U.jaws.forEach(j => j.rotation.x = -(0.2 + Math.abs(Math.sin(t * 7)) * 0.25 + wind * 0.4)); }
    else if (e.type === 'spiky') { U.spin.rotation.x += Math.hypot(dx, dz) * 1.5; g.position.y = e.baseY + Math.abs(Math.sin(t * 5)) * 0.2 + lunge * 0.3; g.rotation.y = Math.atan2(P.x - nx, P.z - nz); U.brow.rotation.z = 0.15 + wind * 0.25; U.brow.position.y = 0.33 - wind * 0.05; }
    else { g.position.y = e.baseY + Math.sin(t * 2.2 + e.a[0]) * 0.35 + lunge * 0.25; U.prop.rotation.y += dt * (25 + wind * 20); g.rotation.y = Math.atan2(P.x - nx, P.z - nz); U.lights.forEach((L, i) => L.visible = Math.floor(t * 8 + i) % 3 !== 0); U.under.scale.setScalar(1 + Math.sin(t * 8) * 0.15 + wind * 0.4); }
    g.rotation.x = -wind * 0.3 + lunge * 0.35; g.scale.set(1 + lunge * 0.12, 1 - lunge * 0.1 + wind * 0.06, 1 + lunge * 0.12);
    if (U.mat) U.mat.emissive.setRGB(wind * 0.55 * (0.5 + 0.5 * Math.sin(S.t * 30)), wind * 0.08, wind * 0.05);
    if (U.eyes) { g.updateMatrixWorld(true); for (const ey of U.eyes) { ey.lookAt(P.x, P.y + 0.8, P.z); ey.scale.setScalar(1 + wind * 0.25); } }
    const ex = g.position.x, ey = g.position.y, ez = g.position.z; const hd = Math.hypot(P.x - ex, P.z - ez);
    // laser fra sveve-jet
    if (P.hovering && laserBelow(P, ex, ey, ez, e.r)) { e.laser += dt; if (S.t % 0.05 < dt) emit(ex, ey + 0.8, ez, { n: 3, color: ['#7ff7ff', '#ffffff'], speed: 3, size: 0.35 }); if (e.laser > 0.18) killEnemy(e); continue; }
    const top = ey + (e.type === 'hover' ? 0.5 : 1.0);
    if (hd < e.r + 0.7 && P.vy < 0 && P.y > top - 0.7 && P.y < top + 0.6) { if (e.type === 'spiky') { hurt(ex, ez); P.vy = 11; } else killEnemy(e, true); continue; }
    const yb = e.type === 'hover' ? ey - 0.5 : ey;
    if (hd < e.r + 0.15 && P.y < top - 0.3 && P.y + 1.3 > yb) hurt(ex, ez);
  }
  // kasser m. laser
  if (P.hovering) { for (const c of S.crates) if (c.alive && laserBelow(P, c.x, c.y + 0.9, c.z, 0.45)) { c.laser += dt; if (c.laser > 0.22) breakCrate(c); } for (const c of S.chests) if (!c.open && laserBelow(P, c.x, c.y + 0.7, c.z, 0.6)) openChest(c); }
  // kister
  for (const c of S.chests) { if (c.open) { c.t += dt; c.lidG.rotation.x = -Math.min(1.9, c.t * 7); c.glow.material.opacity = Math.max(0, 0.6 - c.t * 0.3); } else c.glow.material.opacity = 0.06 + Math.sin(t * 3) * 0.04; }
  // ringer
  for (const r of S.rings) { r.t.rotation.z += dt * 1.5; r.cd -= dt; r.g.scale.setScalar(1 + Math.max(0, r.cd) * 0.3); if (r.cd <= 0 && Math.hypot(P.x - r.x, pc - r.y, P.z - r.z) < 1.5) { r.cd = 0.8; const d = r.d; P.vx = d.x * r.power; P.vz = d.z * r.power; P.vy = Math.max(P.vy, d.y * r.power + 7); P.boostT = 0.9; P.hoverT = HOVER_TIME; sfx.ring(); S.fovKick = Math.max(S.fovKick, 7); emit(r.x, r.y, r.z, { n: 30, color: ['#ffe36b', '#ffffff'], speed: 6, size: 0.45 }); if (!r.used) { r.used = true; addCoins(3); } progress(); } }
  // fartsplater
  for (const p of S.pads) { p.cd -= dt; p.arrows.forEach((a, i) => { a.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 8 - i * 1.2)); }); if (p.cd <= 0 && P.grounded && Math.abs(P.x - p.x) < 1.4 && Math.abs(P.z - p.z) < 1.4) { p.cd = 0.5; P.vx = p.d.x * 18; P.vz = p.d.z * 18; P.boostT = 1.2; P.yaw = Math.atan2(p.d.x, p.d.z); S.fovKick = Math.max(S.fovKick, 9); buzz(15); sfx.ring(); emit(P.x, P.y + 0.3, P.z, { n: 20, color: ['#40e8ff', '#ffffff'], speed: 4, size: 0.4 }); } }
  // lasere
  for (const L of S.lasers) {
    if (L.mode === 'rotate') { const a = t * L.speed * 0.72 + L.ph; L.a.set(L.x, L.y, L.z); L.b.set(L.x + Math.cos(a) * L.len, L.y, L.z + Math.sin(a) * L.len); }
    else { const yy = L.y + Math.sin(t * L.speed * 0.72 + L.ph) * L.amp; L.a.set(L.x - L.len / 2, yy, L.z); L.b.set(L.x + L.len / 2, yy, L.z); }
    const mid = tmpV.copy(L.a).add(L.b).multiplyScalar(0.5), len = L.a.distanceTo(L.b);
    for (const m of [L.beam, L.glow]) { m.position.copy(mid); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(tmpV2.set(0, 1, 0), tmpV2.clone().subVectors(L.b, L.a).normalize()); }
    L.glow.material.opacity = 0.25 + Math.sin(t * 20) * 0.08;
    // treff spiller
    for (const hy of [0.3, 0.9, 1.3]) { const p = tmpV2.set(P.x, P.y + hy, P.z); const ab = tmpV.subVectors(L.b, L.a); const tt = Math.max(0, Math.min(1, tmpV2.clone().sub(L.a).dot(ab) / ab.lengthSq())); const q = L.a.clone().addScaledVector(ab, tt); if (q.distanceTo(p) < 0.33) { hurt(q.x, q.z); break; } }
  }
  // smuldrende plattformer
  for (const s of S.solids) if (s.kind === 'crumble') {
    if (s.active) { if (s.ct > 0) { if (P.ground !== s) s.ct += dt; s.mesh.position.x = s.home.x + (Math.random() - 0.5) * 0.08 * Math.min(1, s.ct * 2); if (s.ct > 1.25) { s.active = false; s.fallV = 0; sfx.crumble(); emit(s.x, s.y, s.z, { n: 16, color: s.style === 'glass' ? ['#ff9cf0', '#ffffff'] : ['#8ffcff', '#ffffff'], speed: 3, size: 0.4 }); } } }
    else { s.fallV += 20 * dt; s.mesh.position.y -= s.fallV * dt; s.respawn += dt; if (s.respawn > 3.2) { s.active = true; s.ct = 0; s.respawn = 0; s.mesh.position.copy(s.home); s.mesh.scale.setScalar(0.01); } }
    if (s.active && s.mesh.scale.x < 1) s.mesh.scale.setScalar(Math.min(1, s.mesh.scale.x + dt * 3));
  }
  // fjærer
  for (const s of S.solids) if (s.kind === 'spring') { s.squash = Math.max(0, s.squash - dt * 3); const cap = s.mesh.userData.cap; const q = Math.sin(s.squash * Math.PI * 3) * s.squash; s.mesh.scale.set(1 + q * 0.25, 1 - q * 0.35, 1 + q * 0.25); }
  // magnetbro
  for (const m of S.magnets) { if (m.on && m.t < 1) { m.t += dt * 1.6; const k = Math.max(0, Math.min(1, m.t)); const e = 1 - Math.pow(1 - k, 3); m.m.position.set(m.home.x + (1 - e) * 6, m.home.y - (1 - e) * 4, m.home.z); m.m.scale.setScalar(0.3 + 0.7 * e); if (k >= 1 && !m.fx) { m.fx = 1; emit(m.home.x, m.home.y + 0.3, m.home.z, { n: 14, color: ['#7ff7ff', '#ff5ee8'], speed: 3, size: 0.4 }); } } else if (!m.on) m.m.material.opacity = 0.16 + Math.sin(t * 4) * 0.08; }
  for (const p of S.pylons) p.orb.scale.setScalar(p.on ? 1.4 : 1 + Math.sin(t * 6) * 0.15);
  if (magnetWave.visible) { magnetWave.userData.t += dt; const k = magnetWave.userData.t; magnetWave.position.set(P.x, P.y + 0.5, P.z); magnetWave.scale.setScalar(1 + k * 12); magnetWave.material.opacity = Math.max(0, 0.9 - k); if (k > 0.9) magnetWave.visible = false; }
  // brikker
  for (const p of S.pieces) { if (!p.alive) continue; p.g.rotation.y += dt * 2; p.g.position.y = p.y + Math.sin(t * 2) * 0.15; if (Math.hypot(P.x - p.x, pc - p.y, P.z - p.z) < 1.4) { p.alive = false; p.g.visible = false; S.stats.piece = true; sfx.chest(); confetti(p.x, p.y, p.z, 40, 6); hooks.toast(tr('Stjerne-puslebit funnet! ✦'), 2200); updateHud(); progress(); } }
  // mål
  for (const q of S.gates) if (!q.done && Math.abs(P.x - q.x) < 2 && Math.abs(P.z - q.z) < 0.7 && P.y < q.y + 4) { q.done = true; popup('SPARK!', q.x, q.y + 3, q.z, '#ffe36b', 1.3); sfx.ring(); sfx.spark(); confetti(q.x, q.y + 3, q.z, 60, 7); emit(q.x, q.y + 2, q.z, { n: 40, color: ['#ffd23f', '#fff3c0', '#8ff5dc'], speed: 6, size: 0.5 }); P.happyT = 1.2; }
  const gl = S.goal; if (gl && gl.active) { gl.star.rotation.y += dt * 2; gl.star.position.y = 5.1 + Math.sin(t * 2) * 0.2; gl.portal.material.opacity = 0.35 + Math.sin(t * 3) * 0.12; if (!S.done && Math.hypot(P.x - gl.x, P.z - gl.z) < 1.9 && Math.abs(P.y - gl.y) < 3) complete(); }
  // pynt
  for (const d of S.decorAnim) { if (d.type === 'sway') d.o.rotation.z = Math.sin(t * 1.2 + d.ph) * 0.06; else if (d.type === 'spinZ') d.o.rotation.z += d.speed * dt; else if (d.type === 'spinY') d.o.rotation.y += d.speed * dt; else if (d.type === 'bob') { d.o.position.y = d.base + Math.sin(t * 0.8 + d.ph) * 0.8; if (d.bx !== undefined) d.o.position.x = d.bx + Math.sin(t * 0.05 + d.ph) * 8; } else if (d.type === 'bird') { const a = t * d.sp + d.ph; d.o.position.set(d.cx + Math.cos(a) * d.R, d.cy + Math.sin(t * 0.7 + d.ph) * 0.8, d.cz + Math.sin(a) * d.R); d.o.rotation.set(0, -a, 0.3); const f = Math.sin(t * 6 + d.ph) * 0.6; d.wings[0].rotation.z = -f; d.wings[1].rotation.z = f; } else if (d.type === 'fly') { const a = t * d.sp + d.ph; const nx = d.cx + Math.sin(a * 1.3) * d.R * Math.cos(a * 0.7), nz = d.cz + Math.cos(a * 0.9) * d.R * 0.8; d.o.rotation.y = Math.atan2(nx - d.o.position.x, nz - d.o.position.z); d.o.position.set(nx, d.cy + 0.6 + Math.sin(a * 2.3) * 0.5, nz); const f = 0.2 + Math.abs(Math.sin(t * 16 + d.ph)) * 1.1; d.wings[0].rotation.z = f; d.wings[1].rotation.z = -f; } else if (d.type === 'drift') { d.o.position.x += d.speed * dt; if (d.o.position.x > 130) d.o.position.x = -130; } }
  updateJuice(dt, P);
  if (S.boss) updateBoss(dt, P);
  // omgivelses-partikler
  const pt = S.def.env.particles; if (S.t % 0.12 < dt) { const a = Math.random() * Math.PI * 2, d = 4 + Math.random() * 16; const x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d - 4;
    if (pt === 'fireflies') emit(x, P.y + Math.random() * 5, z, { n: 1, color: Math.random() < 0.5 ? '#7fffd0' : '#ff8cf2', speed: 0.5, grav: -0.1, life: 3, size: 0.35 });
    else if (pt === 'embers') emit(x, P.y - 2 + Math.random() * 3, z, { n: 1, color: Math.random() < 0.5 ? '#ff6fd8' : '#7ff0ff', speed: 0.3, grav: -0.8, life: 3, size: 0.3 });
    else if (pt === 'snow') emit(x, P.y + 4 + Math.random() * 5, z, { n: 2, color: '#ffffff', speed: 0.35, grav: 0.7, life: 4, size: 0.3 });
    else if (pt === 'lava') emit(x, P.y - 3 + Math.random() * 2, z, { n: 1, color: Math.random() < 0.6 ? '#ff7a1a' : '#ffd23f', speed: 0.4, grav: -1.8, life: 2.6, size: 0.34 });
    else if (pt === 'candy') emit(x, P.y + Math.random() * 5, z, { n: 1, color: ['#ff7cf0', '#7ff7ff', '#fff36b', '#a8ff7a'][Math.floor(Math.random() * 4)], speed: 0.3, grav: -0.2, life: 2.6, size: 0.32 });
    else if (pt === 'stars') emit(x, P.y + Math.random() * 6, z, { n: 1, color: Math.random() < 0.5 ? '#ffffff' : '#ffe36b', speed: 0.1, grav: 0, life: 2.5, size: 0.28 });
    else if (pt === 'workshop') emit(x, P.y - 1.5 + Math.random() * 2, z, { n: 1, color: Math.random() < 0.5 ? '#ffd23f' : '#ff9a2e', speed: 0.3, grav: -1.4, life: 2.6, size: 0.3 });
    else emit(x, P.y + 1 + Math.random() * 5, z, { n: 1, color: '#ffffff', speed: 0.2, grav: 0, life: 2, size: 0.22 }); }
  seaMat.uniforms.t.value = t;
}
// ---------- Sjef ----------
function bossTouch() { const b = S.boss; if (!b || b.state === 'dead' || b.state === 'defeat') return; if (b.state !== 'stunned') hurt(b.s.x, b.s.z); }
function bossStomp() {
  const b = S.boss, P = S.P; if (!b) return;
  const dx = P.x - b.s.x, dz = P.z - b.s.z, d = Math.hypot(dx, dz) || 1;
  if (b.state === 'stunned') { bossHit(); }
  else { P.vy = 13; P.vx = dx / d * 8; P.vz = dz / d * 8; P.grounded = false; sfx.boing(); }
  P.grounded = false; P.ground = null; P.hoverT = HOVER_TIME;
}
function bossHit() {
  const b = S.boss, P = S.P; b.hits++; b.state = 'hurt'; b.t = 0; b.flash = 1; sfx.bossHit(); hooks.shake && hooks.shake(0.5);
  const dx = P.x - b.s.x, dz = P.z - b.s.z, d = Math.hypot(dx, dz) || 1; P.vy = 15; P.vx = dx / d * 9; P.vz = dz / d * 9; P.grounded = false; P.ground = null;
  emit(b.s.x, b.y + 3, b.s.z, { n: 60, color: ['#ffe36b', '#ff4fd8', '#ffffff'], speed: 10, size: 0.6 });
  hooks.boss && hooks.boss(b.hits); progress();
  if (b.hits >= 3) { S.slowT = 1.0; popup('KNOCKOUT!', b.s.x, b.y + 6, b.s.z, '#ff4fd8', 1.4); buzz([60, 40, 120]); b.state = 'defeat'; b.t = 0; sfx.fanfare(); hooks.toast(tf('{0} er slått! ★★★', tr(b.name)), 2500); }
  else hooks.toast(tr(b.hits === 1 ? 'TREFF! 2 igjen!' : 'TREFF! Én til!'), 1500);
}
function updateBoss(dt, P) {
  const b = S.boss, B = b.B, s = b.s; b.t += dt;
  const onArena = Math.hypot(P.x - b.cx, P.z - b.cz) < b.R && P.y > b.y - 1;
  if (b.state === 'sleep') { B.g.position.y = b.y + Math.sin(S.t * 1.5) * 0.05; if (onArena) { b.state = 'roar'; b.t = 0; startMusic('boss'); hooks.boss && hooks.boss(0, true); hooks.toast(tf('{0}! Vent til den er svimmel – hopp så på den glødende kjernen!', tr(b.name.toUpperCase())) + (b.beam ? ' ' + tr('Hopp over laserstrålen!') : ''), 3400); sfx.slam(); } }
  else if (b.state === 'roar') { B.g.position.y = b.y + Math.abs(Math.sin(b.t * 14)) * 0.15; if (b.t > 1.6) { b.state = 'walk'; b.t = 0; } }
  else if (b.state === 'walk') {
    const ty = Math.atan2(P.x - s.x, P.z - s.z); b.yaw += angDiff(b.yaw, ty) * Math.min(1, dt * 1.8);
    const sp = 2.0 + b.hits * 0.45; let nx = s.x + Math.sin(b.yaw) * sp * dt, nz = s.z + Math.cos(b.yaw) * sp * dt;
    const dc = Math.hypot(nx - b.cx, nz - b.cz); if (dc > b.R - 3) { nx = b.cx + (nx - b.cx) / dc * (b.R - 3); nz = b.cz + (nz - b.cz) / dc * (b.R - 3); }
    s.x = nx; s.z = nz; B.legs.forEach((l, i) => l.rotation.x = Math.sin(S.t * 8 + i * 1.1) * 0.35);
    if (b.t > 3.6 - b.hits * 0.6) { b.state = 'slam'; b.t = 0; }
    if (Math.hypot(P.x - s.x, P.z - s.z) < 2.6 && P.y < b.y + 2.4) hurt(s.x, s.z);
  }
  else if (b.state === 'slam') {
    const k = b.t; B.g.position.y = b.y + (k < 0.55 ? Math.sin(k / 0.55 * Math.PI / 2) * 1.8 : Math.max(0, 1.8 - (k - 0.55) * 14));
    if (k < 0.3) b.slammed = false; if (k > 0.68 && !b.slammed) { b.slammed = true; bossWaves(b); sfx.slam(); hooks.shake && hooks.shake(0.5); emit(s.x, b.y + 0.3, s.z, { n: 40, color: [BOSSK[b.kind].wave, '#ffffff'], speed: 8, flat: true, size: 0.6 }); }
    if (k > 1.0) { b.state = 'stunned'; b.t = 0; hooks.toast(tr('Den er svimmel! Hopp på den glødende kjernen!'), 1800); }
  }
  else if (b.state === 'stunned') { b.lower += (1 - b.lower) * Math.min(1, dt * 6); if (b.t > 5.0) { b.state = 'walk'; b.t = 0; } }
  else if (b.state === 'hurt') { b.lower += (0 - b.lower) * Math.min(1, dt * 6); B.g.position.y = b.y + Math.abs(Math.sin(b.t * 20)) * 0.2; if (b.t > 1.2) { b.state = 'walk'; b.t = 0; } }
  else if (b.state === 'defeat') { B.g.rotation.z = Math.sin(b.t * 30) * 0.05 * (2.5 - b.t); if (S.t % 0.15 < dt) { emit(s.x + (Math.random() - 0.5) * 4, b.y + 2 + Math.random() * 2, s.z + (Math.random() - 0.5) * 4, { n: 30, color: ['#ffe36b', '#ff4fd8', '#40e8ff', '#ffffff'], speed: 8, size: 0.6 }); sfx.pop(); }
    if (b.t > 2.4) { b.state = 'dead'; B.g.visible = false; s.active = false; confetti(s.x, b.y + 3, s.z, 120, 10); hooks.boss && hooks.boss(3, false); const cap = W.bot(s.x, b.y, s.z, { captain: true, color: b.capCol }); cap.capName = b.cap; cap.drop = 12; b.wq.forEach(q => { q.done = true; q.m.visible = false; }); S.fwT = 3.2; popCoins(s.x, b.y + 5, s.z, 24); hooks.shake && hooks.shake(0.4); W.goal(b.cx, b.y, b.cz - 8, true); startMusic(S.def.music); } }
  if (b.state !== 'stunned' && b.state !== 'hurt') b.lower += (0 - b.lower) * Math.min(1, dt * 4);
  // visuelt
  if (b.state !== 'slam' && b.state !== 'roar' && b.state !== 'hurt' && b.state !== 'sleep') B.g.position.y = b.y;
  B.g.position.x = s.x; B.g.position.z = s.z; B.g.rotation.y = b.yaw; B.body.position.y = -b.lower * 1.05;
  s.y = b.y + 2.9 - b.lower * 0.95;
  B.plates.forEach((p, i) => { const sd = i ? -1 : 1; p.position.x = sd * b.lower * 1.6; p.position.y = 3.1 + b.lower * 0.5; p.rotation.z = -sd * b.lower * 0.7; });
  { const walk = b.state === 'walk', st = b.state === 'stunned'; B.mands.forEach(m => { m.rotation.z = m.userData.s * (0.5 + Math.sin(S.t * (walk ? 9 : 3.5)) * 0.3); }); B.bulbs.forEach((q, i) => q.scale.setScalar(1 + Math.sin(S.t * 6 + i * 2) * 0.25)); B.head.rotation.y = walk ? Math.sin(S.t * 2) * 0.12 : 0; B.head.rotation.x = st ? 0.25 : 0; B.vents.forEach((v, i) => { v.material.opacity = 0.45 + 0.45 * Math.max(0, Math.sin(S.t * (walk ? 9 : st ? 16 : 4) + i)); }); B.body.rotation.x = b.state === 'hurt' ? -0.35 * Math.max(0, 1 - b.t * 2.5) : 0; } B.seam.visible = b.lower < 0.3; B.coreLight.intensity = b.state === 'stunned' ? 25 : 0;
  const ce = b.state === 'stunned' ? 3 + Math.sin(S.t * 14) * 1.5 : 1.2; B.core.material.emissiveIntensity = ce; B.core.scale.setScalar(b.state === 'stunned' ? 1.15 + Math.sin(S.t * 10) * 0.08 : 0.9);
  b.flash = Math.max(0, b.flash - dt * 2); B.shell.emissive.setRGB(b.flash, b.flash * 0.3, b.flash * 0.8);
  b.dizzy.visible = b.state === 'stunned'; if (b.dizzy.visible) { b.dizzy.position.set(s.x, s.y + 1.6, s.z); b.dizzy.rotation.y += dt * 4; }
  for (const q of b.wq) { if (q.done) continue; if (q.d > 0) { q.d -= dt; continue; } q.m.visible = true; q.r += dt * 9 * q.dir; const ox = q.dir > 0 ? s.x : b.cx, oz = q.dir > 0 ? s.z : b.cz; q.m.position.set(ox, b.y + 0.25, oz); q.m.scale.setScalar(Math.max(0.1, q.r)); q.m.material.opacity = q.dir > 0 ? Math.max(0, 1 - q.r / b.R) : 0.9; const d = Math.hypot(P.x - ox, P.z - oz); if (P.grounded && Math.abs(d - q.r) < 0.5 && P.y < b.y + 0.5) hurt(s.x, s.z); if (q.r > b.R || q.r < 1.2) { q.done = true; q.m.visible = false; } }
  if (b.beam) { const on = b.state === 'walk'; b.beam.visible = on; if (on) { const live = b.t > 0.7; b.beamA += dt * (0.9 + 0.35 * b.hits) * (live ? 1 : 0.3); const L = b.R - 1.5, ca = Math.cos(b.beamA), sa = Math.sin(b.beamA); b.beam.scale.set(L, live ? 1 : 0.35, live ? 1 : 0.35); b.beam.position.set(s.x + ca * L / 2, b.y + 0.55, s.z + sa * L / 2); b.beam.rotation.y = -b.beamA;
    if (live) { const rx = P.x - s.x, rz = P.z - s.z, tt = rx * ca + rz * sa, perp = Math.abs(-rx * sa + rz * ca); if (tt > 1.2 && tt < L && perp < 0.5 && P.y < b.y + 1.0) hurt(s.x, s.z); if (S.t % 0.08 < dt) emit(s.x + ca * L, b.y + 0.55, s.z + sa * L, { n: 2, color: ['#ffe36b', '#ffffff'], speed: 2, size: 0.4, life: 0.4 }); } } }
  if (b.state === 'stunned' && P.hovering && Math.hypot(P.x - s.x, P.z - s.z) < 1.8 && P.y > s.y - 0.5) { b.laser += dt; if (S.t % 0.05 < dt) emit(s.x, s.y + 0.4, s.z, { n: 4, color: ['#7ff7ff', '#ffe36b'], speed: 3 }); if (b.laser > 0.35) { b.laser = 0; bossHit(); } }
}
function complete() {
  S.done = true; hoverHum(false); sfx.fanfare(); confetti(S.P.x, S.P.y + 2, S.P.z, 140, 10); if (fxS) fxS.win(equipped.win || 'konfetti', S.P.x, S.P.y, S.P.z); S.P.danceT = 99; S.P.vx = S.P.vz = 0;
  setTimeout(() => hooks.complete({ wi: S.wi, stats: Object.assign({}, S.stats), rescued: rescued(), total: totalBots(), bots: S.bots.filter(b => !b.golden && !b.captain).map(b => b.state !== 'stuck') }), 1600);
}


// ---------- Helten: animasjon ----------
function swooshGeo(r0, r1, arc, segs, colA, colB, tilt = 0.12) {
  const pos = [], col = [], idx = []; const cA = new THREE.Color(colA), cB = new THREE.Color(colB), cc = new THREE.Color();
  for (let i = 0; i <= segs; i++) { const k = i / segs, a = k * arc, c = Math.cos(a), s = -Math.sin(a); const f = Math.pow(k, 1.5);
    pos.push(c * r0, tilt, s * r0, c * r1, -tilt * 0.3, s * r1);
    cc.copy(cA).lerp(cB, Math.pow(k, 3)); const al = 0.15 + 0.85 * Math.pow(k, 1.2); col.push(cc.r, cc.g, cc.b, al * 0.55, cc.r, cc.g, cc.b, al);
    if (i < segs) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); return g;
}
function swooshMat() { return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); }
function ensureFx(h) {
  if (h.fx) return h.fx;
  const fx = { tap: [], big: [] };
  for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(swooshGeo(0.8, 1.5, Math.PI * 1.15, 48, '#ff8a00', '#ffe36b'), swooshMat()); const rim = new THREE.Mesh(swooshGeo(1.36, 1.56, Math.PI * 1.15, 48, '#ffc23a', '#ffffff', 0.0), swooshMat()); rim.material.blending = THREE.AdditiveBlending; m.add(rim); m.position.y = 0.72; m.visible = false; m.renderOrder = 5; h.root.add(m); fx.tap.push(m); }
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(swooshGeo(1.05, 2.3, Math.PI * 1.3, 56, i === 1 ? '#ffb000' : '#ff7a00', i === 1 ? '#fff0b0' : '#ffe14a', 0.25), swooshMat()); const rim = new THREE.Mesh(swooshGeo(2.12, 2.34, Math.PI * 1.3, 56, '#ffc23a', '#ffffff', 0.0), swooshMat()); rim.material.blending = THREE.AdditiveBlending; m.add(rim); m.position.y = 0.35 + i * 0.4; m.visible = false; m.renderOrder = 5; h.root.add(m); fx.big.push(m); }
  fx.disc = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.18, 48), new THREE.MeshBasicMaterial({ color: '#ffb800', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); fx.disc.rotation.x = -Math.PI / 2; fx.disc.position.y = 0.08; fx.disc.visible = false; h.root.add(fx.disc);
  h.fx = fx; return fx;
}
const easeOut = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
function updateHero(dt, P) {
  const h = hero, b = h.body; const sp = Math.hypot(P.vx, P.vz); const fx = ensureFx(h);
  h.root.position.set(P.x, P.y, P.z); h.root.rotation.y = P.yaw;
  const yawRate = angDiff(P.prevYaw ?? P.yaw, P.yaw) / Math.max(dt, 1e-4); P.prevYaw = P.yaw; P.bank = (P.bank || 0) + (Math.max(-0.32, Math.min(0.32, -yawRate * 0.05 * Math.min(1, sp / 4))) - (P.bank || 0)) * Math.min(1, dt * 8);
  P.happyT = (P.happyT || 0) - dt;
  // øyne
  let eye = 'normal';
  if (P.hurtT > 0.3) eye = 'hurt'; else if (P.hurtT > 0 || P.fallT > 0.2 || (!P.grounded && !P.hovering && P.vy < -15)) eye = 'wide'; else if (P.punchT > 0 || P.spinT > 0 || P.dashT > 0) eye = 'determined'; else if (P.danceT > 0 || P.happyT > 0) eye = 'happy';
  h.blinkT -= dt; if (eye === 'normal' && h.blinkT < 0.12) eye = 'blink'; if (h.blinkT < 0) h.blinkT = 2.2 + Math.random() * 2.5;
  h.setEye(eye);
  // blikk: mot nærmeste mini-bot, ellers inn i svingen
  let lx = Math.max(-1, Math.min(1, yawRate * 0.12)), ly = !P.grounded ? (P.vy < -4 ? -0.6 : 0.3) : 0; let near = null, nd = 8;
  for (const m of S.bots) { if (m.state !== 'stuck') continue; const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < nd) { nd = d; near = m; } }
  if (near) { const rel = angDiff(P.yaw, Math.atan2(near.x - P.x, near.z - P.z)); lx = Math.max(-1, Math.min(1, rel * 0.9)); ly = Math.max(-1, Math.min(1, (near.y - P.y) * 0.3)); }
  else if (P.idleT > 2.5) { lx = Math.sin(S.t * 0.9) * 0.9; ly = Math.sin(S.t * 0.6) * 0.3; }
  h.look(lx, ly, dt);
  // kropp
  const t = S.t; let bob = 0; b.rotation.set(0, 0, 0); b.position.x = 0;
  const [la, ra] = h.arms, [ll, rl] = h.legs;
  h.headG.rotation.x = 0; h.headG.rotation.z = 0;
  if (P.danceT > 0) { b.rotation.y = Math.sin(t * 10) * 0.6 + (S.done ? t * 6 : 0); bob = Math.abs(Math.sin(t * 12)) * 0.25; la.rotation.set(0, 0, -2.6 + Math.sin(t * 16) * 0.4); ra.rotation.set(0, 0, 2.6 - Math.sin(t * 16) * 0.4); ll.rotation.x = Math.sin(t * 12) * 0.4; rl.rotation.x = -Math.sin(t * 12) * 0.4; }
  else if (!P.grounded) {
    if (P.hovering) { ll.rotation.set(0.05, 0, 0.12); rl.rotation.set(0.05, 0, -0.12); la.rotation.set(0.2, 0, -1.1 + Math.sin(t * 20) * 0.06); ra.rotation.set(0.2, 0, 1.1 - Math.sin(t * 20) * 0.06); b.rotation.x = 0.12 + sp * 0.015; b.rotation.z = P.bank; bob = Math.sin(t * 14) * 0.02; }
    else if (P.vy > 0) { ll.rotation.set(-1.0, 0, 0); rl.rotation.set(0.35, 0, 0); la.rotation.set(-0.3, 0, -2.3); ra.rotation.set(-0.3, 0, 2.3); b.rotation.x = -0.08; }
    else { const f = Math.sin(t * 18) * 0.15; ll.rotation.set(-0.3 + f, 0, 0); rl.rotation.set(0.2 - f, 0, 0); la.rotation.set(-1.2, 0, -1.1 + f); ra.rotation.set(-1.2, 0, 1.1 - f); b.rotation.x = 0.05; }
  } else if (sp > 0.5) {
    P.walkPh += dt * (6 + sp * 1.35); const s = Math.sin(P.walkPh); const amp = Math.min(1.1, 0.5 + sp * 0.08); bob = Math.abs(Math.cos(P.walkPh)) * (0.09 + sp * 0.011);
    ll.rotation.set(s * 0.9 * amp, 0, 0); rl.rotation.set(-s * 0.9 * amp, 0, 0); la.rotation.set(-s * 1.0 * amp, 0, -0.35); ra.rotation.set(s * 1.0 * amp, 0, 0.35);
    b.rotation.x = 0.1 + sp * 0.022; b.rotation.z = P.bank + Math.sin(P.walkPh) * 0.1; b.rotation.y = Math.sin(P.walkPh) * 0.08; h.headG.rotation.x = -b.rotation.x * 0.5 + Math.abs(Math.sin(P.walkPh)) * 0.06; h.headG.rotation.z = -Math.sin(P.walkPh) * 0.09;
    if (Math.sin(P.walkPh) * Math.sin(P.walkPh - dt * 12) < 0) { const side = Math.sin(P.walkPh) > 0 ? 1 : -1; const cx = Math.cos(P.yaw) * side * 0.15, cz = -Math.sin(P.yaw) * side * 0.15; emit(P.x + cx, P.y + 0.08, P.z + cz, { n: sp > 5 ? 5 : 3, color: ['#ffd23f', '#fff3c0', h.jetColor === 'rainbow' ? '#ff8ad8' : h.jetColor], speed: 1.4, flat: true, size: 0.32, life: 0.5, grav: -0.6 }); }
  } else {
    bob = Math.sin(t * 2.4) * 0.025; ll.rotation.set(0, 0, 0); rl.rotation.set(0, 0, 0); la.rotation.set(Math.sin(t * 1.3) * 0.05, 0, -0.32); ra.rotation.set(-Math.sin(t * 1.3) * 0.05, 0, 0.32); P.idleT += dt;
    if (P.idleT > 2.5) h.headG.rotation.y += (Math.sin(t * 0.9) * 0.45 - h.headG.rotation.y) * Math.min(1, dt * 3);
    const wv = P.idleT % 9; if (P.idleT > 4.5 && wv > 4.5 && wv < 7.5) { ra.rotation.set(0, 0, 2.5 + Math.sin(t * 9) * 0.4); b.rotation.y = 0.3; h.setEye(h.blinkT < 0.12 ? 'blink' : 'happy'); bob = Math.abs(Math.sin(t * 4.5)) * 0.06; }
  }
  if (sp > 0.5 || !P.grounded) { P.idleT = 0; h.headG.rotation.y *= 0.85; }
  // SPINN-SLAG (trykk) og SUPERSPINN (hold)
  fx.tap.forEach(m => m.visible = false); fx.big.forEach(m => m.visible = false); fx.disc.visible = false;
  let attack = false;
  if (P.spinT > 0) {
    attack = true; const k = 1 - P.spinT / SPIN_TIME; const ang = easeOut(k) * Math.PI * 6;
    b.rotation.y = ang; b.rotation.x = 0; b.rotation.z = 0; la.rotation.set(0, 0, -1.55); ra.rotation.set(0, 0, 1.55); ll.rotation.set(0, 0, 0.25); rl.rotation.set(0, 0, -0.25); bob = 0.12 + Math.sin(k * Math.PI) * 0.25;
    const op = Math.sin(Math.min(1, k * 1.15) * Math.PI);
    fx.big.forEach((m, i) => { m.visible = true; m.rotation.y = ang * (1 + i * 0.12) - Math.PI * 1.3 + i * 2.1; m.material.opacity = op; m.children[0].material.opacity = op; m.scale.setScalar(0.85 + k * 0.45 + i * 0.06); });
    fx.disc.visible = true; fx.disc.material.opacity = op * 0.85; fx.disc.scale.setScalar(1 + k * 1.6);
    if (S.t % 0.03 < dt) { const a = P.yaw + ang; emit(P.x + Math.sin(a) * 2.2, P.y + 0.4 + Math.random() * 1.0, P.z + Math.cos(a) * 2.2, { n: 3, color: ['#ffe36b', '#ffb02e', '#ffffff'], speed: 2, grav: -1, size: 0.45, life: 0.45 }); }
  } else if (P.punchT > 0) {
    attack = true; const k = 1 - P.punchT / PUNCH_TIME; const ang = easeOut(k) * Math.PI * 2;
    b.rotation.y = ang; la.rotation.set(-0.1, 0, -1.5); ra.rotation.set(-0.1, 0, 1.5); bob = Math.sin(k * Math.PI) * 0.18;
    const op = Math.sin(Math.min(1, k * 1.2) * Math.PI);
    fx.tap.forEach((m, i) => { m.visible = true; m.scale.setScalar(0.9 + k * 0.35); m.rotation.y = ang - Math.PI * 1.15 + i * Math.PI; m.material.opacity = op; m.children[0].material.opacity = op; });
    if (k < 0.18 && !P.punchFx) { P.punchFx = true; emit(P.x, P.y + 0.75, P.z, { n: 18, color: ['#ffb02e', '#ffe36b', '#ffffff'], speed: 6, flat: true, size: 0.4, life: 0.4, grav: 0 }); }
  } else P.punchFx = false;
  if (P.held && !attack) { la.rotation.set(0, 0, -2.72); ra.rotation.set(0, 0, 2.72); if (P.grounded && sp > 0.5) { la.rotation.x = Math.sin(P.walkPh) * 0.18; ra.rotation.x = -Math.sin(P.walkPh) * 0.18; } b.rotation.x *= 0.4; b.rotation.y = 0; h.setEye(P.hurtT > 0 ? eye : 'happy'); }
  if (P.throwT > 0 && !attack) { const k = 1 - P.throwT / 0.32; la.rotation.set(-2.7 + k * 1.9, 0, -0.35); ra.rotation.set(-2.7 + k * 1.9, 0, 0.35); b.rotation.x = 0.05 + Math.sin(k * Math.PI) * 0.35; h.setEye('determined'); }
  // fjær-armene strekker seg: lange når noe bæres, spretne i slag og kast
  h.stretch(P.held && !attack ? 3.3 : P.throwT > 0 ? 3.0 : P.spinT > 0 ? 1.9 : P.punchT > 0 ? 1.7 : !P.grounded && P.vy > 0 ? 1.25 : 1, dt); h.antenna.visible = !h.hatClosed && !(P.held && !attack);
  // svimmel: sjangler med små stjerner rundt hodet
  if (!h.dizzy) { h.dizzy = new THREE.Group(); h.dizzy.position.y = 1.62; for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(coinGeo, coinMat); st.scale.setScalar(0.32); st.position.set(Math.cos(i * 1.571) * 0.52, 0, Math.sin(i * 1.571) * 0.52); h.dizzy.add(st); } h.root.add(h.dizzy); }
  P.dizT = P.hurtT > 0.3 ? 1.3 : Math.max(0, (P.dizT || 0) - dt); h.dizzy.visible = P.dizT > 0; if (P.dizT > 0) { h.dizzy.rotation.y = t * 7; const q = Math.min(1, P.dizT); b.rotation.z += Math.sin(t * 11) * 0.22 * q; h.headG.rotation.z += Math.sin(t * 11 + 1) * 0.2 * q; }
  h.fists.forEach(f => { f.visible = attack; if (attack) f.scale.setScalar(1 + Math.sin(t * 40) * 0.15); });
  la.children[1].scale.setScalar(attack ? 1.3 : 1); ra.children[1].scale.setScalar(attack ? 1.3 : 1);
  if (P.dashT > 0) { b.rotation.x = 0.7; la.rotation.set(1.2, 0, -0.4); ra.rotation.set(1.2, 0, 0.4); }
  // squash & stretch
  P.landSq += (0 - P.landSq) * Math.min(1, dt * 9); const sq = P.landSq; const air = P.grounded ? 0 : Math.max(-0.14, Math.min(0.16, P.vy * 0.011));
  b.scale.set(1 + sq * 0.4 - air * 0.5, 1 - sq * 0.45 + air, 1 + sq * 0.4 - air * 0.5); b.position.y = bob;
  // fjær-antenne (to ledd, reagerer på fart, hopp og sving)
  const ta = -(P.vy * 0.03) - sp * 0.045 + (attack ? 0 : 0); h.antVel += (ta - h.antRot) * 90 * dt; h.antVel *= Math.exp(-dt * 4.5); h.antRot += h.antVel * dt;
  const tz = -yawRate * 0.03 + (attack ? 0.5 : 0); h.antVelZ += (Math.max(-0.6, Math.min(0.6, tz)) - h.antRotZ) * 90 * dt; h.antVelZ *= Math.exp(-dt * 4.5); h.antRotZ += h.antVelZ * dt;
  h.antenna.rotation.x = h.antRot; h.antenna.rotation.z = h.antRotZ + Math.sin(t * 3) * 0.04; h.antTip.rotation.x = h.antRot * 0.9; h.antTip.rotation.z = h.antRotZ * 0.9;
  h.bulb.scale.setScalar(1 + Math.sin(t * 4) * 0.12 + (attack ? 0.3 : 0)); h.chest.scale.setScalar(1 + Math.sin(t * 3) * 0.12); h.chestHalo.material.opacity = 0.13 + Math.sin(t * 3) * 0.06;
  if (h.hatSlot.children[0] && h.hatSlot.children[0].userData.spin) h.hatSlot.children[0].userData.spin.rotation.y += dt * 18 * (h.hatSlot.children[0].userData.spinK || 1);
  // jetpack-klaffer åpner seg ved sveving
  const fo = (P.hovering || P.dashT > 0) ? 1 : 0; h.flaps.forEach((f, i) => { const s = i ? 1 : -1; f.userData.o = (f.userData.o || 0) + (fo - (f.userData.o || 0)) * Math.min(1, dt * 12); f.rotation.z = s * f.userData.o * 0.9; });
  h.soles.forEach(s => s.scale.setScalar(1 + fo * 0.4));
  // jet-stråler
  const gy = groundBelow(P.x, P.y, P.z); const depth = Math.max(0.6, Math.min(7, P.y - gy));
  const rainbow = h.jetColor === 'rainbow'; const jc = rainbow ? new THREE.Color().setHSL((t * 0.8) % 1, 1, 0.6) : null;
  h.jetBeams.forEach(g => { g.visible = P.hovering || P.dashT > 0; if (g.visible) { const L = P.hovering ? depth : 1.4; g.scale.set(1 + Math.sin(t * 50) * 0.15, L, 1 + Math.sin(t * 50) * 0.15); g.rotation.x = P.dashT > 0 ? -1.2 : 0; if (jc) g.children[0].material.color.copy(jc); } });
  heroLight.intensity = P.hovering ? 8 : (P.dashT > 0 ? 6 : (attack ? 5 : 0)); heroLight.position.set(P.x, P.y + (attack ? 0.8 : -0.2), P.z); heroLight.color.set(attack ? '#ffc23a' : (rainbow ? jc : h.jetColor));
  if (P.hovering && S.t % 0.03 < dt) { const col = rainbow ? '#' + jc.getHexString() : h.jetColor; emit(P.x, gy + 0.1, P.z, { n: 3, color: [col, '#ffffff'], speed: 2.5, flat: true, size: 0.4, life: 0.5 }); emit(P.x, P.y - 0.2, P.z, { n: 2, color: [col, '#ffffff'], speed: 0.6, grav: 6, size: 0.3, life: 0.4 }); }
  if (P.hovering && depth < 6.5 && S.t - (P.sprayT || 0) > 0.11) { P.sprayT = S.t; S.stats.sprays = (S.stats.sprays || 0) + 1; const sea = S.def.env.sea; const ov = gy <= sea.y + 0.01; const col = rainbow ? '#' + jc.getHexString() : h.jetColor;
    if (ov && !sea.cloud) { ringFx(P.x, sea.y + 0.3, P.z, '#ffffff', 0.45, 0.6, 2.4); emit(P.x, sea.y + 0.35, P.z, { n: 7, color: ['#ffffff', '#c8fbff', sea.shallow], speed: 3.2, up: 5.5, size: 0.5, grav: 15, life: 0.65 }); }
    else if (!ov) { ringFx(P.x, gy + 0.08, P.z, col, 0.32, 0.5, 2.1); emit(P.x, gy + 0.15, P.z, { n: 2, color: ['#fff3c0', col], speed: 2.2, flat: true, size: 0.3, life: 0.45, grav: 0 }); } }
  // blink ved usårbarhet
  h.root.visible = !(P.inv > 0 && P.hp > 0 && Math.floor(t * 16) % 2 === 0 && P.inv < INV_TIME - 0.1);
  // tydelig skygge + landingsring rett under helten
  const hh = Math.max(0, P.y - gy); const overVoid = gy <= S.def.env.sea.y + 0.01;
  heroBlob.position.set(P.x, gy + 0.04, P.z); heroBlob.scale.setScalar(Math.max(0.55, 1.05 - hh * 0.05)); heroBlob.material.opacity = Math.max(0.3, 0.55 - hh * 0.025);
  landRing.visible = !P.grounded && hh > 0.35; if (landRing.visible) { landRing.position.set(P.x, gy + 0.06, P.z); const pk = 1 + Math.sin(t * 10) * 0.06; landRing.scale.setScalar(pk * Math.max(0.75, 1.15 - hh * 0.04)); landRing.material.color.set(overVoid ? '#ff6a3d' : '#ffffff'); landDot.material.color.set(overVoid ? '#ff6a3d' : '#ffc94a'); }
  // hint-pil
  hintArrow.visible = P.hintT > 0 && !!S.hintTarget; if (hintArrow.visible) { const tg = S.hintTarget; hintArrow.position.set(P.x, P.y + 2.3 + Math.sin(t * 6) * 0.1, P.z); hintArrow.rotation.y = Math.atan2(tg.x - P.x, tg.z - P.z); hintArrow.scale.setScalar(1 + Math.sin(t * 8) * 0.1); }
}
// ---------- Kamera ----------
let shakeAmt = 0; export function shake(a) { shakeAmt = Math.max(shakeAmt, a); }
function updateCamera(dt, P) {
  const C = S.cam;
  C.yaw += input.camDX; C.pitch = Math.max(0.12, Math.min(1.1, C.pitch + input.camDY)); input.camDX = 0; input.camDY = 0;
  if (input.camKey) { C.yaw += input.camKey * dt * 2.2; input.lastCamInput = S.t; }
  const sp = Math.hypot(P.vx, P.vz);
  if (S.t - input.lastCamInput > 1.6 && sp > 2 && !S.done) { const my = Math.atan2(-P.vx, -P.vz); const d = angDiff(C.yaw, my); if (Math.abs(d) < 2.0) C.yaw += d * Math.min(1, dt * 0.9) * Math.min(1, sp / RUN); }
  C.dist += (camDist() - C.dist) * Math.min(1, dt * 2);
  const ty = P.grounded ? P.y : Math.min(C.ty - 1.4 + 0.0, P.y) ; const aimY = (P.grounded || P.y < C.ty - 1.4 - 0.5 ? P.y : C.ty - 1.4);
  C.tx += (P.x - C.tx) * Math.min(1, dt * 8); C.tz += (P.z - C.tz) * Math.min(1, dt * 8); C.ty += (aimY + 1.4 - C.ty) * Math.min(1, dt * (P.grounded ? 5 : 2.5));
  if (P.y > C.ty + 1.5) C.ty += (P.y - 1.5 - C.ty) * Math.min(1, dt * 6);
  const cp = Math.cos(C.pitch), spp = Math.sin(C.pitch);
  camera.position.set(C.tx + Math.sin(C.yaw) * cp * C.dist, C.ty + spp * C.dist, C.tz + Math.cos(C.yaw) * cp * C.dist);
  if (shakeAmt > 0) { camera.position.x += (Math.random() - 0.5) * shakeAmt; camera.position.y += (Math.random() - 0.5) * shakeAmt; shakeAmt = Math.max(0, shakeAmt - dt * 1.5); }
  camera.lookAt(C.tx, C.ty + 0.3, C.tz);
  S.fovKick = (S.fovKick || 0) * Math.exp(-dt * 2.2); camera.fov = (innerHeight > innerWidth ? 62 : 55) + S.fovKick; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  const L = new V3(...S.def.env.sunDir).normalize(); sun.position.set(P.x + L.x * 40, P.y + L.y * 40, P.z + L.z * 40); sun.target.position.set(P.x, P.y, P.z - 4);
}
export function render() { if (scene) renderer.render(scene, camera); }
export function renderInfo() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; }
export function heroPlayerPos() { return S.P; }


// ---------- Plukk opp & kast ----------
const TG = 22;
const THROW_SETS = { tropic: ['coconut', 'beach', 'crate', 'block', 'boulder'], ice: ['snowball', 'iceblock', 'frostbarrel'], fire: ['tnt', 'magma', 'core'], candy: ['tnt', 'gumdrop', 'core'], space: ['plasma', 'asteroid', 'cell'] };
const THR = {
  coconut: { r: 0.3, cols: ['#c98a4a', '#ffffff', '#7a4a28'] }, beach: { r: 0.36, cols: ['#ff3b5c', '#ffd21f', '#1e8bff'] }, crate: { r: 0.32, cols: ['#d8a060', '#ffe36b', '#ffffff'] }, block: { r: 0.3, cols: ['#ff4f6a', '#3fd0ff', '#ffd23f'] }, boulder: { r: 0.34, cols: ['#c8b9a8', '#ffffff', '#8f8172'] },
  snowball: { r: 0.32, cols: ['#ffffff', '#bfefff', '#7ff0ff'] }, iceblock: { r: 0.32, cols: ['#8fe8ff', '#ffffff', '#3fb0ff'] }, frostbarrel: { r: 0.33, cols: ['#3fb0ff', '#ffffff', '#bfefff'] },
  magma: { r: 0.33, cols: ['#ff7a1a', '#ffd23f', '#ff3a1a'] }, tnt: { r: 0.33, cols: ['#ff3a1a', '#ffd23f', '#ffffff'], blast: true }, gumdrop: { r: 0.32, cols: ['#ff3a6a', '#7cff6b', '#ffd23f'] }, core: { r: 0.3, cols: ['#40e8ff', '#ffffff', '#7ff7ff'] },
  plasma: { r: 0.3, cols: ['#ff4fd8', '#ffffff', '#a26bff'] }, asteroid: { r: 0.35, cols: ['#b8b2d0', '#ffffff', '#7a6ad8'] }, cell: { r: 0.3, cols: ['#ffd23f', '#ffffff', '#40e8ff'] },
};
export function throwMesh(kind) {
  const g = new THREE.Group(); const sm = (k, o) => M('th' + k, () => new THREE.MeshStandardMaterial(o)); const A = m => { g.add(m); return m; };
  switch (kind) {
    case 'coconut': { const m = A(new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), sm('coco', { color: '#7a4a28', roughness: 0.85 }))); m.scale.set(1, 1.1, 0.95); for (let i = 0; i < 3; i++) { const d = A(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), sm('cocod', { color: '#2a160a' }))); d.position.set(Math.cos(i * 2.1) * 0.08, 0.31, Math.sin(i * 2.1) * 0.08); } break; }
    case 'beach': A(new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 16), M('thbeach', () => new THREE.MeshPhysicalMaterial({ map: beachTex(), roughness: 0.3, clearcoat: 1 })))); break;
    case 'crate': A(new THREE.Mesh(gmc('crateS', () => new THREE.BoxGeometry(0.6, 0.6, 0.6)), crateMat())); break;
    case 'block': { const cols = ['#e8503c', '#2f9fd8', '#f5b21e', '#5cb83c', '#8a6be0', '#f0813a']; A(new THREE.Mesh(roundedBox(0.52, 0.52, 0.52, 0.06, 2), cols.map((c, i) => toyBlockMat(c, i)))); break; }
    case 'boulder': { const m = A(new THREE.Mesh(boulderGeo(1, '#e9d9c4'), M('throck', () => new THREE.MeshStandardMaterial({ map: texOf('rock'), color: '#f0dcc6', vertexColors: true, roughness: 0.85 })))); m.scale.setScalar(0.36); break; }
    case 'snowball': A(new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 2), sm('snow', { color: '#ffffff', roughness: 0.7, emissive: '#cfefff', emissiveIntensity: 0.25 }))); break;
    case 'iceblock': A(new THREE.Mesh(roundedBox(0.56, 0.56, 0.56, 0.08, 2), M('thice', () => new THREE.MeshPhysicalMaterial({ color: '#8fe8ff', emissive: '#1a6ab0', emissiveIntensity: 0.35, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 })))); break;
    case 'frostbarrel': { A(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.6, 18), sm('fbar', { color: '#2f8ae8', metalness: 0.6, roughness: 0.3 }))); for (const yy of [-0.2, 0.2]) { const t = A(new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.03, 6, 22), sm('fband', { color: '#ffffff', metalness: 0.5, roughness: 0.3 }))); t.rotation.x = Math.PI / 2; t.position.y = yy; } const c = A(new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), sm('snow', { color: '#ffffff', roughness: 0.7, emissive: '#cfefff', emissiveIntensity: 0.25 }))); c.scale.y = 0.35; c.position.y = 0.3; break; }
    case 'magma': A(new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), sm('magma', { color: '#3a1a10', emissive: '#ff4a00', emissiveIntensity: 0.75, roughness: 0.6, flatShading: true }))); break;
    case 'tnt': { const m = A(model('bomb', 0.74)); m.position.y = -0.34; const sp = A(new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#ffb02e', blending: THREE.AdditiveBlending, depthWrite: false }))); sp.scale.setScalar(0.4); sp.position.set(0.05, 0.42, 0); g.userData.spark = sp; break; }
    case 'gumdrop': { const c = ['#ff3a6a', '#7cff6b', '#ffd23f', '#a26bff'][Math.floor(Math.random() * 4)]; const m = A(new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('thgum' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1, sheen: 1 })))); m.scale.y = 1.15; m.position.y = -0.18; const b = A(new THREE.Mesh(new THREE.CircleGeometry(0.34, 18), M('thgum' + c, () => null))); b.rotation.x = Math.PI / 2; b.position.y = -0.18; break; }
    case 'core': { A(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 16, 1, true), M('thglass', () => new THREE.MeshPhysicalMaterial({ color: '#bff8ff', transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide })))); A(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), glowMat('#40e8ff'))); for (const s of [-1, 1]) { const c = A(new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 16), sm('cap', { color: '#3a4466', metalness: 0.8, roughness: 0.3 }))); c.position.y = s * 0.24; } break; }
    case 'plasma': { const m = A(model('battery', 0.8)); m.position.y = -0.36; const h = A(new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#ffb84a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.45 }))); h.scale.setScalar(1.2); break; }
    case 'asteroid': A(new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), sm('ast', { color: '#8a84a8', roughness: 0.85, flatShading: true }))); break;
    case 'cell': { A(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.3, 6, 14), sm('cell', { color: '#2a3352', metalness: 0.7, roughness: 0.3 }))); const b = A(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.04, 8, 24), glowMat('#ffd23f'))); b.rotation.x = Math.PI / 2; const b2 = b.clone(); b2.position.y = 0.12; A(b2); const b3 = b.clone(); b3.position.y = -0.12; A(b3); break; }
  }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#ffffff', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 })); gl.scale.setScalar(0.5); gl.position.set(0.16, 0.24, 0.16); g.add(gl); g.userData.glint = gl;
  shadowAll(g, false); return g;
}
Object.assign(W, {
  throwable(kind, x, y, z) {
    const info = THR[kind] || THR.coconut; const g = throwMesh(kind); const r = info.r; g.position.set(x, y + r, z); add(g);
    const o = { kind, g, x, y: y + r, z, vx: 0, vy: 0, vz: 0, r, home: [x, y + r, z], state: 'idle', blast: !!info.blast, cols: info.cols, ph: Math.random() * 6, pop: 1, pickT: 0, from: [0, 0, 0], respawnT: 0, flyT: 0 };
    S.throwables.push(o); return o;
  },
  throwStack(x, y, z, theme) {
    const g = new THREE.Group(); g.position.set(x, y, z); const pal = { tropic: ['#e8503c', '#2f9fd8', '#f5b21e', '#5cb83c', '#8a6be0', '#f0813a'], ice: ['#bfefff', '#8fe8ff', '#ffffff', '#7ff0ff', '#c9b8ff', '#ffffff'], fire: ['#c86a3a', '#e8945a', '#a0502a', '#ffb070', '#c86a3a', '#e8945a'], candy: ['#ff4fa8', '#ffffff', '#7cff6b', '#ffd23f', '#3fd0ff', '#ff9ad8'], space: ['#40e8ff', '#ff4fd8', '#ffd23f', '#a26bff', '#7ff0ff', '#ffffff'] }[theme] || ['#ff4f6a', '#3fd0ff', '#ffd23f', '#7ce36b', '#a18bff', '#ff9a2e'];
    let i = 0; const pieces = [];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - row; k++) { const c = pal[i++ % pal.length]; let m;
      if (theme === 'fire') { m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), M('thpot' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }))); m.scale.set(1, 1.15, 1); }
      else m = new THREE.Mesh(roundedBox(0.46, 0.46, 0.46, 0.06, 2), theme === 'tropic' || theme === 'candy' ? toyBlockMat(c, i) : M('thstk' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 1, emissive: theme === 'space' ? c : '#000000', emissiveIntensity: theme === 'space' ? 0.35 : 0 })));
      m.position.set((k - (2 - row) / 2) * 0.5, 0.24 + row * 0.47, 0); m.rotation.y = (k - 1) * 0.12; g.add(m); pieces.push(m); }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), glowMat('#ffe36b')); star.position.y = 1.62; g.add(star);
    g.rotation.y = Math.atan2(-x, 4); shadowAll(g); add(g);
    S.throwTargets.push({ type: 'stack', x, y, z, g, star, pieces, alive: true, r: 0.8 });
  },
  throwTarget(x, y, z, yaw = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.2, 8), gloss('#8a5a32')); post.position.y = 0.6; g.add(post);
    const board = new THREE.Group(); board.position.y = 1.55; g.add(board);
    const cols = ['#ffffff', '#ff3b5c', '#ffffff', '#ff3b5c', '#ffd23f'];
    cols.forEach((c, i) => { const rr = 0.75 - i * 0.16; const m = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.08 + i * 0.012, 32), M('thtg' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c === '#ffd23f' ? '#7a5a00' : '#000000' }))); m.rotation.x = Math.PI / 2; board.add(m); });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 8, 40), gloss('#3fd0ff', { metalness: 0.6 })); board.add(rim);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#ffe36b', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 })); halo.scale.setScalar(2.2); board.add(halo);
    shadowAll(g); add(g);
    S.throwTargets.push({ type: 'target', x, y: y + 1.55, z, g, board, halo, alive: true, r: 0.8, spinT: 0 });
  },
});
function nearThrowable(P) { let best = null, bd = 1.9; for (const o of S.throwables) { if (o.state !== 'idle' && o.state !== 'roll') continue; const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd && Math.abs(o.y - o.r - P.y) < 1.4) { bd = d; best = o; } } return best; }
function pickUp(P, o) { o.state = 'held'; o.pickT = 0; o.from = [o.x, o.y, o.z]; o.vx = o.vy = o.vz = 0; P.held = o; S.stats.grabs = (S.stats.grabs || 0) + 1; sfx.grab(); buzz(12); emit(o.x, o.y, o.z, { n: 14, color: o.cols, speed: 3, size: 0.35, life: 0.5 }); ringFx(o.x, o.y - o.r + 0.05, o.z, '#ffe36b', 0.5, 0.4, 2); progress(); }
function dropHeld(P) { const o = P.held; if (!o) return; P.held = null; o.state = 'roll'; o.vx = Math.sin(P.yaw) * 2; o.vz = Math.cos(P.yaw) * 2; o.vy = 3; }
function aimTarget(P, ox, oy, oz) {
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let best = null, bs = 1e9;
  const test = (x, y, z, ref, kind) => { const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz); if (d < 1.2 || d > 16 || Math.abs(y - oy) > 7) return; const c = (dx * fx + dz * fz) / d; if (c < 0.6) return; const s = d * (2.2 - c * 1.2); if (s < bs) { bs = s; best = { x, y, z, ref, kind }; } };
  for (const e of S.enemies) if (e.alive) test(e.g.position.x, e.g.position.y + (e.type === 'hover' ? 0 : 0.5), e.g.position.z, e, 'enemy');
  for (const c of S.crates) if (c.alive) test(c.x, c.y + 0.45, c.z, c, 'crate');
  for (const t of S.throwTargets) if (t.type === 'stack' ? t.alive : true) test(t.x, t.type === 'stack' ? t.y + 0.6 : t.y, t.z, t, t.type);
  const b = S.boss; if (b && !['dead', 'defeat', 'sleep'].includes(b.state)) test(b.s.x, b.y + 2.2, b.s.z, b, 'boss');
  return best;
}
function throwHeld(P) {
  const o = P.held; if (!o) return; P.held = null; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  const sx = P.x + fx * 0.35, sy = P.y + 1.75 + o.r, sz = P.z + fz * 0.35; o.x = sx; o.y = sy; o.z = sz;
  const tg = aimTarget(P, sx, sy, sz);
  if (tg) { const dx = tg.x - sx, dy = tg.y - sy, dz = tg.z - sz, d = Math.hypot(dx, dz); const T = Math.max(0.3, Math.min(0.95, d / 15)); o.vx = dx / T; o.vz = dz / T; o.vy = (dy + 0.5 * TG * T * T) / T; P.yaw = Math.atan2(dx, dz); o.aim = tg.kind; }
  else { o.vx = fx * 12.5 + P.vx * 0.35; o.vz = fz * 12.5 + P.vz * 0.35; o.vy = 6.5 + Math.max(0, P.vy * 0.3); o.aim = null; }
  o.state = 'fly'; o.flyT = 0; o.spin = 9 + Math.random() * 6; P.throwT = 0.32; S.stats.throws = (S.stats.throws || 0) + 1; S.lastThrow = { kind: o.kind, aim: o.aim, t: S.t };
  sfx.toss(); buzz(15); emit(sx, sy, sz, { n: 12, color: o.cols, speed: 3, size: 0.35, life: 0.4 }); S.fovKick = Math.max(S.fovKick || 0, 3); progress();
}
function bossThrowHit() {
  const b = S.boss; if (!b || ['dead', 'defeat', 'sleep'].includes(b.state)) return false;
  if (b.state === 'stunned') { const P = S.P, sv = [P.vx, P.vy, P.vz, P.grounded, P.ground]; bossHit(); [P.vx, P.vy, P.vz, P.grounded, P.ground] = sv; }
  else if (b.state === 'hurt') b.flash = 1;
  else { b.state = 'stunned'; b.t = 0; b.flash = 1; sfx.bossHit(); hooks.shake && hooks.shake(0.35); popup(tr('SVIMMEL!'), b.s.x, b.y + 5, b.s.z, '#ffe36b', 1.1); hooks.toast(tf('Fullt treff! {0} er svimmel – hopp på den glødende kjernen!', tr(b.name)), 2000); }
  S.stats.bossThrows = (S.stats.bossThrows || 0) + 1; return true;
}
function breakStack(t) { if (!t.alive) return; t.alive = false; t.g.visible = false; sfx.crate(); sfx.crunch(); splinters(t.x, t.y + 0.6, t.z, 18); confetti(t.x, t.y + 1, t.z, 50, 7); popCoins(t.x, t.y + 1, t.z, 6); popup('+6', t.x, t.y + 1.9, t.z, '#ffe36b', 0.8); ringFx(t.x, t.y + 0.1, t.z, '#ffd23f', 0.7, 0.5, 2.6); hooks.shake && hooks.shake(0.15); S.stats.stacks = (S.stats.stacks || 0) + 1; progress(); }
function bullseye(t) {
  t.spinT = 1.2; sfx.bullseye(); ringFx(t.x, t.y, t.z, '#ffe36b', 0.9, 0.6, 3); emit(t.x, t.y, t.z, { n: 40, color: ['#ffe36b', '#ff3b5c', '#ffffff'], speed: 7, size: 0.5 });
  if (t.alive) { t.alive = false; popCoins(t.x, t.y + 0.4, t.z, 10); confetti(t.x, t.y + 0.5, t.z, 70, 8); popup('BLINK! +10', t.x, t.y + 1.3, t.z, '#ffe36b', 1); hooks.toast(tr('BLINK! Mini-botene jubler for deg! 🎯'), 1800); S.stats.bullseyes = (S.stats.bullseyes || 0) + 1;
    for (const m of S.bots) if (m.state === 'stuck' && Math.hypot(m.x - t.x, m.z - t.z) < 18) { m.ex = 1; m.cheerT = 1.6; emit(m.x, m.y + 1.6, m.z, { n: 14, color: ['#ffe36b', '#7ff7ff', '#ff7cf0'], speed: 3, size: 0.4, grav: -1 }); } }
  progress();
}
function explode(o) {
  const x = o.x, y = o.y, z = o.z, R = 3.6; sfx.boom(); hooks.shake && hooks.shake(0.45); buzz([40, 30, 60]); S.hitStop = 0.08;
  emit(x, y, z, { n: 70, color: ['#ff7a1a', '#ffd23f', '#ffffff', '#ff3a1a'], speed: 10, size: 0.7, life: 0.8 }); emit(x, y, z, { n: 30, color: ['#5a4a4a', '#8a7a7a'], speed: 3, grav: -2, size: 1.0, life: 1.2 });
  ringFx(x, y - o.r + 0.1, z, '#ffb02e', 1.0, 0.6, 3.5); ringFx(x, y - o.r + 0.1, z, '#ffffff', 0.6, 0.4, 4.5); popup('BOOM!', x, y + 1.5, z, '#ff7a1a', 1.2);
  for (const e of S.enemies) if (e.alive && Math.hypot(e.g.position.x - x, e.g.position.z - z) < R && Math.abs(e.g.position.y - y) < 3) killEnemy(e);
  for (const c of S.crates) if (c.alive && Math.hypot(c.x - x, c.z - z) < R && Math.abs(c.y - y) < 3) breakCrate(c);
  for (const c of S.chests) if (!c.open && Math.hypot(c.x - x, c.z - z) < R && Math.abs(c.y - y) < 3) openChest(c);
  for (const t of S.throwTargets) if (t.type === 'stack' && t.alive && Math.hypot(t.x - x, t.z - z) < R && Math.abs(t.y - y) < 3) breakStack(t);
  for (const w of S.walls) if (w.alive && Math.abs(w.x - x) < w.w / 2 + 2 && Math.abs(w.z - z) < 2.5 && Math.abs(w.y - y) < 3) smashWall(w.s);
  const b = S.boss; if (b && Math.hypot(b.s.x - x, b.s.z - z) < R + 1 && y > b.y - 1 && y < b.y + 5) bossThrowHit();
  o.state = 'gone'; o.g.visible = false; o.respawnT = 2.5; S.stats.booms = (S.stats.booms || 0) + 1;
}
function impactThrow(o, label) {
  S.stats.throwHits = (S.stats.throwHits || 0) + 1; S.lastImpact = { label, kind: o.kind, t: S.t };
  ringFx(o.x, o.y, o.z, o.cols[0], 0.5, 0.45, 2.6); emit(o.x, o.y, o.z, { n: 24, color: o.cols.concat('#ffffff'), speed: 6, size: 0.45, life: 0.5 }); sfx.thud(); hooks.shake && hooks.shake(0.15); S.hitStop = Math.max(S.hitStop || 0, 0.05); buzz(25);
  if (label === 'enemy' || label === 'boss') popup(tr('TREFF!'), o.x, o.y + 1.2, o.z, '#7ff7ff', 0.9);
  if (o.blast) { explode(o); return; }
  o.vx *= -0.25; o.vz *= -0.25; o.vy = 5; o.state = 'roll';
}
function respawnThrowable(o) { [o.x, o.y, o.z] = o.home; o.vx = o.vy = o.vz = 0; o.state = 'idle'; o.g.visible = true; o.pop = 0; o.g.rotation.set(0, 0, 0); emit(o.x, o.y, o.z, { n: 16, color: ['#7ff7ff', '#ffffff', '#ffe36b'], speed: 2.5, size: 0.35, life: 0.6 }); }
function throwInput(P, grPress, pPress) {
  // returnerer [punchTillatt, gadgetTillatt]
  if (!S.throwables || S.done) return [true, true];
  if (P.held) { if (grPress || pPress) { throwHeld(P); if (pPress) P.throwLock = true; } return [false, !grPress]; }
  if (grPress) { const n = nearThrowable(P); if (n) { pickUp(P, n); return [false, false]; } }
  return [true, true];
}
function updateThrow(dt, P) {
  if (!S.throwables) return; const t = S.t; const sea = S.def.env.sea.y;
  P.throwT = (P.throwT || 0) - dt;
  const near = P.held ? null : nearThrowable(P);
  const st = P.held ? 'hold' : (near ? 'near' : null);
  if (st !== S.grabState) { S.grabState = st; hooks.grab && hooks.grab(st); }
  if (S.grabRing) { const gr = S.grabRing; gr.visible = !!near; if (near) { gr.position.set(near.x, near.y - near.r + 0.05, near.z); gr.scale.setScalar(1 + Math.sin(t * 8) * 0.08); gr.material.opacity = 0.65 + Math.sin(t * 8) * 0.25; } }
  for (const o of S.throwables) {
    const g = o.g;
    if (o.state === 'gone') { o.respawnT -= dt; if (o.respawnT <= 0) respawnThrowable(o); continue; }
    if (o.state === 'held') {
      o.pickT = Math.min(1, o.pickT + dt / 0.16); const e = easeOut(o.pickT); const hx = P.x, hy = P.y + 1.68 + o.r + (hero.body.position.y || 0), hz = P.z;
      o.x = o.from[0] + (hx - o.from[0]) * e; o.y = o.from[1] + (hy - o.from[1]) * e + Math.sin(e * Math.PI) * 0.6; o.z = o.from[2] + (hz - o.from[2]) * e;
      g.position.set(o.x, o.y, o.z); g.rotation.set(0, P.yaw, 0); g.scale.setScalar(1); if (g.userData.spark) g.userData.spark.material.opacity = 0.6 + Math.sin(t * 30) * 0.4; continue;
    }
    if (o.state === 'fly' || o.state === 'roll') {
      o.flyT += dt; o.vy -= TG * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      if (o.state === 'fly') { g.rotation.x += o.spin * dt; g.rotation.z += o.spin * 0.6 * dt; if (S.t % 0.025 < dt) emit(o.x, o.y, o.z, { n: 2, color: o.cols, speed: 0.6, grav: 0, size: 0.4, life: 0.35 });
        let hit = null;
        for (const e of S.enemies) { if (!e.alive) continue; const ey = e.g.position.y + (e.type === 'hover' ? 0 : 0.5); if (Math.hypot(e.g.position.x - o.x, ey - o.y, e.g.position.z - o.z) < o.r + e.r + 0.4) { killEnemy(e); hit = 'enemy'; break; } }
        if (!hit) for (const c of S.crates) { if (c.alive && Math.hypot(c.x - o.x, c.y + 0.45 - o.y, c.z - o.z) < o.r + 0.58) { breakCrate(c); hit = 'crate'; break; } }
        if (!hit) for (const c of S.chests) { if (!c.open && Math.hypot(c.x - o.x, c.y + 0.4 - o.y, c.z - o.z) < o.r + 0.7) { openChest(c); hit = 'chest'; break; } }
        if (!hit) for (const tt of S.throwTargets) { if (tt.type === 'stack') { if (tt.alive && Math.hypot(tt.x - o.x, tt.z - o.z) < tt.r + o.r && o.y > tt.y - 0.2 && o.y < tt.y + 1.6) { breakStack(tt); hit = 'stack'; break; } } else if (Math.hypot(tt.x - o.x, tt.y - o.y, tt.z - o.z) < 0.85 + o.r) { bullseye(tt); hit = 'target'; break; } }
        if (!hit && S.boss) { const b = S.boss; if (b.s.active && Math.hypot(b.s.x - o.x, b.s.z - o.z) < 2.5 && o.y > b.y - 0.3 && o.y < b.y + 4.6 && bossThrowHit()) hit = 'boss'; }
        if (!hit) for (const w of S.walls) { if (w.alive && Math.abs(w.x - o.x) < w.w / 2 + o.r && Math.abs(w.z - o.z) < 0.35 + o.r && o.y > w.y && o.y < w.y + w.h) { if (o.blast) { hit = 'wall'; } else { o.vz = -o.vz * 0.4; o.vx *= 0.4; o.state = 'roll'; sfx.thud(); } break; } }
        if (hit) { impactThrow(o, hit); if (o.state === 'gone') continue; }
      }
      const gy = groundBelow(o.x, o.y - o.r + 0.45, o.z);
      if (o.y - o.r < gy && o.y - o.r > gy - 0.9 && gy > sea + 0.01) {
        o.y = gy + o.r;
        if (o.state === 'fly') { if (o.blast) { explode(o); continue; } o.state = 'roll'; sfx.thud(); emit(o.x, gy + 0.1, o.z, { n: 10, color: ['#ffffff', o.cols[0]], speed: 2.5, flat: true, size: 0.35 }); ringFx(o.x, gy + 0.06, o.z, '#ffffff', 0.4, 0.35, 2); }
        if (o.vy < -3) { o.vy = -o.vy * 0.38; if (o.vy > 2.5) sfx.bonk(); } else o.vy = 0;
        const fr = Math.exp(-dt * 3.2); o.vx *= fr; o.vz *= fr;
        const v = Math.hypot(o.vx, o.vz); if (v > 0.05) { tmpV.set(o.vz / v, 0, -o.vx / v); g.rotateOnWorldAxis(tmpV, v * dt / o.r); }
        if (v < 0.35 && Math.abs(o.vy) < 0.5) { o.state = 'idle'; o.vx = o.vz = 0; }
      }
      if (o.y < sea - 1) { if (!S.def.env.sea.cloud) emit(o.x, sea + 0.2, o.z, { n: 16, color: ['#ffffff', S.def.env.sea.shallow], speed: 3, up: 4, size: 0.4 }); respawnThrowable(o); continue; }
      if (o.flyT > 8 && o.state === 'roll') respawnThrowable(o);
      g.position.set(o.x, o.y, o.z); continue;
    }
    // idle: myk vugging + glimt
    o.pop = Math.min(1, o.pop + dt * 3); g.scale.setScalar(easeOut(o.pop) * (near === o ? 1.08 + Math.sin(t * 10) * 0.04 : 1));
    g.position.set(o.x, o.y + Math.sin(t * 2.2 + o.ph) * 0.05 + 0.03, o.z); g.rotation.y += dt * 0.5;
    if (g.userData.glint) { const k = Math.max(0, Math.sin(t * 1.7 + o.ph * 3)); g.userData.glint.material.opacity = Math.pow(k, 6) * 0.9 + (near === o ? 0.4 : 0.05); g.userData.glint.scale.setScalar(0.3 + Math.pow(k, 6) * 0.5); }
    if (g.userData.spark) g.userData.spark.material.opacity = 0.5 + Math.sin(t * 20 + o.ph) * 0.3;
  }
  for (const tt of S.throwTargets) {
    if (tt.type === 'target') { if (tt.spinT > 0) { tt.spinT -= dt; tt.board.rotation.y += dt * 14 * tt.spinT; } else tt.board.rotation.y *= 0.9; tt.halo.material.opacity = tt.alive ? 0.25 + Math.sin(t * 3 + tt.x) * 0.12 : 0.08; }
    else if (tt.alive) { tt.star.rotation.y += dt * 2; tt.star.position.y = 1.62 + Math.sin(t * 2.5 + tt.x) * 0.08; }
  }
  for (const m of S.bots) if (m.cheerT > 0) { m.cheerT -= dt; m.b.root.position.y = m.y + Math.abs(Math.sin(m.cheerT * 12)) * 0.5; }
}
// Slår sammen statiske pynt-meshes (trær, krystaller, koraller, landemerker …) per materiale: samme utseende, langt færre draw calls.
// Rører aldri spillobjekter (boter, fiender, kasser, kastbare, brytere …) eller deler som animeres hver for seg.
function mergeStatic(pre) {
  const busy = new Set(); const mark = v => { if (v && v.isObject3D) busy.add(v); };
  for (const k of ['bots', 'enemies', 'crates', 'chests', 'toys', 'cables', 'pieces', 'throwables', 'throwTargets', 'checkpoints', 'lasers', 'walls', 'pylons', 'magnets', 'switches', 'rings', 'pads', 'shrooms', 'movers'])
    for (const it of (S[k] || [])) if (it && typeof it === 'object') for (const v of Object.values(it)) { mark(v); if (v && v.root && v.root.isObject3D) busy.add(v.root); if (v && v.g && v.g.isObject3D) busy.add(v.g); }
  for (const s of S.solids) if (!(s.kind === 'static' && s.type === 'cyl' && s.style)) mark(s.mesh);
  for (const o of [S.goal, S.boss]) if (o) for (const v of Object.values(o)) { mark(v); if (v && v.g && v.g.isObject3D) busy.add(v.g); }
  const anim = new Set(S.decorAnim.map(a => a.o)); let before = 0, after = 0;
  for (let i = pre; i < scene.children.length; i++) { const root = scene.children[i]; if (root.isInstancedMesh || root.isPoints || root.isLight) continue;
    let skip = false; root.traverse(o => { if (busy.has(o)) skip = true; }); if (skip) continue;
    const nodes = []; root.traverse(o => { if (o.children.length > 1) nodes.push(o); });
    for (const node of nodes) { const r = mergeChildren(node, anim); before += r[0]; after += r[1]; } }
  S.merged = { before, after };
}
const MERGE_ATTRS = ['position', 'normal', 'uv', 'color'];
function mergeChildren(node, anim) {
  const groups = new Map(); let before = 0, after = 0;
  for (const c of node.children) { if (!c.isMesh || c.isInstancedMesh || c.isSkinnedMesh || c.children.length || anim.has(c) || Array.isArray(c.material) || !c.visible || c.userData.keep || c.morphTargetInfluences) continue;
    const g = c.geometry; if (!g.attributes.position || !g.attributes.normal) continue; const sig = MERGE_ATTRS.filter(n => g.attributes[n]).map(n => n + g.attributes[n].itemSize).join(','); const k = c.material.uuid + '|' + sig + '|' + c.renderOrder;
    if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }
  for (const list of groups.values()) { if (list.length < 2) continue; before += list.length; after++;
    const parts = list.map(c => { c.updateMatrix(); const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); q.applyMatrix4(c.matrix); return q; });
    const names = MERGE_ATTRS.filter(n => parts[0].attributes[n]); let n = 0; for (const q of parts) n += q.attributes.position.count;
    const geo = new THREE.BufferGeometry();
    for (const nm of names) { const sz = parts[0].attributes[nm].itemSize; const arr = new Float32Array(n * sz); let o = 0; for (const q of parts) { const a = q.attributes[nm]; for (let i = 0; i < a.count; i++) for (let j = 0; j < sz; j++) arr[(o + i) * sz + j] = a.getComponent ? a.getComponent(i, j) : a.array[i * sz + j]; o += a.count; } geo.setAttribute(nm, new THREE.BufferAttribute(arr, sz)); }
    parts.forEach(q => q.dispose());
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list.some(c => c.castShadow); m.receiveShadow = list.some(c => c.receiveShadow); m.renderOrder = list[0].renderOrder; node.add(m); for (const c of list) node.remove(c); }
  return [before, after];
}
export function mergeInfo() { return S.merged || null; }
// Avstandsutsiling av små rekvisitter (boter, fiender, kasser, kastbare, pynt) – holder draw calls nede på store åpne baner.
// Bruker lag (layers) i stedet for .visible så spillets egen synlighetslogikk aldri overstyres. Øyer, landemerker, gnister og bakgrunn utsiles aldri.
const CULL_D = 55, TREE_D = 62;
function buildCull(pre) {
  S.cull = []; const keep = new Set([S.goal && S.goal.g, S.goal && S.goal.m].filter(Boolean)); const box = new THREE.Box3(), sph = new THREE.Sphere();
  for (let i = pre; i < scene.children.length; i++) { const ch = scene.children[i]; if (ch.isInstancedMesh || ch.isPoints || ch.isLight || keep.has(ch) || ch.userData.noCull) continue;
    if (ch.userData.tree) { box.setFromObject(ch); if (box.isEmpty()) continue; box.getBoundingSphere(sph); S.cull.push({ o: ch, off: sph.center.clone().sub(ch.position), r: sph.radius, d: TREE_D, on: true }); continue; }
    if (Math.abs(ch.position.x) > 25) continue; box.setFromObject(ch); if (box.isEmpty()) continue; box.getBoundingSphere(sph); if (sph.radius > 2.6) continue;
    S.cull.push({ o: ch, off: sph.center.clone().sub(ch.position), r: sph.radius, on: true }); }
  S.cullT = 0;
}
function updCull(force) {
  if (!S.cull || !camera) return; S.cullT = (S.cullT || 0) + 1; if (!force && S.cullT % 6) return;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z; let n = 0;
  for (const c of S.cull) { const p = c.o.position; const dx = p.x + c.off.x - cx, dy = p.y + c.off.y - cy, dz = p.z + c.off.z - cz; const want = dx * dx + dy * dy + dz * dz < ((c.d || CULL_D) + c.r) * ((c.d || CULL_D) + c.r); if (!want) n++;
    if (want !== c.on) { c.on = want; c.o.traverse(m => m.layers.set(want ? 0 : 1)); } }
  S.culled = n;
}
export function cullInfo() { return { tracked: (S.cull || []).length, culled: S.culled || 0 }; }
function updCheckpoints(dt, P) {
  for (const c of S.checkpoints) {
    c.flag.rotation.y = Math.sin(S.t * 3 + c.ph) * 0.3; c.orb.rotation.y += dt * 2;
    if (c.on || !P) continue;
    if (Math.hypot(P.x - c.x, P.z - c.z) < 1.9 && Math.abs(P.y - c.y) < 1.8) {
      c.on = true; c.flag.material.color.set('#ffd23f'); c.flag.material.emissive.set('#7a5a00'); c.orb.material = glowMat('#7cff6b');
      P.safe = [c.x - 1.0, c.y, c.z - 0.6]; P.hp = MAX_HP; updateHud(); sfx.chime(); buzz(20);
      confetti(c.x, c.y + 2.4, c.z, 40, 5); popup(tr('SJEKKPUNKT!'), c.x, c.y + 3, c.z, '#7cff6b', 1.2); S.stats.checkpoints = (S.stats.checkpoints || 0) + 1;
    }
  }
}
function enrichLevel(wi) {
  S.throwables = []; S.throwTargets = []; S.grabState = 'init';
  const gal = S.def.galaxy ?? Math.floor(wi / 5); const st = S.def.start; const r = rng(wi * 97 + 3);
  const isl = S.solids.filter(s => s.type === 'cyl' && s.style && s.r >= 2 && s.kind === 'static' && s.mesh);
  const occ = []; const pt = (x, y, z, rad) => occ.push([x, y, z, rad]);
  S.crates.forEach(c => pt(c.x, c.y, c.z, 0.8)); S.chests.forEach(c => pt(c.x, c.y, c.z, 1.0)); S.toys.forEach(o => pt(o.home[0], o.home[1] - o.r, o.home[2], 0.8)); S.cables.forEach(c => pt(c.x, c.y, c.z, 0.7)); S.bots.forEach(m => pt(m.x, m.y, m.z, 1.0)); S.pieces.forEach(p => pt(p.x, p.y - 0.9, p.z, 0.8));
  S.enemies.forEach(e => { for (let k = 0; k <= 4; k++) { const q = k / 4; pt(e.a[0] + (e.b[0] - e.a[0]) * q, e.baseY - (e.type === 'hover' ? 1.6 : 0), e.a[1] + (e.b[1] - e.a[1]) * q, 0.9); } });
  S.solids.forEach(s => { if (['spring', 'spinner', 'mover', 'crumble', 'boss', 'wall', 'crate'].includes(s.kind)) pt(s.x, s.y - (s.h || 0), s.z, (s.r || Math.max(s.hx || 0, s.hz || 0)) + 0.6); else if (s.type === 'cyl' && !s.style) pt(s.x, s.y - s.h, s.z, s.r + 0.5); });
  S.coins.forEach(c => pt(c.x, c.y - 0.8, c.z, 0.35)); S.lasers.forEach(L => pt(L.x, L.y - 0.75, L.z, (L.len || 2) + 0.3)); S.switches.forEach(s => pt(s.x, s.y, s.z, 1)); S.pylons.forEach(s => pt(s.x, s.y, s.z, 1)); S.pads.forEach(p => pt(p.x, p.y, p.z, 1.5)); (S.shrooms || []).forEach(m => pt(m.x, m.y, m.z, 1.1));
  if (S.goal) pt(S.goal.x, S.goal.y, S.goal.z, 2.3); pt(st[0], st[1], st[2], 1.1);
  const free = (x, y, z, need) => { for (const o of occ) { if (Math.abs(o[1] - y) > 3) continue; const dx = o[0] - x, dz = o[2] - z; if (dx * dx + dz * dz < (need + o[3]) * (need + o[3])) return false; } return true; };
  const findSpot = (s, a0, a1, need, tries = 40) => { for (let k = 0; k < tries; k++) { const a = r() * Math.PI * 2, d = s.r * (a0 + (a1 - a0) * r()); const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (free(x, s.y, z, need)) return [x, z]; } return null; };
  let ki = 0; const kindFor = s => { const b = biomeOf(s.style, gal); const set = gal === 0 ? THROW_SETS.tropic : gal === 1 ? THROW_SETS.ice : gal === 3 ? THROW_SETS.space : (b === 'candy' ? THROW_SETS.candy : THROW_SETS.fire); return set[(ki++) % set.length]; };
  const themeFor = s => gal === 0 ? 'tropic' : gal === 1 ? 'ice' : gal === 3 ? 'space' : biomeOf(s.style, gal) === 'candy' ? 'candy' : 'fire';
  const place = (s, x, z) => { const o = W.throwable(kindFor(s), x, s.y, z); pt(x, s.y, z, 0.7); return o; };
  let startIsl = null, bd = 1e9; for (const s of isl) { const d = Math.hypot(s.x - st[0], s.z - st[2]) + Math.abs(s.y - st[1]) * 3; if (d < bd) { bd = d; startIsl = s; } }
  let tc = 0, first = null;
  for (const s of isl) {
    const isStart = s === startIsl;
    if (isStart) {
      for (const [dx, dz] of [[-1.4, -1.5], [1.5, -1.3], [-2.0, 0.2], [2.0, 0.6]]) { if (S.throwables.length >= 2) break; const x = st[0] + dx, z = st[2] + dz; if (Math.hypot(x - s.x, z - s.z) < s.r - 0.8 && free(x, s.y, z, 0.8)) { const o = place(s, x, z); if (!first) first = o; } }
      while (S.throwables.length < 2) { const p = findSpot(s, 0.3, 0.75, 0.8); if (!p) break; const o = place(s, p[0], p[1]); if (!first) first = o; }
      let p = null; for (const [dx, dz] of [[1.2, -5.2], [-1.4, -5.0], [2.2, -4.2], [-2.4, -4.0]]) { const x = st[0] + dx, z = st[2] + dz; if (Math.hypot(x - s.x, z - s.z) < s.r - 0.9 && free(x, s.y, z, 1.0)) { p = [x, z]; break; } }
      if (!p) p = findSpot(s, 0.5, 0.82, 1.0); if (p) { W.throwStack(p[0], s.y, p[1], themeFor(s)); pt(p[0], s.y, p[1], 1.0); }
      continue;
    }
    let n = s.arena ? 3 : s.r >= 6 ? 2 : s.r >= 3.4 ? 1 : 0;
    if (!n && S.enemies.some(e => Math.hypot(e.a[0] - s.x, e.a[1] - s.z) < s.r && Math.abs(e.baseY - s.y) < 3)) n = 1;
    for (let i = 0; i < n; i++) { const p = findSpot(s, s.arena ? 0.4 : 0.25, s.arena ? 0.75 : 0.8, 0.8); if (p) place(s, p[0], p[1]); }
    if (!s.arena && s.r >= 4.5) { const k = tc++ % 3; const p = k < 2 ? findSpot(s, 0.45, 0.8, 1.0) : null; if (p) { if (k === 0) W.throwStack(p[0], s.y, p[1], themeFor(s)); else W.throwTarget(p[0], s.y, p[1], Math.atan2(st[0] - p[0], 40)); pt(p[0], s.y, p[1], 1.1); } }
  }
  for (const q of S.pendThrow) { const [k, x, y, z, a] = q; const s = { style: k === 't' ? null : a, y };
    if (k === 't') { W.throwTarget(x, y, z, a); pt(x, y, z, 1.1); } else if (k === 's') { W.throwStack(x, y, z, themeFor(s)); pt(x, y, z, 1.0); } else place(s, x, z); }
  if (first) W.toast(first.x, first.home[1] - first.r, first.z, 3.4, 'grab');
  const gr = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 40), new THREE.MeshBasicMaterial({ color: '#ffe36b', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); gr.rotation.x = -Math.PI / 2; gr.visible = false; gr.renderOrder = 3; add(gr); S.grabRing = gr;
  // rik pynt
  const islands = isl.map(s => ({ x: s.x, y: s.y, z: s.z, r: s.r, style: s.style, arena: !!s.arena, start: s === startIsl }));
  const res = decorate({ parent: scene, islands, gal, seed: wi + 1, occ, avoid: (x, y, z) => Math.hypot(x - st[0], z - st[2]) < 1.0 && Math.abs(y - st[1]) < 2, solid: (x, y, z, rr, h) => solid({ type: 'cyl', x, y: y + h, z, r: rr, h, mesh: null }) });
  for (const a of res.anims) S.decorAnim.push(a);
  S.detail = { instances: res.instances, drawCalls: res.drawCalls, throwables: S.throwables.length, targets: S.throwTargets.length };
}
export function treeReport() { const out = []; if (!scene) return out; scene.traverse(o => { if (o.userData && o.userData.tree) out.push(Object.assign({ x: +o.position.x.toFixed(1), z: +o.position.z.toFixed(1) }, o.userData.tree)); }); return out; }
