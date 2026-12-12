// Galakse 1–4: kurs-bygger + 16 nye håndlagde baner (4, 6–20).
import { rng } from './tex.js';

const BOTC = ['#ff7eb6', '#ffd23f', '#7ce36b', '#a18bff', '#3fd0ff', '#ff9a2e', '#ff5f7a', '#2ed3a0'];
// Kurs-bygger: holder styr på forrige landingsflate og sjekker at hopp er rettferdige.
export function course(W, T, seed) {
  const r = rng(seed);
  const C = { route: [], last: null, via: null, sp: null, p: { x: 0, y: 0, z: 0, r: 0 }, bots: 0, golden: 0, pieces: 0, cables: 0, toys: 0, side: 1, nextGap: null, nextDy: null, mid: 0, toasted: {} };
  const err = m => console.error('[bane ' + seed + '] ' + m);
  const toastOnce = (key, x, y, z, rad = 2.8) => { if (!['turbo', 'magnet', 'boost', 'spinner'].includes(key) || C.toasted[key]) return; C.toasted[key] = 1; W.toast(x, y, z, rad, key, { once: true }); };
  function deco(x, y, z, R, n) { if (!T.deco) return; const k = n ?? Math.max(2, Math.round(R * 0.9)); for (let i = 0; i < k; i++) { const sd = i % 2 ? 1 : -1; const a = (r() - 0.5) * 1.7; const d = R * (0.72 + r() * 0.14); T.deco(W, x + sd * Math.cos(a) * d, y, z + Math.sin(a) * d, r, i); } }
  Object.assign(C, {
    start(R = 6, o = {}) {
      W.island(0, 0, 0, R, T.style, { depth: 5 }); deco(0, 0, 0, R, Math.round(R * 1.2));
      W.toy(R * 0.42, 0, -R * 0.3, T.toy); C.toys++;
      W.coinLine(0, 0.7, -1.2, 0, 0.7, -R + 1, 3);
      if (o.cable) { W.cable(-R * 0.45, 0, -R * 0.4); C.cables++; }
      if (o.crate !== false) W.crate(-R * 0.5, 0, R * 0.3, { coins: 4 });
      C.p = { x: 0, y: 0, z: 0, r: R }; C.last = C.p; return C;
    },
    isle(R, o = {}) {
      const special = C.nextGap !== null; const gap = special ? C.nextGap : (o.gap ?? 3); const dy = C.nextDy !== null ? C.nextDy : (o.dy ?? 0); C.nextGap = C.nextDy = null;
      if (!special) { const lim = dy > 0.7 ? 3.4 : dy > 0 ? 4.0 : 4.6; if (gap > lim) err('for langt hopp ' + gap); if (dy > 1.6) err('for høyt steg ' + dy); }
      const p = C.p; const D = p.r + gap + R; const x = o.x ?? p.x; const lat = x - p.x; if (Math.abs(lat) > D * 0.55) err('for skrått');
      const z = p.z - Math.sqrt(Math.max(0.01, D * D - lat * lat)); const y = p.y + dy;
      W.island(x, y, z, R, o.style || T.style, { depth: o.depth || 4 });
      C.route.push({ from: C.last, to: { x, y, z, r: R }, via: special ? (C.via || 'special') : 'jump', sp: C.sp }); C.via = null; C.sp = null;
      if (gap > 0.6 && !o.noCoins) { const ux = (x - p.x) / D, uz = (z - p.z) / D; const n = Math.max(3, Math.round(gap / 1.3) + 1); W.coinArc(p.x + ux * (p.r - 0.2), p.y + 0.9, p.z + uz * (p.r - 0.2), x - ux * (R - 0.5), y + 0.9, z - uz * (R - 0.5), n, 1.2 + gap * 0.15); }
      if (!o.bare) deco(x, y, z, R);
      const sd = C.side; C.side = -C.side;
      if (o.bot) { W.bot(x + sd * R * 0.4, y, z + R * 0.1, { color: BOTC[C.bots % 8] }); C.bots++; }
      if (o.enemy) { const [type, col] = Array.isArray(o.enemy) ? o.enemy : [o.enemy]; const ez = z - R * 0.2; W.enemy(type, x, type === 'hover' ? y + 1.6 : y, ez, { a: [x - R * 0.55, ez], b: [x + R * 0.55, ez], color: col || T.enemyCol }); if (type === 'crab') toastOnce('enemy', x, y, z + R * 0.6); }
      if (o.crates) for (let i = 0; i < o.crates; i++) W.crate(x - sd * R * 0.5, y, z - R * 0.3 + i * 1.15, { coins: 5 });
      if (o.chest) W.chest(x - sd * R * 0.45, y, z + R * 0.45, { coins: o.chest });
      if (o.cable) { W.cable(x + sd * R * 0.5, y, z - R * 0.5); C.cables++; }
      if (o.toy) { W.toy(x - sd * R * 0.35, y, z + R * 0.5, T.toy); C.toys++; }
      if (o.piece) { W.piece(x - sd * R * 0.55, y + 0.9, z - R * 0.15); C.pieces++; }
      if (o.laser) { W.laser(x, y + 0.75, z, { mode: 'rotate', len: R - 0.4, speed: o.laser === true ? 1.0 : o.laser }); toastOnce('laser', x, y, z + R * 0.8, 2.2); }
      if (o.shroom || T.shroom) W.glowShroom(x - sd * R * 0.62, y, z + R * 0.25, 0.85);
      if (o.high) { const sx = x + sd * (R - 1.3), hx = sx + sd * 4.4, hy = y + 6.0; W.spring(sx, y, z, { power: T.springPow || 22, kind: T.spring || 'pad' }); toastOnce('spring', sx, y, z, 2.6); W.island(hx, hy, z, 2.6, o.highStyle || T.alt || T.style, { depth: 3 }); C.route.push({ from: { x, y, z, r: R }, to: { x: hx, y: hy, z, r: 2.6 }, via: 'spring', sp: { x: sx, y, z }, branch: 1 }); W.coinLine(sx, y + 2.2, z, sx + sd * 2, y + 6.5, z, 4);
        if (o.high === 'bot') { W.bot(hx + sd * 0.7, hy, z, { color: BOTC[C.bots % 8] }); C.bots++; W.chest(hx - sd * 0.6, hy, z - 1, { coins: 12 }); }
        else if (o.high === 'piece') { W.piece(hx, hy + 0.9, z); C.pieces++; W.chest(hx + sd * 0.8, hy, z + 1, { coins: 16 }); }
        else W.chest(hx, hy, z, { coins: 20 }); }
      if (o.golden) { const gx = x - sd * (R + 3.3), gy = y - 0.6; W.island(gx, gy, z, 2.3, o.goldStyle || T.alt || T.style, { depth: 3 }); C.route.push({ from: { x, y, z, r: R }, to: { x: gx, y: gy, z, r: 2.3 }, via: 'jump', branch: 1 }); W.bot(gx, gy, z, { golden: true }); C.golden++; if (T.deco) T.deco(W, gx - sd * 1.4, gy, z + 0.9, r, 1); W.coinLine(x - sd * (R - 0.6), y + 0.9, z, gx + sd * 1.2, gy + 0.9, z, 3); }
      if (o.goal) W.goal(x, y, z - R * 0.55);
      C.p = { x, y, z, r: R }; C.last = C.p; return C;
    },
    hops(n, o = {}) { for (let i = 0; i < n; i++) { const zig = o.zig ? (i % 2 ? o.zig : -o.zig) : 0; C.isle(o.r || 2.1, { gap: o.gap || 2.6, dy: o.rise || 0, x: zig, style: o.style || T.alt || T.style, bare: true }); if (T.hopDeco) T.hopDeco(W, C.p.x, C.p.y, C.p.z, r, i); } return C; },
    bridge(len, o = {}) {
      const p = C.p, x = p.x, y = p.y, w = o.w || 3.6; const z0 = p.z - p.r + 0.3, zc = z0 - len / 2;
      W.box(x, y, zc, w, len, o.style || T.bridge, { h: 0.5 }); if (T.rail === 'posts') W.posts(x, y, zc, w, len - 0.4); else if (T.rail) W.rails(x, y, zc, w, len - 0.4, T.rail);
      W.coinLine(x, y + 0.7, z0 - 1.5, x, y + 0.7, z0 - len + 1.5, Math.max(3, Math.round(len / 2.2)));
      if (o.boost) { W.boostPad(x, y, z0 - 2, { dir: [0, 0, -1] }); toastOnce('boost', x, y, z0 - 1, 2.4); }
      if (o.laser) { W.laser(x, y + 1.4, zc + len * 0.18, { mode: 'sweepY', len: w + 1.4, speed: 1.2, amp: 1.0 }); if (len > 13) W.laser(x, y + 1.4, zc - len * 0.25, { mode: 'sweepY', len: w + 1.4, speed: 1.2, amp: 1.0, phase: 2 }); toastOnce('laser', x, y, z0 - 1.2, 2.2); }
      if (o.enemy) { const [type, col] = Array.isArray(o.enemy) ? o.enemy : [o.enemy]; W.enemy(type, x, type === 'hover' ? y + 1.6 : y, zc - len * 0.1, { a: [x - w * 0.3, zc + len * 0.1], b: [x + w * 0.3, zc - len * 0.3], color: col || T.enemyCol }); }
      if (o.wall) { W.crackWall(x, y, zc - len * 0.12, w + 0.2, 2.8); toastOnce('turbo', x, y, zc + len * 0.2, 3.2); }
      if (o.bot) { W.bot(x + w * 0.28, y, zc - len * 0.34, { color: BOTC[C.bots % 8] }); C.bots++; }
      C.p = { x, y, z: z0 - len, r: 0 }; C.nextGap = o.open ? 2.5 : -0.3; C.nextDy = 0; C.via = 'bridge'; return C;
    },
    crumble(n, o = {}) { const p = C.p, y = p.y; let zc = 0; for (let i = 0; i < n; i++) { zc = p.z - p.r - 0.6 - 1.3 - i * 3.2; W.box(p.x + (i % 2 ? 0.6 : -0.6), y, zc, 2.6, 2.6, o.style || T.crumble || 'crystal', { h: 0.45, crumble: true }); }
      W.coinLine(p.x, y + 0.9, p.z - p.r - 1.9, p.x, y + 0.9, zc, n + 1); toastOnce('crumble', p.x, y, p.z - p.r + 1, 2.6); C.p = { x: p.x, y, z: zc, r: 1.3 }; C.nextGap = 0.6; C.nextDy = 0; C.via = 'crumble'; return C; },
    mover(o = {}) { const p = C.p, mz = p.z - p.r - 2.0 - 1.6; W.mover(p.x, p.y, mz, 3.2, 3.2, T.mover || T.bridge, { axis: 'x', amp: o.amp || 3, speed: o.speed || 0.7, phase: o.phase || 0 }); W.coinLine(p.x, p.y + 1.2, mz + 1, p.x, p.y + 1.2, mz - 1, 2); C.p = { x: p.x, y: p.y, z: mz, r: 1.6 }; C.nextGap = 2.0; C.nextDy = 0; C.via = 'mover'; return C; },
    lift(dy = 6) { const p = C.p, mz = p.z - p.r - 0.5 - 1.6; W.mover(p.x, p.y, mz, 3.2, 3.2, T.mover || T.bridge, { axis: 'y', amp: dy / 2, speed: 0.5, base: 'min' }); W.coinLine(p.x, p.y + 1.5, mz, p.x, p.y + dy, mz, 4); C.p = { x: p.x, y: p.y + dy, z: mz, r: 1.6 }; C.nextGap = 0.6; C.nextDy = 0; C.via = 'lift'; return C; },
    spinner(R = 4) { const p = C.p, z = p.z - p.r - 2.4 - R; W.spinner(p.x, p.y, z, R, { speed: 0.6 }); W.coinRing(p.x, p.y + 0.8, z, R * 0.6, 8); toastOnce('spinner', p.x, p.y, z, R); C.p = { x: p.x, y: p.y, z, r: R + 0.2 }; C.via = 'spinner'; return C; },
    ring(o = {}) { const p = C.p; W.ring(p.x, p.y + 3.0, p.z - p.r - 3.0, { dir: [0, 0.28, -1], power: 15 }); W.coinLine(p.x, p.y + 3.4, p.z - p.r - 5, p.x, p.y + 3.8, p.z - p.r - 8.5, 3); C.nextGap = 7.5; C.nextDy = o.dy ?? 1.2; C.via = 'ring'; return C; },
    springUp() { const p = C.p; if (p.r < 3.5) err('springUp krever stor øy'); W.spring(p.x + 1.6, p.y, p.z - p.r + 3, { power: 25, kind: 'pad' }); W.coinLine(p.x + 1.4, p.y + 3, p.z - p.r + 1.5, p.x + 0.8, p.y + 7.5, p.z - p.r - 1.5, 4); C.nextGap = 2; C.nextDy = 8; C.via = 'spring'; C.sp = { x: p.x + 1.6, y: p.y, z: p.z - p.r + 3 }; return C; },
    magnet() { const p = C.p; if (p.r < 4) err('magnet krever stor øy'); const id = 'mag' + (C.mid++), e = p.z - p.r; W.pylon(p.x + 2.6, p.y, e + 1.2, id); toastOnce('magnet', p.x + 2.6, p.y, e + 1.2, 3.4);
      for (let i = 0; i < 3; i++) W.magnetBox(p.x, p.y, e - 2.6 - i * 4.8, 3, 4.6, id); W.coinLine(p.x, p.y + 0.9, e - 2, p.x, p.y + 0.9, e - 13, 5); C.p = { x: p.x, y: p.y, z: e - 14.5, r: 0 }; C.nextGap = -0.3; C.nextDy = 0; C.via = 'magnet'; return C; },
    arena(kind, A = {}) {
      const p = C.p; if (p.r < 5) err('arena krever øy r5'); W.spring(p.x, p.y, p.z - p.r + 2, { power: 25, kind: 'pad' }); W.toast(p.x, p.y, p.z - p.r + 3, 2.4, A.toast || 'boss', { once: true });
      const x = p.x, ay = p.y + 6, cz = p.z - p.r + 0.5 - 12.5; W.island(x, ay, cz, 12.5, A.style || T.arena || T.style, { depth: 5, arena: true });
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; A.pillar(W, x + Math.cos(a) * 13.6, ay, cz + Math.sin(a) * 13.6, i); }
      W.boss(x, ay, cz - 2, 12, { kind }); W.eqRing(x, ay, cz, 12.1, 36, A.eq);
      W.toy(x - 5, ay, cz + 4, T.toy); C.toys++; W.cable(x - 7, ay, cz + 6); C.cables++;
      C.route.push({ from: C.last, to: { x, y: ay, z: cz, r: 12.5 }, via: 'spring', sp: { x: p.x, y: p.y, z: p.z - p.r + 2 } }); C.p = { x, y: ay, z: cz, r: 12.5 }; return C;
    },
    done() { if (C.bots !== 5) err('mini-boter=' + C.bots); if (C.golden !== 1) err('gylne=' + C.golden); if (C.cables !== 2) err('kabler=' + C.cables); if (C.toys < 1) err('leker'); if (C.pieces !== 1) err('puslebiter=' + C.pieces); if (W.setRoute) W.setRoute(C.route); return C; },
  });
  return C;
}

// ---------- Temaer ----------
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const CORAL = { style: 'coral', alt: 'sand', bridge: 'wood', rail: 'posts', mover: 'wood', crumble: 'glass', toy: 'pearl', enemyCol: '#ff6a5a', spring: 'mushroom',
  deco(W, x, y, z, r, i) { const k = i % 4; if (k === 0) W.coral(x, y, z, 0.9 + r() * 0.5, pick(r, ['#ff5f8a', '#ff9a2e', '#c07bff', '#3fe0c8'])); else if (k === 1) W.palm(x, y, z, 0.8 + r() * 0.3); else if (k === 2) W.starfish(x, y, z, 1 + r() * 0.5, pick(r, ['#ff8a2e', '#ff4f6a', '#ffd23f'])); else W.shell(x, y, z, 1 + r() * 0.6, pick(r, ['#ffd9e8', '#fff2c8', '#c8f4ff'])); },
  hopDeco(W, x, y, z, r) { W.starfish(x + 0.8, y, z + 0.5, 0.9, '#ff8a2e'); } };
const ICE = { style: 'snow', alt: 'ice', bridge: 'ice', rail: '#7ff0ff', mover: 'ice', crumble: 'crystal', toy: 'snowball', enemyCol: '#3fb0ff', spring: 'pad',
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.pine(x, y, z, 0.8 + r() * 0.4); else if (k === 1) W.crystal(x, y, z, 0.6 + r() * 0.5, pick(r, ['#8fe8ff', '#c9b8ff', '#7ff0ff'])); else if (r() < 0.5) W.penguin(x, y, z, 0.9 + r() * 0.3, r() * 6); else W.pine(x, y, z, 0.7); },
  hopDeco(W, x, y, z, r, i) { if (i % 2) W.crystal(x + 1.1, y, z, 0.4, '#8fe8ff'); } };
const CAVE = Object.assign({}, ICE, { style: 'ice', alt: 'snow', shroom: true, deco(W, x, y, z, r, i) { if (i % 2) W.crystal(x, y, z, 0.7 + r() * 0.6, pick(r, ['#3fffb0', '#7ff0ff', '#c07bff', '#ff7cf0'])); else W.pine(x, y, z, 0.75); } });
const HARBOR = Object.assign({}, ICE, { bridge: 'wood', rail: 'posts', mover: 'wood', deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.penguin(x, y, z, 1 + r() * 0.3, r() * 6); else if (k === 1) W.igloo(x, y, z, 0.8, Math.atan2(-x, -z) + Math.PI); else W.pine(x, y, z, 0.8); } });
const FIRE = { style: 'basalt', alt: 'basalt', bridge: 'brass', rail: '#ffd23f', mover: 'brass', crumble: 'glass', toy: 'magma', enemyCol: '#ff6a1a', spring: 'pad',
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.basalt(x, y, z, 0.7 + r() * 0.4); else if (k === 1) W.lavaVent(x, y, z); else W.crystal(x, y, z, 0.6, '#ff7a1a'); },
  hopDeco(W, x, y, z, r, i) { if (!(i % 2)) W.basalt(x + 1.2, y, z, 0.35); } };
const PIPES = Object.assign({}, FIRE, { style: 'brass', alt: 'basalt', deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) { W.pipe(x, y, z, 2); W.steam(x, y + 2.1, z); } else if (k === 1) W.lavaVent(x, y, z); else W.basalt(x, y, z, 0.6); } });
const CANDY = { style: 'candy', alt: 'mint', bridge: 'lemon', rail: '#ffffff', mover: 'mint', crumble: 'glass', toy: 'gummy', enemyCol: '#ff4fa8', spring: 'mushroom', springPow: 23,
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.lollipop(x, y, z, 0.7 + r() * 0.3, pick(r, ['#ff4fa8', '#3fd0ff', '#ffb02e', '#a26bff']), '#ffffff'); else if (k === 1) W.candyCane(x, y, z, 0.9, r() * 6); else W.gumdrop(x, y, z, 0.8 + r() * 0.4, pick(r, ['#7cff6b', '#ff5f7a', '#ffd23f', '#3fd0ff'])); },
  hopDeco(W, x, y, z, r, i) { W.gumdrop(x + 1.1, y, z + 0.4, 0.5, ['#7cff6b', '#ff5f7a', '#ffd23f'][i % 3]); } };
const RAINBOW = Object.assign({}, CANDY, { style: 'cloud', alt: 'candy', bridge: 'candy', deco(W, x, y, z, r, i) { if (i % 3 === 0) W.rainbowArch(x, y, z, 0.45, Math.atan2(x, z) + Math.PI / 2); else CANDY.deco(W, x, y, z, r, i + 1); } });
const MOON = { style: 'moon', alt: 'cosmic', bridge: 'cosmic', rail: '#ffd23f', mover: 'cosmic', crumble: 'glass', toy: 'moon', enemyCol: '#b07bff', spring: 'pad', springPow: 24,
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.craterRock(x, y, z, 0.8 + r() * 0.6); else if (k === 1) W.dish(x, y, z, 0.8, r() * 6); else W.crystal(x, y, z, 0.6, pick(r, ['#c07bff', '#7ff0ff'])); },
  hopDeco(W, x, y, z, r) { W.craterRock(x + 1, y, z, 0.4); } };
const SATURN = Object.assign({}, MOON, { style: 'cosmic', alt: 'moon', deco(W, x, y, z, r, i) { if (i % 2) W.craterRock(x, y, z, 0.7); else W.neonPillar(x, y, z, pick(r, ['#ffd23f', '#7ff0ff']), 1.4); } });
const CLOCK = { style: 'brass', alt: 'brass', bridge: 'wood', rail: '#ffd23f', mover: 'brass', crumble: 'glass', toy: 'orb', enemyCol: '#ffb02e', spring: 'pad',
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.clock(x, y, z, 0.6, Math.atan2(-x, -z)); else if (k === 1) W.bell(x, y, z, 0.6); else W.lamp(x, y, z); } };
const NEONT = { style: 'neon', alt: 'neon', bridge: 'neon', rail: '#40e8ff', mover: 'neon', crumble: 'glass', toy: 'holo', enemyCol: '#40e8ff', spring: 'pad',
  deco(W, x, y, z, r, i) { W.neonPillar(x, y, z, i % 2 ? '#ff4fd8' : '#40e8ff', 1.2 + r() * 0.6); } };
const CITADEL = Object.assign({}, MOON, { style: 'cosmic', alt: 'cosmic', deco(W, x, y, z, r, i) { if (i % 2) W.neonPillar(x, y, z, '#ffd23f', 1.6); else W.crystal(x, y, z, 0.7, '#a26bff'); } });

// ---------- Miljøer ----------
const ENV = {
  coral: { skyTop: '#008cff', skyHor: '#8ff4ff', skyBot: '#c8fff4', fog: '#9ff0f0', fogNear: 80, fogFar: 280, sun: '#fff4d8', sunI: 3.4, sunDir: [0.4, 1, 0.35], hemiSky: '#b6f2ff', hemiGround: '#ffb08a', hemiI: 1.5, sea: { y: -2, deep: '#00609a', shallow: '#00e0c8', spark: '#ffffff', speed: 1 }, clouds: 12, particles: 'sparkle' },
  ice: { skyTop: '#06155a', skyHor: '#3fd8e8', skyBot: '#a8f4ff', fog: '#8fd8f0', fogNear: 70, fogFar: 260, sun: '#e8fbff', sunI: 3.2, sunDir: [-0.4, 0.9, 0.45], hemiSky: '#bfefff', hemiGround: '#5a8ad8', hemiI: 1.55, sea: { y: -2, deep: '#0a4fa8', shallow: '#5fe8ff', spark: '#ffffff', speed: 0.6 }, clouds: 10, particles: 'snow' },
  cave: { skyTop: '#020628', skyHor: '#1a7a8a', skyBot: '#06164a', fog: '#0a2a50', fogNear: 50, fogFar: 190, sun: '#c8fff2', sunI: 2.4, sunDir: [0.3, 1, 0.4], hemiSky: '#5fffd8', hemiGround: '#6a2ac0', hemiI: 1.55, sea: { y: -2, deep: '#031a4e', shallow: '#0a8aa0', spark: '#7ff7ff', speed: 0.7, glow: 0.6 }, clouds: 0, particles: 'snow' },
  fire: { skyTop: '#3a0a3a', skyHor: '#ff7a2a', skyBot: '#ffb05a', fog: '#c8502a', fogNear: 60, fogFar: 230, sun: '#ffd0a0', sunI: 3.2, sunDir: [0.5, 0.8, 0.3], hemiSky: '#ffb08a', hemiGround: '#ff4a1a', hemiI: 1.45, sea: { y: -4, deep: '#5a0800', shallow: '#ff6a08', spark: '#ffe36b', speed: 0.5, glow: 0.6 }, clouds: 0, particles: 'lava' },
  candy: { skyTop: '#5f8aff', skyHor: '#ffb8e8', skyBot: '#fff0c8', fog: '#ffc8ea', fogNear: 70, fogFar: 250, sun: '#fff0e0', sunI: 3.4, sunDir: [0.4, 0.9, 0.4], hemiSky: '#ffd8ff', hemiGround: '#ffb08a', hemiI: 1.6, sea: { y: -7, deep: '#ff9ad8', shallow: '#fff0fa', spark: '#ffe27a', speed: 0.35, cloud: true }, clouds: 22, particles: 'candy' },
  space: { skyTop: '#03011a', skyHor: '#4a1a8a', skyBot: '#0a0528', fog: '#1a0a40', fogNear: 70, fogFar: 260, sun: '#f0e8ff', sunI: 3.0, sunDir: [-0.4, 0.85, 0.4], hemiSky: '#a89cff', hemiGround: '#3a1a6a', hemiI: 1.55, sea: { y: -8, deep: '#03020f', shallow: '#160a3c', spark: '#ffffff', speed: 0.3, glow: 0.15 }, clouds: 0, particles: 'stars' },
  clock: { skyTop: '#1a2a7a', skyHor: '#ffb86a', skyBot: '#ffd8a0', fog: '#e8a878', fogNear: 70, fogFar: 250, sun: '#ffe0b0', sunI: 3.3, sunDir: [-0.5, 0.85, 0.3], hemiSky: '#c8c4ff', hemiGround: '#ffaa60', hemiI: 1.5, sea: { y: -7, deep: '#f0a0c0', shallow: '#fff0e0', spark: '#ffe27a', speed: 0.3, cloud: true }, clouds: 18, particles: 'workshop' },
  neon: { skyTop: '#07022e', skyHor: '#ff2fa0', skyBot: '#14055a', fog: '#2a0c6a', fogNear: 60, fogFar: 230, sun: '#ffc6ea', sunI: 2.6, sunDir: [-0.4, 0.8, -0.6], hemiSky: '#8f7cff', hemiGround: '#2a0a6a', hemiI: 1.6, sea: { y: -7, deep: '#0e0450', shallow: '#3a0c9c', spark: '#40f0ff', speed: 0.8, glow: 0.7 }, clouds: 0, particles: 'embers' },
  citadel: { skyTop: '#05022a', skyHor: '#6a2ac0', skyBot: '#120a40', fog: '#2a1260', fogNear: 70, fogFar: 260, sun: '#fff0c0', sunI: 3.0, sunDir: [0.3, 0.9, 0.4], hemiSky: '#c8b8ff', hemiGround: '#5a2a8a', hemiI: 1.6, sea: { y: -8, deep: '#03020f', shallow: '#22104e', spark: '#ffe36b', speed: 0.3, glow: 0.2 }, clouds: 0, particles: 'stars' },
};
const env = (k, o = {}) => Object.assign({}, ENV[k], o, { sea: Object.assign({}, ENV[k].sea, o.sea || {}) });
const pillarCrystal = (W, x, y, z, i) => W.crystal(x, y, z, 1.4, i % 2 ? '#8fe8ff' : '#c9b8ff');
const pillarBasalt = (W, x, y, z, i) => { W.basalt(x, y, z, 1.1); if (i % 2) W.lavaVent(x, y, z + 0.1); };
const pillarGold = (W, x, y, z, i) => W.neonPillar(x, y, z, i % 2 ? '#ffd23f' : '#a26bff', 2.4);
const L = (o) => Object.assign({ start: [0, 0, 3] }, o);

export const CORAL_LEVEL = L({ id: 'coral', name: 'Korall-lagunen', en: 'Coral Lagoon', music: 'coral', gadget: null, card: ['#2fe0d0', '#ff8ab0'], env: env('coral'),
  build(W) { const C = course(W, CORAL, 401); C.start(6, { cable: true }).hops(3, { zig: 1.4 }).isle(5, { bot: 1, enemy: 'crab', crates: 2 }).bridge(12, { enemy: 'spiky' }).isle(6, { bot: 1, high: 'bot', golden: 1, chest: 14 }).mover().mover({ phase: Math.PI }).isle(5, { bot: 1, laser: 1.0, cable: 1 }).ring().isle(6, { bot: 1, piece: 1, crates: 2, enemy: 'hover' }).isle(6, { goal: 1, toy: 1, gap: 3 }).done();
    W.decorIsland(28, -1, -40, 8); W.decorIsland(-30, -1, -80, 9); W.birds(0, 20, -50, 24, 5); W.butterflies(0, 0, -1, 4.5, 3); } });

export const NEW_LEVELS = [
  // ---- Galakse 2 · Nordlys-kvadranten ----
  L({ id: 'glacier', name: 'Isbre-toppen', en: 'Glacier Peak', music: 'ice', gadget: null, card: ['#5fe8ff', '#a8b8ff'], env: env('ice'),
    build(W) { const C = course(W, ICE, 601); C.start(6, { cable: true }).hops(2).isle(5, { bot: 1, enemy: 'crab' }).crumble(4).isle(6, { bot: 1, high: 'bot', crates: 2 }).springUp().isle(5, { bot: 1, enemy: 'hover', golden: 1 }).bridge(14, { enemy: 'spiky', laser: 1 }).isle(5, { bot: 1, cable: 1, piece: 1 }).ring().isle(6, { goal: 1, toy: 1 }).done();
      W.mountainsBackdrop('#4a7ad8'); W.auroraBackdrop(); W.icicleArch(0, 0, -4.8, 1); } }),
  L({ id: 'snowbridges', name: 'Snøstorm-broene', en: 'Blizzard Bridges', music: 'ice', gadget: 'turbo', card: ['#9fd8ff', '#5f7aff'], env: env('ice', { skyHor: '#8fc8ff', fog: '#b8d8f8', particles: 'snow' }),
    build(W) { const C = course(W, ICE, 701); C.start(5).bridge(16, { boost: 1, laser: 1 }).isle(5, { bot: 1, cable: 1 }).bridge(14, { wall: 1, bot: 1 }).isle(6, { bot: 1, high: 'piece', enemy: 'crab', crates: 2 }).hops(3, { rise: 0.8 }).isle(5, { bot: 1, golden: 1, cable: 1 }).mover().isle(5, { bot: 1, enemy: 'spiky' }).ring().isle(6, { goal: 1 }).done();
      W.mountainsBackdrop('#5a8ae8'); W.icicleArch(0, 0, -6.8, 0.9); } }),
  L({ id: 'auroracave', name: 'Nordlys-grotten', en: 'Aurora Grotto', music: 'cave', gadget: 'magnet', card: ['#3fffb0', '#7a5cff'], env: env('cave'),
    build(W) { const C = course(W, CAVE, 801); C.start(6, { cable: true }).isle(5, { bot: 1, laser: 1 }).magnet().isle(6, { bot: 1, enemy: 'spiky', crates: 2, golden: 1 }).crumble(3).isle(5, { bot: 1, high: 'bot' }).springUp().isle(5, { cable: 1, piece: 1, enemy: 'hover' }).bridge(10).isle(6, { goal: 1, bot: 1 }).done();
      W.auroraBackdrop(['#3fffb0', '#ff7cf0', '#5fd0ff']); W.jungleBackdrop(); } }),
  L({ id: 'penguins', name: 'Pingvin-havna', en: 'Penguin Harbor', music: 'ice', gadget: null, card: ['#ff8a5a', '#5fd8ff'], env: env('ice', { skyHor: '#ffc8a0', skyTop: '#2a5adf', hemiGround: '#ff9a6a' }),
    build(W) { const C = course(W, HARBOR, 901); C.start(6, { cable: true }).hops(2).isle(6, { bot: 1, high: 'bot', crates: 2 }).mover().isle(5, { bot: 1, enemy: 'crab', golden: 1 }).bridge(12, { enemy: 'spiky', bot: 1 }).isle(5, { cable: 1, piece: 1, laser: 1 }).hops(3, { zig: 1.4 }).isle(6, { goal: 1, bot: 1, toy: 1 }).done();
      W.mountainsBackdrop('#3a6ad0'); W.birds(0, 18, -40, 22, 4); } }),
  L({ id: 'frostfort', name: 'Frost-borgen', en: 'Frost Fortress', music: 'ice', gadget: null, boss: 'frost', bossName: 'FROST-GOLEMEN', card: ['#8fe8ff', '#2a3aa8'], env: env('cave', { skyHor: '#3a9ae8', particles: 'snow' }),
    build(W) { const C = course(W, ICE, 1001); C.start(6, { cable: true }).isle(5, { bot: 1, enemy: 'crab' }).bridge(12, { laser: 1, bot: 1 }).isle(5, { bot: 1, golden: 1, piece: 1, high: 'bot' }).hops(2).isle(5, { bot: 1, crates: 2 }).arena('frost', { style: 'ice', pillar: pillarCrystal, toast: 'boss2', eq: ['#8fe8ff', '#ffffff'] }).done();
      W.mountainsBackdrop('#2a4ab8'); W.auroraBackdrop(); } }),
  // ---- Galakse 3 · Ild & Godteri ----
  L({ id: 'volcano', name: 'Vulkan-smia', en: 'Volcano Forge', music: 'lava', gadget: null, card: ['#ff7a1a', '#ffd23f'], env: env('fire'),
    build(W) { const C = course(W, FIRE, 1101); C.start(6, { cable: true }).hops(3, { rise: 0.6 }).isle(6, { bot: 1, enemy: 'crab', crates: 2, high: 'bot' }).bridge(12, { enemy: 'spiky' }).isle(5, { bot: 1, laser: 1, golden: 1 }).mover().isle(5, { bot: 1, cable: 1, piece: 1 }).ring().isle(6, { goal: 1, bot: 1 }).done();
      W.volcanoBackdrop(); W.forgeRing(0, 0, -4.5, 1.1); } }),
  L({ id: 'magmapipes', name: 'Magma-rørene', en: 'Magma Pipes', music: 'lava', gadget: 'turbo', card: ['#ff4a2a', '#b87333'], env: env('fire', { skyHor: '#ff5a3a', particles: 'lava' }),
    build(W) { const C = course(W, PIPES, 1201); C.start(5, { cable: true }).bridge(14, { boost: 1, enemy: 'spiky' }).isle(5, { bot: 1, high: 'bot' }).mover().mover({ phase: Math.PI }).isle(5, { bot: 1, golden: 1, crates: 2 }).bridge(14, { wall: 1, laser: 1 }).isle(6, { bot: 1, cable: 1, piece: 1, enemy: 'hover' }).lift(6).isle(5, { goal: 1, bot: 1 }).done();
      W.volcanoBackdrop(); } }),
  L({ id: 'candy', name: 'Godteri-skyene', en: 'Candy Clouds', music: 'candy', gadget: null, card: ['#ff9ad8', '#9fffd8'], env: env('candy'),
    build(W) { const C = course(W, CANDY, 1301); C.start(6, { cable: true }).hops(3, { zig: 1.4 }).isle(6, { bot: 1, high: 'bot', enemy: 'crab' }).springUp().isle(5, { bot: 1, golden: 1, crates: 2 }).bridge(12, { bot: 1, enemy: 'spiky' }).isle(5, { cable: 1, piece: 1, laser: 1 }).ring().isle(6, { goal: 1, bot: 1 }).done();
      W.candyBackdrop(); W.butterflies(0, 0, -1, 4.5, 4); W.balloon(-14, 10, -30); W.balloon(15, 14, -70); } }),
  L({ id: 'rainbow', name: 'Regnbue-stien', en: 'Rainbow Road', music: 'candy', gadget: 'magnet', card: ['#ff5a7a', '#5fb0ff'], env: env('candy', { skyTop: '#3f6aff', skyHor: '#ffe0f0' }),
    build(W) { const C = course(W, RAINBOW, 1401); C.start(6, { cable: true }).crumble(4).isle(5, { bot: 1, enemy: 'hover' }).magnet().isle(6, { bot: 1, high: 'piece', golden: 1, crates: 2 }).spinner(4).isle(5, { bot: 1, cable: 1 }).ring().isle(5, { bot: 1, laser: 1 }).bridge(10).isle(6, { goal: 1, bot: 1 }).done();
      W.rainbowArch(0, 0, -5, 1.1); W.candyBackdrop(); W.balloon(16, 12, -50); } }),
  L({ id: 'lavacrown', name: 'Lava-kronen', en: 'Lava Crown', music: 'lava', gadget: null, boss: 'vulkan', bossName: 'VULKAN-MECHA', card: ['#ff3a1a', '#5a0a2a'], env: env('fire', { skyTop: '#2a0520', skyHor: '#ff4a1a' }),
    build(W) { const C = course(W, FIRE, 1501); C.start(6, { cable: true }).isle(5, { bot: 1, enemy: 'crab', high: 'bot' }).mover().isle(5, { bot: 1, golden: 1, piece: 1 }).bridge(12, { laser: 1, bot: 1 }).isle(5, { bot: 1, crates: 2 }).arena('vulkan', { style: 'basalt', pillar: pillarBasalt, toast: 'boss3', eq: ['#ff7a1a', '#ffd23f'] }).done();
      W.volcanoBackdrop(); } }),
  // ---- Galakse 4 · Stjerne-riket ----
  L({ id: 'moonbase', name: 'Måne-basen', en: 'Moon Base', music: 'space', gadget: null, card: ['#b8b2d0', '#5a3aa8'], env: env('space'),
    build(W) { const C = course(W, MOON, 1601); C.start(6, { cable: true }).isle(5, { bot: 1, high: 'bot' }).hops(3).isle(6, { bot: 1, enemy: 'crab', crates: 2, golden: 1 }).springUp().isle(5, { bot: 1, cable: 1, piece: 1 }).bridge(12, { enemy: 'spiky' }).isle(6, { goal: 1, bot: 1 }).done();
      W.spaceBackdrop(); W.orbitRing(0, 3, -4, 3.2, '#7ff0ff'); } }),
  L({ id: 'saturn', name: 'Saturn-ringene', en: 'Saturn Rings', music: 'space', gadget: 'turbo', card: ['#ffd23f', '#ff8a5a'], env: env('space', { skyHor: '#a84a8a' }),
    build(W) { const C = course(W, SATURN, 1701); C.start(5).bridge(16, { boost: 1, laser: 1 }).isle(5, { bot: 1, cable: 1 }).ring().isle(6, { bot: 1, high: 'bot', golden: 1 }).bridge(14, { wall: 1, enemy: 'spiky' }).isle(5, { bot: 1, piece: 1, crates: 2, cable: 1 }).mover().isle(6, { goal: 1, bot: 1 }).done();
      W.spaceBackdrop(); for (let i = 0; i < 10; i++) W.asteroid((i % 2 ? 1 : -1) * (14 + (i * 7) % 12), 2 + (i * 5) % 9, -8 - i * 10, 0.8 + (i % 3) * 0.6); W.orbitRing(0, 8, -60, 18, '#ffd23f'); } }),
  L({ id: 'clocktower', name: 'Klokke-tårnet', en: 'Clock Tower', music: 'clock', gadget: 'magnet', card: ['#ffc23a', '#b86a2a'], env: env('clock'),
    build(W) { const C = course(W, CLOCK, 1801); C.start(6, { cable: true }).spinner(4).isle(5, { bot: 1, enemy: 'crab' }).magnet().isle(6, { bot: 1, high: 'bot', golden: 1, crates: 2 }).lift(6).isle(5, { bot: 1, cable: 1, piece: 1, laser: 1 }).spinner(3.5).isle(6, { goal: 1, bot: 1 }).done();
      W.clockBackdrop(); W.balloon(-15, 12, -40); } }),
  L({ id: 'neonway', name: 'Neon-motorveien', en: 'Neon Highway', music: 'neon', gadget: 'turbo', card: ['#40e8ff', '#ff4fd8'], env: env('neon'),
    build(W) { const C = course(W, NEONT, 1901); C.start(5, { cable: true }).bridge(18, { boost: 1, laser: 1, enemy: 'spiky' }).isle(5, { bot: 1, high: 'bot' }).bridge(14, { wall: 1 }).isle(5, { bot: 1, golden: 1, crates: 2 }).ring().isle(6, { bot: 1, cable: 1, piece: 1, enemy: 'hover' }).mover().isle(6, { goal: 1, bot: 1 }).done();
      W.neonBackdrop(); } }),
  L({ id: 'starcrown', name: 'Stjerne-kronen', en: 'Starlight Citadel', music: 'space', gadget: null, boss: 'emperor', bossName: 'STJERNE-KEISEREN', card: ['#3a2aa8', '#ffd23f'], env: env('citadel'),
    build(W) { const C = course(W, CITADEL, 2001); C.start(6, { cable: true }).hops(2).isle(5, { bot: 1, high: 'bot' }).bridge(12, { laser: 1, bot: 1 }).isle(5, { bot: 1, golden: 1, piece: 1, crates: 2 }).mover().isle(5, { bot: 1, enemy: 'hover' }).arena('emperor', { style: 'cosmic', pillar: pillarGold, toast: 'boss4', eq: ['#ffd23f', '#a26bff'] }).done();
      W.spaceBackdrop(); W.orbitRing(0, 14, -60, 22, '#ffd23f'); W.orbitRing(0, 12, -60, 26, '#a26bff'); } }),
];
