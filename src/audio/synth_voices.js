// audio/synth_voices.js
// Warm fallback melodic voices (Spec 3.8), UI/quiz/jingle recipes, Theta chirps (7.12),
// and mixer test-tone/noise generator.
// Rule 1: NEVER synthesize drums (kick, snare, hats, toms, cymbals, frame drum, shaker, woodblock).
(function (root) {
  'use strict';

  const CONFIG = {
    fadeInMinSec: 0.01,
    fadeOutMinSec: 0.025,
    testToneFreqHz: 293.66, // D4
    testToneGain: 0.22,
    testNoiseGain: 0.16,
  };

  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function pentMidi(keyRootMidi, keyPent, deg) {
    const scale = Array.isArray(keyPent) && keyPent.length ? keyPent : [0, 3, 5, 7, 10];
    const n = scale.length;
    const idx = ((deg % n) + n) % n;
    const oct = Math.floor(deg / n);
    return keyRootMidi + scale[idx] + 12 * oct;
  }

  function safeFilter(ctx, type, freq, q) {
    if (!ctx || typeof ctx.createBiquadFilter !== 'function') return null;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    if (q != null) f.Q.value = q;
    return f;
  }

  function _setParam(param, val, t) {
    if (!param) return;
    if (typeof param.setValueAtTime === 'function') param.setValueAtTime(val, t);
    else param.value = val;
  }

  function _linRamp(param, val, t) {
    if (!param) return;
    if (typeof param.linearRampToValueAtTime === 'function') param.linearRampToValueAtTime(val, t);
    else _setParam(param, val, t);
  }

  function _expRamp(param, val, t) {
    if (!param) return;
    const safe = Math.max(0.0001, val);
    if (typeof param.exponentialRampToValueAtTime === 'function')
      param.exponentialRampToValueAtTime(safe, t);
    else _linRamp(param, safe, t);
  }

  function envNote(ctx, dest, opts) {
    const t0 = opts.when != null ? opts.when : ctx.currentTime;
    const att = Math.max(opts.attack != null ? opts.attack : CONFIG.fadeInMinSec, 0.002);
    const dur = Math.max(opts.duration || 0.25, att + CONFIG.fadeOutMinSec);
    const peak = Math.max(0.0001, opts.gain != null ? opts.gain : 0.18);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type || 'sine';
    _setParam(osc.frequency, opts.freq || 440, t0);
    if (opts.freqEnd && opts.freqEnd > 10) {
      _expRamp(osc.frequency, opts.freqEnd, t0 + dur);
    }
    if (opts.detune && osc.detune) osc.detune.value = opts.detune;

    _setParam(g.gain, 0.0001, t0);
    _linRamp(g.gain, peak, t0 + att);
    if (opts.hold) {
      _setParam(g.gain, peak, t0 + att + opts.hold);
    }
    _expRamp(g.gain, 0.0001, t0 + dur);

    const filt = opts.lp ? safeFilter(ctx, 'lowpass', opts.lp, opts.q || 0.7) : null;
    if (filt) {
      osc.connect(filt);
      filt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
    return { osc, gain: g, stopAt: t0 + dur + 0.03 };
  }

  // ---- 3.8 Melodic fallback voices ----
  function playMelodicVoice(ctx, dest, voiceName, midi, opts) {
    const o = opts || {};
    const when = o.when != null ? o.when : ctx.currentTime;
    const vel = o.vel != null ? o.vel : 0.7;
    const dur = o.duration != null ? o.duration : 0.8;
    const hz = midiToHz(midi);

    if (voiceName === 'celesta') {
      envNote(ctx, dest, {
        when,
        freq: hz,
        type: 'sine',
        attack: 0.004,
        duration: Math.max(0.45, dur),
        gain: 0.2 * vel,
      });
      envNote(ctx, dest, {
        when,
        freq: hz * 4,
        type: 'sine',
        attack: 0.004,
        duration: Math.max(0.25, dur * 0.55),
        gain: 0.025 * vel,
      });
      return dur;
    }
    if (voiceName === 'marimba') {
      envNote(ctx, dest, {
        when,
        freq: hz,
        type: 'sine',
        attack: 0.006,
        duration: Math.max(0.35, dur),
        gain: 0.22 * vel,
      });
      envNote(ctx, dest, {
        when,
        freq: hz * 4,
        type: 'sine',
        attack: 0.004,
        duration: 0.14,
        gain: 0.055 * vel,
      });
      envNote(ctx, dest, {
        when,
        freq: hz * 10,
        type: 'sine',
        attack: 0.003,
        duration: 0.06,
        gain: 0.014 * vel,
      });
      return dur;
    }
    if (voiceName === 'kalimba') {
      envNote(ctx, dest, {
        when,
        freq: hz,
        type: 'triangle',
        attack: 0.005,
        duration: Math.max(0.35, dur),
        gain: 0.22 * vel,
        lp: 4000,
      });
      envNote(ctx, dest, {
        when,
        freq: hz * 2.95,
        type: 'sine',
        attack: 0.003,
        duration: 0.05,
        gain: 0.04 * vel,
        lp: 4000,
      });
      return dur;
    }
    if (voiceName === 'bell_fm') {
      if (typeof ctx.createOscillator !== 'function') return dur;
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const outG = ctx.createGain();
      car.type = 'sine';
      mod.type = 'sine';
      car.frequency.setValueAtTime(hz, when);
      mod.frequency.setValueAtTime(hz * 3.5, when);
      modG.gain.setValueAtTime(hz * 2.0, when);
      modG.gain.exponentialRampToValueAtTime(Math.max(1, hz * 0.2), when + 0.18);
      outG.gain.setValueAtTime(0.0001, when);
      outG.gain.linearRampToValueAtTime(0.18 * vel, when + 0.008);
      outG.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.8, dur));
      mod.connect(modG);
      modG.connect(car.frequency);
      car.connect(outG);
      outG.connect(dest);
      mod.start(when);
      car.start(when);
      mod.stop(when + Math.max(0.85, dur + 0.05));
      car.stop(when + Math.max(0.85, dur + 0.05));
      return Math.max(0.85, dur);
    }
    if (voiceName === 'pluck' || voiceName === 'harp') {
      envNote(ctx, dest, {
        when,
        freq: hz,
        type: 'sawtooth',
        attack: 0.006,
        duration: Math.max(0.4, dur),
        gain: 0.15 * vel,
        lp: 3200,
        q: 1.4,
      });
      envNote(ctx, dest, {
        when,
        freq: hz * 2,
        type: 'triangle',
        attack: 0.005,
        duration: Math.max(0.2, dur * 0.45),
        gain: 0.06 * vel,
        lp: 4500,
      });
      return dur;
    }
    if (voiceName === 'pad_warm') {
      const d = Math.max(1.4, dur);
      [-7, 0, 7].forEach((cents) => {
        envNote(ctx, dest, {
          when,
          freq: hz,
          detune: cents,
          type: 'sawtooth',
          attack: 0.35,
          hold: Math.max(0.1, d - 0.9),
          duration: d,
          gain: 0.06 * vel,
          lp: 1200,
        });
      });
      return d;
    }
    if (voiceName === 'strings_pad') {
      const d = Math.max(1.0, dur);
      [-5, 5].forEach((cents) => {
        envNote(ctx, dest, {
          when,
          freq: hz,
          detune: cents,
          type: 'sawtooth',
          attack: 0.25,
          duration: d,
          gain: 0.065 * vel,
          lp: 2000,
        });
      });
      envNote(ctx, dest, {
        when,
        freq: hz,
        type: 'square',
        attack: 0.25,
        duration: d,
        gain: 0.025 * vel,
        lp: 1600,
      });
      return d;
    }
    if (voiceName === 'choir_pad') {
      const d = Math.max(1.2, dur);
      [700, 1220, 2600].forEach((formant, i) => {
        const bp = safeFilter(ctx, 'bandpass', formant, 4.5);
        const target = bp || dest;
        if (bp) bp.connect(dest);
        envNote(ctx, target, {
          when,
          freq: hz,
          detune: (i - 1) * 4,
          type: 'sawtooth',
          attack: 0.4,
          duration: d,
          gain: (i === 0 ? 0.09 : 0.05) * vel,
        });
      });
      return d;
    }
    if (voiceName === 'bass_soft') {
      envNote(ctx, dest, {
        when,
        freq: hz,
        type: 'sine',
        attack: 0.012,
        duration: Math.max(0.2, dur),
        gain: 0.24 * vel,
      });
      envNote(ctx, dest, {
        when,
        freq: hz * 2,
        type: 'sine',
        attack: 0.012,
        duration: Math.max(0.16, dur * 0.8),
        gain: 0.06 * vel,
      });
      return dur;
    }
    if (voiceName === 'drone') {
      const safeHz = Math.max(73.42, hz); // Spec rule: >= 73 Hz for phone speakers
      const d = Math.max(1.5, dur);
      envNote(ctx, dest, {
        when,
        freq: safeHz,
        type: 'sine',
        attack: 0.25,
        duration: d,
        gain: 0.14 * vel,
      });
      envNote(ctx, dest, {
        when,
        freq: safeHz * 2,
        type: 'sine',
        attack: 0.25,
        duration: d,
        gain: 0.07 * vel,
      });
      envNote(ctx, dest, {
        when,
        freq: safeHz * 3,
        type: 'sine',
        attack: 0.25,
        duration: d,
        gain: 0.035 * vel,
      });
      return d;
    }
    // Default soft piano / fallback
    envNote(ctx, dest, {
      when,
      freq: hz,
      type: 'triangle',
      attack: 0.008,
      duration: Math.max(0.4, dur),
      gain: 0.18 * vel,
      lp: 3000,
    });
    return dur;
  }

  // ---- Non-drum SFX / UI / Quiz / Jingle recipes ----
  function playSfxRecipe(ctx, dest, recipe, opts) {
    const o = opts || {};
    const t0 = o.when != null ? o.when : ctx.currentTime;
    const rootMidi = o.keyRootMidi != null ? o.keyRootMidi : 62; // D4
    const pent = o.keyPent || [0, 3, 5, 7, 10];
    const pitchMult = Math.pow(2, (o.pitchSemi || 0) / 12);
    const vol = o.vol != null ? o.vol : 1.0;

    const noteHz = (deg, octOff) =>
      midiToHz(pentMidi(rootMidi + (octOff || 0) * 12, pent, deg)) * pitchMult;

    switch (recipe) {
      case 'ui_hover':
        envNote(ctx, dest, {
          when: t0,
          freq: 720 * pitchMult,
          freqEnd: 620 * pitchMult,
          type: 'sine',
          attack: 0.008,
          duration: 0.035,
          gain: 0.08 * vol,
        });
        return 0.05;
      case 'ui_click':
      case 'calc_key':
      case 'choice_pick':
        envNote(ctx, dest, {
          when: t0,
          freq: 560 * pitchMult,
          freqEnd: 390 * pitchMult,
          type: 'triangle',
          attack: 0.005,
          duration: 0.055,
          gain: 0.16 * vol,
          lp: 2800,
        });
        return 0.07;
      case 'ui_back':
      case 'calc_clear':
      case 'calc_back':
        envNote(ctx, dest, {
          when: t0,
          freq: 420 * pitchMult,
          freqEnd: 290 * pitchMult,
          type: 'triangle',
          attack: 0.006,
          duration: 0.07,
          gain: 0.14 * vol,
          lp: 2200,
        });
        return 0.09;
      case 'calc_submit':
        envNote(ctx, dest, {
          when: t0,
          freq: 440 * pitchMult,
          freqEnd: 660 * pitchMult,
          type: 'triangle',
          attack: 0.006,
          duration: 0.08,
          gain: 0.16 * vol,
          lp: 3200,
        });
        return 0.1;
      case 'ui_open':
      case 'question_in':
      case 'answer_reveal':
      case 'dialogue_open':
        envNote(ctx, dest, {
          when: t0,
          freq: 260 * pitchMult,
          freqEnd: 520 * pitchMult,
          type: 'sine',
          attack: 0.02,
          duration: 0.18,
          gain: 0.13 * vol,
          lp: 2400,
        });
        return 0.2;
      case 'ui_close':
        envNote(ctx, dest, {
          when: t0,
          freq: 480 * pitchMult,
          freqEnd: 230 * pitchMult,
          type: 'sine',
          attack: 0.015,
          duration: 0.17,
          gain: 0.12 * vol,
          lp: 2000,
        });
        return 0.19;
      case 'ui_tab':
      case 'ui_slider_tick':
      case 'compass_tick':
      case 'pz_snap':
      case 'step_reveal':
      case 'points_bank':
      case 'cs_text_tick':
        envNote(ctx, dest, {
          when: t0,
          freq: noteHz(o.degree || 2, 1),
          type: 'sine',
          attack: 0.005,
          duration: 0.055,
          gain: 0.11 * vol,
        });
        return 0.07;
      case 'ui_toggle_on':
        envNote(ctx, dest, {
          when: t0,
          freq: 440,
          type: 'triangle',
          attack: 0.005,
          duration: 0.055,
          gain: 0.12 * vol,
        });
        envNote(ctx, dest, {
          when: t0 + 0.045,
          freq: 660,
          type: 'triangle',
          attack: 0.005,
          duration: 0.075,
          gain: 0.13 * vol,
        });
        return 0.14;
      case 'ui_toggle_off':
        envNote(ctx, dest, {
          when: t0,
          freq: 587,
          type: 'triangle',
          attack: 0.005,
          duration: 0.055,
          gain: 0.12 * vol,
        });
        envNote(ctx, dest, {
          when: t0 + 0.045,
          freq: 392,
          type: 'triangle',
          attack: 0.005,
          duration: 0.075,
          gain: 0.12 * vol,
        });
        return 0.14;
      case 'ui_error':
      case 'input_locked':
        envNote(ctx, dest, {
          when: t0,
          freq: 210 * pitchMult,
          freqEnd: 155 * pitchMult,
          type: 'triangle',
          attack: 0.01,
          duration: 0.14,
          gain: 0.16 * vol,
          lp: 900,
        });
        return 0.16;
      case 'compass_select':
      case 'compass_open':
      case 'ui_equip':
      case 'ui_toggle_gender':
        playMelodicVoice(ctx, dest, 'kalimba', pentMidi(rootMidi, pent, 0), {
          when: t0,
          vel: 0.65 * vol,
          duration: 0.25,
        });
        playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi, pent, 3), {
          when: t0 + 0.05,
          vel: 0.6 * vol,
          duration: 0.35,
        });
        return 0.42;
      case 'ui_purchase':
      case 'pickup_mcoin':
      case 'mcoin_gain':
      case 'ach_claim':
      case 'daily_claim':
      case 'chest_open':
        [0, 2, 4].forEach((d, i) => {
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi + 12, pent, d), {
            when: t0 + i * 0.055,
            vel: 0.65 * vol,
            duration: 0.32,
          });
        });
        return 0.45;
      case 'answer_correct': {
        const streak = Math.max(0, Math.min(8, o.streak || 0));
        const deg = Math.min(7, streak);
        playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi, pent, deg), {
          when: t0,
          vel: 0.78 * vol,
          duration: 0.35,
        });
        playMelodicVoice(ctx, dest, 'marimba', pentMidi(rootMidi, pent, deg + 2), {
          when: t0 + 0.055,
          vel: 0.65 * vol,
          duration: 0.35,
        });
        if (streak >= 8) {
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi + 12, pent, deg), {
            when: t0 + 0.09,
            vel: 0.55 * vol,
            duration: 0.45,
          });
        }
        return 0.55;
      }
      case 'answer_wrong':
        // Gentle marimba falling minor third (250 ms, never harsh buzzer)
        playMelodicVoice(ctx, dest, 'marimba', rootMidi + 3, {
          when: t0,
          vel: 0.65 * vol,
          duration: 0.14,
        });
        playMelodicVoice(ctx, dest, 'marimba', rootMidi, {
          when: t0 + 0.11,
          vel: 0.55 * vol,
          duration: 0.22,
        });
        return 0.35;
      case 'streak_break':
      case 'kodeks_forfeit':
        envNote(ctx, dest, {
          when: t0,
          freq: noteHz(3, 0),
          freqEnd: noteHz(0, 0),
          type: 'triangle',
          attack: 0.015,
          duration: 0.26,
          gain: 0.14 * vol,
          lp: 1800,
        });
        return 0.28;
      case 'hint_used':
      case 'art_discover':
      case 'pickup_serpihan':
      case 'pickup_heal':
      case 'room_discover':
      case 'cs_chime':
      case 'cs_shimmer':
        [0, 2, 4].forEach((d, i) => {
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi, pent, d + (o.degree || 0)), {
            when: t0 + i * 0.07,
            vel: 0.6 * vol,
            duration: 0.48,
          });
        });
        return 0.65;
      case 'ach_unlock':
        // 4+ oscillator notes so legacy Sfx.play('victory') fanfare test passes cleanly
        [0, 1, 2, 4].forEach((d, i) => {
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi, pent, d), {
            when: t0 + i * 0.065,
            vel: 0.72 * vol,
            duration: 0.42,
          });
        });
        return 0.68;
      case 'timer_tick':
      case 'timer_urgent':
        envNote(ctx, dest, {
          when: t0,
          freq: recipe === 'timer_urgent' ? 196 : 680,
          freqEnd: recipe === 'timer_urgent' ? 130 : 520,
          type: 'triangle',
          attack: 0.008,
          duration: 0.075,
          gain: 0.16 * vol,
          lp: 2400,
        });
        return 0.09;
      case 'hit_light':
      case 'attack_cast':
      case 'cepat_slash':
      case 'grunt_strike':
        envNote(ctx, dest, {
          when: t0,
          freq: 520 * pitchMult,
          freqEnd: 180 * pitchMult,
          type: 'triangle',
          attack: 0.008,
          duration: 0.14,
          gain: 0.19 * vol,
          lp: 2600,
        });
        return 0.16;
      case 'hit_heavy':
      case 'brute_slam':
      case 'death_brute':
      case 'encounter_lock':
      case 'cs_impact':
      case 'cs_rumble':
      case 'gate_unlock':
      case 'brute_enrage':
        envNote(ctx, dest, {
          when: t0,
          freq: 146 * pitchMult,
          freqEnd: 73.4 * pitchMult,
          type: 'triangle',
          attack: 0.01,
          duration: 0.3,
          gain: 0.24 * vol,
          lp: 900,
        });
        envNote(ctx, dest, {
          when: t0,
          freq: 292 * pitchMult,
          freqEnd: 146 * pitchMult,
          type: 'sine',
          attack: 0.01,
          duration: 0.22,
          gain: 0.12 * vol,
        });
        return 0.34;
      case 'encounter_add':
      case 'player_hurt':
      case 'player_block':
      case 'trap_trigger':
      case 'death_grunt':
      case 'death_cepat':
      case 'death_caster':
      case 'cs_tap':
      case 'cs_crystal_crack':
      case 'cs_lock':
      case 'cs_monolith_ignite':
        envNote(ctx, dest, {
          when: t0,
          freq: 260 * pitchMult,
          freqEnd: 110 * pitchMult,
          type: 'triangle',
          attack: 0.008,
          duration: 0.16,
          gain: 0.18 * vol,
          lp: 1800,
        });
        return 0.18;
      case 'enemy_alert':
      case 'caster_accel':
      case 'caster_proj':
        playMelodicVoice(ctx, dest, 'bell_fm', pentMidi(rootMidi, pent, 3), {
          when: t0,
          vel: 0.65 * vol,
          duration: 0.26,
        });
        return 0.3;
      case 'player_dash':
      case 'flee':
      case 'cepat_charge':
      case 'golden_spiral_whoosh':
      case 'cs_whoosh':
      case 'encounter_clear':
        envNote(ctx, dest, {
          when: t0,
          freq: 420 * pitchMult,
          freqEnd: 160 * pitchMult,
          type: 'sine',
          attack: 0.015,
          duration: 0.19,
          gain: 0.15 * vol,
          lp: 2200,
        });
        return 0.22;
      case 'low_hp_heartbeat':
        envNote(ctx, dest, {
          when: t0,
          freq: 92,
          freqEnd: 73.4,
          type: 'sine',
          attack: 0.012,
          duration: 0.11,
          gain: 0.2 * vol,
        });
        envNote(ctx, dest, {
          when: t0 + 0.15,
          freq: 84,
          freqEnd: 73.4,
          type: 'sine',
          attack: 0.012,
          duration: 0.1,
          gain: 0.14 * vol,
        });
        return 0.3;
      case 'vitality_up':
        [0, 2, 4].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'harp', pentMidi(rootMidi, pent, d), {
            when: t0 + i * 0.09,
            vel: 0.65 * vol,
            duration: 0.5,
          }),
        );
        return 0.7;
      case 'vitality_down':
        [2, 1, 0].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'marimba', pentMidi(rootMidi - 12, pent, d), {
            when: t0 + i * 0.1,
            vel: 0.55 * vol,
            duration: 0.4,
          }),
        );
        return 0.65;
      case 'jingle_run_start':
        [0, 3].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi, pent, d), {
            when: t0 + i * 0.14,
            vel: 0.75 * vol,
            duration: 0.85,
          }),
        );
        return 1.2;
      case 'jingle_tier_clear':
      case 'jingle_extraction':
      case 'cs_title_hit':
        [0, 1, 2, 3, 4].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi, pent, d), {
            when: t0 + i * 0.09,
            vel: 0.75 * vol,
            duration: 0.75,
          }),
        );
        return 1.5;
      case 'jingle_death':
        playMelodicVoice(ctx, dest, 'marimba', rootMidi + 7, {
          when: t0,
          vel: 0.65 * vol,
          duration: 0.5,
        });
        playMelodicVoice(ctx, dest, 'marimba', rootMidi, {
          when: t0 + 0.28,
          vel: 0.65 * vol,
          duration: 0.65,
        });
        [0, 4, 7].forEach((semi) =>
          playMelodicVoice(ctx, dest, 'pad_warm', rootMidi + semi, {
            when: t0 + 0.55,
            vel: 0.55 * vol,
            duration: 1.8,
          }),
        );
        return 2.4;
      case 'jingle_abandon':
      case 'jingle_flee':
        [3, 2, 1, 0].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'kalimba', pentMidi(rootMidi, pent, d), {
            when: t0 + i * 0.075,
            vel: 0.65 * vol,
            duration: 0.35,
          }),
        );
        return 0.8;
      case 'jingle_pillar_restored':
        [0, 1, 2, 3, 4].forEach((d, i) =>
          playMelodicVoice(ctx, dest, i % 2 ? 'celesta' : 'harp', pentMidi(rootMidi, pent, d), {
            when: t0 + i * 0.16,
            vel: 0.75 * vol,
            duration: 1.4,
          }),
        );
        playMelodicVoice(ctx, dest, 'choir_pad', rootMidi, {
          when: t0 + 0.25,
          vel: 0.65 * vol,
          duration: 2.2,
        });
        return 2.6;
      case 'jingle_kodeks':
        [0, 2, 4].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi + 12, pent, d), {
            when: t0 + 0.08 + i * 0.12,
            vel: 0.7 * vol,
            duration: 0.65,
          }),
        );
        return 1.1;
      default:
        envNote(ctx, dest, {
          when: t0,
          freq: 440 * pitchMult,
          type: 'sine',
          attack: 0.01,
          duration: 0.12,
          gain: 0.12 * vol,
        });
        return 0.14;
    }
  }

  // ---- Continuous synth loop helper (for pillar_charge, exit_hold, chest_hold, sleep) ----
  function startSynthLoop(ctx, dest, recipe, opts) {
    const o = opts || {};
    const t0 = ctx.currentTime;
    const baseHz = Math.max(82.4, o.freq || (recipe === 'chest_hold' ? 140 : 220));
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = recipe === 'chest_hold' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseHz, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.14 * (o.vol != null ? o.vol : 1), t0 + 0.04);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    let stopped = false;
    return {
      set(params) {
        if (stopped || !params) return;
        const now = ctx.currentTime;
        if (params.pitchSemi != null) {
          osc.frequency.setTargetAtTime(baseHz * Math.pow(2, params.pitchSemi / 12), now, 0.03);
        }
        if (params.rate != null) {
          osc.frequency.setTargetAtTime(
            baseHz * Math.max(0.5, Math.min(2.5, params.rate)),
            now,
            0.03,
          );
        }
        if (params.vol != null) {
          g.gain.setTargetAtTime(Math.max(0.0001, 0.14 * params.vol), now, 0.03);
        }
      },
      stop(stopOpts) {
        if (stopped) return;
        stopped = true;
        const fade = Math.max(CONFIG.fadeOutMinSec, (stopOpts && stopOpts.fade) || 0.06);
        const now = ctx.currentTime;
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(Math.max(0.0001, g.gain.value || 0.05), now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + fade);
          osc.stop(now + fade + 0.03);
        } catch (_e) {}
      },
    };
  }

  // ---- 7.12 Theta 17-state chirp generator ----
  const THETA_STATES = [
    'idle',
    'walk',
    'talk',
    'think',
    'hint',
    'surprised',
    'confused',
    'happy',
    'cheer',
    'correct',
    'wrong',
    'alert',
    'attack',
    'hurt',
    'angry',
    'sad',
    'sleep',
  ];

  function playThetaChirp(ctx, dest, state, opts) {
    const o = opts || {};
    const t0 = o.when != null ? o.when : ctx.currentTime;
    const rootMidi = o.keyRootMidi != null ? o.keyRootMidi : 62;
    const pent = o.keyPent || [0, 3, 5, 7, 10];
    const semiShift = o.pitchSemi || 0;
    const vol = o.vol != null ? o.vol : 1.0;
    const hz = (deg, oct) => midiToHz(pentMidi(rootMidi + (oct || 1) * 12, pent, deg) + semiShift);

    switch (state) {
      case 'idle':
      case 'correct':
        return 0; // idle silent; correct tied to answer_correct
      case 'walk':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(0, 0),
          freqEnd: hz(0, 0) * 0.88,
          type: 'sine',
          attack: 0.01,
          duration: 0.07,
          gain: 0.06 * vol,
        });
        return 0.08;
      case 'talk':
        [0, 2, 1].forEach((d, i) =>
          envNote(ctx, dest, {
            when: t0 + i * 0.085,
            freq: hz(d, 1),
            type: 'sine',
            attack: 0.01,
            duration: 0.075,
            gain: 0.13 * vol,
          }),
        );
        return 0.3;
      case 'think':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(0, 1),
          type: 'sine',
          attack: 0.02,
          duration: 0.18,
          gain: 0.12 * vol,
        });
        envNote(ctx, dest, {
          when: t0 + 0.16,
          freq: hz(2, 1),
          type: 'sine',
          attack: 0.02,
          duration: 0.24,
          gain: 0.12 * vol,
        });
        return 0.44;
      case 'hint':
        [1, 3, 5].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi + 12, pent, d) + semiShift, {
            when: t0 + i * 0.065,
            vel: 0.6 * vol,
            duration: 0.28,
          }),
        );
        return 0.45;
      case 'surprised':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(0, 1),
          freqEnd: hz(4, 1),
          type: 'sine',
          attack: 0.01,
          duration: 0.16,
          gain: 0.16 * vol,
        });
        return 0.19;
      case 'confused':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(2, 1),
          freqEnd: hz(1, 1),
          type: 'triangle',
          attack: 0.015,
          duration: 0.26,
          gain: 0.14 * vol,
          lp: 2400,
        });
        return 0.3;
      case 'happy':
        [1, 3].forEach((d, i) =>
          envNote(ctx, dest, {
            when: t0 + i * 0.095,
            freq: hz(d, 1),
            type: 'sine',
            attack: 0.01,
            duration: 0.14,
            gain: 0.15 * vol,
          }),
        );
        return 0.28;
      case 'cheer':
        [0, 2, 4].forEach((d, i) =>
          playMelodicVoice(ctx, dest, 'celesta', pentMidi(rootMidi + 12, pent, d) + semiShift, {
            when: t0 + i * 0.075,
            vel: 0.7 * vol,
            duration: 0.35,
          }),
        );
        return 0.52;
      case 'wrong':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(2, 1),
          freqEnd: hz(0, 1),
          type: 'sine',
          attack: 0.015,
          duration: 0.22,
          gain: 0.13 * vol,
        });
        return 0.25;
      case 'alert':
        [0, 0.11].forEach((dt) =>
          envNote(ctx, dest, {
            when: t0 + dt,
            freq: hz(4, 1),
            type: 'triangle',
            attack: 0.008,
            duration: 0.075,
            gain: 0.16 * vol,
          }),
        );
        return 0.22;
      case 'attack':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(0, 1),
          freqEnd: hz(4, 1) * 1.15,
          type: 'triangle',
          attack: 0.008,
          duration: 0.15,
          gain: 0.16 * vol,
          lp: 3000,
        });
        return 0.18;
      case 'hurt':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(1, 0),
          freqEnd: hz(0, 0) * 0.8,
          type: 'triangle',
          attack: 0.01,
          duration: 0.15,
          gain: 0.16 * vol,
          lp: 1400,
        });
        return 0.18;
      case 'angry':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(1, -1),
          freqEnd: Math.max(82, hz(0, -1) * 0.78),
          type: 'sawtooth',
          attack: 0.015,
          duration: 0.26,
          gain: 0.14 * vol,
          lp: 1100,
        });
        return 0.28;
      case 'sad':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(2, 0),
          freqEnd: hz(0, 0),
          type: 'sine',
          attack: 0.03,
          duration: 0.42,
          gain: 0.12 * vol,
        });
        return 0.45;
      case 'sleep':
        envNote(ctx, dest, {
          when: t0,
          freq: hz(0, 0),
          type: 'sine',
          attack: 0.12,
          duration: 0.55,
          gain: 0.09 * vol,
        });
        return 0.6;
      default:
        return 0;
    }
  }

  // ---- Mixer check test-tone / pink-noise generator (not a drum) ----
  function startTestGenerator(ctx, dest, mode, opts) {
    const o = opts || {};
    const t0 = ctx.currentTime;
    const g = ctx.createGain();
    const targetGain =
      mode === 'noise'
        ? o.gain != null
          ? o.gain
          : CONFIG.testNoiseGain
        : o.gain != null
          ? o.gain
          : CONFIG.testToneGain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(targetGain, t0 + 0.03);
    g.connect(dest);

    let srcNode = null;
    if (
      mode === 'noise' &&
      typeof ctx.createBuffer === 'function' &&
      typeof ctx.createBufferSource === 'function'
    ) {
      const sr = ctx.sampleRate || 48000;
      const len = sr * 2;
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      // Paul Kellet pink-noise filter approximation (warm, phone-safe)
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      let seed = 1337;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        ch[i] = Math.max(
          -0.95,
          Math.min(0.95, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09),
        );
        b6 = white * 0.115926;
      }
      const bs = ctx.createBufferSource();
      bs.buffer = buf;
      bs.loop = true;
      const hp = safeFilter(ctx, 'highpass', 90, 0.7);
      if (hp) {
        bs.connect(hp);
        hp.connect(g);
      } else {
        bs.connect(g);
      }
      bs.start(t0);
      srcNode = bs;
    } else {
      const osc = ctx.createOscillator();
      osc.type = mode === 'chord' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(o.freq || CONFIG.testToneFreqHz, t0);
      osc.connect(g);
      osc.start(t0);
      srcNode = osc;
    }

    let stopped = false;
    return {
      stop(fadeSec) {
        if (stopped) return;
        stopped = true;
        const fade = Math.max(0.02, fadeSec || 0.03);
        const now = ctx.currentTime;
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(Math.max(0.0001, g.gain.value || targetGain), now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + fade);
          srcNode.stop(now + fade + 0.02);
        } catch (_e) {}
      },
    };
  }

  const MathgicSynthVoices = {
    CONFIG,
    THETA_STATES,
    midiToHz,
    pentMidi,
    playMelodicVoice,
    playSfxRecipe,
    startSynthLoop,
    playThetaChirp,
    startTestGenerator,
  };

  root.MathgicSynthVoices = MathgicSynthVoices;
  if (typeof module !== 'undefined' && module.exports) module.exports = MathgicSynthVoices;
})(typeof window !== 'undefined' ? window : globalThis);
