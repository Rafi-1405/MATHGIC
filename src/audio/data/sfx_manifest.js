// audio/data/sfx_manifest.js
// Complete Mathgic SFX, Ambience, and Jingle Manifest (Spec v1.1 Sections 5.10 & 7)
// All file paths are relative to audio/, lowercase snake_case, no leading slash, no extension.
// Phase 1 marks sample-backed entries as placeholder:true until Phase 2 sourcing completes.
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
      placeholder: true,
    }),
    ui_click: e('ui', 'ui', 'S', 1, {
      gain: 0.7,
      files: rr('sfx/ui_click', 3),
      synth: 'ui_click',
      placeholder: true,
    }),
    ui_back: e('ui', 'ui', 'S', 1, {
      gain: 0.65,
      files: ['sfx/ui_back_01'],
      synth: 'ui_back',
      placeholder: true,
    }),
    ui_open: e('ui', 'ui', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/ui_open_01'],
      synth: 'ui_open',
      placeholder: true,
    }),
    ui_close: e('ui', 'ui', 'S/R', 1, {
      gain: 0.6,
      files: ['sfx/ui_close_01'],
      synth: 'ui_close',
      placeholder: true,
    }),
    ui_tab: e('ui', 'ui', 'R', 1, {
      gain: 0.6,
      pitched: true,
      files: ['sfx/ui_tab_01'],
      synth: 'ui_tab',
      placeholder: true,
    }),
    ui_toggle_on: e('ui', 'ui', 'Y', 1, { gain: 0.6, synth: 'ui_toggle_on' }),
    ui_toggle_off: e('ui', 'ui', 'Y', 1, { gain: 0.55, synth: 'ui_toggle_off' }),
    ui_slider_tick: e('ui', 'ui', 'Y', 0, { gain: 0.35, pitched: true, synth: 'ui_slider_tick' }),
    ui_error: e('ui', 'ui', 'S', 1, {
      gain: 0.7,
      files: ['sfx/ui_error_01'],
      synth: 'ui_error',
      placeholder: true,
    }),
    compass_tick: e('ui', 'ui', 'S/Y', 0, {
      gain: 0.5,
      files: rr('sfx/compass_tick', 3),
      synth: 'compass_tick',
      placeholder: true,
    }),
    compass_select: e('ui', 'ui', 'S', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/compass_select_01'],
      synth: 'compass_select',
      placeholder: true,
    }),
    compass_open: e('ui', 'ui', 'S/R', 1, {
      gain: 0.7,
      files: ['sfx/compass_open_01'],
      synth: 'compass_open',
      placeholder: true,
    }),

    // ---- 7.2 World / progression [sfx] ----
    step_grass: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_grass', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: true,
    }),
    step_sand: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_sand', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: true,
    }),
    step_snow: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_snow', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: true,
    }),
    step_stone: e('sfx', 'world', 'S', 0, {
      gain: 0.25,
      files: rr('sfx/world_step_stone', 4),
      send: { room: 0.15, hall: 0 },
      placeholder: true,
    }),
    player_dash: e('sfx', 'world', 'S', 1, {
      gain: 0.7,
      files: ['sfx/world_player_dash_01'],
      synth: 'player_dash',
      placeholder: true,
    }),
    dialogue_open: e('sfx', 'world', 'S', 1, {
      gain: 0.65,
      files: ['sfx/world_dialogue_open_01'],
      synth: 'dialogue_open',
      placeholder: true,
    }),
    art_discover: e('sfx', 'world', 'S/Y', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/world_art_discover_01'],
      synth: 'art_discover',
      send: { room: 0.1, hall: 0.25 },
      placeholder: true,
    }),
    pickup_serpihan: e('sfx', 'world', 'S/Y', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/prog_pickup_serpihan_01'],
      synth: 'pickup_serpihan',
      placeholder: true,
    }),
    pickup_mcoin: e('sfx', 'world', 'S', 1, {
      gain: 0.7,
      pitched: true,
      files: ['sfx/prog_pickup_mcoin_01'],
      synth: 'pickup_mcoin',
      placeholder: true,
    }),
    mcoin_gain: e('sfx', 'world', 'S', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/prog_mcoin_gain_01'],
      synth: 'mcoin_gain',
      placeholder: true,
    }),
    gate_unlock: e('sfx', 'world', 'S', 2, {
      gain: 0.85,
      files: ['sfx/prog_gate_unlock_01'],
      synth: 'gate_unlock',
      send: { room: 0.15, hall: 0.15 },
      placeholder: true,
    }),
    pillar_charge: e('sfx', 'world', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      synth: 'pillar_charge',
      send: { room: 0, hall: 0.25 },
    }),
    vitality_up: e('sfx', 'world', 'Y', 1, {
      gain: 0.65,
      pitched: true,
      synth: 'vitality_up',
      send: { room: 0, hall: 0.25 },
    }),
    vitality_down: e('sfx', 'world', 'Y', 1, {
      gain: 0.6,
      pitched: true,
      synth: 'vitality_down',
      send: { room: 0, hall: 0.2 },
    }),
    leaf_grow: e('sfx', 'world', 'S', 0, {
      gain: 0.3,
      loop: true,
      files: ['sfx/world_leaf_grow_01'],
      synth: 'leaf_grow',
      placeholder: true,
    }),
    golden_spiral_whoosh: e('sfx', 'world', 'S/R', 2, {
      gain: 0.75,
      files: ['sfx/prog_golden_spiral_01'],
      synth: 'golden_spiral_whoosh',
      send: { room: 0.1, hall: 0.25 },
      placeholder: true,
    }),
    points_bank: e('sfx', 'world', 'Y', 1, { gain: 0.55, pitched: true, synth: 'points_bank' }),

    // ---- 7.3 Dungeon objects [sfx] ----
    chest_hold: e('sfx', 'dungeon', 'S/R', 1, {
      gain: 0.5,
      loop: true,
      files: ['sfx/dg_chest_hold_01'],
      synth: 'chest_hold',
      placeholder: true,
    }),
    chest_open: e('sfx', 'dungeon', 'S', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/dg_chest_open_01'],
      synth: 'chest_open',
      placeholder: true,
    }),
    exit_hold: e('sfx', 'dungeon', 'Y', 2, {
      gain: 0.55,
      loop: true,
      pitched: true,
      synth: 'exit_hold',
      send: { room: 0.1, hall: 0.2 },
    }),
    trap_trigger: e('sfx', 'dungeon', 'S', 2, {
      gain: 0.8,
      files: ['sfx/dg_trap_trigger_01'],
      synth: 'trap_trigger',
      placeholder: true,
    }),
    pickup_heal: e('sfx', 'dungeon', 'S', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/dg_pickup_heal_01'],
      synth: 'pickup_heal',
      placeholder: true,
    }),
    room_discover: e('sfx', 'dungeon', 'Y/S', 1, {
      gain: 0.65,
      pitched: true,
      files: ['sfx/dg_room_discover_01'],
      synth: 'room_discover',
      send: { room: 0.15, hall: 0.15 },
      placeholder: true,
    }),

    // ---- 7.4 Combat [sfx] ----
    enemy_alert: e('sfx', 'combat', 'Y', 2, { gain: 0.65, pitched: true, synth: 'enemy_alert' }),
    encounter_lock: e('sfx', 'combat', 'S/R', 3, {
      gain: 0.9,
      files: ['sfx/combat_encounter_lock_01'],
      synth: 'encounter_lock',
      send: { room: 0.15, hall: 0.1 },
      placeholder: true,
    }),
    encounter_add: e('sfx', 'combat', 'R', 2, {
      gain: 0.7,
      files: ['sfx/combat_encounter_add_01'],
      synth: 'encounter_add',
      placeholder: true,
    }),
    encounter_clear: e('sfx', 'combat', 'R', 2, {
      gain: 0.75,
      pitched: true,
      files: ['sfx/combat_encounter_clear_01'],
      synth: 'encounter_clear',
      placeholder: true,
    }),
    attack_cast: e('sfx', 'combat', 'S/R', 2, {
      gain: 0.75,
      pitched: true,
      files: rr('sfx/combat_attack_cast', 3),
      synth: 'attack_cast',
      placeholder: true,
    }),
    hit_light: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: rr('sfx/combat_hit_light', 3),
      synth: 'hit_light',
      placeholder: true,
    }),
    hit_heavy: e('sfx', 'combat', 'S', 2, {
      gain: 0.9,
      files: rr('sfx/combat_hit_heavy', 3),
      synth: 'hit_heavy',
      placeholder: true,
    }),
    death_grunt: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: ['sfx/combat_death_grunt_01'],
      synth: 'death_grunt',
      placeholder: true,
    }),
    death_cepat: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_death_cepat_01'],
      synth: 'death_cepat',
      placeholder: true,
    }),
    death_brute: e('sfx', 'combat', 'S', 2, {
      gain: 0.9,
      files: ['sfx/combat_death_brute_01'],
      synth: 'death_brute',
      placeholder: true,
    }),
    death_caster: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: ['sfx/combat_death_caster_01'],
      synth: 'death_caster',
      placeholder: true,
    }),
    brute_enrage: e('sfx', 'combat', 'S/R', 3, {
      gain: 0.9,
      files: ['sfx/combat_brute_enrage_01'],
      synth: 'brute_enrage',
      placeholder: true,
    }),
    brute_slam: e('sfx', 'combat', 'S', 2, {
      gain: 0.85,
      files: ['sfx/combat_brute_slam_01'],
      synth: 'brute_slam',
      placeholder: true,
    }),
    cepat_charge: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_cepat_charge_01'],
      synth: 'cepat_charge',
      placeholder: true,
    }),
    cepat_slash: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_cepat_slash_01'],
      synth: 'cepat_slash',
      placeholder: true,
    }),
    grunt_strike: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_grunt_strike_01'],
      synth: 'grunt_strike',
      placeholder: true,
    }),
    caster_accel: e('sfx', 'combat', 'Y/R', 2, {
      gain: 0.75,
      pitched: true,
      synth: 'caster_accel',
    }),
    caster_proj: e('sfx', 'combat', 'Y', 2, { gain: 0.7, pitched: true, synth: 'caster_proj' }),
    player_hurt: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: rr('sfx/combat_player_hurt', 3),
      synth: 'player_hurt',
      placeholder: true,
    }),
    player_block: e('sfx', 'combat', 'S', 2, {
      gain: 0.75,
      files: ['sfx/combat_player_block_01'],
      synth: 'player_block',
      placeholder: true,
    }),
    low_hp_heartbeat: e('sfx', 'combat', 'S', 2, {
      gain: 0.7,
      loop: true,
      files: ['sfx/combat_heartbeat_01'],
      synth: 'low_hp_heartbeat',
      placeholder: true,
    }),
    flee: e('sfx', 'combat', 'S', 2, {
      gain: 0.8,
      files: ['sfx/combat_flee_01'],
      synth: 'flee',
      placeholder: true,
    }),

    // ---- 7.5 Quiz / math [ui] ----
    question_in: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_question_in_01'],
      synth: 'question_in',
      placeholder: true,
    }),
    calc_key: e('ui', 'quiz', 'S', 1, {
      gain: 0.55,
      files: rr('sfx/quiz_calc_key', 4),
      synth: 'calc_key',
      placeholder: true,
    }),
    calc_clear: e('ui', 'quiz', 'S', 1, {
      gain: 0.6,
      files: ['sfx/quiz_calc_clear_01'],
      synth: 'calc_clear',
      placeholder: true,
    }),
    calc_back: e('ui', 'quiz', 'S', 1, {
      gain: 0.55,
      files: ['sfx/quiz_calc_back_01'],
      synth: 'calc_back',
      placeholder: true,
    }),
    calc_submit: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_calc_submit_01'],
      synth: 'calc_submit',
      placeholder: true,
    }),
    choice_pick: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_choice_pick_01'],
      synth: 'choice_pick',
      placeholder: true,
    }),
    answer_correct: e('ui', 'quiz', 'Y/S', 2, {
      gain: 0.8,
      pitched: true,
      synth: 'answer_correct',
    }),
    answer_wrong: e('ui', 'quiz', 'Y', 2, { gain: 0.75, pitched: true, synth: 'answer_wrong' }),
    streak_break: e('ui', 'quiz', 'Y', 1, { gain: 0.65, pitched: true, synth: 'streak_break' }),
    input_locked: e('ui', 'quiz', 'S', 1, {
      gain: 0.55,
      files: ['sfx/quiz_input_locked_01'],
      synth: 'input_locked',
      placeholder: true,
    }),
    hint_used: e('ui', 'quiz', 'Y', 1, { gain: 0.7, pitched: true, synth: 'hint_used' }),
    kodeks_forfeit: e('ui', 'quiz', 'S/R', 2, {
      gain: 0.7,
      files: ['sfx/quiz_kodeks_forfeit_01'],
      synth: 'kodeks_forfeit',
      placeholder: true,
    }),
    timer_tick: e('ui', 'quiz', 'S', 1, {
      gain: 0.65,
      files: ['sfx/quiz_timer_tick_01'],
      synth: 'timer_tick',
      placeholder: true,
    }),
    timer_urgent: e('ui', 'quiz', 'S', 2, {
      gain: 0.75,
      files: ['sfx/quiz_timer_urgent_01'],
      synth: 'timer_urgent',
      placeholder: true,
    }),
    answer_reveal: e('ui', 'quiz', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/quiz_answer_reveal_01'],
      synth: 'answer_reveal',
      placeholder: true,
    }),
    step_reveal: e('ui', 'quiz', 'Y', 1, { gain: 0.55, pitched: true, synth: 'step_reveal' }),

    // ---- 7.6 Scholar Puzzles [ui] ----
    pz_snap: e('ui', 'puzzle', 'Y', 1, { gain: 0.5, pitched: true, synth: 'pz_snap' }),

    // ---- 7.8 Wardrobe & Daily Login [ui] ----
    ui_purchase: e('ui', 'wardrobe', 'S', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/ui_purchase_01'],
      synth: 'ui_purchase',
      placeholder: true,
    }),
    ui_equip: e('ui', 'wardrobe', 'S', 1, {
      gain: 0.7,
      files: ['sfx/ui_equip_01'],
      synth: 'ui_equip',
      placeholder: true,
    }),
    ui_toggle_gender: e('ui', 'wardrobe', 'S', 1, {
      gain: 0.65,
      files: ['sfx/ui_toggle_gender_01'],
      synth: 'ui_toggle_gender',
      placeholder: true,
    }),
    daily_claim: e('ui', 'wardrobe', 'S/Y', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/ui_daily_claim_01'],
      synth: 'daily_claim',
      placeholder: true,
    }),

    // ---- 7.9 Achievements [ui] ----
    ach_unlock: e('ui', 'achievement', 'Y', 2, { gain: 0.8, pitched: true, synth: 'ach_unlock' }),
    ach_claim: e('ui', 'achievement', 'S', 2, {
      gain: 0.8,
      pitched: true,
      files: ['sfx/ui_ach_claim_01'],
      synth: 'ach_claim',
      placeholder: true,
    }),

    // ---- 7.10 Ambience [amb] ----
    amb_title: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_title'],
      placeholder: true,
    }),
    amb_peta: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_peta'],
      placeholder: true,
    }),
    amb_lembah: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_lembah'],
      placeholder: true,
    }),
    amb_ngarai: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_ngarai'],
      placeholder: true,
    }),
    amb_gletser: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_gletser'],
      placeholder: true,
    }),
    amb_labyrinth: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_labyrinth'],
      placeholder: true,
    }),
    amb_menara: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_menara'],
      placeholder: true,
    }),
    amb_hub: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_hub'],
      placeholder: true,
    }),
    amb_dungeon: e('amb', 'ambience', 'S', 0, {
      gain: 0.8,
      loop: true,
      files: ['amb/amb_dungeon'],
      placeholder: true,
    }),
    amb_review: e('amb', 'ambience', 'S', 0, {
      gain: 0.65,
      loop: true,
      files: ['amb/amb_review'],
      placeholder: true,
    }),

    // ---- 7.11 Cutscene SFX [sfx] ----
    cs_tap: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.7,
      files: ['sfx/cs_tap_01'],
      synth: 'cs_tap',
      placeholder: true,
    }),
    cs_chime: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.75,
      pitched: true,
      synth: 'cs_chime',
      send: { room: 0, hall: 0.25 },
    }),
    cs_crystal_crack: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.85,
      files: rr('sfx/cs_crystal_crack', 3),
      synth: 'cs_crystal_crack',
      placeholder: true,
    }),
    cs_whoosh_l: e('sfx', 'cutscene', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/cs_whoosh_l_01'],
      synth: 'cs_whoosh',
      placeholder: true,
    }),
    cs_whoosh_r: e('sfx', 'cutscene', 'S/R', 1, {
      gain: 0.65,
      files: ['sfx/cs_whoosh_r_01'],
      synth: 'cs_whoosh',
      placeholder: true,
    }),
    cs_rumble: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.8,
      files: ['sfx/cs_rumble_01'],
      synth: 'cs_rumble',
      placeholder: true,
    }),
    cs_impact: e('sfx', 'cutscene', 'S', 3, {
      gain: 0.9,
      files: ['sfx/cs_impact_01'],
      synth: 'cs_impact',
      send: { room: 0.15, hall: 0.2 },
      placeholder: true,
    }),
    cs_thunder: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.85,
      files: rr('sfx/cs_thunder', 3),
      synth: 'cs_rumble',
      placeholder: true,
    }),
    cs_rain: e('sfx', 'cutscene', 'S', 1, {
      gain: 0.55,
      loop: true,
      files: ['sfx/cs_rain_01'],
      placeholder: true,
    }),
    cs_shimmer: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.75,
      pitched: true,
      synth: 'cs_shimmer',
      send: { room: 0, hall: 0.25 },
    }),
    cs_text_tick: e('ui', 'cutscene', 'Y', 0, { gain: 0.15, synth: 'cs_text_tick' }),
    cs_wind: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.5,
      loop: true,
      files: ['sfx/cs_wind_01'],
      placeholder: true,
    }),
    cs_waves: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.55,
      loop: true,
      files: ['sfx/cs_waves_01'],
      placeholder: true,
    }),
    cs_heartbeat: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.75,
      files: ['sfx/cs_heartbeat_01'],
      synth: 'low_hp_heartbeat',
      placeholder: true,
    }),
    cs_page: e('sfx', 'cutscene', 'S', 1, {
      gain: 0.65,
      files: ['sfx/cs_page_01'],
      synth: 'ui_open',
      placeholder: true,
    }),
    cs_staff_charge: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      synth: 'pillar_charge',
    }),
    cs_formula_ping: e('sfx', 'cutscene', 'Y', 1, { gain: 0.65, pitched: true, synth: 'cs_chime' }),
    cs_lock: e('sfx', 'cutscene', 'S', 2, {
      gain: 0.8,
      files: ['sfx/cs_lock_01'],
      synth: 'cs_lock',
      placeholder: true,
    }),
    cs_monolith_ignite: e('sfx', 'cutscene', 'S/Y', 2, {
      gain: 0.85,
      pitched: true,
      files: ['sfx/cs_monolith_ignite_01'],
      synth: 'cs_monolith_ignite',
      send: { room: 0.1, hall: 0.25 },
      placeholder: true,
    }),
    cs_torch: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.45,
      loop: true,
      files: ['sfx/cs_torch_01'],
      placeholder: true,
    }),
    cs_scrub: e('sfx', 'cutscene', 'S', 1, {
      gain: 0.5,
      loop: true,
      files: ['sfx/cs_scrub_01'],
      placeholder: true,
    }),
    cs_stone_reveal: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.7,
      pitched: true,
      synth: 'art_discover',
    }),
    cs_water_glide: e('sfx', 'cutscene', 'S', 0, {
      gain: 0.45,
      loop: true,
      files: ['sfx/cs_water_glide_01'],
      placeholder: true,
    }),
    cs_spiral_pull: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      synth: 'pillar_charge',
    }),
    cs_title_hit: e('sfx', 'cutscene', 'S/Y', 3, {
      gain: 0.9,
      pitched: true,
      files: ['sfx/cs_title_hit_01'],
      synth: 'cs_title_hit',
      send: { room: 0.1, hall: 0.3 },
      placeholder: true,
    }),
    cs_resonance: e('sfx', 'cutscene', 'Y', 2, {
      gain: 0.6,
      loop: true,
      pitched: true,
      synth: 'pillar_charge',
    }),

    // ---- 5.10 Jingles / Stingers [sfx] (prio 3, duckMusic:true) ----
    jingle_run_start: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      synth: 'jingle_run_start',
      send: { room: 0.1, hall: 0.2 },
    }),
    jingle_tier_clear: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.9,
      pitched: true,
      synth: 'jingle_tier_clear',
      send: { room: 0.1, hall: 0.25 },
    }),
    jingle_extraction: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      synth: 'jingle_extraction',
      send: { room: 0.1, hall: 0.2 },
    }),
    jingle_death: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      synth: 'jingle_death',
      send: { room: 0.1, hall: 0.3 },
    }),
    jingle_abandon: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.8,
      pitched: true,
      synth: 'jingle_abandon',
      send: { room: 0.1, hall: 0.15 },
    }),
    jingle_pillar_restored: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.9,
      pitched: true,
      synth: 'jingle_pillar_restored',
      send: { room: 0.1, hall: 0.3 },
    }),
    jingle_kodeks: e('sfx', 'jingle', 'Y/S', 3, {
      gain: 0.85,
      pitched: true,
      synth: 'jingle_kodeks',
      send: { room: 0.1, hall: 0.2 },
    }),
    jingle_flee: e('sfx', 'jingle', 'Y/S', 3, { gain: 0.8, pitched: true, synth: 'jingle_flee' }),
  };

  root.MATHGIC_SFX_MANIFEST = {
    version: '1.0.0',
    entries: entries,
  };
})(typeof window !== 'undefined' ? window : globalThis);
