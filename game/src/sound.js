// sound.js — tiny WebAudio blips, no audio assets.
// Higher bands chirp higher: freezing is a low thud, exact is a bright ping,
// and a win plays a quick rising arpeggio. Sound starts on first interaction
// (browser autoplay rules) and a mute toggle lives in the header.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}
export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur = 0.09, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const BAND_FREQ = { freezing: 130, cool: 220, warm: 330, hot: 440, exact: 660 };

export function playKey() {
  blip(520, 0.04, 'square', 0.03);
}
export function playBand(band) {
  blip(BAND_FREQ[band] || 300, 0.1, 'sine', 0.07);
}
export function playInvalid() {
  blip(110, 0.14, 'sawtooth', 0.05);
}
export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.16, 'triangle', 0.09, i * 0.09));
}
export function playLose() {
  [392, 330, 262].forEach((f, i) => blip(f, 0.18, 'triangle', 0.07, i * 0.12));
}
