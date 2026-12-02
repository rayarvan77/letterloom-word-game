// sound.js — Letterloom's sounds are all synthesised with WebAudio: short
// plucked notes for weaving, a low buzz for a rejected word. No sound files.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (!ctx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, startAt, duration, type = 'triangle', gainValue = 0.12) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ac.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(gainValue, ac.currentTime + startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + startAt + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + startAt);
  osc.stop(ac.currentTime + startAt + duration + 0.05);
}

/** A bright rising arpeggio when a word is woven. */
export function playWeave() {
  tone(523.25, 0, 0.18);
  tone(659.25, 0.07, 0.18);
  tone(783.99, 0.14, 0.28);
}

/** A low dull buzz when a word is rejected. */
export function playReject() {
  tone(160, 0, 0.22, 'sawtooth', 0.06);
}

/** A soft click when a tile is picked. */
export function playPick() {
  tone(880, 0, 0.05, 'sine', 0.05);
}

/** A little fanfare when a round's loom is complete. */
export function playComplete() {
  tone(523.25, 0, 0.2);
  tone(659.25, 0.1, 0.2);
  tone(783.99, 0.2, 0.2);
  tone(1046.5, 0.3, 0.4);
}
