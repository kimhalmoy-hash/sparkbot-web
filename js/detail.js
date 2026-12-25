// Sparkbot – rik verdenspynt per biom (instansiert: få draw calls, null nettverk)
import * as THREE from 'three';
import { rng } from './tex.js';
import { model } from './assets.js';
import { buildCandy, buildPalm, buildPine, buildLush } from './trees.js';

const GC = {}, MC = {};
const gm = (k, f) => GC[k] || (GC[k] = f());
const mm = (k, f) => MC[k] || (MC[k] = f());
function merge(geos) {
  let n = 0; const parts = geos.map(g => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const q of parts) { pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
const GEO = {
  tuft: () => merge([0, 1, 2, 3, 4, 5].map(k => new THREE.ConeGeometry(0.045, 0.42 + (k % 3) * 0.1, 3, 1).translate(0, 0.22, 0).rotateZ(0.32 * (k % 2 ? 1 : -1)).rotateY(k * 1.05).translate(Math.cos(k) * 0.05, 0, Math.sin(k) * 0.05))),
  stem: () => new THREE.CylinderGeometry(0.014, 0.02, 0.34, 4).translate(0, 0.17, 0),
  bloom: () => merge([0, 1, 2, 3, 4].map(k => new THREE.SphereGeometry(0.055, 6, 4).scale(1, 0.5, 1).translate(Math.cos(k * 1.257) * 0.06, 0.35, Math.sin(k * 1.257) * 0.06))),
  bloomC: () => new THREE.SphereGeometry(0.04, 6, 4).translate(0, 0.37, 0),
  pebble: () => new THREE.DodecahedronGeometry(0.11, 0),
  bush: () => merge([[0, 0.22, 0, 0.34], [0.26, 0.16, 0.08, 0.25], [-0.24, 0.15, -0.06, 0.26], [0.04, 0.38, -0.05, 0.22]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z))),
  berry: () => merge([0, 1, 2, 3, 4, 5].map(k => new THREE.SphereGeometry(0.045, 6, 4).translate(Math.cos(k * 1.05) * 0.3, 0.2 + (k % 3) * 0.1, Math.sin(k * 1.05) * 0.3))),
  rock: () => new THREE.DodecahedronGeometry(0.34, 1),
  moss: () => new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4).translate(0, 0.04, 0),
  post: () => new THREE.BoxGeometry(0.11, 0.72, 0.11).translate(0, 0.36, 0),
  rail: () => new THREE.BoxGeometry(1, 0.07, 0.05),
  lampPost: () => new THREE.CylinderGeometry(0.035, 0.06, 1.35, 6).translate(0, 0.675, 0),
  lampBulb: () => new THREE.SphereGeometry(0.13, 10, 8),
  lampCap: () => new THREE.ConeGeometry(0.17, 0.12, 8).translate(0, 0.08, 0),
  pole: () => new THREE.CylinderGeometry(0.035, 0.05, 2.2, 6).translate(0, 1.1, 0),
  flag: () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.13, 0, 0, 0.13, 0, 0, 0, -0.26, 0]), 3)); g.computeVertexNormals(); return g; },
  rope: () => new THREE.CylinderGeometry(0.012, 0.012, 1, 4),
  shell: () => new THREE.ConeGeometry(0.13, 0.1, 9, 1).translate(0, 0.05, 0),
  star: () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.07 : 0.17; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }).rotateX(-Math.PI / 2); },
  drift: () => new THREE.SphereGeometry(0.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.38, 1),
  icicle: () => new THREE.ConeGeometry(0.07, 0.55, 6).rotateX(Math.PI).translate(0, -0.27, 0),
  frost: () => new THREE.OctahedronGeometry(0.17, 0).scale(1, 2.3, 1).translate(0, 0.36, 0),
  cone: () => new THREE.ConeGeometry(0.06, 0.15, 6).translate(0, 0.07, 0),
  obsidian: () => new THREE.CylinderGeometry(0.1, 0.2, 1, 6).translate(0, 0.5, 0),
  ember: () => new THREE.SphereGeometry(0.05, 6, 4),
  crack: () => new THREE.CircleGeometry(0.22, 7).rotateX(-Math.PI / 2).translate(0, 0.025, 0),
  lollyStick: () => new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5).translate(0, 0.3, 0),
  lollyDisc: () => new THREE.CylinderGeometry(0.19, 0.19, 0.07, 16).rotateX(Math.PI / 2).translate(0, 0.7, 0),
  sprinkle: () => new THREE.CapsuleGeometry(0.025, 0.1, 2, 4).rotateZ(Math.PI / 2).translate(0, 0.03, 0),
  gumdrop: () => new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 1),
  wafer: () => new THREE.BoxGeometry(0.18, 0.62, 0.09).translate(0, 0.31, 0),
  holo: () => new THREE.TorusGeometry(0.35, 0.03, 6, 24),
  pylon: () => new THREE.BoxGeometry(0.14, 0.85, 0.14).translate(0, 0.425, 0),
  pylonCap: () => new THREE.SphereGeometry(0.09, 8, 6).translate(0, 0.92, 0),
  ast: () => new THREE.DodecahedronGeometry(0.26, 0),
  stud: () => new THREE.SphereGeometry(0.055, 6, 4).translate(0, 0.05, 0),
  bolt: () => new THREE.CylinderGeometry(0.08, 0.08, 0.08, 6).translate(0, 0.04, 0),
  gear: () => new THREE.TorusGeometry(0.17, 0.055, 4, 8).rotateX(Math.PI / 2).translate(0, 0.03, 0),
  box: () => new THREE.BoxGeometry(0.42, 0.42, 0.42).translate(0, 0.21, 0),
  step: () => new THREE.CylinderGeometry(0.42, 0.46, 0.08, 10).translate(0, 0.03, 0),
};
const geo = k => gm(k, GEO[k]);
const std = (k, o = {}) => mm('s' + k, () => new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', roughness: 0.75 }, o)));
const glow = k => mm('g' + k, () => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));

class Inst {
  constructor() { this.b = new Map(); this.d = new THREE.Object3D(); }
  add(key, mat, x, y, z, ry = 0, s = 1, col = '#ffffff', rx = 0, rz = 0, shadow = false) {
    let e = this.b.get(key + '|' + mat.uuid); if (!e) { e = { geo: geo(key), mat, list: [], shadow }; this.b.set(key + '|' + mat.uuid, e); }
    const d = this.d; d.position.set(x, y, z); d.rotation.set(rx, ry, rz); if (typeof s === 'number') d.scale.setScalar(s); else d.scale.set(s[0], s[1], s[2]); d.updateMatrix();
    e.list.push([d.matrix.clone(), col]);
  }
  addM(key, mat, m4, col, shadow) { let e = this.b.get(key + '|' + mat.uuid); if (!e) { e = { geo: geo(key), mat, list: [], shadow }; this.b.set(key + '|' + mat.uuid, e); } e.list.push([m4.clone(), col]); }
  build(parent) {
    let n = 0, calls = 0; const c = new THREE.Color();
    for (const e of this.b.values()) { const im = new THREE.InstancedMesh(e.geo, e.mat, e.list.length); e.list.forEach(([m, col], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.set(col)); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = !!e.shadow; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.detail = true; parent.add(im); n += e.list.length; calls++; }
    return { instances: n, drawCalls: calls };
  }
}
export function biomeOf(style, gal) {
  if (style === 'snow' || style === 'ice') return 'ice';
  if (style === 'basalt') return 'fire';
  if (style === 'candy' || style === 'mint' || style === 'lemon') return 'candy';
  if (style === 'cloud') return gal === 2 ? 'candy' : 'workshop';
  if (style === 'brass' || style === 'wood') return gal === 2 ? 'fire' : 'workshop';
  if (style === 'jungle') return 'jungle';
  if (['moon', 'cosmic', 'neon', 'rune', 'crystal', 'glass'].includes(style)) return 'space';
  return 'tropic';
}
const PAL = {
  tropic: { tuft: ['#3fcf3a', '#5fe04a', '#2cb84a'], pebble: ['#f2e2c8', '#d8c8b0', '#ffb0c0', '#bfe4ff'], bloom: ['#ff5fa8', '#ffd23f', '#ffffff', '#a18bff', '#ff7a3a', '#3fd0ff'], bush: ['#2fb84a', '#3fcf5a', '#1f9a4a'], post: '#a0703c', lamp: '#ffd27a', flags: ['#ff4f6a', '#ffd23f', '#3fd0ff', '#7ce36b', '#a18bff', '#ffffff'] },
  jungle: { tuft: ['#10dca0', '#18c8b0', '#0fb090'], pebble: ['#5ff4ff', '#ff7cf0', '#ffe36b'], bloom: ['#ff4fe8', '#5ff8ff', '#ffe03a'], bush: ['#0f9a8a', '#13b29a', '#0a7a7a'], post: '#2a5a5a', lamp: '#7ff7ff', flags: ['#ff4fe8', '#5ff8ff', '#ffe03a'] },
  workshop: { tuft: ['#7ad04a', '#9ae05a'], pebble: ['#c8ccd8', '#a8b0c0', '#e0a640'], bloom: ['#ff7a3a', '#ffd23f', '#3fd0ff'], bush: ['#4fb84a', '#3fa84a'], post: '#8a5a32', lamp: '#ffe0a0', flags: ['#ff4f6a', '#ffd23f', '#3fd0ff', '#ffffff'] },
  ice: { tuft: ['#e8f8ff', '#cfefff'], pebble: ['#ffffff', '#cfefff', '#9fd8ff'], bloom: ['#8fe8ff', '#c9b8ff', '#ffffff'], bush: ['#e8f8ff', '#d8f0ff'], post: '#e8f4ff', lamp: '#9ff6ff', flags: ['#3fb0ff', '#ffffff', '#9f8bff', '#7ff0ff'] },
  fire: { tuft: ['#3a2a30', '#5a3a3a'], pebble: ['#2a1e24', '#3a2a30', '#ff7a1a'], bloom: ['#ff7a1a', '#ffd23f'], bush: ['#4a2a2a', '#3a2228'], post: '#2a1e24', lamp: '#ff9a3a', flags: ['#ff3a1a', '#ffd23f', '#ff7a1a', '#2a1e24'] },
  candy: { tuft: ['#ff9ccf', '#8ff5c8', '#fff3a0'], pebble: ['#ff4fa8', '#3fd0ff', '#ffd23f', '#7cff6b', '#ffffff', '#a26bff'], bloom: ['#ff4fa8', '#ffffff', '#ffd23f', '#3fd0ff'], bush: ['#ffb8e0', '#c8ffe8', '#fff0a8'], post: '#e8b070', lamp: '#ffe0f0', flags: ['#ff4fa8', '#3fd0ff', '#ffd23f', '#7cff6b', '#ffffff'] },
  space: { tuft: ['#7a6ad8', '#5a4ab8', '#9a8af8'], pebble: ['#b8b2d0', '#8a84a8', '#d8d4ec'], bloom: ['#7ff0ff', '#ff4fd8', '#ffd23f'], bush: ['#4a3a9a', '#5a4ab8'], post: '#2a1a50', lamp: '#7ff0ff', flags: ['#40e8ff', '#ff4fd8', '#ffd23f', '#ffffff'] },
};
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

// islands: [{x,y,z,r,style,arena,start}], occ: [[x,y,z,rad]]
export function decorate({ parent, islands, gal = 0, seed = 1, occ = [], solid = null, avoid = null, landmarks = true, trees = true }) {
  const I = new Inst(); const r = rng(seed * 13 + 7); const anims = []; const groups = [];
  const free = (x, y, z, need) => { if (avoid && avoid(x, y, z, need)) return false; for (const o of occ) { if (Math.abs(o[1] - y) > 3) continue; const dx = o[0] - x, dz = o[2] - z; if (dx * dx + dz * dz < (need + o[3]) * (need + o[3])) return false; } return true; };
  const take = (x, y, z, rad) => occ.push([x, y, z, rad]);
  // finn et ledig punkt på øya (a0..a1 = ring-andel av radius, sides = kun sidene)
  const spot = (isl, a0, a1, need, sides, tries = 14) => { for (let k = 0; k < tries; k++) { let a = r() * Math.PI * 2; if (sides) { const sd = r() < 0.5 ? 0 : Math.PI; a = sd + (r() - 0.5) * 1.6; } const d = isl.r * (a0 + (a1 - a0) * Math.sqrt(r())); const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d; if (free(x, isl.y, z, need)) return [x, z, a]; } return null; };
  let li = 0;
  islands.forEach((isl, idx) => {
    const B = biomeOf(isl.style, gal), P = PAL[B], R = isl.r, y = isl.y; const arena = !!isl.arena;
    const area = R * R;
    const nT = Math.min(70, Math.round(area * (arena ? 0.25 : 1.1)));
    // bunndekke: dusker, småstein, blomster
    for (let i = 0; i < nT; i++) { const a = r() * Math.PI * 2, d = R * (arena ? 0.82 + r() * 0.14 : Math.sqrt(r()) * 0.95); const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d; if (avoid && avoid(x, y, z, 0.1)) continue; const s = 0.7 + r() * 0.7;
      if (B === 'candy') I.add('sprinkle', std('spr', { roughness: 0.35 }), x, y, z, r() * 6, 1 + r() * 0.5, pick(r, P.pebble));
      else if (B === 'space' && i % 3 === 0) I.add('stud', glow('stud'), x, y, z, 0, s, pick(r, P.bloom));
      else if (B === 'fire' && i % 2) I.add('ember', glow('emb'), x, y + 0.04, z, 0, s, i % 4 === 1 ? '#ffd23f' : '#ff7a1a');
      else if (B === 'ice' && i % 3 === 0) I.add('drift', std('drift', { roughness: 0.6, emissive: '#bfefff', emissiveIntensity: 0.15 }), x, y, z, r() * 6, 0.5 + r() * 0.7, '#ffffff');
      else I.add('tuft', std('tuft' + B, { roughness: 0.8, emissive: B === 'jungle' ? '#05302a' : '#000000' }), x, y, z, r() * 6, s, pick(r, P.tuft));
    }
    const nP = Math.round(R * (arena ? 1.2 : 2.4));
    for (let i = 0; i < nP; i++) { const a = r() * Math.PI * 2, d = R * (arena ? 0.85 + r() * 0.12 : 0.25 + Math.sqrt(r()) * 0.7); const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d; if (avoid && avoid(x, y, z, 0.1)) continue;
      if (B === 'workshop' && i % 2) I.add(i % 4 === 1 ? 'gear' : 'bolt', std('metal', { metalness: 0.8, roughness: 0.3 }), x, y, z, r() * 6, 0.8 + r() * 0.6, pick(r, P.pebble));
      else I.add('pebble', std('peb' + B, { roughness: 0.6, flatShading: true, emissive: B === 'fire' ? '#3a0a00' : '#000000' }), x, y + 0.03, z, r() * 6, [0.6 + r() * 0.9, 0.4 + r() * 0.4, 0.6 + r() * 0.9], pick(r, P.pebble));
    }
    if (!arena) {
      const nF = Math.round(R * 1.6);
      for (let i = 0; i < nF; i++) { const p = spot(isl, 0.3, 0.93, 0.25, false, 4); if (!p) continue; const [x, z] = p; const s = 0.8 + r() * 0.6;
        // klynge med 3 blomster
        for (let k = 0; k < 3; k++) { const ox = x + (r() - 0.5) * 0.4, oz = z + (r() - 0.5) * 0.4; if (B === 'candy') { I.add('lollyStick', std('stick', { roughness: 0.4 }), ox, y, oz, 0, s * 0.6, '#ffffff'); I.add('lollyDisc', std('lolly', { roughness: 0.3 }), ox, y, oz, r() * 6, s * 0.6, pick(r, P.bloom)); continue; }
          if (B === 'space') { I.add('pylon', std('pyl', { metalness: 0.6, roughness: 0.35 }), ox, y, oz, r() * 6, s * 0.45, '#2a1a50'); I.add('pylonCap', glow('pc'), ox, y, oz, 0, s * 0.45, pick(r, P.bloom)); continue; }
          if (B === 'fire') { I.add('crack', glow('crack'), ox, y, oz, r() * 6, s, '#ff6a1a'); continue; }
          I.add('stem', std('stem', { roughness: 0.7 }), ox, y, oz, 0, s, B === 'ice' ? '#bfe8ff' : '#2a9a3a'); I.add('bloom', B === 'jungle' || B === 'ice' ? glow('bl') : std('bloom', { roughness: 0.5 }), ox, y, oz, r() * 6, s, pick(r, P.bloom)); I.add('bloomC', std('bc', { roughness: 0.5 }), ox, y, oz, 0, s, '#ffe36b'); }
      }
      // busker og mosegrodde steiner langs kanten
      const nB = Math.max(2, Math.round(R * 0.7));
      for (let i = 0; i < nB; i++) { const p = spot(isl, 0.78, 0.95, 0.45, true, 6); if (!p) continue; const [x, z] = p; take(x, y, z, 0.35); const s = 0.8 + r() * 0.6;
        if (B === 'fire') { I.add('obsidian', std('obs', { color: '#ffffff', roughness: 0.15, metalness: 0.4 }), x, y, z, r() * 6, [s, 0.7 + r() * 1.2, s], '#1e1420', 0, (r() - 0.5) * 0.3, true); I.add('ember', glow('emb'), x + 0.2, y + 0.1, z, 0, 1.4, '#ff9a1a'); }
        else if (B === 'candy') I.add('gumdrop', std('gum', { roughness: 0.25 }), x, y, z, 0, s * 1.3, pick(r, P.pebble), 0, 0, true);
        else if (B === 'space') I.add('ast', std('ast', { roughness: 0.8, flatShading: true }), x, y + 1.3 + r() * 1.4, z, r() * 6, s, '#8a84a8', r() * 3, 0, true);
        else if (B === 'ice' && i % 2) I.add('frost', std('frost', { roughness: 0.1, emissive: '#3fb0ff', emissiveIntensity: 0.9, transparent: true, opacity: 0.9 }), x, y, z, r() * 6, s, '#bff4ff', 0, (r() - 0.5) * 0.4);
        else if (i % 3 === 2) { I.add('rock', std('rock', { roughness: 0.9, flatShading: true }), x, y + 0.1, z, r() * 6, [s, s * 0.7, s], B === 'ice' ? '#d8ecff' : '#a8a098', 0, 0, true); I.add('moss', std('moss', { roughness: 0.9 }), x, y + 0.12, z, r() * 6, [s * 1.05, s * 0.8, s * 1.05], B === 'ice' ? '#ffffff' : '#4fb84a'); }
        else { I.add('bush', std('bush' + B, { roughness: 0.75, flatShading: true }), x, y, z, r() * 6, s, pick(r, P.bush), 0, 0, true); if (B === 'tropic' || B === 'workshop') I.add('berry', std('berry', { roughness: 0.4 }), x, y, z, 0, s, pick(r, ['#ff3b5c', '#ffd23f', '#ff7cf0'])); }
      }
      // strand: skjell og sjøstjerner
      if (isl.style === 'sand' || isl.style === 'coral' || (B === 'tropic' && idx % 2)) for (let i = 0; i < Math.round(R * 0.8); i++) { const a = r() * Math.PI * 2, d = R * (0.86 + r() * 0.1); const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d; if (i % 2) I.add('star', std('star', { roughness: 0.5 }), x, y + 0.01, z, r() * 6, 0.8 + r() * 0.5, pick(r, ['#ff8a2e', '#ff4f6a', '#ffd23f'])); else I.add('shell', std('shell', { roughness: 0.4 }), x, y, z, r() * 6, [1, 0.8, 1.3], pick(r, ['#ffd9e8', '#fff2c8', '#c8f4ff'])); }
      // istapper rundt kanten
      if (B === 'ice') for (let i = 0; i < Math.round(R * 2.2); i++) { const a = i / Math.round(R * 2.2) * Math.PI * 2 + r() * 0.2; I.add('icicle', std('icicle', { roughness: 0.05, emissive: '#3f9fe0', emissiveIntensity: 0.4, transparent: true, opacity: 0.85 }), isl.x + Math.cos(a) * (R + 0.02), y - 0.18, isl.z + Math.sin(a) * (R + 0.02), 0, [1, 0.6 + r() * 1.1, 1], '#cff4ff'); }
      if (B === 'ice') for (let i = 0; i < Math.round(R); i++) { const p = spot(isl, 0.5, 0.92, 0.15, false, 3); if (p) I.add('cone', std('pcone', { roughness: 0.8, flatShading: true }), p[0], y, p[1], r() * 6, 1, '#7a4a2a'); }
      // gjerde, lykter og vimpler på store øyer
      if (R >= 4.8) {
        const sd = idx % 2 ? 0 : Math.PI; const a0 = sd - 0.55, nPost = Math.max(3, Math.round(R * 0.55)); const fr = R * 0.93; let prev = null;
        for (let k = 0; k < nPost; k++) { const a = a0 + k / (nPost - 1) * 1.1; const x = isl.x + Math.cos(a) * fr, z = isl.z + Math.sin(a) * fr; if (!free(x, y, z, 0.3)) { prev = null; continue; } take(x, y, z, 0.2);
          if (B === 'candy') I.add('wafer', std('wafer', { roughness: 0.6 }), x, y, z, -a, 1, k % 2 ? '#e8b070' : '#ffe0b0', 0, 0, true); else if (B !== 'space') I.add('post', std('post', { roughness: 0.8 }), x, y, z, -a, 1, P.post, 0, 0, true); else { I.add('pylon', std('pyl', { metalness: 0.6, roughness: 0.35 }), x, y, z, 0, 1, '#2a1a50', 0, 0, true); I.add('pylonCap', glow('pc'), x, y, z, 0, 1, k % 2 ? '#40e8ff' : '#ff4fd8'); }
          if (prev && B !== 'space') { const mx = (prev[0] + x) / 2, mz = (prev[1] + z) / 2, L = Math.hypot(x - prev[0], z - prev[1]); const ry = -Math.atan2(z - prev[1], x - prev[0]); for (const hy of [0.32, 0.58]) I.add('rail', std('post', { roughness: 0.8 }), mx, y + hy, mz, ry, [L, 1, 1], B === 'candy' ? '#ffffff' : P.post); }
          prev = [x, z]; }
        // lykter
        for (let k = 0; k < 2; k++) { const p = spot(isl, 0.8, 0.92, 0.4, true, 8); if (!p) continue; take(p[0], y, p[1], 0.3); I.add('lampPost', std('lamp', { metalness: 0.6, roughness: 0.35 }), p[0], y, p[1], 0, 1, '#2c3550', 0, 0, true); I.add('lampBulb', glow('bulb'), p[0], y + 1.42, p[1], 0, 1, P.lamp); I.add('lampCap', std('lamp', { metalness: 0.6, roughness: 0.35 }), p[0], y + 1.48, p[1], 0, 1, '#2c3550'); }
        // vimpelsnor mellom to stolper
        { const sd2 = idx % 2 ? Math.PI : 0; const aA = sd2 - 0.5, aB = sd2 + 0.5, rr = R * 0.9; const A = [isl.x + Math.cos(aA) * rr, isl.z + Math.sin(aA) * rr], Bp = [isl.x + Math.cos(aB) * rr, isl.z + Math.sin(aB) * rr];
          if (free(A[0], y, A[1], 0.3) && free(Bp[0], y, Bp[1], 0.3)) { take(A[0], y, A[1], 0.2); take(Bp[0], y, Bp[1], 0.2); for (const q of [A, Bp]) I.add('pole', std('pole', { roughness: 0.6 }), q[0], y, q[1], 0, 1, P.post, 0, 0, true);
            const N = 9, L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), ry = -Math.atan2(Bp[1] - A[1], Bp[0] - A[0]); let pp = null;
            for (let k = 0; k <= N; k++) { const t = k / N; const x = A[0] + (Bp[0] - A[0]) * t, z = A[1] + (Bp[1] - A[1]) * t, yy = y + 2.15 - Math.sin(t * Math.PI) * 0.55; if (pp) { const v = new THREE.Vector3(x - pp[0], yy - pp[1], z - pp[2]); const m = new THREE.Matrix4(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); m.compose(new THREE.Vector3((x + pp[0]) / 2, (yy + pp[1]) / 2, (z + pp[2]) / 2), q, new THREE.Vector3(1, v.length(), 1)); I.addM('rope', std('rope', { roughness: 0.9 }), m, '#f1e6c8'); }
              if (k > 0 && k < N) I.add('flag', mm('flagM', () => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 })), x, yy - 0.02, z, ry, 1, P.flags[k % P.flags.length]); pp = [x, yy, z]; } } }
      }
      // svevende holo-ringer i rommet
      if (B === 'space') for (let i = 0; i < 2; i++) { const p = spot(isl, 0.4, 0.9, 0.3, true, 4); if (p) I.add('holo', glow('holo'), p[0], y + 2.2 + r(), p[1], r() * 6, 1 + r(), pick(r, P.bloom), Math.PI / 2 + (r() - 0.5) * 0.6); }
      // trær
      if (trees && R >= 4.5 && B !== 'space') { const p = spot(isl, 0.8, 0.93, 1.0, true, 8); if (p) { take(p[0], y, p[1], 0.9); let t;
          if (B === 'candy') t = buildCandy(0.8 + r() * 0.25, idx); else if (B === 'ice') t = buildPine(0.95 + r() * 0.3, true, idx); else if (B === 'fire') t = null; else if (B === 'jungle' || B === 'workshop') t = buildLush(0.85 + r() * 0.2, idx, idx % 2 === 0); else t = idx % 3 === 0 ? buildLush(0.9, idx, true) : buildPalm(0.95 + r() * 0.25, idx);
          if (t) { t.position.set(p[0], y, p[1]); t.rotation.y = r() * 6; t.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); parent.add(t); groups.push(t); if (t.userData.tree.kind === 'palm') anims.push({ o: t.userData.crown, type: 'sway', ph: idx }); if (solid) solid(p[0], y, p[1], 0.28, t.userData.tree.kind === 'pine' ? 2.6 : 3.4); } } }
      // små landemerker: vindmølle, fyr, radar, vindhjul, parabol
      if (landmarks && R >= 5 && (li++ % 2 === 0)) { const p = spot(isl, 0.8, 0.92, 0.9, true, 8); if (p) { take(p[0], y, p[1], 0.8); const lm = landmark(B, idx); lm.g.position.set(p[0], y, p[1]); lm.g.rotation.y = Math.atan2(isl.x - p[0], isl.z - p[1]); parent.add(lm.g); groups.push(lm.g); anims.push(...lm.anims); if (solid) solid(p[0], y, p[1], 0.35, 2.0); } }
    }
  });
  const st = I.build(parent);
  return { anims, groups, instances: st.instances, drawCalls: st.drawCalls + groups.length };
}
export function landmark(B, seed) {
  const g = new THREE.Group(); const anims = [];
  const M = (c, o = {}) => mm('lm' + c + JSON.stringify(o), () => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o)));
  const G = c => mm('lmg' + c, () => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (B === 'tropic' || B === 'workshop' || B === 'jungle') {
    const wm = model('windmill', 2.75); g.add(wm);
    const hub = add(new THREE.Group(), 0, 1.86, 0.78), wd = M('#a86c3c', { roughness: 0.75 }), cl = M('#fff3dc', { roughness: 0.8, side: THREE.DoubleSide }), rd = M('#e8553f', { roughness: 0.8, side: THREE.DoubleSide });
    { const n = new THREE.Mesh(gm('wmN', () => new THREE.SphereGeometry(0.12, 16, 12)), M('#d8963c', { metalness: 0.6, roughness: 0.35 })); n.castShadow = true; hub.add(n); }
    for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = i * Math.PI / 2 + 0.3; hub.add(b);
      const sp = new THREE.Mesh(gm('wmS', () => new THREE.CylinderGeometry(0.025, 0.035, 1.25, 8).translate(0, 0.62, 0)), wd), sl = new THREE.Mesh(gm('wmC', () => { const q = new THREE.PlaneGeometry(0.34, 0.92, 4, 6), p = q.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin((p.getX(k) / 0.34 + 0.5) * Math.PI) * 0.05); q.translate(0.19, 0.76, 0.01); q.computeVertexNormals(); return q; }), i % 2 ? rd : cl); b.add(sp, sl);
      for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(gm('wmL', () => new THREE.BoxGeometry(0.38, 0.03, 0.03)), wd); s.position.set(0.18, 0.32 + k * 0.295, 0.0); b.add(s); } b.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
    anims.push({ o: hub, type: 'spinZ', speed: 1.6 });
  } else if (B === 'ice') {
    add(new THREE.Mesh(gm('lhT', () => new THREE.CylinderGeometry(0.26, 0.4, 2.0, 12)), M('#ffffff')), 0, 1.0, 0);
    for (let i = 0; i < 2; i++) add(new THREE.Mesh(gm('lhS', () => new THREE.CylinderGeometry(0.34, 0.35, 0.22, 12)), M('#ff4f6a')), 0, 0.5 + i * 0.8, 0);
    add(new THREE.Mesh(gm('lhL', () => new THREE.SphereGeometry(0.2, 12, 10)), G('#fff6b0')), 0, 2.15, 0);
    const beam = add(new THREE.Group(), 0, 2.15, 0); const bm = new THREE.Mesh(gm('lhB', () => new THREE.ConeGeometry(0.35, 2.4, 12, 1, true).rotateZ(Math.PI / 2).translate(1.2, 0, 0)), mm('lhBM', () => new THREE.MeshBasicMaterial({ color: '#fff6b0', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }))); beam.add(bm);
    add(new THREE.Mesh(gm('lhC', () => new THREE.ConeGeometry(0.34, 0.4, 12)), M('#3a4466')), 0, 2.45, 0);
    anims.push({ o: beam, type: 'spinY', speed: 1.4 });
  } else if (B === 'fire') {
    add(new THREE.Mesh(gm('ssT', () => new THREE.CylinderGeometry(0.25, 0.38, 2.0, 10)), M('#4a3a40', { metalness: 0.5 })), 0, 1.0, 0);
    add(new THREE.Mesh(gm('ssR', () => new THREE.TorusGeometry(0.27, 0.06, 6, 16).rotateX(Math.PI / 2)), M('#ffb000', { metalness: 0.8, emissive: '#7a3a00' })), 0, 1.9, 0);
    const rad = add(new THREE.Group(), 0, 2.15, 0); const dish = new THREE.Mesh(gm('rdD', () => new THREE.SphereGeometry(0.42, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(-Math.PI / 2)), M('#c8ccd8', { metalness: 0.7, side: THREE.DoubleSide })); dish.rotation.x = 0.5; rad.add(dish);
    const tip = new THREE.Mesh(gm('rdT', () => new THREE.SphereGeometry(0.06, 8, 6)), G('#ff5a1a')); tip.position.set(0, 0.25, 0.3); rad.add(tip);
    anims.push({ o: rad, type: 'spinY', speed: 1.2 });
  } else if (B === 'candy') {
    add(new THREE.Mesh(gm('pwS', () => new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8)), M('#ffffff')), 0, 0.9, 0);
    const hub = add(new THREE.Group(), 0, 1.8, 0.08); const cols = ['#ff4fa8', '#3fd0ff', '#ffd23f', '#7cff6b'];
    for (let i = 0; i < 4; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.55, 0.1); s.lineTo(0.2, 0.45); s.closePath(); const b = new THREE.Mesh(gm('pwB', () => new THREE.ShapeGeometry(s)), M(cols[i], { side: THREE.DoubleSide })); b.rotation.z = i * Math.PI / 2; hub.add(b); }
    anims.push({ o: hub, type: 'spinZ', speed: 2.4 });
  } else {
    add(new THREE.Mesh(gm('sdP', () => new THREE.CylinderGeometry(0.08, 0.14, 1.4, 8)), M('#8892a8', { metalness: 0.8 })), 0, 0.7, 0);
    const rad = add(new THREE.Group(), 0, 1.5, 0); const dish = new THREE.Mesh(gm('sdD', () => new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3)), M('#e8eef8', { metalness: 0.5, side: THREE.DoubleSide })); dish.rotation.x = -1.0; rad.add(dish);
    const ant = new THREE.Mesh(gm('sdA', () => new THREE.SphereGeometry(0.08, 8, 6)), G('#40e8ff')); ant.position.set(0, 0.35, 0.3); rad.add(ant);
    anims.push({ o: rad, type: 'spinY', speed: 0.7 });
  }
  return { g, anims };
}
