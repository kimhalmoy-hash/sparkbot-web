// Sparkbot – skins, belønninger og effekter (stjernespor, seiersshow, milepæler, overraskelsesgaver) + partikkelsystem med former.
import * as THREE from 'three';

// ---------- Katalog ----------
// cat: accent (robot-farge), hat, trail (stjernespor), win (seiersshow). how: price (gnister) | ms (milepæl) | gift (kun overraskelse)
export const CAT_NAMES = { trail: '✨ Stjernespor', win: '🎆 Seiersshow' };
export const ITEMS = [
  { cat: 'accent', id: 'isblaa', name: 'Isblå', col: '#5cc8ff', ms: 'm_g5' },
  { cat: 'accent', id: 'lime', name: 'Limegrønn', col: '#7bd83a', price: 60 },
  { cat: 'accent', id: 'solnedgang', name: 'Solrav', col: '#ffa02e', ms: 'm_s3' },
  { cat: 'accent', id: 'lava', name: 'Lava-kobber', col: '#e8623a', ms: 'm_k30' },
  { cat: 'accent', id: 'natt', name: 'Natteblå', col: '#3a4a8c', ms: 'm_w6' },
  { cat: 'accent', id: 'turkis', name: 'Turkis', col: '#19d3c5', gift: true },
  { cat: 'hat', id: 'kokk', name: 'Kokkelue', icon: '👨‍🍳', price: 100 },
  { cat: 'hat', id: 'trollmann', name: 'Trollmanns-hatt', icon: '🧙', ms: 'm_k10' },
  { cat: 'hat', id: 'hjerte', name: 'Hjerte-antenne', icon: '💖', ms: 'm_f3' },
  { cat: 'trail', id: 'ingen', name: 'Ingen', icon: '—', free: true },
  { cat: 'trail', id: 'gnister', name: 'Gnister', icon: '✨', ms: 'm_g1' },
  { cat: 'trail', id: 'bobler', name: 'Bobler', icon: '🫧', ms: 'm_r15' },
  { cat: 'trail', id: 'hjerter', name: 'Hjerter', icon: '💗', ms: 'm_f1' },
  { cat: 'trail', id: 'stjerner', name: 'Stjerner', icon: '⭐', price: 140 },
  { cat: 'trail', id: 'regnbue', name: 'Regnbue', icon: '🌈', ms: 'm_w3' },
  { cat: 'trail', id: 'flammer', name: 'Flammer', icon: '🔥', gift: true },
  { cat: 'win', id: 'konfetti', name: 'Konfetti', icon: '🎉', free: true },
  { cat: 'win', id: 'fyrverkeri', name: 'Fyrverkeri', icon: '🎆', ms: 'm_g12' },
  { cat: 'win', id: 'stjerneregn', name: 'Stjerneregn', icon: '🌠', ms: 'm_w1' },
  { cat: 'win', id: 'hjerteregn', name: 'Hjerteregn', icon: '💕', price: 120 },
  { cat: 'win', id: 'fontene', name: 'Regnbue-fontene', icon: '🌈', price: 200 },
  { cat: 'win', id: 'gullregn', name: 'Gullregn', icon: '⚡', ms: 'm_s7' },
];
export const NEW_ACCENT = Object.fromEntries(ITEMS.filter(i => i.cat === 'accent').map(i => [i.id, i.col]));
export const itemOf = (cat, id) => ITEMS.find(i => i.cat === cat && i.id === id) || null;
export const itemName = (cat, id) => { const i = itemOf(cat, id); return i ? i.name : id; };
// Tuple-form som Garderoben bruker: [id, navn, pris, ikon, req, wreq, milepæl, hemmelig]
export const shopItems = cat => ITEMS.filter(i => i.cat === cat).map(i => [i.id, i.name, i.price || 0, i.icon || '', 0, 0, i.ms || null, !!i.gift]);

// Milepæler (belønninger man venter på – forutsigbare). prog(ctx) -> [nå, mål]
export const MILESTONES = [
  { id: 'm_g1', txt: 'Spill din første Kaste-kamp', prog: c => [c.a.games, 1], rew: ['trail', 'gnister'] },
  { id: 'm_g5', txt: 'Spill 5 Kaste-kamper', prog: c => [c.a.games, 5], rew: ['accent', 'isblaa'] },
  { id: 'm_g12', txt: 'Spill 12 Kaste-kamper', prog: c => [c.a.games, 12], rew: ['win', 'fyrverkeri'] },
  { id: 'm_k10', txt: 'Slå ut 10 roboter', prog: c => [c.a.kos, 10], rew: ['hat', 'trollmann'] },
  { id: 'm_k30', txt: 'Slå ut 30 roboter', prog: c => [c.a.kos, 30], rew: ['accent', 'lava'] },
  { id: 'm_w1', txt: 'Vinn din første Kaste-kamp', prog: c => [c.a.wins, 1], rew: ['win', 'stjerneregn'] },
  { id: 'm_w3', txt: 'Vinn 3 Kaste-kamper', prog: c => [c.a.wins, 3], rew: ['trail', 'regnbue'] },
  { id: 'm_w6', txt: 'Vinn 6 Kaste-kamper', prog: c => [c.a.wins, 6], rew: ['accent', 'natt'] },
  { id: 'm_f1', txt: 'Spill en kamp sammen med en venn', prog: c => [c.a.friendGames, 1], rew: ['trail', 'hjerter'] },
  { id: 'm_f3', txt: 'Spill 3 kamper sammen med venner', prog: c => [c.a.friendGames, 3], rew: ['hat', 'hjerte'] },
  { id: 'm_r15', txt: 'Redd 15 mini-boter i verdenene', prog: c => [c.rescued, 15], rew: ['trail', 'bobler'] },
  { id: 'm_s3', txt: 'Fullfør dagens utfordring 3 dager på rad', prog: c => [c.a.streakBest || 0, 3], rew: ['accent', 'solnedgang'] },
  { id: 'm_s7', txt: 'Fullfør dagens utfordring 7 dager på rad', prog: c => [c.a.streakBest || 0, 7], rew: ['win', 'gullregn'] },
];
export const msById = id => MILESTONES.find(m => m.id === id) || null;

// ---------- Lagring ----------
export function ensureSkinSave(save) {
  save.owned = save.owned || {}; save.eq = save.eq || {};
  if (!save.owned.trail) save.owned.trail = ['ingen']; if (!save.owned.win) save.owned.win = ['konfetti'];
  if (!save.eq.trail) save.eq.trail = 'ingen'; if (!save.eq.win) save.eq.win = 'konfetti';
  const a = save.arena = save.arena || {};
  for (const [k, v] of [['wins', 0], ['kos', 0], ['games', 0], ['best', 0], ['friendGames', 0], ['streak', 0], ['streakBest', 0], ['sinceGift', 0], ['gifts', 0]]) if (typeof a[k] !== 'number') a[k] = v;
  if (!a.ms || typeof a.ms !== 'object') a.ms = {};
  if (!a.dl || typeof a.dl !== 'object') a.dl = { last: '' };
  if (!a.review || typeof a.review !== 'object') a.review = { asked: 0, last: 0, done: false };
  return save;
}
export function grantItem(save, cat, id) {
  if (!itemOf(cat, id) && !(save.owned[cat] || []).length) return false;
  if (!save.owned[cat]) save.owned[cat] = []; if (save.owned[cat].includes(id)) return false; save.owned[cat].push(id); return true;
}
export const msProgress = (save, id, rescued = 0) => { const m = msById(id); if (!m) return [0, 1]; const [n, t] = m.prog({ a: save.arena, rescued }); return [Math.min(n, t), t]; };

// Sjekk milepæler – returnerer nye opplåsinger [{ms, cat, id, name, icon}]
export function evalMilestones(save, rescued = 0) {
  ensureSkinSave(save); const out = [];
  for (const m of MILESTONES) { if (save.arena.ms[m.id]) continue; const [n, t] = m.prog({ a: save.arena, rescued }); if (n >= t) { save.arena.ms[m.id] = 1; const [cat, id] = m.rew; grantItem(save, cat, id); const it = itemOf(cat, id); out.push({ ms: m.id, txt: m.txt, cat, id, name: it ? it.name : id, icon: it && it.icon || '', col: it && it.col }); } }
  return out;
}
// Overraskelsesgave etter en kamp: sjelden nok til å være en overraskelse, men garantert innen 5 kamper. Aldri straff – bare bonus.
export function rollGift(save, o = {}) {
  ensureSkinSave(save); const a = save.arena, R = o.rnd || Math.random; a.sinceGift++;
  const p = Math.min(1, 0.16 + a.sinceGift * 0.1 + (o.win ? 0.14 : 0));
  if (!o.force && a.sinceGift < 2 && !o.win) return null;
  if (!o.force && R() > p && a.sinceGift < 6) return null;
  a.sinceGift = 0; a.gifts++;
  const pool = ITEMS.filter(i => !i.free && !i.ms && !(save.owned[i.cat] || []).includes(i.id) && (i.gift || i.price));
  if (pool.length && R() < 0.7) { const it = pool[Math.floor(R() * pool.length)]; grantItem(save, it.cat, it.id); return { kind: 'item', cat: it.cat, id: it.id, name: it.name, icon: it.icon || '🎁', col: it.col }; }
  const n = 40 + Math.floor(R() * 5) * 20; save.coins = (save.coins || 0) + n; return { kind: 'coins', n };
}

// ---------- Dagens utfordring (seedet på dato) + streak ----------
export const dayKeyOf = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
let nowFn = () => new Date(); export const setNow = f => { nowFn = f || (() => new Date()); }; export const now = () => nowFn();
export const dayKey = () => dayKeyOf(nowFn());
const dayNum = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; }
export const ADAILY = [
  { type: 'kos', n: 3, txt: 'Kast 3 roboter ned fra øya', ico: '💥' },
  { type: 'winEasy', n: 1, txt: 'Vinn en kamp på Lett', ico: '🙂' },
  { type: 'landed', n: 6, txt: 'Treff 6 kast i én kamp', ico: '🎯' },
  { type: 'place', n: 3, txt: 'Bli blant de 3 siste på øya', ico: '🏅' },
  { type: 'survived', n: 75, txt: 'Hold deg på øya i 75 sekunder', ico: '⏱' },
  { type: 'pows', n: 2, txt: 'Plukk opp 2 power-ups i én kamp', ico: '✨' },
  { type: 'friend', n: 1, txt: 'Spill en kamp sammen med en venn', ico: '👫' },
  { type: 'win', n: 1, txt: 'Vinn én Kaste-kamp', ico: '👑' },
  { type: 'megaKo', n: 1, txt: 'Slå ut en robot med et MEGA-kast', ico: '💥' },
];
export function dailyFor(key = dayKey()) { return ADAILY[hashStr('sparkbot|' + key) % ADAILY.length]; }
export function dailyBonus(streak) { return Math.min(streak, 7) * 10; } // streak-bonus (kommer i tillegg til de 150 for selve utfordringen)
export function dailyStatus(save) {
  const a = ensureSkinSave(save).arena, key = dayKey(), done = a.dl.last === key; const gap = a.dl.last ? dayNum(key) - dayNum(a.dl.last) : 99;
  const alive = gap <= 2; // 1 hviledag er greit – streaken brytes først etter to dager uten
  return { key, done, streak: done || alive ? a.streak : 0, best: a.streakBest, ch: dailyFor(key) };
}
export function dailyMatch(ch, r, ctx = {}) { // klarte kampen utfordringen?
  switch (ch.type) { case 'win': return !!r.win; case 'winEasy': return !!r.win && ctx.diff === 0; case 'place': return r.place <= ch.n; case 'friend': return (ctx.humans || 1) >= 2;
    default: return (r[ch.type] || 0) >= ch.n; }
}
// Marker dagen som fullført (fra kamp eller stjerneutfordring). Returnerer {streak, coins, gift?} eller null om allerede gjort i dag.
export function completeDaily(save, o = {}) {
  const a = ensureSkinSave(save).arena, key = dayKey(); if (a.dl.last === key) return null;
  const gap = a.dl.last ? dayNum(key) - dayNum(a.dl.last) : 99;
  a.streak = gap <= 2 ? a.streak + 1 : 1; a.streakBest = Math.max(a.streakBest, a.streak); a.dl.last = key;
  const coins = dailyBonus(a.streak); save.coins = (save.coins || 0) + coins; let gift = null;
  const pos = ((a.streak - 1) % 7) + 1; if (pos === 3 || pos === 7) gift = rollGift(save, { force: true, rnd: o.rnd }); // gave på dag 3 og 7 i hver uke-runde
  return { streak: a.streak, coins, gift, src: o.src || 'kamp' };
}

// ---------- Partikler med former ----------
let atlas = null;
function atlasTex() {
  if (atlas) return atlas; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const R = 128;
  const cell = (i, f) => { g.save(); g.translate((i % 2) * R + R / 2, Math.floor(i / 2) * R + R / 2); f(); g.restore(); };
  cell(0, () => { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 56); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); });
  cell(1, () => { g.fillStyle = '#fff'; g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 14; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 24 : 54; g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 4); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fill(); });
  cell(2, () => { g.fillStyle = '#fff'; g.shadowColor = 'rgba(255,255,255,.8)'; g.shadowBlur = 12; g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-70, -2, -44, -58, 0, -22); g.bezierCurveTo(44, -58, 70, -2, 0, 46); g.fill(); });
  cell(3, () => { g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-18, -20, 11, 6, -0.7, 0, 7); g.fill(); });
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.NoColorSpace; return atlas;
}
export const SHAPE = { dot: 0, star: 1, heart: 2, bubble: 3 };
const tc = new THREE.Color();
export function createFX(scene, N = 420) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), alpha = new Float32Array(N), size = new Float32Array(N), shape = new Float32Array(N), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), grav = new Float32Array(N), grow = new Float32Array(N), sz0 = new Float32Array(N);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('size', new THREE.BufferAttribute(size, 1)); geo.setAttribute('shape', new THREE.BufferAttribute(shape, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: { map: { value: atlasTex() }, sc: { value: 400 } },
    vertexShader: 'attribute float size; attribute float alpha; attribute float shape; attribute vec3 color; varying vec3 vC; varying float vA; varying float vS; uniform float sc; void main(){ vC=color; vA=alpha; vS=shape; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = clamp(size*sc/max(0.5,-mv.z), 1.0, 180.0); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; varying float vS; void main(){ vec2 base = vec2(mod(vS,2.0), 1.0-floor(vS/2.0))*0.5; vec2 uv = base + vec2(gl_PointCoord.x, 1.0-gl_PointCoord.y)*0.5; vec4 t = texture2D(map, uv); gl_FragColor = vec4(vC, t.a*vA); if (gl_FragColor.a < 0.01) discard;\n#include <colorspace_fragment>\n}' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 15; scene.add(pts);
  let idx = 0, live = 0; const tl = []; const trailAcc = new Map();
  const fx = {
    pts, get live() { return live; }, N,
    spawn(x, y, z, o = {}) {
      const i = idx = (idx + 1) % N; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = o.vx || 0; vel[i * 3 + 1] = o.vy || 0; vel[i * 3 + 2] = o.vz || 0;
      tc.set(o.col || '#ffffff'); col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b; shape[i] = o.shape || 0; max[i] = life[i] = o.life || 0.8; sz0[i] = size[i] = o.size || 0.3; grav[i] = o.grav ?? 0; grow[i] = o.grow ?? 0; alpha[i] = 1;
    },
    burst(x, y, z, n, o = {}) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), sp = (o.speed || 5) * (0.45 + Math.random() * 0.55); const cs = o.cols || ['#fff']; fx.spawn(x, y, z, { vx: Math.cos(a) * s * sp, vy: u * sp * (o.flat ? 0.5 : 1) + (o.up || 0), vz: Math.sin(a) * s * sp, col: cs[k % cs.length], shape: Array.isArray(o.shape) ? o.shape[k % o.shape.length] : (o.shape || 0), size: (o.size || 0.3) * (0.7 + Math.random() * 0.6), life: (o.life || 1) * (0.7 + Math.random() * 0.6), grav: o.grav ?? 3, grow: o.grow ?? 0 }); } },
    later(t, f) { tl.push({ t, f }); }, // kjør f etter t sekunder
    update(dt, sc) {
      if (sc) mat.uniforms.sc.value = sc;
      if (tl.length) for (let k = tl.length - 1; k >= 0; k--) { tl[k].t -= dt; if (tl[k].t <= 0) { const f = tl[k].f; tl.splice(k, 1); try { f(); } catch (e) {} } }
      let n = 0;
      for (let i = 0; i < N; i++) { if (life[i] <= 0) { if (alpha[i] !== 0) alpha[i] = 0; continue; } n++; life[i] -= dt; vel[i * 3 + 1] -= grav[i] * dt; const dr = Math.exp(-dt * 0.8); vel[i * 3] *= dr; vel[i * 3 + 2] *= dr; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; const k = Math.max(0, life[i] / max[i]); alpha[i] = Math.min(1, k * 2.2) * (k > 0 ? 1 : 0); size[i] = sz0[i] * (1 + grow[i] * (1 - k)); }
      live = n; const g = geo.attributes; g.position.needsUpdate = g.color.needsUpdate = g.alpha.needsUpdate = g.size.needsUpdate = g.shape.needsUpdate = true;
    },
    clear() { life.fill(0); alpha.fill(0); tl.length = 0; trailAcc.clear(); },
    dispose() { try { scene.remove(pts); geo.dispose(); mat.dispose(); } catch (e) {} },
    // Stjernespor: kall hver ramme med robotens posisjon og fart; spor etterlates bak roboten
    trail(key, kind, x, y, z, vx, vz, dt, t = 0) {
      if (!kind || kind === 'ingen') return; const sp = Math.hypot(vx, vz); const a = (trailAcc.get(key) || 0) + dt * Math.min(1, sp / 2.5); const step = TRAILS[kind] ? TRAILS[kind].step : 0.05; if (sp < 1.2) { trailAcc.set(key, 0); return; }
      let acc = a; const dx = vx / sp, dz = vz / sp; let guard = 0;
      while (acc >= step && guard++ < 4) { acc -= step; const T = TRAILS[kind]; if (T) T.emit(fx, x - dx * 0.35 + (Math.random() - 0.5) * 0.25, y + 0.12, z - dz * 0.35 + (Math.random() - 0.5) * 0.25, -dx, -dz, t); }
      trailAcc.set(key, acc);
    },
    // Seiersshow rundt (x,y,z)
    win(kind, x, y, z) { const W = WINFX[kind] || WINFX.konfetti; W(fx, x, y, z); },
  };
  return fx;
}
const H = (h, s = 0.85, l = 0.6) => '#' + new THREE.Color().setHSL(h, s, l).getHexString();
const rnd = (a, b) => a + Math.random() * (b - a);
export const TRAILS = {
  gnister: { step: 0.045, emit: (fx, x, y, z) => fx.spawn(x, y + rnd(0, 0.3), z, { col: ['#ffd23f', '#fff3b0', '#ffffff'][Math.floor(Math.random() * 3)], shape: Math.random() < 0.3 ? 1 : 0, size: rnd(0.2, 0.38), life: rnd(0.45, 0.8), vx: rnd(-0.5, 0.5), vy: rnd(0.2, 1.2), vz: rnd(-0.5, 0.5), grav: -0.3 }) },
  bobler: { step: 0.07, emit: (fx, x, y, z) => fx.spawn(x, y + 0.1, z, { col: '#bfefff', shape: 3, size: rnd(0.22, 0.4), life: rnd(0.9, 1.5), vx: rnd(-0.3, 0.3), vy: rnd(0.5, 1.1), vz: rnd(-0.3, 0.3), grav: -0.4, grow: 0.25 }) },
  hjerter: { step: 0.1, emit: (fx, x, y, z) => fx.spawn(x, y + 0.25, z, { col: ['#ff5f9a', '#ff8fc0', '#ff3d7f'][Math.floor(Math.random() * 3)], shape: 2, size: rnd(0.3, 0.46), life: rnd(0.9, 1.3), vx: rnd(-0.3, 0.3), vy: rnd(0.7, 1.3), vz: rnd(-0.3, 0.3), grav: -0.2 }) },
  stjerner: { step: 0.08, emit: (fx, x, y, z) => fx.spawn(x, y + rnd(0.1, 0.4), z, { col: ['#ffe36b', '#ffffff', '#7ff7ff'][Math.floor(Math.random() * 3)], shape: 1, size: rnd(0.26, 0.42), life: rnd(0.7, 1.1), vx: rnd(-0.6, 0.6), vy: rnd(0.3, 1), vz: rnd(-0.6, 0.6), grav: 0.5 }) },
  regnbue: { step: 0.035, emit: (fx, x, y, z, dx, dz, t) => fx.spawn(x, y + 0.2, z, { col: H((t * 0.9 + Math.random() * 0.1) % 1), shape: 0, size: rnd(0.34, 0.5), life: rnd(0.6, 0.95), vx: dx * 0.3, vy: rnd(0, 0.3), vz: dz * 0.3, grav: 0 }) },
  flammer: { step: 0.04, emit: (fx, x, y, z) => fx.spawn(x, y + 0.15, z, { col: ['#ff5a1f', '#ff9a2e', '#ffd23f'][Math.floor(Math.random() * 3)], shape: 0, size: rnd(0.3, 0.5), life: rnd(0.4, 0.7), vx: rnd(-0.4, 0.4), vy: rnd(0.6, 1.6), vz: rnd(-0.4, 0.4), grav: -1 }) },
};
const CONF = ['#ff4f8a', '#ffd23f', '#3fd0ff', '#7ce36b', '#a18bff', '#ffffff', '#ff9a2e'];
export const WINFX = {
  konfetti: (fx, x, y, z) => { fx.burst(x, y + 1.6, z, 46, { cols: CONF, shape: [0, 1, 0], speed: 6, up: 4, size: 0.34, life: 1.7, grav: 7 }); },
  fyrverkeri: (fx, x, y, z) => { for (let k = 0; k < 4; k++) fx.later(k * 0.45, () => { const a = k * 1.9, px = x + Math.cos(a) * 2.2, pz = z + Math.sin(a) * 2.2, py = y + 4.2 + (k % 2) * 1.3; const cs = [['#ff4f8a', '#ffd5e5'], ['#ffd23f', '#ffffff'], ['#3fd0ff', '#d5f6ff'], ['#7ce36b', '#f0ffd5']][k % 4]; fx.burst(px, py, pz, 34, { cols: cs, shape: [0, 1], speed: 6.5, size: 0.4, life: 1.3, grav: 2.5 }); }); },
  stjerneregn: (fx, x, y, z) => { for (let k = 0; k < 10; k++) fx.later(k * 0.2, () => { for (let j = 0; j < 5; j++) fx.spawn(x + rnd(-3, 3), y + rnd(5, 7), z + rnd(-3, 3), { col: ['#ffe36b', '#ffffff', '#7ff7ff'][j % 3], shape: 1, size: rnd(0.34, 0.5), life: rnd(1.4, 2), vy: rnd(-1, 0), grav: 3 }); }); },
  hjerteregn: (fx, x, y, z) => { for (let k = 0; k < 10; k++) fx.later(k * 0.2, () => { for (let j = 0; j < 4; j++) fx.spawn(x + rnd(-3, 3), y + rnd(5, 7), z + rnd(-3, 3), { col: ['#ff5f9a', '#ff8fc0', '#ffd0e0'][j % 3], shape: 2, size: rnd(0.4, 0.6), life: rnd(1.5, 2.1), vy: rnd(-1, 0), grav: 2.4 }); }); },
  fontene: (fx, x, y, z) => { for (let k = 0; k < 16; k++) fx.later(k * 0.11, () => { for (let j = 0; j < 6; j++) { const a = rnd(0, 6.28), sp = rnd(1.5, 3.2); fx.spawn(x, y + 1.2, z, { col: H((k * 0.07 + j * 0.05) % 1, 0.9, 0.6), shape: j % 3 === 0 ? 1 : 0, size: rnd(0.34, 0.5), life: rnd(1.1, 1.6), vx: Math.cos(a) * sp, vy: rnd(6, 9), vz: Math.sin(a) * sp, grav: 9 }); } }); },
  gullregn: (fx, x, y, z) => { for (let k = 0; k < 14; k++) fx.later(k * 0.15, () => { for (let j = 0; j < 5; j++) fx.spawn(x + rnd(-3, 3), y + rnd(5, 7), z + rnd(-3, 3), { col: ['#ffd23f', '#ffb800', '#fff3b0'][j % 3], shape: j % 2 ? 1 : 0, size: rnd(0.3, 0.5), life: rnd(1.4, 2.1), vy: rnd(-1, 0), grav: 3.2 }); }); fx.burst(x, y + 1.6, z, 36, { cols: ['#ffd23f', '#fff3b0'], shape: [1, 0], speed: 5, up: 4, size: 0.38, life: 1.6, grav: 6 }); },
};
export const trailKinds = Object.keys(TRAILS);
