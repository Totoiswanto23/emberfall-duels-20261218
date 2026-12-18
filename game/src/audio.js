// Emberfall Duels — tiny WebAudio synth: no audio files, everything is oscillators.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.12) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

function noiseBurst(start, dur, gain = 0.08) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const amp = ac.createGain();
  amp.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(ac.currentTime + start);
}

export function soundDeal() { noiseBurst(0, 0.12, 0.05); tone(520, 0, 0.08, "triangle", 0.04); }
export function soundSelect() { tone(660, 0, 0.07, "triangle", 0.05); }
export function soundPlay() { noiseBurst(0, 0.15, 0.07); tone(392, 0, 0.12, "triangle", 0.08); tone(587, 0.07, 0.14, "triangle", 0.08); }
export function soundHit() { tone(140, 0, 0.22, "sawtooth", 0.1); noiseBurst(0, 0.18, 0.09); }
export function soundShield() { tone(880, 0, 0.16, "sine", 0.07); tone(1174, 0.05, 0.18, "sine", 0.05); }
export function soundHeal() { tone(523, 0, 0.16, "sine", 0.07); tone(659, 0.1, 0.16, "sine", 0.07); tone(784, 0.2, 0.22, "sine", 0.07); }
export function soundResonance() { tone(784, 0, 0.14, "triangle", 0.09); tone(1046, 0.08, 0.2, "triangle", 0.09); }
export function soundWin() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.34, "triangle", 0.11)); }
export function soundLose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.36, "triangle", 0.1)); }
