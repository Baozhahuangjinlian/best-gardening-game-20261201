// Sunny Acres — synthesized sounds only, no audio files. WebAudio blips
// for plant, water, coin, day, weed and clicks. Mute is a simple flag.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playClick() {
  tone(620, 0.06, 'triangle', 0.08);
}

export function playPlant() {
  tone(320, 0.09, 'sine', 0.14, 0, 520);
  tone(520, 0.08, 'sine', 0.10, 0.07, 780);
}

export function playWater() {
  tone(900, 0.16, 'sine', 0.07, 0, 420);
  tone(700, 0.14, 'sine', 0.06, 0.08, 380);
  tone(500, 0.18, 'sine', 0.05, 0.16, 300);
}

export function playCoin() {
  tone(880, 0.10, 'sine', 0.12);
  tone(1318, 0.16, 'sine', 0.12, 0.09);
}

export function playDay() {
  tone(523, 0.14, 'triangle', 0.10);
  tone(659, 0.14, 'triangle', 0.10, 0.12);
  tone(784, 0.22, 'triangle', 0.10, 0.24);
}

export function playWeed() {
  tone(240, 0.12, 'sawtooth', 0.05, 0, 140);
}
