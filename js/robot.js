import * as THREE from 'three';
import { roundedBox } from './tex.js';
import { spark, model, modelMat } from './assets.js';

// ---------- Sparkbot: levende lyspære med gnist-hjerte, fjær-armer og store støvler ----------
const FW = 512, FH = 320, faceTex = {};
function drawFace(g, mode) {
  g.clearRect(0, 0, FW, FH); const L = 172, R = 340, Y = 150; g.lineCap = g.lineJoin = 'round';
  const el = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI * 2); g.fill(); };
  const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  const arc = (x, y, r, a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const BR = '#3a1c14', CO = '#f0603f';
  for (const x of [L - 58, R + 58]) { const q = g.createRadialGradient(x, 214, 2, x, 214, 40); q.addColorStop(0, 'rgba(255,96,84,.78)'); q.addColorStop(0.6, 'rgba(255,110,90,.5)'); q.addColorStop(1, 'rgba(255,120,100,0)'); g.fillStyle = q; g.fillRect(x - 42, 172, 84, 84); }
  const eye = (x, w, h) => { el(x, Y, w + 7, h + 7, 'rgba(255,255,255,.95)'); const q = g.createRadialGradient(x, Y + h * 0.45, 2, x, Y, h); q.addColorStop(0, '#a85a2a'); q.addColorStop(0.55, '#52261a'); q.addColorStop(1, '#2a120e'); el(x, Y, w, h, q); el(x - w * 0.32, Y - h * 0.36, w * 0.36, h * 0.3, '#fff'); el(x + w * 0.36, Y + h * 0.36, w * 0.17, h * 0.14, 'rgba(255,255,255,.9)'); };
  const brow = (x, y, tilt) => { const s = x < 256 ? 1 : -1; line([[x - 24, y + tilt * s * 24], [x + 24, y - tilt * s * 24]], 17, CO); };
  const smile = (r = 26, w = 9, y = 206) => arc(256, y, r, 0.15 * Math.PI, 0.85 * Math.PI, w, BR);
  const open = (w, h, y = 214) => { g.fillStyle = '#6a1c20'; g.beginPath(); g.moveTo(256 - w, y); g.quadraticCurveTo(256, y - 8, 256 + w, y); g.quadraticCurveTo(256 + w * 0.8, y + h, 256, y + h); g.quadraticCurveTo(256 - w * 0.8, y + h, 256 - w, y); g.fill(); g.save(); g.clip(); el(256, y + h, w * 0.7, h * 0.45, '#ff7f7a'); g.restore(); };
  if (mode === 'blink') { for (const x of [L, R]) arc(x, Y - 10, 32, 0.15 * Math.PI, 0.85 * Math.PI, 11, BR); brow(L, 92, 0.12); brow(R, 92, 0.12); smile(); }
  else if (mode === 'happy') { for (const x of [L, R]) arc(x, Y + 22, 34, 1.12 * Math.PI, 1.88 * Math.PI, 14, BR); brow(L, 94, 0.14); brow(R, 94, 0.14); open(36, 42); }
  else if (mode === 'wide') { for (const x of [L, R]) eye(x, 42, 50); brow(L, 80, 0.1); brow(R, 80, 0.1); el(256, 232, 15, 19, '#6a1c20'); }
  else if (mode === 'determined') { for (const x of [L, R]) eye(x, 36, 40); brow(L, 98, -0.42); brow(R, 98, -0.42); g.strokeStyle = BR; g.lineWidth = 9; g.beginPath(); g.moveTo(230, 224); g.quadraticCurveTo(262, 236, 286, 214); g.stroke(); }
  else if (mode === 'hurt') { for (const [x, s] of [[L, 1], [R, -1]]) line([[x - 24 * s, Y - 24], [x + 18 * s, Y], [x - 24 * s, Y + 24]], 13, BR); brow(L, 82, 0.3); brow(R, 82, 0.3); line([[226, 228], [241, 218], [256, 230], [271, 218], [286, 228]], 9, BR); }
  else if (mode === 'sad') { for (const x of [L, R]) eye(x, 35, 42); brow(L, 86, 0.4); brow(R, 86, 0.4); arc(256, 246, 22, 1.18 * Math.PI, 1.82 * Math.PI, 9, BR); }
  else if (mode === 'sparkle') { for (const x of [L, R]) { eye(x, 40, 47); g.fillStyle = '#ffe36b'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 5 : 19; g.lineTo(x + Math.cos(a) * q, Y + 6 + Math.sin(a) * q); } g.fill(); } brow(L, 82, 0.12); brow(R, 82, 0.12); open(30, 34); }
  else { for (const x of [L, R]) eye(x, 37, 45); brow(L, 86, 0.1); brow(R, 86, 0.1); smile(); }
}
function faceOf(mode) { if (faceTex[mode]) return faceTex[mode]; const c = document.createElement('canvas'); c.width = FW; c.height = FH; drawFace(c.getContext('2d'), mode); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return faceTex[mode] = t; }

const glowM = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const addGlowM = (c, o = 0.8) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
// Lyn-formen går igjen overalt: antenne, samle-gnister og emblem
function boltGeo(h, d) { const s = new THREE.Shape(); [[0.1, 0.5], [-0.3, -0.06], [-0.04, -0.06], [-0.14, -0.5], [0.32, 0.12], [0.05, 0.12], [0.3, 0.5]].forEach(([x, y], i) => i ? s.lineTo(x * h, y * h) : s.moveTo(x * h, y * h)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: h * 0.05, bevelThickness: h * 0.05, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; }
const share = g => { g.userData.shared = true; return g; };
const antBolt = share(boltGeo(0.3, 0.05));
class Coil extends THREE.Curve { constructor(r, h, n) { super(); this.r = r; this.h = h; this.n = n; } getPoint(t, o = new THREE.Vector3()) { const a = t * this.n * Math.PI * 2, r = this.r * (t < 0.06 || t > 0.94 ? 0.35 : 1); return o.set(Math.cos(a) * r, t * this.h, Math.sin(a) * r); } }
const coilGeo = share(new THREE.TubeGeometry(new Coil(0.055, 0.1, 2.5), 44, 0.015, 6)), capGeo = share(new THREE.SphereGeometry(0.075, 14, 10));
const copper = new THREE.MeshStandardMaterial({ color: '#d07a45', metalness: 0.75, roughness: 0.3, emissive: '#5a2a10', emissiveIntensity: 0.35 });
const faceGeo = share(new THREE.SphereGeometry(0.3665, 32, 20, Math.PI / 2 - 1.12, 2.24, 0.86, 1.4));
// Ansiktet følger den virkelige pæreformen, så bryn og øyne aldri forsvinner inn i glasset
function fitFace(headGeo) {
  if (headGeo.userData.face) return headGeo.userData.face; const g = faceGeo.clone(), p = g.attributes.position, h = headGeo.attributes.position, V = []; g.userData.shared = true;
  for (let i = 0; i < h.count; i++) { const x = h.getX(i) * HK, y = h.getY(i) * HK - 0.312, z = h.getZ(i) * HK, r = Math.hypot(x, y, z); if (z > -0.1 && r > 0.33 && r < 0.4) V.push([x / r, y / r, z / r, r]); }
  for (let i = 0; i < p.count; i++) { const r0 = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)), x = p.getX(i) / r0, y = p.getY(i) / r0, z = p.getZ(i) / r0; let m = 0.35; for (const v of V) if (v[0] * x + v[1] * y + v[2] * z > 0.991 && v[3] > m) m = v[3]; m += 0.006; p.setXYZ(i, x * m, y * m, z * m); }
  return headGeo.userData.face = g;
}
// Blikket flyttes i teksturen (ikke ved å rotere ansiktet), så begge brynene alltid ligger utenpå glasset
function faceMat() {
  const look = { value: new THREE.Vector2() }, m = new THREE.MeshBasicMaterial({ map: faceOf('normal'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.userData.look = look;
  m.onBeforeCompile = s => { s.uniforms.uLook = look; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uLook;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv += uLook;'); };
  m.customProgramCacheKey = () => 'sparkface'; return m;
}
const heartGeo = share((() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.32); s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5); return new THREE.ShapeGeometry(s, 10); })());

// Én tekstur, mange farger: skyggeleggeren bytter ut mintgrønn emalje og korall-votter per robot.
function sparkMat() {
  const u = { uAcc: { value: new THREE.Color('#4fcdb4') }, uGlove: { value: new THREE.Color('#ff7058') }, uShell: { value: new THREE.Color('#ffffff') } };
  const m = new THREE.MeshStandardMaterial({ map: spark.map, metalnessMap: spark.mr, roughnessMap: spark.mr, metalness: 0.7, roughness: 0.95 }); m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAcc,uGlove,uShell; float sbCream, sbMint;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 k = sqrt(max(diffuseColor.rgb, 0.0)); float mx = max(k.r, max(k.g, k.b)) + 1e-4; float lum = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
        float mint = smoothstep(-0.01, 0.045, (min(k.g, k.b) - k.r) / mx); sbMint = mint;
        float cor = smoothstep(0.2, 0.32, (k.r - k.g) / mx) * (1.0 - smoothstep(0.12, 0.2, (k.g - k.b) / mx)) * smoothstep(0.55, 0.7, k.r);
        sbCream = smoothstep(0.68, 0.8, k.g) * (1.0 - mint) * (1.0 - smoothstep(0.42, 0.55, (k.r - k.b) / mx));
        diffuseColor.rgb = mix(diffuseColor.rgb, uAcc * clamp(0.3 + lum * 1.0, 0.0, 1.12), mint);
        diffuseColor.rgb = mix(diffuseColor.rgb, uGlove * clamp(lum / 0.42, 0.0, 1.15), cor);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uShell * vec3(1.0,0.95,0.8), sbCream); }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - sbMint * 0.92; roughnessFactor = mix(roughnessFactor, 0.38, sbMint);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * sbCream * vec3(0.34,0.28,0.17);'); };
  m.customProgramCacheKey = () => 'sparkbot'; return m;
}
const hsl = {}, tc = new THREE.Color();
const GLOVES = { '#8af0cf': '#d8508f', '#a98bf0': '#ffc23a' };
const gloveFor = c => { if (GLOVES[c]) return GLOVES[c]; tc.set(c).getHSL(hsl, THREE.SRGBColorSpace); return hsl.s > 0.35 && (hsl.h < 0.075 || hsl.h > 0.9) ? '#2fb8a6' : '#ff5f45'; };
const BK = 1.25, HK = BK * 1.42, AK = BK * 1.2, SPLIT = 0.145;

export function makeBot({ accent = '#2fc2a6', eye = '#ffc94a', shell = '#ffffff', scale = 1, jet = true, lod } = {}) {
  const L = lod ?? (scale < 1 ? 1 : 0), part = n => spark.parts[n + '_' + L];
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(scale);
  const mat = sparkMat(), glows = [], addGlows = [];
  const G = () => { const m = glowM(eye); glows.push(m); return m; }, AG = o => { const m = addGlowM(eye, o); addGlows.push(m); return m; };
  const P = (n, sx, sy = sx, sz = sx) => { const m = new THREE.Mesh(part(n), mat); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
  const torso = P('body', BK * 1.14, BK, BK * 1.14); torso.position.y = 0.065; body.add(torso);
  // gnist-hjertet
  const chest = new THREE.Mesh(heartGeo, addGlowM('#ffa51e', 0.4)); chest.scale.setScalar(0.1); const chestG = new THREE.Group(); chestG.position.set(0, 0.5, 0.285); chestG.rotation.x = -0.12; chestG.add(chest); body.add(chestG); chest.geometry = heartGeo;
  const heart = new THREE.Group(); chestG.remove(chest); chest.scale.setScalar(1); heart.scale.setScalar(0.085); heart.add(chest); chestG.add(heart);
  const chestHalo = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), AG(0.13)); chestHalo.position.z = 0.004; chestG.add(chestHalo);
  // pære-hodet
  const headG = new THREE.Group(); headG.position.y = 0.69; body.add(headG);
  const head = P('head', HK); headG.add(head);
  const eyes = new THREE.Mesh(fitFace(part('head')), faceMat()); eyes.position.y = 0.312; eyes.renderOrder = 1; headG.add(eyes);
  // kobberfjær med lyn på toppen
  const antenna = new THREE.Group(); antenna.position.y = 0.87; headG.add(antenna);
  const c1 = new THREE.Mesh(coilGeo, copper); c1.scale.y = 0.7; antenna.add(c1);
  const antTip = new THREE.Group(); antTip.position.y = 0.07; antenna.add(antTip);
  const c2 = new THREE.Mesh(coilGeo, copper); c2.scale.set(0.85, 0.7, 0.85); antTip.add(c2);
  const bulb = new THREE.Group(); bulb.position.y = 0.2; antTip.add(bulb);
  { const bolt = new THREE.Mesh(antBolt, G()); bolt.scale.setScalar(1.12); bulb.add(bolt); }
  const hatSlot = new THREE.Group(); hatSlot.position.y = 0.6; headG.add(hatSlot);
  // fjær-armer: spiral (kan strekkes) + vott
  const arms = [], fists = [], legs = [], soles = [];
  for (const s of [-1, 1]) { const k = s < 0 ? 'R' : 'L'; const a = new THREE.Group(); a.position.set(s * 0.225, 0.56, 0); body.add(a);
    const coil = P('coil' + k, AK), hand = new THREE.Group(); a.add(coil, hand); const hm = P('hand' + k, AK * 1.12); hand.add(hm); hand.position.y = -SPLIT * AK;
    const cap = new THREE.Mesh(capGeo, copper); a.add(cap);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), addGlowM('#ffc23a', 0.55)); fist.position.y = -0.12; fist.visible = false; hand.add(fist);
    a.rotation.z = s * 0.35; arms.push(a); fists.push(fist); }
  for (const s of [-1, 1]) { const k = s < 0 ? 'R' : 'L'; const l = new THREE.Group(); l.position.set(s * 0.14, 0.2, 0); body.add(l);
    const boot = P('leg' + k, AK * 1.12, 1.85, AK * 1.12); l.add(boot); const cap = new THREE.Mesh(capGeo, copper); cap.scale.setScalar(0.9); l.add(cap);
    const sole = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), G()); sole.rotation.x = Math.PI / 2; sole.scale.set(1, 1.35, 1); sole.position.set(0, -0.197, 0.05); l.add(sole); legs.push(l); soles.push(sole); }
  const jetBeams = [];
  if (jet) { const bm = addGlowM('#ff9a2e', 0.6), cm = addGlowM('#fff0b0', 0.75);
    for (const l of legs) { const g = new THREE.Group(); g.position.y = -0.17; l.add(g); const o = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.03, 1, 14, 1, true), bm); o.position.y = -0.5; g.add(o); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.015, 1, 10, 1, true), cm); c.position.y = -0.5; g.add(c); g.visible = false; jetBeams.push(g); } }
  const bot = { root, body, headG, head, antenna, antTip, bulb, arms, legs, jetBeams, hatSlot, eyes, chest, chestHalo, fists, flaps: [], soles, mat, eyeColor: eye, eyeMode: 'normal', blinkT: 2 + Math.random() * 2, antVel: 0, antRot: 0, antVelZ: 0, antRotZ: 0, lookX: 0, lookY: 0, armK: 1,
    setEye(mode) { if (mode === this.eyeMode) return; this.eyeMode = mode; eyes.material.map = faceOf(mode); },
    setEyeColor(c) { this.eyeColor = c; glows.forEach(m => m.color.set(c)); addGlows.forEach(m => m.color.set(c)); },
    setAccent(c) { mat.userData.u.uAcc.value.set(c); mat.userData.u.uGlove.value.set(gloveFor(c)); },
    setShell(c) { mat.userData.u.uShell.value.set(c); },
    // strekk fjær-armene: k=1 hvile, >1 lang
    stretch(k, dt = 1) { this.armK += (k - this.armK) * Math.min(1, dt * 16); const q = this.armK; for (const a of arms) { a.children[0].scale.y = AK * q; a.children[1].position.y = -SPLIT * AK * q; } },
    look(x, y, dt = 1 / 60) { const k = Math.min(1, dt * 10); this.lookX += (Math.max(-1, Math.min(1, x)) - this.lookX) * k; this.lookY += (Math.max(-1, Math.min(1, y)) - this.lookY) * k; eyes.material.userData.look.value.set(-this.lookX * 0.105, -this.lookY * 0.085); },
  };
  bot.setAccent(accent); bot.setShell(shell); return bot;
}

export function makeHat(kind) {
  const g = new THREE.Group(); const M = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.35, clearcoat: 0.6 }, o));
  const badge = (x, y, z, s = 0.2, rx = -0.12) => { const b = new THREE.Mesh(coinGeo, M('#ffcf3a', { emissive: '#c07a00', emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.25 })); b.scale.setScalar(s); b.position.set(x, y, z); b.rotation.x = rx; g.add(b); };
  if (kind === 'kaptein') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 32), M('#1d2f63')); b.position.y = 0.06; g.add(b); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.08, 32), M('#ffffff')); top.position.y = 0.2; g.add(top); const visr = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 8, 0, Math.PI * 2, 0, 0.6), M('#111')); visr.scale.set(1, 0.3, 1.2); visr.position.set(0, -0.02, 0.12); g.add(visr); const puff = new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), top.material); puff.scale.y = 0.26; puff.position.y = 0.235; g.add(puff); const cord = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 36), M('#ffcc33', { metalness: 0.8, roughness: 0.25 })); cord.rotation.x = Math.PI / 2; cord.position.y = -0.005; g.add(cord); badge(0, 0.1, 0.33, 0.21, 0.12); }
  if (kind === 'viking') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#a8b3c2', { metalness: 0.8, roughness: 0.3 })); b.position.y = -0.06; g.add(b); const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 32), M('#c99a3c', { metalness: 1, roughness: 0.3 })); band.rotation.x = Math.PI / 2; band.position.y = -0.05; g.add(band); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 16), M('#fff3d6')); h.position.set(s * 0.38, 0.12, 0); h.rotation.z = -s * 1.0; g.add(h); } badge(0, 0.1, 0.345, 0.24, -0.35); }
  if (kind === 'blomst') { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), M(['#ff7eb6', '#ffd23f', '#7ee8ff'][i % 3])); f.position.set(Math.cos(a) * 0.36, -0.06, Math.sin(a) * 0.36); g.add(f); const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M('#4cc35a')); l.scale.set(1.6, 0.5, 1); l.position.set(Math.cos(a + 0.35) * 0.38, -0.09, Math.sin(a + 0.35) * 0.38); g.add(l); } }
  if (kind === 'kamphjelm') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.37, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#c8d2e0', { metalness: 0.85, roughness: 0.25 })); h.position.y = -0.07; g.add(h); const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 8, 36), M('#ffc23a', { metalness: 1, roughness: 0.25 })); band.rotation.x = Math.PI / 2; band.position.y = -0.06; g.add(band); const red = M('#ff3a4a', { roughness: 0.6, clearcoat: 0.2 }); const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.035, 8, 24, Math.PI), band.material); ridge.rotation.y = Math.PI / 2; ridge.position.y = -0.06; g.add(ridge); for (let i = 0; i < 11; i++) { const a = 0.42 + i / 10 * 2.5, k = Math.sin(i / 10 * Math.PI); const f = new THREE.Mesh(new THREE.SphereGeometry(0.075 + k * 0.035, 12, 9), red); f.scale.x = 0.62; f.position.set(0, -0.06 + Math.sin(a) * (0.43 + k * 0.03), Math.cos(a) * (0.43 + k * 0.03)); g.add(f); } }
  if (kind === 'lynkrone') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.14, 24, 1, true), M('#3a2aa8', { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide })); c.position.y = 0.05; g.add(c); const gm = M('#ffe23a', { emissive: '#ffb000', emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.2 }); const bolt = new THREE.Shape(); bolt.moveTo(0.02, 0.3); bolt.lineTo(-0.09, 0.02); bolt.lineTo(0.0, 0.02); bolt.lineTo(-0.04, -0.2); bolt.lineTo(0.1, 0.08); bolt.lineTo(0.01, 0.08); bolt.lineTo(0.08, 0.3); const bg = new THREE.ExtrudeGeometry(bolt, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const b = new THREE.Mesh(bg, gm); b.position.set(Math.sin(a) * 0.27, 0.28, Math.cos(a) * 0.27); b.rotation.y = a; b.scale.setScalar(0.85); g.add(b); } }
  if (kind === 'mester') { const lm = M('#ffcc2e', { metalness: 0.9, roughness: 0.2, emissive: '#5a3a00' }); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + s * (0.35 + i * 0.32); const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lm); l.scale.set(0.4, 0.7, 1.25); l.position.set(Math.cos(a) * 0.36, -0.02 + i * 0.015, Math.sin(a) * 0.36); l.rotation.y = -a; l.rotation.x = 0; g.add(l); } const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 36), new THREE.MeshBasicMaterial({ color: '#ffe36b', toneMapped: false })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.4; g.add(halo); badge(0, 0.02, 0.37, 0.22, 0); }
  if (kind === 'krone') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.18, 8, 1, true), M('#ffcc2e', { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide, emissive: '#5a3a00' })); c.position.y = 0.06; g.add(c); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), c.material); p.position.set(Math.cos(a) * 0.26, 0.22, Math.sin(a) * 0.26); g.add(p); const j = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M(['#ff3355', '#33c3ff'][i % 2], { roughness: 0.05 })); j.position.set(Math.cos(a) * 0.255, 0.06, Math.sin(a) * 0.255); g.add(j); } }
  if (kind === 'nisse') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 24), M('#e02a3a')); c.position.set(0, 0.24, -0.05); c.rotation.x = -0.4; g.add(c); const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 28), M('#ffffff', { roughness: 0.9, clearcoat: 0 })); r.rotation.x = Math.PI / 2; r.position.y = -0.02; g.add(r); const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), r.material); p.position.set(0, 0.48, -0.25); g.add(p); }
  if (kind === 'propell') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#ff9a2e')); c.position.y = -0.04; g.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.15, 8), M('#333')); st.position.y = 0.3; g.add(st); const pr = new THREE.Group(); pr.position.y = 0.38; g.add(pr); for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 6), M(s ? '#3ab0ff' : '#ffd23f')); b.scale.set(1, 0.08, 0.3); b.position.x = Math.cos(s) * 0.2; pr.add(b); } g.userData.spin = pr; badge(0, 0.08, 0.265, 0.19, -0.35); }
  if (kind === 'polar') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), M('#5fd8ff')); c.position.y = -0.05; g.add(c); const fur = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 10, 28), M('#ffffff', { roughness: 0.95, clearcoat: 0 })); fur.rotation.x = Math.PI / 2; fur.position.y = -0.04; g.add(fur); const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), fur.material); pom.position.y = 0.33; g.add(pom); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), M('#ffffff', { emissive: '#bfefff', emissiveIntensity: 0.6 })); const a = i / 6 * Math.PI * 2; f.position.set(Math.cos(a) * 0.25, 0.12, Math.sin(a) * 0.25); g.add(f); } badge(0, 0.14, 0.31, 0.2, -0.45); }
  if (kind === 'vulkan') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M('#c0392b', { metalness: 0.7, roughness: 0.3 })); h.position.y = -0.06; g.add(h); const gold = M('#ffb02e', { metalness: 0.8, roughness: 0.25 }); const crest = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.05, 8, 24, Math.PI), gold); crest.rotation.y = Math.PI / 2; crest.position.y = -0.06; g.add(crest); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 32), gold); rim.rotation.x = Math.PI / 2; rim.position.y = -0.05; g.add(rim); badge(0, 0.1, 0.36, 0.22, -0.35); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.1, 16), gold); cup.position.y = 0.36; g.add(cup); const core = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 14), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false })); core.position.y = 0.55; g.add(core); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 14), new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.78, depthWrite: false, toneMapped: false })); fl.position.set(0, 0.63, 0); g.add(fl); g.userData.flame = fl; }
  if (kind === 'galakse') { const tilt = new THREE.Group(); tilt.rotation.set(0.22, 0, 0.16); tilt.position.y = 0.1; g.add(tilt); const orbit = new THREE.Group(); tilt.add(orbit); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 10, 56), M('#ffd23f', { emissive: '#c08a00', emissiveIntensity: 0.6, metalness: 0.4 })); ring.rotation.x = Math.PI / 2; orbit.add(ring); const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.016, 8, 56), M('#c9a4ff', { emissive: '#7a4ad8', emissiveIntensity: 0.6 })); r2.rotation.x = Math.PI / 2; orbit.add(r2); [['#a26bff', 0.105, 0.6], ['#3fd0ff', 0.07, 2.8], ['#ff7eb6', 0.06, 4.6]].forEach(([c, s, a]) => { const pl = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), M(c, { emissive: c, emissiveIntensity: 0.3 })); pl.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52); orbit.add(pl); }); g.userData.spin = orbit; g.userData.spinK = 0.08; }
  if (kind === 'stjerne') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.2, 10, 1, true), M('#3a2aa8', { metalness: 0.5, side: THREE.DoubleSide, emissive: '#1a0a5a' })); c.position.y = 0.06; g.add(c); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), M('#ffd23f', { metalness: 0.8, roughness: 0.2, emissive: '#a06a00' })); p.scale.y = 1.8; p.position.set(Math.cos(a) * 0.28, 0.28, Math.sin(a) * 0.28); g.add(p); } badge(0, 0.05, 0.3, 0.16, 0); }
  if (kind === 'kokk') { const w = M('#ffffff', { roughness: 0.85, clearcoat: 0.1 }); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.26, 0.17, 28), w); band.position.y = 0.0; g.add(band); const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.018, 8, 36), M('#ff5f7a')); stripe.rotation.x = Math.PI / 2; stripe.position.y = -0.04; g.add(stripe); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), w); p.position.set(Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17); g.add(p); } const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), w); top.position.y = 0.3; g.add(top); badge(0, 0.02, 0.285, 0.16, 0); }
  if (kind === 'trollmann') { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.035, 36), M('#3a2290', { roughness: 0.6 })); br.position.y = -0.06; g.add(br); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 28), M('#5a34d6', { roughness: 0.5 })); cone.position.set(0, 0.3, -0.04); cone.rotation.x = -0.22; g.add(cone); const band = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.035, 8, 32), M('#ffd23f', { metalness: 0.7, roughness: 0.25 })); band.rotation.x = Math.PI / 2; band.position.y = -0.02; g.add(band); const gm = M('#ffe23a', { emissive: '#ffb000', emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.2 }); for (const [x, y, z, s] of [[0.12, 0.34, 0.2, 0.6], [-0.1, 0.46, 0.1, 0.5]]) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.075 * s), gm); st.position.set(x, y, z - 0.05); st.scale.z = 0.5; g.add(st); } const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), gm); tip.position.set(0, 0.66, -0.2); g.add(tip); badge(0, 0.17, 0.27, 0.24, -0.35); }
  if (kind === 'hjerte') { const hs = new THREE.Shape(); hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.32); hs.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5); const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 14 }); hg.center(); const hm = M('#ff4f8a', { emissive: '#c01a55', emissiveIntensity: 0.55, roughness: 0.25, clearcoat: 1 }); const tip = new THREE.Group(), big = new THREE.Mesh(hg, hm); big.scale.setScalar(0.27); big.position.y = 0.02; tip.add(big); for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.2, 0.08, 0), new THREE.Vector3(s * 0.33, 0.2, 0), new THREE.Vector3(s * 0.36, 0.36, 0)]), 12, 0.014, 6), copper); g.add(st); const h = new THREE.Mesh(hg, hm); h.scale.setScalar(0.17); h.position.set(s * 0.36, 0.43, 0); h.rotation.z = -s * 0.2; g.add(h); } g.userData.tip = tip; }
  const ud = g.userData; g.userData = {}; const [sx, sy, dy, closed] = HATFIT[kind] || [1, 1, 0, 0]; g.scale.set(sx, sy, sx); g.position.y = dy; const hat = new THREE.Group(); hat.add(g); Object.assign(hat.userData, ud, { closed: !!closed });
  hat.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return hat;
}
// Passform på pærehodet: [bredde, høyde, løft, lukket]. Lukkede hatter dekker fjæra, så lynet flyttes til et merke foran.
const HATFIT = { kaptein: [1.12, 1.1, -0.06, 1], viking: [1.05, 1.27, -0.07, 1], blomst: [1.02, 1, -0.03], kamphjelm: [1.03, 1.14, -0.07, 1], lynkrone: [1.3, 1.1, -0.03], mester: [1.06, 1, -0.02], krone: [1.36, 1.2, -0.03], nisse: [1.2, 1.12, -0.07, 1], propell: [1.32, 1.42, -0.06, 1], polar: [1.1, 1.16, -0.07, 1], vulkan: [1.05, 1.16, -0.07, 1], stjerne: [1.27, 1.12, -0.03], kokk: [1.3, 1.18, -0.05, 1], trollmann: [1.18, 1.12, -0.06, 1] };
// Ta på / bytt hatt. kind = 'ingen' tar den av.
export function wearHat(bot, kind, scale = 1) {
  const hs = bot.hatSlot; while (hs.children.length) hs.remove(hs.children[0]); if (bot.hatTip) { bot.bulb.remove(bot.hatTip); bot.hatTip = null; } bot.bulb.children[0].visible = true; bot.hatClosed = false;
  if (kind && kind !== 'ingen') { const h = makeHat(kind); h.scale.setScalar(scale); hs.add(h); bot.hatClosed = h.userData.closed; if (h.userData.tip) { bot.hatTip = h.userData.tip; bot.bulb.children[0].visible = false; bot.bulb.add(bot.hatTip); } }
  bot.antenna.visible = !bot.hatClosed;
}

const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }, o));
// Fiender: malte 3D-modeller. userData beholder navnene spill-løkka animerer.
const dummyObj = () => new THREE.Object3D();
function glbEnemy(name, h, y = 0) {
  const g = new THREE.Group(), m = modelMat(name).clone(); m.emissiveMap = null; m.emissive.set('#000000'); m.emissiveIntensity = 1; const mesh = model(name, h, { material: m }); mesh.position.y = y; g.add(mesh);
  Object.assign(g.userData, { mat: m, mesh, eyes: null, legs: [], jaws: [], arm1: dummyObj(), 'arm-1': dummyObj(), spin: dummyObj(), face: dummyObj(), brow: dummyObj(), prop: dummyObj(), lights: [], under: dummyObj() }); return g;
}
export function makeCrab() { return glbEnemy('toasty', 1.12); }
export function makeSpiky() { return glbEnemy('puffer', 1.3); }
export function makeHoverbot() { return glbEnemy('bumper', 1.25, -0.62); }
export function makeBeetle() {
  const g = new THREE.Group();
  const shell = gloss('#8a2cff', { metalness: 0.35, roughness: 0.18, iridescence: 0.8, iridescenceIOR: 1.6, emissive: '#000000' }), dark = gloss('#272445', { metalness: 0.75, roughness: 0.3 }), gold = gloss('#ffc23a', { metalness: 0.85, roughness: 0.22 }), pink = new THREE.MeshBasicMaterial({ color: '#ff4fd8', toneMapped: false });
  const body = new THREE.Group(); g.add(body);
  const under = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), dark); under.scale.set(2.0, 0.95, 2.8); under.position.y = 1.35; body.add(under);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 64), pink); belt.rotation.x = Math.PI / 2; belt.scale.set(2.05, 2.85, 1); belt.position.y = 1.45; body.add(belt);
  const head = new THREE.Group(); head.position.set(0, 1.55, 2.55); body.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 24), dark); hm.scale.set(1.25, 0.9, 0.95); head.add(hm);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(1.07, 32, 16, Math.PI / 2 - 0.9, 1.8, 1.0, 0.8), new THREE.MeshPhysicalMaterial({ color: '#120a24', roughness: 0.05, metalness: 0.5, clearcoat: 1 })); visor.scale.copy(hm.scale); head.add(visor);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ff3b6b', toneMapped: false }); const bulbs = [], mands = [], vents = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), eyeM); e.scale.set(1.3, 0.8, 0.5); e.position.set(s * 0.45, 0.1, 0.98); head.add(e); const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.1, 8), gold); ant.position.set(s * 0.55, 1.1, 0.3); ant.rotation.set(-0.5, 0, -s * 0.4); head.add(ant); const ab = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), pink); ab.position.set(s * 0.8, 1.6, 0.0); head.add(ab); bulbs.push(ab); const abh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshBasicMaterial({ color: '#ff4fd8', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ab.add(abh); }
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.5, 20), gold); horn.position.set(0, 0.95, 0.75); horn.rotation.x = 0.75; head.add(horn);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.7, 10), gold); m.position.set(s * 0.6, -0.55, 0.95); m.rotation.set(1.9, 0, s * 0.5); m.userData.s = s; head.add(m); mands.push(m); }
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 2), new THREE.MeshStandardMaterial({ color: '#fff2a0', emissive: '#ffb020', emissiveIntensity: 2.5, roughness: 0.15 })); core.position.set(0, 2.15, -0.1); body.add(core);
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 10, 36), gold); cage.rotation.x = Math.PI / 2; cage.position.set(0, 1.95, -0.1); body.add(cage);
  const coreLight = new THREE.PointLight('#ffb020', 0, 8, 2); coreLight.position.set(0, 2.6, -0.1); body.add(coreLight);
  const plates = [];
  for (const s of [1, -1]) {
    const hinge = new THREE.Group(); hinge.position.set(0, 3.1, -0.1); body.add(hinge);
    const w = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 18, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI / 2), shell); w.scale.set(2.15, 1.6, 2.9); w.position.y = -1.6; hinge.add(w);
    for (let k = 0; k < 3; k++) { const spot = new THREE.Mesh(new THREE.CircleGeometry(0.28 - k * 0.04, 20), pink); const a = 0.55, ph = -0.8 + k * 0.8; spot.position.set(s * 2.15 * Math.sin(a) * 0.98, -1.6 + 1.6 * Math.cos(a) * 0.98, 2.9 * Math.sin(a) * Math.sin(ph) * 0.3 + (k - 1) * 0.9); spot.lookAt(spot.position.x * 3, spot.position.y + 2, spot.position.z); hinge.add(spot); }
    plates.push(hinge);
  }
  const seam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.4, 8), gold); seam.rotation.x = Math.PI / 2; seam.position.set(0, 3.1, -0.1); body.add(seam);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const vm = new THREE.MeshBasicMaterial({ color: k % 2 ? '#40e8ff' : '#ff4fd8', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); const v = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 4, 10), vm); v.rotation.x = Math.PI / 2; v.position.set(s * 1.93, 1.55, -1.0 + k * 0.9); body.add(v); vents.push(v); }
  const legs = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = new THREE.Group(); l.position.set(s * 1.7, 1.1, -1.4 + k * 1.4); body.add(l); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 4, 10), dark); a.position.set(s * 0.55, 0.15, 0); a.rotation.z = s * 1.2; l.add(a); const b2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.0, 4, 10), dark); b2.position.set(s * 1.15, -0.45, 0); b2.rotation.z = -s * 0.5; l.add(b2); const f = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), gold); f.position.set(s * 1.35, -1.0, 0); l.add(f); legs.push(l); }
  g.traverse(o => { if (o.isMesh && o.material !== pink) o.castShadow = true; });
  return { g, body, head, core, legs, plates, shell, coreLight, seam, bulbs, mands, vents, mats: { shell, dark, gold, pink, eyeM } };
}

// Samle-gnister: gylne lyn
export const coinGeo = share(boltGeo(0.72, 0.12));
export const coinMat = new THREE.MeshStandardMaterial({ color: '#ffc61a', metalness: 0.35, roughness: 0.25, emissive: '#ff9a00', emissiveIntensity: 0.55 });
