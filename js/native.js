// Sparkbot – bro til Android-appen (Capacitor) og nettleseren: deling, Google Play-anmeldelse. Alt har trygge reserveløsninger slik at nettversjonen og dagens app virker uten nye plugins.
export const PLAY_ID = 'com.hendtas.sparkbot';
export const PLAY_URL = 'https://play.google.com/store/apps/details?id=' + PLAY_ID;
// Delings-basen for ALLE invitasjons- og delekort-lenker. Bygges aldri av location.* (spillet kan kjøre i en portal-iframe, f.eks. CrazyGames/itch.io).
// Standard: testlenken. En portal kan overstyre den ved å sette window.SPARKBOT_SHARE_BASE før spillet lastes.
export const GAME_URL = 'https://kimhalmoy-hash.github.io/sparkbot-web/';
export function shareBase() { try { const o = typeof window !== 'undefined' && window.SPARKBOT_SHARE_BASE; if (typeof o === 'string' && /^https:\/\/[^\s]+$/.test(o)) return o.replace(/[?#].*$/, '').replace(/\/?$/, '/'); } catch (e) {} return GAME_URL; }
const cap = () => (typeof window !== 'undefined' && window.Capacitor) || null;
export const isApp = () => { try { const c = cap(); return !!(c && (c.isNativePlatform ? c.isNativePlatform() : (c.getPlatform && c.getPlatform() !== 'web'))); } catch (e) { return false; } };
export const forceApp = { on: false }; // kun for tester: later som om vi kjører i appen
export const inApp = () => forceApp.on || isApp();
// Kall et Capacitor-plugin uten bundler: Capacitor.Plugins[navn][metode] eller nativePromise. Kaster hvis pluginen ikke er installert i appen.
export async function callPlugin(name, method, opts = {}) {
  const c = cap(); if (!c) throw new Error('no-capacitor');
  const P = c.Plugins && c.Plugins[name]; if (P && typeof P[method] === 'function') return P[method](opts);
  if (typeof c.nativePromise === 'function' && (!c.isPluginAvailable || c.isPluginAvailable(name))) return c.nativePromise(name, method, opts);
  throw new Error('plugin-missing:' + name);
}
export const hasPlugin = name => { const c = cap(); try { return !!(c && ((c.Plugins && c.Plugins[name]) || (c.isPluginAvailable && c.isPluginAvailable(name)))); } catch (e) { return false; } };
// Del tekst + lenke. Returnerer 'shared' | 'copied' | 'cancel' | 'none'
export async function shareLink({ title, text, url }) {
  if (inApp() && hasPlugin('Share')) { try { await callPlugin('Share', 'share', { title, text, url, dialogTitle: title }); return 'shared'; } catch (e) { if (/cancel/i.test(String(e && (e.message || e)))) return 'cancel'; } }
  if (navigator.share) { try { await navigator.share({ title, text, url }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
  return (await copyText(text ? text + ' ' + url : url)) ? 'copied' : 'none';
}
export async function copyText(s) {
  try { await navigator.clipboard.writeText(s); return true; } catch (e) {}
  try { const t = document.createElement('textarea'); t.value = s; t.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return !!ok; } catch (e) { return false; }
}
// Åpne Google Play-siden (appen: market:// åpner Play-butikken, ellers nettlenken)
export const nativeHooks = { open: null }; // kun for tester
export function openPlayPage() {
  if (nativeHooks.open) { nativeHooks.open(inApp() ? 'market://details?id=' + PLAY_ID : PLAY_URL); return; }
  try { if (inApp()) { location.href = 'market://details?id=' + PLAY_ID; return; } window.open(PLAY_URL, '_blank', 'noopener'); } catch (e) { try { location.href = PLAY_URL; } catch (er) {} }
}
// Google Play in-app review. Returnerer 'native' hvis plugin finnes og ble kalt, ellers 'fallback'.
export async function requestNativeReview() {
  if (!inApp()) return 'web';
  if (hasPlugin('InAppReview')) { try { await callPlugin('InAppReview', 'requestReview', {}); return 'native'; } catch (e) {} }
  return 'fallback';
}
