// Synthesized WebAudio effects — no audio files. M toggles mute.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, freq = 1200, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.08),
  step: () => noise(0.06, 0.05, 500),
  sword: () => { noise(0.14, 0.16, 2600); tone(190, 0.16, 'square', 0.07, 90); },
  bow: () => { noise(0.1, 0.1, 1800); tone(900, 0.14, 'sine', 0.06, 300); },
  magic: () => { tone(320, 0.3, 'sawtooth', 0.07, 880); noise(0.25, 0.08, 900); },
  blast: () => { noise(0.4, 0.22, 300); tone(110, 0.4, 'sine', 0.2, 45); },
  heal: () => { tone(784, 0.18, 'sine', 0.1); tone(1047, 0.24, 'sine', 0.1, null, 0.12); },
  hurt: () => tone(220, 0.14, 'square', 0.08, 130),
  miss: () => noise(0.12, 0.06, 3200),
  stun: () => tone(140, 0.25, 'triangle', 0.14, 70),
  death: () => { tone(330, 0.4, 'triangle', 0.12, 80); noise(0.3, 0.08, 400); },
  turn: () => tone(523, 0.1, 'triangle', 0.07),
  victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, null, i * 0.16)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.12, null, i * 0.2)),
};
