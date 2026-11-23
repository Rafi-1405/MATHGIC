// updateJS/56_explorer.js
// P3.1 & P3.2: Explorer Shrines (35% rate, 3 offers), Riddle Chest (0 HP penalty), and Tool Archetypes

(function () {
  // P3.1 Shrines
  function shouldSpawnShrine(rngFn, customRate) {
    if (typeof getFlag === 'function' && !getFlag('shrines')) return false;
    const rate = (typeof customRate === 'number' && !isNaN(customRate)) ? customRate : 0.35;
    const r = typeof rngFn === 'function'
      ? rngFn()
      : (typeof MathgicPRNG !== 'undefined' ? MathgicPRNG.game().next() : 0.5);
    return r < rate; // default 35%, boosted up to 50% by Kompas Trigonometri
  }

  function resolveShrineOffer(offerType, dungeonState) {
    if (typeof getFlag === 'function' && !getFlag('shrines')) return null;
    const d = dungeonState || (typeof DG !== 'undefined' ? DG : null);
    if (!d) return null;

    let outcome = 'failed';
    if (offerType === 'heal_25') {
      d.hp = Math.min(100, (d.hp || 0) + 25);
      outcome = 'healed_25';
    } else if (offerType === 'risk_material') {
      if ((d.hp || 0) > 15) {
        d.hp -= 15;
        if (typeof S !== 'undefined' && S) S.mat = (S.mat || 0) + 1;
        outcome = 'gained_material_lost_hp';
      } else {
        outcome = 'hp_too_low';
      }
    } else if (offerType === 'lore_fragment') {
      outcome = 'lore_unlocked';
    }

    if (typeof logEvent === 'function') {
      try {
        logEvent('shrine_event', { type: offerType, outcome: outcome });
      } catch(e) {}
    }

    return { offerType, outcome, hp: d.hp };
  }

  // Riddle Chest (Untimed, wrong answer costs 0 HP)
  function resolveRiddleChest(isCorrect, dungeonState) {
    if (typeof getFlag === 'function' && !getFlag('riddleChests')) return null;
    const d = dungeonState || (typeof DG !== 'undefined' ? DG : null);
    const initialHp = d ? d.hp : 100;

    let outcome = '';
    if (isCorrect) {
      outcome = 'correct_reward_codex';
      if (typeof S !== 'undefined' && S) {
        S.mat = (S.mat || 0) + 1;
      }
    } else {
      outcome = 'wrong_zero_penalty';
    }

    // Explicitly guarantee HP never drops from riddle chest
    if (d) d.hp = initialHp;

    if (typeof logEvent === 'function') {
      try {
        logEvent('riddle_chest', { type: 'trig_riddle', outcome: outcome });
      } catch(e) {}
    }

    return { isCorrect, outcome, hp: d ? d.hp : initialHp };
  }

  // P3.2 Tool Archetypes
  function chooseToolBranch(toolIdx, branchName) {
    if (typeof S === 'undefined' || !S) return false;
    if (!S.bartle) {
      if (typeof migrateBartleSave === 'function') migrateBartleSave(S);
      else S.bartle = {};
    }
    if (!S.bartle.toolBranches) S.bartle.toolBranches = {};

    const toolLevel = (S.tools && S.tools[toolIdx]) || 0;
    if (toolLevel < 3) return false; // Requires tool Lv 3

    S.bartle.toolBranches[`tool_${toolIdx}`] = branchName;
    if (typeof save === 'function') save();
    return true;
  }

  function respecContinentTools(continentIdx) {
    if (typeof S === 'undefined' || !S) return false;
    if (!S.bartle) {
      if (typeof migrateBartleSave === 'function') migrateBartleSave(S);
      else S.bartle = {};
    }
    if (!S.bartle.respecs) S.bartle.respecs = {};

    const key = `c${continentIdx}`;
    const used = S.bartle.respecs[key] || 0;
    if (used >= 1) return false; // 1 free respec per continent

    S.bartle.respecs[key] = used + 1;
    // Reset branch for this continent tool
    if (S.bartle.toolBranches) {
      delete S.bartle.toolBranches[`tool_${continentIdx}`];
    }
    if (typeof save === 'function') save();
    return true;
  }

  const ExplorerEngine = {
    shouldSpawnShrine,
    resolveShrineOffer,
    resolveRiddleChest,
    chooseToolBranch,
    respecContinentTools
  };

  if (typeof window !== 'undefined') {
    window.ExplorerEngine = ExplorerEngine;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.ExplorerEngine = ExplorerEngine;
  }
})();
