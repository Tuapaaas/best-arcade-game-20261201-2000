// audio.js — tiny WebAudio synth for VOIDLIGHT.
// Every sound is generated in code: short oscillators swept in pitch and
// faded out, so the game ships no audio files at all.

let ctx = null;
let muted = false;

/** Create (or reuse) the audio context. Call from a user gesture. */
export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function blip(freqStart, freqEnd, duration, type, volume) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noiseBurst(duration, volume, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const length = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(now);
}

export const sfx = {
  shoot() { blip(880, 320, 0.09, 'square', 0.08); },
  enemyHit() { blip(240, 90, 0.08, 'sawtooth', 0.1); },
  explode() { noiseBurst(0.35, 0.25, 900); blip(160, 40, 0.3, 'sawtooth', 0.12); },
  shard() { blip(1200, 1800, 0.08, 'sine', 0.09); },
  comboUp() { blip(660, 1320, 0.12, 'triangle', 0.1); },
  hurt() { noiseBurst(0.25, 0.3, 500); blip(200, 60, 0.3, 'square', 0.14); },
  waveClear() { blip(523, 523, 0.1, 'triangle', 0.1); blip(784, 784, 0.16, 'triangle', 0.1); },
  gameOver() { blip(392, 392, 0.2, 'triangle', 0.12); blip(311, 311, 0.25, 'triangle', 0.12); blip(233, 150, 0.4, 'triangle', 0.12); },
};
