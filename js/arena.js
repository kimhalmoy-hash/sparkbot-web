// Sparkbot – KASTE-KAMP: battle royale på en flytende øy som krymper.
// Verten (eller offline-spillet) kjører den autoritative simuleringen; klienter sender input og får øyeblikksbilder.
import { tr } from './i18n.js';
import * as THREE from 'three';
import { makeBot, makeHat } from './robot.js';
import { throwMesh, applyCostume, COLORS, input, isTouch, buzz } from './game.js';
import { grassTex, rockTex, rep, spriteTex, islandBody } from './tex.js';
import { buildPalm } from './trees.js';
import { sfx, startMusic } from './audio.js';
import { createFX } from './skins.js';

const TAU = Math.PI * 2, SQ3 = Math.sqrt(3);
// ---------- Arena-geometri (sekskantfliser) ----------
export const HS = 1.2, RMAX = 9; // 1.0.3: større øy (RMAX 6 -> 9: 127 -> 271 fliser, 2,1x areal)
export const BEACH_R = 7, HILL_R = 4, SPAWN_R = 5; // ring >= BEACH_R: strand, >= HILL_R: åser, ellers topp
export const COUNT = 3.5, STAGE0 = 28, GAP = 17, WARN = 4.5;
const RUN = 6.4, JUMP = 10.8, GRAV = 28, PG = 15, DASH_V = 19;
export const KINDS = ['coconut', 'beach', 'crate', 'snowball', 'gumdrop', 'boulder', 'block', 'plasma', 'tnt'];
const KR = { coconut: 0.3, beach: 0.36, crate: 0.32, snowball: 0.32, gumdrop: 0.32, boulder: 0.34, block: 0.3, plasma: 0.3, tnt: 0.33 };
export const POW = ['mega', 'shield', 'dash'];
export const EMO = ['😎', '🤣', '👋', '💪', '🥳', '😜'];
export const BOT_NAMES = ['Bolt-Bjarne', 'Skru-Sigrid', 'Turbo-Tore', 'Mutter-Maja', 'Pixel-Per', 'Gnist-Gunn', 'Kobber-Knut', 'Laser-Lise', 'Diode-Dina', 'Tannhjul-Trond', 'Blinke-Bente', 'Volt-Viggo', 'Sprett-Siri', 'Bølle-Bob', 'Fjær-Frida', 'Magnet-Mons', 'Rakett-Rune', 'Lodde-Lotte'];
export const BOT_ACC = ['#ff6b5a', '#2ed3a0', '#8a5cff', '#ffb800', '#ff5fa8', '#3fd0ff', '#7ce36b', '#ff9a2e', '#e8e8f8', '#5a6bff'];
const BOT_EYE = ['#5ff4ff', '#ff7cf0', '#a8ff5a', '#ffe36b', '#ffae3a'];
const BOT_HATS = ['ingen', 'ingen', 'blomst', 'kaptein', 'nisse', 'propell', 'viking', 'polar', 'vulkan'];

export const STEP = 0.8, TIERH = [0, 1.4, 2.8], JUMPMAX = 1.95;
export const tiles = [];
const tileMap = new Map();
export const palms = [];
(function buildTiles() {
  const sector = (x, z) => Math.min(7, Math.floor((Math.atan2(z, x) + Math.PI) / TAU * 8));
  for (let q = -RMAX; q <= RMAX; q++) for (let r = Math.max(-RMAX, -q - RMAX); r <= Math.min(RMAX, -q + RMAX); r++) {
    const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); const x = HS * SQ3 * (q + r / 2), z = HS * 1.5 * r;
    const ang = Math.atan2(z, x); const ph = ring * 1.7; let f = ((ang - ph) % TAU + TAU) % TAU / TAU;
    const stage = RMAX - ring; const warn = STAGE0 + stage * GAP; const drop = warn + WARN + f * 1.8;
    // tre terrasser: strand (0) → åser (1,4) → topp (2,8). Trinn (rampe) på noen sider, resten er 1,4 m klatrevegger man må hoppe opp.
    let h = ring >= BEACH_R ? TIERH[0] : ring >= HILL_R ? TIERH[1] : TIERH[2], kind = 'g'; const sec = sector(x, z);
    if (ring === BEACH_R - 1 && sec % 2 === 0) { h = 0.7; kind = 'step'; } else if (ring === HILL_R - 1 && sec % 2 === 1) { h = 2.1; kind = 'step'; }
    const t = { i: tiles.length, q, r, ring, x, z, warn, drop, shade: ((q - r) % 3 + 3) % 3, h, kind, tier: ring >= BEACH_R ? 0 : ring >= HILL_R ? 1 : 2 };
    tileMap.set(q + ',' + r, t.i); tiles.push(t);
  }
  const nearest = (ring, deg) => { let best = null, bd = 1e9; for (const t of tiles) { if (t.ring !== ring || t.kind !== 'g' || t.palm) continue; const a = Math.atan2(t.z, t.x) * 180 / Math.PI; const d = Math.abs(((a - deg + 540) % 360) - 180); if (d < bd) { bd = d; best = t; } } return best; };
  // klipper: høye (+3,0, kan ikke hoppes opp, gir dekning) og lave fjellblokker (+1,4, hoppbare plattformer)
  for (const [ring, deg, add] of [[6, -90, 3.0], [6, 90, 3.0], [3, -150, 3.0], [3, -30, 3.0], [3, 90, 3.0], [9, 180, 3.0], [9, 0, 3.0], [8, 60, 3.0], [8, -120, 3.0], [4, -20, 3.0],
    [6, 30, 1.4], [6, 150, 1.4], [7, -60, 1.4], [7, 120, 1.4], [4, 60, 1.4], [4, -130, 1.4], [8, -20, 1.4], [8, 160, 1.4]]) { const t = nearest(ring, deg); if (t) { t.kind = 'cliff'; t.h += add; t.low = add < 2; } }
  // palmer (kollisjon: liten sirkel)
  for (const [ring, deg] of [[9, 45], [9, 135], [9, -135], [9, -45], [8, 90], [8, -90], [8, 0], [8, 180], [7, 20], [7, -160], [6, 60], [6, -120], [6, -20], [6, 200], [4, -60], [4, 20], [4, 170], [4, 100], [3, 60], [3, -100], [2, 90], [2, -100]]) { const t = nearest(ring, deg); if (t) { t.palm = true; t.palmI = palms.length; palms.push({ x: t.x, z: t.z, h: t.h, tile: t.i }); } }
  // flytende skyer (3 klynger à 3 fliser) utenfor kysten – hopp opp fra stranda for å hente power-up
  const RC = RMAX + 1; for (const [cq, cr] of [[RC, 0], [-RC, RC], [0, -RC], [0, RC], [RC, -RC], [-RC, 0]]) for (let q = -RC; q <= RC; q++) for (let r = -RC; r <= RC; r++) {
    if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) !== RC) continue; if ((Math.abs(q - cq) + Math.abs(r - cr) + Math.abs(q + r - cq - cr)) / 2 > 1) continue;
    const x = HS * SQ3 * (q + r / 2), z = HS * 1.5 * r; const warn = STAGE0 + 2 * GAP; const f = ((Math.atan2(z, x) % TAU) + TAU) % TAU / TAU;
    const t = { i: tiles.length, q, r, ring: RC, x, z, warn, drop: warn + WARN + f * 1.8, shade: 0, h: 1.2, kind: 'cloud', tier: 1 }; tileMap.set(q + ',' + r, t.i); tiles.push(t);
  }
})();
export function tileAt(x, z) {
  const fq = (SQ3 / 3 * x - z / 3) / HS, fr = (2 / 3 * z) / HS, fs = -fq - fr;
  let q = Math.round(fq), r = Math.round(fr); const s = Math.round(fs);
  const dq = Math.abs(q - fq), dr = Math.abs(r - fr), ds = Math.abs(s - fs);
  if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
  const i = tileMap.get(q + ',' + r); return i === undefined ? null : tiles[i];
}
export const solidAt = (x, z, t) => { const ti = tileAt(x, z); return !!ti && t < ti.drop + 0.08; };
export const groundAt = (x, z, t) => { const ti = tileAt(x, z); return ti && t < ti.drop + 0.08 ? ti.h : null; };
export const heightAt = (x, z) => { const ti = tileAt(x, z); return ti ? ti.h : 0; };
export function blockedAt(x, z, y, t, thr = STEP) { for (let k = 0; k < 5; k++) { const ti = tileAt(x + (k === 1 ? 0.36 : k === 2 ? -0.36 : 0), z + (k === 3 ? 0.36 : k === 4 ? -0.36 : 0)); if (ti && t < ti.drop + 0.08 && ti.h > y + thr) return true; } return false; }
export function safeRing(t) { let k = RMAX; for (let s = 0; s <= RMAX; s++) if (t >= STAGE0 + s * GAP - 1.5) k = RMAX - s - 1; return Math.max(-1, k); }
export const tierName = ring => ring >= BEACH_R ? 0 : ring >= HILL_R ? 1 : 2;
export function warnInfo(t) { for (let s = 0; s <= RMAX; s++) { const w = STAGE0 + s * GAP; if (t < w) return { next: w - t, ring: RMAX - s }; if (t < w + WARN + 1.8) return { now: true, ring: RMAX - s, left: w + WARN - t }; } return null; }

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const angD = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// ---------- Simulering ----------
export let sim = null;
// Vanskelighetsgrader for boter: 0 = Lett (for de minste), 1 = Middels, 2 = Vanskelig (omtrent som før, litt hardere).
// speed = løpefart, waitMul = hvor lenge de holder et kast før de kaster, errMul = sikte-feil, kbBot = styrke på bot-treff,
// kbHuman = ekstra mykt mot mennesker, kbMine = menneskers treff mot boter, humanBias = bots valg av mål (+ = foretrekker andre boter),
// guard = kantvern (1 = man går ikke ut over kanten ved et uhell, 2 = heller ikke ved hopp).
export const DIFFS = [
  { name: 'Lett', speed: 0.55, waitMul: 1.35, errMul: 1.6, kbBot: 0.5, kbHuman: 0.8, kbMine: 1.2, humanBias: 4, guard: 2 },
  { name: 'Middels', speed: 0.82, waitMul: 1.1, errMul: 1.15, kbBot: 0.8, kbHuman: 0.95, kbMine: 1.08, humanBias: 1, guard: 1 },
  { name: 'Vanskelig', speed: 1, waitMul: 0.85, errMul: 1, kbBot: 1, kbHuman: 1, kbMine: 1, humanBias: -0.5, guard: 0 },
];
export function makeSkill(level, R = Math.random, diff = 2) {
  // level 0..1 – variasjon gjør botene ulike: noen sikter godt, noen er modige, noen forsiktige
  const j = () => (R() - 0.5) * 0.25; const c = v => Math.max(0.05, Math.min(1, v)); const D = DIFFS[diff] || DIFFS[2]; diff = DIFFS[diff] ? diff : 2;
  let sk = { aim: c(0.35 + level * 0.55 + j()), react: 0.95 - level * 0.6 + R() * 0.2, aggr: c(0.35 + R() * 0.65), care: c(0.45 + level * 0.5 + j()), dodge: c(0.1 + level * 0.55 + j()), level };
  if (diff === 2) sk = { ...sk, aim: c(sk.aim + 0.05), react: sk.react * 0.9, care: c(sk.care + 0.05), dodge: c(sk.dodge + 0.1) };
  else if (diff === 1) sk = { ...sk, aim: c(sk.aim * 0.7), react: sk.react * 1.5, aggr: c(sk.aggr * 0.75), dodge: c(sk.dodge * 0.5) };
  else sk = { ...sk, aim: c(0.06 + R() * 0.1), react: 1.7 + R() * 0.5, aggr: 0.05 + R() * 0.15, care: c(0.3 + R() * 0.2), dodge: 0.02 + R() * 0.04 };
  return { ...sk, diff, speed: D.speed, waitMul: D.waitMul, errMul: D.errMul, humanBias: D.humanBias };
}
export function newSim(roster, seed = 1, diff = 2) {
  const R = mulberry(seed); const n = roster.length;
  diff = DIFFS[diff] ? diff : 2; const r3 = tiles.filter(q => q.ring === SPAWN_R); const robots = roster.map((p, i) => { const st = r3[Math.floor((i + 0.4) * r3.length / n) % r3.length]; const x = st.x, z = st.z, sy = st.h;
    return { id: p.id, name: p.name, human: !!p.human, eq: p.eq, ai: p.ai ? { sk: p.skill || makeSkill(0.5, R, diff), nextT: 0, tgt: -1, holdT: 0, goal: null, wob: R() * TAU, shoveT: 0 } : null,
      x, y: sy, z, vx: 0, vy: 0, vz: 0, yaw: Math.atan2(-x, -z), alive: true, grounded: true, coyote: 0, held: -1, stun: 0, punchT: 0, punchCD: 0, dashT: 0, dashN: 0, shieldT: 0, mega: 0,
      hits: 0, dmg: 0, lastBy: -1, lastByT: -99, kos: 0, throws: 0, landed: 0, pows: 0, megaKo: 0, place: 0, outT: 0, emote: 0, emoteT: 0, pickCD: 0, jumpHeld: false, hoverLeft: 1.1, hovering: false, in: { mx: 0, mz: 0, j: false, a: 0, d: 0, e: 0 }, la: 0, ld: 0, le: 0 }; });
  const s = { t: -COUNT, phase: 'count', robots, objs: [], pows: [], nid: 1, evN: 1, events: [], R, spawnT: 0.5, powT: 9, winner: -1, endT: 0, alive: n, total: n, lastWarn: -1, diff, D: DIFFS[diff], guard: DIFFS[diff].guard };
  for (let k = 0; k < 18; k++) spawnObj(s, true);
  [[0, 'mega'], [1, 'shield'], [2, 'dash'], [3, 'mega'], [4, 'shield'], [5, 'dash']].forEach(([c, type]) => { const ct = tiles.filter(q => q.kind === 'cloud')[c * 3 + 1]; if (ct) s.pows.push({ id: s.nid++, type, x: ct.x, y: ct.h, z: ct.z, born: 0, cloud: true }); });
  return s;
}
function ev(s, k, o = {}) { o.k = k; o.i = s.evN++; o.at = s.t; s.events.push(o); if (s.events.length > 80) s.events.splice(0, s.events.length - 80); return o; }
function randTile(s, maxRing, avoid) {
  for (let tries = 0; tries < 40; tries++) { const t = tiles[Math.floor(s.R() * tiles.length)]; if (t.ring > maxRing || t.kind === 'cliff' || t.kind === 'cloud' || t.palm) continue; if (s.t > t.warn - 4) continue;
    if (avoid && s.robots.some(r => r.alive && Math.hypot(r.x - t.x, r.z - t.z) < 1.6)) continue; if (s.objs.some(o => o.st !== 'fly' && Math.hypot(o.x - t.x, o.z - t.z) < 1.1)) continue; return t; }
  return null;
}
function spawnObj(s, initial) {
  const sr = Math.min(RMAX, safeRing(s.t + 5)); if (sr < 0) return;
  const t = randTile(s, initial ? RMAX - 1 : sr, true); if (!t) return;
  const roll = s.R(); const kind = roll < 0.09 ? 'tnt' : KINDS[Math.floor(s.R() * (KINDS.length - 1))];
  const o = { id: s.nid++, kind, r: KR[kind], x: t.x + (s.R() - 0.5) * 0.5, y: t.h + (initial ? KR[kind] : 7 + s.R() * 3), z: t.z + (s.R() - 0.5) * 0.5, vx: 0, vy: 0, vz: 0, st: initial ? 'ground' : 'loose', by: -1, flyT: 0, mega: false, holder: -1 };
  s.objs.push(o); if (!initial) ev(s, 'drop', { o: o.id, x: o.x, z: o.z });
}
function spawnPow(s) {
  const cl = tiles.filter(q => q.kind === 'cloud' && s.t < q.warn - 4); let t = null, cloud = false;
  if (cl.length && s.pows.filter(p => p.cloud).length < 2 && s.R() < 0.55) { t = cl[Math.floor(s.R() * cl.length)]; cloud = true; }
  else { const sr = safeRing(s.t + 6); if (sr < 0) return; t = randTile(s, Math.max(0, sr - 1), true); }
  if (!t) return;
  const type = POW[Math.floor(s.R() * POW.length)]; const p = { id: s.nid++, type, x: t.x, y: t.h, z: t.z, born: s.t, cloud }; s.pows.push(p); ev(s, 'powspawn', { p: p.id, type, x: p.x, z: p.z });
}
const byId = (s, id) => s.robots.find(r => r.id === id);
function pickTarget(s, r, maxD, cone) {
  let best = null, bs = 1e9;
  for (const o of s.robots) { if (o === r || !o.alive) continue; const dx = o.x - r.x, dz = o.z - r.z, d = Math.hypot(dx, dz); if (d > maxD) continue; const da = Math.abs(angD(r.yaw, Math.atan2(dx, dz))); if (da > cone) continue; const sc = d + da * 5; if (sc < bs) { bs = sc; best = o; } }
  return best;
}
export function aimTarget(s, r) { return pickTarget(s, r, 15, 1.3); }
function doThrow(s, r, tgt, err = 0, lead = 1) {
  const o = s.objs.find(q => q.id === r.held); r.held = -1; if (!o) return;
  const ox = r.x + Math.sin(r.yaw) * 0.3, oy = r.y + 1.75, oz = r.z + Math.cos(r.yaw) * 0.3; let vx, vy, vz;
  if (tgt) {
    const d0 = Math.hypot(tgt.x - ox, tgt.z - oz); const T = Math.max(0.22, Math.min(0.85, d0 / 17));
    let tx = tgt.x + tgt.vx * T * lead * (tgt.stun > 0 ? 0.5 : 1), tz = tgt.z + tgt.vz * T * lead * (tgt.stun > 0 ? 0.5 : 1); const ty = Math.max(tgt.y, -1) + 0.75;
    if (err) { const a = Math.atan2(tx - ox, tz - oz) + err, dd = Math.hypot(tx - ox, tz - oz) * (1 + err * 0.4); tx = ox + Math.sin(a) * dd; tz = oz + Math.cos(a) * dd; }
    vx = (tx - ox) / T; vz = (tz - oz) / T; vy = (ty - oy + 0.5 * PG * T * T) / T; r.yaw = Math.atan2(vx, vz);
  } else { vx = Math.sin(r.yaw) * 15; vz = Math.cos(r.yaw) * 15; vy = 3.2; }
  Object.assign(o, { st: 'fly', x: ox, y: oy, z: oz, vx, vy, vz, by: r.id, flyT: 0, holder: -1, mega: r.mega > 0 });
  if (r.mega > 0) r.mega--; r.pickCD = 0.35; r.throws++; r.punchT = 0.25;
  ev(s, 'throw', { r: r.id, o: o.id, mega: o.mega });
}
function knock(s, v, dx, dz, str, by, why) {
  if (!v.alive) return;
  if (v.shieldT > 0) { v.shieldT = 0; v.vx += dx * 3; v.vz += dz * 3; ev(s, 'shield', { r: v.id, x: v.x, y: v.y + 0.8, z: v.z }); return; }
  const atk = byId(s, by), D = s.D || DIFFS[2]; let km = 1; if (atk && atk !== v) { if (atk.ai) km *= D.kbBot; else if (v.ai) km *= D.kbMine; } if (!v.ai) km *= D.kbHuman;
  v.dmg = Math.min(300, v.dmg + (why === 'mega' ? 26 : why === 'boom' ? 22 : why === 'shove' ? 7 : why === 'dash' ? 10 : 11) * km);
  const f = str * km * (0.36 + v.dmg / 100); const l = Math.hypot(dx, dz) || 1;
  v.vx = dx / l * f; v.vz = dz / l * f; v.vy = 3 + f * 0.25; v.grounded = false; v.stun = 0.4 + f * 0.02; v.hits++; v.lastBy = by; v.lastByT = s.t; v.dashT = 0;
  if (v.held >= 0) { const o = s.objs.find(q => q.id === v.held); v.held = -1; if (o) Object.assign(o, { st: 'loose', holder: -1, x: v.x, y: v.y + 1.7, z: v.z, vx: (Math.random() - 0.5) * 3, vy: 5, vz: (Math.random() - 0.5) * 3 }); }
  const att = byId(s, by); if (att && why !== 'boom') att.landed++;
  ev(s, 'hit', { r: v.id, by, x: v.x, y: v.y + 0.8, z: v.z, f: Math.round(f), why });
}
function explode(s, o) {
  ev(s, 'boom', { x: o.x, y: o.y, z: o.z });
  for (const v of s.robots) { if (!v.alive) continue; const dx = v.x - o.x, dz = v.z - o.z, dy = v.y - o.y, d = Math.hypot(dx, dz, dy * 0.6); if (d < 3.4) knock(s, v, dx || 0.01, dz, 11 * (1 - d / 3.4 * 0.45) * (o.mega ? 1.4 : 1), o.by, 'boom'); }
  s.objs.splice(s.objs.indexOf(o), 1);
}
function shove(s, r) {
  r.punchT = 0.3; r.punchCD = 0.5; ev(s, 'shove', { r: r.id });
  for (const v of s.robots) { if (v === r || !v.alive) continue; const dx = v.x - r.x, dz = v.z - r.z, d = Math.hypot(dx, dz); if (d > 1.75 || Math.abs(v.y - r.y) > 1.3) continue; if (Math.abs(angD(r.yaw, Math.atan2(dx, dz))) > 1.1 && d > 0.8) continue; knock(s, v, dx, dz, 6, r.id, 'shove'); }
}
function action(s, r) {
  if (!r.alive || r.stun > 0 || s.phase !== 'play') return;
  if (r.held >= 0) { if (r.ai) return; doThrow(s, r, aimTarget(s, r)); }
  else if (r.punchCD <= 0) shove(s, r);
}
function dash(s, r, dir) {
  if (!r.alive || r.dashN <= 0 || r.dashT > 0 || s.phase !== 'play') return;
  let a = r.yaw; if (dir !== undefined) a = dir; else if (Math.hypot(r.in.mx, r.in.mz) > 0.2) a = Math.atan2(r.in.mx, r.in.mz);
  r.dashN--; r.dashT = 0.24; r.stun = 0; r.yaw = a; r.vx = Math.sin(a) * DASH_V; r.vz = Math.cos(a) * DASH_V; r.vy = Math.max(r.vy, 2.5); ev(s, 'dash', { r: r.id });
}
function emote(s, r, k) { if (!r.alive && s.phase !== 'end') return; if (r.emoteT > 0.6) return; r.emote = (k === undefined ? Math.floor(Math.random() * EMO.length) : k) % EMO.length; r.emoteT = 1.8; ev(s, 'emote', { r: r.id, e: r.emote }); }
export function simStep(s, dt) {
  s.t += dt; if (s.phase === 'count' && s.t >= 0) { s.phase = 'play'; ev(s, 'go'); }
  const t = s.t, play = s.phase === 'play';
  const wi = warnInfo(t); if (wi && wi.now && s.lastWarn !== wi.ring) { s.lastWarn = wi.ring; ev(s, 'warn', { ring: wi.ring }); }
  for (const r of s.robots) {
    if (r.ai && r.alive && play) aiThink(s, r, dt);
    if (r.in.a !== r.la) { r.la = r.in.a; action(s, r); }
    if (r.in.d !== r.ld) { r.ld = r.in.d; dash(s, r); }
    if (r.in.e !== r.le) { r.le = r.in.e; emote(s, r, r.in.ek); }
  }
  for (const r of s.robots) stepRobot(s, r, dt);
  // robot-robot dytting
  for (let i = 0; i < s.robots.length; i++) for (let j = i + 1; j < s.robots.length; j++) {
    const a = s.robots[i], b = s.robots[j]; if (!a.alive || !b.alive) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 0.82 || Math.abs(a.y - b.y) > 1.2 || d < 1e-4) continue;
    if (a.dashT > 0 && b.dashT <= 0) { knock(s, b, dx, dz, 7.5, a.id, 'dash'); a.dashT = 0; continue; } if (b.dashT > 0 && a.dashT <= 0) { knock(s, a, -dx, -dz, 7.5, b.id, 'dash'); b.dashT = 0; continue; }
    const p = (0.82 - d) / 2; a.x -= dx / d * p; a.z -= dz / d * p; b.x += dx / d * p; b.z += dz / d * p;
  }
  // gjenstander
  for (let i = s.objs.length - 1; i >= 0; i--) { const o = s.objs[i]; if (stepObj(s, o, dt) === 'gone') s.objs.splice(s.objs.indexOf(o), 1); }
  for (let i = s.pows.length - 1; i >= 0; i--) { const p = s.pows[i]; if (!solidAt(p.x, p.z, t)) { s.pows.splice(i, 1); ev(s, 'powgone', { p: p.id }); continue; }
    for (const r of s.robots) { if (!r.alive || Math.hypot(r.x - p.x, r.z - p.z) > 1.1 || Math.abs(r.y - (p.y || 0)) > 1.6) continue;
      if (p.type === 'mega') r.mega = 2; if (p.type === 'shield') r.shieldT = 9; if (p.type === 'dash') r.dashN = 3; r.pows++; s.pows.splice(i, 1); ev(s, 'pow', { p: p.id, r: r.id, type: p.type }); break; } }
  if (play) {
    s.spawnT -= dt; const free = s.objs.filter(o => o.st !== 'fly').length; if (s.spawnT <= 0) { s.spawnT = 0.9 + s.R() * 0.8; if (free < 18) spawnObj(s); }
    s.powT -= dt; if (s.powT <= 0) { s.powT = 7 + s.R() * 4; if (s.pows.length < 5) spawnPow(s); }
  }
  // utslag
  for (const r of s.robots) {
    if (!r.alive || r.y > -5) continue;
    r.alive = false; r.outT = t; r.place = s.alive; s.alive--; r.held = -1;
    const k = r.lastBy >= 0 && t - r.lastByT < 7 ? byId(s, r.lastBy) : null; if (k && k !== r) { k.kos++; if (r.lastHitMega) k.megaKo++; if (k.alive) { k.emote = Math.floor(s.R() * EMO.length); k.emoteT = 1.6; } }
    ev(s, 'ko', { r: r.id, by: k && k !== r ? k.id : -1, place: r.place, x: r.x, z: r.z });
  }
  if (s.phase === 'play' && s.alive <= 1) {
    let w = s.robots.find(r => r.alive); if (!w) { w = s.robots.slice().sort((a, b) => b.outT - a.outT || b.y - a.y)[0]; w.place = 1; }
    s.winner = w.id; w.place = 1; s.phase = 'end'; s.endT = t; ev(s, 'win', { r: w.id }); w.emote = 4; w.emoteT = 99;
    if (w.held >= 0) { const o = s.objs.find(q => q.id === w.held); w.held = -1; if (o) Object.assign(o, { st: 'loose', holder: -1, x: w.x + Math.sin(w.yaw) * 0.9, y: w.y + 1.2, z: w.z + Math.cos(w.yaw) * 0.9, vx: Math.sin(w.yaw) * 2, vy: 3, vz: Math.cos(w.yaw) * 2 }); }
  }
}
function stepRobot(s, r, dt) {
  r.stun = Math.max(0, r.stun - dt); r.punchT = Math.max(0, r.punchT - dt); r.punchCD = Math.max(0, r.punchCD - dt); r.pickCD = Math.max(0, r.pickCD - dt); r.shieldT = Math.max(0, r.shieldT - dt); r.emoteT = Math.max(0, r.emoteT - dt);
  if (!r.alive) { if (r.y > -40) { r.vy -= GRAV * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; } return; }
  const play = s.phase === 'play'; let mx = r.in.mx, mz = r.in.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  if (!play || r.stun > 0) { mx = 0; mz = 0; }
  if (s.phase === 'end' && r.id === s.winner) { mx = 0; mz = 0; }
  if (r.dashT > 0) { r.dashT -= dt; r.vy = Math.max(r.vy - GRAV * 0.3 * dt, -2); }
  else {
    if (r.grounded) { if (r.stun > 0) { const f = Math.exp(-2.4 * dt); r.vx *= f; r.vz *= f; } else { const a = 44 * dt; r.vx += Math.max(-a, Math.min(a, mx * RUN - r.vx)); r.vz += Math.max(-a, Math.min(a, mz * RUN - r.vz)); } }
    else { const a = (r.stun > 0 ? 4 : 17) * dt; if (ml > 0.1) { r.vx += Math.max(-a, Math.min(a, mx * RUN - r.vx)); r.vz += Math.max(-a, Math.min(a, mz * RUN - r.vz)); } }
    r.hovering = !r.grounded && r.in.j && play && r.stun <= 0 && r.hoverLeft > 0 && r.vy < 1.5 && r.jumpHeld;
    if (r.hovering) { r.hoverLeft -= dt; r.vy = Math.max(r.vy - GRAV * 0.12 * dt, -0.7); if (r.vy < -0.7) r.vy += (-0.7 - r.vy) * Math.min(1, dt * 10); } else r.vy -= GRAV * dt;
  }
  if (ml > 0.15 && r.stun <= 0 && r.dashT <= 0) r.yaw += angD(r.yaw, Math.atan2(mx, mz)) * Math.min(1, dt * 14);
  const j = r.in.j && play && r.stun <= 0; if (j && !r.jumpHeld && (r.grounded || r.coyote > 0)) { r.vy = JUMP; r.grounded = false; r.coyote = 0; ev(s, 'jump', { r: r.id, x: r.x, y: r.y, z: r.z }); } r.jumpHeld = j;
  const ox = r.x, oz = r.z, thr = r.grounded ? STEP : 0.4; r.y += r.vy * dt; let nx = ox + r.vx * dt, nz = oz + r.vz * dt;
  if (blockedAt(nx, nz, r.y, s.t, thr)) { if (!blockedAt(nx, oz, r.y, s.t, thr)) { nz = oz; r.vz = 0; } else if (!blockedAt(ox, nz, r.y, s.t, thr)) { nx = ox; r.vx = 0; } else { nx = ox; nz = oz; r.vx = 0; r.vz = 0; } if (r.dashT > 0) r.dashT = 0.01; }
  if (s.guard && play && r.stun <= 0 && r.dashT <= 0 && r.y > -0.4 && (r.grounded || s.guard > 1) && solidAt(ox, oz, s.t) && !solidAt(nx, nz, s.t + 0.15)) { // kantvern: ikke gå utfor ved et uhell
    if (solidAt(nx, oz, s.t + 0.15)) { nz = oz; r.vz = 0; } else if (solidAt(ox, nz, s.t + 0.15)) { nx = ox; r.vx = 0; } else { nx = ox; nz = oz; r.vx = 0; r.vz = 0; } }
  r.x = nx; r.z = nz;
  for (const pl of palms) { if (r.y > pl.h + 2.2) continue; const dx = r.x - pl.x, dz = r.z - pl.z, d = Math.hypot(dx, dz); if (d < 0.62 && d > 1e-4 && s.t < tiles[pl.tile].drop) { r.x = pl.x + dx / d * 0.62; r.z = pl.z + dz / d * 0.62; } }
  const gy = groundAt(r.x, r.z, s.t);
  if (gy !== null && r.y <= gy + 0.001 && r.y > gy - (r.grounded ? 0.95 : 0.45) && r.vy <= 0) { if (!r.grounded && r.vy < -7) ev(s, 'land', { r: r.id, x: r.x, y: gy, z: r.z }); r.y = gy; r.vy = 0; r.grounded = true; r.coyote = 0.12; r.hoverLeft = 1.1; }
  else { if (r.grounded) r.coyote = 0.12; r.grounded = false; r.coyote -= dt; }
  // plukk opp automatisk
  if (r.held < 0 && r.pickCD <= 0 && r.stun <= 0 && play) {
    let best = null, bd = 1.15; for (const o of s.objs) { if (o.st === 'held' || o.st === 'fly') continue; if (o.st === 'loose' && o.y > 1.5) continue; const d = Math.hypot(o.x - r.x, o.z - r.z); if (d < bd && Math.abs(o.y - r.y) < 1.4) { bd = d; best = o; } }
    if (best) { best.st = 'held'; best.holder = r.id; r.held = best.id; ev(s, 'pick', { r: r.id, o: best.id }); if (r.ai) { r.ai.holdT = 0; r.ai.wait = (1.1 + r.ai.sk.react * 1.6 + s.R() * 1.6) * (r.ai.sk.waitMul || 1); } }
  }
}
function stepObj(s, o, dt) {
  if (o.st === 'held') { const h = byId(s, o.holder); if (!h || !h.alive || h.held !== o.id) { o.st = 'loose'; o.holder = -1; return; } o.x = h.x; o.y = h.y + 1.75; o.z = h.z; o.vx = h.vx; o.vy = h.vy; o.vz = h.vz; return; }
  if (o.st === 'ground') { if (!solidAt(o.x, o.z, s.t)) { o.st = 'loose'; o.vy = 0; } return; }
  o.vy -= (o.st === 'fly' ? PG : 22) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.flyT += dt;
  const rad = o.r * (o.mega ? 2.3 : 1);
  { const t1 = tileAt(o.x, o.z), t0 = tileAt(o.x - o.vx * dt, o.z - o.vz * dt); if (t1 && t1 !== t0 && s.t < t1.drop + 0.08 && t1.h - (o.y - rad) > 0.45) { o.x -= o.vx * dt; o.z -= o.vz * dt; o.vx *= -0.35; o.vz *= -0.35; if (o.st === 'fly') { ev(s, 'thud', { x: o.x, z: o.z }); o.st = 'loose'; o.by = -1; o.mega = false; } } }
  if (o.st === 'fly') {
    for (const v of s.robots) {
      if (!v.alive || (v.id === o.by && o.flyT < 0.4)) continue; const dx = v.x - o.x, dz = v.z - o.z, dy = v.y + 0.75 - o.y; if (dx * dx + dz * dz + dy * dy > (0.62 + rad) * (0.62 + rad)) continue;
      if (o.kind === 'tnt') { explode(s, o); return 'none'; }
      const pre = v.shieldT > 0; knock(s, v, o.vx, o.vz, o.mega ? 12 : 8, o.by, o.mega ? 'mega' : 'throw'); if (!pre) v.lastHitMega = o.mega;
      o.st = 'loose'; o.vx *= -0.15; o.vz *= -0.15; o.vy = 4; o.by = -1; o.mega = false; return;
    }
  }
  const gy = groundAt(o.x, o.z, s.t);
  if (gy !== null && o.y - rad <= gy && o.y - rad > gy - 0.6 && o.vy < 0) {
    if (o.kind === 'tnt' && o.st === 'fly') { explode(s, o); return 'none'; }
    if (o.st === 'fly') ev(s, 'thud', { x: o.x, z: o.z });
    o.y = gy + rad; if (Math.abs(o.vy) > 3) { o.vy = -o.vy * 0.32; o.vx *= 0.55; o.vz *= 0.55; o.st = 'loose'; } else { o.vy = 0; o.vx = 0; o.vz = 0; o.st = 'ground'; o.mega = false; o.by = -1; o.y = gy + o.r; }
  }
  if (o.y < -14) return 'gone';
}

// ---------- AI ----------
function aiThink(s, r, dt) {
  const A = r.ai, sk = A.sk, t = s.t; const I = r.in;
  // luft: styr mot midten, bruk dash som redning
  if (!r.grounded) {
    const ti = tileAt(r.x + r.vx * 0.35, r.z + r.vz * 0.35); const bad = !ti || t > ti.drop - 0.3;
    if (bad || r.y < -0.2) { let tx = 0, tz = 0, bd = 1e9; for (const q of tiles) { if (t > q.warn - 0.5 || q.h > r.y + 1.5 || q.kind === 'cloud') continue; const d = Math.hypot(q.x - r.x, q.z - r.z); if (d < bd) { bd = d; tx = q.x; tz = q.z; } } const a = Math.atan2(tx - r.x, tz - r.z); I.mx = Math.sin(a); I.mz = Math.cos(a); I.j = r.stun <= 0 && Math.random() < 0.55 + sk.care * 0.45 ? true : I.j; if (r.dashN > 0 && r.stun <= 0 && r.y > -1.5 && bd > 1.5 && Math.random() < 0.08 + sk.care * 0.3) { I.d++; } }
    else I.j = r.vy > 0 && I.j;
    return;
  }
  A.nextT -= dt; A.shoveT -= dt;
  if (A.nextT > 0) return;
  A.nextT = 0.08 + sk.react * 0.22 * (0.6 + Math.random() * 0.8);
  const sr = safeRing(t + 1); const myTile = tileAt(r.x, r.z); const danger = !myTile || t > myTile.warn - 0.6 - sk.care * 1.5;
  let gx = 0, gz = 0, want = 1, jump = false;
  const foes = s.robots.filter(o => o !== r && o.alive);
  let near = null, nd = 1e9; for (const o of foes) { const d = Math.hypot(o.x - r.x, o.z - r.z); if (d < nd) { nd = d; near = o; } }
  if (danger) { gx = -r.x * 0.2; gz = -r.z * 0.2; const a = Math.atan2(-r.x, -r.z) + Math.sin(A.wob) * 0.4; gx = r.x + Math.sin(a) * 4; gz = r.z + Math.cos(a) * 4; }
  else if (r.held >= 0) {
    // velg mål: nærmeste, med litt preferanse for de som står nær kanten
    let tg = byId(s, A.tgt); if (!tg || !tg.alive || Math.random() < 0.15) { let best = null, bs = 1e9; for (const o of foes) { const d = Math.hypot(o.x - r.x, o.z - r.z); const edge = Math.hypot(o.x, o.z) / (HS * SQ3 * Math.max(1, sr + 1)); const sc = d - edge * 3 * sk.aggr + (o.human ? (sk.humanBias === undefined ? -0.5 : sk.humanBias) : 0) + Math.random() * 2; if (sc < bs) { bs = sc; best = o; } } tg = best; A.tgt = tg ? tg.id : -1; }
    if (tg) { const dx = tg.x - r.x, dz = tg.z - r.z, d = Math.hypot(dx, dz); A.holdT += 0.15;
      if (d > 10) { gx = tg.x; gz = tg.z; } else if (d < 3.2) { gx = r.x - dx; gz = r.z - dz; } else { const side = Math.sin(t * 0.7 + A.wob) > 0 ? 1 : -1; gx = r.x - dz / d * side * 2; gz = r.z + dx / d * side * 2; want = 0.5; }
      if (d < 11 && A.holdT > A.wait && tg.y > -1) { const err = (Math.random() - 0.5) * ((1 - sk.aim) * 0.9 + d * 0.012) * (sk.errMul || 1); doThrow(s, r, tg, err, sk.aim); A.tgt = -1; return; } }
  } else {
    let best = null, bd = 1e9; for (const o of s.objs) { if (o.st === 'held' || o.st === 'fly') continue; const ti = tileAt(o.x, o.z); if (!ti || o.y - ti.h > 2 || t > ti.warn - 1 || ti.h - r.y > JUMPMAX) continue; const d = Math.hypot(o.x - r.x, o.z - r.z) + (foes.some(f => Math.hypot(f.x - o.x, f.z - o.z) < Math.hypot(o.x - r.x, o.z - r.z) - 1) ? 3 : 0); if (d < bd) { bd = d; best = o; } }
    let pw = null; for (const p of s.pows) { if (p.cloud) continue; const d = Math.hypot(p.x - r.x, p.z - r.z); if (d < 7 && (!pw || d < Math.hypot(pw.x - r.x, pw.z - r.z))) pw = p; }
    if (pw) { gx = pw.x; gz = pw.z; }
    else if (near && nd < 2.4 && sk.aggr > 0.45) { gx = near.x; gz = near.z; if (nd < 1.5 && A.shoveT <= 0 && r.punchCD <= 0) { r.yaw = Math.atan2(near.x - r.x, near.z - r.z); shove(s, r); A.shoveT = 0.6 + (1 - sk.aggr); } }
    else if (best && bd < 16) { gx = best.x; gz = best.z; }
    else if (near && sk.diff !== 0 && (sk.diff === 2 || nd < 9)) { gx = near.x; gz = near.z; }
    else if (sk.diff === 0) { gx = Math.sin(A.wob + t * 0.15) * 6; gz = Math.cos(A.wob * 1.3 + t * 0.12) * 6; } else { gx = 0; gz = 0; }
  }
  // unngå innkommende kast
  if (Math.random() < sk.dodge) for (const o of s.objs) { if (o.st !== 'fly' || o.by === r.id) continue; const rx = r.x - o.x, rz = r.z - o.z; const sp2 = o.vx * o.vx + o.vz * o.vz; if (sp2 < 1) continue; const k = (rx * o.vx + rz * o.vz) / sp2; if (k < 0 || k > 0.55) continue; const px = o.x + o.vx * k - r.x, pz = o.z + o.vz * k - r.z; if (Math.hypot(px, pz) < 1.3) { const sp = Math.sqrt(sp2); gx = r.x - o.vz / sp * 3 * (px * o.vz - pz * o.vx > 0 ? -1 : 1); gz = r.z + o.vx / sp * 3 * (px * o.vz - pz * o.vx > 0 ? -1 : 1); if (Math.random() < 0.4) jump = true; break; } }
  let dx = gx - r.x, dz = gz - r.z, dl = Math.hypot(dx, dz); if (dl < 0.3) { A.cWant = false; I.mx = 0; I.mz = 0; I.j = false; return; } dx /= dl; dz /= dl;
  // trygg styring: ikke gå utfor kanten eller på varslede fliser
  const hAt = (a, d) => { const ti = tileAt(r.x + Math.sin(a) * d, r.z + Math.cos(a) * d); return ti && t < ti.drop + 0.08 ? ti.h : null; };
  const tall = (a, d) => { const h = hAt(a, d); return h !== null && h - r.y > JUMPMAX; };
  const okDir = (a, d) => { const x = r.x + Math.sin(a) * d, z = r.z + Math.cos(a) * d; const ti = tileAt(x, z); return !!ti && t < ti.warn - 0.3 - sk.care && ti.kind !== 'cloud' && !(ti.h - r.y > JUMPMAX); };
  let a0 = Math.atan2(dx, dz);
  if (!danger && !okDir(a0, 1.2)) { let found = false; for (const off of [0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6]) if (okDir(a0 + off, 1.2)) { a0 += off; found = true; break; } if (!found) a0 = Math.atan2(-r.x, -r.z); }
  else if (danger && tall(a0, 1.2)) { for (const off of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) if (!tall(a0 + off, 1.2) && hAt(a0 + off, 1.2) !== null) { a0 += off; break; } }
  if (!solidAt(r.x + Math.sin(a0) * 0.9, r.z + Math.cos(a0) * 0.9, t + 0.3) && solidAt(r.x + Math.sin(a0) * 2.4, r.z + Math.cos(a0) * 2.4, t + 1)) jump = true;
  { const hh = hAt(a0, 0.95); if (hh !== null && hh - r.y > STEP * 0.9 && hh - r.y <= JUMPMAX) jump = true; }
  if (t - (A.cT || 0) > 0.7) { const mv = Math.hypot(r.x - (A.cx || 0), r.z - (A.cz || 0)); A.stuck = A.cWant && mv < 0.3; if (A.stuck) A.until = t + 0.6; A.cT = t; A.cx = r.x; A.cz = r.z; }
  A.cWant = true;
  if (A.until > t) { a0 += (A.wob > 3 ? 1.4 : -1.4); jump = true; }
  const wob = Math.sin(t * 1.3 + A.wob) * 0.25 * (1 - sk.level);
  const spd = want * (sk.speed || 1); I.mx = Math.sin(a0 + wob) * spd; I.mz = Math.cos(a0 + wob) * spd; I.j = jump;
  if (r.dashN > 0 && near && nd < 3.5 && nd > 1 && sk.aggr > 0.6 && Math.random() < 0.08) { I.d++; }
}

// ---------- Øyeblikksbilder (nett) ----------
const R2 = v => Math.round(v * 100) / 100;
export function snapshot(s, sinceT) {
  return { t: 's', mt: R2(s.t), ph: s.phase, al: s.alive, w: s.winner,
    R: s.robots.map(r => [r.id, R2(r.x), R2(r.y), R2(r.z), R2(r.yaw), (r.alive ? 1 : 0) | (r.grounded ? 2 : 0) | (r.stun > 0 ? 4 : 0) | (r.punchT > 0 ? 8 : 0) | (r.shieldT > 0 ? 16 : 0) | (r.mega > 0 ? 32 : 0) | (r.dashT > 0 ? 64 : 0) | (r.emoteT > 0 ? 128 : 0) | (r.held >= 0 ? 256 : 0) | (r.hovering ? 512 : 0), r.emote, r.dashN, r.kos, r.place, Math.round(r.dmg), r.landed, r.pows, r.megaKo, R2(r.outT)]),
    O: s.objs.map(o => [o.id, KINDS.indexOf(o.kind), R2(o.x), R2(o.y), R2(o.z), o.st === 'held' ? 1 : o.st === 'fly' ? 2 : 0, o.holder, o.mega ? 1 : 0]),
    U: s.pows.map(p => [p.id, POW.indexOf(p.type), R2(p.x), R2(p.z), R2(p.y || 0)]),
    E: s.events.filter(e => e.at >= sinceT) };
}

// =====================================================================
// ---------- Visning ----------
let renderer = null, hooks = {}, scene = null, camera = null, built = false;
const V = { bots: new Map(), objs: new Map(), pows: new Map(), shake: 0, camP: new THREE.Vector3(0, 30, 30), camL: new THREE.Vector3(), t: 0 };
let shocks = [], rockTopMesh, pillarMesh, decMesh, palmMeshes = [], cloudMeshes = [], topMesh, bodyMesh, glowMesh, centerDisc, crowd, crowdBase = [], reticle, meRing, blobs, skyM, cloudM, pts, pPos, pVel, pCol, pLife, pMax, pSize, pAlpha, pGrav, pIdx = 0;
const PN = 700, popups = [], POP_WORDS = ['PANG!', 'BOM!', 'KLONK!', 'SMASH!', 'POFF!', 'BANG!'];
const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }, o));

function mergeGeos(list) { // [{geo, color}] -> én geometri med vertex-farger
  const parts = list.map(({ geo, color }) => { const g = geo.index ? geo.toNonIndexed() : geo; const n = g.attributes.position.count; const c = new Float32Array(n * 3); tmpC.set(color); for (let i = 0; i < n; i++) { c[i * 3] = tmpC.r; c[i * 3 + 1] = tmpC.g; c[i * 3 + 2] = tmpC.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; });
  const out = new THREE.BufferGeometry(); for (const nm of ['position', 'normal', 'uv', 'color']) { const sz = parts[0].attributes[nm].itemSize; let n = 0; parts.forEach(p => n += p.attributes[nm].count); const arr = new Float32Array(n * sz); let o = 0; for (const p of parts) { arr.set(p.attributes[nm].array, o); o += p.attributes[nm].array.length; } out.setAttribute(nm, new THREE.BufferAttribute(arr, sz)); }
  return out;
}
// slår sammen statiske deler av en robot (per ledd) til én lyst mesh + én glød-mesh med vertex-farger → ca. 12 draw calls per robot i stedet for ~60
const botLit = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.08 });
const botGlow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
function mergeBot(root, skip) {
  const nodes = []; root.traverse(o => { if (o.children.length > 1 && !skip.has(o)) nodes.push(o); });
  for (const node of nodes) {
    const lit = [], glow = [];
    for (const c of node.children) { if (!c.isMesh || c.children.length || !c.visible || skip.has(c) || Array.isArray(c.material)) continue; const m = c.material; if (m.transparent || m.map) continue; const g = c.geometry; if (!g.attributes.normal) continue;
      if (m.isMeshBasicMaterial) glow.push(c); else if (m.isMeshStandardMaterial) lit.push(c); }
    for (const [list, mat] of [[lit, botLit], [glow, botGlow]]) { if (list.length < 2) continue;
      const parts = list.map(c => { c.updateMatrix(); const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); q.applyMatrix4(c.matrix); return { q, col: c.material.color }; });
      let n = 0; parts.forEach(p => n += p.q.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      for (const { q, col: cc } of parts) { const a = q.attributes.position, b = q.attributes.normal; for (let i = 0; i < a.count; i++) { pos[(o + i) * 3] = a.getX(i); pos[(o + i) * 3 + 1] = a.getY(i); pos[(o + i) * 3 + 2] = a.getZ(i); nor[(o + i) * 3] = b.getX(i); nor[(o + i) * 3 + 1] = b.getY(i); nor[(o + i) * 3 + 2] = b.getZ(i); col[(o + i) * 3] = cc.r; col[(o + i) * 3 + 1] = cc.g; col[(o + i) * 3 + 2] = cc.b; } o += a.count; q.dispose(); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, mat); node.add(m); for (const c of list) { node.remove(c); c.material.dispose && c.material !== mat && c.material.dispose(); } }
  }
}

// baker alle statiske deler under et ledd inn i ett felles koordinatsystem (kropp: hode, antenne, ryggsekk osv.)
function bakeInto(target, meshes) {
  target.updateMatrixWorld(true); const inv = target.matrixWorld.clone().invert(); const lit = [], glow = [];
  for (const c of meshes) { const m = c.material; if (m.isMeshBasicMaterial) glow.push(c); else lit.push(c); }
  for (const [list, mat] of [[lit, botLit], [glow, botGlow]]) { if (!list.length) continue;
    const parts = list.map(c => { const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); q.applyMatrix4(inv.clone().multiply(c.matrixWorld)); return { q, col: c.material.color }; });
    let n = 0; parts.forEach(p => n += p.q.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
    for (const { q, col: cc } of parts) { const a = q.attributes.position, b = q.attributes.normal; for (let i = 0; i < a.count; i++) { const j = (o + i) * 3; pos[j] = a.getX(i); pos[j + 1] = a.getY(i); pos[j + 2] = a.getZ(i); nor[j] = b.getX(i); nor[j + 1] = b.getY(i); nor[j + 2] = b.getZ(i); col[j] = cc.r; col[j + 1] = cc.g; col[j + 2] = cc.b; } o += a.count; q.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    target.add(new THREE.Mesh(geo, mat)); for (const c of list) { c.parent.remove(c); if (c.material !== mat) c.material.dispose(); } }
}
function slimBot(bot) {
  const out = new Set([...bot.arms, ...bot.legs, bot.hatSlot, ...bot.jetBeams, bot.eyes, ...bot.fists]); const list = [];
  const walk = n => { for (const c of n.children) { if (out.has(c)) continue; if (c.isMesh && !c.children.length && c.visible && !Array.isArray(c.material) && !c.material.transparent && !c.material.map && c.geometry.attributes.normal && (c.material.isMeshBasicMaterial || c.material.isMeshStandardMaterial)) list.push(c); else if (c.children.length) walk(c); } };
  walk(bot.body); bakeInto(bot.body, list);
  const hl = []; bot.hatSlot.traverse(c => { if (c.isMesh && !c.children.length && c.visible && !Array.isArray(c.material) && !c.material.transparent && !c.material.map && c.geometry.attributes.normal && (c.material.isMeshBasicMaterial || c.material.isMeshStandardMaterial)) hl.push(c); }); if (hl.length > 1) bakeInto(bot.hatSlot, hl);
  for (const l of [...bot.arms, ...bot.legs]) { const ms = l.children.filter(c => c.isMesh && !c.children.length && c.visible && !c.material.transparent && !c.material.map && !bot.fists.includes(c)); bakeInto(l, ms); }
}
// slår sammen statiske pyntegrupper (øyer, palmer) per materiale
function mergeStatic(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(); const groups = new Map();
  root.traverse(c => { if (!c.isMesh || c.isInstancedMesh || c.children.length || Array.isArray(c.material) || !c.geometry.attributes.normal) return; const g = c.geometry; const sig = ['position', 'normal', 'uv', 'color'].filter(n => g.attributes[n]).join(); const k = c.material.uuid + sig; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); });
  for (const list of groups.values()) { if (list.length < 2) continue; const names = ['position', 'normal', 'uv', 'color'].filter(n => list[0].geometry.attributes[n]);
    const parts = list.map(c => { const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); q.applyMatrix4(inv.clone().multiply(c.matrixWorld)); return q; });
    const geo = new THREE.BufferGeometry(); for (const nm of names) { const sz = parts[0].attributes[nm].itemSize; let n = 0; parts.forEach(p => n += p.attributes[nm].count); const arr = new Float32Array(n * sz); let o = 0; for (const p of parts) { const a = p.attributes[nm]; for (let i = 0; i < a.count; i++) for (let j = 0; j < sz; j++) arr[(o + i) * sz + j] = a.getComponent(i, j); o += a.count; } geo.setAttribute(nm, new THREE.BufferAttribute(arr, sz)); }
    parts.forEach(p => p.dispose()); root.add(new THREE.Mesh(geo, list[0].material)); for (const c of list) c.parent.remove(c); }
}
function textSprite(text, { col = '#ffffff', bg = 'rgba(15,30,80,.72)', w = 256, h = 64, font = 38, scale = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2); g.fill(); }
  g.font = '700 ' + font + 'px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(10,20,60,.8)'; g.strokeText(text, w / 2, h / 2 + 2); g.fillStyle = col; g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, depthTest: false, toneMapped: false })); s.scale.set(scale * w / h * 0.5, scale * 0.5, 1); s.renderOrder = 20; return s;
}

function makePlate(name, isMe) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, depthTest: false, toneMapped: false })); s.scale.set(3.6 * (isMe ? 0.95 : 0.8), 0.6 * (isMe ? 0.95 : 0.8), 1); s.renderOrder = 20;
  s.userData = { c, t, name, isMe, dmg: -1 }; drawPlate(s, 0); return s;
}
function drawPlate(s, dmg) {
  const u = s.userData; if (u.dmg === dmg) return; u.dmg = dmg; const g = u.c.getContext('2d'); g.clearRect(0, 0, 384, 64);
  g.font = '700 ' + (u.isMe ? 38 : 30) + 'px Fredoka, sans-serif'; const nw = g.measureText(u.name).width; const pw = dmg > 0 ? 78 : 0; const w = Math.min(380, nw + 34 + pw), x0 = (384 - w) / 2;
  g.fillStyle = u.isMe ? 'rgba(200,90,0,.88)' : 'rgba(15,30,80,.66)'; g.beginPath(); g.roundRect(x0, 6, w, 52, 26); g.fill();
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineWidth = 6; g.strokeStyle = 'rgba(10,20,60,.8)'; g.strokeText(u.name, x0 + 17, 34); g.fillStyle = u.isMe ? '#ffe36b' : '#ffffff'; g.fillText(u.name, x0 + 17, 34);
  if (dmg > 0) { const col = dmg < 40 ? '#ffffff' : dmg < 80 ? '#ffe36b' : dmg < 120 ? '#ff9a2e' : '#ff3a3a'; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(x0 + w - pw - 4, 12, pw, 40, 20); g.fill(); g.font = '700 28px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillStyle = col; g.fillText(dmg + '%', x0 + w - pw / 2 - 4, 34); }
  u.t.needsUpdate = true;
}
const emoTex = {}; function emojiTex(e) { if (emoTex[e]) return emoTex[e]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 60, 54, 0, TAU); g.fill(); g.beginPath(); g.moveTo(50, 108); g.lineTo(64, 126); g.lineTo(78, 108); g.fill(); g.font = '70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return emoTex[e] = t; }


const WARN_C = new THREE.Color(3.2, 0.42, 0.42); // >1 med vilje: teksturen er grønn, så vi trenger sterk rød for å få rødt resultat
let tufts = null; const tuftOff = []; const tuftM = new THREE.Matrix4(), tileM = new THREE.Matrix4();
function buildTufts() {
  // gresstuster og blomster som følger flisene når de faller (1 draw call)
  const parts = []; const leaf = new THREE.ConeGeometry(0.05, 0.32, 4); 
  for (let k = 0; k < 5; k++) { const q = leaf.clone(); q.translate(0, 0.16, 0); q.rotateZ((k - 2) * 0.28); q.rotateY(k * 1.3); parts.push({ geo: q, color: k % 2 ? '#2fae3a' : '#4fd04a' }); }
  for (const [x, z, c] of [[0.12, 0.05, '#ff7eb6'], [-0.1, -0.08, '#fff36b']]) { const f = new THREE.SphereGeometry(0.06, 6, 4); f.translate(x, 0.3, z); parts.push({ geo: f, color: c }); }
  const geo = mergeGeos(parts); const n = tiles.length; tufts = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), n); tufts.frustumCulled = false; scene.add(tufts);
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const t of tiles) for (let k = 0; k < 1; k++) { const a = R() * TAU, d = 0.25 + R() * 0.55; const m = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * d * HS, 0, Math.sin(a) * d * HS), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * TAU, 0)), new THREE.Vector3().setScalar(t.ring === 0 || t.kind !== 'g' ? 0 : 1.0 + R() * 0.5)); tuftOff.push(m); }
}
function buildScene() {
  scene = new THREE.Scene(); scene.fog = new THREE.Fog('#ffb6a8', 80, 230);
  skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color('#2238d8') }, hor: { value: new THREE.Color('#ff9a8a') }, bot: { value: new THREE.Color('#b48cf0') } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; gl_Position.z = gl_Position.w*0.9999; }',
    fragmentShader: 'uniform vec3 top,hor,bot; varying vec3 vW; void main(){ vec3 d = normalize(vW - cameraPosition); float h=d.y; vec3 c = h>0.0? mix(hor, top, pow(clamp(h,0.0,1.0),0.55)) : mix(hor, bot, pow(clamp(-h,0.0,1.0),0.5)); vec3 sd = normalize(vec3(0.5,0.22,-1.0)); float s = max(dot(d,sd),0.0); c += vec3(1.0,0.82,0.55)*(pow(s,400.0)*2.5+pow(s,12.0)*0.35); gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyM); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyM)); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.02).texture; pm.dispose(); scene.environmentIntensity = 0.95;
  scene.add(new THREE.HemisphereLight('#d6dcff', '#ffb070', 1.55));
  const sun = new THREE.DirectionalLight('#fff0dc', 3.1); sun.position.set(8, 20, -12); scene.add(sun);
  const fill = new THREE.DirectionalLight('#9fc0ff', 0.9); fill.position.set(-10, 8, 14); scene.add(fill);
  // skyhav under øya
  cloudM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vP; varying float vD; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vP = w.xz; vD = length(w.xz); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float t; varying vec2 vP; varying float vD; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); } float fbm(vec2 p){ float v=0.0, a=0.5; for(int k=0;k<5;k++){ v+=a*n(p); p*=2.03; a*=0.5; } return v; } void main(){ vec2 p = vP*0.055 + vec2(t*0.012, t*0.005); float c = fbm(p); float c2 = fbm(p*2.1 + vec2(3.1, t*0.008)); float d = c*0.75 + c2*0.35; float a = smoothstep(0.5, 0.6, d); float lit = smoothstep(0.52, 0.78, d + c2*0.15); vec3 col = mix(vec3(0.66,0.52,0.9), vec3(1.0,0.97,0.96), lit); col = mix(col, vec3(1.0,0.8,0.86), smoothstep(0.62,0.85,c)*0.35); float fade = 1.0 - smoothstep(150.0, 340.0, length(vP)); gl_FragColor = vec4(col, a*fade);\n#include <colorspace_fragment>\n}' });
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), cloudM); clouds.rotation.x = -Math.PI / 2; clouds.position.y = -18; clouds.renderOrder = -5; scene.add(clouds);
  // fliser: tre terrasser (strand → åser → topp) med trinn, klipper, palmer og flytende skyer (instansert)
  const topGeo = new THREE.CylinderGeometry(HS * 0.965, HS * 0.965, 0.42, 6); topGeo.translate(0, -0.21, 0);
  const gt = rep(grassTex('#5fe05a', '#2fb84a', ['#fff7a8', '#ff9ccf', '#ffffff', '#9fe8ff']), 0.5);
  topMesh = new THREE.InstancedMesh(topGeo, new THREE.MeshStandardMaterial({ map: gt, roughness: 0.85 }), tiles.length);
  const bodyGeo = mergeGeos([{ geo: (() => { const g = new THREE.CylinderGeometry(HS * 0.985, HS * 0.9, 0.28, 6); g.translate(0, -0.55, 0); return g; })(), color: '#ffd27a' }, { geo: (() => { const g = new THREE.CylinderGeometry(HS * 0.88, HS * 0.2, 2.1, 6); g.translate(0, -1.74, 0); return g; })(), color: '#e8a070' }]);
  bodyMesh = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, map: rockTex('#f6efe8', '#c9b8a8'), roughness: 0.9 }), tiles.length);
  const ringGeo = new THREE.RingGeometry(HS * 0.62, HS * 0.95, 6, 1, Math.PI / 2); ringGeo.rotateX(-Math.PI / 2); ringGeo.translate(0, 0.03, 0);
  glowMesh = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false }), tiles.length);
  const rockT = rockTex('#f1e8de', '#bba998');
  const rockTiles = tiles.filter(t => t.kind === 'cliff' || t.kind === 'step'); rockTiles.forEach((t, k) => { t.ri = k; });
  rockTopMesh = new THREE.InstancedMesh(topGeo, new THREE.MeshStandardMaterial({ map: rep(rockT, 0.7), roughness: 0.88 }), Math.max(1, rockTiles.length));
  const pilTiles = tiles.filter(t => t.h > 0 && t.kind !== 'cloud'); pilTiles.forEach((t, k) => { t.pi = k; });
  const pilGeo = new THREE.CylinderGeometry(HS * 0.995, HS * 0.995, 1, 6); pilGeo.translate(0, 0.5, 0);
  const pilMat = new THREE.MeshStandardMaterial({ map: rep(rockT, 1.0), roughness: 0.92 });
  pilMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSY = position.y * length(instanceMatrix[1].xyz);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSY;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat sb = sin(vSY*11.0 + sin(vSY*3.7)*1.3); diffuseColor.rgb *= 0.78 + 0.22*smoothstep(-0.6,0.8,sb); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.14,0.97,0.84), step(0.55, sin(vSY*4.3+1.0))); diffuseColor.rgb *= 0.72 + 0.28*smoothstep(0.0, 1.6, vSY);');
  };
  pillarMesh = new THREE.InstancedMesh(pilGeo, pilMat, Math.max(1, pilTiles.length));
  const BEACH = ['#fff0b4', '#f4ffc0', '#ffe9a8'], HILL = ['#d8ffb8', '#c8f8d0', '#e8ffd8'], TOP = ['#ffffff', '#e2ffd0', '#d4f4ff'];
  tiles.forEach((t, i) => { t.base = t.kind === 'cliff' ? '#cfc2b6' : t.kind === 'step' ? '#ffe2a8' : t.ring <= 1 ? '#fff3c0' : t.ring < HILL_R ? TOP[t.shade] : t.ring >= BEACH_R ? BEACH[t.shade] : HILL[t.shade];
    topMesh.setColorAt(i, tmpC.set(t.base)); glowMesh.setColorAt(i, tmpC.set('#ff3b2f')); if (t.ri !== undefined) rockTopMesh.setColorAt(t.ri, tmpC.set(t.base));
    if (t.pi !== undefined) pillarMesh.setColorAt(t.pi, tmpC.set(t.kind === 'cliff' ? '#bfae9a' : t.tier === 2 ? '#ffd9b8' : '#ffe6c4')); });
  // klippe-spir (1 draw call)
  const spire = (() => { const P = [], c = (geo, x, y, z, col, ry = 0) => { geo.rotateY(ry); geo.translate(x, y, z); P.push({ geo, color: col }); };
    c(new THREE.ConeGeometry(0.55, 2.3, 6), 0, 1.15, 0, '#b9a999', 0.3); c(new THREE.ConeGeometry(0.38, 1.5, 5), 0.55, 0.75, 0.3, '#a89787', 1); c(new THREE.ConeGeometry(0.34, 1.15, 5), -0.5, 0.57, -0.3, '#cdbfb0', 2); c(new THREE.DodecahedronGeometry(0.34, 0), 0.1, 0.22, 0.7, '#9c8e81'); c(new THREE.DodecahedronGeometry(0.26, 0), -0.7, 0.16, 0.4, '#b6a798'); c(new THREE.ConeGeometry(0.2, 0.45, 5), 0, 2.4, 0, '#f4f8ff', 0.3);
    return mergeGeos(P); })();
  const cliffs = tiles.filter(t => t.kind === 'cliff'); cliffs.forEach((t, k) => { t.di = k; });
  decMesh = new THREE.InstancedMesh(spire, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }), Math.max(1, cliffs.length));
  buildTufts();
  for (const m of [topMesh, rockTopMesh, bodyMesh, pillarMesh, glowMesh, decMesh]) { m.frustumCulled = false; scene.add(m); }
  // palmer (1 draw call per palme)
  const palmMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  palms.forEach((pl, k) => { const g = buildPalm(0.6 + (k % 3) * 0.05, k + 2); g.updateMatrixWorld(true); const P = [], N = [], C = [];
    g.traverse(m => { if (!m.isMesh) return; const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrixWorld); const a = q.attributes.position, b = q.attributes.normal, cc = q.attributes.color; const col = m.material.color;
      for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); N.push(b.getX(i), b.getY(i), b.getZ(i)); if (cc) C.push(cc.getX(i), cc.getY(i), cc.getZ(i)); else C.push(col.r, col.g, col.b); } q.dispose(); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const mesh = new THREE.Mesh(geo, palmMat); mesh.frustumCulled = true; mesh.userData.yaw = k * 2.1; scene.add(mesh); palmMeshes[k] = mesh; });
  // skyer (en liten fluffy mesh per flis)
  const cloudMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ffd6ee', emissiveIntensity: 0.3 });
  for (const t of tiles) { if (t.kind !== 'cloud') continue; const P = [], pc = (geo, x, y, z, sy, col) => { geo.scale(1, sy, 1); geo.translate(x, y, z); P.push({ geo, color: col }); };
    pc(new THREE.CylinderGeometry(1.12, 0.95, 0.5, 10), 0, -0.25, 0, 1, '#ffffff');
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + t.i; pc(new THREE.SphereGeometry(0.52 + (k % 2) * 0.1, 10, 7), Math.cos(a) * 0.95, -0.28, Math.sin(a) * 0.95, 0.62, k % 3 ? '#ffffff' : '#fff0f8'); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.6; pc(new THREE.SphereGeometry(0.62, 10, 7), Math.cos(a) * 0.55, -0.62, Math.sin(a) * 0.55, 0.8, '#d9c8ff'); }
    pc(new THREE.SphereGeometry(0.7, 10, 7), 0, -0.95, 0, 0.8, '#b9a4f0');
    const m = new THREE.Mesh(mergeGeos(P), cloudMat); m.frustumCulled = true; scene.add(m); cloudMeshes[t.i] = m; }
  // midtmerke
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; const g = cc.getContext('2d'); g.translate(128, 128);
  g.fillStyle = 'rgba(255,210,63,.95)'; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.fill(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 34 : 80; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill();
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  centerDisc = new THREE.Mesh(new THREE.CircleGeometry(HS * 0.78, 40), new THREE.MeshStandardMaterial({ map: ct, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })); centerDisc.rotation.x = -Math.PI / 2; scene.add(centerDisc);
  // tribuner: flytende øyer med jublende mini-boter
  const crowdPos = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.35, d = 45 + (i % 2) * 9; const x = Math.cos(a) * d, z = Math.sin(a) * d, y = -3 + (i % 3) * 2.2, rad = 4 + (i % 2) * 1.5;
    const isl = new THREE.Group(); isl.position.set(x, y, z); scene.add(isl);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.97, 0.5, 40), new THREE.MeshStandardMaterial({ map: rep(grassTex(), 2), roughness: 0.9 })); top.position.y = -0.25; isl.add(top);
    const body = new THREE.Mesh(islandBody(rad + 0.1, rad * 1.1, i + 3, '#ffc46a', '#a0502c'), new THREE.MeshStandardMaterial({ vertexColors: true, map: rockTex('#f2f2f2', '#c8c8c8'), roughness: 0.95 })); body.position.y = -0.5; isl.add(body);
    if (i % 2 === 0) { const p = buildPalm(0.85, i + 2); p.position.set(rad * 0.55, 0, -rad * 0.3); isl.add(p); }
    const flag = new THREE.Group(); flag.position.set(-rad * 0.5, 0, rad * 0.2); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), gloss('#ffffff')); pole.position.y = 1.6; flag.add(pole); const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8, 6, 1), new THREE.MeshStandardMaterial({ color: BOT_ACC[i], side: THREE.DoubleSide, roughness: 0.6 })); cloth.position.set(0.68, 2.7, 0); flag.add(cloth); isl.add(flag); isl.userData = { y, ph: i * 1.3, cloth }; flag.remove(cloth); mergeStatic(isl); isl.add(cloth); cloth.position.set(-rad * 0.5 + 0.68, 2.7, rad * 0.2);
    for (let k = 0; k < 11; k++) { const aa = k / 11 * TAU, rr = rad * (0.35 + (k % 3) * 0.18); crowdPos.push([x + Math.cos(aa) * rr, y, z + Math.sin(aa) * rr, k + i * 11]); }
    V.islands = V.islands || []; V.islands.push(isl);
  }
  const fanGeo = mergeGeos([{ geo: (() => { const q = new THREE.CapsuleGeometry(0.3, 0.35, 4, 10); q.translate(0, 0.5, 0); return q; })(), color: '#ffffff' }, { geo: (() => { const q = new THREE.SphereGeometry(0.34, 16, 12); q.scale(1.1, 0.92, 1); q.translate(0, 1.2, 0); return q; })(), color: '#ffffff' }, { geo: (() => { const q = new THREE.SphereGeometry(0.3, 16, 10, Math.PI / 2 - 1, 2, 0.8, 1.2); q.scale(1.12, 0.94, 1.05); q.translate(0, 1.2, 0.02); return q; })(), color: '#0a1430' }]);
  crowd = new THREE.InstancedMesh(fanGeo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1 }), crowdPos.length); crowd.frustumCulled = false;
  crowdPos.forEach((p, i) => { crowdBase.push(p); tmpC.set(BOT_ACC[i % BOT_ACC.length]).lerp(new THREE.Color('#ffffff'), 0.25); crowd.setColorAt(i, tmpC); }); scene.add(crowd);
  // blob-skygger (1 draw call)
  const bc = document.createElement('canvas'); bc.width = bc.height = 64; const bg = bc.getContext('2d'); const rg = bg.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(20,20,50,.55)'); rg.addColorStop(0.6, 'rgba(20,20,50,.3)'); rg.addColorStop(1, 'rgba(20,20,50,0)'); bg.fillStyle = rg; bg.fillRect(0, 0, 64, 64);
  const bgeo = new THREE.PlaneGeometry(1, 1); bgeo.rotateX(-Math.PI / 2); blobs = new THREE.InstancedMesh(bgeo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 40); blobs.frustumCulled = false; blobs.renderOrder = 2; scene.add(blobs);
  // mål-sikte og "deg"-ring
  reticle = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 40), new THREE.MeshBasicMaterial({ color: '#ff4f6a', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); reticle.rotation.x = -Math.PI / 2; reticle.visible = false; reticle.renderOrder = 3; scene.add(reticle);
  for (let k = 0; k < 4; k++) { const tri = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 3), reticle.material); tri.rotation.set(Math.PI / 2, 0, k * Math.PI / 2 + Math.PI); tri.position.set(Math.cos(k * Math.PI / 2) * 1.0, Math.sin(k * Math.PI / 2) * 1.0, 0); reticle.add(tri); }
  { const swGeo = new THREE.RingGeometry(0.8, 1, 44); swGeo.rotateX(-Math.PI / 2); for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(swGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 3; scene.add(m); shocks.push({ m, t: 9, life: 0.5, size: 3 }); } }
  meRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 36), new THREE.MeshBasicMaterial({ color: '#ffe36b', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); meRing.rotation.x = -Math.PI / 2; meRing.renderOrder = 3; scene.add(meRing);
  // partikler
  const geo = new THREE.BufferGeometry(); pPos = new Float32Array(PN * 3); pVel = new Float32Array(PN * 3); pCol = new Float32Array(PN * 3); pLife = new Float32Array(PN); pMax = new Float32Array(PN); pSize = new Float32Array(PN); pAlpha = new Float32Array(PN); pGrav = new Float32Array(PN);
  geo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(pCol, 3)); geo.setAttribute('size', new THREE.BufferAttribute(pSize, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(pAlpha, 1));
  const pm2 = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: spriteTex() }, sc: { value: innerHeight * 0.5 } },
    vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float sc; void main(){ vC=color; vA=alpha; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = size*sc/-mv.z; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC*1.4, t.a*vA); }' });
  pts = new THREE.Points(geo, pm2); pts.frustumCulled = false; scene.add(pts); fx = createFX(scene);
  for (const w of POP_WORDS) { const s = textSprite(w, { col: '#ffe36b', bg: null, font: 52, scale: 1.4 }); s.visible = false; scene.add(s); popups.push({ s, t: 0 }); }
  camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 900);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); pm2.uniforms.sc.value = innerHeight * 0.5; });
  built = true;
}
let fx = null; export const arenaFx = () => fx; const fxScale = () => innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 1.75);
let shockI = 0; function shock(x, y, z, size, color, life = 0.5) { const sh = shocks[shockI++ % shocks.length]; sh.t = 0; sh.life = life; sh.size = size; sh.m.position.set(x, y, z); sh.m.material.color.set(color); sh.m.visible = true; }
export function emit(x, y, z, o = {}) {
  const n = o.n || 12, cols = [].concat(o.color || '#ffffff');
  for (let k = 0; k < n; k++) { const i = pIdx = (pIdx + 1) % PN; const a = Math.random() * TAU, u = Math.random() * 2 - 1, sp = (o.speed || 3) * (0.4 + Math.random() * 0.6), s = Math.sqrt(1 - u * u);
    pPos[i * 3] = x + (Math.random() - 0.5) * (o.spread || 0); pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z + (Math.random() - 0.5) * (o.spread || 0);
    pVel[i * 3] = Math.cos(a) * s * sp; pVel[i * 3 + 1] = u * sp * (o.flat ? 0.2 : 1) + (o.up || 0); pVel[i * 3 + 2] = Math.sin(a) * s * sp;
    tmpC.set(cols[k % cols.length]); pCol[i * 3] = tmpC.r; pCol[i * 3 + 1] = tmpC.g; pCol[i * 3 + 2] = tmpC.b; pMax[i] = pLife[i] = (o.life || 0.8) * (0.6 + Math.random() * 0.5); pSize[i] = (o.size || 0.35) * (0.6 + Math.random() * 0.6); pGrav[i] = o.grav ?? 4; }
}
function updParticles(dt) {
  for (let i = 0; i < PN; i++) { if (pLife[i] <= 0) { pAlpha[i] = 0; continue; } pLife[i] -= dt; pVel[i * 3 + 1] -= pGrav[i] * dt; const dr = Math.exp(-dt * 1.5); pVel[i * 3] *= dr; pVel[i * 3 + 2] *= dr; for (let j = 0; j < 3; j++) pPos[i * 3 + j] += pVel[i * 3 + j] * dt; pAlpha[i] = Math.max(0, pLife[i] / pMax[i]); }
  const g = pts.geometry; g.attributes.position.needsUpdate = g.attributes.alpha.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true;
}
let popI = 0; function popWord(x, y, z, w) { const p = popups[(w === undefined ? popI++ : w) % popups.length]; p.t = 0.9; p.s.visible = true; p.s.position.set(x, y + 1.2, z); p.s.material.rotation = (Math.random() - 0.5) * 0.4; }

// ---------- Robot-visninger ----------
let myId = 0, cur = null, netSend = null, simAcc = 0, sendAcc = 0, inAcc = 0, snaps = [], clk = 0, lastEvI = 0, endAt = 0, endFired = false, specId = -1, specT = 0;
const myIn = { mx: 0, mz: 0, j: false, a: 0, d: 0, e: 0, ek: 0 }; let prevAct = false, prevDash = false, prevEmo = false;
export const ctl = { dash: false, emote: false, emoteK: 0 };
const shieldMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform float t; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(normalize(vN), normalize(vV))), 2.2); float h = 0.5+0.5*sin(t*6.0 + vN.y*8.0); vec3 c = mix(vec3(0.25,0.9,1.0), vec3(0.8,1.0,1.0), h); gl_FragColor = vec4(c*(0.12+f*1.3), 0.2+f*0.8); }' });
function makeRV(p) {
  const isMe = p.id === myId; const e = p.eq || {};
  const bot = makeBot({ accent: e.acc || '#1597c9', eye: e.eye || '#5ff4ff' });
  if (e.accent || e.visor) applyCostume(bot, { hat: e.hat || 'ingen', visor: e.visor || 'cyan', jet: e.jet || 'blaa', accent: e.accent || 'kobolt' });
  else if (e.hat && e.hat !== 'ingen') bot.hatSlot.add(makeHat(e.hat));
  slimBot(bot);
  scene.add(bot.root);
  const plate = makePlate(isMe ? tr('DU') : tr(p.name), isMe); scene.add(plate);
  const emo = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(EMO[0]), depthWrite: false, depthTest: false, toneMapped: false })); emo.visible = false; emo.renderOrder = 21; scene.add(emo);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 18), shieldMat); shield.visible = false; shield.renderOrder = 4; scene.add(shield);
  return { id: p.id, p, isMe, bot, plate, emo, shield, x: 0, y: 0, z: 0, yaw: 0, sp: 0, walkPh: Math.random() * 6, st: null, emoK: -1, emoT: 0, crown: false, prevAlive: true };
}
function disposeRV(v) {
  for (const o of [v.bot.root, v.plate, v.emo, v.shield]) scene.remove(o);
  v.bot.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== shieldMat && o.material !== botLit && o.material !== botGlow) [].concat(o.material).forEach(m => { if (m.map && m.map.isCanvasTexture) m.map.dispose(); m.dispose(); }); });
  v.plate.userData.t.dispose(); v.plate.material.dispose(); v.emo.material.dispose();
}
function stateOfSim(r) { return { x: r.x, y: r.y, z: r.z, yaw: r.yaw, f: (r.alive ? 1 : 0) | (r.grounded ? 2 : 0) | (r.stun > 0 ? 4 : 0) | (r.punchT > 0 ? 8 : 0) | (r.shieldT > 0 ? 16 : 0) | (r.mega > 0 ? 32 : 0) | (r.dashT > 0 ? 64 : 0) | (r.emoteT > 0 ? 128 : 0) | (r.held >= 0 ? 256 : 0) | (r.hovering ? 512 : 0), emote: r.emote, dashN: r.dashN, kos: r.kos, place: r.place, hits: Math.round(r.dmg), landed: r.landed, pows: r.pows, megaKo: r.megaKo, outT: r.outT }; }
function animRV(v, st, dt) {
  const b = v.bot, body = b.body, [la, ra] = b.arms, [ll, rl] = b.legs, t = V.t;
  const px = v.x, pz = v.z; v.x = st.x; if ((st.f & 2) && Math.abs(st.y - v.y) < 1.0) v.y += (st.y - v.y) * Math.min(1, dt * 18); else v.y = st.y; v.z = st.z; const isp = Math.hypot(v.x - px, v.z - pz) / Math.max(dt, 1e-3); v.sp += (Math.min(isp, 20) - v.sp) * Math.min(1, dt * 12);
  v.yaw += angD(v.yaw, st.yaw) * Math.min(1, dt * 16); v.st = st;
  if (fx && v.p.eq && v.p.eq.trail && v.p.eq.trail !== 'ingen' && (st.f & 1) && v.y > -3 && cur && cur.phase !== 'end') fx.trail(v.id, v.p.eq.trail, v.x, v.y, v.z, (v.x - px) / Math.max(dt, 1e-3), (v.z - pz) / Math.max(dt, 1e-3), dt, V.t);
  const alive = st.f & 1, gr = st.f & 2, stun = st.f & 4, punch = st.f & 8, dashing = st.f & 64, emoting = st.f & 128, holding = st.f & 256;
  b.root.position.set(v.x, v.y, v.z); b.root.rotation.y = v.yaw; b.root.visible = v.y > -16;
  body.rotation.set(0, 0, 0); body.position.set(0, 0, 0); b.headG.rotation.set(0, 0, 0); b.jetBeams.forEach(g => g.visible = !!dashing || !!(st.f & 512));
  let eye = 'normal';
  if (!alive) { body.rotation.x = t * 7; la.rotation.set(0, 0, -2.6 + Math.sin(t * 20) * 0.5); ra.rotation.set(0, 0, 2.6 - Math.sin(t * 20) * 0.5); ll.rotation.set(0.6, 0, 0); rl.rotation.set(-0.6, 0, 0); eye = 'wide'; }
  else if (stun) { body.rotation.z = Math.sin(t * 26) * 0.45; body.rotation.x = -0.45; la.rotation.set(0, 0, -2.2 + Math.sin(t * 30) * 0.6); ra.rotation.set(0, 0, 2.2 - Math.sin(t * 30) * 0.6); ll.rotation.set(-0.5, 0, 0); rl.rotation.set(0.4, 0, 0); eye = 'hurt'; }
  else if (dashing) { body.rotation.x = 0.75; la.rotation.set(1.2, 0, -0.5); ra.rotation.set(1.2, 0, 0.5); ll.rotation.set(0.6, 0, 0); rl.rotation.set(0.6, 0, 0); eye = 'determined'; }
  else if (emoting && v.sp < 1.5) { body.rotation.y = Math.sin(t * 10) * 0.6 + (cur && cur.winner === v.id ? t * 4 : 0); body.position.y = Math.abs(Math.sin(t * 12)) * 0.25; la.rotation.set(0, 0, -2.6 + Math.sin(t * 16) * 0.4); ra.rotation.set(0, 0, 2.6 - Math.sin(t * 16) * 0.4); ll.rotation.x = Math.sin(t * 12) * 0.4; rl.rotation.x = -Math.sin(t * 12) * 0.4; eye = 'happy'; }
  else if (!gr) { if (v.y > -0.3) { ll.rotation.set(-0.9, 0, 0); rl.rotation.set(0.35, 0, 0); la.rotation.set(-2.4, 0, -0.3); ra.rotation.set(0.6, 0, 0.5); } else { const f = Math.sin(t * 18) * 0.2; ll.rotation.set(-0.3 + f, 0, 0); rl.rotation.set(0.2 - f, 0, 0); la.rotation.set(-1.2, 0, -1.3 + f); ra.rotation.set(-1.2, 0, 1.3 - f); eye = 'wide'; } }
  else if (v.sp > 0.6) { v.walkPh += dt * (6 + v.sp * 1.4); const s = Math.sin(v.walkPh), amp = Math.min(1.1, 0.5 + v.sp * 0.08); body.position.y = Math.abs(Math.cos(v.walkPh)) * 0.07; ll.rotation.set(s * 0.9 * amp, 0, 0); rl.rotation.set(-s * 0.9 * amp, 0, 0); la.rotation.set(-s * amp, 0, -0.35); ra.rotation.set(s * amp, 0, 0.35); body.rotation.x = 0.12 + v.sp * 0.02; body.rotation.z = Math.cos(v.walkPh) * 0.05;
    if (Math.sin(v.walkPh) * Math.sin(v.walkPh - dt * 12) < 0 && v.sp > 4) emit(v.x, v.y + 0.08, v.z, { n: 2, color: ['#ffffff', '#fff3d0'], speed: 1.0, flat: true, size: 0.3, life: 0.45, grav: -0.6 }); }
  else { body.position.y = Math.sin(t * 2.4 + v.id) * 0.025; ll.rotation.set(0, 0, 0); rl.rotation.set(0, 0, 0); la.rotation.set(0, 0, -0.32); ra.rotation.set(0, 0, 0.32); }
  if (holding && alive && !stun) { la.rotation.set(0, 0, -2.85); ra.rotation.set(0, 0, 2.85); eye = 'determined'; }
  if (punch && alive && !stun && !holding) { la.rotation.set(-1.7, 0, -0.15); ra.rotation.set(-1.7, 0, 0.15); body.rotation.x = 0.25; }
  if (alive && cur && cur.phase === 'end' && cur.winner === v.id) eye = 'happy';
  b.blinkT -= dt; if (b.blinkT < 0) { if (b.blinkT < -0.12) b.blinkT = 2 + Math.random() * 3; else if (eye === 'normal') eye = 'blink'; }
  b.setEye(eye);
  b.antenna.rotation.x = -Math.min(0.5, v.sp * 0.05) + Math.sin(t * 3 + v.id) * 0.05;
  drawPlate(v.plate, st.hits || 0); v.plate.position.set(v.x, v.y + 2.25, v.z); v.plate.visible = !!alive && v.y > -3 && !(cur && cur.phase === 'end' && cur.winner === v.id);
  v.shield.visible = !!(st.f & 16) && !!alive; if (v.shield.visible) { v.shield.position.set(v.x, v.y + 0.78, v.z); v.shield.scale.setScalar(1 + Math.sin(t * 5) * 0.04); }
  if ((st.f & 32) && alive && Math.random() < dt * 25) emit(v.x + (Math.random() - 0.5) * 0.8, v.y + 0.2, v.z + (Math.random() - 0.5) * 0.8, { n: 1, color: ['#ff7a1a', '#ffd23f'], speed: 0.6, up: 2.2, size: 0.4, life: 0.6, grav: -1 });
  if (emoting && (alive || (cur && cur.phase === 'end'))) { if (v.emoK !== st.emote) { v.emoK = st.emote; v.emo.material.map = emojiTex(EMO[st.emote] || EMO[0]); v.emo.material.needsUpdate = true; v.emoT = 0; } v.emoT += dt; v.emo.visible = true; const k = Math.min(1, v.emoT * 6); v.emo.scale.setScalar(0.95 * (k + Math.sin(Math.min(1, v.emoT * 3) * Math.PI) * 0.25)); v.emo.position.set(v.x, v.y + 2.95 + Math.sin(t * 4) * 0.08, v.z); }
  else { v.emo.visible = false; v.emoK = -1; }
}
function crownOn(v) {
  if (v.crown) return; v.crown = true; const hs = v.bot.hatSlot; while (hs.children.length) hs.remove(hs.children[0]); const c = makeHat('krone'); c.scale.setScalar(1.3); hs.add(c);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: '#ffd23f', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })); halo.scale.setScalar(1.6); halo.position.y = 0.25; hs.add(halo);
}
// ---------- Gjenstander og power-ups ----------
const OBJ_COL = { coconut: ['#c98a4a', '#ffffff'], beach: ['#ff3b5c', '#ffd21f', '#1e8bff'], crate: ['#d8a060', '#ffe36b'], snowball: ['#ffffff', '#bfefff'], gumdrop: ['#ff3a6a', '#7cff6b'], boulder: ['#c8b9a8', '#ffffff'], block: ['#ff4f6a', '#3fd0ff', '#ffd23f'], plasma: ['#ff4fd8', '#ffffff'], tnt: ['#ff3a1a', '#ffd23f'] };
function syncObjs(list, dt) {
  const seen = new Set();
  for (const o of list) {
    seen.add(o.id); let v = V.objs.get(o.id);
    if (!v) { const g = throwMesh(o.kind); g.traverse(m => { if (m.isMesh) m.castShadow = false; }); scene.add(g); v = { g, kind: o.kind, sc: 1, rx: Math.random() * 6, ry: Math.random() * 6 }; V.objs.set(o.id, v); }
    const g = v.g; v.st = o.st; v.x = o.x; v.y = o.y; v.z = o.z;
    if (o.st === 1) { const h = V.bots.get(o.holder); if (h) { g.position.set(h.x, h.y + 1.8 + Math.sin(V.t * 6) * 0.04, h.z); v.x = h.x; v.y = h.y + 1.8; v.z = h.z; } else g.position.set(o.x, o.y, o.z); g.rotation.y += dt * 1.5; }
    else { g.position.set(o.x, o.y, o.z); if (o.st === 2) { v.rx += dt * 14; v.ry += dt * 9; g.rotation.set(v.rx, v.ry, 0); emit(o.x, o.y, o.z, { n: o.mega ? 3 : 1, color: OBJ_COL[v.kind] || '#ffffff', speed: 0.4, size: o.mega ? 0.8 : 0.42, life: 0.35, grav: 0 }); } }
    const ts = o.mega ? 2.3 : 1; v.sc += (ts - v.sc) * Math.min(1, dt * 10); g.scale.setScalar(v.sc);
    if (g.userData.glint) g.userData.glint.material.opacity = 0.35 + Math.sin(V.t * 4 + o.id) * 0.2;
  }
  for (const [id, v] of V.objs) if (!seen.has(id)) { scene.remove(v.g); if (v.y > -3) emit(v.x, v.y, v.z, { n: 14, color: OBJ_COL[v.kind] || '#ffffff', speed: 4, size: 0.4, life: 0.5 }); V.objs.delete(id); }
}
const POW_STYLE = { mega: ['#ff7a1a', '💥'], shield: ['#40e8ff', '🛡️'], dash: ['#7cff6b', '💨'] };
function syncPows(list) {
  const seen = new Set();
  for (const p of list) { seen.add(p.id); let v = V.pows.get(p.id);
    if (!v) { const [c, ic] = POW_STYLE[p.type]; const g = new THREE.Group(); const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 3), new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 })); g.add(orb);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); ring.rotation.x = Math.PI / 2; g.add(ring);
      const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(ic), depthWrite: false, toneMapped: false })); icon.scale.setScalar(0.75); icon.position.y = 0.95; g.add(icon);
      g.userData = { orb, ring, icon }; scene.add(g); v = { g, type: p.type }; V.pows.set(p.id, v); emit(p.x, 1, p.z, { n: 20, color: [c, '#ffffff'], speed: 3, size: 0.5, life: 0.7 }); }
    v.g.position.set(p.x, (p.y || 0) + 0.95 + Math.sin(V.t * 3 + p.id) * 0.15, p.z); v.g.userData.ring.rotation.z = V.t * 2; v.g.userData.orb.rotation.y = V.t; }
  for (const [id, v] of V.pows) if (!seen.has(id)) { scene.remove(v.g); v.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); V.pows.delete(id); }
}
// ---------- Fliser ----------
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function updTiles(t, dt) {
  const cdx = tiles.findIndex(q => q.ring === 0);
  for (const ti of tiles) {
    let y = 0, s = 1, rx = 0, rz = 0, glow = 0;
    if (t > ti.warn) { const k = Math.min(1, (t - ti.warn) / (ti.drop - ti.warn)); y += Math.sin(t * 47 + ti.i * 3.1) * 0.035 * k; rx = Math.sin(t * 39 + ti.i) * 0.02 * k; glow = (0.55 + 0.45 * Math.sin(t * (7 + k * 14))) * (0.5 + k * 0.5); }
    if (t > ti.drop) { const d = t - ti.drop; y = -0.5 * 15 * d * d - d * 0.8; rx = d * 0.5 * (ti.i % 2 ? 1 : -1); rz = d * 0.35 * (ti.i % 3 ? 1 : -1); glow = 0; if (d > 4) s = 0; }
    const cloud = ti.kind === 'cloud', rock = ti.ri !== undefined, hy = y + ti.h;
    dummy.position.set(ti.x, hy, ti.z); dummy.rotation.set(rx, 0, rz); dummy.scale.setScalar(s); dummy.updateMatrix(); const M = dummy.matrix;
    topMesh.setMatrixAt(ti.i, cloud || rock ? ZERO : M); if (rock) rockTopMesh.setMatrixAt(ti.ri, M);
    if (cloud) bodyMesh.setMatrixAt(ti.i, ZERO); else { dummy.position.set(ti.x, y, ti.z); dummy.updateMatrix(); bodyMesh.setMatrixAt(ti.i, dummy.matrix); }
    if (ti.pi !== undefined) { dummy.position.set(ti.x, y - 0.4, ti.z); dummy.scale.set(s, Math.max(0.001, ti.h * s), s); dummy.updateMatrix(); pillarMesh.setMatrixAt(ti.pi, dummy.matrix); dummy.scale.setScalar(s); }
    if (ti.di !== undefined) { dummy.position.set(ti.x, hy, ti.z); dummy.scale.setScalar(s * (ti.low ? 0.5 : 0.85)); dummy.updateMatrix(); decMesh.setMatrixAt(ti.di, dummy.matrix); dummy.scale.setScalar(s); }
    if (ti.palmI !== undefined) { const pm = palmMeshes[ti.palmI]; pm.position.set(ti.x, hy, ti.z); pm.rotation.set(rx + Math.sin(V.t * 1.3 + ti.palmI) * 0.018, pm.userData.yaw, rz + Math.cos(V.t * 1.1 + ti.palmI * 2) * 0.024); pm.scale.setScalar(s); pm.visible = s > 0; }
    if (cloud) { const cm = cloudMeshes[ti.i]; cm.position.set(ti.x, hy, ti.z); cm.rotation.set(rx, 0, rz); cm.scale.setScalar(s); cm.visible = s > 0; if (s > 0 && t < ti.drop && Math.random() < dt * 1.2 && nearCam(ti.x, ti.z)) emit(ti.x + (Math.random() - 0.5) * 2, hy + 0.2, ti.z + (Math.random() - 0.5) * 2, { n: 1, color: ['#ffffff', '#ffd6ee', '#d9c8ff'], speed: 0.4, up: 0.9, size: 0.35, life: 1.0, grav: -0.2 }); }
    if (tufts) tufts.setMatrixAt(ti.i, tuftM.multiplyMatrices(M, tuftOff[ti.i]));
    if (ti.i === cdx) { centerDisc.position.set(ti.x, hy + 0.012, ti.z); centerDisc.rotation.set(-Math.PI / 2 + rx, 0, rz); centerDisc.visible = s > 0; }
    dummy.scale.setScalar(glow > 0 ? s : 0); dummy.position.set(ti.x, hy, ti.z); dummy.updateMatrix(); glowMesh.setMatrixAt(ti.i, dummy.matrix);
    const tm = rock ? rockTopMesh : topMesh, tix = rock ? ti.ri : ti.i;
    if (glow > 0) { glowMesh.setColorAt(ti.i, tmpC.setRGB(1.0, 0.16 + 0.5 * (1 - glow), 0.12)); tm.setColorAt(tix, tmpC.set(ti.base).lerp(WARN_C, 0.45 + glow * 0.45)); ti.tinted = true; } else if (ti.tinted && t < ti.warn) { tm.setColorAt(tix, tmpC.set(ti.base)); ti.tinted = false; }
  }
  for (const m of [topMesh, rockTopMesh, bodyMesh, pillarMesh, glowMesh, decMesh]) m.instanceMatrix.needsUpdate = true;
  for (const m of [glowMesh, topMesh, rockTopMesh]) if (m.instanceColor) m.instanceColor.needsUpdate = true; if (tufts) tufts.instanceMatrix.needsUpdate = true;
}
let cheer = 0;
function updCrowd(dt) {
  cheer = Math.max(0, cheer - dt * 0.5);
  crowdBase.forEach((p, i) => { const h = Math.abs(Math.sin(V.t * (4 + cheer * 4) + p[3] * 1.7)) * (0.08 + cheer * 0.35); dummy.position.set(p[0], p[1] + h, p[2]); dummy.rotation.set(0, Math.atan2(-p[0], -p[2]), 0); dummy.scale.setScalar(1); dummy.updateMatrix(); crowd.setMatrixAt(i, dummy.matrix); });
  crowd.instanceMatrix.needsUpdate = true;
  if (V.islands) for (const isl of V.islands) { isl.position.y = isl.userData.y + Math.sin(V.t * 0.6 + isl.userData.ph) * 0.4; isl.userData.cloth.rotation.y = Math.sin(V.t * 3 + isl.userData.ph) * 0.25; }
}
function updBlobs(t) {
  let n = 0; const put = (x, y, z, s) => { if (n >= 40) return; dummy.position.set(x, y + 0.02, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); blobs.setMatrixAt(n++, dummy.matrix); };
  for (const v of V.bots.values()) { if (!v.st || !(v.st.f & 1)) continue; const g = groundAt(v.x, v.z, t); if (g === null || v.y < g - 0.5) continue; put(v.x, g, v.z, 1.25 * Math.max(0.35, 1 - (v.y - g) / 6)); }
  for (const v of V.objs.values()) { if (v.st === 1) continue; const g = groundAt(v.x, v.z, t); if (g === null || v.y < g - 0.3) continue; put(v.x, g, v.z, 0.8 * Math.max(0.3, 1 - (v.y - g) / 8)); }
  for (let i = n; i < 40; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); blobs.setMatrixAt(i, dummy.matrix); }
  blobs.instanceMatrix.needsUpdate = true;
}

// ---------- Hendelser → effekter ----------
function nearCam(x, z) { return Math.hypot(x - V.camL.x, z - V.camL.z) < 15; }
function onEv(e) {
  const rv = e.r !== undefined ? V.bots.get(e.r) : null; const me = e.r === myId, mine = e.by === myId;
  switch (e.k) {
    case 'go': sfx.ring(); cheer = 1; break;
    case 'throw': if (rv && (me || nearCam(rv.x, rv.z))) sfx.toss(); if (e.mega && rv) { emit(rv.x, rv.y + 1.8, rv.z, { n: 24, color: ['#ff7a1a', '#ffd23f', '#ffffff'], speed: 5, size: 0.6, life: 0.6 }); } break;
    case 'hit': shock(e.x, e.y - 0.3, e.z, e.why === 'mega' ? 5.5 : e.why === 'shove' ? 2.6 : 3.4, e.why === 'mega' ? '#ff9a2e' : '#fff3c0', e.why === 'mega' ? 0.55 : 0.4); emit(e.x, e.y, e.z, { n: e.why === 'mega' ? 46 : 26, color: ['#ffffff', '#ffe36b', '#ff9a2e'], speed: e.why === 'mega' ? 8 : 5, size: 0.55, life: 0.6 }); popWord(e.x, e.y, e.z, e.why === 'mega' ? 3 : e.why === 'shove' ? 2 : undefined);
      if (me) { V.shake = Math.max(V.shake, 0.5); buzz(60); sfx.hurt(); } else if (mine) { sfx.crunch(); buzz(25); } else if (nearCam(e.x, e.z)) sfx.bonk(); cheer = Math.min(1, cheer + 0.25); break;
    case 'shield': emit(e.x, e.y, e.z, { n: 30, color: ['#40e8ff', '#ffffff'], speed: 6, size: 0.5, life: 0.6 }); sfx.shatter(); break;
    case 'boom': shock(e.x, e.y + 0.1, e.z, 8, '#ffb347', 0.6); shock(e.x, e.y + 0.1, e.z, 5, '#ff5a2a', 0.45); emit(e.x, e.y + 0.4, e.z, { n: 70, color: ['#ff7a1a', '#ffd23f', '#ff3a1a', '#ffffff'], speed: 9, size: 0.9, life: 0.8, grav: 2 }); { const d = Math.hypot(e.x - V.camL.x, e.z - V.camL.z); V.shake = Math.max(V.shake, Math.max(0, 0.9 - d * 0.05)); } sfx.boom(); popWord(e.x, e.y + 0.6, e.z, 1); break;
    case 'shove': if (rv && (me || nearCam(rv.x, rv.z))) sfx.punch(); break;
    case 'dash': if (rv) { emit(rv.x, rv.y + 0.6, rv.z, { n: 18, color: ['#7cff6b', '#ffffff'], speed: 3, size: 0.45, life: 0.45 }); if (me || nearCam(rv.x, rv.z)) sfx.zip(); } break;
    case 'pick': if (me) { sfx.grab(); buzz(12); } break;
    case 'pow': if (me) { sfx.buy(); buzz(30); } else if (rv && nearCam(rv.x, rv.z)) sfx.chime(); if (rv) emit(rv.x, rv.y + 1, rv.z, { n: 26, color: [POW_STYLE[e.type][0], '#ffffff'], speed: 4, size: 0.5, life: 0.7 }); break;
    case 'powspawn': sfx.ring(); break;
    case 'drop': emit(e.x, 6, e.z, { n: 10, color: ['#ffffff', '#ffe36b'], speed: 1.5, size: 0.5, life: 0.7, grav: 0 }); break;
    case 'ko': emit(e.x, -4.5, e.z, { n: 50, color: ['#ffe36b', '#ffffff', '#ff7eb6', '#7ee8ff'], speed: 7, size: 0.7, life: 1.0, up: 5, grav: 4 }); sfx.splash(); if (mine) { sfx.rescue(); buzz([30, 40, 30]); } if (me) { sfx.hurt(); buzz(200); } cheer = 1; break;
    case 'win': sfx.fanfare(); cheer = 1; if (rv && fx) fx.win((rv.p.eq && rv.p.eq.win) || 'konfetti', rv.x, rv.y, rv.z); break;
    case 'warn': sfx.crumble(); V.shake = Math.max(V.shake, 0.18); break;
    case 'emote': if (rv && (me || nearCam(rv.x, rv.z))) sfx.toy(e.e || 0); break;
    case 'land': if (me) sfx.thud(); if (e.x !== undefined && nearCam(e.x, e.z)) { emit(e.x, e.y + 0.1, e.z, { n: 9, color: ['#ffffff', '#fff3d0'], speed: 2.4, flat: true, size: 0.45, life: 0.5, grav: -0.3 }); shock(e.x, e.y + 0.06, e.z, 2.2, '#ffffff', 0.35); } break;
    case 'jump': if (e.x !== undefined && nearCam(e.x, e.z)) emit(e.x, e.y + 0.1, e.z, { n: 5, color: ['#ffffff', '#fff3d0'], speed: 1.6, flat: true, size: 0.4, life: 0.45, grav: -0.3 }); break;
    case 'thud': if (nearCam(e.x, e.z)) sfx.thud(); break;
  }
  hooks.event && hooks.event(e, nameOf(e.r), nameOf(e.by));
}
export function nameOf(id) { if (id === undefined || id < 0 || !cur) return ''; if (id === myId) return tr('Du'); const p = cur.roster.find(q => q.id === id); return p ? tr(p.name) : '?'; }
// ---------- Kamera ----------
function updCamera(dt, t) {
  const me = V.bots.get(myId); let tx = 0, tz = 0, ty = 0; const pos = new THREE.Vector3(), look = new THREE.Vector3();
  const w = cur.phase === 'end' ? V.bots.get(cur.winner) : null;
  if (w && w.y > -3) { const a = V.t * 0.35; pos.set(w.x + Math.sin(a) * 5.2, w.y + 2.4, w.z + Math.cos(a) * 5.2); look.set(w.x, w.y + 1.0, w.z); }
  else {
    let f = me && me.st && ((me.st.f & 1) || me.y > -6) ? me : null;
    if (!f) { specT -= dt; let sv = V.bots.get(specId); if (!sv || !sv.st || !(sv.st.f & 1) || specT < 0) { specT = 4; let best = null; for (const v of V.bots.values()) if (v.st && (v.st.f & 1) && (!best || v.st.kos > best.st.kos)) best = v; specId = best ? best.id : -1; sv = best; } f = sv; }
    if (f) { tx = f.x * 0.78; tz = f.z * 0.78; ty = Math.max(-2, f.y) * 0.62; }
    const portrait = camera.aspect < 1; let H = portrait ? 15.5 : 10.4, D = portrait ? 13.5 : 8.8;
    if (t < 0) { const k = Math.max(0, Math.min(1, -t / COUNT)); H += k * 9; D += k * 7; }
    pos.set(tx, H + ty, tz + D); look.set(tx, ty, tz - 0.6);
  }
  const k = 1 - Math.exp(-dt * (cur.phase === 'end' ? 2.5 : 4)); V.camP.lerp(pos, k); V.camL.lerp(look, k);
  V.shake = Math.max(0, V.shake - dt * 1.6); const s = V.shake * V.shake * 0.6;
  camera.position.set(V.camP.x + (Math.random() - 0.5) * s, V.camP.y + (Math.random() - 0.5) * s, V.camP.z + (Math.random() - 0.5) * s); camera.lookAt(V.camL);
}
function viewTarget(me) {
  let best = null, bs = 1e9; for (const v of V.bots.values()) { if (v === me || !v.st || !(v.st.f & 1)) continue; const dx = v.x - me.x, dz = v.z - me.z, d = Math.hypot(dx, dz); if (d > 15) continue; const da = Math.abs(angD(me.yaw, Math.atan2(dx, dz))); if (da > 1.3) continue; const sc = d + da * 5; if (sc < bs) { bs = sc; best = v; } }
  return best;
}
// ---------- Styring ----------
function newAI(sk) { return { sk, nextT: 0, tgt: -1, holdT: 0, goal: null, wob: Math.random() * TAU, shoveT: 0 }; }
export function initArena(r, h) { renderer = r; hooks = h; }
export function arenaStart(o) {
  if (!built) buildScene();
  clearMatch(); myId = o.myId; netSend = o.send || null; simAcc = 0; sendAcc = 0; inAcc = 0; endAt = 0; endFired = false; specId = -1; lastEvI = 0; snaps = []; clk = -COUNT;
  Object.assign(myIn, { mx: 0, mz: 0, j: false, a: 0, d: 0, e: 0, ek: 0 }); prevAct = true; prevDash = false; prevEmo = false; ctl.dash = false; ctl.emote = false;
  cur = { mode: o.mode, myId, roster: o.roster, phase: 'count', t: -COUNT, winner: -1, alive: o.roster.length, total: o.roster.length, auto: !!o.auto, room: o.room || '', diff: o.diff === undefined ? 2 : o.diff };
  const init = newSim(o.roster, o.seed || 1, o.diff === undefined ? 2 : o.diff);
  if (o.mode !== 'client') { sim = init; if (o.seed === undefined) sim.R = mulberry((Math.random() * 1e9) | 0); if (o.auto) { const me = sim.robots.find(r => r.id === myId); if (me) me.ai = newAI(makeSkill(0.7, Math.random, cur.diff)); } }
  for (const p of o.roster) { const v = makeRV(p); V.bots.set(p.id, v); const r = init.robots.find(q => q.id === p.id); v.x = r.x; v.y = 0; v.z = r.z; v.yaw = r.yaw; animRV(v, stateOfSim(r), 1 / 60); }
  V.camP.set(0, 44, 42); V.camL.set(0, 0, 0); V.shake = 0;
  startMusic('arena');
}
function clearMatch() { if (!built) return; for (const v of V.bots.values()) disposeRV(v); V.bots.clear(); for (const v of V.objs.values()) scene.remove(v.g); V.objs.clear(); for (const v of V.pows.values()) scene.remove(v.g); V.pows.clear(); sim = null; reticle.visible = false; if (fx) fx.clear(); }
export function arenaStop() { clearMatch(); cur = null; netSend = null; }
export function arenaActive() { return !!cur; }
function readLocalInput() {
  myIn.mx = input.mx; myIn.mz = -input.my; myIn.j = !!input.jump;
  const act = !!(input.punch || input.grab); if (act && !prevAct) myIn.a++; prevAct = act;
  if (ctl.dash && !prevDash) myIn.d++; prevDash = ctl.dash;
  if (ctl.emote && !prevEmo) { myIn.e++; myIn.ek = ctl.emoteK; } prevEmo = ctl.emote;
}
export function arenaRemoteInput(id, d) {
  if (!sim) return; const r = sim.robots.find(q => q.id === id); if (!r || r.ai) return;
  const c = v => Math.max(-1, Math.min(1, +v || 0)); r.in.mx = c(d.mx); r.in.mz = c(d.mz); r.in.j = !!d.j; r.in.ek = d.ek | 0;
  if (!r.inInit) { r.inInit = true; r.la = d.a | 0; r.ld = d.d | 0; r.le = d.e | 0; } r.in.a = d.a | 0; r.in.d = d.d | 0; r.in.e = d.e | 0;
}
export function arenaDropHuman(id) { if (!sim) return; const r = sim.robots.find(q => q.id === id); if (r && !r.ai) { r.human = false; r.ai = newAI(makeSkill(0.5, Math.random, sim.diff)); } }
export function arenaSnapshot(m) {
  if (!cur || cur.mode !== 'client') return; m.rt = performance.now(); snaps.push(m); if (snaps.length > 40) snaps.shift();
  const ev = (m.E || []).filter(e => e.i > lastEvI).sort((a, b) => a.i - b.i); for (const e of ev) { lastEvI = e.i; onEv(e); }
  cur.phase = m.ph; cur.winner = m.w; cur.alive = m.al;
}
const rowState = a => ({ x: a[1], y: a[2], z: a[3], yaw: a[4], f: a[5], emote: a[6], dashN: a[7], kos: a[8], place: a[9], hits: a[10], landed: a[11], pows: a[12], megaKo: a[13], outT: a[14] });
function interpAt(T) {
  let a = snaps[0], b = snaps[snaps.length - 1];
  if (T >= b.mt) a = b; else if (T <= a.mt) b = a; else for (let i = 0; i < snaps.length - 1; i++) if (snaps[i].mt <= T && snaps[i + 1].mt >= T) { a = snaps[i]; b = snaps[i + 1]; break; }
  const k = b.mt > a.mt ? (T - a.mt) / (b.mt - a.mt) : 1; return { a, b, k };
}
function lerpRow(A, B, k) { if (!A) return B; const s = rowState(B); s.x = A[1] + (B[1] - A[1]) * k; s.y = A[2] + (B[2] - A[2]) * k; s.z = A[3] + (B[3] - A[3]) * k; s.yaw = A[4] + angD(A[4], B[4]) * k; return s; }
let lastMe = null;
export function arenaUpdate(dt) {
  if (!cur) return; V.t += dt; readLocalInput(); let t;
  if (sim) {
    const me = sim.robots.find(r => r.id === myId); if (me && !me.ai) { const keep = { a: me.in.a, d: me.in.d, e: me.in.e }; Object.assign(me.in, myIn); if (!me.inInit) { me.inInit = true; me.la = myIn.a; me.ld = myIn.d; me.le = myIn.e; } void keep; }
    simAcc += dt; let n = 0; while (simAcc >= 1 / 60 && n < 6) { simStep(sim, 1 / 60); simAcc -= 1 / 60; n++; } if (n >= 6) simAcc = 0;
    cur.phase = sim.phase; cur.t = t = sim.t; cur.winner = sim.winner; cur.alive = sim.alive;
    for (const e of sim.events) if (e.i > lastEvI) { lastEvI = e.i; onEv(e); }
    if (netSend) { sendAcc += dt; if (sendAcc >= 0.05) { sendAcc = 0; try { netSend(snapshot(sim, sim.t - 1.0)); } catch (er) {} } }
    for (const r of sim.robots) animRV(V.bots.get(r.id), stateOfSim(r), dt);
    syncObjs(sim.objs.map(o => ({ id: o.id, kind: o.kind, x: o.x, y: o.y, z: o.z, st: o.st === 'held' ? 1 : o.st === 'fly' ? 2 : 0, holder: o.holder, mega: o.mega })), dt); syncPows(sim.pows);
    lastMe = me ? stateOfSim(me) : null;
  } else {
    inAcc += dt; if (inAcc >= 1 / 30 && netSend) { inAcc = 0; try { netSend({ t: 'i', mx: R2(myIn.mx), mz: R2(myIn.mz), j: myIn.j ? 1 : 0, a: myIn.a, d: myIn.d, e: myIn.e, ek: myIn.ek }); } catch (er) {} }
    if (snaps.length) {
      const L = snaps[snaps.length - 1]; const target = L.mt - 0.1 + (performance.now() - L.rt) / 1000; clk += dt; clk += (target - clk) * Math.min(1, dt * 3); if (Math.abs(target - clk) > 0.6) clk = target;
      const I = interpAt(clk), Im = interpAt(Math.min(L.mt, clk + 0.08));
      for (const row of I.b.R) { const v = V.bots.get(row[0]); if (!v) continue; const src = row[0] === myId ? Im : I; const B = src.b.R.find(q => q[0] === row[0]) || row; const A = src.a.R.find(q => q[0] === row[0]); animRV(v, lerpRow(A, B, src.k), dt); if (row[0] === myId) lastMe = rowState(B); }
      syncObjs(I.b.O.map(o => { const A = I.a.O.find(q => q[0] === o[0]); const k = A ? I.k : 1; const s = A || o; return { id: o[0], kind: KINDS[o[1]], x: s[2] + (o[2] - s[2]) * k, y: s[3] + (o[3] - s[3]) * k, z: s[4] + (o[4] - s[4]) * k, st: o[5], holder: o[6], mega: !!o[7] }; }), dt);
      syncPows(I.b.U.map(u => ({ id: u[0], type: POW[u[1]], x: u[2], z: u[3], y: u[4] || 0 })));
    }
    cur.t = t = clk;
  }
  for (const sh of shocks) { if (sh.t > sh.life) { sh.m.visible = false; continue; } sh.t += dt; const k = Math.min(1, sh.t / sh.life); sh.m.scale.setScalar(0.25 + k * sh.size); sh.m.material.opacity = (1 - k) * (1 - k) * 0.9; }
  if (Math.random() < dt * 7) { const cx = V.camL.x + (Math.random() - 0.5) * 22, cz = V.camL.z + (Math.random() - 0.5) * 16; emit(cx, heightAt(cx, cz) + 0.6 + Math.random() * 2.5, cz, { n: 1, color: ['#fff7b0', '#ffffff', '#ffd6ee'], speed: 0.25, up: 0.35, size: 0.2, life: 2.4, grav: -0.04 }); }
  updTiles(t, dt); updCrowd(dt); updBlobs(t); updParticles(dt); if (fx) fx.update(dt, fxScale());
  for (const p of popups) { if (p.t <= 0) continue; p.t -= dt; const k = 1 - p.t / 0.9; p.s.visible = p.t > 0; p.s.position.y += dt * 1.6; p.s.material.opacity = Math.min(1, p.t * 3); p.s.scale.set(1.4 * 4 * 0.5 * (0.6 + Math.min(1, k * 5) * 0.5), 1.4 * 0.5 * (0.6 + Math.min(1, k * 5) * 0.5), 1); }
  shieldMat.uniforms.t.value = V.t; cloudM.uniforms.t.value = V.t;
  const mv = V.bots.get(myId);
  if (mv && mv.st && (mv.st.f & 1)) { meRing.visible = true; { const g = groundAt(mv.x, mv.z, t); meRing.position.set(mv.x, (g !== null && mv.y > g - 0.5 ? g : mv.y) + 0.04, mv.z); } meRing.scale.setScalar(1 + Math.sin(V.t * 5) * 0.06); } else meRing.visible = false;
  const tg = mv && mv.st && (mv.st.f & 257) === 257 && cur.phase === 'play' ? viewTarget(mv) : null; reticle.visible = !!tg; if (tg) { reticle.position.set(tg.x, Math.max(tg.y, -1) + 0.06, tg.z); reticle.rotation.z = V.t * 2; reticle.scale.setScalar(1 + Math.sin(V.t * 8) * 0.08); }
  if (cur.phase === 'end') { const w = V.bots.get(cur.winner); if (w) { crownOn(w); if (Math.random() < dt * 3) emit(w.x + (Math.random() - 0.5) * 3, w.y + 3 + Math.random() * 2, w.z + (Math.random() - 0.5) * 3, { n: 18, color: ['#ffd23f', '#ff7eb6', '#7ee8ff', '#ffffff', '#7cff6b'], speed: 3.5, size: 0.5, life: 1.4, grav: 2.5 }); } if (!endAt) endAt = V.t; if (!endFired && V.t - endAt > 2.6) { endFired = true; hooks.end && hooks.end(result()); } }
  updCamera(dt, t);
  hooks.hud && hooks.hud(hudInfo(t));
}
function hudInfo(t) { const m = lastMe; return { t, phase: cur.phase, alive: cur.alive, total: cur.total, warn: warnInfo(t), holding: !!(m && m.f & 256), dashN: m ? m.dashN : 0, shield: !!(m && m.f & 16), mega: !!(m && m.f & 32), meAlive: !!(m && m.f & 1), place: m ? m.place : 0, kos: m ? m.kos : 0, spec: specId >= 0 ? nameOf(specId) : '' }; }
function result() { const m = lastMe || {}; return { win: cur.winner === myId, place: cur.winner === myId ? 1 : (m.place || cur.total), total: cur.total, kos: m.kos || 0, landed: m.landed || 0, pows: m.pows || 0, megaKo: m.megaKo || 0, survived: Math.max(0, Math.round(m.f & 1 ? cur.t : (m.outT || cur.t))), time: Math.round(Math.max(0, cur.t)), winnerName: nameOf(cur.winner), mode: cur.mode, room: cur.room }; }
export function arenaRender() { if (scene && cur) renderer.render(scene, camera); }
export function arenaInfo() {
  const t = cur ? cur.t : 0; return { active: !!cur, mode: cur && cur.mode, diff: cur ? cur.diff : -1, guard: sim ? sim.guard : -1, phase: cur && cur.phase, t: +t.toFixed(2), alive: cur && cur.alive, total: cur && cur.total, winner: cur ? cur.winner : -1, myId, snaps: snaps.length,
    solidTiles: tiles.filter(ti => t < ti.drop).length, tiles: tiles.length, objs: V.objs.size, pows: V.pows.size, calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
    robots: [...V.bots.values()].map(v => ({ id: v.id, name: v.p.name, x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2), alive: !!(v.st && v.st.f & 1), kos: v.st ? v.st.kos : 0, hits: v.st ? v.st.hits : 0 })),
    me: lastMe, simEvents: sim ? sim.events.length : 0 };
}
// Testkroker: spol fram simuleringen (bare vert/offline)
export function arenaFast(seconds) { if (!sim) return null; const n = Math.round(seconds * 60); for (let i = 0; i < n && sim.phase !== 'end'; i++) simStep(sim, 1 / 60); for (const e of sim.events) if (e.i > lastEvI) { lastEvI = e.i; } return arenaInfo(); }
export function arenaSim() { return sim; }
// Bilde av roboten din (eller vinneren) til delekortet – rendres rett på hovedlerretet og hentes ut samme øyeblikk.
let studio = null;
export function captureHero(id, won) {
  if (!renderer) return null; id = id === undefined ? myId : id; const src = V.bots.get(id); const p = src ? src.p : (cur && cur.players ? cur.players.find(q => q.id === id) : null) || { id, name: 'DU', eq: {} };
  if (!studio) {
    const sc = new THREE.Scene(); sc.environment = scene ? scene.environment : null; sc.environmentIntensity = 0.9;
    sc.add(new THREE.HemisphereLight('#e6e2ff', '#ffb070', 1.6)); const k = new THREE.DirectionalLight('#fff3e0', 3.2); k.position.set(3, 6, 5); sc.add(k); const rim = new THREE.DirectionalLight('#b48cff', 2.2); rim.position.set(-4, 3, -4); sc.add(rim);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.4, 6), new THREE.MeshStandardMaterial({ color: '#5fd35a', roughness: 0.7 })); ped.position.y = -0.2; sc.add(ped);
    const rimG = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.12, 6), new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.4, metalness: 0.3 })); rimG.position.y = -0.36; sc.add(rimG);
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 50); cam.position.set(1.15, 1.75, 3.7); cam.lookAt(0, 0.92, 0);
    const rt = new THREE.WebGLRenderTarget(720, 720, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    studio = { sc, cam, rt, bot: null, key: '' };
  }
  const e = p.eq || {}; const key = JSON.stringify(e) + (won ? 'W' : '');
  if (studio.key !== key) {
    if (studio.bot) studio.sc.remove(studio.bot.root);
    const bot = makeBot({ accent: e.acc || '#1597c9', eye: e.eye || '#5ff4ff' });
    if (e.accent || e.visor) applyCostume(bot, { hat: won ? 'ingen' : (e.hat || 'ingen'), visor: e.visor || 'cyan', jet: e.jet || 'blaa', accent: e.accent || 'kobolt' });
    else if (!won && e.hat && e.hat !== 'ingen') bot.hatSlot.add(makeHat(e.hat));
    if (won) { const c = makeHat('krone'); c.scale.setScalar(1.3); bot.hatSlot.add(c); }
    const [la, ra] = bot.arms, [ll, rl] = bot.legs; la.rotation.set(0, 0, -2.6); ra.rotation.set(0, 0, 2.6); ll.rotation.set(-0.15, 0, 0); rl.rotation.set(0.15, 0, 0); bot.body.rotation.x = -0.08;
    bot.root.rotation.y = 0.35; bot.setEye(won ? 'happy' : 'normal'); bot.jetBeams.forEach(g => g.visible = false);
    studio.sc.add(bot.root); studio.bot = bot; studio.key = key;
  }
  studio.sc.background = null; const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(studio.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(studio.sc, studio.cam);
  const px = new Uint8Array(720 * 720 * 4); renderer.readRenderTargetPixels(studio.rt, 0, 0, 720, 720, px); renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA);
  const out = document.createElement('canvas'); out.width = out.height = 720; const g = out.getContext('2d'); const id2 = g.createImageData(720, 720);
  for (let y = 0; y < 720; y++) id2.data.set(px.subarray((719 - y) * 720 * 4, (720 - y) * 720 * 4), y * 720 * 4);
  g.putImageData(id2, 0, 0); return out;
}
export function arenaResult() { return cur ? result() : null; }
export function arenaScene() { return scene; }
// Testhjelp: bilde av hele øya ovenfra (brukes bare av skjermbilde-testen)
export function arenaOverview() { if (!renderer || !scene) return null; const el = renderer.domElement; const cam = new THREE.PerspectiveCamera(46, el.width / el.height, 0.1, 900); cam.position.set(0, 50, 44); cam.lookAt(0, -2, 1); renderer.render(scene, cam); return el.toDataURL('image/png'); }
