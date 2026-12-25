// Sparkbot – laster 3D-modeller, malte teksturer og himler (alt ligger lokalt i ./assets).
import * as THREE from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';

const MODELS = {
  spark: null,
  toasty: { yaw: Math.PI }, puffer: { yaw: Math.PI * 0.8 + 1.15 }, bumper: { yaw: 0 },
  palm: { trunk: 1 }, tree: { trunk: 1 }, pine: { trunk: 1 }, candytree: { trunk: 1 },
  windmill: {}, spire: {},
  shroom: { glow: 0.35 }, crystal: { glow: 0.55, rough: 0.25 }, bomb: { yaw: Math.PI }, spring: {}, goal: { glow: 0.3 }, beacon: { glow: 0.2 }, battery: { yaw: Math.PI, glow: 0.4 },
};
const TEX = ['grass', 'sand', 'stone', 'snow', 'lava', 'candy', 'cosmic', 'wood', 'rock', 'crate'];
// Himmel per galakse: tåke/hav-farger er plukket fra det malte bildet slik at horisonten går i ett.
export const SKIES = {
  sunny: { top: '#1792dd', fog: '#a9dcf0', bot: '#37d2d7' }, ice: { top: '#ada6f3', fog: '#bfe3f2', bot: '#0fd3e4' }, fire: { top: '#8a5f9f', fog: '#ffb482', bot: '#fa9c72' },
  candy: { top: '#7f95e6', fog: '#e4b0dc', bot: '#abd8fd' }, space: { top: '#392f6d', fog: '#b7a3e2', bot: '#9b7edd' },
};
const geo = {}, mat = {}, tex = {}, sky = {}; export const spark = { parts: {}, map: null, mr: null };
const url = p => new URL('../assets/' + p, import.meta.url).href;

function bake(node) { // flytt node-matrisen inn i geometrien og pakk ut kvantiserte attributter
  node.updateWorldMatrix(true, false); const src = node.geometry, g = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'uv']) { const a = src.attributes[n]; if (!a) continue; const s = a.itemSize, out = new Float32Array(a.count * s); for (let i = 0; i < a.count; i++) for (let j = 0; j < s; j++) out[i * s + j] = a.getComponent(i, j); g.setAttribute(n, new THREE.BufferAttribute(out, s)); }
  if (src.index) g.setIndex(src.index); g.applyMatrix4(node.matrixWorld); if (g.attributes.normal) g.normalizeNormals(); else smoothNormals(g); g.userData.shared = true; return g;
}
// Glatte normaler på tvers av UV-sømmer (modellene er lagret uten normaler for å spare plass)
function smoothNormals(g) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map();
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 2000) + '_' + Math.round(p.getY(i) * 2000) + '_' + Math.round(p.getZ(i) * 2000); (m.get(k) || m.set(k, []).get(k)).push(i); }
  for (const l of m.values()) { if (l.length < 2) continue; let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const q = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / q, y / q, z / q); }
}
function register(name, gltf) {
  const o = MODELS[name]; let mesh = null;
  if (name === 'spark') { gltf.scene.traverse(n => { if (n.isMesh) { const b = bake(n); b.computeBoundingSphere(); spark.parts[(n.name || n.parent.name)] = b; spark.map = n.material.map; spark.mr = n.material.metalnessMap; } }); if (spark.map) spark.map.anisotropy = 4; return; }
  gltf.scene.traverse(n => { if (n.isMesh && !mesh) mesh = n; }); const g = bake(mesh); if (o.yaw) g.rotateY(o.yaw); g.computeBoundingBox();
  const b = g.boundingBox, h = b.max.y - b.min.y; let cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  if (o.trunk) { const p = g.attributes.position; let n = 0, sx = 0, sz = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) < b.min.y + h * 0.12) { sx += p.getX(i); sz += p.getZ(i); n++; } if (n) { cx = sx / n; cz = sz / n; } }
  g.translate(-cx, -b.min.y, -cz); g.scale(1 / h, 1 / h, 1 / h); g.computeBoundingBox(); g.computeBoundingSphere(); geo[name] = g;
  const t = mesh.material.map; if (t) t.anisotropy = 4;
  mat[name] = new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.62, metalness: 0, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? t : null, emissiveIntensity: o.glow || 0 });
}
export async function loadAssets(onProgress = () => {}) {
  const gl = new GLTFLoader(), tl = new THREE.TextureLoader(); const jobs = []; let done = 0;
  const run = (p, f) => jobs.push(p.then(f).catch(e => { console.warn('Sparkbot asset', e && e.message); }).finally(() => { onProgress(++done / jobs.length); }));
  for (const n of Object.keys(MODELS)) run(gl.loadAsync(url('models/' + n + '.glb')), g => register(n, g));
  for (const n of TEX) run(tl.loadAsync(url('tex/' + n + '.webp')), t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[n] = t; });
  for (const n of Object.keys(SKIES)) run(tl.loadAsync(url('sky/' + n + '.webp')), t => { t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; sky[n] = t; });
  await Promise.all(jobs);
}
export const hasModel = n => !!geo[n];
export const texOf = n => tex[n] || null;
// Ett mesh med fot i y=0 og høyde h. Geometri og materiale deles.
export function model(name, h = 1, { material } = {}) { const m = new THREE.Mesh(geo[name], material || mat[name]); m.scale.setScalar(h); m.castShadow = true; m.receiveShadow = true; return m; }
export const modelMat = n => mat[n];
export function skyMaterial(key, { sun = '#fff2d6', sunDir = [-0.45, 1, 0.4] } = {}) {
  const c = SKIES[key];
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { map: { value: sky[key] || null }, top: { value: new THREE.Color(c.top) }, bot: { value: new THREE.Color(c.bot) }, sunDir: { value: new THREE.Vector3(...sunDir).normalize() }, sunCol: { value: new THREE.Color(sun) } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; gl_Position.z = gl_Position.w*0.9999; }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 top,bot,sunDir,sunCol; varying vec3 vW; void main(){ vec3 d = normalize(vW - cameraPosition); float el = asin(clamp(d.y,-1.0,1.0)); vec2 uv = vec2(atan(d.x,-d.z)/6.2831853+0.5, clamp(0.5+el/2.69,0.002,0.998)); vec3 c = texture2D(map, uv).rgb; c = mix(c, top, smoothstep(0.7,1.2,el)); c = mix(c, bot, smoothstep(0.6,1.1,-el)); float s = max(dot(d,sunDir),0.0); c += sunCol*pow(s,24.0)*0.12; gl_FragColor = vec4(c,1.0);\n#include <colorspace_fragment>\n}' });
}
