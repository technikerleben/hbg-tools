// Alle Geräusche und die Musik werden im Browser erzeugt (Web Audio API).
// Keine Audiodateien, keine Lizenzfragen. Melodien: „Stille Nacht“ (1818) und
// „O Tannenbaum“ (19. Jh.), beide gemeinfrei.

let ctx = null, master, sfxBus, musicBus, voiceBus, musicMute, sfxMute, verb, noise;
let musicOn = false, musicTimer = null, fireTimer = null, fireNode = null;
let sfxOn = true, musicEnabled = true, voiceOn = true;

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = (n) => {
  const m = n.match(/^([A-G]#?)(\d)$/);
  return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12);
};

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  // Handy gesperrt oder Tab gewechselt: Ton pausieren, danach weiter
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  // Drei getrennte Kanäle mit eigenem Schalter: Musik, Geräusche, Stimmen
  musicMute = ctx.createGain(); musicMute.gain.value = musicEnabled ? 1 : 0; musicMute.connect(master);
  sfxMute = ctx.createGain(); sfxMute.gain.value = sfxOn ? 1 : 0; sfxMute.connect(master);
  voiceBus = ctx.createGain(); voiceBus.gain.value = voiceOn ? 1.1 : 0; voiceBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(sfxMute);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.18; musicBus.connect(musicMute);
  // Hall
  verb = ctx.createConvolver();
  const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  verb.buffer = ir;
  const vg = ctx.createGain(); vg.gain.value = 0.35; verb.connect(vg); vg.connect(master);
  musicMute.connect(verb);
  const sv = ctx.createGain(); sv.gain.value = 0.25; sfxMute.connect(sv); sv.connect(verb);
  // Rauschen
  loadSamples();
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
}

const fade = (node, v) => { if (ctx && node) node.gain.setTargetAtTime(v, ctx.currentTime, 0.05); };
export function setMusic(on) { musicEnabled = on; fade(musicMute, on ? 1 : 0); }
export function setSfx(on) { sfxOn = on; fade(sfxMute, on ? 1 : 0); }
export function setVoice(on) { voiceOn = on; fade(voiceBus, on ? 1.1 : 0); if (!on) stopVoiceAudio(); }

// ---------- Bausteine ----------
function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(freq, t, dur, { type = 'sine', vol = 0.3, attack = 0.005, dest = sfxBus, glideTo = null } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  env(g, t, attack, vol, dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + attack + dur + 0.05);
  return o;
}
function burst(t, dur, { type = 'highpass', freq = 2000, q = 1, vol = 0.3, attack = 0.002, dest = sfxBus, sweepTo = null } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noise;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = ctx.createGain(); env(g, t, attack, vol, dur);
  s.connect(f); f.connect(g); g.connect(dest);
  s.start(t, Math.random()); s.stop(t + attack + dur + 0.05);
}
// Spieluhr-Ton
function tine(freq, t, vol = 0.25, dest = musicBus) {
  tone(freq, t, 1.6, { vol, dest });
  tone(freq * 2, t, 0.7, { vol: vol * 0.35, dest });
  tone(freq * 5.4, t, 0.18, { vol: vol * 0.12, dest });
}
const now = () => ctx.currentTime + 0.02;
const ok = () => ctx && sfxOn && ctx.state === 'running';

// ---------- Melodien ----------
// [Note, Länge in Achteln]
const STILLE_NACHT = [
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['D5', 2], ['D5', 1], ['B4', 3],
  ['C5', 2], ['C5', 1], ['G4', 3],
  ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1],
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1],
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1],
  ['C5', 3], ['E5', 3],
  ['C5', 1.5], ['G4', .5], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1],
  ['C4', 6],
];
const STILLE_BASS = ['C3', 'C3', 'G2', 'C3', 'F2', 'C3', 'F2', 'C3', 'G2', 'C3', 'G2', 'C3'];

const TANNENBAUM = [
  ['D4', 1], ['G4', .75], ['G4', .25], ['G4', 1.5], ['A4', .5],
  ['B4', .75], ['B4', .25], ['B4', 1.5], ['B4', .5],
  ['A4', .5], ['B4', .5], ['C5', 1], ['F#4', 1], ['A4', 1], ['G4', 2.5],
];

function playMelody(mel, t0, unit, vol, dest, octave = 1) {
  let t = t0;
  for (const [n, l] of mel) { tine(hz(n) * octave, t, vol, dest); t += l * unit; }
  return t;
}

export function startMusic() {
  if (!ctx || musicOn) return;
  musicOn = true;
  const loop = () => {
    if (!musicOn) return;
    if (ctx.state !== 'running') { musicTimer = setTimeout(loop, 1000); return; } // pausiert: nichts aufstauen
    const unit = 0.42, t0 = now() + 0.1;
    const end = playMelody(STILLE_NACHT, t0, unit, 0.22, musicBus);
    STILLE_BASS.forEach((b, i) => {
      const t = t0 + i * 6 * unit;
      tone(hz(b), t, 2.2, { vol: 0.12, dest: musicBus, attack: 0.05 });
      tone(hz(b) * 1.5, t + 3 * unit, 1.5, { vol: 0.07, dest: musicBus, attack: 0.05 });
    });
    musicTimer = setTimeout(loop, (end - ctx.currentTime + 7) * 1000);
  };
  loop();
}

export function duckMusic(on) {
  if (ctx) musicBus.gain.setTargetAtTime(on ? 0.06 : 0.18, ctx.currentTime, 0.3);
}

// Spieluhr: gibt die Dauer in Sekunden zurück
export function musicBox() {
  if (!ok()) return 2.5; // auch ohne Ton kurz warten, damit die Spieluhr „spielt“
  duckMusic(true);
  const t0 = now(), end = playMelody(TANNENBAUM, t0, 0.36, 0.4, sfxBus, 2);
  setTimeout(() => duckMusic(false), (end - t0 + 1) * 1000);
  return end - t0;
}

// ---------- Kaminfeuer ----------
export function fire(on) {
  if (!ctx) return;
  if (!on) {
    clearInterval(fireTimer); fireTimer = null;
    if (fireNode) { fireNode.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); const n = fireNode; setTimeout(() => n.s.stop(), 1500); fireNode = null; }
    return;
  }
  if (fireNode) return;
  const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
  const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.05, ctx.currentTime, 0.5);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start();
  fireNode = { s, g };
  fireTimer = setInterval(() => {
    if (!ok()) return;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) burst(now() + Math.random() * 0.3, 0.02 + Math.random() * 0.04, { type: 'bandpass', freq: 1500 + Math.random() * 3000, q: 2, vol: 0.05 + Math.random() * 0.08 });
  }, 260);
}

// ---------- Aufgenommene Geräusche (assets/audio/sfx), sonst Synthese als Rückfall ----------
const SAMPLES = ['katze_schnurren', 'katze_fauchen', 'katze_miau'];
const sampleBuf = {};
function loadSamples() {
  SAMPLES.forEach((n) => fetch(`assets/audio/sfx/${n}.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((ab) => ab && new Promise((res) => ctx.decodeAudioData(ab, res, () => res(null))))
    .then((buf) => { if (buf) sampleBuf[n] = buf; })
    .catch(() => {}));
}
function sample(n, vol = 1) {
  const buf = sampleBuf[n]; if (!buf) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start();
  return true;
}

// ---------- Geräusche ----------
export const sfx = {
  pickup() { if (!ok()) return; const t = now(); tone(880, t, 0.12, { vol: 0.2 }); tone(1320, t + 0.08, 0.25, { vol: 0.2 }); },
  combine() { if (!ok()) return; const t = now(); burst(t, 0.03, { freq: 3000, vol: 0.3 }); [660, 880, 1320].forEach((f, i) => tone(f, t + 0.1 + i * 0.08, 0.3, { vol: 0.18 })); },
  wrong() { if (!ok()) return; const t = now(); tone(220, t, 0.2, { type: 'triangle', vol: 0.3, glideTo: 110 }); },
  whoosh() { if (!ok()) return; burst(now(), 0.4, { type: 'bandpass', freq: 400, sweepTo: 2200, q: 1.5, vol: 0.35, attack: 0.08 }); },
  thud() { if (!ok()) return; tone(95, now(), 0.15, { vol: 0.4, glideTo: 60 }); },
  purr() {
    if (!ok() || sample('katze_schnurren', 1.2)) return; const t = now();
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 24; lg.gain.value = 0.25;
    lfo.connect(lg); lg.connect(g.gain);
    const out = ctx.createGain(); env(out, t, 0.2, 1, 1.6);
    s.connect(f); f.connect(g); g.connect(out); out.connect(sfxBus);
    s.start(t); lfo.start(t); s.stop(t + 2); lfo.stop(t + 2);
  },
  hiss() { if (!ok() || sample('katze_fauchen', 1.1)) return; burst(now(), 0.55, { freq: 3500, vol: 0.3, attack: 0.03 }); },
  meow() {
    if (!ok() || sample('katze_miau')) return; const t = now();
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(760, t + 0.22); o.frequency.linearRampToValueAtTime(430, t + 0.6);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4;
    f.frequency.setValueAtTime(800, t); f.frequency.linearRampToValueAtTime(1500, t + 0.25); f.frequency.linearRampToValueAtTime(700, t + 0.6);
    const g = ctx.createGain(); env(g, t, 0.05, 0.4, 0.6);
    o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.75);
  },
  bell() {
    if (!ok()) return; const t = now();
    [[1250, 0.25], [1900, 0.12], [3100, 0.06]].forEach(([f, v], k) => {
      for (let i = 0; i < 3; i++) tone(f * (1 + i * 0.003), t + i * 0.18, 1.3 - k * 0.3, { vol: v });
    });
  },
  ratchet() { if (!ok()) return; const t = now(); for (let i = 0; i < 12; i++) burst(t + i * 0.09, 0.015, { freq: 4000, vol: 0.25 }); },
  lid() { if (!ok()) return; const t = now(); tone(130, t, 0.45, { type: 'sawtooth', vol: 0.05, glideTo: 200 }); burst(t + 0.45, 0.03, { freq: 2500, vol: 0.3 }); },
  click() { if (!ok()) return; burst(now(), 0.02, { freq: 3500, vol: 0.35 }); },
  sparkle() { if (!ok()) return; const t = now(); for (let i = 0; i < 7; i++) tone(2000 + Math.random() * 2500, t + i * 0.06 + Math.random() * 0.03, 0.35, { vol: 0.08 }); },
  scrape() { if (!ok()) return; const t = now(); burst(t, 0.5, { type: 'bandpass', freq: 1400, q: 3, vol: 0.2, attack: 0.05 }); tone(2600, t + 0.55, 0.4, { vol: 0.12 }); tone(3900, t + 0.57, 0.3, { vol: 0.08 }); },
  steps() { if (!ok()) return; const t = now(); for (let i = 0; i < 3; i++) tone(85, t + i * 0.22, 0.12, { vol: 0.35, glideTo: 55 }); },
  lightsOn() {
    if (!ok()) return; const t = now();
    burst(t, 1.6, { type: 'bandpass', freq: 3000, sweepTo: 7000, q: 1, vol: 0.12, attack: 0.8 });
    ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => tine(hz(n), t + i * 0.11, 0.25, sfxBus));
  },
};

// ---------- Sprachaufnahmen (über Web Audio, damit sie auch auf iPhones zuverlässig starten) ----------
const voiceBuf = new Map();
export function loadVoice(id) {
  if (!ctx) return Promise.resolve(null);
  if (!voiceBuf.has(id)) {
    voiceBuf.set(id, fetch(`assets/audio/stimmen/${id}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? new Promise((res) => ctx.decodeAudioData(ab, res, () => res(null))) : null))
      .catch(() => null));
  }
  return voiceBuf.get(id);
}
let voiceSrc = null;
export function playVoice(buf) {
  return new Promise((res) => {
    const s = ctx.createBufferSource(); s.buffer = buf;
    s.connect(voiceBus);
    s.onended = () => { if (voiceSrc === s) voiceSrc = null; res('done'); };
    voiceSrc = s; s.start();
  });
}
export function stopVoiceAudio() { if (voiceSrc) { try { voiceSrc.stop(); } catch {} voiceSrc = null; } }
