// audio/audio_manager.js
// Mathgic Unified Web Audio Engine (Spec v1.1 Phase 1)
// Single AudioContext, AUDIO_CONFIG, Buses + Melodic/Rhythm groups, Reverb + Drum Glue,
// Limiter + Safety Stage, SFX Pool, Loader (HTTP + file:// fallback), Persistence v2, Shims, QA/Measure.
// Rule 11: NEVER declare top-level `Audio`. Public global is `window.MathgicAudio`.
(function (root) {
  'use strict';

  // =========================================================================
  //  AUDIO_CONFIG — EVERY TUNABLE NUMBER LIVES HERE (Rule 2)
  // =========================================================================
  const AUDIO_CONFIG = {
    enabled: true,
    buses: {
      master: 0.9,
      music: 0.55,
      sfx: 0.8,
      ui: 0.7,
      amb: 0.35,
      voice: 0.6,
      sub: {
        melody: 1.0,
        harmony: 1.0,
        pad: 1.0,
        pillar: 1.0,
        drums: 1.0,
        hats: 1.0,
        bass: 1.0,
        colour: 1.0,
      },
    },
    limiter: {
      thresholdDb: -3,
      kneeDb: 0,
      ratio: 20,
      attackSec: 0.003,
      releaseSec: 0.12,
    },
    safety: {
      headroomDb: -1.5,
      softClip: true,
      ceilingLinear: 0.885, // ~ -1.06 dBFS safety soft-clip ceiling
    },
    drumGlue: {
      thresholdDb: -12,
      kneeDb: 6,
      ratio: 2,
      attackMs: 15,
      releaseMs: 200,
    },
    reverb: {
      room: { irSec: 0.5, preDelayMs: 15, lpHz: 6000, returnGain: 0.5 },
      hall: { irSec: 2.2, preDelayMs: 25, lpHz: 4800, returnGain: 0.5 },
      sends: {
        kit: { room: 0.12, hall: 0.0 },
        sfx: { room: 0.1, hall: 0.0 },
        footsteps: { room: 0.15, hall: 0.0 },
        ui: { room: 0.03, hall: 0.0 },
        music: { room: 0.06, hall: 0.12 },
        voice: { room: 0.04, hall: 0.04 },
        amb: { room: 0.0, hall: 0.0 },
      },
    },
    duck: {
      depthDb: -5,
      pillarDepthDb: -6,
      attackMs: 30,
      holdMs: 800,
      releaseMs: 400,
    },
    pool: {
      cap: 24,
      capTouch: 16,
      perIdCap: 3,
      cooldownMs: 30,
      fadeInMs: 10,
      fadeOutMs: 25,
    },
    antiRepeat: {
      centsMin: 30,
      centsMax: 60,
      gainDb: 1.5,
    },
    sequencer: {
      useWorker: true,
      lookaheadMs: 150,
      lookaheadMsTouch: 200,
      timerMs: 25,
      lateSkipMs: 50,
    },
    humanize: {
      kickSnareMs: 4,
      hatsMs: 8,
      percMs: 10,
      velocityPct: 8,
      arrhythmicMs: 60,
    },
    tempoModes: {
      santai: 0.94,
      normal: 1.0,
      tantang: 1.06,
    },
    intensity: {
      tierBase: [0.2, 0.35, 0.5, 0.7, 0.9],
      continentOffset: [0, 0, 0, 0.05, 0.1],
      engagedStep: 0.1,
      lowHpBoost: 0.15,
      smoothSec: 0.6,
    },
    focus: {
      battle: {
        cutoffHz: 5500,
        rhythmCutoffHz: 18000,
        q: 0.7,
        gainDb: -1.5,
        drums: 0.85,
        hats: 0.7,
        bass: 0.9,
        harmony: 0.7,
        melody: 0.55,
        colour: 1.0,
        ambDb: -3,
        attackMs: 300,
        releaseMs: 500,
      },
      study: {
        cutoffHz: 1400,
        rhythmCutoffHz: 1400,
        q: 0.7,
        gainDb: -3.0,
        drums: 0.4,
        hats: 0.3,
        bass: 0.6,
        harmony: 0.7,
        melody: 0.6,
        colour: 0.4,
        ambDb: -6,
        attackMs: 400,
        releaseMs: 600,
      },
      pause: {
        cutoffHz: 900,
        rhythmCutoffHz: 900,
        q: 0.7,
        gainDb: -9.0,
        drums: 0.5,
        hats: 0.3,
        bass: 0.6,
        harmony: 1.0,
        melody: 0.6,
        colour: 0.5,
        ambDb: -6,
        attackMs: 250,
        releaseMs: 400,
      },
    },
    timer: { windowFrac: 0.45, normalSec: 3, tantangSec: 4 },
    battle: { exitHoldSec: 2.5, enterQuantize: 'beat', exitQuantize: 'bar' },
    vitality: { smoothSec: 1.5 },
    keyZones: {
      hub: { low: 0.4, high: 0.6 },
      cs7: { low: 0.45, high: 0.55 },
      hysteresis: 0.03,
    },
    heartbeat: { hpStart: 25, hpMin: 5, periodMax: 1.4, periodMin: 0.6 },
    theta: { cooldownSec: 3, muteWhileFocusStudy: true },
    footsteps: { strideTiles: 0.55, gain: 0.25, enabled: true },
    captionTick: { enabled: true, everyNChars: 3, gain: 0.15, cooldownMs: 60 },
    muteDuringAutoplay: true,
    memoryBudgetMB: 40,
    classroomMode: { music: 0, sfx: 0.4 },
    measure: { peakDb: -1.0, loudnessTolDb: 2.0, lowFreqMaxPct: 15 },
  };

  // ---- URL kill switch (?audio=off) ----
  function isUrlDisabled() {
    try {
      if (typeof location !== 'undefined' && location.search) {
        return /[?&]audio=off(?:&|$)/i.test(location.search);
      }
    } catch (_e) {}
    return false;
  }
  if (isUrlDisabled()) AUDIO_CONFIG.enabled = false;

  // ---- Base path resolved from document.currentScript.src (Rule 10 & 3.2) ----
  const BASE_PATH = (function resolveBasePath() {
    try {
      if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
        return document.currentScript.src.replace(/[^/]*$/, '');
      }
    } catch (_e) {}
    return 'src/audio/';
  })();

  const IS_FILE_PROTOCOL = (function () {
    try {
      return typeof location !== 'undefined' && location.protocol === 'file:';
    } catch (_e) {
      return false;
    }
  })();

  const PREFERRED_EXT = (function detectFormat() {
    try {
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const probe = document.createElement('audio');
        if (probe && typeof probe.canPlayType === 'function') {
          if (probe.canPlayType('audio/flac')) return '.flac';
          if (probe.canPlayType('audio/wav')) return '.wav';
          if (probe.canPlayType('audio/ogg; codecs="vorbis"')) return '.ogg';
          if (probe.canPlayType('audio/mp4; codecs="mp4a.40.2"')) return '.m4a';
        }
      }
    } catch (_e) {}
    return '.flac';
  })();

  // ---- Helpers ----
  const dbToLin = (db) => Math.pow(10, db / 20);
  const linToDb = (lin) => (lin > 1e-6 ? 20 * Math.log10(lin) : -120);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function isTouchDevice() {
    try {
      return (
        typeof window !== 'undefined' &&
        Boolean(
          (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) ||
          (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0),
        )
      );
    } catch (_e) {
      return false;
    }
  }

  function isAutoplayMuted() {
    if (!AUDIO_CONFIG.muteDuringAutoplay) return false;
    try {
      return (
        typeof root.DevAutoPlay !== 'undefined' &&
        typeof root.DevAutoPlay.isRunning === 'function' &&
        root.DevAutoPlay.isRunning()
      );
    } catch (_e) {
      return false;
    }
  }

  // ---- Persistence v2 + migration from legacy keys (3.5) ----
  const PREFS_KEY = 'mathgic_audio_v2';
  const prefs = {
    musicEnabled: true,
    musicVol: AUDIO_CONFIG.buses.music,
    sfxEnabled: true,
    sfxVol: 0.8,
    classroomMode: false,
    prevMusicEnabled: true,
    prevMusicVol: AUDIO_CONFIG.buses.music,
    prevSfxVol: 0.8,
    engineEnabled: AUDIO_CONFIG.enabled,
  };

  (function loadPrefs() {
    try {
      if (typeof localStorage === 'undefined') return;
      const rawV2 = localStorage.getItem(PREFS_KEY);
      if (rawV2) {
        const saved = JSON.parse(rawV2);
        if (saved && typeof saved === 'object') {
          if (typeof saved.musicEnabled === 'boolean') prefs.musicEnabled = saved.musicEnabled;
          if (typeof saved.musicVol === 'number') prefs.musicVol = clamp(saved.musicVol, 0, 1);
          if (typeof saved.sfxEnabled === 'boolean') prefs.sfxEnabled = saved.sfxEnabled;
          if (typeof saved.sfxVol === 'number') prefs.sfxVol = clamp(saved.sfxVol, 0, 1);
          if (typeof saved.classroomMode === 'boolean') prefs.classroomMode = saved.classroomMode;
          if (typeof saved.prevMusicEnabled === 'boolean')
            prefs.prevMusicEnabled = saved.prevMusicEnabled;
          if (typeof saved.prevMusicVol === 'number')
            prefs.prevMusicVol = clamp(saved.prevMusicVol, 0, 1);
          if (typeof saved.prevSfxVol === 'number')
            prefs.prevSfxVol = clamp(saved.prevSfxVol, 0, 1);
          if (typeof saved.engineEnabled === 'boolean' && !isUrlDisabled()) {
            prefs.engineEnabled = saved.engineEnabled;
            AUDIO_CONFIG.enabled = saved.engineEnabled;
          }
        }
        return;
      }
      // Migrate once from legacy keys (mathgic_audio_prefs, mathgic_sfx, mathgic_vol)
      let migrated = false;
      const legacy = JSON.parse(localStorage.getItem('mathgic_audio_prefs') || 'null');
      if (legacy && typeof legacy === 'object') {
        if (typeof legacy.bgmEnabled === 'boolean') prefs.musicEnabled = legacy.bgmEnabled;
        if (typeof legacy.bgmVolume === 'number') prefs.musicVol = clamp(legacy.bgmVolume, 0, 1);
        if (typeof legacy.sfxEnabled === 'boolean') prefs.sfxEnabled = legacy.sfxEnabled;
        if (typeof legacy.sfxVolume === 'number') prefs.sfxVol = clamp(legacy.sfxVolume, 0, 1);
        migrated = true;
      }
      const oldSfx = localStorage.getItem('mathgic_sfx');
      if (oldSfx === '0' || oldSfx === '1') {
        prefs.sfxEnabled = oldSfx !== '0';
        migrated = true;
      }
      const oldVol = localStorage.getItem('mathgic_vol');
      if (oldVol !== null) {
        const parsed = parseFloat(oldVol);
        if (Number.isFinite(parsed)) {
          prefs.sfxVol = clamp(parsed, 0, 1);
          migrated = true;
        }
      }
      if (migrated) savePrefs();
    } catch (_e) {}
  })();

  function savePrefs() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
      }
    } catch (_e) {}
  }

  // ---- Audio graph state (SINGLE AudioContext in entire repo) ----
  let ctx = null;
  let graphReady = false;
  let unlocked = false;
  let gestureBound = false;

  const nodes = {
    master: null,
    duck: null,
    limiter: null,
    safetyGain: null,
    safetyClip: null,
    music: null,
    melodicGroup: null,
    focusLP: null,
    rhythmGroup: null,
    rhythmLP: null,
    drumGlue: null,
    sfx: null,
    ui: null,
    amb: null,
    voice: null,
    sub: {},
    reverbRoom: null,
    reverbRoomDelay: null,
    reverbRoomReturn: null,
    reverbHall: null,
    reverbHallDelay: null,
    reverbHallReturn: null,
    analysers: {},
    meterBufs: {},
  };

  const busMute = { master: false, music: false, sfx: false, ui: false, amb: false, voice: false };
  const busSolo = { master: false, music: false, sfx: false, ui: false, amb: false, voice: false };
  const clipLatch = {
    master: false,
    music: false,
    sfx: false,
    ui: false,
    amb: false,
    voice: false,
  };

  let focusActive = false;
  let focusProfile = 'battle';
  let activeTestGen = null;
  let activeAmbHandle = null;
  let activeAmbId = null;

  // Live key state mirror (updated by sequencer)
  let liveKeyRoot = 'D';
  let liveKeyRootMidi = 62;
  let liveKeyPent = [0, 3, 5, 7, 10];
  let liveKeyReason = 'default D minor pent';

  // ---- Procedural IR & soft-clipper curve ----
  function makeSoftClipCurve(ceilingLinear) {
    const n = 2048;
    const curve = new Float32Array(n);
    const ceil = clamp(ceilingLinear || 0.885, 0.5, 0.98);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      // Smooth tanh saturation scaled to guarantee peak <= ceil (-1 dBFS)
      curve[i] = ceil * Math.tanh(x / ceil);
    }
    return curve;
  }

  function buildProceduralIR(audioCtx, irSec, lpHz) {
    if (!audioCtx || typeof audioCtx.createBuffer !== 'function') return null;
    const sr = audioCtx.sampleRate || 48000;
    const len = Math.max(256, Math.floor(sr * clamp(irSec, 0.08, 4.0)));
    const buf = audioCtx.createBuffer(2, len, sr);
    const alpha = clamp((2 * Math.PI * (lpHz || 5500)) / sr, 0.02, 0.95);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let seed = 4242 + ch * 7919;
      let prev = 0;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        prev = prev + alpha * (white - prev);
        const env = Math.pow(1 - i / len, 2.8);
        data[i] = prev * env * 0.65;
      }
    }
    return buf;
  }

  function safeParamRamp(param, value, tcSec) {
    if (!param) return;
    try {
      if (ctx && typeof param.setTargetAtTime === 'function') {
        param.setTargetAtTime(value, ctx.currentTime, Math.max(0.005, tcSec || 0.02));
      } else {
        param.value = value;
      }
    } catch (_e) {}
  }

  function safeLinearRamp(param, fromVal, toVal, startT, endT) {
    if (!param) return;
    try {
      if (typeof param.setValueAtTime === 'function' && typeof param.linearRampToValueAtTime === 'function') {
        param.setValueAtTime(fromVal, startT);
        param.linearRampToValueAtTime(toVal, endT);
      } else {
        param.value = toVal;
      }
    } catch (_e) {
      try { param.value = toVal; } catch (_e2) {}
    }
  }

  function attachAnalyser(busName, node) {
    if (!ctx || typeof ctx.createAnalyser !== 'function' || !node) return;
    try {
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      node.connect(an);
      nodes.analysers[busName] = an;
      nodes.meterBufs[busName] = new Float32Array(an.fftSize);
    } catch (_e) {}
  }

  function buildGraph() {
    if (!ctx || graphReady) return;
    graphReady = true;

    nodes.duck = ctx.createGain();
    nodes.master = ctx.createGain();
    nodes.safetyGain = ctx.createGain();

    // Limiter (first-stage DynamicsCompressor)
    if (typeof ctx.createDynamicsCompressor === 'function') {
      nodes.limiter = ctx.createDynamicsCompressor();
      nodes.limiter.threshold.value = AUDIO_CONFIG.limiter.thresholdDb;
      nodes.limiter.knee.value = AUDIO_CONFIG.limiter.kneeDb;
      nodes.limiter.ratio.value = AUDIO_CONFIG.limiter.ratio;
      nodes.limiter.attack.value = AUDIO_CONFIG.limiter.attackSec;
      nodes.limiter.release.value = AUDIO_CONFIG.limiter.releaseSec;
    } else {
      nodes.limiter = ctx.createGain();
    }

    // Safety stage: fixed headroom gain + soft-clip WaveShaperNode
    nodes.safetyGain.gain.value = dbToLin(AUDIO_CONFIG.safety.headroomDb);
    if (typeof ctx.createWaveShaper === 'function') {
      nodes.safetyClip = ctx.createWaveShaper();
      nodes.safetyClip.curve = AUDIO_CONFIG.safety.softClip
        ? makeSoftClipCurve(AUDIO_CONFIG.safety.ceilingLinear)
        : null;
      nodes.safetyClip.oversample = '2x';
    } else {
      nodes.safetyClip = ctx.createGain();
    }

    nodes.duck.connect(nodes.master);
    nodes.master.connect(nodes.limiter);
    nodes.limiter.connect(nodes.safetyGain);
    nodes.safetyGain.connect(nodes.safetyClip);
    nodes.safetyClip.connect(ctx.destination);
    attachAnalyser('master', nodes.safetyClip);

    // Primary buses
    ['music', 'sfx', 'ui', 'amb', 'voice'].forEach((name) => {
      const g = ctx.createGain();
      g.connect(nodes.duck);
      nodes[name] = g;
      attachAnalyser(name, g);
    });

    // Music melodic & rhythm groups (Spec 3.5 CR-6)
    nodes.melodicGroup = ctx.createGain();
    nodes.rhythmGroup = ctx.createGain();

    if (typeof ctx.createBiquadFilter === 'function') {
      nodes.focusLP = ctx.createBiquadFilter();
      nodes.focusLP.type = 'lowpass';
      nodes.focusLP.frequency.value = 20000;
      nodes.focusLP.Q.value = 0.7;

      nodes.rhythmLP = ctx.createBiquadFilter();
      nodes.rhythmLP.type = 'lowpass';
      nodes.rhythmLP.frequency.value = 20000;
      nodes.rhythmLP.Q.value = 0.7;
    } else {
      nodes.focusLP = ctx.createGain();
      nodes.rhythmLP = ctx.createGain();
    }

    if (typeof ctx.createDynamicsCompressor === 'function') {
      nodes.drumGlue = ctx.createDynamicsCompressor();
      nodes.drumGlue.threshold.value = AUDIO_CONFIG.drumGlue.thresholdDb;
      nodes.drumGlue.knee.value = AUDIO_CONFIG.drumGlue.kneeDb;
      nodes.drumGlue.ratio.value = AUDIO_CONFIG.drumGlue.ratio;
      nodes.drumGlue.attack.value = AUDIO_CONFIG.drumGlue.attackMs / 1000;
      nodes.drumGlue.release.value = AUDIO_CONFIG.drumGlue.releaseMs / 1000;
    } else {
      nodes.drumGlue = ctx.createGain();
    }

    nodes.melodicGroup.connect(nodes.focusLP);
    nodes.focusLP.connect(nodes.music);

    nodes.rhythmGroup.connect(nodes.rhythmLP);
    nodes.rhythmLP.connect(nodes.music);

    // Music sub-buses
    ['melody', 'harmony', 'pad', 'pillar'].forEach((sub) => {
      const g = ctx.createGain();
      g.gain.value = AUDIO_CONFIG.buses.sub[sub];
      g.connect(nodes.melodicGroup);
      nodes.sub[sub] = g;
    });
    ['drums', 'hats', 'bass', 'colour'].forEach((sub) => {
      const g = ctx.createGain();
      g.gain.value = AUDIO_CONFIG.buses.sub[sub];
      if (sub === 'drums') {
        g.connect(nodes.drumGlue);
        nodes.drumGlue.connect(nodes.rhythmGroup);
      } else {
        g.connect(nodes.rhythmGroup);
      }
      nodes.sub[sub] = g;
    });

    // Reverb sends & procedural IRs (Spec 3.5 CR-8)
    if (typeof ctx.createConvolver === 'function' && typeof ctx.createDelay === 'function') {
      nodes.reverbRoomDelay = ctx.createDelay(0.2);
      nodes.reverbRoomDelay.delayTime.value = AUDIO_CONFIG.reverb.room.preDelayMs / 1000;
      nodes.reverbRoom = ctx.createConvolver();
      nodes.reverbRoom.buffer = buildProceduralIR(
        ctx,
        AUDIO_CONFIG.reverb.room.irSec,
        AUDIO_CONFIG.reverb.room.lpHz,
      );
      nodes.reverbRoomReturn = ctx.createGain();
      nodes.reverbRoomReturn.gain.value = AUDIO_CONFIG.reverb.room.returnGain;
      nodes.reverbRoomDelay.connect(nodes.reverbRoom);
      nodes.reverbRoom.connect(nodes.reverbRoomReturn);
      nodes.reverbRoomReturn.connect(nodes.duck);

      nodes.reverbHallDelay = ctx.createDelay(0.2);
      nodes.reverbHallDelay.delayTime.value = AUDIO_CONFIG.reverb.hall.preDelayMs / 1000;
      nodes.reverbHall = ctx.createConvolver();
      nodes.reverbHall.buffer = buildProceduralIR(
        ctx,
        AUDIO_CONFIG.reverb.hall.irSec,
        AUDIO_CONFIG.reverb.hall.lpHz,
      );
      nodes.reverbHallReturn = ctx.createGain();
      nodes.reverbHallReturn.gain.value = AUDIO_CONFIG.reverb.hall.returnGain;
      nodes.reverbHallDelay.connect(nodes.reverbHall);
      nodes.reverbHall.connect(nodes.reverbHallReturn);
      nodes.reverbHallReturn.connect(nodes.duck);
    }

    applyAllBusGains(true);
  }

  function applyAllBusGains(immediate) {
    if (!graphReady) return;
    const anySolo = ['music', 'sfx', 'ui', 'amb', 'voice'].some((k) => busSolo[k]);
    const tc = immediate ? 0.005 : 0.025;

    const effMaster = !AUDIO_CONFIG.enabled || busMute.master ? 0 : AUDIO_CONFIG.buses.master;
    safeParamRamp(nodes.master.gain, effMaster, tc);

    const sfxGroupScale = prefs.sfxEnabled ? prefs.sfxVol : 0;
    const busTargets = {
      music: prefs.musicEnabled ? prefs.musicVol : 0,
      sfx: AUDIO_CONFIG.buses.sfx * sfxGroupScale,
      ui: AUDIO_CONFIG.buses.ui * sfxGroupScale,
      amb: AUDIO_CONFIG.buses.amb * sfxGroupScale,
      voice: AUDIO_CONFIG.buses.voice * sfxGroupScale,
    };

    Object.keys(busTargets).forEach((k) => {
      let g = busTargets[k];
      if (busMute[k] || (anySolo && !busSolo[k])) g = 0;
      if (nodes[k]) safeParamRamp(nodes[k].gain, g, tc);
    });

    Object.keys(nodes.sub).forEach((sub) => {
      if (nodes.sub[sub]) {
        safeParamRamp(nodes.sub[sub].gain, AUDIO_CONFIG.buses.sub[sub], tc);
      }
    });
  }

  function ensureAudioContext() {
    if (!AUDIO_CONFIG.enabled) return null;
    if (!ctx) {
      const Ctor =
        (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) ||
        (typeof globalThis !== 'undefined' &&
          (globalThis.AudioContext || globalThis.webkitAudioContext));
      if (Ctor) {
        try {
          ctx = new Ctor();
          buildGraph();
        } catch (_e) {
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        ctx.resume();
      } catch (_e) {}
    }
    return ctx;
  }

  function unlock() {
    if (!AUDIO_CONFIG.enabled) return false;
    const c = ensureAudioContext();
    unlocked = !!c;
    const afterRunning = () => {
      if (sequencer) sequencer.setSuspended(false);
      ensureActiveCuePlayback();
    };
    if (c && c.state === 'suspended' && typeof c.resume === 'function') {
      try {
        const p = c.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (c.state === 'running') afterRunning();
          }).catch(() => {});
        }
      } catch (_e) {}
    } else if (c && c.state === 'running') {
      afterRunning();
    }
    return unlocked;
  }

  function bindUnlockGesture() {
    if (gestureBound || typeof window === 'undefined' || !window.addEventListener) return;
    gestureBound = true;
    const evts = ['pointerdown', 'click', 'touchend', 'keydown'];
    const onGesture = () => {
      unlock();
      if (ctx && ctx.state === 'running') {
        evts.forEach((e) => {
          try {
            window.removeEventListener(e, onGesture, true);
          } catch (_err) {}
        });
      }
    };
    evts.forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true }));
  }
  bindUnlockGesture();

  // ---- Multi-stem adaptive music player (Phase 2 SoundCraft stems + melodic pad fallback) ----
  let activeCuePlayback = null; // { cueId, cue, masterGain, stems: [...], isFallback? }
  let cueLoadToken = 0;
  let lastDesiredCue = null; // { id, opts }

  function ensureActiveCuePlayback() {
    if (!AUDIO_CONFIG.enabled || !prefs.musicEnabled || !sequencer) return;
    const cur = sequencer.current();
    const targetId = (cur && cur.id) || (lastDesiredCue && lastDesiredCue.id);
    if (!targetId) return;
    if (!activeCuePlayback || activeCuePlayback.cueId !== targetId) {
      sequencer.play(targetId, Object.assign({}, (lastDesiredCue && lastDesiredCue.opts) || {}, { force: true }));
    }
  }

  function startFallbackPad(c, cue, fadeSec) {
    if (!c || typeof c.createOscillator !== 'function') return null;
    try {
      const now = c.currentTime || 0;
      const rootMidi = liveKeyRootMidi || 62;
      const intervals = [0, (liveKeyPent && liveKeyPent[1]) || 3, 7];
      const lp = typeof c.createBiquadFilter === 'function' ? c.createBiquadFilter() : null;
      const master = c.createGain();
      const dest = (nodes.sub && nodes.sub.pad) || nodes.music || c.destination;
      if (lp) {
        lp.type = 'lowpass';
        lp.frequency.value = cue && cue.group === 'battle' ? 920 : 620;
        lp.Q.value = 0.6;
        master.connect(lp);
        lp.connect(dest);
      } else {
        master.connect(dest);
      }
      safeLinearRamp(master.gain, 0.0001, 0.085, now, now + Math.max(0.25, fadeSec || 0.9));
      const oscs = intervals.map((semi, idx) => {
        const osc = c.createOscillator();
        const og = c.createGain();
        const hz = 440 * Math.pow(2, (rootMidi - 12 + semi - 69) / 12);
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.value = hz;
        if (osc.detune) osc.detune.value = idx === 1 ? 4 : idx === 2 ? -4 : 0;
        og.gain.value = idx === 0 ? 0.52 : 0.24;
        osc.connect(og);
        og.connect(master);
        osc.start(now + 0.02);
        return osc;
      });
      return {
        cueId: cue.id,
        cue: cue,
        isFallback: true,
        masterGain: master,
        stems: [],
        fadeOut(fSec) {
          const f = Math.max(0.05, fSec != null ? fSec : 0.6);
          const t = c.currentTime || 0;
          try {
            if (typeof master.gain.cancelScheduledValues === 'function') {
              master.gain.cancelScheduledValues(t);
              master.gain.setValueAtTime(Math.max(0.0001, master.gain.value || 0.08), t);
              master.gain.linearRampToValueAtTime(0.0001, t + f);
            } else {
              master.gain.value = 0;
            }
          } catch (_e) {}
          oscs.forEach((o) => {
            try {
              o.stop(t + f + 0.05);
            } catch (_e) {}
          });
        },
      };
    } catch (_e) {
      return null;
    }
  }

  function fadeOutCuePlayback(pb, fadeSec) {
    if (!pb || !ctx) return;
    const f = Math.max(0.04, fadeSec != null ? fadeSec : 0.85);
    const now = ctx.currentTime;
    try {
      pb.masterGain.gain.cancelScheduledValues(now);
      pb.masterGain.gain.setValueAtTime(Math.max(0.0001, pb.masterGain.gain.value || 1), now);
      pb.masterGain.gain.linearRampToValueAtTime(0.0001, now + f);
    } catch (_e) {}
    pb.stems.forEach((s) => {
      try {
        s.source.stop(now + f + 0.05);
      } catch (_e) {}
    });
  }

  function stopCueStems(stopOpts) {
    cueLoadToken++;
    if (activeCuePlayback) {
      fadeOutCuePlayback(activeCuePlayback, stopOpts && stopOpts.fade != null ? stopOpts.fade : 0.35);
      activeCuePlayback = null;
    }
  }

  function updateCueStemGains(adaptiveState, tcSec) {
    if (!activeCuePlayback || !ctx) return;
    const compute = root.MathgicMusicSequencer && root.MathgicMusicSequencer.computeStemGain;
    if (!compute) return;
    const tc = Math.max(0.015, tcSec || 0.08);
    activeCuePlayback.stems.forEach((s) => {
      const g = compute(s.stem, adaptiveState);
      safeParamRamp(s.gainNode.gain, g, tc);
    });
  }

  function updateCuePlaybackRate(rate) {
    if (!activeCuePlayback || !ctx) return;
    const r = clamp(Number(rate) || 1.0, 0.5, 2.0);
    activeCuePlayback.stems.forEach((s) => {
      try {
        safeParamRamp(s.source.playbackRate, r, 0.08);
      } catch (_e) {}
    });
  }

  async function startCueStems(cue, playOpts, adaptiveState) {
    if (!AUDIO_CONFIG.enabled || !cue || !Array.isArray(cue.stems) || !cue.stems.length) return;
    const c = ensureAudioContext();
    if (!c || typeof c.createBufferSource !== 'function') return;
    const token = ++cueLoadToken;
    const fadeSec = playOpts && playOpts.fade != null ? playOpts.fade : 0.9;

    // Keep decoded audio memory comfortably below budget when switching cues
    evictMusicBuffersIfNeeded('music/' + cue.id + '__');

    const loaded = await Promise.all(
      cue.stems.map(async (st) => {
        const buf = await loadSamplePath(st.file);
        return { stem: st, buffer: buf };
      }),
    );

    if (token !== cueLoadToken || !AUDIO_CONFIG.enabled) return;

    // Evict inactive music cue buffers after decoding so RAM stays strictly within budgetMB
    evictMusicBuffersIfNeeded('music/' + cue.id + '__');

    const valid = loaded.filter((item) => item.buffer);
    if (!valid.length) {
      // Fallback warm melodic pad when stems are unavailable (e.g. file:// without inline bundle or unsupported FLAC)
      const prevFallback = activeCuePlayback;
      const padPb = startFallbackPad(c, cue, fadeSec);
      if (padPb) {
        activeCuePlayback = padPb;
        if (prevFallback) {
          if (prevFallback.fadeOut) prevFallback.fadeOut(fadeSec);
          else fadeOutCuePlayback(prevFallback, fadeSec);
        }
      }
      return;
    }

    const prevPb = activeCuePlayback;
    const masterGain = c.createGain();
    const now = c.currentTime;
    const startWhen = now + 0.05;
    safeLinearRamp(masterGain.gain, 0.0001, 1.0, now, startWhen + Math.max(0.05, fadeSec * 0.6));

    const compute = root.MathgicMusicSequencer && root.MathgicMusicSequencer.computeStemGain;
    const curState =
      (sequencer && sequencer.getAdaptiveState && sequencer.getAdaptiveState()) || adaptiveState;
    const curRate =
      (AUDIO_CONFIG.tempoModes &&
        sequencer &&
        AUDIO_CONFIG.tempoModes[sequencer.getDiagnostics().tempoMode]) ||
      1.0;

    const playingStems = [];
    valid.forEach(({ stem: st, buffer }) => {
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.playbackRate.value = curRate;

      const sg = c.createGain();
      const initGain = compute ? compute(st, curState) : st.gain != null ? st.gain : 1.0;
      sg.gain.setValueAtTime(initGain, now);

      const subNode = (nodes.sub && nodes.sub[st.bus]) || nodes.music || c.destination;
      const cueSubGain = c.createGain();
      safeLinearRamp(cueSubGain.gain, 0.0001, 1.0, now, startWhen + Math.max(0.05, fadeSec * 0.6));

      src.connect(sg);
      sg.connect(cueSubGain);
      cueSubGain.connect(subNode);
      src.start(startWhen);
      playingStems.push({ stem: st, source: src, gainNode: sg, fadeNode: cueSubGain });
    });

    activeCuePlayback = {
      cueId: cue.id,
      cue: cue,
      masterGain: masterGain,
      stems: playingStems,
    };

    // Route masterGain fade wrapper onto individual stem fadeNodes on stop
    activeCuePlayback.fadeOut = function (fSec) {
      const f = Math.max(0.04, fSec != null ? fSec : 0.85);
      const t = c.currentTime;
      playingStems.forEach((s) => {
        try {
          s.fadeNode.gain.cancelScheduledValues(t);
          s.fadeNode.gain.setValueAtTime(Math.max(0.0001, s.fadeNode.gain.value || 1), t);
          s.fadeNode.gain.linearRampToValueAtTime(0.0001, t + f);
          s.source.stop(t + f + 0.05);
        } catch (_e) {}
      });
    };

    if (prevPb) {
      if (prevPb.fadeOut) prevPb.fadeOut(fadeSec);
      else fadeOutCuePlayback(prevPb, fadeSec);
    }
  }

  // ---- Sequencer wiring (Phase 2 adaptive multi-stem playback) ----
  const sequencer =
    root.MathgicMusicSequencer && root.MathgicMusicSequencer.createSequencer
      ? root.MathgicMusicSequencer.createSequencer({
          getConfig: () => AUDIO_CONFIG,
          getContext: () => ctx,
          onKeyChanged: (ks) => {
            liveKeyRoot = ks.keyRoot;
            liveKeyRootMidi = ks.keyRootMidi;
            liveKeyPent = ks.keyPent;
            liveKeyReason = ks.keyReason;
          },
          onCueStart: (cue, playOpts, adaptiveState) => {
            startCueStems(cue, playOpts, adaptiveState);
          },
          onCueStop: (stopOpts) => {
            if (activeCuePlayback && activeCuePlayback.fadeOut) {
              cueLoadToken++;
              activeCuePlayback.fadeOut(stopOpts && stopOpts.fade != null ? stopOpts.fade : 0.35);
              activeCuePlayback = null;
            } else {
              stopCueStems(stopOpts);
            }
          },
          onAdaptiveChange: (adaptiveState, tcSec) => {
            updateCueStemGains(adaptiveState, tcSec);
          },
          onTempoChange: (rate) => {
            updateCuePlaybackRate(rate);
          },
        })
      : null;

  // ---- Loader + Measured Decoded Memory Accounting (3.2 & 3.10) ----
  const bufferCache = new Map(); // path -> { buffer, bytes, durationSec, sampleRate, channels, source }
  const missingFiles = new Set();
  const caseMismatches = [];
  let warnedFileProtocol = false;
  let warnedDrumSilent = false;

  function getManifest() {
    return root.MATHGIC_SFX_MANIFEST && root.MATHGIC_SFX_MANIFEST.entries
      ? root.MATHGIC_SFX_MANIFEST
      : { version: '1.0.0', entries: {} };
  }

  function measureDecodedBytes(buf) {
    if (!buf) return 0;
    // Web Audio AudioBuffer.length is in sample frames at ctx.sampleRate (duration * sampleRate)
    return (buf.length || 0) * (buf.numberOfChannels || 1) * 4;
  }

  function getLoaderReport() {
    let totalBytes = 0;
    const buffers = [];
    bufferCache.forEach((rec, key) => {
      totalBytes += rec.bytes;
      buffers.push({
        path: key,
        bytes: rec.bytes,
        mb: +(rec.bytes / (1024 * 1024)).toFixed(3),
        durationSec: +rec.durationSec.toFixed(2),
        sampleRate: rec.sampleRate,
        channels: rec.channels,
        source: rec.source,
      });
    });
    buffers.sort((a, b) => b.bytes - a.bytes);

    const manifest = getManifest();
    const ids = Object.keys(manifest.entries);
    let placeholderCount = 0;
    ids.forEach((id) => {
      if (manifest.entries[id].placeholder) placeholderCount++;
    });

    const totalMB = +(totalBytes / (1024 * 1024)).toFixed(3);
    return {
      protocol: IS_FILE_PROTOCOL
        ? 'file:'
        : typeof location !== 'undefined'
          ? location.protocol
          : 'node:',
      basePath: BASE_PATH,
      preferredExt: PREFERRED_EXT,
      inlineBundleLoaded: Boolean(root.MATHGIC_SAMPLES_INLINE),
      activeFallback: IS_FILE_PROTOCOL
        ? root.MATHGIC_SAMPLES_INLINE
          ? 'samples_inline + synth'
          : 'synth fallback (no fetch on file://)'
        : 'http fetch + synth fallback',
      decodedBytes: totalBytes,
      decodedMB: totalMB,
      budgetMB: AUDIO_CONFIG.memoryBudgetMB,
      overBudget: totalMB > AUDIO_CONFIG.memoryBudgetMB,
      bufferCount: buffers.length,
      biggestBuffers: buffers.slice(0, 10),
      manifestCount: ids.length,
      placeholderCount: placeholderCount,
      missingFiles: Array.from(missingFiles),
      caseMismatches: caseMismatches.slice(),
    };
  }

  function decodeBase64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function getTotalDecodedBytes() {
    let total = 0;
    bufferCache.forEach((rec) => {
      total += rec.bytes || 0;
    });
    return total;
  }

  function evictMusicBuffersIfNeeded(keepPrefix) {
    const budgetBytes = Math.max(8, AUDIO_CONFIG.memoryBudgetMB || 40) * 1024 * 1024;
    const softCap = budgetBytes * 0.65;
    if (getTotalDecodedBytes() <= softCap) return;
    const candidates = [];
    bufferCache.forEach((rec, key) => {
      if (key.startsWith('music/') && (!keepPrefix || !key.startsWith(keepPrefix))) {
        candidates.push({ key: key, lastUsed: rec.lastUsed || 0, bytes: rec.bytes || 0 });
      }
    });
    candidates.sort((a, b) => a.lastUsed - b.lastUsed);
    let curBytes = getTotalDecodedBytes();
    for (let i = 0; i < candidates.length && curBytes > softCap; i++) {
      bufferCache.delete(candidates[i].key);
      curBytes -= candidates[i].bytes;
    }
  }

  async function loadSamplePath(relPath) {
    if (!relPath) return null;
    if (bufferCache.has(relPath)) {
      const hit = bufferCache.get(relPath);
      hit.lastUsed = Date.now();
      return hit.buffer;
    }
    const c = ensureAudioContext();
    if (!c || typeof c.decodeAudioData !== 'function') return null;

    // 1. Check optional inline base64 bundle first (critical for file:// play)
    const inlineMap = root.MATHGIC_SAMPLES_INLINE;
    if (inlineMap && inlineMap[relPath]) {
      try {
        const ab = decodeBase64ToArrayBuffer(inlineMap[relPath]);
        const decoded = await c.decodeAudioData(ab);
        bufferCache.set(relPath, {
          buffer: decoded,
          bytes: measureDecodedBytes(decoded),
          durationSec: decoded.duration || 0,
          sampleRate: decoded.sampleRate || c.sampleRate || 48000,
          channels: decoded.numberOfChannels || 1,
          source: 'inline',
          lastUsed: Date.now(),
        });
        return decoded;
      } catch (_e) {}
    }

    // 2. On file:// never call fetch() (avoids CORS console errors)
    if (IS_FILE_PROTOCOL) {
      if (!warnedFileProtocol) {
        warnedFileProtocol = true;
        console.info(
          '[MathgicAudio] file:// detected — using inline/synth fallback (no HTTP fetch).',
        );
      }
      return null;
    }

    // 3. HTTP(S) fetch + decode with ?v= cache busting (fallback to .flac since all shipped assets are .flac)
    if (typeof fetch !== 'function') return null;
    const manifest = getManifest();
    const ver = encodeURIComponent(manifest.version || '2');
    const extsToTry = PREFERRED_EXT === '.flac' ? ['.flac'] : [PREFERRED_EXT, '.flac'];
    for (let i = 0; i < extsToTry.length; i++) {
      const ext = extsToTry[i];
      const url = BASE_PATH + relPath + ext + '?v=' + ver;
      try {
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const ab = await resp.arrayBuffer();
        const decoded = await c.decodeAudioData(ab);
        bufferCache.set(relPath, {
          buffer: decoded,
          bytes: measureDecodedBytes(decoded),
          durationSec: decoded.duration || 0,
          sampleRate: decoded.sampleRate || c.sampleRate || 48000,
          channels: decoded.numberOfChannels || 1,
          source: 'http',
          lastUsed: Date.now(),
        });
        return decoded;
      } catch (_e) {}
    }
    missingFiles.add(relPath + PREFERRED_EXT);
    return null;
  }

  async function verifyManifestFiles() {
    missingFiles.clear();
    caseMismatches.length = 0;
    const manifest = getManifest();
    const entries = manifest.entries;
    const allPaths = [];

    Object.keys(entries).forEach((id) => {
      const entry = entries[id];
      const files = entry.files || [];
      files.forEach((p) => {
        if (p !== p.toLowerCase() || p.startsWith('/') || /\s/.test(p)) {
          caseMismatches.push(id + ': ' + p);
        }
        if (!entry.placeholder) allPaths.push(p);
      });
    });

    (manifest.kit || []).forEach((p) => {
      if (p !== p.toLowerCase() || p.startsWith('/') || /\s/.test(p)) {
        caseMismatches.push('kit: ' + p);
      }
      allPaths.push(p);
    });

    const cues = (root.MATHGIC_MUSIC_CUES && root.MATHGIC_MUSIC_CUES.cues) || {};
    Object.keys(cues).forEach((cid) => {
      const cue = cues[cid];
      (cue.stems || []).forEach((st) => {
        const p = st.file;
        if (!p) return;
        if (p !== p.toLowerCase() || p.startsWith('/') || /\s/.test(p)) {
          caseMismatches.push(cid + '.' + st.name + ': ' + p);
        }
        allPaths.push(p);
      });
    });

    if (IS_FILE_PROTOCOL || typeof fetch !== 'function') return getLoaderReport();
    const uniquePaths = Array.from(new Set(allPaths));
    const ver = encodeURIComponent(manifest.version || '2');
    const batchSize = 16;
    for (let i = 0; i < uniquePaths.length; i += batchSize) {
      const slice = uniquePaths.slice(i, i + batchSize);
      await Promise.all(
        slice.map((p) => {
          const url = BASE_PATH + p + PREFERRED_EXT + '?v=' + ver;
          return fetch(url, { method: 'HEAD' })
            .then((r) => {
              if (!r.ok) missingFiles.add(p + PREFERRED_EXT);
            })
            .catch(() => {
              missingFiles.add(p + PREFERRED_EXT);
            });
        }),
      );
    }
    const rep = getLoaderReport();
    rep.verifiedFileCount = uniquePaths.length;
    rep.cueCount = Object.keys(cues).length;
    return rep;
  }

  // ---- SFX Voice Pool (Spec 3.6) ----
  const activeVoices = []; // { id, prio, startedAt, stopFn }
  const activeLoops = new Set();
  const lastPlayedMs = {};
  const lastVariantIdx = {};
  let prngSeed = 918273;

  function fastRand() {
    prngSeed = (prngSeed * 1664525 + 1013904223) >>> 0;
    return prngSeed / 0xffffffff;
  }

  function pruneVoices() {
    const now = Date.now();
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      if (activeVoices[i].endsAt <= now) activeVoices.splice(i, 1);
    }
  }

  function pickRoundRobin(id, count) {
    if (count <= 1) return 0;
    const prev = lastVariantIdx[id];
    let idx = Math.floor(fastRand() * count);
    if (idx === prev) idx = (idx + 1) % count;
    lastVariantIdx[id] = idx;
    return idx;
  }

  function routeReverbSends(sourceNode, entry) {
    if (!ctx || !sourceNode) return;
    const defaults = AUDIO_CONFIG.reverb.sends[entry.bus] || AUDIO_CONFIG.reverb.sends.sfx;
    const roomAmt =
      entry.send && entry.send.room != null ? entry.send.room : defaults ? defaults.room : 0;
    const hallAmt =
      entry.send && entry.send.hall != null ? entry.send.hall : defaults ? defaults.hall : 0;
    if (roomAmt > 0.001 && nodes.reverbRoomDelay) {
      const sg = ctx.createGain();
      sg.gain.value = roomAmt;
      sourceNode.connect(sg);
      sg.connect(nodes.reverbRoomDelay);
    }
    if (hallAmt > 0.001 && nodes.reverbHallDelay) {
      const sg = ctx.createGain();
      sg.gain.value = hallAmt;
      sourceNode.connect(sg);
      sg.connect(nodes.reverbHallDelay);
    }
  }

  function duckMusic(depthDb, holdSec) {
    if (!ctx || !nodes.music) return;
    // Duck via music bus target or duck node? Spec 3.5 says stingers duck the music bus 4-6 dB
    const baseGain = prefs.musicEnabled ? prefs.musicVol : 0;
    if (baseGain <= 0.0001) return;
    const now = ctx.currentTime;
    const ducked = Math.max(
      0.0001,
      baseGain * dbToLin(depthDb != null ? depthDb : AUDIO_CONFIG.duck.depthDb),
    );
    const att = AUDIO_CONFIG.duck.attackMs / 1000;
    const hold = holdSec != null ? holdSec : AUDIO_CONFIG.duck.holdMs / 1000;
    const rel = AUDIO_CONFIG.duck.releaseMs / 1000;
    try {
      nodes.music.gain.cancelScheduledValues(now);
      nodes.music.gain.setTargetAtTime(ducked, now, Math.max(0.005, att / 3));
      nodes.music.gain.setTargetAtTime(baseGain, now + att + hold, Math.max(0.02, rel / 3));
    } catch (_e) {}
  }

  function playSfx(id, playOpts) {
    if (!AUDIO_CONFIG.enabled || !prefs.sfxEnabled || isAutoplayMuted()) return null;
    const c = ensureAudioContext();
    if (!c) return null;

    const manifest = getManifest();
    const entry = manifest.entries[id];
    if (!entry) return null;

    const nowMs = Date.now();
    const cooldown = AUDIO_CONFIG.pool.cooldownMs;
    if (lastPlayedMs[id] && nowMs - lastPlayedMs[id] < cooldown) return null;

    pruneVoices();
    const maxCap = isTouchDevice() ? AUDIO_CONFIG.pool.capTouch : AUDIO_CONFIG.pool.cap;
    const sameIdCount = activeVoices.filter((v) => v.id === id).length;
    if (sameIdCount >= AUDIO_CONFIG.pool.perIdCap) return null;

    if (activeVoices.length >= maxCap) {
      // Steal oldest lower-priority voice
      let victimIdx = -1;
      for (let i = 0; i < activeVoices.length; i++) {
        if (activeVoices[i].prio < entry.prio) {
          victimIdx = i;
          break;
        }
      }
      if (victimIdx === -1) return null;
      const victim = activeVoices.splice(victimIdx, 1)[0];
      if (victim && victim.stopFn) victim.stopFn();
    }

    lastPlayedMs[id] = nowMs;
    const o = playOpts || {};
    const busNode = nodes[entry.bus] || nodes.sfx || c.destination;

    // Output gain + optional StereoPannerNode
    const voiceGain = c.createGain();
    const randGainDb = (fastRand() * 2 - 1) * AUDIO_CONFIG.antiRepeat.gainDb;
    const finalVol = clamp(
      (entry.gain != null ? entry.gain : 1.0) * (o.vol != null ? o.vol : 1.0) * dbToLin(randGainDb),
      0,
      2,
    );
    voiceGain.gain.value = finalVol;

    let outNode = voiceGain;
    if (o.pan != null && entry.bus !== 'ui' && typeof c.createStereoPanner === 'function') {
      const panner = c.createStereoPanner();
      panner.pan.value = clamp(o.pan, -0.6, 0.6);
      voiceGain.connect(panner);
      outNode = panner;
    }
    outNode.connect(busNode);
    routeReverbSends(outNode, entry);

    const files = entry.files || [];
    const variantIdx = files.length ? pickRoundRobin(id, files.length) : 0;
    const relPath = files[variantIdx];
    const cached = relPath && bufferCache.get(relPath);
    const delaySec = Math.max(0, o.delay || 0);
    const when = c.currentTime + delaySec;

    // Anti-repetition pitch randomization (+/-30..60 cents)
    const centsRange =
      AUDIO_CONFIG.antiRepeat.centsMin +
      fastRand() * (AUDIO_CONFIG.antiRepeat.centsMax - AUDIO_CONFIG.antiRepeat.centsMin);
    const randCents = (fastRand() < 0.5 ? -1 : 1) * centsRange;
    const pitchSemi = (o.pitchSemi || 0) + (entry.pitched ? 0 : randCents / 100);

    let estDurSec = 0.25;
    let stopFn = () => {};

    function playDecodedBuffer(buf, startTime) {
      const bs = c.createBufferSource();
      bs.buffer = buf;
      if (bs.playbackRate) bs.playbackRate.value = Math.pow(2, pitchSemi / 12);
      const env = c.createGain();
      const fi = AUDIO_CONFIG.pool.fadeInMs / 1000;
      safeLinearRamp(env.gain, 0.0001, 1.0, startTime, startTime + fi);
      bs.connect(env);
      env.connect(voiceGain);
      bs.start(startTime);
      stopFn = () => {
        try {
          const t = c.currentTime;
          const fo = AUDIO_CONFIG.pool.fadeOutMs / 1000;
          env.gain.cancelScheduledValues(t);
          env.gain.setValueAtTime(Math.max(0.0001, env.gain.value || 1), t);
          env.gain.exponentialRampToValueAtTime(0.0001, t + fo);
          bs.stop(t + fo + 0.02);
        } catch (_e) {}
      };
      return (buf.duration || 0.4) / Math.max(0.25, bs.playbackRate.value);
    }

    if (!o.forceSynth && cached && cached.buffer && typeof c.createBufferSource === 'function') {
      estDurSec = playDecodedBuffer(cached.buffer, when);
    } else if (
      !o.forceSynth &&
      relPath &&
      !entry.placeholder &&
      !IS_FILE_PROTOCOL &&
      (o.preferSample || !entry.synth) &&
      typeof c.createBufferSource === 'function'
    ) {
      loadSamplePath(relPath).then((buf) => {
        if (buf) playDecodedBuffer(buf, Math.max(c.currentTime, when));
      });
      estDurSec = 0.6;
    } else if (entry.synth && root.MathgicSynthVoices && root.MathgicSynthVoices.playSfxRecipe) {
      try {
        estDurSec =
          root.MathgicSynthVoices.playSfxRecipe(c, voiceGain, entry.synth, {
            when: when,
            vol: 1.0,
            pitchSemi: pitchSemi,
            streak: o.streak,
            degree: o.degree,
            keyRootMidi: liveKeyRootMidi,
            keyPent: liveKeyPent,
          }) || 0.25;
      } catch (_e) {
        estDurSec = 0.2;
      }
      // Trigger lazy background fetch if not placeholder & on HTTP
      if (relPath && !entry.placeholder && !IS_FILE_PROTOCOL) {
        loadSamplePath(relPath);
      }
    } else if (relPath && relPath.startsWith('kit/')) {
      // Rule 1: drums with no sample stay silent + warn once
      if (!warnedDrumSilent) {
        warnedDrumSilent = true;
        console.warn(
          '[MathgicAudio] Drum sample missing (' + relPath + ') — staying silent (Rule 1).',
        );
      }
      return null;
    }

    const rec = {
      id: id,
      prio: entry.prio || 0,
      variant: variantIdx,
      startedAt: nowMs,
      endsAt: nowMs + Math.round((estDurSec + delaySec + 0.05) * 1000),
      stopFn: stopFn,
    };
    activeVoices.push(rec);
    return { id, variant: variantIdx, stop: stopFn };
  }

  function loopSfx(id, loopOpts) {
    if (!AUDIO_CONFIG.enabled || !prefs.sfxEnabled || isAutoplayMuted()) {
      return { stop() {}, set() {} };
    }
    const c = ensureAudioContext();
    if (!c) return { stop() {}, set() {} };
    const manifest = getManifest();
    const entry = manifest.entries[id];
    if (!entry) return { stop() {}, set() {} };

    const o = loopOpts || {};
    const busNode = nodes[entry.bus] || nodes.sfx || c.destination;
    const loopGain = c.createGain();
    const targetGain = (entry.gain != null ? entry.gain : 1.0) * (o.vol != null ? o.vol : 1.0);
    loopGain.gain.value = targetGain;
    loopGain.connect(busNode);
    routeReverbSends(loopGain, entry);

    let inner = null;
    let bufSrc = null;
    let bufEnv = null;
    let stopped = false;

    const files = entry.files || [];
    const relPath = files[0];

    function startBufferLoop(buffer) {
      if (stopped || !buffer || typeof c.createBufferSource !== 'function') return;
      if (inner && inner.stop) {
        try {
          inner.stop({ fade: 0.15 });
        } catch (_e) {}
        inner = null;
      }
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const env = c.createGain();
      const t = c.currentTime;
      const fi = o.fade != null ? Math.max(0.05, o.fade * 0.5) : 0.25;
      safeLinearRamp(env.gain, 0.0001, 1.0, t, t + fi);
      src.connect(env);
      env.connect(loopGain);
      src.start(t);
      bufSrc = src;
      bufEnv = env;
    }

    const cached = relPath && bufferCache.get(relPath);
    if (cached && cached.buffer) {
      startBufferLoop(cached.buffer);
    } else {
      if (entry.synth && root.MathgicSynthVoices && root.MathgicSynthVoices.startSynthLoop) {
        inner = root.MathgicSynthVoices.startSynthLoop(c, loopGain, entry.synth, o);
      }
      if (relPath && !entry.placeholder && !IS_FILE_PROTOCOL) {
        loadSamplePath(relPath).then((buf) => {
          if (buf && !stopped) startBufferLoop(buf);
        });
      }
    }

    const handle = {
      id: id,
      set(params) {
        if (!params || stopped) return;
        if (params.vol != null) safeParamRamp(loopGain.gain, (entry.gain || 1) * params.vol, 0.03);
        if (params.rate != null && bufSrc && bufSrc.playbackRate) {
          safeParamRamp(bufSrc.playbackRate, clamp(params.rate, 0.25, 4), 0.04);
        }
        if (inner && inner.set) inner.set(params);
      },
      stop(stopOpts) {
        if (stopped) return;
        stopped = true;
        activeLoops.delete(handle);
        const f = stopOpts && stopOpts.fade != null ? Math.max(0.02, stopOpts.fade) : 0.12;
        if (bufSrc && bufEnv) {
          try {
            const t = c.currentTime;
            bufEnv.gain.cancelScheduledValues(t);
            bufEnv.gain.setValueAtTime(Math.max(0.0001, bufEnv.gain.value || 1), t);
            bufEnv.gain.linearRampToValueAtTime(0.0001, t + f);
            bufSrc.stop(t + f + 0.03);
          } catch (_e) {}
          bufSrc = null;
          bufEnv = null;
        }
        if (inner && inner.stop) inner.stop(stopOpts);
      },
    };
    activeLoops.add(handle);
    return handle;
  }

  async function playKitHit(kitPath, opts) {
    if (!AUDIO_CONFIG.enabled || !prefs.sfxEnabled || isAutoplayMuted()) return false;
    const c = ensureAudioContext();
    if (!c || typeof c.createBufferSource !== 'function') return false;
    const buf = await loadSamplePath(kitPath);
    if (!buf) return false;
    const o = opts || {};
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.pow(2, (o.pitchSemi || 0) / 12);
    const g = c.createGain();
    g.gain.value = clamp(o.vol != null ? o.vol : 0.9, 0, 2);
    const dest = (nodes.sub && nodes.sub.drums) || nodes.sfx || c.destination;
    src.connect(g);
    g.connect(dest);
    routeReverbSends(g, { bus: 'kit', send: AUDIO_CONFIG.reverb.sends.kit });
    src.start(c.currentTime);
    return true;
  }

  function stopAllLoops(fadeSec) {
    Array.from(activeLoops).forEach((h) => {
      try {
        h.stop({ fade: fadeSec || 0.08 });
      } catch (_e) {}
    });
    activeLoops.clear();
  }

  // ---- Focus mode (3.5 CR-6 & 5.8) ----
  function applyFocus(on, opts) {
    focusActive = !!on;
    if (opts && opts.profile && AUDIO_CONFIG.focus[opts.profile]) {
      focusProfile = opts.profile;
    }
    if (!graphReady || !ctx) return;
    const prof = AUDIO_CONFIG.focus[focusProfile] || AUDIO_CONFIG.focus.battle;
    const tc = (focusActive ? prof.attackMs : prof.releaseMs) / 1000 / 3;

    if (nodes.focusLP && nodes.focusLP.frequency) {
      safeParamRamp(nodes.focusLP.frequency, focusActive ? prof.cutoffHz : 20000, tc);
      if (nodes.focusLP.Q) safeParamRamp(nodes.focusLP.Q, prof.q || 0.7, tc);
    }
    if (nodes.rhythmLP && nodes.rhythmLP.frequency) {
      safeParamRamp(
        nodes.rhythmLP.frequency,
        focusActive ? prof.rhythmCutoffHz || 20000 : 20000,
        tc,
      );
    }

    const subKeys = ['drums', 'hats', 'bass', 'harmony', 'melody', 'colour'];
    subKeys.forEach((k) => {
      if (nodes.sub[k]) {
        const mult = focusActive && prof[k] != null ? prof[k] : 1.0;
        safeParamRamp(nodes.sub[k].gain, AUDIO_CONFIG.buses.sub[k] * mult, tc);
      }
    });

    if (nodes.music) {
      const baseM = prefs.musicEnabled ? prefs.musicVol : 0;
      const mGain = focusActive ? baseM * dbToLin(prof.gainDb || 0) : baseM;
      safeParamRamp(nodes.music.gain, mGain, tc);
    }
    if (nodes.amb) {
      const baseA = AUDIO_CONFIG.buses.amb * (prefs.sfxEnabled ? prefs.sfxVol : 0);
      const aGain = focusActive ? baseA * dbToLin(prof.ambDb || 0) : baseA;
      safeParamRamp(nodes.amb.gain, aGain, tc);
    }
  }

  // ---- Theta voice (7.12) ----
  let lastThetaMs = 0;
  function playTheta(state, opts) {
    if (!AUDIO_CONFIG.enabled || !prefs.sfxEnabled || isAutoplayMuted()) return false;
    if (focusActive && focusProfile === 'study' && AUDIO_CONFIG.theta.muteWhileFocusStudy)
      return false;
    const nowMs = Date.now();
    if (!(opts && opts.force) && nowMs - lastThetaMs < AUDIO_CONFIG.theta.cooldownSec * 1000)
      return false;
    const c = ensureAudioContext();
    if (!c || !root.MathgicSynthVoices) return false;
    lastThetaMs = nowMs;
    const dest = nodes.voice || c.destination;
    const dur = root.MathgicSynthVoices.playThetaChirp(c, dest, state, {
      pitchSemi: (opts && opts.pitchSemi) || 0,
      vol: opts && opts.vol != null ? opts.vol : 1.0,
      keyRootMidi: liveKeyRootMidi,
      keyPent: liveKeyPent,
    });
    return dur > 0;
  }

  // ---- Bus controls & live meters ----
  function setBus(name, val) {
    const v = clamp(Number(val) || 0, 0, 1);
    if (name === 'music') {
      prefs.musicVol = v;
      AUDIO_CONFIG.buses.music = v;
      savePrefs();
    } else if (name === 'master') {
      AUDIO_CONFIG.buses.master = v;
    } else if (name in AUDIO_CONFIG.buses) {
      AUDIO_CONFIG.buses[name] = v;
    } else if (name && name.startsWith('sub.')) {
      const subKey = name.slice(4);
      if (subKey in AUDIO_CONFIG.buses.sub) AUDIO_CONFIG.buses.sub[subKey] = v;
    }
    applyAllBusGains(false);
  }

  function getBus(name) {
    if (name === 'music') return prefs.musicVol;
    if (name in AUDIO_CONFIG.buses) return AUDIO_CONFIG.buses[name];
    if (name && name.startsWith('sub.')) return AUDIO_CONFIG.buses.sub[name.slice(4)];
    return 0;
  }

  function getMeter(busName) {
    const an = nodes.analysers[busName];
    const buf = nodes.meterBufs[busName];
    if (!an || !buf || typeof an.getFloatTimeDomainData !== 'function') {
      return { peak: 0, peakDb: -120, clipped: !!clipLatch[busName] };
    }
    an.getFloatTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) {
      const a = Math.abs(buf[i]);
      if (a > peak) peak = a;
    }
    if (peak >= 0.999) clipLatch[busName] = true;
    return { peak, peakDb: linToDb(peak), clipped: !!clipLatch[busName] };
  }

  function updateReverbAndGlue() {
    if (!graphReady || !ctx) return;
    if (nodes.reverbRoomDelay)
      nodes.reverbRoomDelay.delayTime.value = AUDIO_CONFIG.reverb.room.preDelayMs / 1000;
    if (nodes.reverbRoomReturn)
      safeParamRamp(nodes.reverbRoomReturn.gain, AUDIO_CONFIG.reverb.room.returnGain, 0.03);
    if (nodes.reverbRoom)
      nodes.reverbRoom.buffer = buildProceduralIR(
        ctx,
        AUDIO_CONFIG.reverb.room.irSec,
        AUDIO_CONFIG.reverb.room.lpHz,
      );
    if (nodes.reverbHallDelay)
      nodes.reverbHallDelay.delayTime.value = AUDIO_CONFIG.reverb.hall.preDelayMs / 1000;
    if (nodes.reverbHallReturn)
      safeParamRamp(nodes.reverbHallReturn.gain, AUDIO_CONFIG.reverb.hall.returnGain, 0.03);
    if (nodes.reverbHall)
      nodes.reverbHall.buffer = buildProceduralIR(
        ctx,
        AUDIO_CONFIG.reverb.hall.irSec,
        AUDIO_CONFIG.reverb.hall.lpHz,
      );
    if (nodes.drumGlue && nodes.drumGlue.ratio) {
      nodes.drumGlue.threshold.value = AUDIO_CONFIG.drumGlue.thresholdDb;
      nodes.drumGlue.ratio.value = AUDIO_CONFIG.drumGlue.ratio;
      nodes.drumGlue.attack.value = AUDIO_CONFIG.drumGlue.attackMs / 1000;
      nodes.drumGlue.release.value = AUDIO_CONFIG.drumGlue.releaseMs / 1000;
    }
    if (nodes.safetyGain)
      safeParamRamp(nodes.safetyGain.gain, dbToLin(AUDIO_CONFIG.safety.headroomDb), 0.02);
    if (nodes.safetyClip && 'curve' in nodes.safetyClip) {
      nodes.safetyClip.curve = AUDIO_CONFIG.safety.softClip
        ? makeSoftClipCurve(AUDIO_CONFIG.safety.ceilingLinear)
        : null;
    }
  }

  // ---- QA / Measure OfflineAudioContext check (Spec 10.1) ----
  async function measureOffline(opts) {
    const o = opts || {};
    const durationSec = clamp(o.durationSec || 2.0, 0.5, 6.0);
    const sr = o.sampleRate || 48000;
    const OffCtx =
      (typeof window !== 'undefined' &&
        (window.OfflineAudioContext || window.webkitOfflineAudioContext)) ||
      (typeof globalThis !== 'undefined' &&
        (globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext));

    const loaderRep = getLoaderReport();
    const seqDiag = sequencer ? sequencer.getDiagnostics() : { lateEvents: 0 };

    if (!OffCtx) {
      return {
        supported: false,
        reason: 'OfflineAudioContext unavailable in this environment',
        decodedMB: loaderRep.decodedMB,
        budgetMB: loaderRep.budgetMB,
        lateEvents: seqDiag.lateEvents,
      };
    }

    const off = new OffCtx(2, Math.floor(sr * durationSec), sr);
    const offMaster = off.createGain();
    offMaster.gain.value = AUDIO_CONFIG.buses.master;

    const offLim = off.createDynamicsCompressor();
    offLim.threshold.value = AUDIO_CONFIG.limiter.thresholdDb;
    offLim.knee.value = AUDIO_CONFIG.limiter.kneeDb;
    offLim.ratio.value = AUDIO_CONFIG.limiter.ratio;
    offLim.attack.value = AUDIO_CONFIG.limiter.attackSec;
    offLim.release.value = AUDIO_CONFIG.limiter.releaseSec;

    const offHeadroom = off.createGain();
    offHeadroom.gain.value = dbToLin(AUDIO_CONFIG.safety.headroomDb);

    const offClip = off.createWaveShaper();
    offClip.curve = AUDIO_CONFIG.safety.softClip
      ? makeSoftClipCurve(AUDIO_CONFIG.safety.ceilingLinear)
      : null;
    offClip.oversample = '2x';

    offMaster.connect(offLim);
    offLim.connect(offHeadroom);
    offHeadroom.connect(offClip);
    offClip.connect(off.destination);

    // Route test signal through selected bus gain (default: music + sfx combined check)
    const busName = o.bus || 'music';
    const busGain = off.createGain();
    busGain.gain.value =
      busName in AUDIO_CONFIG.buses && typeof AUDIO_CONFIG.buses[busName] === 'number'
        ? AUDIO_CONFIG.buses[busName]
        : AUDIO_CONFIG.buses.music;
    busGain.connect(offMaster);

    if (o.sfxId && root.MathgicSynthVoices) {
      const m = getManifest().entries[o.sfxId];
      if (m && m.synth) {
        root.MathgicSynthVoices.playSfxRecipe(off, busGain, m.synth, {
          when: 0.05,
          vol: m.gain || 1.0,
          keyRootMidi: liveKeyRootMidi,
          keyPent: liveKeyPent,
        });
      }
    } else if (root.MathgicSynthVoices) {
      const gen = root.MathgicSynthVoices.startTestGenerator(off, busGain, o.mode || 'tone', {
        gain: o.gain,
      });
      // Schedule smooth fade-out before buffer end
      if (gen && gen.stop) {
        // Offline context: add a second short voice check on sfx bus too if testing full mixer
        const sfxBus = off.createGain();
        sfxBus.gain.value = AUDIO_CONFIG.buses.sfx;
        sfxBus.connect(offMaster);
        root.MathgicSynthVoices.playSfxRecipe(off, sfxBus, 'answer_correct', {
          when: 0.25,
          vol: 0.8,
          keyRootMidi: liveKeyRootMidi,
          keyPent: liveKeyPent,
        });
      }
    }

    const rendered = await off.startRendering();
    const ch0 = rendered.getChannelData(0);
    const ch1 = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : ch0;

    let peak = 0;
    let clippedSamples = 0;
    let sumSq = 0;
    let sumDc = 0;
    // One-pole 80 Hz lowpass to measure sub-80Hz energy share
    const lpAlpha = clamp((2 * Math.PI * 80) / sr, 0.001, 0.5);
    let lpState = 0;
    let lowSq = 0;

    for (let i = 0; i < ch0.length; i++) {
      const l = ch0[i];
      const r = ch1[i];
      const absMax = Math.max(Math.abs(l), Math.abs(r));
      if (absMax > peak) peak = absMax;
      if (absMax >= 0.9999) clippedSamples++;
      const mono = 0.5 * (l + r);
      sumDc += mono;
      sumSq += mono * mono;
      lpState = lpState + lpAlpha * (mono - lpState);
      lowSq += lpState * lpState;
    }

    const n = Math.max(1, ch0.length);
    const peakDb = +linToDb(peak).toFixed(2);
    const rmsDb = +linToDb(Math.sqrt(sumSq / n)).toFixed(2);
    const dcOffset = +(sumDc / n).toFixed(6);
    const lowFreqPct = sumSq > 1e-12 ? +((lowSq / sumSq) * 100).toFixed(2) : 0;
    const loopSeamStep = +Math.abs(ch0[n - 1] - ch0[0]).toFixed(5);

    const gates = {
      peakOk: peakDb <= AUDIO_CONFIG.measure.peakDb + 0.05,
      noClip: clippedSamples === 0,
      dcOk: Math.abs(dcOffset) < 0.01,
      lowFreqOk: lowFreqPct <= AUDIO_CONFIG.measure.lowFreqMaxPct,
      memoryOk: !loaderRep.overBudget,
      lateOk: seqDiag.lateEvents === 0,
    };

    return {
      supported: true,
      timestamp: new Date().toISOString(),
      bus: busName,
      sfxId: o.sfxId || null,
      peakLinear: +peak.toFixed(4),
      peakDb,
      clippedSamples,
      rmsDb,
      dcOffset,
      lowFreqPct,
      loopSeamStep,
      decodedMB: loaderRep.decodedMB,
      budgetMB: loaderRep.budgetMB,
      lateEvents: seqDiag.lateEvents,
      gates,
      pass:
        gates.peakOk &&
        gates.noClip &&
        gates.dcOk &&
        gates.lowFreqOk &&
        gates.memoryOk &&
        gates.lateOk,
    };
  }

  // ---- Suspend / Resume (visibilitychange) ----
  function suspend() {
    if (sequencer) sequencer.setSuspended(true);
    if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
      try {
        ctx.suspend();
      } catch (_e) {}
    }
  }

  function resume() {
    if (!AUDIO_CONFIG.enabled) return;
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        const p = ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (sequencer) sequencer.setSuspended(false);
          }).catch(() => {});
          return;
        }
      } catch (_e) {}
    }
    if (sequencer) sequencer.setSuspended(false);
  }

  // ---- Mode Kelas (A5 / Q10) & Engine Kill Switch (3.12) ----
  function setClassroomMode(on) {
    const next = !!on;
    if (next === prefs.classroomMode) return prefs.classroomMode;
    prefs.classroomMode = next;
    if (next) {
      prefs.prevMusicEnabled = prefs.musicEnabled;
      prefs.prevMusicVol = prefs.musicVol;
      prefs.prevSfxVol = prefs.sfxVol;
      prefs.musicEnabled = false;
      prefs.musicVol = AUDIO_CONFIG.classroomMode.music;
      prefs.sfxVol = AUDIO_CONFIG.classroomMode.sfx;
    } else {
      prefs.musicEnabled = prefs.prevMusicEnabled;
      prefs.musicVol = prefs.prevMusicVol;
      prefs.sfxVol = prefs.prevSfxVol;
    }
    savePrefs();
    applyAllBusGains(false);
    return prefs.classroomMode;
  }

  function setEngineEnabled(on) {
    AUDIO_CONFIG.enabled = !!on;
    prefs.engineEnabled = AUDIO_CONFIG.enabled;
    savePrefs();
    if (!AUDIO_CONFIG.enabled) {
      stopAllLoops(0.03);
      if (activeTestGen) {
        activeTestGen.stop(0.03);
        activeTestGen = null;
      }
      if (sequencer) sequencer.stop();
    } else {
      ensureAudioContext();
      ensureActiveCuePlayback();
    }
    applyAllBusGains(false);
    return AUDIO_CONFIG.enabled;
  }

  // ---- Legacy back-compat shims (Spec 3.4) ----
  let warnedLegacyTrack = false;
  function getHostSfx() {
    if (typeof window !== 'undefined' && window.Sfx) return window.Sfx;
    if (typeof root !== 'undefined' && root.Sfx) return root.Sfx;
    return null;
  }

  function syncLegacySfx(enabled, vol) {
    const hostSfx = getHostSfx();
    if (hostSfx && hostSfx._isShim) return; // Already delegates directly to MathgicAudio
    if (hostSfx) {
      if (typeof enabled === 'boolean' && hostSfx.setEnabled) hostSfx.setEnabled(enabled, true);
      if (typeof vol === 'number' && hostSfx.setVolume) hostSfx.setVolume(vol, true);
    }
  }

  const SHIM_SFX_MAP = {
    click: 'ui_click',
    correct: 'answer_correct',
    wrong: 'answer_wrong',
    warn: 'timer_tick',
    dash: 'player_dash',
    whoosh: 'flee',
    flee: 'flee',
    heartbeat: 'low_hp_heartbeat',
    chime: 'room_discover',
    victory: 'ach_unlock',
  };

  // ---- Public API object (Spec 3.3 + 3.4) ----
  const MathgicAudio = {
    CONFIG: AUDIO_CONFIG,
    AUDIO_CONFIG: AUDIO_CONFIG,
    SHIM_SFX_MAP: SHIM_SFX_MAP,

    // Live key read-only getters (Spec 2.3 & 3.3)
    get keyRoot() {
      return liveKeyRoot;
    },
    get keyRootMidi() {
      return liveKeyRootMidi;
    },
    get keyPent() {
      return liveKeyPent.slice();
    },
    get keyReason() {
      return liveKeyReason;
    },

    unlock,
    suspend,
    resume,
    now() {
      return ctx ? ctx.currentTime : 0;
    },
    onBeat(cb) {
      return sequencer ? sequencer.onBeat(cb) : () => {};
    },
    onBar(cb) {
      return sequencer ? sequencer.onBar(cb) : () => {};
    },

    music: {
      play(id, opts) {
        if (id) lastDesiredCue = { id: id, opts: opts || {} };
        ensureAudioContext();
        return sequencer ? sequencer.play(id, opts) : false;
      },
      stop(opts) {
        if (sequencer) sequencer.stop(opts);
      },
      goto(section, opts) {
        if (sequencer) sequencer.goto(section, opts);
      },
      setIntensity(v) {
        if (sequencer) sequencer.setIntensity(v);
      },
      setVitality(v, opts) {
        if (sequencer) sequencer.setVitality(v, opts);
      },
      setEnemyColor(c) {
        if (sequencer) sequencer.setEnemyColor(c);
      },
      setFocus(on, opts) {
        applyFocus(on, opts);
      },
      setTempoMode(m) {
        if (sequencer) sequencer.setTempoMode(m);
      },
      stinger(id, opts) {
        const o = opts || {};
        if (o.duckMusic !== false) {
          const depth =
            id === 'jingle_pillar_restored'
              ? AUDIO_CONFIG.duck.pillarDepthDb
              : AUDIO_CONFIG.duck.depthDb;
          duckMusic(depth, id === 'jingle_pillar_restored' ? 2.6 : 1.0);
        }
        return playSfx(id, o);
      },
      setPillars(flags) {
        if (sequencer) sequencer.setPillars(flags);
      },
      setParam(name, v) {
        if (sequencer) sequencer.setParam(name, v);
      },
      setStemOverride(stemName, patch) {
        if (sequencer && sequencer.setStemOverride) sequencer.setStemOverride(stemName, patch);
      },
      clearStemOverrides() {
        if (sequencer && sequencer.clearStemOverrides) sequencer.clearStemOverrides();
      },
      getStemStates() {
        return sequencer && sequencer.getStemStates ? sequencer.getStemStates() : [];
      },
      getCues() {
        return (root.MATHGIC_MUSIC_CUES && root.MATHGIC_MUSIC_CUES.cues) || {};
      },
      push(id, opts) {
        ensureAudioContext();
        return sequencer ? sequencer.push(id, opts) : false;
      },
      pop(opts) {
        return sequencer ? sequencer.pop(opts) : false;
      },
      current() {
        return sequencer
          ? sequencer.current()
          : { id: null, section: 'A', bpm: 0, keyRoot: liveKeyRoot };
      },
      setKeyTest(rootName, mode, reason) {
        if (sequencer) sequencer.setKeyTest(rootName, mode, reason);
      },
      startSoak(bpm) {
        ensureAudioContext();
        return sequencer ? sequencer.startClock(bpm || 120) : false;
      },
      stopSoak() {
        if (sequencer) sequencer.stopClock();
      },
      resetSoakCounters() {
        if (sequencer) sequencer.resetCounters();
      },
      getDiagnostics() {
        return sequencer ? sequencer.getDiagnostics() : {};
      },
    },

    sfx: {
      play: playSfx,
      loop: loopSfx,
      playKit: playKitHit,
      stopAllLoops: stopAllLoops,
      getActiveCount() {
        pruneVoices();
        return activeVoices.length;
      },
      getLastVariant(id) {
        return lastVariantIdx[id] != null ? lastVariantIdx[id] : -1;
      },
    },

    amb: {
      set(id, opts) {
        if (id === activeAmbId) return;
        const fade = opts && opts.fade != null ? opts.fade : 2.0;
        if (activeAmbHandle) {
          activeAmbHandle.stop({ fade });
          activeAmbHandle = null;
        }
        activeAmbId = id || null;
        if (activeAmbId) activeAmbHandle = loopSfx(activeAmbId, { vol: 1.0 });
      },
      current() {
        return activeAmbId;
      },
    },

    bus: {
      set: setBus,
      get: getBus,
      mute(name, on) {
        if (name in busMute) {
          busMute[name] = !!on;
          applyAllBusGains(false);
        }
      },
      solo(name, on) {
        if (name in busSolo) {
          busSolo[name] = !!on;
          applyAllBusGains(false);
        }
      },
      isMuted(name) {
        return !!busMute[name];
      },
      isSolo(name) {
        return !!busSolo[name];
      },
      getMeter: getMeter,
      clearClips() {
        Object.keys(clipLatch).forEach((k) => {
          clipLatch[k] = false;
        });
      },
      getLimiterReduction() {
        return nodes.limiter && typeof nodes.limiter.reduction === 'number'
          ? nodes.limiter.reduction
          : 0;
      },
      getDrumGlueReduction() {
        return nodes.drumGlue && typeof nodes.drumGlue.reduction === 'number'
          ? nodes.drumGlue.reduction
          : 0;
      },
      updateReverbAndGlue: updateReverbAndGlue,
      applyAllBusGains: applyAllBusGains,
    },

    voice: {
      theta: playTheta,
    },

    // Debugger & QA helpers
    loader: {
      loadSamplePath,
      verifyManifestFiles,
      getReport: getLoaderReport,
    },
    playTestTone(busName, mode, opts) {
      this.stopTestTone();
      const c = ensureAudioContext();
      if (!c || !root.MathgicSynthVoices) return false;
      const target =
        busName && busName.startsWith('sub.') && nodes.sub[busName.slice(4)]
          ? nodes.sub[busName.slice(4)]
          : nodes[busName] || nodes.music || c.destination;
      activeTestGen = root.MathgicSynthVoices.startTestGenerator(c, target, mode || 'tone', opts);
      return true;
    },
    stopTestTone() {
      if (activeTestGen) {
        activeTestGen.stop(0.03);
        activeTestGen = null;
      }
    },
    measureOffline,
    setClassroomMode,
    isClassroomMode() {
      return !!prefs.classroomMode;
    },
    setEngineEnabled,
    isEngineEnabled() {
      return !!AUDIO_CONFIG.enabled;
    },

    // ---- Legacy back-compat API (Spec 3.4) ----
    init() {
      return ensureAudioContext();
    },
    getAudioContext() {
      return ensureAudioContext();
    },
    setBgmTrack(modeOrMood) {
      const m = String(modeOrMood || '').toLowerCase();
      const map = {
        menu: 'menu_aksara',
        title: 'menu_aksara',
        map: 'peta_benua',
        overworld: 'map_x',
        world: 'map_x',
        dungeon: 'dun_x',
        dg: 'dun_x',
        battle: 'battle_x',
        pillar: 'hub_yggdrasil',
        pil: 'hub_yggdrasil',
        cutscene: 'cs_act1',
      };
      const target = map[m] || null;
      if (target && sequencer) {
        this.music.play(target);
        return target;
      }
      return null;
    },
    setMood() {
      return null;
    },
    stopMusic() {
      if (sequencer) sequencer.stop();
    },
    stopBgm() {
      if (sequencer) sequencer.stop();
    },
    setBgmEnabled(en) {
      prefs.musicEnabled = !!en;
      if (prefs.musicEnabled) prefs.classroomMode = false;
      savePrefs();
      applyAllBusGains(false);
      if (prefs.musicEnabled) unlock();
    },
    toggleBgm() {
      this.setBgmEnabled(!prefs.musicEnabled);
      return prefs.musicEnabled;
    },
    isBgmEnabled() {
      return prefs.musicEnabled;
    },
    setBgmVolume(vol) {
      prefs.musicVol = clamp(Number(vol) || 0, 0, 1);
      AUDIO_CONFIG.buses.music = prefs.musicVol;
      savePrefs();
      applyAllBusGains(false);
    },
    getBgmVolume() {
      return prefs.musicVol;
    },
    getBgmInfo() {
      const cur = sequencer ? sequencer.current() : {};
      const label = cur.name || cur.id || 'Tidak aktif';
      return {
        enabled: prefs.musicEnabled,
        volume: prefs.musicVol,
        trackKey: cur.id || 'silent',
        title: label,
        trackTitle: label,
        playingStems: activeCuePlayback ? (activeCuePlayback.isFallback ? 'pad-fallback' : activeCuePlayback.stems.length) : 0,
        ctxState: ctx ? ctx.state : 'uninitialized',
        artist: 'Mathgic',
        source: activeCuePlayback && activeCuePlayback.isFallback ? 'mathgic-pad-fallback' : 'mathgic-adaptive-stems',
        license: 'Mathgic Original',
        credit: 'Mathgic Sequenced Score',
      };
    },
    setSfxEnabled(en, fromSync) {
      prefs.sfxEnabled = !!en;
      savePrefs();
      applyAllBusGains(false);
      if (!fromSync) syncLegacySfx(prefs.sfxEnabled, undefined);
    },
    isSfxEnabled() {
      return prefs.sfxEnabled;
    },
    setSfxVolume(vol, fromSync) {
      prefs.sfxVol = clamp(Number(vol) || 0, 0, 1);
      savePrefs();
      applyAllBusGains(false);
      if (!fromSync) syncLegacySfx(undefined, prefs.sfxVol);
    },
    getSfxVolume() {
      return prefs.sfxVol;
    },
    playLegacySfx(name) {
      const mapped = SHIM_SFX_MAP[name] || name;
      return playSfx(mapped);
    },
    playUiClick() {
      return playSfx('ui_click');
    },
    playBladeClank() {
      return playSfx('hit_light');
    },
    playFatalityBoom() {
      return playSfx('hit_heavy');
    },
    playLevelUp() {
      return this.music.stinger('jingle_tier_clear', { duckMusic: true });
    },
    playWind() {
      return playSfx('ui_open');
    },
    playWaterDrop() {
      return playSfx('pickup_heal');
    },
  };

  root.MathgicAudio = MathgicAudio;
  if (typeof globalThis !== 'undefined') globalThis.MathgicAudio = MathgicAudio;
  if (typeof module !== 'undefined' && module.exports) module.exports = MathgicAudio;
})(typeof window !== 'undefined' ? window : globalThis);
