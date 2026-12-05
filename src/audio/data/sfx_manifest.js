// audio/data/sfx_manifest.js
// Complete Mathgic SFX, Ambience, and Jingle Manifest (Spec v1.1 Sections 5.10 & 7)
// All file paths are relative to audio/, lowercase snake_case, no leading slash, no extension.
// Phase 2 SoundCraft overhaul: all 125 entries backed by lossless SoundCraft .flac assets (+ synth file:// fallback).
(function (root) {
  'use strict';

  function e(bus, category, src, prio, opts) {
    return Object.assign(
      {
        bus: bus,
        category: category,
        src: src,
        prio: prio,
        gain: 1.0,
        loop: false,
        pitched: false,
        files: [],
        synth: null,
        send: null,
        placeholder: false,
      },
      opts || {},
    );
  }

  function rr(prefix, count) {
    const out = [];
    for (let i = 1; i <= count; i++) {
      out.push(prefix + '_' + String(i).padStart(2, '0'));
    }
    return out;
  }

  const entries = {
    // ---- 7.1 UI [ui] ----
    ui_hover: e('ui', 'ui', 'S', 0, {
      gain: 0.35,
      files: ['sfx/ui_hover_01'],
      synth: 'ui_hover',
      placeholder: false,
    }),
    ui_click: e('ui', 'ui', 'S', 1, {
      gain: 0.7,
      files: rr('sfx/ui_click', 3),
      synth: 'ui_click',
      placeholder: false,
    }),
    ui_back: e('ui', 'ui', 'S', 1, {
      gain: 0.65,
      files: ['sfx/ui_back_01'],
      synth: 'ui_back',
      placeholder: false,
    }),
    ui_open: e('ui', 'ui', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/ui_open_01'],
      synth: 'ui_open',
      placeholder: false,
    }),
    ui_close: e('ui', 'ui', 'S/R', 1, {
      gain: 0.6,
      files: ['sfx/ui_close_01'],
      synth: 'ui_close',
      placeholder: false,
    }),
    ui_tab: e('ui', 'ui', 'R', 1, {
      gain: 0.6,
      pitched: true,
      files: ['sfx/ui_tab_01'],
      synth: 'ui_tab',
      placeholder: false,
    }),
    ui_toggle_on: e('ui', 'ui', 'Y', 1, { gain: 0.6, files: ['sfx/ui_toggle_on_01'], synth: 'ui_toggle_on' }),
    ui_toggle_off: e('ui', 'ui', 'Y', 1, { gain: 0.55, files: ['sfx/ui_toggle_off_01'], synth: 'ui_toggle_off' }),
    ui_slider_tick: e('ui', 'ui', 'Y', 0, { gain: 0.35, pitched: true, files: ['sfx/ui_slider_tick_01'], synth: 'ui_slider_tick' }),
    ui_error: e('ui', 'ui', 'S', 1, {
      gain: 0.7,
      files: ['sfx/ui_error_01'],
      synth: 'ui_error',
      placeholder: false,
    }),
    compass_tick: e('ui', 'ui', 'S/Y', 0, {
      gain: 0.5,
      files: rr('sfx/compass_tick', 3),
      synth: 'compass_tick',
      placeholder: false,
    }),
    compass_select: e('ui', 'ui', 'S', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/compass_select_01'],
      synth: 'compass_select',
      placeholder: false,
    }),
    compass_open: e('ui', 'ui', 'S/R', 1, {
      gain: 0.7,
      files: ['sfx/compass_open_01'],
      synth: 'compass_open',
      placeholder: false,
    }),

    // ---- 7.2 World / progression [sfx] ----
    step_grass: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_grass', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: false,
    }),
    step_sand: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_sand', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: false,
    }),
    step_snow: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_snow', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: false,
    }),
    step_stone: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_stone', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: false,
    }),
    player_dash: e('sfx', 'world', 'S', 1, {
      gain: 0.7,
      files: ['sfx/world_player_dash_01'],
      synth: 'player_dash',
      placeholder: false,
    }),
    dialogue_open: e('sfx', 'world', 'S', 1, {
      gain: 0.65,
      files: ['sfx/world_dialogue_open_01'],
      synth: 'dialogue_open',
      placeholder: false,
    }),
    art_discover: e('sfx', 'world', 'S/Y', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/world_art_discover_01'],
      synth: 'art_discover',
      send: { room: 0.1, hall: 0.25 },
      placeholder: false,
    }),
    pickup_serpihan: e('sfx', 'world', 'S/Y', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/prog_pickup_serpihan_01'],
      synth: 'pickup_serpihan',
      placeholder: false,
    }),
    pickup_mcoin: e('sfx', 'world', 'S', 1, {
      gain: 0.7,
      pitched: true,
      files: ['sfx/prog_pickup_mcoin_01'],
      synth: 'pickup_mcoin',
      placeholder: false,
    }),
    mcoin_gain: e('sfx', 'world', 'S', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/prog_mcoin_gain_01'],
      synth: 'mcoin_gain',
      placeholder: false,
    }),
    gate_unlock: e('sfx', 'world', 'S', 2, {
      gain: 0.85,
      files: ['sfx/prog_gate_unlock_01'],
      synth: 'gate_unlock',
      send: { room: 0.15, hall: 0.15 },
      placeholder: false,
    }),
    pillar_charge: e('sfx', 'world', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      files: ['sfx/prog_pillar_charge_01'], synth: 'pillar_charge',
      send: { room: 0, hall: 0.25 },
    }),
    vitality_up: e('sfx', 'world', 'Y', 1, {
      gain: 0.65,
      pitched: true,
      files: ['sfx/prog_vitality_up_01'], synth: 'vitality_up',
      send: { room: 0, hall: 0.25 },
    }),
    vitality_down: e('sfx', 'world', 'Y', 1, {
      gain: 0.6,
      pitched: true,
      files: ['sfx/prog_vitality_down_01'], synth: 'vitality_down',
      send: { room: 0, hall: 0.2 },
    }),
    leaf_grow: e('sfx', 'world', 'S', 0, {
      gain: 0.3,
      loop: true,
      files: ['sfx/world_leaf_grow_01'],
      synth: 'leaf_grow',
      placeholder: false,
    }),
    golden_spiral_whoosh: e('sfx', 'world', 'S/R', 2, {
      gain: 0.75,
      files: ['sfx/prog_golden_spiral_01'],
      synth: 'golden_spiral_whoosh',
      send: { room: 0.1, hall: 0.25 },
      placeholder: false,
    }),
    points_bank: e('sfx', 'world', 'Y', 1, { gain: 0.55, pitched: true, files: ['sfx/prog_points_bank_01'], synth: 'points_bank' }),

    // ---- 7.3 Dungeon objects [sfx] ----
    chest_hold: e('sfx', 'dungeon', 'S/R', 1, {
      gain: 0.5,
      loop: true,
      files: ['sfx/dg_chest_hold_01'],
      synth: 'chest_hold',
      placeholder: false,
    }),
    chest_open: e('sfx', 'dungeon', 'S', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/dg_chest_open_01'],
      synth: 'chest_open',
      placeholder: false,
    }),
    exit_hold: e('sfx', 'dungeon', 'Y', 2, {
      gain: 0.55,
      loop: true,
      pitched: true,
      files: ['sfx/dg_exit_hold_01'], synth: 'exit_hold',
      send: { room: 0.1, hall: 0.2 },
    }),
    trap_trigger: e('sfx', 'dungeon', 'S', 2, {
      gain: 0.8,
      files: ['sfx/dg_trap_trigger_01'],
      synth: 'trap_trigger',
      placeholder: false,
    }),
    pickup_heal: e('sfx', 'dungeon', 'S', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/dg_pickup_heal_01'],
      synth: 'pickup_heal',
      placeholder: false,
    }),
    room_discover: e('sfx', 'dungeon', 'Y/S', 1, {
      gain: 0.65,
      pitched: true,
      files: ['sfx/dg_room_discover_01'],
      synth: 'room_discover',
      send: { room: 0.15, hall: 0.15 },
      placeholder: false,
    }),

    // ---- 7.4 Combat [sfx] ----
    enemy_alert: e('sfx', 'combat', 'Y', 2, { gain: 0.65, pitched: true, files: ['sfx/combat_enemy_alert_01'], synth: 'enemy_alert' }),
    encounter_lock: e('sfx', 'combat', 'S/R', 3, {
      gain: 0.9,
      files: ['sfx/combat_encounter_lock_01'],
      synth: 'encounter_lock',
      send: { room: 0.15, hall: 0.1 },
      placeholder: false,
    }),
    encounter_add: e('sfx', 'combat', 'R', 2, {
      gain: 0.7,
      files: ['sfx/combat_encounter_add_01'],
      synth: 'encounter_add',
      placeholder: false,
    }),
    encounter_clear: e('sfx', 'combat', 'R', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/combat_encounter_clear_01'],
      synth: 'encounter_clear',
      placeholder: false,
    }),
    attack_cast: e('sfx', 'combat', 'S/R', 2, {
      gain: 0.75,
      pitched: true,
      files: rr('sfx/combat_attack_cast', 3),
      synth: 'attack_cast',
      placeholder: false,
    }),
    hit_light: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: rr('sfx/combat_hit_light', 3),
      synth: 'hit_light',
      placeholder: false,
    }),
    hit_heavy: e('sfx', 'combat', 'S', 2, {
      gain: 0.9,
      files: rr('sfx/combat_hit_heavy', 3),
      synth: 'hit_heavy',
      placeholder: false,
    }),
    death_grunt: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: ['sfx/combat_death_grunt_01'],
      synth: 'death_grunt',
      placeholder: false,
    }),
    death_cepat: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_death_cepat_01'],
      synth: 'death_cepat',
      placeholder: false,
    }),
    death_brute: e('sfx', 'combat', 'S', 2, {
      gain: 0.9,
      files: ['sfx/combat_death_brute_01'],
      synth: 'death_brute',
      placeholder: false,
    }),
    death_caster: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: ['sfx/combat_death_caster_01'],
      synth: 'death_caster',
      placeholder: false,
    }),
    brute_enrage: e('sfx', 'combat', 'S/R', 3, {
      gain: 0.9,
      files: ['sfx/combat_brute_enrage_01'],
      synth: 'brute_enrage',
      placeholder: false,
    }),
    brute_slam: e('sfx', 'combat', 'S', 2, {
      gain: 0.85,
      files: ['sfx/combat_brute_slam_01'],
      synth: 'brute_slam',
      placeholder: false,
    }),
    cepat_charge: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_cepat_charge_01'],
      synth: 'cepat_charge',
      placeholder: false,
    }),
    cepat_slash: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_cepat_slash_01'],
      synth: 'cepat_slash',
      placeholder: false,
    }),
    grunt_strike: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_grunt_strike_01'],
      synth: 'grunt_strike',
      placeholder: false,
    }),
    caster_accel: e('sfx', 'combat', 'Y/R', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/combat_caster_accel_01'], synth: 'caster_accel',
    }),
    caster_proj: e('sfx', 'combat', 'Y', 2, { gain: 0.7, pitched: true, files: ['sfx/combat_caster_proj_01'], synth: 'caster_proj' }),
    player_hurt: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: rr('sfx/combat_player_hurt', 3),
      synth: 'player_hurt',
      placeholder: false,
    }),
    player_block: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_player_block_01'],
      synth: 'player_block',
      placeholder: false,
    }),
    low_hp_heartbeat: e('sfx', 'combat', 'S', 2, {
      gain: 0.7,
      loop: true,
      files: ['sfx/combat_heartbeat_01'],
      synth: 'low_hp_heartbeat',
      placeholder: false,
    }),
    flee: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: ['sfx/combat_flee_01'],
      synth: 'flee',
      placeholder: false,
    }),

    // ---- 7.5 Quiz / math [ui] ----
    question_in: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_question_in_01'],
      synth: 'question_in',
      placeholder: false,
    }),
    calc_key: e('ui', 'quiz', 'S', 1, {
      gain: 0.55,
      files: rr('sfx/quiz_calc_key', 4),
      synth: 'calc_key',
      placeholder: false,
    }),
    calc_clear: e('ui', 'quiz', 'S', 1, {
      gain: 0.6,
      files: ['sfx/quiz_calc_clear_01'],
      synth: 'calc_clear',
      placeholder: false,
    }),
    calc_back: e('ui', 'quiz', 'S', 1, {
      gain: 0.55,
      files: ['sfx/quiz_calc_back_01'],
      synth: 'calc_back',
      placeholder: false,
    }),
    calc_submit: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_calc_submit_01'],
      synth: 'calc_submit',
      placeholder: false,
    }),
    choice_pick: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_choice_pick_01'],
      synth: 'choice_pick',
      placeholder: false,
    }),
    answer_correct: e('ui', 'quiz', 'Y/S', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/quiz_answer_correct_01'], synth: 'answer_correct',
    }),
    answer_wrong: e('ui', 'quiz', 'Y', 2, { gain: 0.75, pitched: true, files: ['sfx/quiz_answer_wrong_01'], synth: 'answer_wrong' }),
    streak_break: e('ui', 'quiz', 'Y', 1, { gain: 0.65, pitched: true, files: ['sfx/quiz_streak_break_01'], synth: 'streak_break' }),
    input_locked: e('ui', 'quiz', 'S', 1, {
      gain: 0.55,
      files: ['sfx/quiz_input_locked_01'],
      synth: 'input_locked',
      placeholder: false,
    }),
    hint_used: e('ui', 'quiz', 'Y', 1, { gain: 0.7, pitched: true, files: ['sfx/quiz_hint_used_01'], synth: 'hint_used' }),
    kodeks_forfeit: e('ui', 'quiz', 'S/R', 2, {
      gain: 0.7,
      files: ['sfx/quiz_kodeks_forfeit_01'],
      synth: 'kodeks_forfeit',
      placeholder: false,
    }),
    timer_tick: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_timer_tick_01'],
      synth: 'timer_tick',
      placeholder: false,
    }),
    timer_urgent: e('ui', 'quiz', 'S', 2, {
      gain: 0.75,
      files: ['sfx/quiz_timer_urgent_01'],
      synth: 'timer_urgent',
      placeholder: false,
    }),
    answer_reveal: e('ui', 'quiz', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/quiz_answer_reveal_01'],
      synth: 'answer_reveal',
      placeholder: false,
    }),
    step_reveal: e('ui', 'quiz', 'Y', 1, { gain: 0.55, pitched: true, files: ['sfx/quiz_step_reveal_01'], synth: 'step_reveal' }),

    // ---- 7.6 Scholar Puzzles [ui] ----
    pz_snap: e('ui', 'puzzle', 'Y', 1, { gain: 0.5, pitched: true, files: ['sfx/quiz_pz_snap_01'], synth: 'pz_snap' }),

    // ---- 7.8 Wardrobe & Daily Login [ui] ----
    ui_purchase: e('ui', 'wardrobe', 'S', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/ui_purchase_01'],
      synth: 'ui_purchase',
      placeholder: false,
    }),
    ui_equip: e('ui', 'wardrobe', 'S', 1, {
      gain: 0.7,
      files: ['sfx/ui_equip_01'],
      synth: 'ui_equip',
      placeholder: false,
    }),
    ui_toggle_gender: e('ui', 'wardrobe', 'S', 1, {
      gain: 0.65,
      files: ['sfx/ui_toggle_gender_01'],
      synth: 'ui_toggle_gender',
      placeholder: false,
    }),
    daily_claim: e('ui', 'wardrobe', 'S/Y', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/ui_daily_claim_01'],
      synth: 'daily_claim',
      placeholder: false,
    }),

    // ---- 7.9 Achievements [ui] ----
    ach_unlock: e('ui', 'achievement', 'Y', 2, { gain: 0.8, pitched: true, files: ['sfx/ui_ach_unlock_01'], synth: 'ach_unlock' }),
    ach_claim: e('ui', 'achievement', 'S', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/ui_ach_claim_01'],
      synth: 'ach_claim',
      placeholder: false,
    }),

    // ---- 7.10 Ambience [amb] ----
    amb_title: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_title'],
      placeholder: false,
    }),
    amb_peta: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_peta'],
      placeholder: false,
    }),
    amb_lembah: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_lembah'],
      placeholder: false,
    }),
    amb_ngarai: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_ngarai'],
      placeholder: false,
    }),
    amb_gletser: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_gletser'],
      placeholder: false,
    }),
    amb_labyrinth: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_labyrinth'],
      placeholder: false,
    }),
    amb_menara: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_menara'],
      placeholder: false,
    }),
    amb_hub: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_hub'],
      placeholder: false,
    }),
    amb_dungeon: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_dungeon'],
      placeholder: false,
    }),
    amb_review: e('amb', 'ambience', 'S', 0, {
      gain: 0.65,
      loop: true,
      files: ['amb/amb_review'],
      placeholder: false,
    }),

    // ---- 7.11 Cutscene SFX [sfx] ----
    cs_tap: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.7,
      files: ['sfx/cs_tap_01'],
      synth: 'cs_tap',
      placeholder: false,
    }),
    cs_chime: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/cs_chime_01'], synth: 'cs_chime',
      send: { room: 0, hall: 0.25 },
    }),
    cs_crystal_crack: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.85,
      files: rr('sfx/cs_crystal_crack', 3),
      synth: 'cs_crystal_crack',
      placeholder: false,
    }),
    cs_whoosh_l: e('sfx', 'cutscene', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/cs_whoosh_l_01'],
      synth: 'cs_whoosh',
      placeholder: false,
    }),
    cs_whoosh_r: e('sfx', 'cutscene', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/cs_whoosh_r_01'],
      synth: 'cs_whoosh',
      placeholder: false,
    }),
    cs_rumble: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.8,
      files: ['sfx/cs_rumble_01'],
      synth: 'cs_rumble',
      placeholder: false,
    }),
    cs_impact: e('sfx', 'cutscene', 'S', 3, {
      gain: 0.9,
      files: ['sfx/cs_impact_01'],
      synth: 'cs_impact',
      send: { room: 0.15, hall: 0.2 },
      placeholder: false,
    }),
    cs_thunder: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.85,
      files: rr('sfx/cs_thunder', 3),
      synth: 'cs_rumble',
      placeholder: false,
    }),
    cs_rain: e('sfx', 'cutscene', 'S', 1, {
      gain: 0.55,
      loop: true,
      files: ['sfx/cs_rain_01'],
      placeholder: false,
    }),
    cs_shimmer: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/cs_shimmer_01'], synth: 'cs_shimmer',
      send: { room: 0, hall: 0.25 },
    }),
    cs_text_tick: e('ui', 'cutscene', 'Y', 0, { gain: 0.15, files: ['sfx/cs_text_tick_01'], synth: 'cs_text_tick' }),
    cs_wind: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.5,
      loop: true,
      files: ['sfx/cs_wind_01'],
      placeholder: false,
    }),
    cs_waves: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.55,
      loop: true,
      files: ['sfx/cs_waves_01'],
      placeholder: false,
    }),
    cs_heartbeat: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.75,
      files: ['sfx/cs_heartbeat_01'],
      synth: 'low_hp_heartbeat',
      placeholder: false,
    }),
    cs_page: e('sfx', 'cutscene', 'S', 1, {
      gain: 0.65,
      files: ['sfx/cs_page_01'],
      synth: 'ui_open',
      placeholder: false,
    }),
    cs_staff_charge: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      files: ['sfx/cs_staff_charge_01'], synth: 'pillar_charge',
    }),
    cs_formula_ping: e('sfx', 'cutscene', 'Y', 1, { gain: 0.65, pitched: true, files: ['sfx/cs_formula_ping_01'], synth: 'cs_chime' }),
    cs_lock: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.8,
      files: ['sfx/cs_lock_01'],
      synth: 'cs_lock',
      placeholder: false,
    }),
    cs_monolith_ignite: e('sfx', 'cutscene', 'S/Y', 2, {
      gain: 0.85,
      pitched: true,
      files: ['sfx/cs_monolith_ignite_01'],
      synth: 'cs_monolith_ignite',
      send: { room: 0.1, hall: 0.25 },
      placeholder: false,
    }),
    cs_torch: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.45,
      loop: true,
      files: ['sfx/cs_torch_01'],
      placeholder: false,
    }),
    cs_scrub: e('sfx', 'cutscene', 'S', 1, {
      gain: 0.5,
      loop: true,
      files: ['sfx/cs_scrub_01'],
      placeholder: false,
    }),
    cs_stone_reveal: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.7,
      pitched: true,
      files: ['sfx/cs_stone_reveal_01'], synth: 'art_discover',
    }),
    cs_water_glide: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.45,
      loop: true,
      files: ['sfx/cs_water_glide_01'],
      placeholder: false,
    }),
    cs_spiral_pull: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      files: ['sfx/cs_spiral_pull_01'], synth: 'pillar_charge',
    }),
    cs_title_hit: e('sfx', 'cutscene', 'S/Y', 3, {
      gain: 0.9,
      pitched: true,
      files: ['sfx/cs_title_hit_01'],
      synth: 'cs_title_hit',
      send: { room: 0.1, hall: 0.3 },
      placeholder: false,
    }),
    cs_resonance: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      files: ['sfx/cs_resonance_01'], synth: 'pillar_charge',
    }),

    // ---- 5.10 Jingles / Stingers [sfx] (prio 3, duckMusic:true) ----
    jingle_run_start: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      files: ['sfx/jingle_run_start'], synth: 'jingle_run_start',
      send: { room: 0.1, hall: 0.2 },
    }),
    jingle_tier_clear: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.9,
      pitched: true,
      files: ['sfx/jingle_tier_clear'], synth: 'jingle_tier_clear',
      send: { room: 0.1, hall: 0.25 },
    }),
    jingle_extraction: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      files: ['sfx/jingle_extraction'], synth: 'jingle_extraction',
      send: { room: 0.1, hall: 0.2 },
    }),
    jingle_death: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      files: ['sfx/jingle_death'], synth: 'jingle_death',
      send: { room: 0.1, hall: 0.3 },
    }),
    jingle_abandon: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/jingle_abandon'], synth: 'jingle_abandon',
      send: { room: 0.1, hall: 0.15 },
    }),
    jingle_pillar_restored: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.9,
      pitched: true,
      files: ['sfx/jingle_pillar_restored'], synth: 'jingle_pillar_restored',
      send: { room: 0.1, hall: 0.3 },
    }),
    jingle_kodeks: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      files: ['sfx/jingle_kodeks'], synth: 'jingle_kodeks',
      send: { room: 0.1, hall: 0.2 },
    }),
    jingle_flee: e('sfx', 'jingle', 'Y/S', 3, { gain: 0.8, pitched: true, files: ['sfx/jingle_flee'], synth: 'jingle_flee' }),
  };

  root.MATHGIC_SFX_MANIFEST = {
    version: '2.0.0',
    entries: entries,
    kit: [
      'kit/crash_01',
      'kit/hat_closed_01',
      'kit/hat_closed_02',
      'kit/hat_open_01',
      'kit/kick_boom_01',
      'kit/kick_felt_01',
      'kit/kick_felt_02',
      'kit/kick_punch_01',
      'kit/kick_punch_02',
      'kit/kick_tight_01',
      'kit/ride_01',
      'kit/snare_clap_01',
      'kit/snare_fat_01',
      'kit/snare_side_01',
      'kit/snare_tight_01',
      'kit/tom_hi_01',
      'kit/tom_lo_01',
      'kit/tom_mid_01',
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
