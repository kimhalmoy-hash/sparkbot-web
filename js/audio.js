// Sparkbot – Web Audio synth (ingen lydfiler). Stille til første brukerhandling.
let ctx = null, master = null, musicGain = null, sfxGain = null;
let muted = localStorage.getItem('sparkbot_mute') === '1';
let hoverOsc = null, hoverGain = null, musicTimer = null, musicStep = 0, musicMode = 'none';

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    if (musicMode !== 'none') startMusic(musicMode);
  } catch (e) { ctx = null; }
}
export function isMuted() { return muted; }
export function setMuted(m) { muted = m; localStorage.setItem('sparkbot_mute', m ? '1' : '0'); if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.03); }

function tone(freq, dur, { type = 'sine', vol = 0.3, attack = 0.005, slide = 0, delay = 0, dest } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, { vol = 0.25, freq = 1200, q = 1, delay = 0, type = 'bandpass' } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12);

export const sfx = {
  coin() { tone(N(88), 0.09, { type: 'square', vol: 0.08 }); tone(N(93), 0.16, { type: 'square', vol: 0.08, delay: 0.06 }); },
  jump() { tone(320, 0.16, { type: 'triangle', vol: 0.25, slide: 2.1 }); },
  boing() { tone(180, 0.35, { type: 'sine', vol: 0.4, slide: 3.2 }); tone(260, 0.3, { type: 'triangle', vol: 0.15, slide: 2.5, delay: 0.03 }); },
  punch() { noise(0.09, { vol: 0.35, freq: 900, q: 0.8 }); tone(160, 0.08, { type: 'square', vol: 0.12, slide: 0.5 }); },
  spin() { noise(0.35, { vol: 0.2, freq: 2400, q: 3 }); tone(300, 0.35, { type: 'sawtooth', vol: 0.05, slide: 2 }); },
  crate() { noise(0.22, { vol: 0.45, freq: 500, q: 0.7, type: 'lowpass' }); tone(120, 0.15, { type: 'square', vol: 0.1, slide: 0.6 }); },
  pop() { tone(600, 0.12, { type: 'sine', vol: 0.3, slide: 0.4 }); noise(0.1, { vol: 0.2, freq: 3000 }); },
  hurt() { tone(400, 0.3, { type: 'sawtooth', vol: 0.15, slide: 0.4 }); },
  splash() { noise(0.5, { vol: 0.35, freq: 700, q: 0.5, type: 'lowpass' }); },
  chime() { [84, 88, 91, 96].forEach((n, i) => tone(N(n), 0.5, { type: 'sine', vol: 0.12, delay: i * 0.05 })); },
  ring() { tone(N(84), 0.25, { type: 'triangle', vol: 0.15 }); tone(N(91), 0.4, { type: 'triangle', vol: 0.15, delay: 0.08 }); },
  rescue() { [72, 76, 79, 84, 88, 91].forEach((n, i) => tone(N(n), 0.35, { type: 'triangle', vol: 0.18, delay: i * 0.07 })); tone(N(96), 0.8, { type: 'sine', vol: 0.15, delay: 0.45 }); },
  gadget() { tone(200, 0.35, { type: 'sawtooth', vol: 0.12, slide: 4 }); noise(0.3, { vol: 0.2, freq: 1800, q: 1.5 }); },
  magnet() { tone(110, 0.6, { type: 'sine', vol: 0.3, slide: 3 }); tone(220, 0.6, { type: 'triangle', vol: 0.1, slide: 3, delay: 0.05 }); },
  shatter() { noise(0.5, { vol: 0.4, freq: 3500, q: 0.6 }); [96, 100, 103].forEach((n, i) => tone(N(n), 0.2, { type: 'sine', vol: 0.06, delay: i * 0.04 })); },
  crumble() { noise(0.4, { vol: 0.25, freq: 2500, q: 2 }); },
  chest() { [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => tone(N(n), 0.3, { type: 'square', vol: 0.06, delay: i * 0.05 })); },
  bossHit() { tone(90, 0.5, { type: 'sawtooth', vol: 0.3, slide: 0.5 }); noise(0.4, { vol: 0.4, freq: 400, type: 'lowpass' }); },
  slam() { tone(60, 0.6, { type: 'sine', vol: 0.5, slide: 0.5 }); noise(0.5, { vol: 0.35, freq: 250, type: 'lowpass' }); },
  fanfare() { const seq = [[72,0],[76,0.12],[79,0.24],[84,0.36],[79,0.52],[84,0.64],[88,0.8],[91,1.0]]; seq.forEach(([n, d]) => { tone(N(n), 0.35, { type: 'square', vol: 0.08, delay: d }); tone(N(n - 12), 0.35, { type: 'triangle', vol: 0.12, delay: d }); }); tone(N(96), 1.2, { type: 'triangle', vol: 0.15, delay: 1.15 }); },
  coinCombo(n) { const sc = [0, 2, 4, 7, 9]; const k = Math.min(n - 1, 12); const note = 79 + Math.floor(k / 5) * 12 + sc[k % 5]; tone(N(note), 0.08, { type: 'square', vol: 0.07 }); tone(N(note + 7), 0.15, { type: 'square', vol: 0.06, delay: 0.05 }); if (n % 5 === 0) tone(N(note + 12), 0.3, { type: 'triangle', vol: 0.1, delay: 0.1 }); },
  zip() { tone(260, 0.28, { type: 'sawtooth', vol: 0.1, slide: 5 }); noise(0.22, { vol: 0.22, freq: 3200, q: 2 }); [84, 88, 91, 96].forEach((n, i) => tone(N(n), 0.22, { type: 'triangle', vol: 0.12, delay: 0.22 + i * 0.05 })); },
  marimba(i) { const sc = [60, 62, 64, 67, 69, 72, 74, 76]; const n = sc[i % 8] + 12; tone(N(n), 0.4, { type: 'sine', vol: 0.22 }); tone(N(n + 12), 0.12, { type: 'sine', vol: 0.07 }); tone(N(n + 19), 0.06, { type: 'triangle', vol: 0.03 }); },
  toy(i) { const sc = [72, 74, 76, 79, 81, 84, 86, 88]; const n = sc[i % 8]; tone(N(n), 0.18, { type: 'triangle', vol: 0.15 }); tone(N(n + 12), 0.26, { type: 'sine', vol: 0.08, delay: 0.03 }); },
  bonk() { tone(240, 0.1, { type: 'sine', vol: 0.1, slide: 0.7 }); },
  grab() { tone(N(72), 0.09, { type: 'triangle', vol: 0.22, slide: 1.5 }); tone(N(79), 0.12, { type: 'sine', vol: 0.18, delay: 0.05 }); },
  toss() { noise(0.2, { vol: 0.2, freq: 1800, q: 0.8 }); tone(N(64), 0.2, { type: 'triangle', vol: 0.16, slide: 2.2 }); },
  thud() { tone(130, 0.14, { type: 'sine', vol: 0.32, slide: 0.5 }); noise(0.08, { vol: 0.14, freq: 700 }); },
  boom() { noise(0.7, { vol: 0.5, freq: 380, q: 0.7, type: 'lowpass' }); tone(95, 0.55, { type: 'sawtooth', vol: 0.2, slide: 0.3 }); tone(60, 0.6, { type: 'sine', vol: 0.35, slide: 0.5 }); },
  bullseye() { [72, 76, 79, 84, 88].forEach((n, i) => tone(N(n), 0.2, { type: 'triangle', vol: 0.2, delay: i * 0.07 })); },
  crunch() { noise(0.14, { vol: 0.3, freq: 1900, q: 1 }); tone(95, 0.12, { type: 'square', vol: 0.09, slide: 0.5 }); },
  firework() { noise(0.45, { vol: 0.18, freq: 1400, q: 0.7 }); tone(N(91 + Math.floor(Math.random() * 6)), 0.3, { type: 'sine', vol: 0.06, delay: 0.05 }); },
  click() { tone(N(84), 0.06, { type: 'sine', vol: 0.15 }); },
  buy() { [79, 84, 88, 91].forEach((n, i) => tone(N(n), 0.25, { type: 'triangle', vol: 0.14, delay: i * 0.06 })); },
  deny() { tone(220, 0.15, { type: 'square', vol: 0.08 }); tone(180, 0.2, { type: 'square', vol: 0.08, delay: 0.1 }); },
};

export function hoverHum(on) {
  if (!ctx) return;
  if (on && !hoverOsc) {
    hoverOsc = ctx.createOscillator(); hoverGain = ctx.createGain();
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 18; lg.gain.value = 25; lfo.connect(lg); lg.connect(hoverOsc.frequency);
    hoverOsc.type = 'sawtooth'; hoverOsc.frequency.value = 190;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    hoverGain.gain.value = 0.0001; hoverGain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.06);
    hoverOsc.connect(f); f.connect(hoverGain); hoverGain.connect(sfxGain); hoverOsc.start(); lfo.start();
    hoverOsc._lfo = lfo;
  } else if (!on && hoverOsc) {
    const o = hoverOsc, g = hoverGain; hoverOsc = null;
    g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04); setTimeout(() => { try { o.stop(); o._lfo.stop(); } catch (e) {} }, 200);
  }
}

// Enkel, glad bakgrunnsmusikk (arpeggio + bass)
const SONGS = {
  hub:   { tempo: 0.2, chords: [[60,64,67],[57,60,64],[53,57,60],[55,59,62]] },
  sunny: { tempo: 0.16, chords: [[60,64,67],[65,69,72],[62,65,69],[67,71,74]] },
  sky:   { tempo: 0.17, chords: [[62,66,69],[67,71,74],[64,67,71],[69,73,76]] },
  jungle:{ tempo: 0.19, chords: [[57,60,64],[53,57,60],[55,59,62],[52,56,59]] },
  neon:  { tempo: 0.14, chords: [[57,60,64],[60,64,67],[55,59,62],[53,57,60]] },
  coral: { tempo: 0.16, chords: [[62,66,69],[64,67,71],[59,62,66],[57,61,64]] },
  ice:   { tempo: 0.18, chords: [[64,67,71],[60,64,67],[62,65,69],[59,62,67]] },
  cave:  { tempo: 0.2, chords: [[57,60,64],[62,65,69],[53,57,60],[52,55,59]] },
  lava:  { tempo: 0.15, chords: [[55,58,62],[53,57,60],[51,55,58],[50,53,57]] },
  candy: { tempo: 0.15, chords: [[65,69,72],[62,65,69],[67,71,74],[60,64,67]] },
  space: { tempo: 0.19, chords: [[60,64,71],[57,60,67],[53,57,64],[55,59,66]] },
  clock: { tempo: 0.17, chords: [[60,64,67],[62,65,69],[64,67,71],[65,69,72]] },
  arena: { tempo: 0.13, chords: [[57,60,64],[53,57,60],[55,59,62],[52,56,59]] },
  boss:  { tempo: 0.12, chords: [[52,55,59],[53,56,60],[52,55,59],[50,53,57]] },
};
export function startMusic(mode) {
  musicMode = mode;
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!ctx || mode === 'none') return;
  const song = SONGS[mode] || SONGS.hub; musicStep = 0;
  musicTimer = setInterval(() => {
    if (!ctx || muted || document.hidden) { musicStep++; return; }
    const bar = Math.floor(musicStep / 8) % song.chords.length, ch = song.chords[bar], s = musicStep % 8;
    const pat = [0, 1, 2, 1, 0, 2, 1, 2];
    tone(N(ch[pat[s]] + 12), song.tempo * 1.6, { type: 'triangle', vol: 0.12, dest: musicGain });
    if (s === 0 || s === 4) tone(N(ch[0] - 12), song.tempo * 3.5, { type: 'sine', vol: 0.3, dest: musicGain });
    if (s % 2 === 1) tone(N(ch[2] + 24), 0.05, { type: 'square', vol: 0.02, dest: musicGain });
    musicStep++;
  }, song.tempo * 1000);
}
