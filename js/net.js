// Kaste-kamp – nettverk. WebRTC peer-to-peer via PeerJS (lib/peerjs.min.js, MIT) og den gratis offentlige PeerJS-signalserveren.
// Ingen egen server: verten (en av spillerne) kjører kampen, de andre sender input og får øyeblikksbilder.
const PFX = 'sparkbot-kk1-';
export const QUICK_IDS = [1, 2, 3, 4].map(n => PFX + 'q' + n);
export const roomPeerId = code => PFX + 'r-' + String(code).toUpperCase();
let libP = null;
export function loadLib() {
  if (window.Peer) return Promise.resolve(true); if (libP) return libP;
  libP = new Promise(res => { const s = document.createElement('script'); s.src = './lib/peerjs.min.js'; s.onload = () => res(!!window.Peer); s.onerror = () => { libP = null; res(false); }; document.head.appendChild(s); setTimeout(() => res(!!window.Peer), 8000); });
  return libP;
}
function opts() {
  const q = new URLSearchParams(location.search); const h = q.get('peerhost');
  if (h) return { host: h, port: +(q.get('peerport') || 9000), path: q.get('peerpath') || '/', secure: false, key: 'peerjs', debug: 0, config: { iceServers: [] } };
  return { debug: 0 };
}
export function openPeer(id, ms = 9000) {
  return new Promise((res, rej) => {
    let done = false, p; try { p = id ? new window.Peer(id, opts()) : new window.Peer(opts()); } catch (e) { rej({ type: 'init' }); return; }
    const to = setTimeout(() => { if (done) return; done = true; try { p.destroy(); } catch (e) {} rej({ type: 'timeout' }); }, ms);
    p.on('open', () => { if (done) return; done = true; clearTimeout(to); res(p); });
    p.on('error', e => { if (done) return; done = true; clearTimeout(to); try { p.destroy(); } catch (er) {} rej({ type: (e && e.type) || 'error' }); });
  });
}
export function connectTo(peer, hostId, hello, ms = 6000) {
  return new Promise((res, rej) => {
    let done = false; const conn = peer.connect(hostId, { reliable: true, serialization: 'json' });
    const onErr = e => { if (e && e.type === 'peer-unavailable') fin(false, { type: 'peer-unavailable' }); };
    const fin = (ok, v) => { if (done) return; done = true; clearTimeout(to); try { peer.off('error', onErr); } catch (e) {} if (ok) res(v); else { try { conn.close(); } catch (e) {} rej(v); } };
    peer.on('error', onErr);
    const to = setTimeout(() => fin(false, { type: 'timeout' }), ms);
    conn.on('open', () => { try { conn.send(hello); } catch (e) {} });
    conn.on('data', d => { if (d && d.t === 'welcome') fin(true, { conn, welcome: d }); else if (d && d.t === 'busy') fin(false, { type: 'busy', why: d.why }); });
    conn.on('error', () => fin(false, { type: 'conn' }));
  });
}
