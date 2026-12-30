/* Procedural Web Audio Engine Synthesizer: unique profiles per bike/car/SUV/supercar, Whistler exhaust, BOV, horns, screech, ambient */
window.M2Audio = (function () {
  let ctx = null;
  let masterGain = null, engineGain = null, sfxGain = null, ambientGain = null;
  let osc1 = null, osc2 = null, subOsc = null, engineFilter = null, engBus = null;
  let windNode = null, windFilter = null, windGain = null;
  let rainGain = null, screechGain = null, screechFilter = null;
  let noiseBuf = null;
  let initialized = false;
  let lastThrottle = 0;
  let prevRpm = 0;
  let lfoOsc = null, lfoGain = null;
  let currentProfile = null;
  const vols = { master: 0.85, engine: 0.80, sfx: 0.85, ambient: 0.60 };

  function makeNoiseBuffer(ac) {
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    noiseBuf = makeNoiseBuffer(ctx);

    masterGain = ctx.createGain();
    engineGain = ctx.createGain();
    sfxGain = ctx.createGain();
    ambientGain = ctx.createGain();
    engineGain.connect(masterGain);
    sfxGain.connect(masterGain);
    ambientGain.connect(masterGain);
    masterGain.connect(ctx.destination);
    applyVolumes();

    // Engine bus
    engBus = ctx.createGain();
    engBus.gain.value = 0.0;
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 500;
    engineFilter.Q.value = 2.8;
    engBus.connect(engineFilter);
    engineFilter.connect(engineGain);

    osc1 = ctx.createOscillator();
    osc2 = ctx.createOscillator();
    subOsc = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    subOsc.type = 'triangle';
    const g1 = ctx.createGain(); g1.gain.value = 0.32;
    const g2 = ctx.createGain(); g2.gain.value = 0.14;
    const g3 = ctx.createGain(); g3.gain.value = 0.38;
    osc1.connect(g1); g1.connect(engBus);
    osc2.connect(g2); g2.connect(engBus);
    subOsc.connect(g3); g3.connect(engBus);

    // Chug/thump LFO (crucial for Honda CG 125 OHV 4-stroke pulse & V8 crossplane burble!)
    lfoOsc = ctx.createOscillator();
    lfoGain = ctx.createGain();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 18;
    lfoGain.gain.value = 0;
    lfoOsc.connect(lfoGain);
    lfoGain.connect(engBus.gain);

    osc1.start(); osc2.start(); subOsc.start(); lfoOsc.start();

    // Wind ambient
    windNode = ctx.createBufferSource();
    windNode.buffer = noiseBuf; windNode.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 420; windFilter.Q.value = 0.9;
    windGain = ctx.createGain(); windGain.gain.value = 0.0;
    windNode.connect(windFilter); windFilter.connect(windGain); windGain.connect(ambientGain);
    windNode.start();

    // Rain ambient
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf; rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass'; rainFilter.frequency.value = 1800;
    rainGain = ctx.createGain(); rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter); rainFilter.connect(rainGain); rainGain.connect(ambientGain);
    rainSrc.start();

    // Tire screech
    const scrSrc = ctx.createBufferSource();
    scrSrc.buffer = noiseBuf; scrSrc.loop = true;
    screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass'; screechFilter.frequency.value = 2100; screechFilter.Q.value = 8;
    screechGain = ctx.createGain(); screechGain.gain.value = 0.0;
    scrSrc.connect(screechFilter); screechFilter.connect(screechGain); screechGain.connect(sfxGain);
    scrSrc.start();

    initialized = true;
  }

  function applyVolumes() {
    if (!ctx) return;
    masterGain.gain.setTargetAtTime(vols.master, ctx.currentTime, 0.04);
    engineGain.gain.setTargetAtTime(vols.engine, ctx.currentTime, 0.04);
    sfxGain.gain.setTargetAtTime(vols.sfx, ctx.currentTime, 0.04);
    ambientGain.gain.setTargetAtTime(vols.ambient, ctx.currentTime, 0.04);
  }

  function setVolumes(v) {
    Object.assign(vols, v);
    applyVolumes();
  }

  function getProfile(soundId) {
    switch (soundId) {
      case 'cg125': return { base: 24, mult: 0.0115, w1: 'sawtooth', w2: 'square', fBase: 360, fTop: 1550, q: 4.5, thump: 0.24, lfoDiv: 120 };
      case 'cg125se': return { base: 26, mult: 0.0122, w1: 'sawtooth', w2: 'square', fBase: 410, fTop: 1750, q: 4.2, thump: 0.22, lfoDiv: 118 };
      case 'cb150f': return { base: 29, mult: 0.013, w1: 'sawtooth', w2: 'triangle', fBase: 380, fTop: 1650, q: 3.0, thump: 0.14, lfoDiv: 110 };
      case 'cg150': return { base: 22, mult: 0.0108, w1: 'sawtooth', w2: 'square', fBase: 320, fTop: 1450, q: 3.9, thump: 0.22, lfoDiv: 125 };
      case 'gd110s': return { base: 30, mult: 0.0125, w1: 'triangle', w2: 'sawtooth', fBase: 300, fTop: 1200, q: 2.2, thump: 0.12, lfoDiv: 115 };
      case 'gs150': return { base: 25, mult: 0.0112, w1: 'sawtooth', w2: 'triangle', fBase: 340, fTop: 1400, q: 3.2, thump: 0.18, lfoDiv: 122 };
      case 'ybr125g': return { base: 28, mult: 0.012, w1: 'sawtooth', w2: 'triangle', fBase: 350, fTop: 1480, q: 2.8, thump: 0.15, lfoDiv: 115 };
      case 'alto': return { base: 38, mult: 0.017, w1: 'triangle', w2: 'sawtooth', fBase: 280, fTop: 1150, q: 1.8, thump: 0.06, lfoDiv: 90 };
      case 'wagonr': return { base: 36, mult: 0.016, w1: 'sawtooth', w2: 'triangle', fBase: 260, fTop: 1120, q: 1.8, thump: 0.05, lfoDiv: 92 };
      case 'swift': return { base: 40, mult: 0.0185, w1: 'sawtooth', w2: 'triangle', fBase: 340, fTop: 1550, q: 2.4, thump: 0.05, lfoDiv: 88 };
      case 'corolla': return { base: 34, mult: 0.0165, w1: 'triangle', w2: 'sawtooth', fBase: 260, fTop: 1200, q: 1.5, thump: 0.03, lfoDiv: 85 };
      case 'yaris': return { base: 36, mult: 0.017, w1: 'triangle', w2: 'sawtooth', fBase: 270, fTop: 1180, q: 1.5, thump: 0.03, lfoDiv: 86 };
      case 'civic': return { base: 38, mult: 0.020, w1: 'sawtooth', w2: 'square', fBase: 360, fTop: 2100, q: 2.8, thump: 0.05, lfoDiv: 82 };
      case 'diesel_suv': return { base: 20, mult: 0.0135, w1: 'sawtooth', w2: 'square', fBase: 210, fTop: 880, q: 2.4, thump: 0.14, lfoDiv: 105 };
      case 'v8': return { base: 18, mult: 0.0145, w1: 'sawtooth', w2: 'triangle', fBase: 190, fTop: 1050, q: 2.6, thump: 0.12, lfoDiv: 95 };
      case 'gtr': return { base: 32, mult: 0.024, w1: 'sawtooth', w2: 'sawtooth', fBase: 420, fTop: 2600, q: 3.1, thump: 0.07, lfoDiv: 75 };
      case 'v10': return { base: 44, mult: 0.031, w1: 'sawtooth', w2: 'square', fBase: 550, fTop: 3400, q: 3.4, thump: 0.04, lfoDiv: 68 };
      default: return { base: 30, mult: 0.015, w1: 'sawtooth', w2: 'triangle', fBase: 300, fTop: 1300, q: 2.0, thump: 0.08, lfoDiv: 100 };
    }
  }

  function updateEngine(rpm, throttle, speedKmh, braking, spec, mods, isRaining, active = true) {
    if (!initialized || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (!active) {
      engBus.gain.setTargetAtTime(0, now, 0.08);
      windGain.gain.setTargetAtTime(0, now, 0.1);
      rainGain.gain.setTargetAtTime(0, now, 0.1);
      screechGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const p = getProfile(spec.sound);
    if (currentProfile !== spec.sound) {
      currentProfile = spec.sound;
      osc1.type = p.w1; osc2.type = p.w2;
    }
    const exhaustMod = mods ? mods.exhaust : 'stock';
    const stageMod = mods ? (mods.engineStage || 0) : 0;

    const freq = p.base + rpm * p.mult * (1 + stageMod * 0.05);
    osc1.frequency.setTargetAtTime(freq, now, 0.035);
    osc2.frequency.setTargetAtTime(freq * (spec.sound === 'v10' ? 2.5 : spec.sound === 'v8' ? 1.5 : 2.0), now, 0.035);
    subOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.04);

    // Exhaust mod shaping: Straight-pipe boosts volume & opens filter dramatically
    const straightBoost = (spec.category === 'bike' && exhaustMod === 'straight') ? 1.55 : (exhaustMod === 'whistler' ? 1.15 : 1.0);
    const rpmNorm = Math.min(1, rpm / Math.max(4000, spec.redline || 7000));
    const cutoff = p.fBase + (p.fTop - p.fBase) * rpmNorm * (exhaustMod === 'straight' ? 1.45 : 1.0) * (0.65 + throttle * 0.45);
    engineFilter.frequency.setTargetAtTime(Math.min(5500, cutoff), now, 0.05);
    engineFilter.Q.setTargetAtTime(exhaustMod === 'straight' ? p.q + 1.5 : p.q, now, 0.05);

    const targetGain = (0.14 + throttle * 0.16 + rpmNorm * 0.12) * straightBoost * (stageMod ? 1.12 : 1.0);
    engBus.gain.setTargetAtTime(Math.min(0.62, targetGain), now, 0.05);

    lfoOsc.frequency.setTargetAtTime(Math.max(8, rpm / p.lfoDiv), now, 0.05);
    lfoGain.gain.setTargetAtTime(p.thump * (0.7 + throttle * 0.5) * straightBoost, now, 0.05);

    // Iconic Honda CG 125 WHISTLER EXHAUST chirp on throttle lift-off!
    if (lastThrottle > 0.45 && throttle < 0.15 && prevRpm > 3600) {
      if (spec.category === 'bike' && exhaustMod === 'whistler') {
        playWhistlerChirp(rpmNorm);
      } else if (spec.turbo) {
        playTurboBOV();
      } else if (exhaustMod === 'straight' || spec.sound === 'v10' || spec.sound === 'v8') {
        playExhaustPop();
      }
    }
    lastThrottle = throttle;
    prevRpm = rpm;

    // Ambient wind scaled by speed
    const wNorm = Math.min(1, speedKmh / 240);
    windGain.gain.setTargetAtTime(0.02 + wNorm * 0.24, now, 0.1);
    windFilter.frequency.setTargetAtTime(280 + wNorm * 1100, now, 0.1);

    // Rain patter
    rainGain.gain.setTargetAtTime(isRaining ? 0.26 : 0.0, now, 0.25);

    // Tire screech on hard braking above 45 km/h
    const scrTarget = (braking && speedKmh > 42) ? Math.min(0.18, (speedKmh - 42) / 160) : 0;
    screechGain.gain.setTargetAtTime(scrTarget, now, 0.05);
  }

  function playWhistlerChirp(intensity = 0.7) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1650 + intensity * 650, now);
    o.frequency.exponentialRampToValueAtTime(980, now + 0.36);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16 * intensity, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
    o.connect(g); g.connect(engineGain);
    o.start(now); o.stop(now + 0.42);
  }

  function playTurboBOV() {
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(3400, now);
    f.frequency.exponentialRampToValueAtTime(1100, now + 0.32);
    f.Q.value = 3.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    src.connect(f); f.connect(g); g.connect(engineGain);
    src.start(now); src.stop(now + 0.36);
  }

  function playExhaustPop() {
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(f); f.connect(g); g.connect(engineGain);
    src.start(now); src.stop(now + 0.12);
  }

  function playHorn(category) {
    init(); if (!ctx) return;
    const now = ctx.currentTime;
    if (category === 'bike') {
      // Single snappy bike piezo beep
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(660, now);
      g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.26);
    } else if (category === 'suv') {
      // Deep booming dual-tone SUV horn
      [260, 326].forEach(fr => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, now);
        g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.45);
      });
    } else {
      // Crisp dual-tone car horn
      [410, 515].forEach(fr => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, now);
        g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.36);
      });
    }
  }

  function playTruckAirHorn() {
    if (!ctx) return;
    const notes = [392, 494, 587, 494];
    notes.forEach((f, idx) => {
      const t = ctx.currentTime + idx * 0.14;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.15);
    });
  }

  function playCrash(severity = 0.6) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600 + severity * 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.48, 0.18 + severity * 0.32), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start(now); src.stop(now + 0.40);
  }

  function playCameraFlash() {
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(1400, now); o.frequency.exponentialRampToValueAtTime(2200, now + 0.1);
    g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.16);
  }

  function playMtagBeep() {
    if (!ctx) return;
    [1046, 1318].forEach((fr, idx) => {
      const t = ctx.currentTime + idx * 0.09;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(fr, t);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.09);
    });
  }

  function revPreview(spec, mods) {
    init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const start = performance.now();
    const timer = setInterval(() => {
      const elapsed = (performance.now() - start) / 1000;
      if (elapsed > 1.35) {
        updateEngine(1100, 0, 0, false, spec, mods, false, false);
        clearInterval(timer);
        return;
      }
      const rising = elapsed < 0.72;
      const th = rising ? 0.95 : 0.0;
      const rpm = rising ? 1600 + (elapsed / 0.72) * (spec.redline - 1800) : spec.redline * (1 - (elapsed - 0.72) / 0.85);
      updateEngine(Math.max(1100, rpm), th, 0, false, spec, mods, false, true);
    }, 30);
  }

  return {
    init, setVolumes, updateEngine, playHorn, playTruckAirHorn,
    playCrash, playCameraFlash, playMtagBeep, revPreview,
  };
})();
