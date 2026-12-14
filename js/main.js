import * as THREE from 'three';
import * as Game from './game.js';
import { WORLDS, GALAXIES } from './worlds.js';
import { initHub, enterHub, setHubMode, updateHub, renderHub, setHubBots, hubInfo, hubTap, wardrobeDrag, wardrobeReact, hubDebug, setHubEvents } from './hub.js';
import { unlockAudio, sfx, setMuted, isMuted, startMusic, hoverHum } from './audio.js';
import * as Arena from './arena.js';
import { initArenaUI, onShow as arenaOnShow, startOffline as arenaOffline, quick as arenaQuick, createRoom as arenaRoom, joinRoom as arenaJoin, arenaUIState, WIN_HATS } from './arenaui.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const ALL = params.has('alle');
if (Game.isTouch) document.body.classList.add('touch');

// ---------- Lagring ----------
const KEY = 'sparkbot_save_v1';
const blankW = () => ({ done: false, bots: [false, false, false, false, false], golden: false, piece: false, captain: false, best: 0 });
const blank = () => ({ v: 2, coins: 0, worlds: WORLDS.map(blankW), owned: { hat: ['ingen'], visor: ['cyan'], jet: ['blaa'], accent: ['kobolt'] }, eq: { hat: 'ingen', visor: 'cyan', jet: 'blaa', accent: 'kobolt' }, daily: { day: '', done: false } });
let save, raw = {}; try { raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; save = Object.assign(blank(), raw); } catch (e) { save = blank(); }
// Migrering: v1 hadde 4 verdener (Neon-borgen var nr. 4 – nå bane 5 etter Korall-lagunen)
if (!raw.v) { const o = save.worlds || []; if (o.length === 4) save.worlds = [o[0], o[1], o[2], blankW(), o[3]]; save.v = 2; }
while (save.worlds.length < WORLDS.length) save.worlds.push(blankW());
for (const k of ['hat', 'visor', 'jet', 'accent']) { if (!save.owned[k]) save.owned[k] = []; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const unlocked = i => ALL || i === 0 || save.worlds[i - 1].done || save.worlds[i].done;
const totalRescued = () => save.worlds.reduce((a, w) => a + w.bots.filter(Boolean).length, 0);

// ---------- Renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Game.isTouch ? 1.75 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.92; renderer.outputColorSpace = THREE.SRGBColorSpace;
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight, false));

// ---------- UI-hooks ----------
let toastT = 0;
function toast(text, ms = 2200) { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
let lastHud = {};
const hooks = {
  hud(h) {
    if (h.bots !== lastHud.bots || h.total !== lastHud.total) { $('hBotsN').textContent = h.bots + '/' + h.total; if (lastHud.bots !== undefined) pop('hBots'); }
    if (h.coins !== lastHud.coins) { $('hCoinsN').textContent = h.coins; pop('hCoins'); }
    if (h.hp !== lastHud.hp) $('hHearts').innerHTML = Array.from({ length: h.maxHp || 4 }, (_, i) => i).map(i => '<i class="heart' + (i < h.hp ? '' : ' off') + '"></i>').join('');
    $('hExtra').innerHTML = (h.golden ? '<span title="Gyllen bot">★</span>' : '') + (h.piece ? '<span title="Puslebit">✦</span>' : '');
    const gb = $('bGadget'); gb.hidden = !h.gadget; if (h.gadget) { $('gIco').textContent = h.gadget === 'turbo' ? '⚡' : '🧲'; $('gLbl').textContent = h.gadget === 'turbo' ? 'TURBO' : 'MAGNET'; }
    lastHud = Object.assign({}, h);
  },
  toast,
  shake: a => Game.shake(a),
  hintPulse: on => $('hintBtn').classList.toggle('glow', on),
  boss(hits, show) { const b = $('bossBar'); if (show === true) b.hidden = false; if (show === false) setTimeout(() => b.hidden = true, 1200); $('bossFill').style.width = ((3 - hits) / 3 * 100) + '%'; },
  complete: onComplete,
  grab(st) { const b = $('bGrab'); b.hidden = !st; b.classList.toggle('hold', st === 'hold'); $('grabLbl').textContent = st === 'hold' ? 'KAST' : 'PLUKK OPP'; $('grabIco').textContent = st === 'hold' ? '🚀' : '✋'; const tip = $('grabTip'); tip.hidden = !st || Game.isTouch; tip.innerHTML = st === 'hold' ? '<b>E</b> / <b>F</b> / <b>Shift</b> · Kast' : '<b>E</b> · Plukk opp'; },
};
function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }

Game.init(renderer, hooks);
let arenaFrom = 'title';
const hero = Game.buildHero(save.eq);
initHub(renderer, hero);
initArenaUI({ renderer, save: () => save, persist, show: n => show(n), toast, screen: () => screen, get from() { return arenaFrom; } });

// ---------- Skjermer ----------
let screen = 'title', hubTipShown = false;
// Garderobe: dra for å snu Sparkbot · Stjernebasen: trykk for å plukke opp og kaste
let wdDrag = null, hubPtr = null;
canvas.addEventListener('pointerdown', e => { unlockAudio(); if (screen === 'wardrobe') { wdDrag = { x: e.clientX, id: e.pointerId }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} } else if (screen === 'hub') hubPtr = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointermove', e => { if (wdDrag && e.pointerId === wdDrag.id) { wardrobeDrag(e.clientX - wdDrag.x); wdDrag.x = e.clientX; } });
const endWd = e => { if (wdDrag && e.pointerId === wdDrag.id) wdDrag = null; };
canvas.addEventListener('pointercancel', endWd);
canvas.addEventListener('pointerup', e => { endWd(e); if (screen === 'hub' && hubPtr && Math.hypot(e.clientX - hubPtr.x, e.clientY - hubPtr.y) < 14) { const r = hubTap(e.clientX, e.clientY); if (r === 'pick') sfx.grab(); else if (r === 'throw') sfx.toss(); } hubPtr = null; });
setHubEvents(ev => { if (ev === 'bullseye') { sfx.bullseye(); toast('BLINK! Mini-botene jubler! 🎯', 1600); } else if (ev === 'stack') { sfx.crate(); toast('KABOOM! Klossene ramler! 🧱', 1400); } else if (ev === 'land') sfx.thud(); });
function show(name) {
  screen = name;
  for (const id of ['title', 'hud', 'touch', 'hub', 'wardrobe', 'pause', 'complete', 'arenaMenu', 'arenaLobby', 'arenaHud', 'arenaEnd', 'arenaQuit', 'shareModal']) $(id).hidden = true;
  if (name === 'title') { $('title').hidden = false; enterHub('title'); setHubMode('title'); startMusic('hub'); refreshHubBots(); }
  if (name === 'hub') { if (!hubTipShown) { hubTipShown = true; setTimeout(() => { if (screen === 'hub') toast('Tips: Trykk på en leke på øya – Sparkbot plukker den opp. Trykk igjen for å kaste! 🥥', 3200); }, 900); } $('hub').hidden = false; enterHub('hub'); setHubMode('hub'); renderHubUI(); startMusic('hub'); refreshHubBots(); }
  if (name === 'wardrobe') { $('wardrobe').hidden = false; enterHub('wardrobe'); setHubMode('wardrobe'); renderWardrobe(); }
  if (name === 'play') { $('hud').hidden = false; if (Game.isTouch) $('touch').hidden = false; }
  if (name === 'pause') { $('hud').hidden = false; $('pause').hidden = false; }
  if (name === 'complete') { $('hud').hidden = false; $('complete').hidden = false; }
  if (name === 'arenaMenu' || name === 'arenaLobby') { $(name).hidden = false; enterHub('hub'); setHubMode('hub'); refreshHubBots(); if (name === 'arenaMenu') startMusic('hub'); }
  if (name === 'arena') { $('arenaHud').hidden = false; if (Game.isTouch) $('touch').hidden = false; }
  arenaOnShow(name);
  if (name !== 'play' && name !== 'pause' && name !== 'complete') { Game.S.active = false; hoverHum(false); }
}
function refreshHubBots() {
  const list = []; save.worlds.forEach(w => { w.bots.forEach(b => b && list.push('bot')); if (w.golden) list.push('golden'); if (w.captain) list.push('captain'); });
  setHubBots(list.slice(0, 26));
}
function startWorld(i) {
  if (!unlocked(i)) { sfx.deny(); toast('Fullfør ' + WORLDS[i - 1].name + ' først!', 1800); return; }
  $('bossBar').hidden = true; $('bossName').textContent = WORLDS[i].bossName || 'MECHA-BILLEN'; lastHud = {}; Game.loadWorld(i); hubGal = WORLDS[i].galaxy; show('play'); current = i;
  toast('Bane ' + (i + 1) + ': ' + WORLDS[i].name + (WORLDS[i].boss ? ' – BOSS!' : ' – redd 5 mini-boter!'), 2200);
}
let current = 0;

// ---------- Dagens stjerneutfordring ----------
const DAILY = [
  { type: 'coins', w: 0, n: 70, txt: 'Samle 70 mynter i Soløy-bukta' },
  { type: 'time', w: 0, n: 200, txt: 'Fullfør Soløy-bukta på under 3:20' },
  { type: 'enemies', w: 0, n: 4, txt: 'Slå ut 4 fiende-boter i Soløy-bukta' },
  { type: 'coins', w: 1, n: 70, txt: 'Samle 70 mynter i Sky-verkstedet' },
  { type: 'golden', w: 1, n: 1, txt: 'Finn den gylne boten i Sky-verkstedet' },
  { type: 'bots', w: 2, n: 5, txt: 'Redd alle 5 mini-botene i Krystall-jungelen' },
  { type: 'time', w: 4, n: 330, txt: 'Fullfør Neon-borgen på under 5:30' },
];
WORLDS.forEach((w, i) => { if (i === 3 || i > 4) DAILY.push(i % 3 === 0 ? { type: 'golden', w: i, n: 1, txt: 'Finn den gylne boten i ' + w.name } : i % 3 === 1 ? { type: 'coins', w: i, n: 60, txt: 'Samle 60 mynter i ' + w.name } : { type: 'bots', w: i, n: 5, txt: 'Redd alle 5 mini-botene i ' + w.name }); });
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function daily() {
  const d = new Date(); const idx = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) % DAILY.length; let c = Object.assign({}, DAILY[idx]);
  if (!unlocked(c.w)) c = c.type === 'time' ? { type: 'time', w: 0, n: 200, txt: 'Fullfør Soløy-bukta på under 3:20' } : { type: 'coins', w: 0, n: 60, txt: 'Samle 60 mynter i Soløy-bukta' };
  if (save.daily.day !== todayKey()) { save.daily = { day: todayKey(), done: false }; persist(); }
  return c;
}
function checkDaily(r) {
  const c = daily(); if (save.daily.done || r.wi !== c.w) return null; const s = r.stats; let ok = false;
  if (c.type === 'coins') ok = s.coins >= c.n; if (c.type === 'time') ok = s.time <= c.n; if (c.type === 'enemies') ok = s.enemies >= c.n; if (c.type === 'golden') ok = s.golden; if (c.type === 'bots') ok = r.rescued >= r.total;
  if (ok) { save.daily.done = true; save.coins += 150; persist(); return c; } return null;
}
function untilTomorrow() { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const m = Math.round((t - n) / 60000); return Math.floor(m / 60) + ' t ' + (m % 60) + ' min'; }

// ---------- Fullført ----------
function onComplete(r) {
  const w = save.worlds[r.wi]; w.done = true; r.bots.forEach((b, i) => { if (b) w.bots[i] = true; }); if (r.stats.golden) w.golden = true; if (r.stats.piece) w.piece = true; if (r.stats.captain) w.captain = true; if (!w.best || r.stats.time < w.best) w.best = Math.round(r.stats.time);
  save.coins += r.stats.coins; persist();
  const dc = checkDaily(r);
  show('complete');
  $('cTitle').textContent = WORLDS[r.wi].name + ' fullført!';
  $('cBots').innerHTML = r.bots.map((b, i) => '<i class="' + (b ? 'on' : '') + '" style="animation-delay:' + (i * 0.12) + 's">' + (b ? '🤖' : '?') + '</i>').join('') + (r.stats.golden ? '<i class="on" style="background:#ffe36b">★</i>' : '');
  const mm = Math.floor(r.stats.time / 60), ss = String(Math.floor(r.stats.time % 60)).padStart(2, '0');
  $('cInfo').innerHTML = 'Mini-boter reddet: <b>' + r.rescued + '/' + r.total + '</b><br>Mynter: <b>+' + r.stats.coins + '</b> · Tid: <b>' + mm + ':' + ss + '</b>' + (r.stats.piece ? '<br>✦ Stjerne-puslebit funnet!' : '') + (r.stats.captain ? '<br>⚓ ' + (WORLDS[r.wi].boss === 'emperor' ? 'Galakse-Kapteinen' : 'Kapteinen') + ' er reddet – takk, helt!' : '');
  const next = r.wi + 1 < WORLDS.length ? r.wi + 1 : -1;
  let nt = dc ? '🎉 Dagens stjerneutfordring klart! +150 mynter' : '';
  if (!nt) nt = r.rescued < r.total ? 'Neste mål: finn de ' + (r.total - r.rescued) + ' siste mini-botene i ' + WORLDS[r.wi].name + '!' : (next >= 0 ? 'Neste mål: ' + WORLDS[next].name + ' venter!' : 'Du har reddet hele stjernemannskapet! Pynt boten din i Garderoben.');
  $('cNext').textContent = nt;
  $('cGo').textContent = next >= 0 ? 'Neste verden ▶' : 'Til Stjernebasen ★';
  $('cGo').onclick = () => { sfx.click(); if (next >= 0) startWorld(next); else show('hub'); };
}

// ---------- Stjernebasen UI ----------
let hubGal = -1;
function renderHubUI() {
  $('hubCoins').textContent = save.coins;
  const tot = totalRescued(), gold = save.worlds.filter(w => w.golden).length, pcs = save.worlds.filter(w => w.piece).length;
  $('hubStats').innerHTML = 'Reddet mannskap: <b>' + tot + '/' + WORLDS.length * 5 + '</b> · Gylne boter: <b>' + gold + '/' + WORLDS.length + '</b> · Puslebiter: <b>' + pcs + '/' + WORLDS.filter(w => w.piece !== false).length + '</b>';
  if (hubGal < 0) { let hi = 0; WORLDS.forEach((w, i) => { if (unlocked(i)) hi = i; }); hubGal = WORLDS[hi].galaxy; }
  $('galTabs').innerHTML = GALAXIES.map((g, k) => { const lk = !unlocked(k * 5); const n = save.worlds.slice(k * 5, k * 5 + 5).reduce((a, w) => a + w.bots.filter(Boolean).length, 0); return '<button data-g="' + k + '" class="' + (k === hubGal ? 'on' : '') + (lk ? ' lk' : '') + '"><b>' + (lk ? '🔒' : g.ico) + ' Galakse ' + (k + 1) + '</b><small>' + g.name + ' · ' + n + '/25</small></button>'; }).join('');
  $('galTabs').querySelectorAll('button').forEach(b => b.onclick = () => { sfx.click(); hubGal = +b.dataset.g; renderHubUI(); });
  $('worlds').innerHTML = WORLDS.map((w, i) => { if (w.galaxy !== hubGal) return ''; const s = save.worlds[i]; const lk = !unlocked(i); return '<button class="wcard' + (lk ? ' locked' : '') + (w.boss ? ' boss' : '') + '" data-w="' + i + '" style="background:linear-gradient(135deg,' + w.card[0] + ',' + w.card[1] + ')"><div class="wn">' + (i + 1) + '. ' + w.name + (w.boss ? ' <span class="bt">BOSS</span>' : '') + '</div><div class="we">' + w.en + (w.gadget ? ' · ' + (w.gadget === 'turbo' ? '⚡ Turbo' : '🧲 Magnet') : '') + '</div><div class="wb"><span class="dots">' + s.bots.map(b => '<i class="' + (b ? 'on' : '') + '"></i>').join('') + '</span><b class="bcount">' + s.bots.filter(Boolean).length + '/5</b><span class="bdg' + (s.golden ? ' on' : '') + '" title="Gyllen bot">★</span>' + '<span class="bdg pz' + (s.piece ? ' on' : '') + '" title="Puslebit">✦</span>' + '</div>' + (lk ? '<span class="lock">🔒</span>' : s.done ? '<span class="done">✔</span>' : '') + '</button>'; }).join('');
  $('worlds').querySelectorAll('.wcard').forEach(b => b.onclick = () => { sfx.click(); startWorld(+b.dataset.w); });
  const c = daily();
  $('daily').innerHTML = '<b>★ Dagens stjerneutfordring</b>' + c.txt + ' · <b style="display:inline">+150</b>' + '<div class="dt">' + (save.daily.done ? '✔ Klart! Ny utfordring om ' + untilTomorrow() : 'Ny utfordring hver dag – kom tilbake i morgen!') + '</div>';
  $('daily').onclick = () => { if (!save.daily.done) { sfx.click(); startWorld(c.w); } };
}
// ---------- Garderobe ----------
const SHOP = {
  hat: { name: 'Hatter', items: [['ingen', 'Ingen', 0, '—'], ['blomst', 'Blomsterkrans', 60, '🌸'], ['kaptein', 'Kapteinslue', 90, '⚓'], ['nisse', 'Nisselue', 90, '🎅'], ['propell', 'Propell-lue', 120, '🌀'], ['viking', 'Vikinghjelm', 150, '🪖'], ['krone', 'Krone', 250, '👑'], ['polar', 'Polar-helt', 0, '❄️', 25], ['vulkan', 'Vulkan-ridder', 0, '🌋', 45], ['galakse', 'Galakse-ring', 0, '🪐', 70], ['stjerne', 'Galakse-konge', 0, '🌟', 100], ['kamphjelm', 'Kamp-hjelm', 0, '⚔️', 0, 1], ['lynkrone', 'Lyn-krone', 0, '⚡', 0, 3], ['mester', 'Arena-mester', 0, '🏆', 0, 10]] },
  visor: { name: 'Visir-farge', items: [['cyan', 'Cyan', 0], ['rosa', 'Rosa', 40], ['lime', 'Lime', 40], ['oransje', 'Oransje', 50], ['gull', 'Gull', 80]] },
  jet: { name: 'Jet-spor', items: [['blaa', 'Blå laser', 0], ['gronn', 'Grønn', 50], ['flamme', 'Flamme', 60], ['lilla', 'Lilla', 60], ['regnbue', 'Regnbue', 150]] },
  accent: { name: 'Bot-farge', items: [['kobolt', 'Kobolt', 0], ['mint', 'Mint', 50], ['korall', 'Korall', 60], ['rosa', 'Rosa', 60], ['lilla', 'Lilla', 70], ['gull', 'Gull', 200]] },
};
const SW = { visor: Game.COLORS.visor, jet: Game.COLORS.jet, accent: Game.COLORS.accent };
let wdTab = 'hat';
function renderWardrobe() {
  $('wdCoins').textContent = save.coins;
  $('wdTabs').innerHTML = Object.entries(SHOP).map(([k, v]) => '<button data-t="' + k + '" class="' + (k === wdTab ? 'on' : '') + '">' + v.name + '</button>').join('');
  $('wdTabs').querySelectorAll('button').forEach(b => b.onclick = () => { sfx.click(); wdTab = b.dataset.t; renderWardrobe(); });
  const resc = totalRescued(), wins = (save.arena && save.arena.wins) || 0; $('wdItems').innerHTML = SHOP[wdTab].items.map(([id, nm, pr, ic, req, wreq]) => { const own = save.owned[wdTab].includes(id), on = save.eq[wdTab] === id; const rl = req && resc < req; if (wreq && !own) return '<button class="item" data-id="' + id + '"><div class="sw" style="background:rgba(255,255,255,.2)">' + ic + '</div>' + nm + '<div class="pr req">🔒 ' + wins + '/' + wreq + ' seire</div></button>'; const col = SW[wdTab] ? SW[wdTab][id] : null; const bg = col === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)' : (col || 'rgba(255,255,255,.2)'); return '<button class="item' + (on ? ' on' : '') + '" data-id="' + id + '"><div class="sw" style="background:' + bg + '">' + (ic || '') + '</div>' + nm + '<div class="pr' + (own ? ' owned' : '') + (rl ? ' req' : '') + '">' + (on ? 'I bruk' : own ? 'Eid' : rl ? '🔒 ' + resc + '/' + req + ' boter' : req ? '🎁 Gratis!' : '◎ ' + pr) + '</div></button>'; }).join('');
  $('wdItems').querySelectorAll('.item').forEach(b => b.onclick = () => {
    const id = b.dataset.id, it = SHOP[wdTab].items.find(x => x[0] === id); const own = save.owned[wdTab].includes(id);
    if (!own && it[5]) { sfx.deny(); toast('Vinn ' + it[5] + ' Kaste-kamp' + (it[5] > 1 ? 'er' : '') + ' for å låse opp ' + it[1] + '! ⚔️', 2400); return; }
    if (!own && it[4] && totalRescued() < it[4]) { sfx.deny(); toast('Redd ' + it[4] + ' mini-boter for å låse opp ' + it[1] + '! (' + totalRescued() + '/' + it[4] + ')', 2200); return; }
    if (!own) { if (save.coins < it[2]) { sfx.deny(); toast('Du trenger ' + (it[2] - save.coins) + ' mynter til – finn dem i verdenene!', 2000); return; } save.coins -= it[2]; save.owned[wdTab].push(id); sfx.buy(); toast(it[1] + ' kjøpt!', 1400); }
    else sfx.click();
    save.eq[wdTab] = id; persist(); Game.setEquipped(save.eq); renderWardrobe(); wardrobeReact();
  });
}

// ---------- Knapper ----------
const onTap = (id, f) => $(id).addEventListener('click', e => { unlockAudio(); f(e); });
onTap('btnPlay', () => { sfx.click(); const i = save.worlds.findIndex((w, k) => !w.done && unlocked(k)); startWorld(i < 0 ? 0 : i); });
onTap('btnBase', () => { sfx.click(); show('hub'); });
onTap('btnArena', () => { sfx.click(); arenaFrom = 'title'; show('arenaMenu'); });
onTap('btnArenaHub', () => { sfx.click(); arenaFrom = 'hub'; show('arenaMenu'); });
onTap('hubBack', () => { sfx.click(); show('title'); });
onTap('btnWardrobe', () => { sfx.click(); show('wardrobe'); });
onTap('wdBack', () => { sfx.click(); show('hub'); });
onTap('pauseBtn', () => pause(true));
onTap('pResume', () => pause(false));
onTap('pRestart', () => { sfx.click(); startWorld(current); });
onTap('pBase', () => { sfx.click(); show('hub'); });
onTap('cBase', () => { sfx.click(); show('hub'); });
onTap('hintBtn', () => { Game.input.hint = true; setTimeout(() => Game.input.hint = false, 80); });
function muteIcon() { $('pMute').textContent = isMuted() ? '🔇 Lyd: av' : '🔊 Lyd: på'; $('muteIco').setAttribute('d', isMuted() ? 'M4 9v6h4l5 4V5L8 9zm11.3 0.3 1.4-1.4 2.3 2.3 2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3z' : 'M4 9v6h4l5 4V5L8 9zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z'); }
onTap('muteBtn', () => { setMuted(!isMuted()); muteIcon(); }); onTap('pMute', () => { setMuted(!isMuted()); muteIcon(); sfx.click(); }); muteIcon();
function pause(on) { if (on && screen === 'play') { Game.S.paused = true; hoverHum(false); show('pause'); sfx.click(); } else if (!on && screen === 'pause') { Game.S.paused = false; Game.S.active = true; show('play'); sfx.click(); } }

// ---------- Tastatur ----------
const keys = new Set();
const KM = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', e => { unlockAudio(); if (e.repeat && !KM[e.code]) { e.preventDefault(); return; } keys.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') pause(screen === 'play'); syncKeys(); });
addEventListener('keyup', e => { keys.delete(e.code); syncKeys(); });
addEventListener('blur', () => { keys.clear(); syncKeys(); });
function syncKeys() {
  const I = Game.input; let x = 0, y = 0; for (const k of keys) { const m = KM[k]; if (m === 'u') y += 1; if (m === 'd') y -= 1; if (m === 'l') x -= 1; if (m === 'r') x += 1; }
  if (!touchMove) { I.mx = x; I.my = y; }
  I.jump = keys.has('Space') || touchJump; I.punch = keys.has('KeyF') || keys.has('KeyJ') || keys.has('ShiftLeft') || keys.has('ShiftRight') || mousePunch || touchPunch; I.gadget = keys.has('KeyE') || touchGadget; I.grab = keys.has('KeyE') || keys.has('KeyG') || touchGrab; I.hint = keys.has('KeyH');
  I.camKey = (keys.has('KeyQ') ? -1 : 0) + (keys.has('KeyR') ? 1 : 0);
}
// ---------- Mus: dra = kamera, klikk = slag ----------
let mousePunch = false, drag = null;
canvas.addEventListener('pointerdown', e => { unlockAudio(); if (e.pointerType !== 'mouse' || (screen !== 'play' && screen !== 'arena')) return; drag = { x: e.clientX, y: e.clientY, moved: false, t: performance.now() }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} });
canvas.addEventListener('pointermove', e => { if (!drag || e.pointerType !== 'mouse') return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; if (drag.moved) { Game.input.camDX -= dx * 0.006; Game.input.camDY += dy * 0.004; Game.input.lastCamInput = Game.S.t; } drag.x = e.clientX; drag.y = e.clientY; });
canvas.addEventListener('pointerup', e => { if (!drag || e.pointerType !== 'mouse') return; if (!drag.moved) { mousePunch = true; syncKeys(); setTimeout(() => { mousePunch = false; syncKeys(); }, 90); } drag = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
// ---------- Berøring ----------
let touchGrab = false, touchMove = false, touchJump = false, touchPunch = false, touchGadget = false, stickId = null, camId = null, stickO = { x: 0, y: 0 }, camLast = { x: 0, y: 0 };
const base = $('stickBase'), knob = $('stickKnob');
function btn(id, set) { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlockAudio(); try { el.setPointerCapture(e.pointerId); } catch (er) {} el.classList.add('down'); set(true); syncKeys(); }); const up = e => { el.classList.remove('down'); set(false); syncKeys(); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up); }
btn('bJump', v => touchJump = v); btn('bGrab', v => touchGrab = v); btn('bPunch', v => touchPunch = v); btn('bGadget', v => touchGadget = v);
const tz = $('touch');
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || (screen !== 'play' && screen !== 'arena')) return; if (e.target && e.target.closest && e.target.closest('button, .modal')) return;
  if (e.clientX < innerWidth * 0.55 && stickId === null) { stickId = e.pointerId; stickO = { x: e.clientX, y: e.clientY }; const bw = base.offsetWidth; base.style.left = (e.clientX - bw / 2) + 'px'; base.style.top = (e.clientY - bw / 2) + 'px'; base.style.bottom = 'auto'; base.classList.add('on'); touchMove = true; }
  else if (camId === null) { camId = e.pointerId; camLast = { x: e.clientX, y: e.clientY }; }
}, { passive: false });
document.addEventListener('pointermove', e => {
  if (e.pointerId === stickId) { const R = base.offsetWidth * 0.42; let dx = e.clientX - stickO.x, dy = e.clientY - stickO.y; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; const k = Math.min(1, d / R); const n = d > 6 ? 1 : 0; Game.input.mx = n * dx / R; Game.input.my = -n * dy / R; }
  else if (e.pointerId === camId) { Game.input.camDX -= (e.clientX - camLast.x) * 0.008; Game.input.camDY += (e.clientY - camLast.y) * 0.005; Game.input.lastCamInput = Game.S.t; camLast = { x: e.clientX, y: e.clientY }; }
});
function endPtr(e) { if (e.pointerId === stickId) { stickId = null; touchMove = false; knob.style.transform = ''; base.classList.remove('on'); base.style.left = ''; base.style.top = ''; base.style.bottom = ''; Game.input.mx = 0; Game.input.my = 0; syncKeys(); } if (e.pointerId === camId) camId = null; }
document.addEventListener('pointerup', endPtr); document.addEventListener('pointercancel', endPtr);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

// ---------- Løkke ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = (now - last) / 1000, dt = Math.min(1 / 30, rawDt); last = now;
  if (screen === 'play' || screen === 'pause' || screen === 'complete') { Game.update(dt); Game.render(); }
  else if (screen === 'arena') { Arena.arenaUpdate(Math.min(0.1, Math.max(0, rawDt))); Arena.arenaRender(); }
  else { updateHub(dt); renderHub(renderer); }
  fpsAcc += dt; fpsN++;
}
// Testkrok
window.SB = { arena: { Arena, offline: arenaOffline, quick: arenaQuick, room: arenaRoom, join: arenaJoin, ui: arenaUIState }, hubDebug, hubTap, Game, save: () => save, show, startWorld, screen: () => screen, WORLDS, setCoins: n => { save.coins = n; persist(); }, renderHubUI, hubInfo, setGal: g => { hubGal = g; renderHubUI(); } };
show('title');
{ const rom = (params.get('rom') || '').toUpperCase().replace(/[^A-Z]/g, ''); if (/^[A-Z]{4,5}$/.test(rom)) { arenaFrom = 'title'; setTimeout(() => arenaJoin(rom), 200); } }
requestAnimationFrame(t => { last = t; loop(t); setTimeout(() => $('loading').hidden = true, 150); });
