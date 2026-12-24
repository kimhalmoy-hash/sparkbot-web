import * as THREE from 'three';
import { loadAssets } from './assets.js';
import { tr, tf, isEn, wname, applyStatic, lang } from './i18n.js';
import * as Game from './game.js';
import { WORLDS, GALAXIES } from './worlds.js';
import { initHub, enterHub, setHubMode, updateHub, renderHub, setHubBots, hubInfo, hubTap, wardrobeDrag, wardrobeReact, hubDebug, setHubEvents, hubPreview, hubFxLive } from './hub.js';
import * as SK from './skins.js';
import * as NV from './native.js';
import { unlockAudio, sfx, setMuted, isMuted, startMusic, hoverHum } from './audio.js';
import * as Arena from './arena.js';
import { initArenaUI, onShow as arenaOnShow, startOffline as arenaOffline, quick as arenaQuick, createRoom as arenaRoom, joinRoom as arenaJoin, arenaUIState, WIN_HATS, openDaily, reviewDue } from './arenaui.js';

const $ = id => document.getElementById(id);
applyStatic(); if (lang === 'en') document.title = tr(document.title);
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
SK.ensureSkinSave(save);
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const unlocked = i => ALL || i === 0 || save.worlds[i - 1].done || save.worlds[i].done;
const totalRescued = () => save.worlds.reduce((a, w) => a + w.bots.filter(Boolean).length, 0);

// ---------- Laster modeller, teksturer og himler (alt lokalt) ----------
await loadAssets(p => { const b = $('ldFill'); if (b) b.style.width = Math.round(p * 100) + '%'; });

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
    $('hExtra').innerHTML = (h.golden ? '<span title="' + tr('Gyllen bot') + '">★</span>' : '') + (h.piece ? '<span title="' + tr('Puslebit') + '">✦</span>' : '');
    const gb = $('bGadget'); gb.hidden = !h.gadget; if (h.gadget) { $('gIco').textContent = h.gadget === 'turbo' ? '⚡' : '🧲'; $('gLbl').textContent = h.gadget === 'turbo' ? 'TURBO' : 'MAGNET'; }
    lastHud = Object.assign({}, h);
  },
  toast,
  shake: a => Game.shake(a),
  hintPulse: on => $('hintBtn').classList.toggle('glow', on),
  boss(hits, show) { const b = $('bossBar'); if (show === true) b.hidden = false; if (show === false) setTimeout(() => b.hidden = true, 1200); $('bossFill').style.width = ((3 - hits) / 3 * 100) + '%'; },
  complete: onComplete,
  grab(st) { const b = $('bGrab'); b.hidden = !st; b.classList.toggle('hold', st === 'hold'); $('grabLbl').textContent = tr(st === 'hold' ? 'KAST' : 'PLUKK OPP'); $('grabIco').textContent = st === 'hold' ? '🚀' : '✋'; const tip = $('grabTip'); tip.hidden = !st || Game.isTouch; tip.innerHTML = tr(st === 'hold' ? '<b>E</b> / <b>F</b> / <b>Shift</b> · Kast' : '<b>E</b> · Plukk opp'); },
};
function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }

Game.init(renderer, hooks);
let arenaFrom = 'title';
const hero = Game.buildHero(save.eq);
initHub(renderer, hero);
initArenaUI({ renderer, save: () => save, persist, show: n => show(n), toast, screen: () => screen, get from() { return arenaFrom; }, rescued: totalRescued,
  equip: (cat, id) => { save.eq[cat] = id; persist(); Game.setEquipped(save.eq); }, starDaily: () => { const c = daily(); return { txt: c.txt, done: !!save.daily.done }; },
  openGarage: () => { wdFrom = 'arenaMenu'; show('wardrobe'); }, openArena: () => { arenaFrom = 'title'; show('arenaMenu'); } });

// ---------- Skjermer ----------
let screen = 'title', hubTipShown = false;
// Garderobe: dra for å snu Sparkbot · Stjernebasen: trykk for å plukke opp og kaste
let wdDrag = null, hubPtr = null;
canvas.addEventListener('pointerdown', e => { unlockAudio(); if (screen === 'wardrobe') { wdDrag = { x: e.clientX, id: e.pointerId }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} } else if (screen === 'hub') hubPtr = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointermove', e => { if (wdDrag && e.pointerId === wdDrag.id) { wardrobeDrag(e.clientX - wdDrag.x); wdDrag.x = e.clientX; } });
const endWd = e => { if (wdDrag && e.pointerId === wdDrag.id) wdDrag = null; };
canvas.addEventListener('pointercancel', endWd);
canvas.addEventListener('pointerup', e => { endWd(e); if (screen === 'hub' && hubPtr && Math.hypot(e.clientX - hubPtr.x, e.clientY - hubPtr.y) < 14) { const r = hubTap(e.clientX, e.clientY); if (r === 'pick') sfx.grab(); else if (r === 'throw') sfx.toss(); } hubPtr = null; });
setHubEvents(ev => { if (ev === 'bullseye') { sfx.bullseye(); toast(tr('BLINK! Mini-botene jubler! 🎯'), 1600); } else if (ev === 'stack') { sfx.crate(); toast(tr('KABOOM! Klossene ramler! 🧱'), 1400); } else if (ev === 'land') sfx.thud(); });
function show(name) {
  screen = name;
  for (const id of ['title', 'hud', 'touch', 'hub', 'wardrobe', 'pause', 'complete', 'arenaMenu', 'arenaLobby', 'arenaHud', 'arenaEnd', 'arenaQuit', 'shareModal', 'dailyModal', 'reviewModal']) $(id).hidden = true;
  if (name === 'title') { $('title').hidden = false; refreshTitle(); enterHub('title'); setHubMode('title'); startMusic('hub'); refreshHubBots(); }
  if (name === 'hub') { if (!hubTipShown) { hubTipShown = true; setTimeout(() => { if (screen === 'hub') toast(tr('Tips: Trykk på en leke på øya – Sparkbot plukker den opp. Trykk igjen for å kaste! 🥥'), 3200); }, 900); } $('hub').hidden = false; enterHub('hub'); setHubMode('hub'); renderHubUI(); startMusic('hub'); refreshHubBots(); }
  if (name === 'wardrobe') { $('wardrobe').hidden = false; enterHub('wardrobe'); setHubMode('wardrobe'); save.arena.newGear = 0; persist(); renderWardrobe(); }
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
  if (!unlocked(i)) { sfx.deny(); toast(tf('Fullfør {0} først!', wname(WORLDS[i - 1])), 1800); return; }
  $('bossBar').hidden = true; $('bossName').textContent = tr(WORLDS[i].bossName || 'MECHA-BILLEN'); lastHud = {}; Game.loadWorld(i); hubGal = WORLDS[i].galaxy; show('play'); current = i;
  toast(tf(WORLDS[i].boss ? 'Bane {0}: {1} – BOSS!' : 'Bane {0}: {1} – redd 5 mini-boter!', i + 1, wname(WORLDS[i])), 2200);
}
let current = 0;

// ---------- Dagens stjerneutfordring ----------
const DAILY = [
  { type: 'coins', w: 0, n: 70, txt: 'Samle 70 gnister i Soløy-bukta' },
  { type: 'time', w: 0, n: 200, txt: 'Fullfør Soløy-bukta på under 3:20' },
  { type: 'enemies', w: 0, n: 4, txt: 'Slå ut 4 fiende-boter i Soløy-bukta' },
  { type: 'coins', w: 1, n: 70, txt: 'Samle 70 gnister i Sky-verkstedet' },
  { type: 'golden', w: 1, n: 1, txt: 'Finn den gylne boten i Sky-verkstedet' },
  { type: 'bots', w: 2, n: 5, txt: 'Redd alle 5 mini-botene i Krystall-jungelen' },
  { type: 'time', w: 4, n: 330, txt: 'Fullfør Neon-borgen på under 5:30' },
];
WORLDS.forEach((w, i) => { if (i === 3 || i > 4) DAILY.push(i % 3 === 0 ? { type: 'golden', w: i, n: 1, txt: tf('Finn den gylne boten i {0}', wname(w)) } : i % 3 === 1 ? { type: 'coins', w: i, n: 60, txt: tf('Samle 60 gnister i {0}', wname(w)) } : { type: 'bots', w: i, n: 5, txt: tf('Redd alle 5 mini-botene i {0}', wname(w)) }); });
const todayKey = () => SK.dayKey();
function daily() {
  const d = new Date(); const idx = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) % DAILY.length; let c = Object.assign({}, DAILY[idx]);
  if (!unlocked(c.w)) c = c.type === 'time' ? { type: 'time', w: 0, n: 200, txt: 'Fullfør Soløy-bukta på under 3:20' } : { type: 'coins', w: 0, n: 60, txt: 'Samle 60 gnister i Soløy-bukta' };
  if (save.daily.day !== todayKey()) { save.daily = { day: todayKey(), done: false }; persist(); }
  return c;
}
function checkDaily(r) {
  const c = daily(); if (save.daily.done || r.wi !== c.w) return null; const s = r.stats; let ok = false;
  if (c.type === 'coins') ok = s.coins >= c.n; if (c.type === 'time') ok = s.time <= c.n; if (c.type === 'enemies') ok = s.enemies >= c.n; if (c.type === 'golden') ok = s.golden; if (c.type === 'bots') ok = r.rescued >= r.total;
  if (ok) { save.daily.done = true; save.coins += 150; const cd = SK.completeDaily(save, { src: 'stjerne' }); persist(); return Object.assign({}, c, { streak: cd }); } return null;
}
function untilTomorrow() { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const m = Math.round((t - n) / 60000); return isEn() ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : Math.floor(m / 60) + ' t ' + (m % 60) + ' min'; }

// ---------- Fullført ----------
function onComplete(r) {
  const w = save.worlds[r.wi]; w.done = true; r.bots.forEach((b, i) => { if (b) w.bots[i] = true; }); if (r.stats.golden) w.golden = true; if (r.stats.piece) w.piece = true; if (r.stats.captain) w.captain = true; if (!w.best || r.stats.time < w.best) w.best = Math.round(r.stats.time);
  save.coins += r.stats.coins; persist();
  const dc = checkDaily(r);
  show('complete');
  $('cTitle').textContent = tf('{0} fullført!', wname(WORLDS[r.wi]));
  $('cBots').innerHTML = r.bots.map((b, i) => '<i class="' + (b ? 'on' : '') + '" style="animation-delay:' + (i * 0.12) + 's">' + (b ? '🤖' : '?') + '</i>').join('') + (r.stats.golden ? '<i class="on" style="background:#ffe36b">★</i>' : '');
  const mm = Math.floor(r.stats.time / 60), ss = String(Math.floor(r.stats.time % 60)).padStart(2, '0');
  $('cInfo').innerHTML = tr('Mini-boter reddet: <b>') + r.rescued + '/' + r.total + '</b><br>' + tr('Gnister: <b>+') + r.stats.coins + '</b>' + tr(' · Tid: <b>') + mm + ':' + ss + '</b>' + (r.stats.piece ? '<br>' + tr('✦ Stjerne-puslebit funnet!') : '') + (r.stats.captain ? '<br>⚓ ' + tf('{0} er reddet – takk, helt!', tr(WORLDS[r.wi].boss === 'emperor' ? 'Galakse-Kapteinen' : 'Kapteinen')) : '');
  const next = r.wi + 1 < WORLDS.length ? r.wi + 1 : -1;
  let nt = dc ? tr('🎉 Dagens stjerneutfordring klart! +150 gnister') + (dc.streak ? tf(' · 🔥 {0} dager på rad! +{1}', dc.streak.streak, dc.streak.coins) + (dc.streak.gift ? tf(' · 🎁 Overraskelse: {0}!', dc.streak.gift.kind === 'item' ? tr(dc.streak.gift.name) : tf('{0} gnister', dc.streak.gift.n)) : '') : '') : '';
  if (!nt) nt = r.rescued < r.total ? tf('Neste mål: finn de {0} siste mini-botene i {1}!', r.total - r.rescued, wname(WORLDS[r.wi])) : (next >= 0 ? tf('Neste mål: {0} venter!', wname(WORLDS[next])) : tr('Du har reddet hele stjernemannskapet! Pynt boten din i Garderoben.'));
  $('cNext').textContent = nt;
  $('cGo').textContent = tr(next >= 0 ? 'Neste verden ▶' : 'Til Stjernebasen ★');
  $('cGo').onclick = () => { sfx.click(); if (next >= 0) startWorld(next); else show('hub'); };
}

// ---------- Stjernebasen UI ----------
let hubGal = -1;
function renderHubUI() {
  $('hubCoins').textContent = save.coins;
  const tot = totalRescued(), gold = save.worlds.filter(w => w.golden).length, pcs = save.worlds.filter(w => w.piece).length;
  $('hubStats').innerHTML = tr('Reddet mannskap: <b>') + tot + '/' + WORLDS.length * 5 + '</b>' + tr(' · Gylne boter: <b>') + gold + '/' + WORLDS.length + '</b>' + tr(' · Puslebiter: <b>') + pcs + '/' + WORLDS.filter(w => w.piece !== false).length + '</b>';
  if (hubGal < 0) { let hi = 0; WORLDS.forEach((w, i) => { if (unlocked(i)) hi = i; }); hubGal = WORLDS[hi].galaxy; }
  $('galTabs').innerHTML = GALAXIES.map((g, k) => { const lk = !unlocked(k * 5); const n = save.worlds.slice(k * 5, k * 5 + 5).reduce((a, w) => a + w.bots.filter(Boolean).length, 0); return '<button data-g="' + k + '" class="' + (k === hubGal ? 'on' : '') + (lk ? ' lk' : '') + '"><b>' + (lk ? '🔒' : g.ico) + ' ' + tf('Galakse {0}', k + 1) + '</b><small>' + tr(g.name) + ' · ' + n + '/25</small></button>'; }).join('');
  $('galTabs').querySelectorAll('button').forEach(b => b.onclick = () => { sfx.click(); hubGal = +b.dataset.g; renderHubUI(); });
  $('worlds').innerHTML = WORLDS.map((w, i) => { if (w.galaxy !== hubGal) return ''; const s = save.worlds[i]; const lk = !unlocked(i); return '<button class="wcard' + (lk ? ' locked' : '') + (w.boss ? ' boss' : '') + '" data-w="' + i + '" style="background:linear-gradient(135deg,' + w.card[0] + ',' + w.card[1] + ')"><div class="wn">' + (i + 1) + '. ' + wname(w) + (w.boss ? ' <span class="bt">BOSS</span>' : '') + '</div><div class="we">' + (isEn() ? '' : w.en) + (w.gadget ? (isEn() ? '' : ' · ') + (w.gadget === 'turbo' ? '⚡ Turbo' : '🧲 Magnet') : '') + '</div><div class="wb"><span class="dots">' + s.bots.map(b => '<i class="' + (b ? 'on' : '') + '"></i>').join('') + '</span><b class="bcount">' + s.bots.filter(Boolean).length + '/5</b><span class="bdg' + (s.golden ? ' on' : '') + '" title="' + tr('Gyllen bot') + '">★</span>' + '<span class="bdg pz' + (s.piece ? ' on' : '') + '" title="' + tr('Puslebit') + '">✦</span>' + '</div>' + (lk ? '<span class="lock">🔒</span>' : s.done ? '<span class="done">✔</span>' : '') + '</button>'; }).join('');
  $('worlds').querySelectorAll('.wcard').forEach(b => b.onclick = () => { sfx.click(); startWorld(+b.dataset.w); });
  const c = daily();
  $('daily').innerHTML = '<b>' + tr('★ Dagens stjerneutfordring') + '</b>' + tr(c.txt) + ' · <b style="display:inline">+150</b>' + '<div class="dt">' + (save.daily.done ? tf('✔ Klart! Ny utfordring om {0}', untilTomorrow()) : tr('Ny utfordring hver dag – kom tilbake i morgen!')) + '</div>';
  $('daily').onclick = () => { if (!save.daily.done) { sfx.click(); startWorld(c.w); } };
}
// ---------- Garderobe ----------
const SHOP = {
  hat: { name: 'Hatter', items: [['ingen', 'Ingen', 0, '—'], ['blomst', 'Blomsterkrans', 60, '🌸'], ['kaptein', 'Kapteinslue', 90, '⚓'], ['nisse', 'Nisselue', 90, '🎅'], ['propell', 'Propell-lue', 120, '🌀'], ['viking', 'Vikinghjelm', 150, '🪖'], ['krone', 'Krone', 250, '👑'], ['polar', 'Polar-helt', 0, '❄️', 25], ['vulkan', 'Vulkan-ridder', 0, '🌋', 45], ['galakse', 'Galakse-ring', 0, '🪐', 70], ['stjerne', 'Galakse-konge', 0, '🌟', 100], ['kamphjelm', 'Kamp-hjelm', 0, '⚔️', 0, 1], ['lynkrone', 'Lyn-krone', 0, '⚡', 0, 3], ['mester', 'Arena-mester', 0, '🏆', 0, 10]] },
  visor: { name: 'Glød-farge', items: [['cyan', 'Rav', 0], ['rosa', 'Rosa', 40], ['lime', 'Lime', 40], ['oransje', 'Oransje', 50], ['gull', 'Stjernehvit', 80]] },
  jet: { name: 'Jet-spor', items: [['blaa', 'Rav-gnist', 0], ['gronn', 'Grønn', 50], ['flamme', 'Flamme', 60], ['lilla', 'Lilla', 60], ['regnbue', 'Regnbue', 150]] },
  accent: { name: 'Bot-farge', items: [['kobolt', 'Gnist-mint', 0], ['mint', 'Mint-bær', 50], ['korall', 'Korall', 60], ['rosa', 'Rosa', 60], ['lilla', 'Stjerne-lavendel', 70], ['gull', 'Gull-gnist', 200]] },
};
SHOP.hat.items.push(...SK.shopItems('hat')); SHOP.accent.items.push(...SK.shopItems('accent'));
SHOP.trail = { name: '✨ Stjernespor', items: SK.shopItems('trail') }; SHOP.win = { name: '🎆 Seiersshow', items: SK.shopItems('win') }; SHOP.rew = { name: '🎁 Belønninger', items: [] };
const SW = { visor: Game.COLORS.visor, jet: Game.COLORS.jet, accent: Game.COLORS.accent };
let wdTab = 'hat', wdFrom = 'hub';
const swBg = (cat, id) => { const col = SW[cat] ? SW[cat][id] : null; return col === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)' : (col || 'rgba(255,255,255,.2)'); };
function renderRewards() {
  const resc = totalRescued(), a = save.arena, st = SK.dailyStatus(save);
  $('wdItems').innerHTML = '<div class="rw-note">' + tr('🎁 Spill Kaste-kamp, fullfør dagens utfordring og redd mini-boter for å låse opp nye farger, hatter, stjernespor og seiersshow. Av og til dukker det også opp en overraskelsesgave etter en kamp!')
    + '<div class="rw-note">' + tr('🔥 Streak: <b>') + st.streak + '</b> ' + tr(st.streak === 1 ? 'dag' : 'dager') + tr(' · 🎁 Gaver funnet: <b>') + (a.gifts || 0) + '</b></div>'
    + SK.MILESTONES.map(m => { const [n, t] = SK.msProgress(save, m.id, resc), done = !!a.ms[m.id], it = SK.itemOf(m.rew[0], m.rew[1]) || {}; return '<div class="rw' + (done ? ' done' : '') + '" data-ms="' + m.id + '"><i style="--c:' + (it.col || '') + '">' + (it.icon || '🎨') + '</i><div style="flex:1">' + tr(m.txt) + '<small> → ' + tr(it.name || '') + '</small><div class="bar"><u style="width:' + Math.round(n / t * 100) + '%"></u></div></div><b>' + (done ? '✔' : n + '/' + t) + '</b></div>'; }).join('');
}
function renderWardrobe() {
  $('wdCoins').textContent = save.coins; hubPreview(save.eq);
  $('wdTabs').innerHTML = Object.entries(SHOP).map(([k, v]) => '<button data-t="' + k + '" class="' + (k === wdTab ? 'on' : '') + '">' + tr(v.name) + '</button>').join('');
  $('wdTabs').querySelectorAll('button').forEach(b => b.onclick = () => { sfx.click(); wdTab = b.dataset.t; renderWardrobe(); });
  $('wdItems').className = 'items' + (wdTab === 'rew' ? ' rew' : '');
  if (wdTab === 'rew') { renderRewards(); return; }
  const resc = totalRescued(), wins = (save.arena && save.arena.wins) || 0; $('wdItems').innerHTML = SHOP[wdTab].items.map(([id, nm, pr, ic, req, wreq, ms, sec]) => { const own = save.owned[wdTab].includes(id), on = save.eq[wdTab] === id; const rl = req && resc < req;
    if (wreq && !own) return '<button class="item" data-id="' + id + '"><div class="sw" style="background:rgba(255,255,255,.2)">' + ic + '</div>' + tr(nm) + '<div class="pr req">🔒 ' + wins + '/' + wreq + tr(' seire') + '</div></button>';
    if (sec && !own) return '<button class="item sec" data-id="' + id + '" title="' + tr('Hemmelig gave') + '"><div class="sw">🎁</div>' + tr('Hemmelig') + '<div class="pr req">' + tr('Overraskelse!') + '</div></button>';
    if (ms && !own) { const [n, t] = SK.msProgress(save, ms, resc); return '<button class="item lk" data-id="' + id + '" title="' + tr(SK.msById(ms).txt) + '"><div class="sw" style="background:' + swBg(wdTab, id) + ';opacity:.6">' + (SW[wdTab] ? '🔒' : ic) + '</div>' + tr(nm) + '<div class="pr req">🔒 ' + n + '/' + t + '</div></button>'; }
    return '<button class="item' + (on ? ' on' : '') + '" data-id="' + id + '"><div class="sw" style="background:' + swBg(wdTab, id) + '">' + (ic || '') + '</div>' + tr(nm) + '<div class="pr' + (own ? ' owned' : '') + (rl ? ' req' : '') + '">' + (on ? tr('I bruk') : own ? tr('Eid') : rl ? '🔒 ' + resc + '/' + req + tr(' boter') : req ? tr('🎁 Gratis!') : '⚡ ' + pr) + '</div></button>'; }).join('');
  $('wdItems').querySelectorAll('.item').forEach(b => b.onclick = () => {
    const id = b.dataset.id, it = SHOP[wdTab].items.find(x => x[0] === id); const own = save.owned[wdTab].includes(id);
    if (!own && it[5]) { sfx.deny(); toast(tf(it[5] > 1 ? 'Vinn {0} Kaste-kamper for å låse opp {1}! ⚔️' : 'Vinn {0} Kaste-kamp for å låse opp {1}! ⚔️', it[5], tr(it[1])), 2400); return; }
    if (!own && it[7]) { sfx.deny(); toast(tr('Hemmelig gave! Den kan dukke opp som overraskelse etter en kamp 🎁'), 2600); return; }
    if (!own && it[6]) { const [n, t] = SK.msProgress(save, it[6], totalRescued()); sfx.deny(); toast(tf('Slik får du {0}: {1} ({2}/{3})', tr(it[1]), tr(SK.msById(it[6]).txt), n, t), 2800); return; }
    if (!own && it[4] && totalRescued() < it[4]) { sfx.deny(); toast(tf('Redd {0} mini-boter for å låse opp {1}! ({2}/{3})', it[4], tr(it[1]), totalRescued(), it[4]), 2200); return; }
    if (!own) { if (save.coins < it[2]) { sfx.deny(); toast(tf('Du trenger {0} gnister til – spill Kaste-kamp eller finn dem i verdenene!', it[2] - save.coins), 2200); return; } save.coins -= it[2]; save.owned[wdTab].push(id); sfx.buy(); toast(tf('{0} kjøpt!', tr(it[1])), 1400); }
    else sfx.click();
    save.eq[wdTab] = id; persist(); Game.setEquipped(save.eq); renderWardrobe(); wardrobeReact(); hubPreview(save.eq, wdTab === 'win' ? id : null);
  });
}

// ---------- Knapper ----------
const onTap = (id, f) => $(id).addEventListener('click', e => { unlockAudio(); f(e); });
onTap('btnPlay', () => { sfx.click(); const i = save.worlds.findIndex((w, k) => !w.done && unlocked(k)); startWorld(i < 0 ? 0 : i); });
onTap('btnBase', () => { sfx.click(); show('hub'); });
onTap('btnArena', () => { sfx.click(); arenaFrom = 'title'; show('arenaMenu'); });
onTap('btnFriends', () => { sfx.click(); arenaFrom = 'title'; arenaRoom(); });
onTap('btnDaily', () => { sfx.click(); openDaily(); });
onTap('btnGarage', () => { sfx.click(); wdFrom = 'title'; show('wardrobe'); });
function refreshTitle() { const st = SK.dailyStatus(save); $('tdStreak').textContent = st.streak ? '🔥 ' + st.streak : (st.done ? '✔' : ''); $('btnDaily').classList.toggle('pulse', !st.done); $('btnGarage').classList.toggle('pulse', !!save.arena.newGear); }
onTap('btnArenaHub', () => { sfx.click(); arenaFrom = 'hub'; show('arenaMenu'); });
onTap('hubBack', () => { sfx.click(); show('title'); });
onTap('btnWardrobe', () => { sfx.click(); wdFrom = 'hub'; show('wardrobe'); });
onTap('wdBack', () => { sfx.click(); show(wdFrom || 'hub'); });
onTap('pauseBtn', () => pause(true));
onTap('pResume', () => pause(false));
onTap('pRestart', () => { sfx.click(); startWorld(current); });
onTap('pBase', () => { sfx.click(); show('hub'); });
onTap('cBase', () => { sfx.click(); show('hub'); });
onTap('hintBtn', () => { Game.input.hint = true; setTimeout(() => Game.input.hint = false, 80); });
function muteIcon() { $('pMute').textContent = tr(isMuted() ? '🔇 Lyd: av' : '🔊 Lyd: på'); $('muteIco').setAttribute('d', isMuted() ? 'M4 9v6h4l5 4V5L8 9zm11.3 0.3 1.4-1.4 2.3 2.3 2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3z' : 'M4 9v6h4l5 4V5L8 9zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z'); }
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
window.SB = { skins: SK, native: NV, openDaily, reviewDue, hubFxLive, arena: { Arena, offline: arenaOffline, quick: arenaQuick, room: arenaRoom, join: arenaJoin, ui: arenaUIState }, hubDebug, hubTap, Game, save: () => save, show, startWorld, screen: () => screen, WORLDS, setCoins: n => { save.coins = n; persist(); }, renderHubUI, hubInfo, setGal: g => { hubGal = g; renderHubUI(); } };
show('title');
{ const rom = (params.get('room') || params.get('rom') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (/^[A-Z0-9]{4,5}$/.test(rom)) { arenaFrom = 'title'; setTimeout(() => { toast(tf('Du blir med i rom {0}… 👫', rom), 2200); arenaJoin(rom); }, 200); } }
requestAnimationFrame(t => { last = t; loop(t); setTimeout(() => $('loading').hidden = true, 150); });
