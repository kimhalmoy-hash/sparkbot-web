// Kaste-kamp – menyer, lobby, HUD, sluttskjerm, delekort og dagens kamp-utfordring.
import * as A from './arena.js';
import * as N from './net.js';
import { sfx, unlockAudio } from './audio.js';
import { isTouch, COLORS } from './game.js';
import * as S from './skins.js';
import * as NV from './native.js';
import { tr, tf, isEn } from './i18n.js';

let C = null; const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SS = { role: 'off', peer: null, conns: new Map(), host: null, code: '', quick: false, players: [], nextId: 1, startAt: 0, matchOn: false, myId: 0, token: 0, tick: 0, lastSnap: 0, startIn: -1, status: '' };
export const WIN_HATS = [['kamphjelm', 1, 'Kamp-hjelm'], ['lynkrone', 3, 'Lyn-krone'], ['mester', 10, 'Arena-mester']];
const BOT_LEVELS = [0.3, 0.45, 0.55, 0.65, 0.75, 0.88, 0.4];
const HAT_ICON = { blomst: '🌸', kaptein: '⚓', nisse: '🎅', propell: '🌀', viking: '🪖', krone: '👑', polar: '❄️', vulkan: '🌋', galakse: '🪐', stjerne: '🌟', kamphjelm: '⚔️', lynkrone: '⚡', mester: '🏆', kokk: '👨‍🍳', trollmann: '🧙', hjerte: '💖' };
const DEFAULT_EQ = { hat: 'ingen', accent: 'kobolt', trail: 'ingen', win: 'konfetti' };
let matchInfo = { diff: 1, humans: 1 };
function daily() { const a = C.save().arena, k = S.dayKey(); if (a.daily.day !== k) { a.daily = { day: k, done: false }; C.persist(); } return S.dailyFor(k); }
function ensureSave() {
  const s = C.save(); S.ensureSkinSave(s); const a = s.arena;
  if (![0, 1, 2].includes(a.diff)) a.diff = 1; // bot-nivå: 0 Lett, 1 Middels (standard), 2 Vanskelig
  if (!a.daily) a.daily = { day: '', done: false }; if (!a.name) a.name = randName(); C.persist();
}
const DIFF_UI = [['🙂', 'Lett', 'Rolige, treige roboter – perfekt for de minste'], ['😎', 'Middels', 'Passe utfordring for de fleste'], ['🔥', 'Vanskelig', 'Kvikke roboter som sikter godt']];
export const getDiff = () => { const d = C && C.save().arena && C.save().arena.diff; return [0, 1, 2].includes(d) ? d : 1; };
function setDiff(d) { C.save().arena.diff = d; C.persist(); renderDiff(); }
function renderDiff() {
  const d = getDiff(); for (const b of document.querySelectorAll('#amDiff button')) { const on = +b.dataset.d === d; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }
  $('amDiffHint').textContent = tr(DIFF_UI[d][2]);
}
function randName() { const n = A.BOT_NAMES[Math.floor(Math.random() * A.BOT_NAMES.length)]; return n; }
const myName = () => C.save().arena.name;
const shareBase = NV.shareBase; // én konfigurerbar konstant – aldri location.href

export function initArenaUI(ctx) {
  C = ctx; ensureSave();
  A.initArena(ctx.renderer, { hud, event: onEvent, end: onEnd });
  const on = (id, f) => $(id).addEventListener('click', e => { unlockAudio(); f(e); });
  on('amBack', () => { sfx.click(); C.show(C.from || 'title'); });
  on('amQuick', () => { sfx.click(); quick(); });
  on('amRoom', () => { sfx.click(); createRoom(); });
  on('amJoin', () => { sfx.click(); const c = $('amCode').value.trim().toUpperCase(); if (!/^[A-Z0-9]{4,5}$/.test(c)) { sfx.deny(); C.toast(tr('Skriv inn koden du fikk av vennen din (4–5 tegn)'), 2000); return; } joinRoom(c); });
  $('amCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); });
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
  on('shCopy', async () => { sfx.click(); C.toast(await NV.copyText(cardUrl()) ? tr('Lenken er kopiert! 📋') : tr('Kunne ikke kopiere – del bildet i stedet'), 1800); });
  on('amGarage', () => { sfx.click(); C.openGarage(); });
  on('amDaily', () => { sfx.click(); openDaily(); });
  $('amDaily').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('amDaily').click(); } });
  on('dlClose', () => { sfx.click(); $('dailyModal').hidden = true; });
  on('dlGo', () => { sfx.click(); $('dailyModal').hidden = true; if (C.screen() !== 'arenaMenu') C.openArena(); });
  on('rvYes', () => { sfx.click(); $('reviewModal').hidden = true; C.save().arena.review.done = true; C.persist(); NV.openPlayPage(); });
  on('rvLater', () => { sfx.click(); $('reviewModal').hidden = true; });
  const hold = (id, set) => { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlockAudio(); try { el.setPointerCapture(e.pointerId); } catch (er) {} el.classList.add('down'); set(true); }); const up = () => { el.classList.remove('down'); set(false); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up); };
  hold('bDash', v => A.ctl.dash = v); hold('ahEmote', v => { A.ctl.emote = v; if (v) { A.ctl.emoteK = (A.ctl.emoteK + 1 + Math.floor(Math.random() * 3)) % A.EMO.length; $('ahEmote').textContent = A.EMO[(A.ctl.emoteK + 1) % A.EMO.length]; } });
  addEventListener('keydown', e => { if (C.screen() !== 'arena' || e.repeat) return; if (e.code === 'KeyQ' || e.code === 'KeyC') A.ctl.dash = true; if (e.code === 'KeyX') { A.ctl.emote = true; A.ctl.emoteK = Math.floor(Math.random() * A.EMO.length); } });
  addEventListener('keyup', e => { if (e.code === 'KeyQ' || e.code === 'KeyC') A.ctl.dash = false; if (e.code === 'KeyX') A.ctl.emote = false; });
}
export function onShow(name) {
  const pb = $('bPunch');
  if (name === 'arena') { pb.dataset.arena = '1'; setAct(false, true); $('bGrab').hidden = true; $('bGadget').hidden = true; $('arenaEnd').hidden = true; $('arenaQuit').hidden = true; $('shareModal').hidden = true; $('dailyModal').hidden = true; $('reviewModal').hidden = true; }
  else if (pb.dataset.arena) { delete pb.dataset.arena; pb.innerHTML = tr('<span>SLAG</span><small>hold=superspinn</small>'); pb.classList.remove('arena-act', 'hold'); }
  if (name === 'arenaMenu') renderMenu();
  if (name === 'arenaLobby') renderLobby();
  if (name !== 'arena' && name !== 'arenaLobby' && A.arenaActive() && SS.role === 'off') A.arenaStop();
}
let actHold = null; function setAct(h, force) { if (h === actHold && !force) return; actHold = h; const pb = $('bPunch'); pb.classList.add('arena-act'); pb.classList.toggle('hold', h); pb.innerHTML = h ? tr('<span>KAST</span><small>🚀 sikter selv</small>') : tr('<span>DYTT</span><small>✋ / kast</small>'); }

// ---------- Meny ----------
export function renderMenu() {
  const s = C.save(), a = s.arena; $('amCoins').textContent = s.coins; $('amName').textContent = tr(a.name); renderDiff();
  const d = daily(), ds = S.dailyStatus(s); $('amDaily').innerHTML = '<b>' + tr('📅 Dagens utfordring') + (ds.streak ? '<span class="stk">🔥 ' + ds.streak + '</span>' : '') + '</b>' + esc(d.ico + ' ' + tr(d.txt)) + ' · <b style="display:inline">+150</b><div class="dt">' + tr(a.daily.done ? '✔ Klart! Ny utfordring i morgen' : 'Trykk for streak og belønning') + '</div>';
  $('amGarageN').textContent = a.newGear ? '🎁 ' + a.newGear + tr(' nytt!') : '';
  const nx = WIN_HATS.find(h => a.wins < h[1]);
  $('amStats').innerHTML = '<div>' + tr('👑 Seire: <b>') + a.wins + '</b></div><div>' + tr('💥 Utslag: <b>') + a.kos + '</b></div><div>' + tr('🎮 Kamper: <b>') + a.games + '</b></div>' + (nx ? '<div class="nx">🎁 ' + esc(tr(nx[2])) + tr(' ved ') + nx[1] + ' ' + tr(nx[1] === 1 ? 'seier' : 'seire') + '</div>' : '<div class="nx">' + tr('🏆 Alle kamp-hatter låst opp!') + '</div>');
}
// ---------- Offline mot boter ----------
function botRoster(players, diff = 2) {
  const used = new Set(players.map(p => p.name)); const names = A.BOT_NAMES.filter(n => !used.has(n)).sort(() => Math.random() - 0.5); const out = players.slice(); let k = 0;
  const acc = A.BOT_ACC.slice().sort(() => Math.random() - 0.5); const hats = ['ingen', 'blomst', 'kaptein', 'nisse', 'propell', 'viking', 'polar', 'vulkan', 'galakse', 'ingen'];
  while (out.length < 8) { const lvl = BOT_LEVELS[k % BOT_LEVELS.length]; out.push({ id: 100 + k, name: names[k % names.length], ai: true, skill: A.makeSkill(lvl, Math.random, diff), eq: { acc: acc[k % acc.length], eye: ['#5ff4ff', '#ff7cf0', '#a8ff5a', '#ffe36b', '#ffae3a'][k % 5], hat: hats[(k * 3 + 1) % hats.length], trail: ['ingen', 'gnister', 'ingen', 'bobler', 'stjerner', 'ingen', 'hjerter', 'regnbue'][(k * 5 + 2) % 8], win: ['konfetti', 'fyrverkeri', 'stjerneregn', 'hjerteregn'][k % 4] } }); k++; }
  return out;
}
let recorded = false, outShown = false, matchMode = 'offline';
function beginMatch(o) { recorded = false; outShown = false; actHold = null; feedClear(); matchMode = o.mode; matchInfo = { diff: [0, 1, 2].includes(o.diff) ? o.diff : (o.mode === 'client' && [0, 1, 2].includes(SS.diff) ? SS.diff : 1), humans: (o.roster || []).filter(p => p.human).length }; A.arenaStart(o); C.show('arena'); }
export function startOffline(opts = {}) {
  resetNet(); const diff = getDiff(), roster = botRoster([{ id: 0, name: myName(), eq: C.save().eq, human: true }], diff);
  beginMatch({ mode: 'offline', roster, myId: 0, auto: !!opts.auto, diff });
}
// ---------- Nett: felles ----------
function resetNet() { SS.token++; clearInterval(SS.tick); try { SS.peer && SS.peer.destroy(); } catch (e) {} Object.assign(SS, { role: 'off', peer: null, host: null, code: '', quick: false, players: [], nextId: 1, startAt: 0, matchOn: false, myId: 0, startIn: -1 }); SS.conns.clear(); }
function hello() { return { t: 'hello', v: 1, name: myName(), eq: C.save().eq }; }
function lobbyStatus(txt) { SS.status = txt; if (C.screen() === 'arenaLobby') renderLobby(); }
function fallbackOffline(why) { resetNet(); C.toast(why || tr('Fant ingen online akkurat nå – du spiller mot boter! 🤖'), 2600); startOffline(); }
function code4() { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += L[Math.floor(Math.random() * L.length)]; return s; }
export async function quick() {
  resetNet(); const tk = SS.token; SS.quick = true; lobbyStatus(tr('Kobler til…')); C.show('arenaLobby');
  if (!await N.loadLib()) return tk === SS.token && fallbackOffline();
  let peer; try { peer = await N.openPeer(null); } catch (e) { return tk === SS.token && fallbackOffline(); }
  if (tk !== SS.token) { peer.destroy(); return; }
  lobbyStatus(tr('Ser etter en åpen kamp…'));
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
  try { peer.destroy(); } catch (e) {} if (tk === SS.token) fallbackOffline(tr('Alle kampene er fulle – du spiller mot boter mens du venter! 🤖'));
}
export async function createRoom(code) {
  resetNet(); const tk = SS.token; lobbyStatus(tr('Lager rom…')); C.show('arenaLobby');
  if (!await N.loadLib()) { if (tk === SS.token) { C.toast(tr('Fikk ikke kontakt med nettet. Prøv «Øv mot boter».'), 2800); resetNet(); C.show('arenaMenu'); } return; }
  for (let k = 0; k < 4; k++) { const c = code || code4();
    try { const p = await N.openPeer(N.roomPeerId(c)); if (tk !== SS.token) { p.destroy(); return; } return becomeHost(p, { quick: false, code: c }); }
    catch (e) { if (tk !== SS.token) return; if (e.type !== 'unavailable-id') { C.toast(tr('Fikk ikke kontakt med nettet. Prøv «Øv mot boter».'), 2800); resetNet(); C.show('arenaMenu'); return; } if (code) return joinRoom(code, true); }
  }
}
export async function joinRoom(code, noCreate) {
  resetNet(); const tk = SS.token; SS.code = code; lobbyStatus(tf('Kobler til rom {0}…', code)); C.show('arenaLobby');
  if (!await N.loadLib()) { if (tk === SS.token) fallbackOffline(tr('Fikk ikke kontakt med nettet – du spiller mot boter! 🤖')); return; }
  let peer; try { peer = await N.openPeer(null); } catch (e) { if (tk === SS.token) fallbackOffline(tr('Fikk ikke kontakt med nettet – du spiller mot boter! 🤖')); return; }
  if (tk !== SS.token) { peer.destroy(); return; }
  try { const r = await N.connectTo(peer, N.roomPeerId(code), hello(), 7000); if (tk !== SS.token) { peer.destroy(); return; } becomeClient(peer, r.conn, r.welcome); }
  catch (e) { try { peer.destroy(); } catch (er) {} if (tk !== SS.token) return;
    if (e.type === 'busy') { C.toast(e.why === 'full' ? tr('Rommet er fullt (8 spillere).') : tr('Rommet er midt i en kamp – prøv igjen om litt!'), 2600); resetNet(); C.show('arenaMenu'); }
    else if (e.type === 'peer-unavailable' && !noCreate) { C.toast(tf('Rom {0} fantes ikke – nå er det ditt! Del lenken 🙌', code), 2600); createRoom(code); }
    else { C.toast(tr('Fikk ikke kontakt med rommet. Prøv igjen!'), 2400); resetNet(); C.show('arenaMenu'); } }
}
// ---------- Vert ----------
function becomeHost(peer, o) {
  SS.role = 'host'; SS.peer = peer; SS.quick = o.quick; SS.code = o.code; SS.myId = 0; SS.nextId = 1; SS.matchOn = false;
  SS.players = [{ id: 0, name: myName(), eq: C.save().eq, human: true }]; SS.startAt = o.quick ? performance.now() + 9000 : 0;
  peer.on('connection', conn => { conn.on('data', d => hostData(conn, d)); conn.on('close', () => hostLost(conn)); conn.on('error', () => hostLost(conn)); });
  peer.on('disconnected', () => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) {} });
  SS.status = o.quick ? tr('Venter på flere spillere…') : tr('Rommet er klart! Del lenken med venner.');
  clearInterval(SS.tick); SS.tick = setInterval(hostTick, 250); C.show('arenaLobby');
}
const cleanName = n => String(n || 'Robot').replace(/[\u0000-\u001f<>]/g, '').slice(0, 18) || 'Robot';
function cleanEq(e) { const o = {}; if (e && typeof e === 'object') for (const k of ['hat', 'visor', 'jet', 'accent', 'trail', 'win']) if (typeof e[k] === 'string') o[k] = e[k].slice(0, 16); return o; }
function hostData(conn, d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'hello') {
    if (SS.matchOn || SS.players.length >= 8) { try { conn.send({ t: 'busy', why: SS.matchOn ? 'match' : 'full' }); } catch (e) {} setTimeout(() => { try { conn.close(); } catch (e) {} }, 600); return; }
    if (SS.conns.has(conn.peer)) return; const id = SS.nextId++; let nm = cleanName(d.name); while (SS.players.some(p => p.name === nm)) nm = nm.slice(0, 15) + ' ' + (id + 1);
    SS.conns.set(conn.peer, { conn, id }); SS.players.push({ id, name: nm, eq: cleanEq(d.eq), human: true });
    try { conn.send({ t: 'welcome', id, code: SS.code, quick: SS.quick }); } catch (e) {}
    if (SS.quick) SS.startAt = Math.max(SS.startAt, performance.now() + 4000);
    sfx.chime(); C.toast(tf('{0} ble med! 🎉', tr(nm)), 1600); broadcastRoster(); renderLobby(); return;
  }
  const c = SS.conns.get(conn.peer); if (!c) return;
  if (d.t === 'i' && SS.matchOn) A.arenaRemoteInput(c.id, d);
}
function hostLost(conn) {
  const c = SS.conns.get(conn.peer); if (!c) return; SS.conns.delete(conn.peer); const p = SS.players.find(q => q.id === c.id);
  if (SS.matchOn) { A.arenaDropHuman(c.id); if (p) C.toast(tf('{0} forlot kampen – en bot tar over 🤖', tr(p.name)), 1800); }
  SS.players = SS.players.filter(q => q.id !== c.id); broadcastRoster(); renderLobby();
}
function broadcast(m) { for (const c of SS.conns.values()) if (c.conn.open) { try { c.conn.send(m); } catch (e) {} } }
function broadcastRoster() { broadcast({ t: 'roster', players: SS.players.map(p => ({ id: p.id, name: p.name, eq: p.eq })), startIn: SS.startAt ? Math.max(0, Math.ceil((SS.startAt - performance.now()) / 1000)) : -1, code: SS.code, quick: SS.quick, matchOn: SS.matchOn, diff: getDiff() }); }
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
  broadcast({ t: 'start', roster: wire, seed, diff });
  beginMatch({ mode: 'host', roster, myId: 0, seed, send: m => broadcast(m), room: SS.code, diff });
}
// ---------- Klient ----------
function becomeClient(peer, conn, w) {
  SS.role = 'client'; SS.peer = peer; SS.host = conn; SS.myId = w.id | 0; SS.code = w.code || ''; SS.quick = !!w.quick; SS.matchOn = false; SS.status = tr('Du er med! Venter på at kampen starter…');
  conn.on('data', clientData); conn.on('close', clientLost); conn.on('error', clientLost);
  peer.on('disconnected', () => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) {} });
  clearInterval(SS.tick); SS.lastSnap = performance.now(); let lastTick = performance.now(); SS.tick = setInterval(() => { const now = performance.now(); if (now - lastTick > 2500) SS.lastSnap = now; lastTick = now; if (SS.role === 'client' && SS.matchOn && now - SS.lastSnap > 8000) clientLost(); }, 1000); // tåler at fanen/telefonen hakker (f.eks. ved lasting av arenaen)
  C.show('arenaLobby');
}
function clientData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 's') { SS.lastSnap = performance.now(); A.arenaSnapshot(d); return; }
  if (d.t === 'roster') { SS.players = (d.players || []).map(p => ({ id: p.id | 0, name: cleanName(p.name), eq: cleanEq(p.eq) })); SS.startIn = d.startIn; if ([0, 1, 2].includes(d.diff)) SS.diff = d.diff; if (C.screen() === 'arenaLobby') renderLobby(); return; }
  if (d.t === 'start') { SS.matchOn = true; SS.lastSnap = performance.now(); const roster = (d.roster || []).slice(0, 8).map(p => ({ id: p.id | 0, name: cleanName(p.name), eq: p.ai ? p.eq : cleanEq(p.eq), human: !!p.human, ai: !!p.ai }));
    beginMatch({ mode: 'client', roster, diff: d.diff, myId: SS.myId, send: m => { if (SS.host && SS.host.open) SS.host.send(m); }, room: SS.code }); return; }
  if (d.t === 'lobby') { SS.matchOn = false; SS.status = tr('Verten gjør klar en ny kamp…'); return; }
}
function clientLost() { if (SS.role !== 'client') return; resetNet(); A.arenaStop(); C.toast(tr('Mistet kontakten med verten 😕'), 2400); C.show('arenaMenu'); }
// ---------- Lobby ----------
const skinCol = eq => (eq && COLORS.accent[eq.accent]) || '#2fc2a6';
function slotHtml(p, me) { const e = p.eq || {}; const ic = e.hat && e.hat !== 'ingen' && HAT_ICON[e.hat] ? HAT_ICON[e.hat] : '🤖'; return '<div class="slot on' + (p.id === me ? ' me' : '') + '"><i class="sk" style="--c:' + skinCol(e) + '">' + ic + '</i>' + esc(p.id === me ? tr(p.name) + tr(' (deg)') : tr(p.name)) + '</div>'; }
function renderLobby() {
  $('alTitle').textContent = SS.code ? tr('Rom ') + SS.code : tr(SS.quick ? 'Hurtigkamp' : 'Kaste-kamp');
  $('alStatus').textContent = tr(SS.status);
  $('alCodeBox').hidden = !SS.code; $('alCode').textContent = SS.code; $('alShareRow').hidden = !SS.code || SS.role === 'off'; $('alLink').textContent = SS.code ? roomUrl().replace(/^https?:\/\//, '') : '';
  const pl = SS.players.slice(0, 8); let h = '';
  for (let i = 0; i < 8; i++) { const p = pl[i]; h += p ? slotHtml(p, SS.myId) : '<div class="slot"><i class="sk empty">🤖</i>' + tr('Bot fyller plassen') + '</div>'; }
  $('alSlots').innerHTML = SS.role === 'off' ? '' : h;
  $('alStart').hidden = SS.role !== 'host'; $('alStart').textContent = tr(SS.quick ? '▶ Start nå' : '▶ Start kampen');
  renderLobbyCount();
}
function renderLobbyCount() {
  let t = '';
  if (SS.role === 'host' && SS.quick && SS.startAt) t = tf('Starter om {0} s – boter fyller tomme plasser', Math.max(0, Math.ceil((SS.startAt - performance.now()) / 1000)));
  else if (SS.role === 'host') t = tr(SS.players.length > 1 ? 'Trykk Start når alle er med! Tomme plasser fylles av boter.' : 'Send lenken eller koden til en venn. Tomme plasser fylles av boter 🤖');
  else if (SS.role === 'client') t = SS.startIn > 0 ? (isEn() ? 'Starting in ' + SS.startIn + ' s' : 'Starter om ' + SS.startIn + ' s') : tr('Venter på at verten starter – boter fyller tomme plasser');
  const dd = SS.role === 'host' ? getDiff() : SS.diff; if (SS.role !== 'off' && [0, 1, 2].includes(dd)) t += (t ? ' · ' : '') + tf('🤖 Bot-nivå: {0}', tr(DIFF_UI[dd][1]));
  $('alCount').textContent = t;
}
export const roomUrl = (code = SS.code) => shareBase() + '?room=' + code;
async function shareLink() {
  const url = roomUrl(), text = tf('Bli med meg i Sparkbot Kaste-kamp! 🤖⚔️ Rom-kode: {0}', SS.code);
  const res = await NV.shareLink({ title: tr('Sparkbot – Kaste-kamp'), text, url });
  if (res === 'copied') C.toast(tr('Lenken er kopiert – lim den inn til en venn! 📋'), 2400); else if (res === 'none') C.toast(tr('Kopier lenken under koden 👇'), 2600);
}
async function copyLink() { C.toast(await NV.copyText(roomUrl()) ? tr('Lenken er kopiert! 📋') : tr('Hold fingeren på lenken under koden for å kopiere 👇'), 2200); }
// ---------- I kampen ----------
let hudL = {}, flashTxt = '', flashUntil = 0, flashCls = '', tipUntil = 0, outAt = 0;
function flash(txt, ms = 1600, cls = 'big') { flashTxt = txt; flashUntil = performance.now() + ms; flashCls = cls; }
function feedClear() { $('ahFeed').innerHTML = ''; hudL = {}; flashUntil = 0; tipUntil = performance.now() + 9000; outAt = 0; $('ahTip').textContent = tr(isTouch ? 'Gå over ting = plukk opp · KAST mot rivalene · Ikke fall av øya!' : 'WASD = gå · Mellomrom = hopp · F / klikk = kast & dytt · Q = dash · X = emote'); $('ahTip').hidden = false; }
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
  else if (h.warn && h.warn.now) { b = tr(h.warn.ring >= A.BEACH_R ? '⚠️ Stranden synker – hopp opp på åsen!' : h.warn.ring >= A.HILL_R ? '⚠️ Åsene synker – hopp opp på toppen!' : '⚠️ Toppen smuldrer!'); cls = 'warn'; }
  else if (h.warn && h.warn.next < 5.5) { b = tf('{0} synker om {1}', tr(h.warn.ring >= A.BEACH_R ? 'Stranden' : h.warn.ring >= A.HILL_R ? 'Åsene' : 'Toppen'), Math.ceil(h.warn.next)) + '…'; cls = 'warn soft'; }
  else if (!h.meAlive && h.spec) { b = tr('👀 Ser på ') + tr(h.spec); cls = 'spec'; }
  if (b !== hudL.b || cls !== hudL.cls) { const e = $('ahBanner'); e.textContent = b; e.className = 'ah-banner ' + cls; e.hidden = !b; if (cls === 'count' || cls === 'go') { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; if (cls === 'count' && b !== hudL.b) sfx.click(); } hudL.b = b; hudL.cls = cls; }
  if (now > tipUntil && !$('ahTip').hidden) $('ahTip').hidden = true;
  if ($('bPunch').dataset.arena) setAct(h.holding && h.meAlive);
  const dn = h.meAlive ? h.dashN : 0; if (dn !== hudL.dn) { $('bDash').hidden = !dn; $('bDashN').textContent = 'DASH ×' + dn; hudL.dn = dn; }
  const pw = (h.shield ? '<span class="pw sh">' + tr('🛡️ Skjold') + '</span>' : '') + (h.mega ? '<span class="pw mg">' + tr('💥 MEGA-kast') + '</span>' : ''); if (pw !== hudL.pw) { $('ahPows').innerHTML = pw; hudL.pw = pw; }
  if (!h.meAlive && h.phase === 'play' && h.t > 0) { if (!outAt) outAt = now; if (!outShown && now - outAt > 2200) { outShown = true; record(A.arenaResult()); showEnd(A.arenaResult(), false); } }
}
const NICE = { throw: '🎯', mega: '💥', shove: '✋', dash: '💨', boom: '🧨' };
let lastCause = {};
function onEvent(e, rn, bn) {
  const me = A.arenaInfo().myId;
  if (e.k === 'hit') lastCause[e.r] = e.why;
  if (e.k === 'ko') {
    const ic = NICE[lastCause[e.r]] || '💥';
    feed(e.by >= 0 ? '<b class="' + (e.by === me ? 'me' : '') + '">' + esc(bn) + '</b> ' + ic + ' <b class="' + (e.r === me ? 'me' : '') + '">' + esc(rn) + '</b>' : '<b class="' + (e.r === me ? 'me' : '') + '">' + esc(rn) + '</b> ' + tr('falt utfor kanten 😱'));
    if (e.by === me) flash(tr('💥 UTSLAG! +10'), 1500, 'big ko'); if (e.r === me) flash(tr('😵 Du er ute!') + tr(' Nr. ') + e.place, 2200, 'big out');
  }
  if (e.k === 'pow' && e.r === me) flash(tr(e.type === 'mega' ? '💥 MEGA-kast ×2!' : e.type === 'shield' ? '🛡️ Skjold på!' : '💨 Dash ×3 – trykk DASH!'), 1500, 'pow');
  if (e.k === 'shield' && e.r === me) flash(tr('🛡️ Skjoldet reddet deg!'), 1200, 'pow');
  if (e.k === 'win') { feed('👑 <b class="' + (e.r === me ? 'me' : '') + '">' + esc(rn) + '</b> ' + tr('vant kronen!')); }
  if (e.k === 'go') lastCause = {};
}
// ---------- Slutt ----------
// Belønningsflyt: forutsigbart (gnister, milepæler, dagens utfordring + streak) + en liten overraskelsesgave av og til. Ingen straff.
function autoEquip(cat, id) { const s = C.save(); const cur = s.eq[cat]; if (!cur || cur === DEFAULT_EQ[cat]) { C.equip(cat, id); return true; } return false; }
function record(r) {
  if (recorded || !r) return; recorded = true; const s = C.save(), a = s.arena; const out = { coins: 5 + r.kos * 10 + (r.win ? 60 : 0), daily: null, unlock: null, streak: null, unlocks: [], gift: null, equipped: [] };
  a.games++; a.kos += r.kos; if (r.win) a.wins++; a.best = Math.max(a.best || 0, r.kos); if (matchInfo.humans >= 2) a.friendGames++;
  const d = daily(); if (!a.daily.done && S.dailyMatch(d, r, matchInfo)) { a.daily.done = true; out.coins += 150; out.daily = d; const cd = S.completeDaily(s, { src: 'kamp' }); if (cd) out.streak = cd; }
  for (const [id, req, nm] of WIN_HATS) if (a.wins >= req && !s.owned.hat.includes(id)) { s.owned.hat.push(id); out.unlock = nm; }
  s.coins += out.coins;
  out.unlocks = S.evalMilestones(s, C.rescued ? C.rescued() : 0);
  out.gift = out.streak && out.streak.gift ? out.streak.gift : S.rollGift(s, { win: r.win });
  const fresh = out.unlocks.map(u => [u.cat, u.id]); if (out.gift && out.gift.kind === 'item') fresh.push([out.gift.cat, out.gift.id]);
  for (const [cat, id] of fresh) if (autoEquip(cat, id)) out.equipped.push(id);
  a.newGear = (a.newGear || 0) + fresh.length + (out.unlock ? 1 : 0);
  C.persist(); r.reward = out; r.diff = matchInfo.diff; r.humans = matchInfo.humans; lastRes = r; return out;
}
let lastRes = null;
function onEnd(r) { const first = !recorded; record(r); if (!first && lastRes) r.reward = lastRes.reward; lastRes = r; showEnd(r, true); }
function nextMilestone(s) { let best = null, br = -1; for (const m of S.MILESTONES) { if (s.arena.ms[m.id]) continue; const [n, t] = m.prog({ a: s.arena, rescued: C.rescued ? C.rescued() : 0 }); const k = n / t; if (k > br) { br = k; best = { m, n, t }; } } return best; }
let giftT = 0, reviewT = 0;
function showEnd(r, final) {
  if (!r) return; lastRes = r; const s = C.save(), a = s.arena; const rw = r.reward || { coins: 0 };
  const medal = r.place === 2 ? '🥈' : r.place === 3 ? '🥉' : '😵';
  $('aeTitle').textContent = r.win ? tr('👑 DU VANT!') : medal + tr(' Nr. ') + r.place + tr(' av ') + r.total;
  $('aeCard').classList.toggle('lose', !r.win);
  $('aeSub').textContent = r.win ? tr('Sistemann på øya – kronen er din!') : final ? (r.winnerName ? tf('{0} vant kronen.', tr(r.winnerName)) : tr('Kampen er over.')) : tr('Du falt av øya – kampen fortsetter uten deg.');
  const mm = Math.floor(r.survived / 60) + ':' + String(r.survived % 60).padStart(2, '0');
  $('aeStats').innerHTML = '<span>💥 <b>' + r.kos + '</b> ' + tr('utslag') + '</span><span>🎯 <b>' + r.landed + '</b> ' + tr('treff') + '</span><span>⏱ <b>' + mm + '</b> ' + tr('på øya') + '</span><span>✨ <b>' + r.pows + '</b> power-ups</span>';
  const nx = WIN_HATS.find(h => a.wins < h[1]);
  let nt = '<b>+' + rw.coins + tr(' gnister') + '</b>'; if (rw.daily) nt += '<br>' + tr('🎉 Dagens utfordring klart! (+150)'); if (rw.streak) nt += '<br>🔥 ' + tf('{0} {1} på rad! +{2} i streak-bonus', rw.streak.streak, tr(rw.streak.streak === 1 ? 'dag' : 'dager'), rw.streak.coins);
  if (rw.unlock) nt += '<br>' + tf('🎁 Ny hatt låst opp: <b>{0}</b> – se Garderoben!', esc(tr(rw.unlock)));
  else if (nx && !(rw.unlocks && rw.unlocks.length)) nt += '<br>' + tr('Neste premie: ') + esc(tr(nx[2])) + tr(' ved ') + nx[1] + ' ' + tr(nx[1] === 1 ? 'seier' : 'seire') + ' (' + a.wins + '/' + nx[1] + ')';
  if (!rw.daily && !a.daily.done) nt += '<br>' + tr('📅 Dagens: ') + esc(tr(daily().txt));
  const nm = nextMilestone(s); if (nm && !(rw.unlocks && rw.unlocks.length)) nt += '<br>' + tr('🎯 Neste belønning: ') + esc(tr(nm.m.txt)) + ' (' + Math.min(nm.n, nm.t) + '/' + nm.t + ')';
  $('aeNext').innerHTML = nt;
  const un = rw.unlocks || []; $('aeUnlocks').hidden = !un.length;
  $('aeUnlocks').innerHTML = un.map((u, i) => '<div class="un" style="animation-delay:' + (0.15 + i * 0.2) + 's"><i style="--c:' + (u.col || 'rgba(255,255,255,.25)') + '">' + (u.icon || '🎨') + '</i><div><b>' + tr('Ny belønning!') + '</b> ' + esc(tr(u.name)) + '<small>' + esc(tr(u.txt)) + (rw.equipped && rw.equipped.includes(u.id) ? tr(' · Den er på deg nå!') : '') + '</small></div></div>').join('');
  const gf = $('aeGift'); gf.classList.remove('open'); gf.hidden = !rw.gift;
  if (rw.gift) { const g = rw.gift; gf.innerHTML = '<div class="box">🎁</div><div class="wait">' + tr('Overraskelse til deg!') + '</div><div class="rv">' + (g.kind === 'item' ? (g.icon || '🎁') + ' ' + tf('{0} er låst opp!', esc(tr(g.name))) + ' <small>' + tr(rw.equipped && rw.equipped.includes(g.id) ? 'Den er på deg nå!' : 'Se Garderoben') + '</small>' : '⚡ +' + tf('{0} bonusgnister!', g.n)) + '</div>';
    clearTimeout(giftT); if (rw.giftShown) gf.classList.add('open'); else giftT = setTimeout(() => { gf.classList.add('open'); rw.giftShown = true; sfx.chime(); }, 1100); }
  const online = matchMode !== 'offline';
  $('aeAgain').hidden = online && !final; $('aeAgain').textContent = tr(online && SS.role === 'client' ? '↻ Bli med på neste' : '↻ Spill igjen');
  $('aeWatch').hidden = final; $('aeShare').textContent = tr(r.win ? '📤 Del seier' : '📤 Utfordre venner');
  $('aeGetApp').hidden = !(r.win && !NV.inApp());
  $('arenaEnd').hidden = false; if (r.win) { sfx.fanfare(); maybeReview(r); }
}
// Anmeldelse: bare i Android-appen, bare etter en mestringsøkt (første seier – og høyst én påminnelse etter 5 seire, minst en uke senere).
export function reviewDue(a, now = Date.now()) { const rv = a.review; if (!rv || rv.done) return false; return (a.wins === 1 && rv.asked === 0) || (a.wins >= 5 && rv.asked === 1 && now - rv.last > 7 * 864e5); }
function maybeReview(r) {
  const a = C.save().arena; if (!r.win || !NV.inApp() || !reviewDue(a)) return; if (r.reviewTried) return; r.reviewTried = true;
  clearTimeout(reviewT); reviewT = setTimeout(async () => {
    if ($('arenaEnd').hidden) return; const rv = a.review; rv.asked++; rv.last = Date.now(); C.persist();
    const res = await NV.requestNativeReview(); if (res === 'native') { rv.done = true; C.persist(); return; } // Googles egen dialog
    $('reviewModal').hidden = false; // ellers en vennlig spørsmål som åpner Play-siden
  }, 2800);
}
// ---------- Dagens utfordring (vindu) ----------
export function openDaily() {
  const s = C.save(), a = s.arena, d = daily(), st = S.dailyStatus(s); const done = !!a.daily.done;
  $('dlIco').textContent = d.ico; $('dlTxt').textContent = tr(d.txt); $('dlRew').textContent = tr('Belønning: +150 gnister + streak-bonus') + (st.streak >= 1 ? ' (' + Math.min(st.streak + (st.done ? 0 : 1), 7) * 10 + ')' : ' (10)');
  $('dlState').textContent = tr(done ? '✔ Klart i dag! Ny utfordring i morgen.' : 'Ikke tatt i dag – ingen stress, du har hele dagen!'); $('dlState').classList.toggle('done', done);
  let lit = st.streak > 0 ? ((st.streak - 1) % 7) + 1 : 0; if (!st.done && lit === 7) lit = 0; const today = st.done ? lit : lit + 1;
  $('dlStreakTxt').textContent = st.streak > 0 ? '🔥 ' + st.streak + tr(st.streak === 1 ? ' dag' : ' dager') + tr(' på rad') : tr('🔥 Start en streak i dag!');
  $('dlDays').innerHTML = Array.from({ length: 7 }, (_, i) => { const n = i + 1, gift = n === 3 || n === 7; return '<div class="dd' + (n <= lit ? ' on' : '') + (n === today ? ' today' : '') + (gift ? ' gift' : '') + '"><i>' + (n <= lit ? '🔥' : gift ? '🎁' : '⭐') + '</i>' + n + '</div>'; }).join('');
  $('dlHint').textContent = tr('Gave på dag 3 og 7. Hopper du over en dag, mister du ikke streaken 💛');
  const sd = C.starDaily ? C.starDaily() : null; $('dlStar').innerHTML = sd ? tr('★ <b>Stjerne-utfordring</b> i Stjernebasen: {0}').replace('{0}', '') + esc(tr(sd.txt)) + (sd.done ? ' ✔' : '') + '<br><small>' + tr('Teller også for streaken din.') + '</small>' : '';
  $('dlGo').textContent = tr(done ? '⚔️ Spill Kaste-kamp' : '⚔️ Ta utfordringen'); $('dailyModal').hidden = false;
}
function playAgain() {
  $('arenaEnd').hidden = true;
  if (SS.role === 'host') { A.arenaStop(); SS.matchOn = false; broadcast({ t: 'lobby' }); if (SS.quick) SS.startAt = performance.now() + 8000; SS.status = tr(SS.quick ? 'Ny kamp snart – venter på flere spillere…' : 'Klar for ny kamp! Trykk Start.'); C.show('arenaLobby'); }
  else if (SS.role === 'client') { A.arenaStop(); SS.status = tr('Venter på at verten starter neste kamp…'); C.show('arenaLobby'); }
  else startOffline();
}
function leaveMatch() { $('arenaQuit').hidden = true; $('arenaEnd').hidden = true; resetNet(); A.arenaStop(); C.show('arenaMenu'); }
// ---------- Delekort ----------
let cardCanvas = null;
const hatName = id => tr((S.itemOf('hat', id) || {}).name || ({ blomst: 'Blomsterkrans', kaptein: 'Kapteinslue', nisse: 'Nisselue', propell: 'Propell-lue', viking: 'Vikinghjelm', krone: 'Krone', polar: 'Polar-helt', vulkan: 'Vulkan-ridder', galakse: 'Galakse-ring', stjerne: 'Galakse-konge', kamphjelm: 'Kamp-hjelm', lynkrone: 'Lyn-krone', mester: 'Arena-mester' })[id] || '');
const cardUrl = () => (SS.role !== 'off' && SS.code ? roomUrl() : shareBase());
export function openShareCard() {
  const r = lastRes || A.arenaResult(); if (!r) return; const eq = C.save().eq || {}; const hero = A.captureHero(undefined, !!r.win);
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2238d8'); bg.addColorStop(0.55, '#7a5cff'); bg.addColorStop(1, r.win ? '#ffb36a' : '#ff9a8a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const sg = g.createRadialGradient(W / 2, 560, 60, W / 2, 560, 760); sg.addColorStop(0, 'rgba(255,255,255,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H);
  if (r.win) { g.save(); g.translate(W / 2, 560); for (let k = 0; k < 14; k++) { g.rotate(Math.PI / 7); g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -900); g.lineTo(90, -900); g.fill(); } g.restore(); }
  g.globalAlpha = 0.16; const cols = ['#fff', '#ffe36b', '#7ff7ff', '#ff9ad0']; for (let i = 0; i < 34; i++) { g.save(); g.translate(Math.random() * W, Math.random() * H); g.rotate(Math.random() * 3); g.fillStyle = cols[i % 4]; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? 8 : 20; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); g.restore(); } g.globalAlpha = 1;
  const txt = (s, x, y, size, fill, stroke, sw = 10, align = 'center') => { g.font = '700 ' + size + 'px Fredoka, sans-serif'; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (stroke) { g.lineWidth = sw; g.strokeStyle = stroke; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
  txt('SPARK', 430, 110, 120, '#ffffff', '#1f4fd0', 16); txt('BOT', 760, 118, 120, '#ffd23f', '#d0601f', 16); txt(tr('⚔️ KASTE-KAMP'), W / 2, 205, 50, '#ffffff', 'rgba(10,20,60,.6)', 8);
  const X = 110, Y = 260, S2 = 860; g.save(); g.beginPath(); g.roundRect(X, Y, S2, S2 * 0.78, 50); g.clip(); g.fillStyle = 'rgba(20,40,140,.35)'; g.fillRect(X, Y, S2, S2); if (hero) g.drawImage(hero, 0, 720 * 0.11, 720, 720 * 0.78, X, Y, S2, S2 * 0.78); else { g.fillStyle = '#4f7bff'; g.fillRect(X, Y, S2, S2); } g.restore();
  g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.beginPath(); g.roundRect(X, Y, S2, S2 * 0.78, 50); g.stroke();
  const nm = tr(myName()), hn = eq.hat && eq.hat !== 'ingen' ? hatName(eq.hat) : ''; const tag = '🤖 ' + nm + (hn ? ' · ' + hn : ''); g.font = '700 38px Fredoka, sans-serif'; const tw = Math.min(g.measureText(tag).width + 56, S2 - 40); g.fillStyle = 'rgba(15,30,80,.72)'; g.beginPath(); g.roundRect(X + 22, Y + S2 * 0.78 - 78, tw, 56, 28); g.fill(); txt(tag, X + 22 + tw / 2, Y + S2 * 0.78 - 49, 38, '#ffffff');
  const by = Y + S2 * 0.78 + 20; g.fillStyle = r.win ? '#ffd23f' : '#ffffff'; g.beginPath(); g.roundRect(150, by, W - 300, 120, 60); g.fill();
  txt(r.win ? tr('👑 JEG VANT!') : tr('Nr. ') + r.place + tr(' av ') + r.total + '!', W / 2, by + 62, 76, r.win ? '#5a2a00' : '#1f3f9a');
  const chips = ['💥 ' + r.kos + tr(' utslag'), '🎯 ' + r.landed + tr(' treff'), '⏱ ' + Math.floor(r.survived / 60) + ':' + String(r.survived % 60).padStart(2, '0')];
  chips.forEach((s, i) => { const cx = 210 + i * 330; g.fillStyle = 'rgba(15,30,80,.55)'; g.beginPath(); g.roundRect(cx - 150, by + 145, 300, 84, 42); g.fill(); txt(s, cx, by + 189, 40, '#ffffff'); });
  txt(tr('Kan du slå meg? Spill gratis i nettleseren:'), W / 2, H - 92, 38, '#ffffff', 'rgba(10,20,60,.5)', 6);
  txt(cardUrl().replace(/^https?:\/\//, ''), W / 2, H - 42, 34, '#ffe36b', 'rgba(10,20,60,.6)', 6);
  cardCanvas = c; $('shImg').src = c.toDataURL('image/png'); $('shLink').textContent = cardUrl().replace(/^https?:\/\//, '') + (SS.role !== 'off' && SS.code ? '  ·  ' + tr('Kode: ') + SS.code : ''); $('shareModal').hidden = false;
}
const shareText = r => (r.win ? tr('Jeg vant Kaste-kamp i Sparkbot! 👑 Kan du slå meg?') : tf('Jeg ble nr. {0} i Kaste-kamp i Sparkbot! Kan du slå meg? 🤖', r.place));
async function doShareCard() {
  const r = lastRes || {}; const url = cardUrl(), text = shareText(r), title = tr('Sparkbot – Kaste-kamp');
  try {
    if (NV.inApp()) { const res = await NV.shareLink({ title, text, url }); if (res === 'copied') C.toast(tr('Lenken er kopiert! 📋 Lim den inn til en venn.'), 2400); return; } // appen: tekst + lenke (bildet kan tas skjermbilde av)
    let blob = null; try { blob = await new Promise(res => cardCanvas.toBlob(res, 'image/png')); } catch (e) {}
    // 1) delingsark (kan være blokkert i en portal-iframe – da går vi videre uten feilmelding)
    try {
      if (blob && navigator.canShare) { const file = new File([blob], 'sparkbot-kastekamp.png', { type: 'image/png' }); if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title, text: text + ' ' + url }); return; } }
      if (navigator.share) { await navigator.share({ title, text, url }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    // 2) last ned bildet + kopier lenken – begge kan være blokkert i en iframe
    let saved = false; try { if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sparkbot-kastekamp.png'; document.body.appendChild(a); a.click(); a.remove(); saved = true; setTimeout(() => URL.revokeObjectURL(a.href), 4000); } } catch (e) {}
    const copied = await NV.copyText(text + ' ' + url);
    C.toast(saved && copied ? tr('Bildet er lagret og lenken kopiert! 📋') : copied ? tr('Lenken er kopiert 📋 – hold fingeren på bildet for å lagre det') : saved ? tr('Bildet er lagret! Lenken står under bildet 👇') : tr('Hold fingeren på bildet for å lagre det – lenken står under 👇'), 3200);
  } catch (e) { C.toast(tr('Hold fingeren på bildet for å lagre det – lenken står under 👇'), 3000); }
}
export const arenaUIState = () => ({ role: SS.role, code: SS.code, quick: SS.quick, players: SS.players.map(p => ({ id: p.id, name: p.name, eq: p.eq })), matchOn: SS.matchOn, myId: SS.myId, status: SS.status });
