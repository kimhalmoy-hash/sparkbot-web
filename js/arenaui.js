// Kaste-kamp – menyer, lobby, HUD, sluttskjerm, delekort og dagens kamp-utfordring.
import * as A from './arena.js';
import * as N from './net.js';
import { sfx, unlockAudio } from './audio.js';
import { isTouch } from './game.js';

let C = null; const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SS = { role: 'off', peer: null, conns: new Map(), host: null, code: '', quick: false, players: [], nextId: 1, startAt: 0, matchOn: false, myId: 0, token: 0, tick: 0, lastSnap: 0, startIn: -1, status: '' };
export const WIN_HATS = [['kamphjelm', 1, 'Kamp-hjelm'], ['lynkrone', 3, 'Lyn-krone'], ['mester', 10, 'Arena-mester']];
const ADAILY = [
  { type: 'win', n: 1, txt: 'Vinn én Kaste-kamp' }, { type: 'kos', n: 3, txt: 'Slå ut 3 roboter i én kamp' }, { type: 'landed', n: 6, txt: 'Treff 6 kast i én kamp' },
  { type: 'place', n: 3, txt: 'Bli blant de 3 siste på øya' }, { type: 'survived', n: 75, txt: 'Hold deg på øya i 75 sekunder' }, { type: 'pows', n: 2, txt: 'Plukk opp 2 power-ups i én kamp' }, { type: 'megaKo', n: 1, txt: 'Slå ut en robot med et MEGA-kast' },
];
const BOT_LEVELS = [0.3, 0.45, 0.55, 0.65, 0.75, 0.88, 0.4];
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function daily() { const d = new Date(); const i = (Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) * 3 + 1) % ADAILY.length; const a = C.save().arena; if (a.daily.day !== dayKey()) { a.daily = { day: dayKey(), done: false }; C.persist(); } return ADAILY[i]; }
function ensureSave() {
  const s = C.save(); if (!s.arena) s.arena = {}; const a = s.arena;
  for (const [k, v] of [['wins', 0], ['kos', 0], ['games', 0], ['best', 0]]) if (typeof a[k] !== 'number') a[k] = v;
  if (![0, 1, 2].includes(a.diff)) a.diff = 1; // bot-nivå: 0 Lett, 1 Middels (standard), 2 Vanskelig
  if (!a.daily) a.daily = { day: '', done: false }; if (!a.name) a.name = randName(); C.persist();
}
const DIFF_UI = [['🙂', 'Lett', 'Rolige, treige roboter – perfekt for de minste'], ['😎', 'Middels', 'Passe utfordring for de fleste'], ['🔥', 'Vanskelig', 'Kvikke roboter som sikter godt']];
export const getDiff = () => { const d = C && C.save().arena && C.save().arena.diff; return [0, 1, 2].includes(d) ? d : 1; };
function setDiff(d) { C.save().arena.diff = d; C.persist(); renderDiff(); }
function renderDiff() {
  const d = getDiff(); for (const b of document.querySelectorAll('#amDiff button')) { const on = +b.dataset.d === d; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }
  $('amDiffHint').textContent = DIFF_UI[d][2];
}
function randName() { const n = A.BOT_NAMES[Math.floor(Math.random() * A.BOT_NAMES.length)]; return n; }
const myName = () => C.save().arena.name;
const shareBase = () => (/^(localhost|127.0.0.1)$/.test(location.hostname) && location.protocol === 'https:' ? 'https://kimhalmoy-hash.github.io/sparkbot-web/' : location.origin + location.pathname);

export function initArenaUI(ctx) {
  C = ctx; ensureSave();
  A.initArena(ctx.renderer, { hud, event: onEvent, end: onEnd });
  const on = (id, f) => $(id).addEventListener('click', e => { unlockAudio(); f(e); });
  on('amBack', () => { sfx.click(); C.show(C.from || 'title'); });
  on('amQuick', () => { sfx.click(); quick(); });
  on('amRoom', () => { sfx.click(); createRoom(); });
  on('amJoin', () => { sfx.click(); const c = $('amCode').value.trim().toUpperCase(); if (!/^[A-Z]{4,5}$/.test(c)) { sfx.deny(); C.toast('Skriv inn en kode på 4 bokstaver', 1800); return; } joinRoom(c); });
  $('amCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5); });
  $('amCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('amJoin').click(); });
  on('amBots', () => { sfx.click(); startOffline(); });
  for (const b of document.querySelectorAll('#amDiff button')) b.addEventListener('click', () => { unlockAudio(); sfx.click(); setDiff(+b.dataset.d); });
  on('amReroll', () => { sfx.click(); C.save().arena.name = randName(); C.persist(); renderMenu(); });
  on('alBack', () => { sfx.click(); resetNet(); C.show('arenaMenu'); });
  on('alShare', () => { sfx.click(); shareLink(); });
  on('alCopy', () => { sfx.click(); copyLink(); });
  on('alStart', () => { sfx.click(); if (SS.role === 'host') hostStartMatch(); });
  on('ahExit', () => { sfx.click(); $('arenaQuit').hidden = false; });
  on('aqStay', () => { sfx.click(); $('arenaQuit').hidden = true; });
  on('aqLeave', () => { sfx.click(); leaveMatch(); });
  on('aeAgain', () => { sfx.click(); playAgain(); });
  on('aeWatch', () => { sfx.click(); $('arenaEnd').hidden = true; });
  on('aeMenu', () => { sfx.click(); leaveMatch(); });
  on('aeShare', () => { sfx.click(); openShareCard(); });
  on('shClose', () => { sfx.click(); $('shareModal').hidden = true; });
  on('shGo', () => { sfx.click(); doShareCard(); });
  const hold = (id, set) => { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlockAudio(); try { el.setPointerCapture(e.pointerId); } catch (er) {} el.classList.add('down'); set(true); }); const up = () => { el.classList.remove('down'); set(false); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up); };
  hold('bDash', v => A.ctl.dash = v); hold('ahEmote', v => { A.ctl.emote = v; if (v) { A.ctl.emoteK = (A.ctl.emoteK + 1 + Math.floor(Math.random() * 3)) % A.EMO.length; $('ahEmote').textContent = A.EMO[(A.ctl.emoteK + 1) % A.EMO.length]; } });
  addEventListener('keydown', e => { if (C.screen() !== 'arena' || e.repeat) return; if (e.code === 'KeyQ' || e.code === 'KeyC') A.ctl.dash = true; if (e.code === 'KeyX') { A.ctl.emote = true; A.ctl.emoteK = Math.floor(Math.random() * A.EMO.length); } });
  addEventListener('keyup', e => { if (e.code === 'KeyQ' || e.code === 'KeyC') A.ctl.dash = false; if (e.code === 'KeyX') A.ctl.emote = false; });
}
export function onShow(name) {
  const pb = $('bPunch');
  if (name === 'arena') { pb.dataset.arena = '1'; setAct(false, true); $('bGrab').hidden = true; $('bGadget').hidden = true; $('arenaEnd').hidden = true; $('arenaQuit').hidden = true; $('shareModal').hidden = true; }
  else if (pb.dataset.arena) { delete pb.dataset.arena; pb.innerHTML = '<span>SLAG</span><small>hold=superspinn</small>'; pb.classList.remove('arena-act', 'hold'); }
  if (name === 'arenaMenu') renderMenu();
  if (name === 'arenaLobby') renderLobby();
  if (name !== 'arena' && name !== 'arenaLobby' && A.arenaActive() && SS.role === 'off') A.arenaStop();
}
let actHold = null; function setAct(h, force) { if (h === actHold && !force) return; actHold = h; const pb = $('bPunch'); pb.classList.add('arena-act'); pb.classList.toggle('hold', h); pb.innerHTML = h ? '<span>KAST</span><small>🚀 sikter selv</small>' : '<span>DYTT</span><small>✋ / kast</small>'; }

// ---------- Meny ----------
export function renderMenu() {
  const s = C.save(), a = s.arena; $('amCoins').textContent = s.coins; $('amName').textContent = a.name; renderDiff();
  const d = daily(); $('amDaily').innerHTML = '<b>⚔️ Dagens kamp-utfordring</b>' + esc(d.txt) + ' · <b style="display:inline">+150</b><div class="dt">' + (a.daily.done ? '✔ Klart! Ny utfordring i morgen' : 'Ny utfordring hver dag') + '</div>';
  const nx = WIN_HATS.find(h => a.wins < h[1]);
  $('amStats').innerHTML = '<div>👑 Seire: <b>' + a.wins + '</b></div><div>💥 Utslag: <b>' + a.kos + '</b></div><div>🎮 Kamper: <b>' + a.games + '</b></div>' + (nx ? '<div class="nx">🎁 ' + esc(nx[2]) + ' ved ' + nx[1] + ' ' + (nx[1] === 1 ? 'seier' : 'seire') + '</div>' : '<div class="nx">🏆 Alle kamp-hatter låst opp!</div>');
}
// ---------- Offline mot boter ----------
function botRoster(players, diff = 2) {
  const used = new Set(players.map(p => p.name)); const names = A.BOT_NAMES.filter(n => !used.has(n)).sort(() => Math.random() - 0.5); const out = players.slice(); let k = 0;
  const acc = A.BOT_ACC.slice().sort(() => Math.random() - 0.5); const hats = ['ingen', 'blomst', 'kaptein', 'nisse', 'propell', 'viking', 'polar', 'vulkan', 'galakse', 'ingen'];
  while (out.length < 8) { const lvl = BOT_LEVELS[k % BOT_LEVELS.length]; out.push({ id: 100 + k, name: names[k % names.length], ai: true, skill: A.makeSkill(lvl, Math.random, diff), eq: { acc: acc[k % acc.length], eye: ['#5ff4ff', '#ff7cf0', '#a8ff5a', '#ffe36b', '#ffae3a'][k % 5], hat: hats[(k * 3 + 1) % hats.length] } }); k++; }
  return out;
}
let recorded = false, outShown = false, matchMode = 'offline';
function beginMatch(o) { recorded = false; outShown = false; actHold = null; feedClear(); matchMode = o.mode; A.arenaStart(o); C.show('arena'); }
export function startOffline(opts = {}) {
  resetNet(); const diff = getDiff(), roster = botRoster([{ id: 0, name: myName(), eq: C.save().eq, human: true }], diff);
  beginMatch({ mode: 'offline', roster, myId: 0, auto: !!opts.auto, diff });
}
// ---------- Nett: felles ----------
function resetNet() { SS.token++; clearInterval(SS.tick); try { SS.peer && SS.peer.destroy(); } catch (e) {} Object.assign(SS, { role: 'off', peer: null, host: null, code: '', quick: false, players: [], nextId: 1, startAt: 0, matchOn: false, myId: 0, startIn: -1 }); SS.conns.clear(); }
function hello() { return { t: 'hello', v: 1, name: myName(), eq: C.save().eq }; }
function lobbyStatus(txt) { SS.status = txt; if (C.screen() === 'arenaLobby') renderLobby(); }
function fallbackOffline(why) { resetNet(); C.toast(why || 'Fant ingen online akkurat nå – du spiller mot boter! 🤖', 2600); startOffline(); }
function code4() { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += L[Math.floor(Math.random() * L.length)]; return s; }
export async function quick() {
  resetNet(); const tk = SS.token; SS.quick = true; lobbyStatus('Kobler til…'); C.show('arenaLobby');
  if (!await N.loadLib()) return tk === SS.token && fallbackOffline();
  let peer; try { peer = await N.openPeer(null); } catch (e) { return tk === SS.token && fallbackOffline(); }
  if (tk !== SS.token) { peer.destroy(); return; }
  lobbyStatus('Ser etter en åpen kamp…');
  for (const id of N.QUICK_IDS) {
    try { const r = await N.connectTo(peer, id, hello(), 4000); if (tk !== SS.token) { peer.destroy(); return; } return becomeClient(peer, r.conn, r.welcome); }
    catch (e) {
      if (tk !== SS.token) { try { peer.destroy(); } catch (er) {} return; }
      if (e.type === 'peer-unavailable') {
        try { peer.destroy(); } catch (er) {}
        try { const hp = await N.openPeer(id); if (tk !== SS.token) { hp.destroy(); return; } return becomeHost(hp, { quick: true, code: '' }); }
        catch (e2) { if (tk !== SS.token) return; try { peer = await N.openPeer(null); } catch (e3) { return fallbackOffline(); } }
      }
    }
  }
  try { peer.destroy(); } catch (e) {} if (tk === SS.token) fallbackOffline('Alle kampene er fulle – du spiller mot boter mens du venter! 🤖');
}
export async function createRoom(code) {
  resetNet(); const tk = SS.token; lobbyStatus('Lager rom…'); C.show('arenaLobby');
  if (!await N.loadLib()) { if (tk === SS.token) { C.toast('Fikk ikke kontakt med nettet. Prøv «Øv mot boter».', 2800); resetNet(); C.show('arenaMenu'); } return; }
  for (let k = 0; k < 4; k++) { const c = code || code4();
    try { const p = await N.openPeer(N.roomPeerId(c)); if (tk !== SS.token) { p.destroy(); return; } return becomeHost(p, { quick: false, code: c }); }
    catch (e) { if (tk !== SS.token) return; if (e.type !== 'unavailable-id') { C.toast('Fikk ikke kontakt med nettet. Prøv «Øv mot boter».', 2800); resetNet(); C.show('arenaMenu'); return; } if (code) return joinRoom(code, true); }
  }
}
export async function joinRoom(code, noCreate) {
  resetNet(); const tk = SS.token; SS.code = code; lobbyStatus('Kobler til rom ' + code + '…'); C.show('arenaLobby');
  if (!await N.loadLib()) { if (tk === SS.token) fallbackOffline('Fikk ikke kontakt med nettet – du spiller mot boter! 🤖'); return; }
  let peer; try { peer = await N.openPeer(null); } catch (e) { if (tk === SS.token) fallbackOffline('Fikk ikke kontakt med nettet – du spiller mot boter! 🤖'); return; }
  if (tk !== SS.token) { peer.destroy(); return; }
  try { const r = await N.connectTo(peer, N.roomPeerId(code), hello(), 7000); if (tk !== SS.token) { peer.destroy(); return; } becomeClient(peer, r.conn, r.welcome); }
  catch (e) { try { peer.destroy(); } catch (er) {} if (tk !== SS.token) return;
    if (e.type === 'busy') { C.toast(e.why === 'full' ? 'Rommet er fullt (8 spillere).' : 'Rommet er midt i en kamp – prøv igjen om litt!', 2600); resetNet(); C.show('arenaMenu'); }
    else if (e.type === 'peer-unavailable' && !noCreate) { C.toast('Rom ' + code + ' fantes ikke – nå er det ditt! Del lenken 🙌', 2600); createRoom(code); }
    else { C.toast('Fikk ikke kontakt med rommet. Prøv igjen!', 2400); resetNet(); C.show('arenaMenu'); } }
}
// ---------- Vert ----------
function becomeHost(peer, o) {
  SS.role = 'host'; SS.peer = peer; SS.quick = o.quick; SS.code = o.code; SS.myId = 0; SS.nextId = 1; SS.matchOn = false;
  SS.players = [{ id: 0, name: myName(), eq: C.save().eq, human: true }]; SS.startAt = o.quick ? performance.now() + 9000 : 0;
  peer.on('connection', conn => { conn.on('data', d => hostData(conn, d)); conn.on('close', () => hostLost(conn)); conn.on('error', () => hostLost(conn)); });
  peer.on('disconnected', () => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) {} });
  SS.status = o.quick ? 'Venter på flere spillere…' : 'Rommet er klart! Del lenken med venner.';
  clearInterval(SS.tick); SS.tick = setInterval(hostTick, 250); C.show('arenaLobby');
}
const cleanName = n => String(n || 'Robot').replace(/[\u0000-\u001f<>]/g, '').slice(0, 18) || 'Robot';
function cleanEq(e) { const o = {}; if (e && typeof e === 'object') for (const k of ['hat', 'visor', 'jet', 'accent']) if (typeof e[k] === 'string') o[k] = e[k].slice(0, 16); return o; }
function hostData(conn, d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'hello') {
    if (SS.matchOn || SS.players.length >= 8) { try { conn.send({ t: 'busy', why: SS.matchOn ? 'match' : 'full' }); } catch (e) {} setTimeout(() => { try { conn.close(); } catch (e) {} }, 600); return; }
    if (SS.conns.has(conn.peer)) return; const id = SS.nextId++; let nm = cleanName(d.name); while (SS.players.some(p => p.name === nm)) nm = nm.slice(0, 15) + ' ' + (id + 1);
    SS.conns.set(conn.peer, { conn, id }); SS.players.push({ id, name: nm, eq: cleanEq(d.eq), human: true });
    try { conn.send({ t: 'welcome', id, code: SS.code, quick: SS.quick }); } catch (e) {}
    if (SS.quick) SS.startAt = Math.max(SS.startAt, performance.now() + 4000);
    sfx.chime(); C.toast(nm + ' ble med! 🎉', 1600); broadcastRoster(); renderLobby(); return;
  }
  const c = SS.conns.get(conn.peer); if (!c) return;
  if (d.t === 'i' && SS.matchOn) A.arenaRemoteInput(c.id, d);
}
function hostLost(conn) {
  const c = SS.conns.get(conn.peer); if (!c) return; SS.conns.delete(conn.peer); const p = SS.players.find(q => q.id === c.id);
  if (SS.matchOn) { A.arenaDropHuman(c.id); if (p) C.toast(p.name + ' forlot kampen – en bot tar over 🤖', 1800); }
  SS.players = SS.players.filter(q => q.id !== c.id); broadcastRoster(); renderLobby();
}
function broadcast(m) { for (const c of SS.conns.values()) if (c.conn.open) { try { c.conn.send(m); } catch (e) {} } }
function broadcastRoster() { broadcast({ t: 'roster', players: SS.players.map(p => ({ id: p.id, name: p.name })), startIn: SS.startAt ? Math.max(0, Math.ceil((SS.startAt - performance.now()) / 1000)) : -1, code: SS.code, quick: SS.quick, matchOn: SS.matchOn, diff: getDiff() }); }
let rosterT = 0;
function hostTick() {
  if (SS.role !== 'host' || SS.matchOn) return; const now = performance.now();
  if (now - rosterT > 1000) { rosterT = now; broadcastRoster(); }
  if (SS.quick && SS.startAt && now >= SS.startAt) hostStartMatch(); else if (C.screen() === 'arenaLobby') renderLobbyCount();
}
function hostStartMatch() {
  if (SS.role !== 'host' || SS.matchOn) return; SS.matchOn = true; SS.startAt = 0;
  const diff = getDiff(), roster = botRoster(SS.players.map(p => ({ id: p.id, name: p.name, eq: p.eq, human: true })), diff); const seed = (Math.random() * 1e9) | 0;
  const wire = roster.map(p => ({ id: p.id, name: p.name, eq: p.eq, human: !!p.human, ai: !!p.ai }));
  broadcast({ t: 'start', roster: wire, seed });
  beginMatch({ mode: 'host', roster, myId: 0, seed, send: m => broadcast(m), room: SS.code, diff });
}
// ---------- Klient ----------
function becomeClient(peer, conn, w) {
  SS.role = 'client'; SS.peer = peer; SS.host = conn; SS.myId = w.id | 0; SS.code = w.code || ''; SS.quick = !!w.quick; SS.matchOn = false; SS.status = 'Du er med! Venter på at kampen starter…';
  conn.on('data', clientData); conn.on('close', clientLost); conn.on('error', clientLost);
  peer.on('disconnected', () => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) {} });
  clearInterval(SS.tick); SS.lastSnap = performance.now(); let lastTick = performance.now(); SS.tick = setInterval(() => { const now = performance.now(); if (now - lastTick > 2500) SS.lastSnap = now; lastTick = now; if (SS.role === 'client' && SS.matchOn && now - SS.lastSnap > 8000) clientLost(); }, 1000); // tåler at fanen/telefonen hakker (f.eks. ved lasting av arenaen)
  C.show('arenaLobby');
}
function clientData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 's') { SS.lastSnap = performance.now(); A.arenaSnapshot(d); return; }
  if (d.t === 'roster') { SS.players = (d.players || []).map(p => ({ id: p.id | 0, name: cleanName(p.name) })); SS.startIn = d.startIn; if ([0, 1, 2].includes(d.diff)) SS.diff = d.diff; if (C.screen() === 'arenaLobby') renderLobby(); return; }
  if (d.t === 'start') { SS.matchOn = true; SS.lastSnap = performance.now(); const roster = (d.roster || []).slice(0, 8).map(p => ({ id: p.id | 0, name: cleanName(p.name), eq: p.ai ? p.eq : cleanEq(p.eq), human: !!p.human, ai: !!p.ai }));
    beginMatch({ mode: 'client', roster, myId: SS.myId, send: m => { if (SS.host && SS.host.open) SS.host.send(m); }, room: SS.code }); return; }
  if (d.t === 'lobby') { SS.matchOn = false; SS.status = 'Verten gjør klar en ny kamp…'; return; }
}
function clientLost() { if (SS.role !== 'client') return; resetNet(); A.arenaStop(); C.toast('Mistet kontakten med verten 😕', 2400); C.show('arenaMenu'); }
// ---------- Lobby ----------
function renderLobby() {
  $('alTitle').textContent = SS.code ? 'Rom ' + SS.code : (SS.quick ? 'Hurtigkamp' : 'Kaste-kamp');
  $('alStatus').textContent = SS.status;
  $('alCodeBox').hidden = !SS.code; $('alCode').textContent = SS.code; $('alShareRow').hidden = !SS.code || SS.role === 'off';
  const pl = SS.players.slice(0, 8); let h = '';
  for (let i = 0; i < 8; i++) { const p = pl[i]; h += p ? '<div class="slot on' + (p.id === SS.myId ? ' me' : '') + '"><i>🧑‍🚀</i>' + esc(p.id === SS.myId ? p.name + ' (deg)' : p.name) + '</div>' : '<div class="slot"><i>🤖</i>Bot fyller plassen</div>'; }
  $('alSlots').innerHTML = SS.role === 'off' ? '' : h;
  $('alStart').hidden = SS.role !== 'host'; $('alStart').textContent = SS.quick ? '▶ Start nå' : '▶ Start kampen';
  renderLobbyCount();
}
function renderLobbyCount() {
  let t = '';
  if (SS.role === 'host' && SS.quick && SS.startAt) t = 'Starter om ' + Math.max(0, Math.ceil((SS.startAt - performance.now()) / 1000)) + ' s – boter fyller tomme plasser';
  else if (SS.role === 'host') t = SS.players.length > 1 ? 'Trykk Start når alle er med!' : 'Venner kan bli med via lenken eller koden. Tomme plasser fylles av boter.';
  else if (SS.role === 'client') t = SS.startIn > 0 ? 'Starter om ' + SS.startIn + ' s' : 'Venter på verten…';
  const dd = SS.role === 'host' ? getDiff() : SS.diff; if (SS.role !== 'off' && [0, 1, 2].includes(dd)) t += (t ? ' · ' : '') + '🤖 Bot-nivå: ' + DIFF_UI[dd][1];
  $('alCount').textContent = t;
}
function roomUrl() { return shareBase() + '?rom=' + SS.code; }
async function shareLink() {
  const url = roomUrl(), text = 'Bli med i Kaste-kamp i Sparkbot! Rom-kode: ' + SS.code + ' 🤖⚔️';
  if (navigator.share) { try { await navigator.share({ title: 'Sparkbot – Kaste-kamp', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copyLink();
}
async function copyLink() { const url = roomUrl(); try { await navigator.clipboard.writeText(url); C.toast('Lenken er kopiert! 📋', 1600); } catch (e) { prompt('Kopier lenken:', url); } }
// ---------- I kampen ----------
let hudL = {}, flashTxt = '', flashUntil = 0, flashCls = '', tipUntil = 0, outAt = 0;
function flash(txt, ms = 1600, cls = 'big') { flashTxt = txt; flashUntil = performance.now() + ms; flashCls = cls; }
function feedClear() { $('ahFeed').innerHTML = ''; hudL = {}; flashUntil = 0; tipUntil = performance.now() + 9000; outAt = 0; $('ahTip').textContent = isTouch ? 'Gå over ting = plukk opp · KAST mot rivalene · Ikke fall av øya!' : 'WASD = gå · Mellomrom = hopp · F / klikk = kast & dytt · Q = dash · X = emote'; $('ahTip').hidden = false; }
function feed(html) { const el = document.createElement('div'); el.className = 'fe'; el.innerHTML = html; const f = $('ahFeed'); f.prepend(el); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 4500); }
function hud(h) {
  const now = performance.now();
  if (h.alive !== hudL.alive) { $('ahAliveN').textContent = h.alive; if (hudL.alive !== undefined) { const e = $('ahAlive'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } hudL.alive = h.alive; }
  const tt = Math.max(0, Math.floor(h.t)); const ts = Math.floor(tt / 60) + ':' + String(tt % 60).padStart(2, '0'); if (ts !== hudL.ts) { $('ahTimer').textContent = '⏱ ' + ts; hudL.ts = ts; }
  let b = '', cls = '';
  if (h.phase === 'end') { b = ''; }
  else if (now < flashUntil) { b = flashTxt; cls = flashCls; }
  else if (h.t < 0) { b = String(Math.ceil(-h.t)); cls = 'count'; }
  else if (h.t < 1.1) { b = 'KAST! 🚀'; cls = 'go'; }
  else if (h.warn && h.warn.now) { b = h.warn.ring >= A.BEACH_R ? '⚠️ Stranden synker – hopp opp på åsen!' : h.warn.ring >= A.HILL_R ? '⚠️ Åsene synker – hopp opp på toppen!' : '⚠️ Toppen smuldrer!'; cls = 'warn'; }
  else if (h.warn && h.warn.next < 5.5) { b = (h.warn.ring >= A.BEACH_R ? 'Stranden synker om ' : h.warn.ring >= A.HILL_R ? 'Åsene synker om ' : 'Toppen synker om ') + Math.ceil(h.warn.next) + '…'; cls = 'warn soft'; }
  else if (!h.meAlive && h.spec) { b = '👀 Ser på ' + h.spec; cls = 'spec'; }
  if (b !== hudL.b || cls !== hudL.cls) { const e = $('ahBanner'); e.textContent = b; e.className = 'ah-banner ' + cls; e.hidden = !b; if (cls === 'count' || cls === 'go') { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; if (cls === 'count' && b !== hudL.b) sfx.click(); } hudL.b = b; hudL.cls = cls; }
  if (now > tipUntil && !$('ahTip').hidden) $('ahTip').hidden = true;
  if ($('bPunch').dataset.arena) setAct(h.holding && h.meAlive);
  const dn = h.meAlive ? h.dashN : 0; if (dn !== hudL.dn) { $('bDash').hidden = !dn; $('bDashN').textContent = 'DASH ×' + dn; hudL.dn = dn; }
  const pw = (h.shield ? '<span class="pw sh">🛡️ Skjold</span>' : '') + (h.mega ? '<span class="pw mg">💥 MEGA-kast</span>' : ''); if (pw !== hudL.pw) { $('ahPows').innerHTML = pw; hudL.pw = pw; }
  if (!h.meAlive && h.phase === 'play' && h.t > 0) { if (!outAt) outAt = now; if (!outShown && now - outAt > 2200) { outShown = true; record(A.arenaResult()); showEnd(A.arenaResult(), false); } }
}
const NICE = { throw: '🎯', mega: '💥', shove: '✋', dash: '💨', boom: '🧨' };
let lastCause = {};
function onEvent(e, rn, bn) {
  const me = A.arenaInfo().myId;
  if (e.k === 'hit') lastCause[e.r] = e.why;
  if (e.k === 'ko') {
    const ic = NICE[lastCause[e.r]] || '💥';
    feed(e.by >= 0 ? '<b class="' + (e.by === me ? 'me' : '') + '">' + esc(bn) + '</b> ' + ic + ' <b class="' + (e.r === me ? 'me' : '') + '">' + esc(rn) + '</b>' : '<b class="' + (e.r === me ? 'me' : '') + '">' + esc(rn) + '</b> falt utfor kanten 😱');
    if (e.by === me) flash('💥 UTSLAG! +10', 1500, 'big ko'); if (e.r === me) flash('😵 Du er ute! Nr. ' + e.place, 2200, 'big out');
  }
  if (e.k === 'pow' && e.r === me) flash(e.type === 'mega' ? '💥 MEGA-kast ×2!' : e.type === 'shield' ? '🛡️ Skjold på!' : '💨 Dash ×3 – trykk DASH!', 1500, 'pow');
  if (e.k === 'shield' && e.r === me) flash('🛡️ Skjoldet reddet deg!', 1200, 'pow');
  if (e.k === 'win') { feed('👑 <b class="' + (e.r === me ? 'me' : '') + '">' + esc(rn) + '</b> vant kronen!'); }
  if (e.k === 'go') lastCause = {};
}
// ---------- Slutt ----------
function record(r) {
  if (recorded || !r) return; recorded = true; const s = C.save(), a = s.arena; const out = { coins: 5 + r.kos * 10 + (r.win ? 60 : 0), daily: null, unlock: null };
  a.games++; a.kos += r.kos; if (r.win) a.wins++; a.best = Math.max(a.best || 0, r.kos);
  const d = daily(); if (!a.daily.done) { const v = d.type === 'win' ? (r.win ? 1 : 0) : d.type === 'place' ? (r.place <= d.n ? d.n : 0) : (r[d.type] || 0); if (v >= d.n) { a.daily.done = true; out.coins += 150; out.daily = d; } }
  for (const [id, req, nm] of WIN_HATS) if (a.wins >= req && !s.owned.hat.includes(id)) { s.owned.hat.push(id); out.unlock = nm; }
  s.coins += out.coins; C.persist(); r.reward = out; lastRes = r; return out;
}
let lastRes = null;
function onEnd(r) { const first = !recorded; record(r); if (!first && lastRes) r.reward = lastRes.reward; lastRes = r; showEnd(r, true); }
function showEnd(r, final) {
  if (!r) return; lastRes = r; const s = C.save(), a = s.arena; const rw = r.reward || { coins: 0 };
  const medal = r.place === 2 ? '🥈' : r.place === 3 ? '🥉' : '😵';
  $('aeTitle').textContent = r.win ? '👑 DU VANT!' : medal + ' Nr. ' + r.place + ' av ' + r.total;
  $('aeCard').classList.toggle('lose', !r.win);
  $('aeSub').textContent = r.win ? 'Sistemann på øya – kronen er din!' : final ? (r.winnerName ? r.winnerName + ' vant kronen.' : 'Kampen er over.') : 'Du falt av øya – kampen fortsetter uten deg.';
  const mm = Math.floor(r.survived / 60) + ':' + String(r.survived % 60).padStart(2, '0');
  $('aeStats').innerHTML = '<span>💥 <b>' + r.kos + '</b> utslag</span><span>🎯 <b>' + r.landed + '</b> treff</span><span>⏱ <b>' + mm + '</b> på øya</span><span>✨ <b>' + r.pows + '</b> power-ups</span>';
  const nx = WIN_HATS.find(h => a.wins < h[1]);
  let nt = '<b>+' + rw.coins + ' mynter</b>'; if (rw.daily) nt += '<br>🎉 Dagens kamp-utfordring klart! (+150)'; if (rw.unlock) nt += '<br>🎁 Ny hatt låst opp: <b>' + esc(rw.unlock) + '</b> – se Garderoben!';
  else if (nx) nt += '<br>Neste premie: ' + esc(nx[2]) + ' ved ' + nx[1] + ' ' + (nx[1] === 1 ? 'seier' : 'seire') + ' (' + a.wins + '/' + nx[1] + ')';
  if (!rw.daily && !a.daily.done) nt += '<br>⚔️ Dagens: ' + esc(daily().txt);
  $('aeNext').innerHTML = nt;
  const online = matchMode !== 'offline';
  $('aeAgain').hidden = online && !final; $('aeAgain').textContent = online && SS.role === 'client' ? '↻ Bli med på neste' : '↻ Spill igjen';
  $('aeWatch').hidden = final; $('aeShare').textContent = r.win ? '📤 Del seier' : '📤 Utfordre venner';
  $('arenaEnd').hidden = false; if (r.win) { sfx.fanfare(); } 
}
function playAgain() {
  $('arenaEnd').hidden = true;
  if (SS.role === 'host') { A.arenaStop(); SS.matchOn = false; broadcast({ t: 'lobby' }); if (SS.quick) SS.startAt = performance.now() + 8000; SS.status = SS.quick ? 'Ny kamp snart – venter på flere spillere…' : 'Klar for ny kamp! Trykk Start.'; C.show('arenaLobby'); }
  else if (SS.role === 'client') { A.arenaStop(); SS.status = 'Venter på at verten starter neste kamp…'; C.show('arenaLobby'); }
  else startOffline();
}
function leaveMatch() { $('arenaQuit').hidden = true; $('arenaEnd').hidden = true; resetNet(); A.arenaStop(); C.show('arenaMenu'); }
// ---------- Delekort ----------
let cardCanvas = null;
function openShareCard() {
  const r = lastRes || A.arenaResult(); if (!r) return; const hero = A.captureHero(undefined, !!r.win);
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2238d8'); bg.addColorStop(0.55, '#7a5cff'); bg.addColorStop(1, '#ff9a8a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.12; g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { g.save(); g.translate(Math.random() * W, Math.random() * H); g.rotate(Math.random() * 3); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? 8 : 20; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); g.restore(); } g.globalAlpha = 1;
  const txt = (s, x, y, size, fill, stroke, sw = 10, align = 'center') => { g.font = '700 ' + size + 'px Fredoka, sans-serif'; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (stroke) { g.lineWidth = sw; g.strokeStyle = stroke; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
  txt('SPARK', 430, 110, 120, '#ffffff', '#1f4fd0', 16); txt('BOT', 760, 118, 120, '#ffd23f', '#d0601f', 16); txt('⚔️ KASTE-KAMP', W / 2, 205, 50, '#ffffff', 'rgba(10,20,60,.6)', 8);
  const X = 110, Y = 260, S = 860; g.save(); g.beginPath(); g.roundRect(X, Y, S, S * 0.78, 50); g.clip(); if (hero) g.drawImage(hero, 0, 720 * 0.11, 720, 720 * 0.78, X, Y, S, S * 0.78); else { g.fillStyle = '#4f7bff'; g.fillRect(X, Y, S, S); } g.restore();
  g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.beginPath(); g.roundRect(X, Y, S, S * 0.78, 50); g.stroke();
  const by = Y + S * 0.78 + 20; g.fillStyle = r.win ? '#ffd23f' : '#ffffff'; g.beginPath(); g.roundRect(150, by, W - 300, 120, 60); g.fill();
  txt(r.win ? '👑 JEG VANT!' : 'Nr. ' + r.place + ' av ' + r.total + '!', W / 2, by + 62, 76, r.win ? '#5a2a00' : '#1f3f9a');
  const chips = ['💥 ' + r.kos + ' utslag', '🎯 ' + r.landed + ' treff', '⏱ ' + Math.floor(r.survived / 60) + ':' + String(r.survived % 60).padStart(2, '0')];
  chips.forEach((s, i) => { const cx = 210 + i * 330; g.fillStyle = 'rgba(15,30,80,.55)'; g.beginPath(); g.roundRect(cx - 150, by + 145, 300, 84, 42); g.fill(); txt(s, cx, by + 189, 40, '#ffffff'); });
  txt('Kan du slå meg? Spill gratis i nettleseren:', W / 2, H - 92, 38, '#ffffff', 'rgba(10,20,60,.5)', 6);
  txt(shareBase().replace(/^https?:\/\//, '') + (r.room ? '?rom=' + r.room : ''), W / 2, H - 42, 34, '#ffe36b', 'rgba(10,20,60,.6)', 6);
  cardCanvas = c; $('shImg').src = c.toDataURL('image/png'); $('shareModal').hidden = false;
}
async function doShareCard() {
  const r = lastRes || {}; const url = shareBase() + (r.room ? '?rom=' + r.room : ''); const text = r.win ? 'Jeg vant Kaste-kamp i Sparkbot! 👑 Kan du slå meg?' : 'Jeg ble nr. ' + r.place + ' i Kaste-kamp i Sparkbot! Kan du slå meg? 🤖';
  try { const blob = await new Promise(res => cardCanvas.toBlob(res, 'image/png')); const file = new File([blob], 'sparkbot-kastekamp.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sparkbot – Kaste-kamp', text: text + ' ' + url }); return; }
    if (navigator.share) { await navigator.share({ title: 'Sparkbot – Kaste-kamp', text, url }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sparkbot-kastekamp.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try { await navigator.clipboard.writeText(text + ' ' + url); C.toast('Bildet er lagret og lenken kopiert! 📋', 2200); } catch (e) { C.toast('Bildet er lagret!', 1800); }
  } catch (e) { if (!(e && e.name === 'AbortError')) C.toast('Deling ble avbrutt', 1400); }
}
export const arenaUIState = () => ({ role: SS.role, code: SS.code, quick: SS.quick, players: SS.players.map(p => ({ id: p.id, name: p.name })), matchOn: SS.matchOn, myId: SS.myId, status: SS.status });
