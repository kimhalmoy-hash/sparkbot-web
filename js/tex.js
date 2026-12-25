import * as THREE from 'three';
import { texOf } from './assets.js';
// Malte, prosedyriske lerret-teksturer og myke geometrier
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; }; }
function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function finish(c, srgb = true, rep = 1) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const cache = {};
function memo(k, f) { return cache[k] || (cache[k] = f()); }
export function rep(t, x, y = x) { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; }

export function grassTex(a = '#44d62c', b = '#1fa82a', flowers = ['#fff7a8', '#ff9ccf', '#ffffff']) {
  if (texOf('grass')) return texOf('grass');
  return memo('grass' + a + b, () => {
    const [c, g] = cv(512); const r = rng(7);
    g.fillStyle = a; g.fillRect(0, 0, 512, 512);
    const wrapE = (x, y, rx, ry, rot) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, rot, 0, 7); g.fill(); } };
    for (let i = 0; i < 70; i++) { g.globalAlpha = 0.18 + r() * 0.2; g.fillStyle = r() < 0.5 ? b : 'rgba(255,255,190,0.6)'; const s = 30 + r() * 70; wrapE(r() * 512, r() * 512, s, s * 0.6, r() * 3); } g.globalAlpha = 1;
    for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512, l = 5 + r() * 9; g.strokeStyle = r() < 0.5 ? 'rgba(20,90,20,0.35)' : 'rgba(190,255,140,0.35)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - l * 0.6, x + (r() - 0.5) * 5, y - l); g.stroke(); }
    for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512; g.fillStyle = flowers[i % flowers.length]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 3.2, y + Math.sin(k * 1.26) * 3.2, 2.6, 0, 7); g.fill(); } g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
    return finish(c);
  });
}
export function sandTex(a = '#ffc54e', b = '#ee9a2a') {
  if (texOf('sand')) return texOf('sand');
  return memo('sand' + a, () => {
    const [c, g] = cv(512); const r = rng(11);
    g.fillStyle = a; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(210,140,60,0.32)'; g.lineWidth = 3 + r() * 4; g.beginPath(); const y = r() * 512; g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 8); g.stroke(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(180,120,60,0.25)' : 'rgba(255,255,240,0.5)'; g.fillRect(r() * 512, r() * 512, 1.6, 1.6); }
    g.fillStyle = b; for (let i = 0; i < 25; i++) { g.globalAlpha = 0.45; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 40, 10 + r() * 20, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    for (let i = 0; i < 14; i++) { const x = r() * 512, y = r() * 512; g.fillStyle = ['#ffb4b4', '#fff', '#ffd0e8'][i % 3]; g.beginPath(); g.arc(x, y, 4, Math.PI, 0); g.fill(); }
    return finish(c);
  });
}
export function rockTex(a = '#b98e6a', b = '#8f6a4f') {
  if (texOf('rock')) return texOf('rock');
  return memo('rock' + a + b, () => {
    const [c, g] = cv(256); const r = rng(5);
    const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, a); grd.addColorStop(1, b); g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 22, 4 + r() * 10, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(60,30,10,0.18)'; g.lineWidth = 2; g.beginPath(); const y = r() * 256; g.moveTo(0, y); g.bezierCurveTo(80, y + 10, 170, y - 10, 256, y + 4); g.stroke(); }
    return finish(c);
  });
}
export function woodTex() {
  if (texOf('wood')) return texOf('wood');
  return memo('wood', () => {
    const [c, g] = cv(512); const r = rng(3);
    for (let p = 0; p < 8; p++) {
      const y = p * 64; const hue = 26 + r() * 8, l = 44 + r() * 10;
      g.fillStyle = 'hsl(' + hue + ',55%,' + l + '%)'; g.fillRect(0, y, 512, 64);
      for (let i = 0; i < 26; i++) { g.strokeStyle = 'hsla(' + hue + ',50%,' + (l - 14) + '%,0.35)'; g.lineWidth = 1 + r() * 1.5; g.beginPath(); const yy = y + 4 + r() * 56; g.moveTo(0, yy); for (let x = 0; x <= 512; x += 16) g.lineTo(x, yy + Math.sin(x * 0.02 + i) * 2.5); g.stroke(); }
      g.fillStyle = 'rgba(255,240,200,0.18)'; g.fillRect(0, y + 2, 512, 6);
      g.fillStyle = 'rgba(50,20,5,0.55)'; g.fillRect(0, y + 61, 512, 3);
      for (const x of [40 + r() * 30, 300 + r() * 60]) { g.fillStyle = '#5b3a22'; g.beginPath(); g.arc(x, y + 14, 3.5, 0, 7); g.arc(x, y + 50, 3.5, 0, 7); g.fill(); }
      if (r() < 0.6) { const x = r() * 512; g.strokeStyle = 'rgba(70,35,10,0.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 32, 9, 5, 0, 0, 7); g.stroke(); }
    }
    return finish(c);
  });
}
export function brassTex() {
  return memo('brass', () => {
    const [c, g] = cv(512); const r = rng(9);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const px = x * 128, py = y * 128, l = 52 + r() * 10;
      const grd = g.createLinearGradient(px, py, px + 128, py + 128); grd.addColorStop(0, 'hsl(42,92%,' + (l + 10) + '%)'); grd.addColorStop(1, 'hsl(32,90%,' + (l - 10) + '%)');
      g.fillStyle = grd; g.fillRect(px, py, 128, 128);
      g.strokeStyle = 'rgba(255,250,210,0.7)'; g.lineWidth = 3; g.strokeRect(px + 4, py + 4, 120, 120);
      g.strokeStyle = 'rgba(90,50,10,0.6)'; g.lineWidth = 3; g.strokeRect(px + 1, py + 1, 126, 126);
      for (const [ax, ay] of [[14, 14], [114, 14], [14, 114], [114, 114]]) { const rg = g.createRadialGradient(px + ax - 2, py + ay - 2, 1, px + ax, py + ay, 7); rg.addColorStop(0, '#fff6cc'); rg.addColorStop(1, '#8a5a1a'); g.fillStyle = rg; g.beginPath(); g.arc(px + ax, py + ay, 6, 0, 7); g.fill(); }
      for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(px + r() * 128, py); g.lineTo(px + r() * 128, py + 128); g.stroke(); }
    }
    return finish(c);
  });
}
export function neonTileTex() {
  return memo('neon', () => {
    const [c, g] = cv(512); const [e, ge] = cv(512);
    ge.fillStyle = '#000'; ge.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const px = x * 128, py = y * 128;
      const grd = g.createLinearGradient(px, py, px + 128, py + 128); grd.addColorStop(0, '#4a2fc0'); grd.addColorStop(1, '#170c5a'); g.fillStyle = grd; g.fillRect(px, py, 128, 128);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(px + 10, py + 10, 108, 30);
      g.strokeStyle = '#1a1036'; g.lineWidth = 6; g.strokeRect(px + 3, py + 3, 122, 122);
      ge.strokeStyle = (x + y) % 2 ? '#ff4fd8' : '#40e8ff'; ge.lineWidth = 4; ge.shadowColor = ge.strokeStyle; ge.shadowBlur = 10; ge.strokeRect(px + 3, py + 3, 122, 122);
      g.strokeStyle = (x + y) % 2 ? '#ff7fe4' : '#7ff0ff'; g.lineWidth = 3; g.strokeRect(px + 3, py + 3, 122, 122);
    }
    return [finish(c), finish(e)];
  });
}
export function runeTex() {
  return memo('rune', () => {
    const [c, g] = cv(512); const [e, ge] = cv(512); const r = rng(21);
    g.fillStyle = '#1f4f8c'; g.fillRect(0, 0, 512, 512);
    ge.fillStyle = '#000'; ge.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const px = x * 128 + (y % 2) * 64, py = y * 128;
      g.fillStyle = 'rgba(255,255,255,' + (0.04 + r() * 0.06) + ')'; g.fillRect(px + 6, py + 6, 116, 116);
      g.strokeStyle = 'rgba(10,25,35,0.7)'; g.lineWidth = 5; g.strokeRect(px + 3, py + 3, 122, 122);
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,200,120,0.25)'; g.beginPath(); g.ellipse(px + r() * 128, py + r() * 128, 8 + r() * 14, 4 + r() * 6, r() * 3, 0, 7); g.fill(); }
      if (r() < 0.55) {
        const col = r() < 0.5 ? '#3ff7e0' : '#ff5ee8'; ge.strokeStyle = col; g.strokeStyle = col; ge.shadowColor = col; ge.shadowBlur = 12;
        for (const ctx of [g, ge]) { ctx.lineWidth = 4; ctx.beginPath(); const cx = px + 64, cy = py + 64; ctx.arc(cx, cy, 22, 0, 7); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy + 30); ctx.moveTo(cx - 16, cy - 8); ctx.lineTo(cx + 16, cy + 8); ctx.stroke(); }
      }
    }
    return [finish(c), finish(e)];
  });
}
export function crackTex() {
  return memo('crack', () => {
    const [c, g] = cv(256); const r = rng(33);
    g.fillStyle = '#c9a77c'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = 'hsl(' + (28 + r() * 10) + ',40%,' + (55 + r() * 12) + '%)'; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
    g.strokeStyle = '#3a2410'; g.lineWidth = 4;
    for (let k = 0; k < 4; k++) { g.beginPath(); let x = 128, y = 128; g.moveTo(x, y); for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(255,200,80,0.9)'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.fillText('⚡', 128, 150);
    return finish(c);
  });
}
export function spriteTex() {
  return memo('sprite', () => { const [c, g] = cv(64); const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.8)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); return finish(c); });
}
export function starTex() {
  return memo('star', () => { const [c, g] = cv(64); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 12 : 30; g.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } g.fill(); return finish(c); });
}
export function labelTex(text, bg = '#ffffff', fg = '#1d3b6b') {
  const [c, g] = cv(256, 128);
  g.fillStyle = bg; g.beginPath(); g.roundRect(8, 8, 240, 90, 40); g.fill();
  g.beginPath(); g.moveTo(110, 96); g.lineTo(128, 124); g.lineTo(146, 96); g.fill();
  g.fillStyle = fg; g.font = 'bold 56px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Myk avrundet boks (ingen harde kanter)
export function roundedBox(w, h, d, r = 0.2, seg = 4) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const g = new THREE.BoxGeometry(w, h, d, seg * 2 + 2, seg * 2 + 2, seg * 2 + 2);
  const p = g.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const cx = Math.max(-inner.x, Math.min(inner.x, v.x)), cy = Math.max(-inner.y, Math.min(inner.y, v.y)), cz = Math.max(-inner.z, Math.min(inner.z, v.z));
    const dx = v.x - cx, dy = v.y - cy, dz = v.z - cz, l = Math.hypot(dx, dy, dz) || 1;
    p.setXYZ(i, cx + dx / l * r, cy + dy / l * r, cz + dz / l * r);
  }
  g.computeVertexNormals(); return g;
}
// Organisk øy-underside: lathe med støy og fargegradient
export function islandBody(radius, depth, seed = 1, top = '#c9925f', bottom = '#6d4a3a') {
  const pts = [], r = rng(seed * 97 + 3), n = 9;
  for (let i = 0; i <= n; i++) { const t = i / n; const rr = radius * (1 - Math.pow(t, 1.6)) * (0.98 - 0.05 * Math.sin(t * 9 + seed)); pts.push(new THREE.Vector2(Math.max(0.05, rr), -t * depth)); }
  const g = new THREE.LatheGeometry(pts, 40);
  const p = g.attributes.position, col = [], ca = new THREE.Color(top), cb = new THREE.Color(bottom), tmp = new THREE.Color();
  const noise = []; for (let i = 0; i < 12; i++) noise.push(r());
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const t = -y / depth;
    const k = 1 + 0.09 * Math.sin(a * 5 + noise[0] * 6) + 0.06 * Math.sin(a * 11 + noise[1] * 6 + t * 4) * t;
    p.setXYZ(i, x * k, y, z * k);
    tmp.copy(ca).lerp(cb, Math.min(1, t * 1.2)); const band = 0.06 * Math.sin(t * 22 + a * 2); col.push(tmp.r + band, tmp.g + band, tmp.b + band);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export function gearShape(rOut, rIn, teeth) {
  const s = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) { const a = (i / (teeth * 4)) * Math.PI * 2; const rr = (i % 4 < 2) ? rOut : rIn; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, rIn * 0.35, 0, Math.PI * 2, true); s.holes.push(hole); return s;
}
export function puzzleShape() {
  const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(-0.1, -0.5); s.absarc(0, -0.5, 0.14, Math.PI, 0, false); s.lineTo(0.5, -0.5); s.lineTo(0.5, -0.1); s.absarc(0.5, 0, 0.14, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0.5, 0.5); s.lineTo(0.1, 0.5); s.absarc(0, 0.5, 0.14, 0, Math.PI, true); s.lineTo(-0.5, 0.5); s.lineTo(-0.5, -0.5); return s;
}
// ---------- Leketøysklosser og ikoner (lyn, stjerne, hjerte, pære) ----------
export function iconPath(g, kind, s) {
  g.beginPath();
  if (kind === 'bolt') [[0.1, 1], [-0.62, -0.12], [-0.08, -0.12], [-0.26, -1], [0.62, 0.24], [0.06, 0.24], [0.34, 1]].forEach(([x, y], i) => i ? g.lineTo(x * s, -y * s) : g.moveTo(x * s, -y * s));
  else if (kind === 'star') for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = s * (i % 2 ? 0.46 : 1); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  else if (kind === 'heart') { g.moveTo(0, 0.85 * s); g.bezierCurveTo(-1.5 * s, -0.15 * s, -0.75 * s, -1.25 * s, 0, -0.45 * s); g.bezierCurveTo(0.75 * s, -1.25 * s, 1.5 * s, -0.15 * s, 0, 0.85 * s); }
  else { g.arc(0, -0.2 * s, 0.68 * s, Math.PI * 0.78, Math.PI * 2.22); g.lineTo(0.3 * s, 0.62 * s); g.lineTo(0.3 * s, 0.95 * s); g.lineTo(-0.3 * s, 0.95 * s); g.lineTo(-0.3 * s, 0.62 * s); }
  g.closePath();
}
const ICONS = ['bolt', 'star', 'heart', 'bulb'];
export function toyBlockMat(color, icon = 0, o = {}) {
  return memo('toyblk' + color + icon + JSON.stringify(o), () => {
    const [c, g] = cv(192); const base = new THREE.Color(color), hex = k => '#' + k.getHexString();
    const dark = hex(base.clone().multiplyScalar(0.62)), lite = hex(base.clone().lerp(new THREE.Color('#fff6e0'), 0.32));
    g.fillStyle = color; g.fillRect(0, 0, 192, 192);
    g.lineWidth = 9; g.strokeStyle = '#fff3d6'; g.beginPath(); g.roundRect(20, 20, 152, 152, 24); g.stroke();
    const gr = g.createLinearGradient(0, 24, 0, 170); gr.addColorStop(0, lite); gr.addColorStop(1, color); g.fillStyle = gr; g.beginPath(); g.roundRect(25, 25, 142, 142, 19); g.fill();
    g.translate(96, 96); g.lineJoin = 'round';
    g.save(); g.translate(0, 5); iconPath(g, ICONS[icon % 4], 46); g.fillStyle = dark; g.globalAlpha = 0.55; g.fill(); g.lineWidth = 12; g.strokeStyle = dark; g.stroke(); g.restore();
    iconPath(g, ICONS[icon % 4], 46); g.lineWidth = 10; g.strokeStyle = '#fff8e6'; g.stroke(); g.fillStyle = '#fff8e6'; g.fill();
    return new THREE.MeshPhysicalMaterial(Object.assign({ map: finish(c), roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 }, o));
  });
}
// Rund, varm brostein (delt geometri)
export function cobbleGeo() {
  return cache.cobble || (cache.cobble = (() => { const g = new THREE.SphereGeometry(1, 14, 9); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const sq = 1 / Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(y), 3.2) + Math.pow(Math.abs(z), 3.2), 1 / 3.2); const n = 1 + Math.sin(x * 3.1 + z * 2.3) * 0.05; p.setXYZ(i, x * sq * n, y * sq * n, z * sq * n); }
    g.computeVertexNormals(); return g; })());
}
// Avrundede steiner med mosetopp (3 varianter, farge i hjørnene)
export function boulderGeo(v = 0, moss = '#6fae3c', base = '#fff2e0') {
  const k = 'bldr' + v + moss + base; return cache[k] || (cache[k] = (() => { let g = new THREE.IcosahedronGeometry(1, 4); const p = g.attributes.position, r = rng(91 + v * 17), n = new THREE.Vector3(), col = new Float32Array(p.count * 3), pl = [];
    for (let i = 0; i < 9; i++) { n.set(r() - 0.5, (r() - 0.35) * 0.9, r() - 0.5).normalize(); pl.push([n.clone(), 0.74 + r() * 0.16]); }
    const cb = new THREE.Color(base), cm = new THREE.Color(moss), c = new THREE.Color(), nn = [];
    for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i).normalize(); let d = 1; for (const [q, h] of pl) { const t = n.dot(q); if (t > 0.05) { const e = h / t; const w = 0.09; d = Math.min(d, e) - Math.max(0, w - Math.abs(d - e)) ** 2 / (4 * w); } } n.multiplyScalar(d); p.setXYZ(i, n.x * 1.12, n.y * 0.86, n.z); nn.push(n.clone()); }
    // Sfæriske normaler blandet med flatenes egne gir myke kanter uten sømmer
    g.computeVertexNormals(); const m = new Map(), N = g.attributes.normal; for (let i = 0; i < p.count; i++) { const q = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); const a = m.get(q) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); m.set(q, a); }
    for (let i = 0; i < p.count; i++) { const a = m.get(p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3)), l = Math.hypot(...a) || 1; N.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); const y = nn[i].y + Math.sin(nn[i].x * 7 + v) * 0.07 + Math.sin(nn[i].z * 9 + v * 2) * 0.06; const ms = Math.min(1, Math.max(0, (y - 0.42) * 7)); c.copy(cb).multiplyScalar(0.72 + 0.28 * Math.min(1, Math.max(0, (nn[i].y + 0.8) / 1.1))).lerp(cm, ms); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; })());
}
export function blobTex() { return memo('blob', () => { const [c, g] = cv(128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.82)'); gr.addColorStop(0.7, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return finish(c, false); }); }
