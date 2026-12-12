import * as THREE from 'three';
import { roundedBox } from './tex.js';

const shellMat = (c = '#f6f8fc') => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.2 });
const accentMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 });
const visorMat = () => new THREE.MeshPhysicalMaterial({ color: '#0a1430', roughness: 0.04, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.02 });

function eyeCanvas() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; return c; }
function drawEyes(c, mode, color) {
  const g = c.getContext('2d'); g.clearRect(0, 0, 256, 128);
  g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round'; g.lineWidth = 13;
  const L = 86, R = 170, Y = 66;
  const oval = (x, y, w, h) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI * 2); g.fill(); };
  if (mode === 'blink') { g.beginPath(); g.moveTo(L - 16, Y + 4); g.lineTo(L + 16, Y + 4); g.moveTo(R - 16, Y + 4); g.lineTo(R + 16, Y + 4); g.stroke(); }
  else if (mode === 'happy') { g.beginPath(); g.arc(L, Y + 12, 17, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); g.beginPath(); g.arc(R, Y + 12, 17, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
  else if (mode === 'wide') { oval(L, Y, 20, 27); oval(R, Y, 20, 27); g.fillStyle = 'rgba(255,255,255,0.85)'; g.shadowBlur = 0; oval(L - 6, Y - 9, 6, 7); oval(R - 6, Y - 9, 6, 7); }
  else if (mode === 'determined') {
    oval(L, Y + 6, 14, 17); oval(R, Y + 6, 14, 17);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(L - 30, Y - 30); g.lineTo(L + 24, Y + 2); g.lineTo(L + 24, Y - 40); g.fill(); g.beginPath(); g.moveTo(R + 30, Y - 30); g.lineTo(R - 24, Y + 2); g.lineTo(R - 24, Y - 40); g.fill(); g.globalCompositeOperation = 'source-over';
    g.lineWidth = 9; g.beginPath(); g.moveTo(L - 20, Y - 24); g.lineTo(L + 16, Y - 10); g.moveTo(R + 20, Y - 24); g.lineTo(R - 16, Y - 10); g.stroke();
  }
  else if (mode === 'hurt') { g.lineWidth = 10; g.beginPath(); g.moveTo(L - 14, Y - 14); g.lineTo(L + 10, Y); g.lineTo(L - 14, Y + 14); g.moveTo(R + 14, Y - 14); g.lineTo(R - 10, Y); g.lineTo(R + 14, Y + 14); g.stroke(); }
  else if (mode === 'sad') { oval(L, Y + 6, 13, 15); oval(R, Y + 6, 13, 15); g.lineWidth = 7; g.beginPath(); g.moveTo(L - 16, Y - 14); g.lineTo(L + 12, Y - 22); g.moveTo(R + 16, Y - 14); g.lineTo(R - 12, Y - 22); g.stroke(); }
  else { oval(L, Y, 15, 21); oval(R, Y, 15, 21); g.fillStyle = 'rgba(255,255,255,0.8)'; g.shadowBlur = 0; oval(L - 5, Y - 8, 4.5, 5.5); oval(R - 5, Y - 8, 4.5, 5.5); }
}

export function makeBot({ accent = '#1597c9', eye = '#5ff4ff', shell = '#f6f8fc', scale = 1, jet = true, cape = false } = {}) {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); body.scale.setScalar(scale);
  const mShell = shellMat(shell), mAcc = accentMat(accent), mVisor = visorMat();
  const torsoPts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; torsoPts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.34 * (1 - t * 0.12) + 0.001, t * 0.56)); }
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 32), mShell); torso.position.y = 0.36; body.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.045, 12, 40), mAcc); belt.rotation.x = Math.PI / 2; belt.position.y = 0.52; body.add(belt);
  const chest = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), new THREE.MeshBasicMaterial({ color: eye, toneMapped: false })); chest.position.set(0, 0.68, 0.31); chest.rotation.x = -0.2; body.add(chest);
  const headG = new THREE.Group(); headG.position.y = 1.14; body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 40, 32), mShell); head.scale.set(1.1, 0.92, 1); headG.add(head);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.447, 40, 24, Math.PI / 2 - 1.0, 2.0, 0.78, 1.25), mVisor); visor.scale.set(1.1, 0.92, 1); headG.add(visor);
  const ec = eyeCanvas(); const eyeTex = new THREE.CanvasTexture(ec); eyeTex.colorSpace = THREE.SRGBColorSpace;
  const eyes = new THREE.Mesh(new THREE.SphereGeometry(0.452, 40, 24, Math.PI / 2 - 1.0, 2.0, 0.78, 1.25), new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true, toneMapped: false, depthWrite: false })); eyes.scale.set(1.1, 0.92, 1); headG.add(eyes);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 24), mAcc); ear.rotation.z = Math.PI / 2; ear.position.set(s * 0.49, 0, 0); headG.add(ear); const eg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 16), new THREE.MeshBasicMaterial({ color: eye, toneMapped: false })); eg.rotation.z = Math.PI / 2; eg.position.set(s * 0.5, 0, 0); headG.add(eg); }
  const antenna = new THREE.Group(); antenna.position.y = 0.38; headG.add(antenna);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.26, 8), mAcc); stalk.position.y = 0.13; antenna.add(stalk);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: eye, toneMapped: false })); bulb.position.y = 0.28; antenna.add(bulb);
  const hatSlot = new THREE.Group(); hatSlot.position.y = 0.36; headG.add(hatSlot);
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.36, 0.78, 0); body.add(a);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 6, 12), mShell); up.position.y = -0.12; a.add(up);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 16), mAcc); hand.position.y = -0.3; hand.scale.set(1, 0.95, 1.05); a.add(hand);
    a.rotation.z = s * 0.35; arms.push(a);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.15, 0.38, 0); body.add(l);
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.1, 6, 12), mShell); th.position.y = -0.12; l.add(th);
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), mAcc); boot.scale.set(0.95, 0.72, 1.25); boot.position.set(0, -0.26, 0.04); l.add(boot);
    legs.push(l);
  }
  let jetBeams = [], pack = null;
  if (jet) {
    pack = new THREE.Mesh(roundedBox(0.34, 0.34, 0.16, 0.07, 3), mAcc); pack.position.set(0, 0.68, -0.33); body.add(pack);
    for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.08, 12), new THREE.MeshBasicMaterial({ color: '#8ff8ff', toneMapped: false })); n.position.set(s * 0.09, 0.48, -0.36); body.add(n); }
    const beamMat = new THREE.MeshBasicMaterial({ color: '#3fb8ff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const l of legs) {
      const g = new THREE.Group(); g.position.y = -0.34; l.add(g);
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.05, 1, 16, 1, true), beamMat); outer.position.y = -0.5; g.add(outer);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1, 10, 1, true), coreMat); core.position.y = -0.5; g.add(core);
      g.visible = false; jetBeams.push(g);
    }
  }
  root.traverse(o => { if (o.isMesh && o.material !== eyes.material && !(o.material.blending === THREE.AdditiveBlending)) { o.castShadow = true; } });
  eyes.castShadow = false;
  const bot = { root, body, headG, head, antenna, bulb, arms, legs, jetBeams, hatSlot, eyes, mAcc, mShell, chest, pack, eyeColor: eye, eyeMode: '', blinkT: 2 + Math.random() * 2, antVel: 0, antRot: 0,
    setEye(mode) { if (mode === this.eyeMode) return; this.eyeMode = mode; drawEyes(ec, mode, this.eyeColor); eyeTex.needsUpdate = true; },
    setEyeColor(c) { this.eyeColor = c; chest.material.color.set(c); bulb.material.color.set(c); const m = this.eyeMode; this.eyeMode = ''; this.setEye(m || 'normal'); },
    setAccent(c) { mAcc.color.set(c); },
    setShell(c) { mShell.color.set(c); },
  };
  bot.setEye('normal');
  return bot;
}

export function makeHat(kind) {
  const g = new THREE.Group(); const M = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.35, clearcoat: 0.6 }, o));
  if (kind === 'kaptein') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 32), M('#1d2f63')); b.position.y = 0.06; g.add(b); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.08, 32), M('#ffffff')); top.position.y = 0.2; g.add(top); const visr = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 8, 0, Math.PI * 2, 0, 0.6), M('#111')); visr.scale.set(1, 0.3, 1.2); visr.position.set(0, -0.02, 0.12); g.add(visr); const em = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), M('#ffcc33', { metalness: 1, roughness: 0.2 })); em.position.set(0, 0.08, 0.32); g.add(em); }
  if (kind === 'viking') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#a8b3c2', { metalness: 0.8, roughness: 0.3 })); b.position.y = -0.06; g.add(b); const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 32), M('#c99a3c', { metalness: 1, roughness: 0.3 })); band.rotation.x = Math.PI / 2; band.position.y = -0.05; g.add(band); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 16), M('#fff3d6')); h.position.set(s * 0.38, 0.12, 0); h.rotation.z = -s * 1.0; g.add(h); } }
  if (kind === 'blomst') { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), M(['#ff7eb6', '#ffd23f', '#7ee8ff'][i % 3])); f.position.set(Math.cos(a) * 0.36, -0.06, Math.sin(a) * 0.36); g.add(f); const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M('#4cc35a')); l.scale.set(1.6, 0.5, 1); l.position.set(Math.cos(a + 0.35) * 0.38, -0.09, Math.sin(a + 0.35) * 0.38); g.add(l); } }
  if (kind === 'krone') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.18, 8, 1, true), M('#ffcc2e', { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide, emissive: '#5a3a00' })); c.position.y = 0.06; g.add(c); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), c.material); p.position.set(Math.cos(a) * 0.26, 0.22, Math.sin(a) * 0.26); g.add(p); const j = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M(['#ff3355', '#33c3ff'][i % 2], { roughness: 0.05 })); j.position.set(Math.cos(a) * 0.255, 0.06, Math.sin(a) * 0.255); g.add(j); } }
  if (kind === 'nisse') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 24), M('#e02a3a')); c.position.set(0, 0.24, -0.05); c.rotation.x = -0.4; g.add(c); const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 28), M('#ffffff', { roughness: 0.9, clearcoat: 0 })); r.rotation.x = Math.PI / 2; r.position.y = -0.02; g.add(r); const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), r.material); p.position.set(0, 0.48, -0.25); g.add(p); }
  if (kind === 'propell') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#ff9a2e')); c.position.y = -0.04; g.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.15, 8), M('#333')); st.position.y = 0.3; g.add(st); const pr = new THREE.Group(); pr.position.y = 0.38; g.add(pr); for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 6), M(s ? '#3ab0ff' : '#ffd23f')); b.scale.set(1, 0.08, 0.3); b.position.x = Math.cos(s) * 0.2; pr.add(b); } g.userData.spin = pr; }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }, o));
function cartoonEye(r = 0.12) { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), gloss('#ffffff')); g.add(w); const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 12, 10), gloss('#101420', { roughness: 0.05 })); p.position.z = r * 0.62; g.add(p); return g; }
export function makeCrab(color = '#ff6b3d') {
  const g = new THREE.Group(); const m = gloss(color), dm = gloss('#3b3f55', { metalness: 0.5 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), m); b.scale.set(1.25, 0.6, 0.95); b.position.y = 0.5; g.add(b);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 32), dm); band.rotation.x = Math.PI / 2; band.scale.set(1.15, 0.9, 1); band.position.y = 0.45; g.add(band);
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.3), dm); st.position.set(s * 0.2, 0.9, 0.25); g.add(st);
    const e = cartoonEye(0.12); e.position.set(s * 0.2, 1.08, 0.28); g.add(e);
    const arm = new THREE.Group(); arm.position.set(s * 0.65, 0.5, 0.25); g.add(arm);
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m); c1.scale.set(1, 0.7, 1.2); c1.position.set(s * 0.1, 0, 0.2); arm.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 12), m); c2.rotation.x = Math.PI / 2; c2.position.set(s * 0.12, 0.08, 0.42); arm.add(c2);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.3, 4, 8), dm); l.position.set(s * 0.5, 0.2, -0.25 + k * 0.22); l.rotation.z = s * 0.9; g.add(l); }
    g.userData['arm' + s] = arm;
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function makeSpiky(color = '#8b5cff') {
  const g = new THREE.Group(); const m = gloss(color), sm = gloss('#ffe36b', { metalness: 0.6, roughness: 0.2 });
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 4), m); b.position.y = 0.6; g.add(b);
  const ico = new THREE.IcosahedronGeometry(0.55, 0).attributes.position; const seen = new Set();
  for (let i = 0; i < ico.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(ico, i).normalize(); const k = v.toArray().map(x => x.toFixed(2)).join(); if (seen.has(k) || v.z > 0.75) continue; seen.add(k); const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.35, 10), sm); c.position.copy(v).multiplyScalar(0.62); c.position.y += 0.6; c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(c); }
  const e = cartoonEye(0.2); e.position.set(0, 0.68, 0.45); g.add(e);
  const brow = new THREE.Mesh(roundedBox(0.4, 0.07, 0.07, 0.03), gloss('#2a1840')); brow.position.set(0, 0.92, 0.5); brow.rotation.z = 0.15; g.add(brow);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function makeHoverbot(color = '#2ed3a0') {
  const g = new THREE.Group(); const m = gloss(color), dm = gloss('#2c3248', { metalness: 0.6 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 28, 20), m); b.scale.set(1, 0.8, 1); g.add(b);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 10, 32), dm); ring.rotation.x = Math.PI / 2; g.add(ring);
  const e = cartoonEye(0.16); e.position.set(0, 0.05, 0.38); g.add(e);
  const prop = new THREE.Group(); prop.position.y = 0.5; g.add(prop);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16), dm); prop.add(hub);
  for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 6), gloss('#ffd23f')); bl.scale.set(1, 0.06, 0.25); bl.position.set(Math.cos(k * 2.09) * 0.3, 0.06, Math.sin(k * 2.09) * 0.3); bl.rotation.y = -k * 2.09; prop.add(bl); }
  g.userData.prop = prop;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function makeBeetle() {
  const g = new THREE.Group();
  const shell = gloss('#7a3cff', { metalness: 0.35, roughness: 0.18, iridescence: 0.8, iridescenceIOR: 1.6, emissive: '#000000' }), dark = gloss('#272445', { metalness: 0.75, roughness: 0.3 }), gold = gloss('#ffc23a', { metalness: 0.85, roughness: 0.22 }), pink = new THREE.MeshBasicMaterial({ color: '#ff4fd8', toneMapped: false });
  const body = new THREE.Group(); g.add(body);
  const under = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), dark); under.scale.set(2.0, 0.95, 2.8); under.position.y = 1.35; body.add(under);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 64), pink); belt.rotation.x = Math.PI / 2; belt.scale.set(2.05, 2.85, 1); belt.position.y = 1.45; body.add(belt);
  const head = new THREE.Group(); head.position.set(0, 1.55, 2.55); body.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 24), dark); hm.scale.set(1.25, 0.9, 0.95); head.add(hm);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(1.07, 32, 16, Math.PI / 2 - 0.9, 1.8, 1.0, 0.8), new THREE.MeshPhysicalMaterial({ color: '#120a24', roughness: 0.05, metalness: 0.5, clearcoat: 1 })); visor.scale.copy(hm.scale); head.add(visor);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ff3b6b', toneMapped: false });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), eyeM); e.scale.set(1.3, 0.8, 0.5); e.position.set(s * 0.45, 0.1, 0.98); head.add(e); const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.1, 8), gold); ant.position.set(s * 0.55, 1.1, 0.3); ant.rotation.set(-0.5, 0, -s * 0.4); head.add(ant); const ab = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), pink); ab.position.set(s * 0.8, 1.6, 0.0); head.add(ab); }
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.5, 20), gold); horn.position.set(0, 0.95, 0.75); horn.rotation.x = 0.75; head.add(horn);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.7, 10), gold); m.position.set(s * 0.6, -0.55, 0.95); m.rotation.set(1.9, 0, s * 0.5); head.add(m); }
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
  const legs = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = new THREE.Group(); l.position.set(s * 1.7, 1.1, -1.4 + k * 1.4); body.add(l); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 4, 10), dark); a.position.set(s * 0.55, 0.15, 0); a.rotation.z = s * 1.2; l.add(a); const b2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.0, 4, 10), dark); b2.position.set(s * 1.15, -0.45, 0); b2.rotation.z = -s * 0.5; l.add(b2); const f = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), gold); f.position.set(s * 1.35, -1.0, 0); l.add(f); legs.push(l); }
  g.traverse(o => { if (o.isMesh && o.material !== pink) o.castShadow = true; });
  return { g, body, core, legs, plates, shell, coreLight, seam };
}

// Fellesgeometrier for samleobjekter
export const coinGeo = (() => { const g = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 28); g.rotateX(Math.PI / 2); return g; })();
export const coinMat = new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: 0.9, roughness: 0.22, emissive: '#7a4c00', emissiveIntensity: 0.55 });
