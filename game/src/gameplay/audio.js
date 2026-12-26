// audio.js — procedural WebAudio: desert wind, skiff hum, relay chime and
// the finale chord. No audio files; everything is synthesized on first input.

let ctx = null;
let windGain = null;
let humOsc = null;
let humGain = null;

export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();

  // Wind: filtered looping noise with a slow swell.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const wind = ctx.createBufferSource();
  wind.buffer = buffer;
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 480;
  windFilter.Q.value = 0.55;
  windGain = ctx.createGain();
  windGain.gain.value = 0.05;
  wind.connect(windFilter).connect(windGain).connect(ctx.destination);
  wind.start();
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 190;
  lfo.connect(lfoGain).connect(windFilter.frequency);
  lfo.start();

  // Skiff hum: two detuned oscillators, gain follows speed.
  humOsc = ctx.createOscillator();
  humOsc.type = 'sawtooth';
  humOsc.frequency.value = 62;
  const humFilter = ctx.createBiquadFilter();
  humFilter.type = 'lowpass';
  humFilter.frequency.value = 420;
  humGain = ctx.createGain();
  humGain.gain.value = 0;
  humOsc.connect(humFilter).connect(humGain).connect(ctx.destination);
  humOsc.start();
}

export function updateAudio(speedKmh, riding) {
  if (!ctx) return;
  const t = ctx.currentTime;
  humGain.gain.setTargetAtTime(riding ? 0.028 + Math.min(0.05, speedKmh * 0.0006) : 0, t, 0.18);
  humOsc.frequency.setTargetAtTime(58 + speedKmh * 0.85, t, 0.18);
  windGain.gain.setTargetAtTime(0.045 + Math.min(0.06, speedKmh * 0.0007), t, 0.4);
}

function tone(freq, at, dur, gain, type = 'sine') {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

export function relayChime(step) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const base = 523.25 * Math.pow(2, step / 12);
  tone(base, t, 1.5, 0.14);
  tone(base * 1.5, t + 0.13, 1.7, 0.11);
  tone(base * 2, t + 0.27, 2.1, 0.09);
}

export function finaleChord() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => {
    tone(f, t + i * 0.16, 3.6, 0.1, i < 2 ? 'triangle' : 'sine');
  });
}

export function discoverPing() {
  if (!ctx) return;
  tone(880, ctx.currentTime, 0.7, 0.06);
  tone(1318.5, ctx.currentTime + 0.1, 0.9, 0.045);
}
