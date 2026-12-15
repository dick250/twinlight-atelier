// Original WebAudio sound effects, synthesised live — no audio files.
// The context is created lazily on the first user gesture.
let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}
export function setMuted(value) { muted = !!value; if (master) master.gain.value = muted ? 0 : 0.5; }
export function isMuted() { return muted; }

function tone(freq, start, dur, type = 'sine', vol = 0.32, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noiseBurst(start, dur, vol = 0.12, freq = 1800) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + start;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

// A bright rising arpeggio; climbs a step with the combo.
export function playFind(combo = 0) {
  const base = 659.25 * Math.pow(2, Math.min(combo, 6) / 12);
  [1, 1.25, 1.5, 2].forEach((m, i) => tone(base * m, i * 0.055, 0.34, 'triangle', 0.3));
  noiseBurst(0.02, 0.16, 0.05, 5200);
}
export function playWrong() {
  tone(196, 0, 0.22, 'sawtooth', 0.16, 147);
  tone(185, 0.02, 0.22, 'square', 0.08, 139);
}
export function playHint() {
  [1318.5, 1568, 2093].forEach((f, i) => tone(f, i * 0.09, 0.5, 'sine', 0.2));
  noiseBurst(0, 0.4, 0.04, 6800);
}
export function playClick() { tone(880, 0, 0.07, 'triangle', 0.16); }
export function playTick() { tone(1174.7, 0, 0.06, 'square', 0.07); }
export function playLevelComplete() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone(f, i * 0.11, 0.42, 'triangle', 0.3));
  noiseBurst(0.1, 0.5, 0.05, 4200);
}
export function playGameOver() {
  [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, i * 0.17, 0.4, 'triangle', 0.26));
}
export function playWin() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].forEach((f, i) =>
    tone(f, i * 0.12, 0.55, 'triangle', 0.3));
  [261.63, 329.63, 392].forEach((f) => tone(f, 0.72, 0.9, 'sine', 0.2));
  noiseBurst(0.2, 0.7, 0.06, 5000);
}
