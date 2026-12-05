// audio/music_sequencer.js
// Phase 1 Skeleton: Web Worker lookahead scheduler, late-event counter, live key state (Spec 2.3 & 3.7).
// No music cues are authored in Phase 1 (added in Phases 4-6).
(function (root) {
  'use strict';

  const NOTE_MIDI = {
    C: 60,
    'C#': 61,
    Db: 61,
    D: 62,
    'D#': 63,
    Eb: 63,
    E: 64,
    F: 65,
    'F#': 66,
    Gb: 66,
    G: 67,
    'G#': 68,
    Ab: 68,
    A: 69,
    'A#': 70,
    Bb: 70,
    B: 71,
  };

  const PENT_MINOR = [0, 3, 5, 7, 10];
  const PENT_MAJOR = [0, 2, 4, 7, 9];
  const PENT_NEUTRAL = [0, 5, 7];

  const MINOR_MODES = { minor: 1, dorian: 1, aeolian: 1, phrygian: 1, cluster: 1 };

  function pentForMode(mode) {
    const m = String(mode || 'dorian').toLowerCase();
    if (m === 'neutral') return PENT_NEUTRAL.slice();
    return MINOR_MODES[m] ? PENT_MINOR.slice() : PENT_MAJOR.slice();
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function smoothstep(e0, e1, x) {
    if (e1 === e0) return x >= e1 ? 1 : 0;
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  }

  function computeStemGain(stem, state) {
    if (!stem) return 0;
    const rule = stem.rule || { type: 'always' };
    const base = stem.gain != null ? stem.gain : 1.0;
    let mult = 1.0;
    const t = rule.type || 'always';

    if (t === 'always') {
      mult = 1.0;
    } else if (t === 'pillar') {
      const idx = rule.index | 0;
      mult = state.pillars && state.pillars[idx] ? 1.0 : 0.0;
    } else if (t === 'enemyColor') {
      mult = state.enemyColor === rule.match ? 1.0 : 0.0;
    } else if (t === 'intensityRange') {
      const lo = rule.min != null ? rule.min : 0.5;
      const hi = rule.max != null ? rule.max : 1.0;
      mult = lo + (hi - lo) * clamp01(state.intensity);
    } else if (t === 'smoothstep') {
      const val =
        rule.param === 'vitality'
          ? state.vitality
          : rule.param === 'intensity'
            ? state.intensity
            : state.params[rule.param] || 0;
      mult = smoothstep(rule.e0, rule.e1, val);
    } else if (t === 'invSmoothstep') {
      const val =
        rule.param === 'vitality'
          ? state.vitality
          : rule.param === 'intensity'
            ? state.intensity
            : state.params[rule.param] || 0;
      mult = 1.0 - smoothstep(rule.e0, rule.e1, val);
    } else if (t === 'bell') {
      const val =
        rule.param === 'vitality'
          ? state.vitality
          : rule.param === 'intensity'
            ? state.intensity
            : state.params[rule.param] || 0;
      mult = smoothstep(rule.e0, rule.e1, val) * (1.0 - smoothstep(rule.e2, rule.e3, val));
    } else if (t === 'sectionOrAllPillars') {
      const allOn =
        state.pillars && state.pillars.length >= 5 && state.pillars.every((p) => Boolean(p));
      mult = state.section === rule.match || allOn ? 1.0 : 0.0;
    } else if (t === 'sectionNot') {
      mult = state.section === rule.match ? 0.0 : 1.0;
    } else if (t === 'cutsceneAccent') {
      const sec = String(state.section || 'A').toLowerCase();
      mult = sec === 'base' ? 0.0 : sec === 'a' || sec === 'b' || sec === 'accent' || sec === 'climax' || state.intensity >= 0.3 ? 1.0 : 0.0;
    } else if (t === 'cutsceneClimax') {
      const sec = String(state.section || 'A').toLowerCase();
      mult = sec === 'climax' || sec === 'c' || state.intensity >= 0.65 ? 1.0 : 0.0;
    }

    const overrides = state.stemOverrides || {};
    const anySolo = Object.keys(overrides).some((k) => overrides[k] && overrides[k].solo);
    const ov = overrides[stem.name];
    if (anySolo && !(ov && ov.solo)) return 0;
    if (ov && ov.mute) return 0;
    const ovGain = ov && ov.gain != null ? ov.gain : 1.0;
    return clamp01(base * mult * ovGain);
  }

  function createSequencer(opts) {
    const getConfig = opts.getConfig;
    const getContext = opts.getContext;
    const onKeyChanged = opts.onKeyChanged || function () {};
    const onScheduleTick = opts.onScheduleTick || null;
    const onCueStart = opts.onCueStart || null;
    const onCueStop = opts.onCueStop || null;
    const onAdaptiveChange = opts.onAdaptiveChange || null;
    const onTempoChange = opts.onTempoChange || null;

    let worker = null;
    let workerUrl = null;
    let fallbackTimer = null;
    let usingWorker = false;
    let running = false;
    let suspended = false;

    // Musical clock state
    let bpm = 76;
    let tempoScale = 1.0;
    let stepsPerBar = 16;
    let beatsPerBar = 4;
    let nextStepTime = 0;
    let curStep = 0;
    let curBar = 0;
    let curBeat = 0;
    let lateEvents = 0;
    let scheduledEvents = 0;
    let totalTicks = 0;

    // Cue & adaptive state (Phase 1 stub holders)
    let activeCueId = null;
    let activeSection = 'A';
    const cueStack = [];
    let intensity = 0.2;
    let vitality = 0.0;
    let enemyColor = null;
    let tempoMode = 'normal';
    let pillars = [0, 0, 0, 0, 0];
    const params = {};

    // Live key state (Spec 2.3 / CR-1)
    const keyState = {
      root: 'D',
      rootMidi: 62,
      mode: 'dorian',
      pent: PENT_MINOR.slice(),
      reason: 'default D minor pent',
      zone: 'minor',
    };

    const beatListeners = new Set();
    const barListeners = new Set();

    function isTouchDevice() {
      if (typeof window === 'undefined') return false;
      try {
        return Boolean(
          (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) ||
          (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0),
        );
      } catch (_e) {
        return false;
      }
    }

    function getLookaheadSec() {
      const cfg = getConfig().sequencer;
      const ms = isTouchDevice() ? cfg.lookaheadMsTouch : cfg.lookaheadMs;
      return Math.max(0.05, (ms || 150) / 1000);
    }

    function getStepDurSec() {
      const effBpm = Math.max(20, bpm * tempoScale);
      const secPerBeat = 60 / effBpm;
      const stepsPerBeat = stepsPerBar / beatsPerBar;
      return secPerBeat / stepsPerBeat;
    }

    function emitKeyState() {
      onKeyChanged({
        keyRoot: keyState.root,
        keyRootMidi: keyState.rootMidi,
        keyPent: keyState.pent.slice(),
        keyReason: keyState.reason,
      });
    }

    function setKeyState(rootName, mode, reason) {
      const r = rootName && NOTE_MIDI[rootName] != null ? rootName : 'D';
      keyState.root = r;
      keyState.rootMidi = NOTE_MIDI[r];
      keyState.mode = mode || 'dorian';
      keyState.pent = pentForMode(keyState.mode);
      keyState.reason = reason || 'cue ' + (activeCueId || 'none');
      emitKeyState();
    }

    function updateZoneKey(paramName, val, lowThr, highThr, rootName) {
      const hyst = (getConfig().keyZones && getConfig().keyZones.hysteresis) || 0.03;
      let nextZone = keyState.zone;
      if (keyState.zone === 'minor') {
        if (val >= lowThr + hyst) nextZone = val >= highThr + hyst ? 'major' : 'neutral';
      } else if (keyState.zone === 'major') {
        if (val <= highThr - hyst) nextZone = val <= lowThr - hyst ? 'minor' : 'neutral';
      } else {
        if (val <= lowThr - hyst) nextZone = 'minor';
        else if (val >= highThr + hyst) nextZone = 'major';
      }
      if (nextZone !== keyState.zone) {
        keyState.zone = nextZone;
        const mode = nextZone === 'major' ? 'major' : nextZone === 'neutral' ? 'neutral' : 'minor';
        setKeyState(
          rootName || keyState.root,
          mode,
          'param ' + paramName + ' ' + val.toFixed(2) + ' -> ' + nextZone,
        );
      }
    }

    function startTimer() {
      stopTimer();
      const timerMs = (getConfig().sequencer && getConfig().sequencer.timerMs) || 25;
      if (
        getConfig().sequencer &&
        getConfig().sequencer.useWorker !== false &&
        typeof Worker === 'function' &&
        typeof Blob === 'function' &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function'
      ) {
        try {
          const src =
            'let t=null;onmessage=function(e){if(e.data&&e.data.cmd==="start"){clearInterval(t);t=setInterval(function(){postMessage(1)},e.data.ms||25)}else if(e.data&&e.data.cmd==="stop"){clearInterval(t);t=null}};';
          const blob = new Blob([src], { type: 'application/javascript' });
          workerUrl = URL.createObjectURL(blob);
          worker = new Worker(workerUrl);
          worker.onmessage = function () {
            tick();
          };
          worker.onerror = function () {
            // Fallback to main-thread interval if Worker fails at runtime
            stopTimer();
            usingWorker = false;
            fallbackTimer = setInterval(tick, timerMs);
          };
          worker.postMessage({ cmd: 'start', ms: timerMs });
          usingWorker = true;
          return;
        } catch (_e) {
          usingWorker = false;
        }
      }
      usingWorker = false;
      fallbackTimer = setInterval(tick, timerMs);
    }

    function stopTimer() {
      if (worker) {
        try {
          worker.postMessage({ cmd: 'stop' });
          worker.terminate();
        } catch (_e) {}
        worker = null;
      }
      if (workerUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try {
          URL.revokeObjectURL(workerUrl);
        } catch (_e) {}
        workerUrl = null;
      }
      if (fallbackTimer !== null) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
      usingWorker = false;
    }

    function tick() {
      if (!running || suspended) return;
      const ctx = getContext();
      if (!ctx || ctx.state === 'suspended') return;
      totalTicks++;

      const now = ctx.currentTime;
      const lookahead = getLookaheadSec();
      const lateSkipSec =
        ((getConfig().sequencer && getConfig().sequencer.lateSkipMs) || 50) / 1000;
      const stepDur = getStepDurSec();
      const stepsPerBeat = Math.max(1, Math.round(stepsPerBar / beatsPerBar));

      // Guard against runaway catch-up if clock jumped far ahead
      if (nextStepTime < now - 1.0) {
        nextStepTime = now + 0.02;
      }

      while (nextStepTime < now + lookahead) {
        const isDownbeat = curStep === 0;
        const isLate = nextStepTime < now - lateSkipSec;
        if (isLate && !isDownbeat) {
          lateEvents++;
        } else {
          scheduledEvents++;
          const when = Math.max(now, nextStepTime);
          if (curStep % stepsPerBeat === 0) {
            const beatIdx = Math.floor(curStep / stepsPerBeat);
            curBeat = beatIdx;
            beatListeners.forEach((cb) => {
              try {
                cb({ bar: curBar, beat: beatIdx, time: when, bpm: bpm * tempoScale });
              } catch (_e) {}
            });
          }
          if (isDownbeat) {
            barListeners.forEach((cb) => {
              try {
                cb({ bar: curBar, time: when, bpm: bpm * tempoScale });
              } catch (_e) {}
            });
          }
          if (onScheduleTick) {
            try {
              onScheduleTick({ when, bar: curBar, beat: curBeat, step: curStep, stepDur });
            } catch (_e) {}
          }
        }

        nextStepTime += stepDur;
        curStep++;
        if (curStep >= stepsPerBar) {
          curStep = 0;
          curBar++;
        }
      }
    }

    function startClock(startBpm) {
      const ctx = getContext();
      if (!ctx) return false;
      if (startBpm) bpm = startBpm;
      running = true;
      suspended = false;
      curStep = 0;
      curBar = 0;
      curBeat = 0;
      nextStepTime = ctx.currentTime + 0.04;
      startTimer();
      tick();
      return true;
    }

    function stopClock() {
      running = false;
      stopTimer();
    }

    function reanchorClock() {
      const ctx = getContext();
      if (!ctx || !running) return;
      nextStepTime = ctx.currentTime + 0.04;
    }

    const stemOverrides = {};

    function getAdaptiveState() {
      return {
        cueId: activeCueId,
        section: activeSection,
        intensity: intensity,
        vitality: vitality,
        enemyColor: enemyColor,
        pillars: pillars.slice(),
        params: Object.assign({}, params),
        stemOverrides: stemOverrides,
      };
    }

    function notifyAdaptive(tcSec) {
      if (onAdaptiveChange) {
        try {
          onAdaptiveChange(getAdaptiveState(), tcSec);
        } catch (_e) {}
      }
    }

    function getCueDef(id) {
      const cues = root.MATHGIC_MUSIC_CUES && root.MATHGIC_MUSIC_CUES.cues;
      return (cues && id && cues[id]) || null;
    }

    // Public adaptive music API (Phase 2 SoundCraft multi-stem playback)
    function play(id, playOpts) {
      if (!id) return false;
      const force = playOpts && playOpts.force;
      if (id === activeCueId && running && !force) return false; // Rule 12: no-op if already playing
      activeCueId = id;
      activeSection = (playOpts && playOpts.section) || 'A';
      Object.keys(stemOverrides).forEach((k) => {
        delete stemOverrides[k];
      });
      const cue = getCueDef(id);
      if (cue) {
        if (cue.bpm) bpm = cue.bpm;
        beatsPerBar = cue.beats || 4;
        stepsPerBar = beatsPerBar * 4;
        if (cue.key) {
          setKeyState(cue.key.root, cue.key.mode, 'cue ' + id);
        }
        if (getContext()) {
          startClock(bpm);
        }
        if (onCueStart) {
          try {
            onCueStart(cue, playOpts || {}, getAdaptiveState());
          } catch (_e) {}
        }
      }
      return true;
    }

    function stop(stopOpts) {
      activeCueId = null;
      stopClock();
      if (onCueStop) {
        try {
          onCueStop(stopOpts || {});
        } catch (_e) {}
      }
    }

    function goto(section) {
      activeSection = section || 'A';
      notifyAdaptive(0.25);
    }

    function setIntensity(v) {
      intensity = Math.max(0, Math.min(1, Number(v) || 0));
      notifyAdaptive(((getConfig().intensity && getConfig().intensity.smoothSec) || 0.6) / 3);
    }

    function setVitality(v) {
      vitality = Math.max(0, Math.min(1, Number(v) || 0));
      const kz = getConfig().keyZones && getConfig().keyZones.hub;
      if (kz && activeCueId === 'hub_yggdrasil') {
        updateZoneKey('vitality', vitality, kz.low, kz.high, 'D');
      }
      notifyAdaptive(((getConfig().vitality && getConfig().vitality.smoothSec) || 1.5) / 3);
    }

    function setEnemyColor(color) {
      enemyColor = color || null;
      notifyAdaptive(0.18);
    }

    function setTempoMode(mode) {
      const m = String(mode || 'normal').toLowerCase();
      const map = getConfig().tempoModes || { santai: 0.94, normal: 1.0, tantang: 1.06 };
      tempoMode = m in map ? m : 'normal';
      tempoScale = map[tempoMode];
      if (onTempoChange) {
        try {
          onTempoChange(tempoScale);
        } catch (_e) {}
      }
    }

    function setPillars(flags) {
      if (Array.isArray(flags)) {
        pillars = [0, 1, 2, 3, 4].map((i) => (flags[i] ? 1 : 0));
        notifyAdaptive(0.25);
      }
    }

    function setParam(name, val) {
      const v = Math.max(0, Math.min(1, Number(val) || 0));
      params[name] = v;
      if (name === 'vitality') {
        vitality = v;
        const kz = getConfig().keyZones && getConfig().keyZones.hub;
        if (kz) updateZoneKey('vitality', v, kz.low, kz.high, 'D');
      } else if (name === 'calm') {
        const kz = getConfig().keyZones && getConfig().keyZones.cs7;
        if (kz) updateZoneKey('calm', v, kz.low, kz.high, 'C');
      }
      notifyAdaptive(0.2);
    }

    function setStemOverride(stemName, patch) {
      if (!stemName) return;
      const cur = stemOverrides[stemName] || { gain: 1.0, mute: false, solo: false };
      if (patch && typeof patch === 'object') {
        if (patch.gain != null) cur.gain = Math.max(0, Math.min(1.5, Number(patch.gain)));
        if (patch.mute != null) cur.mute = !!patch.mute;
        if (patch.solo != null) cur.solo = !!patch.solo;
      }
      stemOverrides[stemName] = cur;
      notifyAdaptive(0.04);
    }

    function clearStemOverrides() {
      Object.keys(stemOverrides).forEach((k) => {
        delete stemOverrides[k];
      });
      notifyAdaptive(0.06);
    }

    function getStemStates() {
      const cue = getCueDef(activeCueId);
      if (!cue || !Array.isArray(cue.stems)) return [];
      const st = getAdaptiveState();
      return cue.stems.map((s) => {
        const ov = stemOverrides[s.name] || { gain: 1.0, mute: false, solo: false };
        return {
          name: s.name,
          bus: s.bus,
          file: s.file,
          gain: +computeStemGain(s, st).toFixed(3),
          overrideGain: ov.gain,
          mute: ov.mute,
          solo: ov.solo,
        };
      });
    }

    function push(id, pushOpts) {
      if (activeCueId) cueStack.push({ id: activeCueId, section: activeSection });
      return play(id, pushOpts);
    }

    function pop(popOpts) {
      const prev = cueStack.pop();
      if (prev) return play(prev.id, Object.assign({ section: prev.section }, popOpts || {}));
      stop();
      return false;
    }

    function current() {
      const cue = getCueDef(activeCueId);
      return {
        id: activeCueId,
        name: cue ? cue.name : null,
        scraft: cue ? cue.scraft : null,
        section: activeSection,
        bpm: +(bpm * tempoScale).toFixed(2),
        beats: beatsPerBar,
        keyRoot: keyState.root,
        keyMode: keyState.mode,
        keyPent: keyState.pent.slice(),
        keyReason: keyState.reason,
        running: running,
        bar: curBar,
        beat: curBeat,
        step: curStep,
        stems: getStemStates(),
      };
    }

    function resetCounters() {
      lateEvents = 0;
      scheduledEvents = 0;
      totalTicks = 0;
    }

    function getDiagnostics() {
      return {
        running: running,
        suspended: suspended,
        usingWorker: usingWorker,
        activeLookaheadMs: Math.round(getLookaheadSec() * 1000),
        lateEvents: lateEvents,
        scheduledEvents: scheduledEvents,
        totalTicks: totalTicks,
        bpm: +(bpm * tempoScale).toFixed(2),
        bar: curBar,
        beat: curBeat,
        step: curStep,
        intensity: intensity,
        vitality: vitality,
        enemyColor: enemyColor,
        tempoMode: tempoMode,
        pillars: pillars.slice(),
        keyRoot: keyState.root,
        keyRootMidi: keyState.rootMidi,
        keyPent: keyState.pent.slice(),
        keyReason: keyState.reason,
      };
    }

    emitKeyState();

    return {
      play,
      stop,
      goto,
      setIntensity,
      setVitality,
      setEnemyColor,
      setTempoMode,
      setPillars,
      setParam,
      setStemOverride,
      clearStemOverrides,
      getStemStates,
      getAdaptiveState,
      push,
      pop,
      current,
      startClock,
      stopClock,
      reanchorClock,
      setSuspended(s) {
        suspended = !!s;
        if (!suspended) reanchorClock();
      },
      setKeyTest(rootName, mode, reason) {
        setKeyState(rootName, mode, reason || 'test ' + rootName + ' ' + mode);
      },
      onBeat(cb) {
        if (typeof cb === 'function') beatListeners.add(cb);
        return () => beatListeners.delete(cb);
      },
      onBar(cb) {
        if (typeof cb === 'function') barListeners.add(cb);
        return () => barListeners.delete(cb);
      },
      resetCounters,
      getDiagnostics,
    };
  }

  const MathgicMusicSequencer = {
    createSequencer,
    computeStemGain,
    NOTE_MIDI,
    PENT_MINOR,
    PENT_MAJOR,
    PENT_NEUTRAL,
  };
  root.MathgicMusicSequencer = MathgicMusicSequencer;
  if (typeof module !== 'undefined' && module.exports) module.exports = MathgicMusicSequencer;
})(typeof window !== 'undefined' ? window : globalThis);
