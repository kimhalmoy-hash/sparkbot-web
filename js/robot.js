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
  else if (mode === 'sparkle') { oval(L, Y, 19, 25); oval(R, Y, 19, 25); g.fillStyle = '#ffffff'; g.shadowBlur = 0; for (const [x, y] of [[L - 6, Y - 9], [R - 6, Y - 9]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? 2.5 : 9; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } oval(L + 7, Y + 9, 3, 3); oval(R + 7, Y + 9, 3, 3); }
  else { oval(L, Y, 15, 21); oval(R, Y, 15, 21); g.fillStyle = 'rgba(255,255,255,0.8)'; g.shadowBlur = 0; oval(L - 5, Y - 8, 4.5, 5.5); oval(R - 5, Y - 8, 4.5, 5.5); }
}

const glowM = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const addGlowM = (c, o = 0.8) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
export function makeBot({ accent = '#1597c9', eye = '#5ff4ff', shell = '#f6f8fc', scale = 1, jet = true, cape = false } = {}) {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); body.scale.setScalar(scale);
  const mShell = shellMat(shell), mAcc = accentMat(accent), mVisor = visorMat();
  const mDark = new THREE.MeshPhysicalMaterial({ color: '#2a3352', roughness: 0.28, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.1 });
  const glows = [], addGlows = [];
  const G = () => { const m = glowM(eye); glows.push(m); return m; }, AG = o => { const m = addGlowM(eye, o); addGlows.push(m); return m; };
  // torso + rustning
  const torsoPts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; torsoPts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.34 * (1 - t * 0.12) + 0.001, t * 0.56)); }
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 32), mShell); torso.position.y = 0.36; body.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.045, 12, 40), mAcc); belt.rotation.x = Math.PI / 2; belt.position.y = 0.52; body.add(belt);
  const beltB = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), G()); beltB.scale.set(1.3, 0.8, 0.6); beltB.position.set(0, 0.52, 0.32); body.add(beltB);
  const plate = new THREE.Mesh(new THREE.SphereGeometry(0.345, 32, 16, Math.PI / 2 - 0.62, 1.24, 1.05, 0.75), mAcc); plate.position.y = 0.62; plate.scale.set(1, 1.05, 1); body.add(plate);
  const plateIn = new THREE.Mesh(new THREE.SphereGeometry(0.35, 32, 16, Math.PI / 2 - 0.5, 1.0, 1.12, 0.6), mShell); plateIn.position.y = 0.62; plateIn.scale.set(1, 1.05, 1); body.add(plateIn);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), G()); chest.scale.set(1, 1, 0.5); chest.position.set(0, 0.7, 0.33); body.add(chest);
  const chestRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 10, 28), mDark); chestRing.position.set(0, 0.7, 0.33); chestRing.rotation.x = -0.25; body.add(chestRing);
  const chestHalo = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), AG(0.35)); chestHalo.position.set(0, 0.7, 0.345); chestHalo.rotation.x = -0.25; body.add(chestHalo);
  // hode
  const headG = new THREE.Group(); headG.position.y = 1.14; body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 40, 32), mShell); head.scale.set(1.1, 0.92, 1); headG.add(head);
  const bevel = new THREE.Mesh(new THREE.SphereGeometry(0.4468, 40, 24, Math.PI / 2 - 1.08, 2.16, 0.7, 1.41), mAcc); bevel.scale.set(1.1, 0.92, 1); headG.add(bevel);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.4475, 40, 24, Math.PI / 2 - 1.0, 2.0, 0.78, 1.25), mVisor); visor.scale.set(1.1, 0.92, 1); headG.add(visor);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.449, 24, 8, Math.PI / 2 - 0.75, 0.5, 0.86, 0.16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); shine.scale.set(1.1, 0.92, 1); headG.add(shine);
  const ec = eyeCanvas(); const eyeTex = new THREE.CanvasTexture(ec); eyeTex.colorSpace = THREE.SRGBColorSpace;
  const eyes = new THREE.Mesh(new THREE.SphereGeometry(0.452, 40, 24, Math.PI / 2 - 1.0, 2.0, 0.78, 1.25), new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true, toneMapped: false, depthWrite: false })); eyes.scale.set(1.1, 0.92, 1); headG.add(eyes);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 28), mAcc); ear.rotation.z = Math.PI / 2; ear.position.set(s * 0.49, 0, 0); headG.add(ear);
    const eg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 18), G()); eg.rotation.z = Math.PI / 2; eg.position.set(s * 0.5, 0, 0); headG.add(eg);
    const er = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 28), G()); er.rotation.y = Math.PI / 2; er.position.set(s * 0.552, 0, 0); headG.add(er);
  }
  // fjærende antenne i to ledd
  const antenna = new THREE.Group(); antenna.position.y = 0.38; headG.add(antenna);
  const aBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.05, 16), mAcc); antenna.add(aBase);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.16, 8), mDark); stalk.position.y = 0.08; antenna.add(stalk);
  const antTip = new THREE.Group(); antTip.position.y = 0.16; antenna.add(antTip);
  const stalk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.13, 8), mAcc); stalk2.position.y = 0.065; antTip.add(stalk2);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), G()); bulb.position.y = 0.16; antTip.add(bulb);
  const bulbHalo = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), AG(0.25)); bulb.add(bulbHalo);
  const hatSlot = new THREE.Group(); hatSlot.position.y = 0.36; headG.add(hatSlot);
  // armer: skulder, overarm, hånd (children[1]), mansjett, knoke-glød
  const arms = [], fists = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.36, 0.78, 0); body.add(a);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.15, 6, 12), mShell); up.position.y = -0.12; a.add(up);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 16), mAcc); hand.position.y = -0.31; hand.scale.set(1, 0.95, 1.05); a.add(hand);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), mAcc); pad.scale.set(1, 0.75, 1); pad.position.y = 0.0; a.add(pad);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.026, 8, 22), mDark); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.21; a.add(cuff);
    const knuckle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 20), G()); knuckle.position.set(0, -0.34, 0.06); knuckle.rotation.x = 0.3; a.add(knuckle);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), addGlowM('#7ff7ff', 0.7)); fist.position.y = -0.31; fist.visible = false; a.add(fist);
    a.rotation.z = s * 0.35; arms.push(a); fists.push(fist);
  }
  // bein med klumpete støvler og glødende såler
  const legs = [], soles = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.15, 0.38, 0); body.add(l);
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.1, 6, 12), mShell); th.position.y = -0.12; l.add(th);
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), mAcc); boot.scale.set(0.98, 0.74, 1.28); boot.position.set(0, -0.26, 0.04); l.add(boot);
    const bcuff = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 22), mShell); bcuff.rotation.x = Math.PI / 2; bcuff.position.y = -0.19; l.add(bcuff);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), mShell); toe.scale.set(1.6, 0.7, 1); toe.position.set(0, -0.25, 0.2); l.add(toe);
    const sole = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), G()); sole.rotation.x = Math.PI / 2; sole.position.set(0, -0.372, 0.03); l.add(sole);
    legs.push(l); soles.push(sole);
  }
  let jetBeams = [], pack = null; const flaps = [];
  if (jet) {
    pack = new THREE.Mesh(roundedBox(0.36, 0.36, 0.17, 0.07, 3), mAcc); pack.position.set(0, 0.7, -0.33); body.add(pack);
    const packTop = new THREE.Mesh(roundedBox(0.28, 0.08, 0.15, 0.03, 2), mShell); packTop.position.set(0, 0.9, -0.34); body.add(packTop);
    const packLight = new THREE.Mesh(new THREE.CircleGeometry(0.035, 14), G()); packLight.position.set(0, 0.76, -0.42); packLight.rotation.y = Math.PI; body.add(packLight);
    for (const s of [-1, 1]) {
      const th = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.24, 16), mDark); th.position.set(s * 0.12, 0.5, -0.38); body.add(th);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 20), mShell); ring.rotation.x = Math.PI / 2; ring.position.set(s * 0.12, 0.6, -0.38); body.add(ring);
      const n = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), glowM('#8ff8ff')); n.rotation.x = Math.PI / 2; n.position.set(s * 0.12, 0.379, -0.38); body.add(n);
      const fh = new THREE.Group(); fh.position.set(s * 0.19, 0.84, -0.34); body.add(fh);
      const fl = new THREE.Mesh(roundedBox(0.05, 0.26, 0.15, 0.02, 2), mShell); fl.position.set(s * 0.02, -0.12, 0); fh.add(fl);
      const fg = new THREE.Mesh(roundedBox(0.012, 0.2, 0.08, 0.005, 1), G()); fg.position.set(s * 0.05, -0.12, 0); fh.add(fg);
      flaps.push(fh);
    }
    const beamMat = new THREE.MeshBasicMaterial({ color: '#3fb8ff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const l of legs) {
      const g = new THREE.Group(); g.position.y = -0.34; l.add(g);
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.05, 1, 16, 1, true), beamMat); outer.position.y = -0.5; g.add(outer);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1, 10, 1, true), coreMat); core.position.y = -0.5; g.add(core);
      g.visible = false; jetBeams.push(g);
    }
  }
  root.traverse(o => { if (o.isMesh && o.material !== eyes.material && !(o.material.blending === THREE.AdditiveBlending) && !o.material.isMeshBasicMaterial) { o.castShadow = true; } });
  const bot = { root, body, headG, head, antenna, antTip, bulb, arms, legs, jetBeams, hatSlot, eyes, mAcc, mShell, chest, chestHalo, pack, fists, flaps, soles, eyeColor: eye, eyeMode: '', blinkT: 2 + Math.random() * 2, antVel: 0, antRot: 0, antVelZ: 0, antRotZ: 0, lookX: 0, lookY: 0,
    setEye(mode) { if (mode === this.eyeMode) return; this.eyeMode = mode; drawEyes(ec, mode, this.eyeColor); eyeTex.needsUpdate = true; },
    setEyeColor(c) { this.eyeColor = c; glows.forEach(m => m.color.set(c)); addGlows.forEach(m => m.color.set(c)); const m = this.eyeMode; this.eyeMode = ''; this.setEye(m || 'normal'); },
    setAccent(c) { mAcc.color.set(c); },
    setShell(c) { mShell.color.set(c); },
    look(x, y, dt = 1 / 60) { const k = Math.min(1, dt * 10); this.lookX += (Math.max(-1, Math.min(1, x)) - this.lookX) * k; this.lookY += (Math.max(-1, Math.min(1, y)) - this.lookY) * k; eyes.rotation.y = this.lookX * 0.28; eyes.rotation.x = -this.lookY * 0.16; },
  };
  bot.setEye('normal');
  return bot;
}

export function makeHat(kind) {
  const g = new THREE.Group(); const M = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.35, clearcoat: 0.6 }, o));
  if (kind === 'kaptein') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 32), M('#1d2f63')); b.position.y = 0.06; g.add(b); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.08, 32), M('#ffffff')); top.position.y = 0.2; g.add(top); const visr = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 8, 0, Math.PI * 2, 0, 0.6), M('#111')); visr.scale.set(1, 0.3, 1.2); visr.position.set(0, -0.02, 0.12); g.add(visr); const em = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), M('#ffcc33', { metalness: 1, roughness: 0.2 })); em.position.set(0, 0.08, 0.32); g.add(em); }
  if (kind === 'viking') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#a8b3c2', { metalness: 0.8, roughness: 0.3 })); b.position.y = -0.06; g.add(b); const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 32), M('#c99a3c', { metalness: 1, roughness: 0.3 })); band.rotation.x = Math.PI / 2; band.position.y = -0.05; g.add(band); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 16), M('#fff3d6')); h.position.set(s * 0.38, 0.12, 0); h.rotation.z = -s * 1.0; g.add(h); } }
  if (kind === 'blomst') { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), M(['#ff7eb6', '#ffd23f', '#7ee8ff'][i % 3])); f.position.set(Math.cos(a) * 0.36, -0.06, Math.sin(a) * 0.36); g.add(f); const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M('#4cc35a')); l.scale.set(1.6, 0.5, 1); l.position.set(Math.cos(a + 0.35) * 0.38, -0.09, Math.sin(a + 0.35) * 0.38); g.add(l); } }
  if (kind === 'kamphjelm') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.37, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#c8d2e0', { metalness: 0.85, roughness: 0.25 })); h.position.y = -0.07; g.add(h); const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 8, 36), M('#ffc23a', { metalness: 1, roughness: 0.25 })); band.rotation.x = Math.PI / 2; band.position.y = -0.06; g.add(band); const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 24, 1, false, -Math.PI / 2, Math.PI), M('#ff3a4a', { roughness: 0.6, clearcoat: 0.2 })); crest.rotation.z = Math.PI / 2; crest.rotation.y = Math.PI / 2; crest.position.y = 0.3; crest.scale.set(1, 1, 1); g.add(crest); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI; const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), crest.material); f.position.set(0, 0.3 + Math.sin(a + Math.PI / 2) * 0.3, Math.cos(a + Math.PI / 2) * 0.3); g.add(f); } }
  if (kind === 'lynkrone') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.14, 24, 1, true), M('#3a2aa8', { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide })); c.position.y = 0.05; g.add(c); const gm = M('#ffe23a', { emissive: '#ffb000', emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.2 }); const bolt = new THREE.Shape(); bolt.moveTo(0.02, 0.3); bolt.lineTo(-0.09, 0.02); bolt.lineTo(0.0, 0.02); bolt.lineTo(-0.04, -0.2); bolt.lineTo(0.1, 0.08); bolt.lineTo(0.01, 0.08); bolt.lineTo(0.08, 0.3); const bg = new THREE.ExtrudeGeometry(bolt, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const b = new THREE.Mesh(bg, gm); b.position.set(Math.sin(a) * 0.27, 0.28, Math.cos(a) * 0.27); b.rotation.y = a; b.scale.setScalar(0.85); g.add(b); } const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial({ color: '#9ff6ff', toneMapped: false })); orb.position.y = 0.2; g.add(orb); }
  if (kind === 'mester') { const lm = M('#ffcc2e', { metalness: 0.9, roughness: 0.2, emissive: '#5a3a00' }); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + s * (0.35 + i * 0.32); const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lm); l.scale.set(0.5, 0.35, 1.2); l.position.set(Math.cos(a) * 0.36, -0.02 + i * 0.015, Math.sin(a) * 0.36 * -1); l.rotation.y = -a; l.rotation.z = s * 0.5; g.add(l); } const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), M('#fff3a0', { emissive: '#ffd23f', emissiveIntensity: 1.2, metalness: 0.5, roughness: 0.15 })); st.position.y = 0.4; st.scale.y = 1.4; g.add(st); g.userData.spin = st; const halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffe36b', toneMapped: false })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.4; g.add(halo); }
  if (kind === 'krone') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.18, 8, 1, true), M('#ffcc2e', { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide, emissive: '#5a3a00' })); c.position.y = 0.06; g.add(c); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), c.material); p.position.set(Math.cos(a) * 0.26, 0.22, Math.sin(a) * 0.26); g.add(p); const j = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M(['#ff3355', '#33c3ff'][i % 2], { roughness: 0.05 })); j.position.set(Math.cos(a) * 0.255, 0.06, Math.sin(a) * 0.255); g.add(j); } }
  if (kind === 'nisse') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 24), M('#e02a3a')); c.position.set(0, 0.24, -0.05); c.rotation.x = -0.4; g.add(c); const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 28), M('#ffffff', { roughness: 0.9, clearcoat: 0 })); r.rotation.x = Math.PI / 2; r.position.y = -0.02; g.add(r); const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), r.material); p.position.set(0, 0.48, -0.25); g.add(p); }
  if (kind === 'propell') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#ff9a2e')); c.position.y = -0.04; g.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.15, 8), M('#333')); st.position.y = 0.3; g.add(st); const pr = new THREE.Group(); pr.position.y = 0.38; g.add(pr); for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 6), M(s ? '#3ab0ff' : '#ffd23f')); b.scale.set(1, 0.08, 0.3); b.position.x = Math.cos(s) * 0.2; pr.add(b); } g.userData.spin = pr; }
  if (kind === 'polar') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), M('#5fd8ff')); c.position.y = -0.05; g.add(c); const fur = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 10, 28), M('#ffffff', { roughness: 0.95, clearcoat: 0 })); fur.rotation.x = Math.PI / 2; fur.position.y = -0.04; g.add(fur); const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), fur.material); pom.position.y = 0.33; g.add(pom); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), M('#ffffff', { emissive: '#bfefff', emissiveIntensity: 0.6 })); const a = i / 6 * Math.PI * 2; f.position.set(Math.cos(a) * 0.25, 0.12, Math.sin(a) * 0.25); g.add(f); } }
  if (kind === 'vulkan') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M('#c0392b', { metalness: 0.7, roughness: 0.3 })); h.position.y = -0.06; g.add(h); const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.62), M('#ffb02e', { metalness: 1, roughness: 0.2 })); crest.position.y = 0.3; g.add(crest); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 12), new THREE.MeshBasicMaterial({ color: '#ff8a1a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); fl.position.set(0, 0.55, -0.1); g.add(fl); g.userData.flame = fl; }
  if (kind === 'galakse') { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false })); ring.rotation.x = 1.25; ring.position.y = 0.18; g.add(ring); const pl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), M('#a26bff', { emissive: '#5a2ac0', emissiveIntensity: 0.6 })); pl.position.y = 0.32; g.add(pl); const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 32), M('#ffd9a0')); r2.rotation.x = 1.3; r2.position.y = 0.32; g.add(r2); }
  if (kind === 'stjerne') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.2, 10, 1, true), M('#3a2aa8', { metalness: 0.5, side: THREE.DoubleSide, emissive: '#1a0a5a' })); c.position.y = 0.06; g.add(c); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), M('#ffd23f', { metalness: 0.8, roughness: 0.2, emissive: '#a06a00' })); p.scale.y = 1.8; p.position.set(Math.cos(a) * 0.28, 0.28, Math.sin(a) * 0.28); g.add(p); } const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: '#fff3a0', toneMapped: false })); st.position.y = 0.48; g.add(st); g.userData.spin = st; }
  if (kind === 'kokk') { const w = M('#ffffff', { roughness: 0.85, clearcoat: 0.1 }); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.26, 0.17, 28), w); band.position.y = 0.0; g.add(band); const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.018, 8, 36), M('#ff5f7a')); stripe.rotation.x = Math.PI / 2; stripe.position.y = -0.04; g.add(stripe); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), w); p.position.set(Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17); g.add(p); } const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), w); top.position.y = 0.3; g.add(top); }
  if (kind === 'trollmann') { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.035, 36), M('#3a2290', { roughness: 0.6 })); br.position.y = -0.06; g.add(br); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 28), M('#5a34d6', { roughness: 0.5 })); cone.position.set(0, 0.3, -0.04); cone.rotation.x = -0.22; g.add(cone); const band = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.035, 8, 32), M('#ffd23f', { metalness: 0.7, roughness: 0.25 })); band.rotation.x = Math.PI / 2; band.position.y = -0.02; g.add(band); const gm = M('#ffe23a', { emissive: '#ffb000', emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.2 }); for (const [x, y, z, s] of [[0.0, 0.18, 0.3, 1], [0.12, 0.34, 0.2, 0.6], [-0.1, 0.46, 0.1, 0.5]]) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.075 * s), gm); st.position.set(x, y, z - 0.05); st.scale.z = 0.5; g.add(st); } const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), gm); tip.position.set(0, 0.66, -0.2); g.add(tip); }
  if (kind === 'hjerte') { const hs = new THREE.Shape(); hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.32); hs.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5); const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 14 }); hg.center(); const hm = M('#ff4f8a', { emissive: '#c01a55', emissiveIntensity: 0.55, roughness: 0.25, clearcoat: 1 }); const hb = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 28, Math.PI), M('#ffffff', { roughness: 0.5 })); hb.position.y = -0.02; g.add(hb); for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), M('#ffffff')); st.position.set(s * 0.2, 0.15, 0); st.rotation.z = -s * 0.35; g.add(st); const h = new THREE.Mesh(hg, hm); h.scale.setScalar(0.2); h.position.set(s * 0.31, 0.34, 0); h.rotation.z = s * 0.2; g.add(h); } }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }, o));
function cartoonEye(r = 0.12, iris = '#101420') { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), gloss('#ffffff')); g.add(w); const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 12, 10), gloss(iris, { roughness: 0.05, emissive: iris, emissiveIntensity: 0.0 })); p.position.z = r * 0.62; g.add(p); const hl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(-r * 0.2, r * 0.22, r * 0.98); g.add(hl); g.userData.pupil = p; return g; }
function finishEnemy(g, m, eyes) { g.userData.mat = m; g.userData.eyes = eyes; g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; }); return g; }
export function makeCrab(color = '#ff6b3d') {
  const g = new THREE.Group(); const m = gloss(color), dm = gloss('#3b3f55', { metalness: 0.5 }), lm = gloss('#ffe36b', { metalness: 0.4 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), m); b.scale.set(1.25, 0.6, 0.95); b.position.y = 0.5; g.add(b);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 32), dm); band.rotation.x = Math.PI / 2; band.scale.set(1.15, 0.9, 1); band.position.y = 0.45; g.add(band);
  for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; const rv = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), lm); rv.position.set(Math.sin(a) * 0.69, 0.45, Math.cos(a) * 0.52); g.add(rv); }
  for (const [x, z, r] of [[-0.25, -0.1, 0.12], [0.22, -0.2, 0.09], [0.05, 0.15, 0.08]]) { const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), gloss('#ffffff', { roughness: 0.4 })); sp.scale.set(1, 0.35, 1); sp.position.set(x, 0.81, z); g.add(sp); }
  const eyes = [], legs = [], jaws = [];
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.3), dm); st.position.set(s * 0.2, 0.9, 0.25); g.add(st);
    const e = cartoonEye(0.13); e.position.set(s * 0.2, 1.08, 0.28); g.add(e); eyes.push(e);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.4), dm); ant.position.set(s * 0.12, 1.0, 0.0); ant.rotation.z = -s * 0.4; g.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe36b', toneMapped: false })); tip.position.set(s * 0.2, 1.19, 0.0); g.add(tip);
    const arm = new THREE.Group(); arm.position.set(s * 0.65, 0.5, 0.25); g.add(arm);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), dm); fore.rotation.x = Math.PI / 2; fore.position.set(s * 0.05, 0, 0.05); arm.add(fore);
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m); c1.scale.set(1, 0.7, 1.2); c1.position.set(s * 0.1, 0, 0.25); arm.add(c1);
    const low = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 12), m); low.rotation.x = Math.PI / 2; low.position.set(s * 0.12, -0.04, 0.47); arm.add(low);
    const jaw = new THREE.Group(); jaw.position.set(s * 0.12, 0.06, 0.36); arm.add(jaw);
    const up = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 12), m); up.rotation.x = Math.PI / 2; up.position.z = 0.12; jaw.add(up); jaws.push(jaw);
    for (let k = 0; k < 3; k++) { const lg = new THREE.Group(); lg.position.set(s * 0.45, 0.35, -0.25 + k * 0.22); g.add(lg); const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.3, 4, 8), dm); l.position.set(s * 0.1, -0.12, 0); l.rotation.z = s * 0.9; lg.add(l); const ft = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lm); ft.position.set(s * 0.22, -0.26, 0); lg.add(ft); legs.push(lg); }
    g.userData['arm' + s] = arm;
  }
  g.userData.legs = legs; g.userData.jaws = jaws;
  return finishEnemy(g, m, eyes);
}
export function makeSpiky(color = '#8b5cff') {
  const g = new THREE.Group(); const m = gloss(color), sm = gloss('#ffe36b', { metalness: 0.6, roughness: 0.2 }), dm = gloss('#2a1840');
  const body = new THREE.Group(); body.position.y = 0.6; g.add(body);
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 4), m); body.add(b);
  const ico = new THREE.IcosahedronGeometry(0.55, 0).attributes.position; const seen = new Set();
  for (let i = 0; i < ico.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(ico, i).normalize(); const k = v.toArray().map(x => x.toFixed(2)).join(); if (seen.has(k) || v.z > 0.75) continue; seen.add(k); const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 10), sm); c.position.copy(v).multiplyScalar(0.62); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); body.add(c); }
  const face = new THREE.Group(); face.position.y = 0.6; g.add(face);
  const e = cartoonEye(0.21); e.position.set(0, 0.08, 0.45); face.add(e);
  const brow = new THREE.Mesh(roundedBox(0.42, 0.08, 0.08, 0.03), dm); brow.position.set(0, 0.33, 0.5); brow.rotation.z = 0.15; face.add(brow);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 20, Math.PI), dm); mouth.position.set(0, -0.22, 0.5); mouth.rotation.z = Math.PI; face.add(mouth);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), dm); f.scale.set(1, 0.6, 1.4); f.position.set(s * 0.28, 0.1, 0.1); g.add(f); }
  g.userData.spin = body; g.userData.face = face; g.userData.brow = brow;
  return finishEnemy(g, m, [e]);
}
export function makeHoverbot(color = '#2ed3a0') {
  const g = new THREE.Group(); const m = gloss(color), dm = gloss('#2c3248', { metalness: 0.6 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 28, 20), m); b.scale.set(1, 0.8, 1); g.add(b);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 10, 32), dm); ring.rotation.x = Math.PI / 2; g.add(ring);
  const lights = [];
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const L = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? '#ffe36b' : '#7ff7ff', toneMapped: false })); L.position.set(Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5); g.add(L); lights.push(L); }
  const e = cartoonEye(0.17); e.position.set(0, 0.05, 0.38); g.add(e);
  for (const s of [-1, 1]) { const fin = new THREE.Mesh(roundedBox(0.06, 0.24, 0.3, 0.03, 2), dm); fin.position.set(s * 0.5, -0.05, -0.05); fin.rotation.z = s * 0.4; g.add(fin); }
  const under = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5f7a', toneMapped: false })); under.position.y = -0.3; g.add(under);
  const prop = new THREE.Group(); prop.position.y = 0.5; g.add(prop);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16), dm); prop.add(hub);
  for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 6), gloss('#ffd23f')); bl.scale.set(1, 0.06, 0.25); bl.position.set(Math.cos(k * 2.09) * 0.3, 0.06, Math.sin(k * 2.09) * 0.3); bl.rotation.y = -k * 2.09; prop.add(bl); }
  g.userData.prop = prop; g.userData.lights = lights; g.userData.under = under;
  return finishEnemy(g, m, [e]);
}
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

// Fellesgeometrier for samleobjekter
export const coinGeo = (() => { const g = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 28); g.rotateX(Math.PI / 2); return g; })();
export const coinMat = new THREE.MeshStandardMaterial({ color: '#ffc21a', metalness: 0.45, roughness: 0.25, emissive: '#c07800', emissiveIntensity: 0.55 });
