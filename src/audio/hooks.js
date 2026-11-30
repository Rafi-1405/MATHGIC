// audio/hooks.js
// Mathgic Game-to-Audio Adapter (Spec v1.1 Section 3.12 / Rule 13)
// Game code calls ONLY AudioHooks.* (one line per event). Every hook is try/catch wrapped
// and is a safe no-op if MathgicAudio is missing, failed, or disabled (?audio=off / kill switch).
//
// Registered Hook Names:
//   Core/Screens:   onFirstGesture, onVisibilityChange, onScreen, onPillarsSync, onSettingsTest
//   Pillar/Prog:    onVitality, onPillarRestored, onGateUnlock, onModeMurniToggle
//   Dungeon/Combat: onDungeonStart, onDungeonPause, onDungeonEnd, onEnemyAlert, onEncounterLock,
//                   onEncounterClear, onBruteEnrage, onCepatCharge, onCasterAccel, onEnemyAttack,
//                   onPlayerHurt, onLowHpHeartbeat, onTimerTick, onKeypad, onChoicePick, onAnswer,
//                   onQuestionIn, onHintUsed, onKodeksForfeit, onFlee, onChestHold, onChestOpen,
//                   onTrapTrigger, onHealPickup, onExitHold, onRoomDiscover, onDash
//   World/UI/Meta:  onFootstep, onDialogueOpen, onPuzzleOpen, onPuzzleSlider, onPuzzleAnswer,
//                   onPuzzleClose, onLoreDiscover, onKodeksUnlock, onPanelOpen, onPanelClose,
//                   onTabSwitch, onOverlayOpen, onOverlayClose, onCompassOpen, onCompassTick,
//                   onCompassSelect, onCompassBack, onWardrobeBuy, onWardrobeEquip, onGenderToggle,
//                   onMCoinGain, onDailyClaim, onAchievementUnlock, onAchievementClaim,
//                   onUiClick, onUiError
//   Theta:          onThetaState
//   Cutscenes:      onCutsceneStart, onCutsceneShot, onCutsceneProgress, onCutsceneHit,
//                   onCutsceneSkip, onCutsceneEnd
(function (root) {
  'use strict';

  const loggedErrors = new Set();

  function getEngine() {
    const eng = root.MathgicAudio || (typeof globalThis !== 'undefined' && globalThis.MathgicAudio);
    if (!eng || !eng.CONFIG || eng.CONFIG.enabled === false) return null;
    return eng;
  }

  function safe(hookName, fn) {
    return function () {
      const eng = getEngine();
      if (!eng) return null;
      try {
        return fn.apply(null, [eng].concat(Array.prototype.slice.call(arguments)));
      } catch (err) {
        if (!loggedErrors.has(hookName)) {
          loggedErrors.add(hookName);
          try {
            console.warn(
              '[AudioHooks.' + hookName + '] failed:',
              err && err.message ? err.message : err,
            );
          } catch (_e) {}
        }
        return null;
      }
    };
  }

  const CONT_SUFFIX = ['x', 'xi', 'xii', 'campuran', 'puncak'];
  const BIOME_AMB = ['amb_lembah', 'amb_ngarai', 'amb_gletser', 'amb_labyrinth', 'amb_menara'];
  const SURFACE_STEP = ['step_grass', 'step_sand', 'step_snow', 'step_stone', 'step_stone'];

  const AudioHooks = {
    isEnabled() {
      return !!getEngine();
    },

    // ---- Core & Screens ----
    onFirstGesture: safe('onFirstGesture', (eng) => eng.unlock()),
    onVisibilityChange: safe('onVisibilityChange', (eng, hidden) =>
      hidden ? eng.suspend() : eng.resume(),
    ),
    onScreen: safe('onScreen', (eng, scr, ctx) => {
      const c = (ctx && ctx.continent) || 0;
      eng.sfx.stopAllLoops(0.08);
      eng.music.setFocus(false);
      if (scr === 'title') {
        eng.music.play('menu_aksara');
        eng.amb.set('amb_title');
      } else if (scr === 'map') {
        eng.music.play('peta_benua', { section: ctx && ctx.worldRestored ? 'restored' : 'A' });
        eng.amb.set('amb_peta');
      } else if (scr === 'world') {
        eng.music.play('map_' + (CONT_SUFFIX[c] || 'x'));
        eng.amb.set(BIOME_AMB[c] || 'amb_lembah');
      } else if (scr === 'pil') {
        eng.music.play('hub_yggdrasil');
        if (ctx && typeof ctx.vitality === 'number')
          eng.music.setVitality(ctx.vitality, { immediate: true });
        eng.amb.set('amb_hub');
      }
    }),
    onPillarsSync: safe('onPillarsSync', (eng, flags) => eng.music.setPillars(flags)),
    onSettingsTest: safe('onSettingsTest', (eng, id) => {
      if (id === 'jingle_tier_clear' || id === 'jingle_pillar_restored') {
        return eng.music.stinger(id, { duckMusic: true });
      }
      return eng.sfx.play(id || 'ui_click');
    }),

    // ---- Pillar Altar & Progression ----
    onVitality: safe('onVitality', (eng, v, opts) => eng.music.setVitality(v, opts)),
    onPillarRestored: safe('onPillarRestored', (eng, c, flags) => {
      eng.music.stinger('jingle_pillar_restored', { duckMusic: true });
      if (Array.isArray(flags)) eng.music.setPillars(flags);
    }),
    onGateUnlock: safe('onGateUnlock', (eng, ok) => eng.sfx.play(ok ? 'gate_unlock' : 'ui_error')),
    onModeMurniToggle: safe('onModeMurniToggle', (eng, on) =>
      eng.sfx.play(on ? 'ui_toggle_on' : 'ui_toggle_off'),
    ),

    // ---- Dungeon & Combat ----
    onDungeonStart: safe('onDungeonStart', (eng, c, tier, tempoName) => {
      eng.music.stinger('jingle_run_start', { duckMusic: true });
      eng.music.play('dun_' + (CONT_SUFFIX[c] || 'x'), { quantize: 'bar' });
      if (tempoName) eng.music.setTempoMode(String(tempoName).toLowerCase());
      eng.amb.set('amb_dungeon');
    }),
    onDungeonPause: safe('onDungeonPause', (eng, paused) => {
      if (paused) eng.music.setFocus(true, { profile: 'pause' });
      else eng.music.setFocus(false);
    }),
    onDungeonEnd: safe('onDungeonEnd', (eng, outcome) => {
      eng.sfx.stopAllLoops(0.08);
      eng.music.stop({ fade: 1.0 });
      const jingle =
        outcome === 'clear'
          ? 'jingle_tier_clear'
          : outcome === 'extract'
            ? 'jingle_extraction'
            : outcome === 'abandon'
              ? 'jingle_abandon'
              : 'jingle_death';
      eng.music.stinger(jingle, { duckMusic: true });
    }),
    onEnemyAlert: safe('onEnemyAlert', (eng, pan) => eng.sfx.play('enemy_alert', { pan })),
    onEncounterLock: safe('onEncounterLock', (eng, isFirst, c, enemyColor) => {
      eng.sfx.play(isFirst ? 'encounter_lock' : 'encounter_add');
      if (isFirst) {
        eng.music.play('battle_' + (CONT_SUFFIX[c] || 'x'), { quantize: 'beat', fade: 0.4 });
        eng.music.setFocus(true, { profile: 'battle' });
      }
      if (enemyColor) eng.music.setEnemyColor(enemyColor);
    }),
    onEncounterClear: safe('onEncounterClear', (eng, c) => {
      eng.sfx.play('encounter_clear');
      eng.music.setEnemyColor(null);
      eng.music.setFocus(false);
      eng.music.play('dun_' + (CONT_SUFFIX[c] || 'x'), { quantize: 'bar', fade: 1.5 });
    }),
    onBruteEnrage: safe('onBruteEnrage', (eng, pan) => eng.sfx.play('brute_enrage', { pan })),
    onCepatCharge: safe('onCepatCharge', (eng, pan) => eng.sfx.play('cepat_charge', { pan })),
    onCasterAccel: safe('onCasterAccel', (eng, pan) => eng.sfx.play('caster_accel', { pan })),
    onEnemyAttack: safe('onEnemyAttack', (eng, type, pan) => {
      const map = { G: 'grunt_strike', F: 'cepat_slash', B: 'brute_slam', C: 'caster_proj' };
      return eng.sfx.play(map[type] || 'grunt_strike', { pan });
    }),
    onPlayerHurt: safe('onPlayerHurt', (eng, blocked) =>
      eng.sfx.play(blocked ? 'player_block' : 'player_hurt'),
    ),
    onLowHpHeartbeat: safe('onLowHpHeartbeat', (eng, rate) =>
      eng.sfx.loop('low_hp_heartbeat', { rate: rate || 1 }),
    ),
    onTimerTick: safe('onTimerTick', (eng, urgent) =>
      eng.sfx.play(urgent ? 'timer_urgent' : 'timer_tick'),
    ),
    onKeypad: safe('onKeypad', (eng, kind) => {
      const id =
        kind === 'clear'
          ? 'calc_clear'
          : kind === 'back'
            ? 'calc_back'
            : kind === 'submit'
              ? 'calc_submit'
              : kind === 'locked'
                ? 'input_locked'
                : 'calc_key';
      return eng.sfx.play(id);
    }),
    onChoicePick: safe('onChoicePick', (eng) => eng.sfx.play('choice_pick')),
    onAnswer: safe('onAnswer', (eng, ok, streak, heavy, enemyType, killed) => {
      if (ok) {
        eng.sfx.play('attack_cast');
        eng.sfx.play('answer_correct', { streak: streak || 0 });
        eng.sfx.play(heavy ? 'hit_heavy' : 'hit_light');
        if (killed) {
          const dMap = { G: 'death_grunt', F: 'death_cepat', B: 'death_brute', C: 'death_caster' };
          eng.sfx.play(dMap[enemyType] || 'death_grunt');
        }
      } else {
        eng.sfx.play('answer_wrong');
        if ((streak || 0) >= 3) eng.sfx.play('streak_break');
      }
    }),
    onQuestionIn: safe('onQuestionIn', (eng) => eng.sfx.play('question_in')),
    onHintUsed: safe('onHintUsed', (eng) => eng.sfx.play('hint_used')),
    onKodeksForfeit: safe('onKodeksForfeit', (eng) => eng.sfx.play('kodeks_forfeit')),
    onFlee: safe('onFlee', (eng) => {
      eng.sfx.play('flee');
      eng.music.stinger('jingle_flee', { duckMusic: true });
    }),
    onChestHold: safe('onChestHold', (eng) => eng.sfx.loop('chest_hold')),
    onChestOpen: safe('onChestOpen', (eng) => eng.sfx.play('chest_open')),
    onTrapTrigger: safe('onTrapTrigger', (eng) => eng.sfx.play('trap_trigger')),
    onHealPickup: safe('onHealPickup', (eng) => eng.sfx.play('pickup_heal')),
    onExitHold: safe('onExitHold', (eng) => eng.sfx.loop('exit_hold')),
    onRoomDiscover: safe('onRoomDiscover', (eng) => eng.sfx.play('room_discover')),
    onDash: safe('onDash', (eng) => eng.sfx.play('player_dash')),

    // ---- World, Puzzles, Lore, Menus, Wardrobe, Achievements ----
    onFootstep: safe('onFootstep', (eng, c, inDungeon) => {
      if (!eng.CONFIG.footsteps.enabled) return null;
      const id = inDungeon ? 'step_stone' : SURFACE_STEP[c] || 'step_grass';
      return eng.sfx.play(id, { vol: eng.CONFIG.footsteps.gain });
    }),
    onDialogueOpen: safe('onDialogueOpen', (eng) => eng.sfx.play('dialogue_open')),
    onPuzzleOpen: safe('onPuzzleOpen', (eng) => {
      eng.sfx.play('dialogue_open');
      eng.music.setFocus(true, { profile: 'study' });
    }),
    onPuzzleSlider: safe('onPuzzleSlider', (eng, deg, snapped) =>
      eng.sfx.play(snapped ? 'pz_snap' : 'ui_slider_tick', { degree: Math.round((deg || 0) / 30) }),
    ),
    onPuzzleAnswer: safe('onPuzzleAnswer', (eng, ok) =>
      eng.sfx.play(ok ? 'answer_correct' : 'answer_wrong', { streak: 2 }),
    ),
    onPuzzleClose: safe('onPuzzleClose', (eng) => eng.music.setFocus(false)),
    onLoreDiscover: safe('onLoreDiscover', (eng, unsealed) => {
      eng.sfx.play('art_discover');
      if (unsealed) eng.music.stinger('jingle_kodeks', { duckMusic: true });
    }),
    onKodeksUnlock: safe('onKodeksUnlock', (eng) =>
      eng.music.stinger('jingle_kodeks', { duckMusic: true }),
    ),
    onPanelOpen: safe('onPanelOpen', (eng) => eng.sfx.play('ui_open')),
    onPanelClose: safe('onPanelClose', (eng) => eng.sfx.play('ui_close')),
    onTabSwitch: safe('onTabSwitch', (eng, idx) => eng.sfx.play('ui_tab', { degree: idx || 0 })),
    onOverlayOpen: safe('onOverlayOpen', (eng, kind) => {
      if (kind === 'codex' || kind === 'mistakes') {
        eng.music.push('review_kodeks');
        eng.amb.set('amb_review');
        eng.music.setFocus(true, { profile: 'study' });
      } else if (kind === 'wardrobe') {
        eng.music.push('wardrobe_lemari');
      }
    }),
    onOverlayClose: safe('onOverlayClose', (eng) => {
      eng.music.pop();
      eng.music.setFocus(false);
    }),
    onCompassOpen: safe('onCompassOpen', (eng) => eng.sfx.play('compass_open')),
    onCompassTick: safe('onCompassTick', (eng, speed) =>
      eng.sfx.play('compass_tick', { pitchSemi: Math.min(6, (speed || 0) * 2) }),
    ),
    onCompassSelect: safe('onCompassSelect', (eng) => eng.sfx.play('compass_select')),
    onCompassBack: safe('onCompassBack', (eng) => eng.sfx.play('ui_back')),
    onWardrobeBuy: safe('onWardrobeBuy', (eng, ok) =>
      eng.sfx.play(ok ? 'ui_purchase' : 'ui_error'),
    ),
    onWardrobeEquip: safe('onWardrobeEquip', (eng) => eng.sfx.play('ui_equip')),
    onGenderToggle: safe('onGenderToggle', (eng) => eng.sfx.play('ui_toggle_gender')),
    onMCoinGain: safe('onMCoinGain', (eng, fromKill) =>
      eng.sfx.play(fromKill ? 'pickup_mcoin' : 'mcoin_gain'),
    ),
    onDailyClaim: safe('onDailyClaim', (eng) => eng.sfx.play('daily_claim')),
    onAchievementUnlock: safe('onAchievementUnlock', (eng) => eng.sfx.play('ach_unlock')),
    onAchievementClaim: safe('onAchievementClaim', (eng) => eng.sfx.play('ach_claim')),
    onUiClick: safe('onUiClick', (eng) => eng.sfx.play('ui_click')),
    onUiError: safe('onUiError', (eng) => eng.sfx.play('ui_error')),

    // ---- Theta Companion ----
    onThetaState: safe('onThetaState', (eng, state, opts) => eng.voice.theta(state, opts)),

    // ---- Cutscenes ----
    onCutsceneStart: safe('onCutsceneStart', (eng, actIdx) =>
      eng.music.play('cs_act' + ((actIdx || 0) + 1), {
        section: 's1_intro',
        quantize: 'beat',
        fade: 1.0,
      }),
    ),
    onCutsceneShot: safe('onCutsceneShot', (eng, shotIdx) =>
      eng.music.goto('s' + ((shotIdx || 0) + 1), { quantize: 'beat' }),
    ),
    onCutsceneProgress: safe('onCutsceneProgress', (eng, name, v) => eng.music.setParam(name, v)),
    onCutsceneHit: safe('onCutsceneHit', (eng, sfxId, section) => {
      if (sfxId) eng.sfx.play(sfxId);
      if (section) eng.music.goto(section, { quantize: 'beat' });
    }),
    onCutsceneSkip: safe('onCutsceneSkip', (eng) => {
      eng.sfx.play('ui_click');
      eng.music.stop({ fade: 1.2 });
    }),
    onCutsceneEnd: safe('onCutsceneEnd', (eng) => eng.music.stop({ fade: 1.5 })),
  };

  AudioHooks.HOOK_NAMES = Object.keys(AudioHooks).filter(
    (k) => k !== 'isEnabled' && k !== 'HOOK_NAMES',
  );

  root.AudioHooks = AudioHooks;
  if (typeof globalThis !== 'undefined') globalThis.AudioHooks = AudioHooks;
  if (typeof module !== 'undefined' && module.exports) module.exports = AudioHooks;
})(typeof window !== 'undefined' ? window : globalThis);
