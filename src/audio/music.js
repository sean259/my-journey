/* ==========================================================
   MUSIC — an original lo-fi loop, played live with Web Audio (no audio
   files). Eight bars of soft keys, bass, plucks and drums; each scene
   fades layers in and out, so the tune grows as the journey does.
   ========================================================== */

const BPM = 82, STEP = 60 / BPM / 2, SWING = STEP * 0.16;   // one step = an eighth note, 8 per bar
export const MUSIC_VOLUME = 0.95;                           // loudness of the music against the sound effects

// [bass note, chord] per bar, as MIDI numbers
const BARS = [
  [41, [57, 60, 64, 67]], [40, [55, 59, 62, 67]], [38, [57, 60, 65, 69]], [43, [55, 59, 64, 65]],   // Fmaj9  Em7  Dm7  G13
  [36, [55, 59, 64, 67]], [45, [55, 60, 64, 67]], [38, [57, 60, 64, 65]], [43, [57, 60, 62, 65]]    // Cmaj7  Am7  Dm9  G9sus
];
// pluck melody: one row per bar, 0 = rest
const TUNE = [
  [76, 0, 0, 79, 0, 76, 0, 72], [74, 0, 0, 0, 71, 0, 74, 0], [72, 0, 0, 77, 0, 76, 0, 72], [74, 0, 0, 0, 0, 0, 67, 71],
  [72, 0, 0, 76, 0, 79, 0, 83], [81, 0, 79, 0, 76, 0, 0, 0], [77, 0, 0, 76, 0, 74, 0, 72], [74, 0, 0, 0, 0, 0, 0, 0]
];
// how much of each layer is heard per scene
const MIX = {
  room: { keys: 0.7, bass: 0, pluck: 0, drums: 0 },
  street: { keys: 1, bass: 1, pluck: 1, drums: 1 },
  corridor: { keys: 1, bass: 0.7, pluck: 0.5, drums: 0 },
  classroom: { keys: 1, bass: 0.8, pluck: 0.35, drums: 0.5 },
  end: { keys: 0.8, bass: 0, pluck: 0.6, drums: 0 }
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export function createMusic(ctx, out, noiseBuf) {
  const bus = ctx.createGain(); bus.gain.value = MUSIC_VOLUME; bus.connect(out);
  const layer = {};
  for (const k of ['keys', 'bass', 'pluck', 'drums']) { layer[k] = ctx.createGain(); layer[k].gain.value = 0; layer[k].connect(bus); }
  const echo = ctx.createDelay(1), feedback = ctx.createGain(), wet = ctx.createGain();   // plucks leave a soft echo
  echo.delayTime.value = STEP * 1.5; feedback.gain.value = 0.32; wet.gain.value = 0.3;
  layer.pluck.connect(echo); echo.connect(feedback).connect(echo); echo.connect(wet).connect(bus);

  function note(dest, midi, t, dur, type, vol, attack, cutoff) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(midi); o.detune.value = Math.random() * 8 - 4;   // slightly worn tape
    f.type = 'lowpass'; f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function hit(t, dur, vol, type, freq) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(layer.drums); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g).connect(layer.drums); o.start(t); o.stop(t + 0.26);
  }

  function play(step, at) {
    const bar = Math.floor(step / 8) % BARS.length, s = step % 8, [root, chord] = BARS[bar];
    const t = at + (s % 2 ? SWING : 0);
    if (s === 0) chord.forEach((m, i) => note(layer.keys, m, t + i * 0.018, STEP * 7.6, 'triangle', 0.026, 0.03, 1300));
    if (s === 5) chord.slice(1).forEach((m) => note(layer.keys, m, t, STEP * 2.4, 'triangle', 0.014, 0.02, 1100));
    if (s === 0) note(layer.bass, root, t, STEP * 3.4, 'triangle', 0.075, 0.015, 420);
    if (s === 3 || s === 6) note(layer.bass, s === 6 ? root + 7 : root, t, STEP * 1.6, 'triangle', 0.05, 0.015, 420);
    if (TUNE[bar][s]) note(layer.pluck, TUNE[bar][s], t, 0.75, 'sine', 0.036, 0.006, 3200);
    if (s === 0 || s === 5) kick(t);
    if (s === 2 || s === 6) hit(t, 0.13, 0.045, 'bandpass', 1700);
    hit(t, 0.04, s % 2 ? 0.009 : 0.015, 'highpass', 7000);
  }

  // notes are queued a moment ahead on the audio clock, so a busy frame never makes the beat stumble
  let step = 0, next = ctx.currentTime + 0.1, scene = '';
  setInterval(() => {
    if (ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.5) { play(step++, next); next += STEP; }
  }, 120);

  return {
    scene(name) {
      if (name === scene) return;
      scene = name;
      for (const k in layer) layer[k].gain.setTargetAtTime(MIX[name][k], ctx.currentTime, 0.9);
    }
  };
}
