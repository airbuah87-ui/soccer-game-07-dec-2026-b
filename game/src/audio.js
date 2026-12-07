// Liga Senja — Kampung Cup: sound, synthesised. One job: the noise.
// No audio files: every sound is a WebAudio oscillator or filtered noise,
// made fresh on the spot. Silent until the player's first gesture.
let ctx = null;
let crowdGain = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0;
    crowdGain.connect(ctx.destination);
    // A low bed of crowd murmur that swells on goals.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    src.connect(filter);
    filter.connect(crowdGain);
    src.start();
  } catch {
    ctx = null;
  }
}

function blip(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch {
    // Sound is garnish; a failure never stops the game.
  }
}

export function kickSound() {
  blip(150, 0.09, 'sine', 0.5, 70);
}

export function passSound() {
  blip(320, 0.07, 'triangle', 0.25, 220);
}

export function whistleSound(long = false) {
  blip(2350, long ? 0.7 : 0.25, 'square', 0.12);
  if (long) setTimeout(() => blip(2350, 0.5, 'square', 0.12), 250);
}

export function cheerSound() {
  if (!ctx || !crowdGain) return;
  try {
    crowdGain.gain.cancelScheduledValues(ctx.currentTime);
    crowdGain.gain.setValueAtTime(0.16, ctx.currentTime);
    crowdGain.gain.exponentialRampToValueAtTime(0.02, ctx.currentTime + 2.5);
  } catch {
    // Garnish only.
  }
}
