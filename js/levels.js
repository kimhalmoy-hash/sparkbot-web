// Galakse 1–4: kurs-bygger + 16 nye håndlagde baner (4, 6–20).
import { rng } from './tex.js';

const BOTC = ['#ff7eb6', '#ffd23f', '#7ce36b', '#a18bff', '#3fd0ff', '#ff9a2e', '#ff5f7a', '#2ed3a0'];
// Kurs-bygger: holder styr på forrige landingsflate og sjekker at hopp er rettferdige.
// Sporer fotavtrykk (øyer, broer, heiser) så sidesoner aldri overlapper resten av banen.
export function track(W) {
  if (W.foot) return W; const foot = []; const P = Object.create(W); P.foot = foot;
  P.island = (x, y, z, r, st, o) => { foot.push({ x, y, z, r }); return W.island(x, y, z, r, st, o); };
  P.box = (x, y, z, w, d, st, o) => { const n = Math.max(1, Math.round(Math.max(w, d) / 1.5)); for (let i = 0; i <= n; i++) { const t = i / n - 0.5; foot.push(w >= d ? { x: x + t * w, y, z, r: d / 2 } : { x, y, z: z + t * d, r: w / 2 }); } return W.box(x, y, z, w, d, st, o); };
  P.mover = (x, y, z, w, d, st, o = {}) => { const a = o.amp || 0; for (const s of [-1, 0, 1]) foot.push({ x: x + (o.axis === 'x' ? s * a : 0), y: y + (o.axis === 'y' ? (s + 1) * a : 0), z: z + (o.axis === 'z' ? s * a : 0), r: Math.max(w, d) / 2 + 0.3 }); return W.mover(x, y, z, w, d, st, o); };
  P.spinner = (x, y, z, r, o) => { foot.push({ x, y, z, r }); return W.spinner(x, y, z, r, o); };
  P.decorIsland = (x, y, z, r) => { foot.push({ x, y, z, r }); return W.decorIsland(x, y, z, r); };
  return P;
}
// Kurs-bygger: holder styr på forrige landingsflate og sjekker at hopp er rettferdige.
// Åpen verden: plaza() = stor torg-øy med sjekkpunkt og landemerke, side() = valgfri sidesone (skattebukt, blinkbane, slagmark) med steg, bro eller ferje.
export function course(W, T, seed, opts = {}) {
  W = track(W); const foot = W.foot;
  const r = rng(seed);
  const C = { route: [], last: null, via: null, sp: null, p: { x: 0, y: 0, z: 0, r: 0 }, bots: 0, golden: 0, pieces: 0, cables: 0, toys: 0, lr: 1, nextGap: null, nextDy: null, mid: 0, toasted: {}, sides: [], sidePref: -1, cps: 0, pockets: 0 };
  const maxX = opts.maxX ?? T.maxX ?? 27;
  const err = m => console.error('[bane ' + seed + '] ' + m);
  const toastOnce = (key, x, y, z, rad = 2.8) => { if (!['turbo', 'magnet', 'boost', 'spinner'].includes(key) || C.toasted[key]) return; C.toasted[key] = 1; W.toast(x, y, z, rad, key, { once: true }); };
  // Pynt legges ut til slutt (i done()) så den aldri sperrer inngangen til en sidesone.
  const decoQ = [], exits = [];
  function deco(x, y, z, R, n) { decoQ.push([x, y, z, R, n]); }
  const blocked = (x, y, z, rad = 3.0) => exits.some(e => Math.abs(e.y - y) < 1.5 && Math.hypot(e.x - x, e.z - z) < rad);
  function decoNow(x, y, z, R, n) { if (!T.deco) return; const k = n ?? Math.max(2, Math.round(R * 0.9)); for (let i = 0; i < k; i++) { const sd = i % 2 ? 1 : -1; const a = (r() - 0.5) * 1.7; const d = R * (0.72 + r() * 0.14); const px = x + sd * Math.cos(a) * d, pz = z + Math.sin(a) * d; if (blocked(px, y, pz)) continue; T.deco(W, px, y, pz, r, i); } }
  const isl = (x, y, z, R, style, o) => W.island(x, y, z, R, style, o);
  const BOT = (x, y, z) => { W.bot(x, y, z, { color: BOTC[C.bots % 8] }); C.bots++; };
  function squad(x, y, z, R, n, skip) { const types = ['crab', 'spiky', 'hover']; for (let k = 0; k < n; k++) { const type = types[(k + (skip ? 1 : 0)) % 3]; const ez = z + R * (0.4 - 0.4 * k); const w = R * 0.6; W.enemy(type, x, type === 'hover' ? y + 1.6 : y, ez, { a: [x - w, ez], b: [x + w, ez], color: T.enemyCol }); } }
  function reward(o, x, y, z) { if (o.bot) BOT(x, y, z); if (o.golden) { W.bot(x + (o.bot ? 1.3 : 0), y, z, { golden: true }); C.golden++; } if (o.piece) { W.piece(x - (o.bot || o.golden ? 1.3 : 0), y + 0.9, z); C.pieces++; } }
  Object.assign(C, {
    start(R = 6, o = {}) {
      isl(0, 0, 0, R, T.style, { depth: 5 }); deco(0, 0, 0, R, Math.round(R * 1.2));
      W.toy(R * 0.42, 0, -R * 0.3, T.toy); C.toys++;
      W.coinLine(0, 0.7, -1.2, 0, 0.7, -R + 1, 3);
      if (o.cable) { W.cable(-R * 0.45, 0, -R * 0.4); C.cables++; }
      if (o.crate !== false) W.crate(-R * 0.5, 0, R * 0.3, { coins: 4 });
      C.p = { x: 0, y: 0, z: 0, r: R }; C.last = C.p; return C;
    },
    at(x, y, z, R) { C.p = { x, y, z, r: R }; C.last = C.p; return C; },
    isle(R, o = {}) {
      const special = C.nextGap !== null; const gap = special ? C.nextGap : (o.gap ?? 3); const dy = C.nextDy !== null ? C.nextDy : (o.dy ?? 0); C.nextGap = C.nextDy = null;
      if (!special) { const lim = dy > 0.7 ? 3.4 : dy > 0 ? 4.0 : 4.6; if (gap > lim) err('for langt hopp ' + gap); if (dy > 1.6) err('for høyt steg ' + dy); }
      const p = C.p; const D = p.r + gap + R; const x = o.x ?? p.x; const lat = x - p.x; if (Math.abs(lat) > D * 0.55) err('for skrått');
      const z = p.z - Math.sqrt(Math.max(0.01, D * D - lat * lat)); const y = p.y + dy;
      isl(x, y, z, R, o.style || T.style, { depth: o.depth || 4 });
      C.route.push({ from: C.last, to: { x, y, z, r: R }, via: special ? (C.via || 'special') : 'jump', sp: C.sp }); C.via = null; C.sp = null;
      if (gap > 0.6 && !o.noCoins) { const ux = (x - p.x) / D, uz = (z - p.z) / D; const n = Math.max(3, Math.round(gap / 1.3) + 1); W.coinArc(p.x + ux * (p.r - 0.2), p.y + 0.9, p.z + uz * (p.r - 0.2), x - ux * (R - 0.5), y + 0.9, z - uz * (R - 0.5), n, 1.2 + gap * 0.15); }
      if (!o.bare) deco(x, y, z, R, R >= 7 ? Math.round(R * 1.3) : undefined);
      const sd = C.lr; C.lr = -C.lr;
      if (o.bot) BOT(x + sd * R * 0.4, y, z + R * 0.1);
      if (o.enemy) { const [type, col] = Array.isArray(o.enemy) ? o.enemy : [o.enemy]; const ez = z - R * 0.2; W.enemy(type, x, type === 'hover' ? y + 1.6 : y, ez, { a: [x - R * 0.55, ez], b: [x + R * 0.55, ez], color: col || T.enemyCol }); if (type === 'crab') toastOnce('enemy', x, y, z + R * 0.6); }
      if (o.squad) squad(x, y, z - R * 0.05, R, o.squad, !!o.enemy);
      if (o.crates) for (let i = 0; i < o.crates; i++) W.crate(x - sd * R * 0.5, y, z - R * 0.3 + i * 1.15, { coins: 5 });
      if (o.chest) W.chest(x - sd * R * 0.45, y, z + R * 0.45, { coins: o.chest });
      if (o.cable) { W.cable(x + sd * R * 0.5, y, z - R * 0.5); C.cables++; }
      if (o.toy) { W.toy(x - sd * R * 0.35, y, z + R * 0.5, T.toy); C.toys++; }
      if (o.piece) { W.piece(x - sd * R * 0.55, y + 0.9, z - R * 0.15); C.pieces++; }
      if (o.laser) { W.laser(x, y + 0.75, z, { mode: 'rotate', len: R - 0.4, speed: o.laser === true ? 1.0 : o.laser }); toastOnce('laser', x, y, z + R * 0.8, 2.2); }
      if (o.shroom || T.shroom) W.glowShroom(x - sd * R * 0.62, y, z + R * 0.25, 0.85);
      if (o.cp) { W.checkpoint(x + 1.6, y, z + R - 1.3); C.cps++; }
      if (o.mark) decoQ.push(['mark', x - sd * R * 0.6, y, z - R * 0.6, o.style || T.style, R >= 7 ? 2.6 : 2.1]);
      if (o.ringC || R >= 7) W.coinRing(x, y + 0.9, z, Math.min(2.6, R * 0.32), 10);
      if (o.high) { const sx = x + sd * (R - 1.3), hx = sx + sd * 4.4, hy = y + 6.0; W.spring(sx, y, z, { power: T.springPow || 22, kind: T.spring || 'pad' }); toastOnce('spring', sx, y, z, 2.6); isl(hx, hy, z, 2.6, o.highStyle || T.alt || T.style, { depth: 3 }); C.route.push({ from: { x, y, z, r: R }, to: { x: hx, y: hy, z, r: 2.6 }, via: 'spring', sp: { x: sx, y, z }, branch: 1 }); W.coinLine(sx, y + 2.2, z, sx + sd * 2, y + 6.5, z, 4);
        if (o.high === 'bot') { BOT(hx + sd * 0.7, hy, z); W.chest(hx - sd * 0.6, hy, z - 1, { coins: 12 }); }
        else if (o.high === 'piece') { W.piece(hx, hy + 0.9, z); C.pieces++; W.chest(hx + sd * 0.8, hy, z + 1, { coins: 16 }); }
        else W.chest(hx, hy, z, { coins: 20 }); }
      if (o.golden) { const gx = x - sd * (R + 3.3), gy = y - 0.6; isl(gx, gy, z, 2.3, o.goldStyle || T.alt || T.style, { depth: 3 }); C.route.push({ from: { x, y, z, r: R }, to: { x: gx, y: gy, z, r: 2.3 }, via: 'jump', branch: 1 }); W.bot(gx, gy, z, { golden: true }); C.golden++; if (T.deco) T.deco(W, gx - sd * 1.4, gy, z + 0.9, r, 1); W.coinLine(x - sd * (R - 0.6), y + 0.9, z, gx + sd * 1.2, gy + 0.9, z, 3); }
      if (o.goal) W.goal(x, y, z - R * 0.55);
      C.p = { x, y, z, r: R }; C.last = C.p; return C;
    },
    plaza(R = 8, o = {}) { return C.isle(R, Object.assign({ cp: 1, mark: 1 }, o)); },
    // Valgfri sidesone (løses i done() når hele hovedruta er kjent, så ingenting overlapper).
    side(kind, o = {}) { const A = Object.assign({}, C.p); if (!(A.r >= 3.5)) err('side krever øy'); const pref = o.dir || C.sidePref; C.sidePref = -C.sidePref; C.sides.push({ A, kind, o, pref }); return C; },
    hops(n, o = {}) { for (let i = 0; i < n; i++) { const zig = o.zig ? (i % 2 ? o.zig : -o.zig) : 0; C.isle(o.r || 2.1, { gap: o.gap || 2.6, dy: o.rise || 0, x: zig, style: o.style || T.alt || T.style, bare: true }); if (T.hopDeco) T.hopDeco(W, C.p.x, C.p.y, C.p.z, r, i); } return C; },
    bridge(len, o = {}) {
      const p = C.p, x = p.x, y = p.y, w = o.w || 3.6; const z0 = p.z - p.r + 0.3, zc = z0 - len / 2;
      W.box(x, y, zc, w, len, o.style || T.bridge, { h: 0.5 }); if (T.rail === 'posts') W.posts(x, y, zc, w, len - 0.4); else if (T.rail) W.rails(x, y, zc, w, len - 0.4, T.rail);
      W.coinLine(x, y + 0.7, z0 - 1.5, x, y + 0.7, z0 - len + 1.5, Math.max(3, Math.round(len / 2.2)));
      if (o.boost) { W.boostPad(x, y, z0 - 2, { dir: [0, 0, -1] }); toastOnce('boost', x, y, z0 - 1, 2.4); }
      if (o.laser) { W.laser(x, y + 1.4, zc + len * 0.18, { mode: 'sweepY', len: w + 1.4, speed: 1.2, amp: 1.0 }); if (len > 13) W.laser(x, y + 1.4, zc - len * 0.25, { mode: 'sweepY', len: w + 1.4, speed: 1.2, amp: 1.0, phase: 2 }); toastOnce('laser', x, y, z0 - 1.2, 2.2); }
      if (o.enemy) { const [type, col] = Array.isArray(o.enemy) ? o.enemy : [o.enemy]; W.enemy(type, x, type === 'hover' ? y + 1.6 : y, zc - len * 0.1, { a: [x - w * 0.3, zc + len * 0.1], b: [x + w * 0.3, zc - len * 0.3], color: col || T.enemyCol }); }
      if (o.wall) { W.crackWall(x, y, zc - len * 0.12, w + 0.2, 2.8); toastOnce('turbo', x, y, zc + len * 0.2, 3.2); }
      if (o.bot) BOT(x + w * 0.28, y, zc - len * 0.34);
      C.p = { x, y, z: z0 - len, r: 0 }; C.nextGap = o.open ? 2.5 : -0.3; C.nextDy = 0; C.via = 'bridge'; return C;
    },
    crumble(n, o = {}) { const p = C.p, y = p.y; let zc = 0; for (let i = 0; i < n; i++) { zc = p.z - p.r - 0.6 - 1.3 - i * 3.2; W.box(p.x + (i % 2 ? 0.6 : -0.6), y, zc, 2.6, 2.6, o.style || T.crumble || 'crystal', { h: 0.45, crumble: true }); }
      W.coinLine(p.x, y + 0.9, p.z - p.r - 1.9, p.x, y + 0.9, zc, n + 1); toastOnce('crumble', p.x, y, p.z - p.r + 1, 2.6); C.p = { x: p.x, y, z: zc, r: 1.3 }; C.nextGap = 0.6; C.nextDy = 0; C.via = 'crumble'; return C; },
    mover(o = {}) { const p = C.p, mz = p.z - p.r - 2.0 - 1.6; W.mover(p.x, p.y, mz, 3.2, 3.2, T.mover || T.bridge, { axis: 'x', amp: o.amp || 3, speed: o.speed || 0.7, phase: o.phase || 0 }); W.coinLine(p.x, p.y + 1.2, mz + 1, p.x, p.y + 1.2, mz - 1, 2); C.p = { x: p.x, y: p.y, z: mz, r: 1.6 }; C.nextGap = 2.0; C.nextDy = 0; C.via = 'mover'; return C; },
    lift(dy = 6) { const p = C.p, mz = p.z - p.r - 0.5 - 1.6; W.mover(p.x, p.y, mz, 3.2, 3.2, T.mover || T.bridge, { axis: 'y', amp: dy / 2, speed: 0.5, base: 'min' }); W.coinLine(p.x, p.y + 1.5, mz, p.x, p.y + dy, mz, 4); C.p = { x: p.x, y: p.y + dy, z: mz, r: 1.6 }; C.nextGap = 0.6; C.nextDy = 0; C.via = 'lift'; return C; },
    spinner(R = 4) { const p = C.p, z = p.z - p.r - 2.4 - R; W.spinner(p.x, p.y, z, R, { speed: 0.6 }); W.coinRing(p.x, p.y + 0.8, z, R * 0.6, 8); toastOnce('spinner', p.x, p.y, z, R); C.p = { x: p.x, y: p.y, z, r: R + 0.2 }; C.via = 'spinner'; return C; },
    ring(o = {}) { const p = C.p; W.ring(p.x, p.y + 3.0, p.z - p.r - 3.0, { dir: [0, 0.28, -1], power: 15 }); W.coinLine(p.x, p.y + 3.4, p.z - p.r - 5, p.x, p.y + 3.8, p.z - p.r - 8.5, 3); foot.push({ x: p.x, y: p.y + 2, z: p.z - p.r - 4.5, r: 3 }); C.nextGap = 7.5; C.nextDy = o.dy ?? 1.2; C.via = 'ring'; return C; },
    springUp() { const p = C.p; if (p.r < 3.5) err('springUp krever stor øy'); W.spring(p.x + 1.6, p.y, p.z - p.r + 3, { power: 25, kind: 'pad' }); W.coinLine(p.x + 1.4, p.y + 3, p.z - p.r + 1.5, p.x + 0.8, p.y + 7.5, p.z - p.r - 1.5, 4); C.nextGap = 2; C.nextDy = 8; C.via = 'spring'; C.sp = { x: p.x + 1.6, y: p.y, z: p.z - p.r + 3 }; return C; },
    magnet() { const p = C.p; if (p.r < 4) err('magnet krever stor øy'); const id = 'mag' + (C.mid++), e = p.z - p.r; W.pylon(p.x + 2.6, p.y, e + 1.2, id); toastOnce('magnet', p.x + 2.6, p.y, e + 1.2, 3.4);
      for (let i = 0; i < 3; i++) { W.magnetBox(p.x, p.y, e - 2.6 - i * 4.8, 3, 4.6, id); foot.push({ x: p.x, y: p.y, z: e - 2.6 - i * 4.8, r: 2.4 }); } W.coinLine(p.x, p.y + 0.9, e - 2, p.x, p.y + 0.9, e - 13, 5); C.p = { x: p.x, y: p.y, z: e - 14.5, r: 0 }; C.nextGap = -0.3; C.nextDy = 0; C.via = 'magnet'; return C; },
    arena(kind, A = {}) {
      const p = C.p; if (p.r < 5) err('arena krever øy r5'); W.spring(p.x, p.y, p.z - p.r + 2, { power: 25, kind: 'pad' }); W.toast(p.x, p.y, p.z - p.r + 3, 2.4, A.toast || 'boss', { once: true });
      const x = p.x, ay = p.y + 6, cz = p.z - p.r + 0.5 - 12.5; isl(x, ay, cz, 12.5, A.style || T.arena || T.style, { depth: 5, arena: true }); foot.push({ x, y: ay, z: cz, r: 14 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; A.pillar(W, x + Math.cos(a) * 13.6, ay, cz + Math.sin(a) * 13.6, i); }
      W.boss(x, ay, cz - 2, 12, { kind }); W.eqRing(x, ay, cz, 12.1, 36, A.eq);
      W.toy(x - 5, ay, cz + 4, T.toy); C.toys++; W.cable(x - 7, ay, cz + 6); C.cables++;
      C.route.push({ from: C.last, to: { x, y: ay, z: cz, r: 12.5 }, via: 'spring', sp: { x: p.x, y: p.y, z: p.z - p.r + 2 } }); C.p = { x, y: ay, z: cz, r: 12.5 }; return C;
    },
    done() {
      for (const q of C.sides) resolveSide(q);
      for (const q of decoQ) { if (q[0] === 'mark') { if (!blocked(q[1], q[2], q[3], 3.2)) W.bigMark(q[1], q[2], q[3], q[4], q[5]); } else decoNow(...q); }
      if (!opts.ext) { if (C.bots !== 5) err('mini-boter=' + C.bots); if (C.golden !== 1) err('gylne=' + C.golden); if (C.cables !== 2) err('kabler=' + C.cables); if (C.toys < 1) err('leker'); if (C.pieces !== 1) err('puslebiter=' + C.pieces); }
      if (W.setRoute) W.setRoute(C.route); if (W.setLayout) W.setLayout({ pockets: C.pockets, checkpoints: C.cps, sides: C.sides.map(q => q.kind) }); return C;
    },
  });
  // ---- sidesoner ----
  const same = (f, A) => Math.abs(f.x - A.x) < 0.01 && Math.abs(f.z - A.z) < 0.01 && Math.abs(f.y - A.y) < 0.01;
  const clear = (c, A, extra = []) => { if (Math.abs(c.x) + c.r > maxX) return false; for (const f of foot.concat(extra)) { if (A && same(f, A)) continue; if (Math.abs(f.y - c.y) > 7) continue; if (Math.hypot(f.x - c.x, f.z - c.z) < f.r + c.r + 1.1) return false; } return true; };
  function resolveSide(q) {
    const { A, kind, o } = q; const rs = 1.8, gap = o.gap || 2.3, dy = o.dy ?? 0;
    const tries = [];
    const vias = [o.via || 'stones']; if (vias[0] !== 'stones') vias.push('stones');
    for (const via of vias) for (const Rp of [o.r || 4.6, (o.r || 4.6) - 0.6]) for (const n of via === 'stones' ? [o.n ?? 2, 1, 3].filter((v, i, a) => a.indexOf(v) === i) : [1]) for (const sd of [q.pref, -q.pref]) for (const ang of via === 'stones' ? [0.3, -0.3, 0, 0.55, -0.55, 0.85, -0.85] : [0]) for (const f of o.perch ? [1, -1] : [1]) tries.push({ via, Rp, n, sd, ang, f });
    for (const t of tries) {
      const { via, Rp, n, sd, ang, f } = t; const ux = sd * Math.cos(ang), uz = -Math.sin(ang); const tx = -uz * f, tz = ux * f;
      const stones = []; let d = A.r; const len = o.len || (via === 'ferry' ? 7 : 8);
      if (via === 'stones') { for (let i = 0; i < n; i++) { d += gap + rs; stones.push({ x: A.x + ux * d, y: A.y, z: A.z + uz * d, r: rs }); d += rs; } d += gap + Rp; }
      else d += len + Rp;
      const P = { x: A.x + ux * d, y: A.y + (via === 'stones' ? dy : 0), z: A.z + uz * d, r: Rp };
      const span = []; if (via !== 'stones') { const k = Math.round(len / 1.5); for (let i = 1; i < k; i++) { const s = A.r + len * i / k; span.push({ x: A.x + ux * s, y: A.y, z: A.z + uz * s, r: 1.8 }); } }
      let perch = null, spring = null;
      if (o.perch) { const ps = -1; spring = { x: P.x + tx * ps * (Rp - 1.4) + ux * 1.6, z: P.z + tz * ps * (Rp - 1.4) + uz * 1.6 }; perch = { x: P.x + tx * ps * (Rp + 3.0), y: P.y + 6, z: P.z + tz * ps * (Rp + 3.0), r: 2.6 }; }
      let ok = true; const acc = [];
      for (const c of stones) { if (!clear(c, A, acc)) { ok = false; break; } acc.push(c); }
      if (ok) for (const c of span) if (!clear(c, A, acc)) { ok = false; break; }
      if (ok && !clear(P, A, acc)) ok = false;
      if (ok && perch && !clear(perch, A, acc)) ok = false; // egen lomme-øy er tiltenkt nabo (6 m under)
      if (!ok) continue;
      buildSide(A, kind, o, { via, stones, P, perch, spring, ux, uz, tx, tz, len, Rp }); return;
    }
    err('ingen plass for sidesone ' + kind + ' ved z=' + A.z.toFixed(1));
  }
  function buildSide(A, kind, o, G) {
    const { via, stones, P, perch, spring, ux, uz, tx, tz, len, Rp } = G; C.pockets++;
    exits.push({ x: A.x + ux * A.r, y: A.y, z: A.z + uz * A.r }, { x: P.x - ux * Rp, y: P.y, z: P.z - uz * Rp });
    const at = (u, t) => [P.x + ux * Rp * u + tx * Rp * t, P.z + uz * Rp * u + tz * Rp * t];
    const st = T.alt || T.style; let prev = A;
    const edge = (a, b) => { C.route.push({ from: a, to: b, via: 'jump', branch: 1 }); C.route.push({ from: b, to: a, via: 'jump', branch: 1, back: 1 }); };
    const arc = (a, b) => { const D = Math.hypot(b.x - a.x, b.z - a.z), vx = (b.x - a.x) / D, vz = (b.z - a.z) / D; W.coinArc(a.x + vx * (a.r - 0.3), a.y + 0.9, a.z + vz * (a.r - 0.3), b.x - vx * (b.r - 0.4), b.y + 0.9, b.z - vz * (b.r - 0.4), 3, 1.3); };
    if (via === 'stones') { stones.forEach((s, i) => { isl(s.x, s.y, s.z, s.r, st, { depth: 3 }); edge(prev, s); arc(prev, s); prev = s; }); isl(P.x, P.y, P.z, Rp, o.style || T.style, { depth: 4 }); edge(prev, P); arc(prev, P); }
    else {
      const x0 = A.x + ux * (A.r - 0.3), x1 = P.x - ux * (Rp - 0.3), cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
      isl(P.x, P.y, P.z, Rp, o.style || T.style, { depth: 4 });
      if (via === 'bridge') { W.box(cx, A.y, A.z, w, 3.2, T.bridge, { h: 0.5 }); W.coinLine(x0 + ux * 1.5, A.y + 0.7, A.z, x1 - ux * 1.5, A.y + 0.7, A.z, Math.max(3, Math.round(w / 2.2))); C.route.push({ from: A, to: P, via: 'bridge', branch: 1 }); C.route.push({ from: P, to: A, via: 'bridge', branch: 1, back: 1 });
        if (o.benemy !== false) W.enemy('spiky', cx, A.y, A.z, { a: [cx - w * 0.3, A.z], b: [cx + w * 0.3, A.z], color: T.enemyCol }); }
      else { const amp = Math.max(0.6, len / 2 - 1.6 - 0.25); W.mover(cx, A.y, A.z, 3.2, 3.2, T.mover || T.bridge, { axis: 'x', amp, speed: 0.55, phase: r() * 6 }); W.coinLine(cx - 1, A.y + 1.2, A.z, cx + 1, A.y + 1.2, A.z, 3); C.route.push({ from: A, to: P, via: 'mover', branch: 1, ferry: { gapA: +(len / 2 - amp - 1.6).toFixed(2), gapB: +(len / 2 - amp - 1.6).toFixed(2), amp: +amp.toFixed(2), axis: 'x', cx: +cx.toFixed(2), z: +A.z.toFixed(2) } }); }
    }
    deco(P.x, P.y, P.z, Rp);
    const [rx, rz] = at(0.2, -0.45); reward(o, rx, P.y, rz);
    if (kind === 'cove') {
      const [cx, cz] = at(0.5, -0.1); W.chest(cx, P.y, cz, { coins: o.chest || 25 });
      for (let k = 0; k < 3; k++) { const [x, z] = at(-0.42, 0.25 + k * 0.22); W.crate(x, P.y, z, { coins: 5 }); }
      const [ea, eza] = at(0.05, -0.5), [eb, ezb] = at(0.05, 0.5); W.enemy(o.enemy || 'crab', ea, P.y, eza, { a: [ea, eza], b: [eb, ezb], color: T.enemyCol });
      W.coinRing(P.x, P.y + 0.9, P.z, Rp * 0.3, 8); const [mx, mz] = at(0.62, 0.45); W.bigMark(mx, P.y, mz, o.style || T.style, 2.2);
    } else if (kind === 'range') {
      const yaw = Math.atan2(-ux, -uz);
      for (const s of [-1, 1]) { const [x, z] = at(0.62, s * 0.35); W.rangeTarget(x, P.y, z, yaw); }
      { const [x, z] = at(0.3, 0.02); W.rangeStack(x, P.y, z, o.style || T.style); }
      for (const s of [-1, 1]) { const [x, z] = at(-0.45, s * 0.2); W.rangeItem(x, P.y, z, o.style || T.style); }
      for (let k = 0; k < 2; k++) { const [x, z] = at(-0.1 + k * 0.24, 0.55); W.crate(x, P.y, z, { coins: 5 }); }
      { const [a1, b1] = at(-0.6, -0.1), [a2, b2] = at(0.1, -0.1); W.coinLine(a1, P.y + 0.9, b1, a2, P.y + 0.9, b2, 4); }
      const [mx, mz] = at(-0.15, -0.72); W.bigMark(mx, P.y, mz, o.style || T.style, 2.0);
    } else {
      const types = ['crab', 'spiky', 'hover'];
      for (let k = 0; k < (o.n2 || 3); k++) { const u = -0.4 + k * 0.4; const [a1, z1] = at(u, -0.55), [b1, z2] = at(u, 0.55); const type = types[k % 3]; W.enemy(type, a1, type === 'hover' ? P.y + 1.6 : P.y, z1, { a: [a1, z1], b: [b1, z2], color: T.enemyCol }); }
      const [cx, cz] = at(0.62, 0.05); W.chest(cx, P.y, cz, { coins: o.chest || 30 }); W.coinRing(P.x, P.y + 0.9, P.z, Rp * 0.5, 10);
      const [mx, mz] = at(-0.1, 0.75); W.bigMark(mx, P.y, mz, o.style || T.style, 2.0);
    }
    if (perch) { exits.push({ x: spring.x, y: P.y, z: spring.z });
      W.spring(spring.x, P.y, spring.z, { power: T.springPow || 22, kind: T.spring || 'pad' }); isl(perch.x, perch.y, perch.z, perch.r, T.alt || T.style, { depth: 3 });
      W.coinLine(spring.x, P.y + 2.2, spring.z, (spring.x + perch.x) / 2, P.y + 6.5, (spring.z + perch.z) / 2, 4);
      C.route.push({ from: P, to: perch, via: 'spring', sp: { x: spring.x, y: P.y, z: spring.z }, branch: 1 }); C.route.push({ from: perch, to: { x: P.x + tx * 0.5 - ux * 0.8, y: P.y, z: P.z + tz * 0.5 - uz * 0.8, r: Rp - 1.2 }, via: 'jump', branch: 1, back: 1 }); // landingspunkt utenfor fjærens linje
      const pr = o.perch; if (pr === 'bot') { BOT(perch.x + ux * 1.3, perch.y, perch.z + uz * 1.3); W.chest(perch.x - ux * 1.4, perch.y, perch.z - uz * 1.4, { coins: 14 }); }
      else if (pr === 'piece') { W.piece(perch.x, perch.y + 0.9, perch.z); C.pieces++; W.chest(perch.x + ux * 1.4, perch.y, perch.z + uz * 1.4, { coins: 16 }); }
      else if (pr === 'golden') { W.bot(perch.x, perch.y, perch.z, { golden: true }); C.golden++; }
      else W.chest(perch.x + ux * 1.4, perch.y, perch.z + uz * 1.4, { coins: 22 });
    }
  }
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
const CAVE = Object.assign({}, ICE, { style: 'ice', alt: 'snow', shroom: true, maxX: 27, deco(W, x, y, z, r, i) { if (i % 2) W.crystal(x, y, z, 0.7 + r() * 0.6, pick(r, ['#3fffb0', '#7ff0ff', '#c07bff', '#ff7cf0'])); else W.pine(x, y, z, 0.75); } });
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
const NEONT = { maxX: 27, style: 'neon', alt: 'neon', bridge: 'neon', rail: '#40e8ff', mover: 'neon', crumble: 'glass', toy: 'holo', enemyCol: '#40e8ff', spring: 'pad',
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


// Temaer for de håndlagde banene (1, 2, 3, 5) sine nye åpen-verden-utvidelser.
const SUNNY = { style: 'grass', alt: 'sand', bridge: 'wood', rail: 'posts', mover: 'wood', crumble: 'glass', toy: 'ball', enemyCol: '#ff6a5a', spring: 'mushroom',
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.palm(x, y, z, 0.8 + r() * 0.3); else if (k === 1) W.rock(x, y, z, 0.5 + r() * 0.3); else W.flowers(x, y, z, 1.3, 6); },
  hopDeco(W, x, y, z, r) { W.flowers(x, y, z, 1.2, 4); } };
const SKY = { style: 'brass', alt: 'cloud', bridge: 'brass', rail: '#ffd23f', mover: 'brass', crumble: 'glass', toy: 'orb', enemyCol: '#5aa8ff', spring: 'pad',
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.lamp(x, y, z); else if (k === 1) { W.pipe(x, y, z, 1.6); W.steam(x, y + 0.9, z); } else W.lamp(x, y, z); } };
const JUNGLE = { style: 'jungle', alt: 'rune', bridge: 'wood', rail: 'posts', mover: 'wood', crumble: 'crystal', toy: 'spore', enemyCol: '#ff4fa8', spring: 'flower', shroom: true, maxX: 27,
  deco(W, x, y, z, r, i) { const k = i % 3; if (k === 0) W.fern(x, y, z, 0.9 + r() * 0.3); else if (k === 1) W.crystal(x, y, z, 0.7 + r() * 0.5, pick(r, ['#3ff7e0', '#ff5ee8'])); else W.fern(x, y, z, 0.8); },
  hopDeco(W, x, y, z, r, i) { if (i % 2) W.crystal(x + 1, y, z, 0.4, '#3ff7e0'); } };
const NEONH = Object.assign({}, NEONT, { style: 'neon', alt: 'neon' });
export const THEMES = { SUNNY, SKY, JUNGLE, NEONH, CORAL, ICE, CAVE, HARBOR, FIRE, PIPES, CANDY, RAINBOW, MOON, SATURN, CLOCK, NEONT, CITADEL };
export const PILLARS = { crystal: (W, x, y, z, i) => W.crystal(x, y, z, 1.4, i % 2 ? '#8fe8ff' : '#c9b8ff'), neon: (W, x, y, z, i) => W.neonPillar(x, y, z, i % 2 ? '#ff4fd8' : '#40e8ff', 2.2) };

export const CORAL_LEVEL = L({ id: 'coral', name: 'Korall-lagunen', en: 'Coral Lagoon', music: 'coral', gadget: null, card: ['#2fe0d0', '#ff8ab0'], env: env('coral'),
  build(W) { const C = course(W, CORAL, 401); C.start(7, { cable: true }).side('range', { n: 1 }).hops(3, { zig: 1.4 }).isle(5, { bot: 1, enemy: 'crab', crates: 2 }).bridge(12, { enemy: 'spiky' }).plaza(8, { squad: 2, high: 'bot', chest: 14 }).side('cove', { golden: 1, perch: 'chest' }).side('range', { via: 'bridge', bot: 1 }).mover().mover({ phase: Math.PI }).isle(5, { bot: 1, laser: 1.0, cable: 1 }).hops(2, { rise: 0.6 }).plaza(7, { crates: 2, enemy: 'hover' }).side('brawl', { piece: 1, bot: 1, via: 'ferry' }).ring().isle(6, { goal: 1, toy: 1, gap: 3 }).done();
    W.decorIsland(36, -1, -40, 8); W.decorIsland(-36, -1, -95, 9); W.birds(0, 20, -60, 28, 6); W.butterflies(0, 0, -1, 4.5, 3); } });

export const NEW_LEVELS = [
  // ---- Galakse 2 · Nordlys-kvadranten ----
  L({ id: 'glacier', name: 'Isbre-toppen', en: 'Glacier Peak', music: 'ice', gadget: null, card: ['#5fe8ff', '#a8b8ff'], env: env('ice'),
    build(W) { const C = course(W, ICE, 601); C.start(7, { cable: true }).side('range', { n: 1 }).hops(2).isle(5, { bot: 1, enemy: 'crab' }).crumble(4).plaza(8, { high: 'bot', crates: 2, squad: 2 }).side('cove', { golden: 1, perch: 'chest' }).springUp().isle(6, { bot: 1, enemy: 'hover', cp: 1 }).side('range', { via: 'bridge', bot: 1 }).bridge(14, { enemy: 'spiky', laser: 1 }).isle(5, { cable: 1 }).hops(3, { zig: 1.4 }).plaza(7.5, { crates: 2 }).side('brawl', { piece: 1, bot: 1, via: 'ferry' }).ring().isle(6, { goal: 1, toy: 1 }).done();
      W.mountainsBackdrop('#4a7ad8'); W.auroraBackdrop(); W.icicleArch(0, 0, -5.8, 1); } }),
  L({ id: 'snowbridges', name: 'Snøstorm-broene', en: 'Blizzard Bridges', music: 'ice', gadget: 'turbo', card: ['#9fd8ff', '#5f7aff'], env: env('ice', { skyHor: '#8fc8ff', fog: '#b8d8f8', particles: 'snow' }),
    build(W) { const C = course(W, ICE, 701); C.start(6).side('cove', { n: 1 }).bridge(16, { boost: 1, laser: 1 }).isle(5, { bot: 1, cable: 1 }).bridge(14, { wall: 1, bot: 1 }).plaza(8, { high: 'piece', enemy: 'crab', crates: 2 }).side('range', { bot: 1 }).side('brawl', { via: 'bridge', chest: 20 }).hops(3, { rise: 0.8 }).isle(6, { cable: 1, cp: 1 }).side('cove', { golden: 1, perch: 'bot' }).mover().isle(5, { bot: 1, enemy: 'spiky' }).hops(2, { zig: 1.4 }).plaza(7.5, { squad: 2, crates: 2 }).ring().isle(6, { goal: 1, toy: 1 }).done();
      W.mountainsBackdrop('#5a8ae8'); W.icicleArch(0, 0, -4.8, 0.9); } }),
  L({ id: 'auroracave', name: 'Nordlys-grotten', en: 'Aurora Grotto', music: 'cave', gadget: 'magnet', card: ['#3fffb0', '#7a5cff'], env: env('cave'),
    build(W) { const C = course(W, CAVE, 801); C.start(7, { cable: true }).side('range', { n: 1 }).isle(5, { bot: 1, laser: 1 }).magnet().plaza(8, { enemy: 'spiky', crates: 2 }).side('cove', { golden: 1, perch: 'chest' }).side('brawl', { bot: 1, via: 'ferry' }).crumble(3).isle(5, { high: 'bot' }).hops(2, { rise: 0.7 }).plaza(7, {}).side('range', { via: 'bridge', bot: 1 }).springUp().isle(5, { cable: 1, piece: 1, enemy: 'hover' }).bridge(10).isle(6, { goal: 1, bot: 1 }).done();
      W.auroraBackdrop(['#3fffb0', '#ff7cf0', '#5fd0ff']); W.jungleBackdrop(); } }),
  L({ id: 'penguins', name: 'Pingvin-havna', en: 'Penguin Harbor', music: 'ice', gadget: null, card: ['#ff8a5a', '#5fd8ff'], env: env('ice', { skyHor: '#ffc8a0', skyTop: '#2a5adf', hemiGround: '#ff9a6a' }),
    build(W) { const C = course(W, HARBOR, 901); C.start(7, { cable: true }).side('cove', { n: 1 }).hops(2).plaza(8, { high: 'bot', crates: 2, squad: 2 }).side('range', { bot: 1 }).mover().isle(5, { bot: 1, enemy: 'crab' }).bridge(12, { enemy: 'spiky', bot: 1 }).plaza(8, { laser: 1 }).side('cove', { golden: 1, via: 'ferry', perch: 'piece' }).side('brawl', { via: 'bridge', chest: 20 }).hops(3, { zig: 1.4 }).isle(5, { cable: 1 }).hops(2).isle(6, { goal: 1, bot: 1, toy: 1 }).done();
      W.mountainsBackdrop('#3a6ad0'); W.birds(0, 18, -60, 26, 5); } }),
  L({ id: 'frostfort', name: 'Frost-borgen', en: 'Frost Fortress', music: 'ice', gadget: null, boss: 'frost', bossName: 'FROST-GOLEMEN', card: ['#8fe8ff', '#2a3aa8'], env: env('cave', { skyHor: '#3a9ae8', particles: 'snow' }),
    build(W) { const C = course(W, ICE, 1001); C.start(7, { cable: true }).side('range', { n: 1 }).isle(5, { bot: 1, enemy: 'crab' }).bridge(12, { laser: 1, bot: 1 }).plaza(8, { high: 'bot', squad: 2 }).side('cove', { golden: 1 }).side('range', { via: 'bridge', piece: 1 }).hops(2, { rise: 0.6 }).isle(6, { crates: 2, cp: 1 }).side('brawl', { bot: 1, via: 'ferry' }).hops(2).isle(6, { bot: 1, cp: 1 }).arena('frost', { style: 'ice', pillar: pillarCrystal, toast: 'boss2', eq: ['#8fe8ff', '#ffffff'] }).done();
      W.mountainsBackdrop('#2a4ab8'); W.auroraBackdrop(); } }),
  // ---- Galakse 3 · Ild & Godteri ----
  L({ id: 'volcano', name: 'Vulkan-smia', en: 'Volcano Forge', music: 'lava', gadget: null, card: ['#ff7a1a', '#ffd23f'], env: env('fire'),
    build(W) { const C = course(W, FIRE, 1101); C.start(7, { cable: true }).side('range', { n: 1 }).hops(3, { rise: 0.6 }).plaza(8, { enemy: 'crab', crates: 2, high: 'bot' }).side('cove', { bot: 1, perch: 'chest' }).bridge(12, { enemy: 'spiky' }).isle(6, { bot: 1, laser: 1, cp: 1 }).side('cove', { golden: 1, via: 'ferry' }).mover().isle(5, { cable: 1 }).hops(2, { zig: 1.4 }).plaza(8, { squad: 3 }).side('range', { via: 'bridge', piece: 1 }).side('brawl', { bot: 1 }).ring().isle(6, { goal: 1, bot: 1 }).done();
      W.volcanoBackdrop(); W.forgeRing(0, 0, -5.5, 1.1); } }),
  L({ id: 'magmapipes', name: 'Magma-rørene', en: 'Magma Pipes', music: 'lava', gadget: 'turbo', card: ['#ff4a2a', '#b87333'], env: env('fire', { skyHor: '#ff5a3a', particles: 'lava' }),
    build(W) { const C = course(W, PIPES, 1201); C.start(6, { cable: true }).side('cove', { n: 1 }).bridge(14, { boost: 1, enemy: 'spiky' }).isle(6, { bot: 1, high: 'bot' }).mover().mover({ phase: Math.PI }).plaza(8, { crates: 2, squad: 2 }).side('cove', { golden: 1, perch: 'chest' }).side('range', { via: 'bridge', bot: 1 }).bridge(14, { wall: 1, laser: 1 }).plaza(7.5, { cable: 1, enemy: 'hover' }).side('brawl', { piece: 1, bot: 1, via: 'ferry' }).hops(2, { rise: 0.6 }).isle(5, {}).lift(6).isle(6, { goal: 1, bot: 1 }).done();
      W.volcanoBackdrop(); } }),
  L({ id: 'candy', name: 'Godteri-skyene', en: 'Candy Clouds', music: 'candy', gadget: null, card: ['#ff9ad8', '#9fffd8'], env: env('candy'),
    build(W) { const C = course(W, CANDY, 1301); C.start(7, { cable: true }).side('range', { n: 1 }).hops(3, { zig: 1.4 }).plaza(8, { high: 'bot', enemy: 'crab' }).side('cove', { bot: 1 }).springUp().plaza(8, { crates: 2, squad: 2 }).side('cove', { golden: 1, via: 'ferry', perch: 'chest' }).side('range', { via: 'bridge', bot: 1 }).bridge(12, { bot: 1, enemy: 'spiky' }).isle(5, { cable: 1, laser: 1 }).hops(2, { rise: 0.6 }).isle(6, { cp: 1 }).side('brawl', { piece: 1 }).ring().isle(6, { goal: 1, bot: 1 }).done();
      W.candyBackdrop(); W.butterflies(0, 0, -1, 4.5, 4); W.balloon(-26, 12, -30); W.balloon(27, 16, -80); W.balloon(-25, 22, -140); } }),
  L({ id: 'rainbow', name: 'Regnbue-stien', en: 'Rainbow Road', music: 'candy', gadget: 'magnet', card: ['#ff5a7a', '#5fb0ff'], env: env('candy', { skyTop: '#3f6aff', skyHor: '#ffe0f0' }),
    build(W) { const C = course(W, RAINBOW, 1401); C.start(7, { cable: true }).side('cove', { n: 1 }).crumble(4).isle(5, { bot: 1, enemy: 'hover' }).magnet().plaza(8, { high: 'piece', crates: 2 }).side('cove', { golden: 1 }).side('range', { via: 'bridge', bot: 1 }).spinner(4).isle(6, { cable: 1, cp: 1 }).side('brawl', { bot: 1, via: 'ferry' }).ring().isle(5, { bot: 1, laser: 1 }).hops(2, { zig: 1.4 }).plaza(7.5, { squad: 2 }).side('range', { n: 1, perch: 'chest' }).bridge(10).isle(6, { goal: 1, bot: 1 }).done();
      W.rainbowArch(0, 0, -6, 1.1); W.candyBackdrop(); W.balloon(27, 12, -50); W.balloon(-27, 18, -120); } }),
  L({ id: 'lavacrown', name: 'Lava-kronen', en: 'Lava Crown', music: 'lava', gadget: null, boss: 'vulkan', bossName: 'VULKAN-MECHA', card: ['#ff3a1a', '#5a0a2a'], env: env('fire', { skyTop: '#2a0520', skyHor: '#ff4a1a' }),
    build(W) { const C = course(W, FIRE, 1501); C.start(7, { cable: true }).side('range', { n: 1 }).isle(6, { bot: 1, enemy: 'crab', high: 'bot' }).mover().plaza(8, { squad: 2 }).side('cove', { golden: 1, perch: 'piece' }).side('brawl', { via: 'bridge' }).bridge(12, { laser: 1, bot: 1 }).isle(6, { crates: 2, cp: 1 }).side('cove', { bot: 1, via: 'ferry' }).hops(2, { rise: 0.6 }).isle(6, { bot: 1 }).arena('vulkan', { style: 'basalt', pillar: pillarBasalt, toast: 'boss3', eq: ['#ff7a1a', '#ffd23f'] }).done();
      W.volcanoBackdrop(); } }),
  // ---- Galakse 4 · Stjerne-riket ----
  L({ id: 'moonbase', name: 'Måne-basen', en: 'Moon Base', music: 'space', gadget: null, card: ['#b8b2d0', '#5a3aa8'], env: env('space'),
    build(W) { const C = course(W, MOON, 1601); C.start(7, { cable: true }).side('range', { n: 1 }).isle(5, { bot: 1, high: 'bot' }).hops(3).plaza(8, { enemy: 'crab', crates: 2 }).side('cove', { golden: 1, perch: 'chest' }).side('range', { via: 'ferry', bot: 1 }).springUp().plaza(7.5, { cable: 1 }).side('brawl', { piece: 1, bot: 1 }).bridge(12, { enemy: 'spiky' }).isle(6, { cp: 1 }).hops(2, { zig: 1.4 }).isle(6, { goal: 1, bot: 1 }).done();
      W.spaceBackdrop(); W.orbitRing(0, 3, -4, 3.2, '#7ff0ff'); } }),
  L({ id: 'saturn', name: 'Saturn-ringene', en: 'Saturn Rings', music: 'space', gadget: 'turbo', card: ['#ffd23f', '#ff8a5a'], env: env('space', { skyHor: '#a84a8a' }),
    build(W) { const C = course(W, SATURN, 1701); C.start(6).side('cove', { n: 1 }).bridge(16, { boost: 1, laser: 1 }).isle(5, { bot: 1, cable: 1 }).ring().plaza(8, { high: 'bot', squad: 2 }).side('cove', { golden: 1 }).side('range', { via: 'bridge', bot: 1 }).bridge(14, { wall: 1, enemy: 'spiky' }).plaza(7.5, { crates: 2, cable: 1 }).side('brawl', { piece: 1, via: 'ferry', perch: 'chest' }).hops(3, { rise: 0.6 }).isle(6, { bot: 1 }).mover().isle(6, { goal: 1, bot: 1 }).done();
      W.spaceBackdrop(); for (let i = 0; i < 14; i++) W.asteroid((i % 2 ? 1 : -1) * (27 + (i * 7) % 12), 2 + (i * 5) % 9, -8 - i * 11, 0.8 + (i % 3) * 0.6); W.orbitRing(0, 8, -80, 22, '#ffd23f'); } }),
  L({ id: 'clocktower', name: 'Klokke-tårnet', en: 'Clock Tower', music: 'clock', gadget: 'magnet', card: ['#ffc23a', '#b86a2a'], env: env('clock'),
    build(W) { const C = course(W, CLOCK, 1801); C.start(7, { cable: true }).side('range', { n: 1 }).spinner(4).isle(5, { bot: 1, enemy: 'crab' }).magnet().plaza(8, { high: 'bot', crates: 2 }).side('cove', { golden: 1, perch: 'chest' }).side('brawl', { bot: 1, via: 'bridge' }).lift(6).plaza(7.5, { cable: 1, laser: 1 }).side('range', { piece: 1, via: 'ferry' }).hops(2, { zig: 1.4 }).isle(5, { bot: 1 }).spinner(3.5).isle(6, { goal: 1, bot: 1 }).done();
      W.clockBackdrop(); W.balloon(-27, 12, -40); W.balloon(26, 20, -120); } }),
  L({ id: 'neonway', name: 'Neon-motorveien', en: 'Neon Highway', music: 'neon', gadget: 'turbo', card: ['#40e8ff', '#ff4fd8'], env: env('neon'),
    build(W) { const C = course(W, NEONT, 1901); C.start(6, { cable: true }).side('cove', { n: 1 }).bridge(18, { boost: 1, laser: 1, enemy: 'spiky' }).isle(6, { bot: 1, high: 'bot' }).bridge(14, { wall: 1 }).plaza(8, { crates: 2, squad: 2 }).side('cove', { golden: 1, via: 'ferry' }).side('range', { bot: 1 }).ring().plaza(7.5, { cable: 1, enemy: 'hover' }).side('brawl', { piece: 1, perch: 'chest' }).hops(3, { zig: 1.4 }).isle(5, { bot: 1 }).mover().isle(6, { goal: 1, bot: 1 }).done();
      W.neonBackdrop(); } }),
  L({ id: 'starcrown', name: 'Stjerne-kronen', en: 'Starlight Citadel', music: 'space', gadget: null, boss: 'emperor', bossName: 'STJERNE-KEISEREN', card: ['#3a2aa8', '#ffd23f'], env: env('citadel'),
    build(W) { const C = course(W, CITADEL, 2001); C.start(7, { cable: true }).side('range', { n: 1 }).hops(2).isle(6, { bot: 1, high: 'bot' }).bridge(12, { laser: 1, bot: 1 }).plaza(8, { crates: 2, squad: 3 }).side('cove', { golden: 1, perch: 'piece' }).side('range', { via: 'bridge' }).mover().isle(6, { cp: 1 }).side('brawl', { bot: 1, via: 'ferry' }).hops(2, { rise: 0.6 }).isle(6, { bot: 1, enemy: 'hover' }).arena('emperor', { style: 'cosmic', pillar: pillarGold, toast: 'boss4', eq: ['#ffd23f', '#a26bff'] }).done();
      W.spaceBackdrop(); W.orbitRing(0, 14, -80, 24, '#ffd23f'); W.orbitRing(0, 12, -80, 28, '#a26bff'); } }),
];

