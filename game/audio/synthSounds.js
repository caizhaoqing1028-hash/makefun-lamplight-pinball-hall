// Every sound in the hall is synthesised with WebAudio: no sample files. Flipper coils thunk,
// bumpers pop, slings snap, ramps sweep up, targets thud, jackpots ring out in a chord, the pond
// swirls and the ice cave magnet hums.
export function createSynth() {
  let ac = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;

  function ensure() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.55;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp).connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }

  function tone(freq, dur, type = 'sine', vol = 0.3, slideTo = null, delay = 0) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.3, freq = 2000, q = 1, delay = 0) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  const chord = (root, notes, dur, type, vol, step = 0.07) =>
    notes.forEach((n, i) => tone(root * Math.pow(2, n / 12), dur, type, vol, null, i * step));

  const sounds = {
    flipperUp: () => { noise(0.05, 0.35, 900, 0.8); tone(110, 0.08, 'triangle', 0.25, 60); },
    flipperDown: () => noise(0.03, 0.12, 600, 1),
    flipperHit: (p) => tone(180 + Math.min(300, p.speed / 8), 0.05, 'square', 0.08),
    bumper: () => { tone(520, 0.09, 'square', 0.18, 260); noise(0.06, 0.25, 3000, 2); },
    sling: () => { noise(0.05, 0.3, 1800, 1.2); tone(300, 0.06, 'sawtooth', 0.12, 150); },
    drop: () => { tone(140, 0.12, 'triangle', 0.3, 70); noise(0.05, 0.2, 500, 1); },
    standup: () => tone(880, 0.08, 'square', 0.12, 660),
    lane: () => tone(1320, 0.12, 'sine', 0.18),
    spin: () => tone(2200, 0.02, 'square', 0.05),
    orbit: () => tone(400, 0.35, 'sine', 0.18, 1200),
    rampEnter: () => tone(220, 0.5, 'sawtooth', 0.06, 660),
    ramp: () => chord(523, [0, 4, 7, 12], 0.22, 'triangle', 0.16, 0.05),
    rampFail: () => tone(330, 0.3, 'triangle', 0.12, 160),
    scoop: () => { tone(90, 0.25, 'sine', 0.35, 50); noise(0.1, 0.2, 400, 1); },
    scoopKick: () => { noise(0.08, 0.35, 700, 1); tone(150, 0.08, 'square', 0.15, 90); },
    launch: (p) => noise(0.25 + p.strength * 0.2, 0.3, 1200, 0.6),
    drain: () => tone(220, 0.8, 'sawtooth', 0.12, 55),
    jackpot: (p) => { chord(392, [0, 4, 7, 12, 16, 19, 24], 0.6, 'square', 0.12, 0.06); if (p.super) chord(523, [0, 7, 12, 19, 24], 0.9, 'sawtooth', 0.1, 0.09); },
    multiballStart: () => chord(262, [0, 4, 7, 12, 7, 12, 16, 24], 0.35, 'square', 0.12, 0.11),
    lock: () => chord(330, [0, 7, 12], 0.3, 'triangle', 0.18, 0.1),
    missionStart: () => chord(440, [0, 5, 9], 0.25, 'triangle', 0.16, 0.09),
    missionComplete: () => chord(523, [0, 4, 7, 12, 16], 0.4, 'triangle', 0.18, 0.08),
    missionFail: () => chord(330, [0, -3, -7], 0.35, 'sawtooth', 0.1, 0.12),
    combo: (p) => tone(660 * Math.pow(2, Math.min(p.count, 8) / 12), 0.18, 'square', 0.12),
    multiplier: () => chord(587, [0, 7, 12], 0.25, 'square', 0.1, 0.06),
    kickback: () => { noise(0.12, 0.4, 600, 0.7); tone(120, 0.15, 'square', 0.2, 300); },
    ballSaved: () => chord(660, [0, 12], 0.2, 'sine', 0.2, 0.1),
    tiltWarning: () => tone(150, 0.3, 'square', 0.16),
    tilt: () => tone(90, 1.2, 'sawtooth', 0.2, 40),
    nudge: () => noise(0.06, 0.2, 200, 0.6),
    ballClack: () => tone(2400, 0.03, 'square', 0.08),
    award: () => chord(784, [0, 4, 7, 12], 0.3, 'square', 0.1, 0.05),
    bankComplete: () => chord(392, [0, 4, 7, 12], 0.3, 'triangle', 0.16, 0.06),
    lanesComplete: () => chord(880, [0, 4, 7], 0.25, 'sine', 0.16, 0.06),
    wizardStart: () => chord(220, [0, 3, 7, 10, 12, 15, 19, 22, 24], 0.6, 'sawtooth', 0.08, 0.08),
    gameOver: () => chord(262, [12, 7, 4, 0], 0.5, 'triangle', 0.16, 0.18),
    bonusTick: () => tone(1100, 0.04, 'square', 0.06),
    menu: () => tone(990, 0.06, 'square', 0.08),
    // The table toys: the pond's whirlpool, the ice cave magnet's grab and throw.
    whirl: () => { noise(0.3, 0.1, 650, 2.5); tone(260, 0.3, 'sine', 0.06, 520); },
    magnetGrab: () => { tone(55, 0.7, 'sawtooth', 0.12, 110); tone(1760, 0.18, 'square', 0.05, 440); noise(0.2, 0.12, 4000, 3); },
    magnetThrow: () => { noise(0.2, 0.3, 1400, 0.8); tone(520, 0.22, 'triangle', 0.12, 140); },
    magnaCatch: () => { tone(70, 0.5, 'sawtooth', 0.12, 140); tone(2200, 0.12, 'square', 0.05, 900); },
    magnaFling: () => { noise(0.18, 0.32, 1600, 0.8); tone(300, 0.2, 'triangle', 0.14, 900); },
    videoStart: () => chord(330, [0, 7, 12, 19, 24], 0.18, 'square', 0.1, 0.07),
    videoCatch: () => tone(1320, 0.07, 'square', 0.09, 1760),
    videoHit: () => tone(160, 0.18, 'sawtooth', 0.12, 80),
    videoEnd: () => chord(523, [0, 4, 7, 12], 0.3, 'square', 0.1, 0.06),
    trophy: () => chord(659, [0, 4, 7, 12, 16, 19], 0.35, 'triangle', 0.12, 0.06),
  };

  return {
    unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); },
    play(name, payload = {}) { if (ac && sounds[name]) sounds[name](payload); },
    toggleMute() { muted = !muted; return muted; },
    names: Object.keys(sounds),
  };
}
