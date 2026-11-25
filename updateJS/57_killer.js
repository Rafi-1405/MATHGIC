// updateJS/57_killer.js
// P4.1, P4.2, P4.3: Kill Streak from Correct Solves, Boss Fatality FX (<=1.2s, <=3 flashes/sec), and 1-Tap Rematch

(function () {
  let activeKillStreak = 0;
  let lastDungeonRunConfig = null;

  // P4.1 Kill Streak
  function onCorrectKill() {
    if (typeof getFlag === 'function' && !getFlag('killStreaks')) return { streak: 0, label: '', bonus: 0 };
    activeKillStreak++;

    let label = '';
    if (activeKillStreak === 1) label = 'FIRST BLOOD';
    else if (activeKillStreak === 2) label = 'DOUBLE KILL';
    else if (activeKillStreak === 3) label = 'TRIPLE KILL';
    else if (activeKillStreak >= 5) label = 'GODLIKE';

    // +10% per tier, capped at +40%
    const bonus = Math.min(0.40, (activeKillStreak - 1) * 0.10);

    if (typeof logEvent === 'function') {
      try {
        logEvent('kill_streak', { length: activeKillStreak });
      } catch(e) {}
    }

    return { streak: activeKillStreak, label, bonus };
  }

  function resetKillStreak() {
    activeKillStreak = 0;
  }

  function getKillStreak() {
    return activeKillStreak;
  }

  // P4.2 Boss Fatality FX
  function playBossFatalityFx(onComplete) {
    if (typeof getFlag === 'function' && !getFlag('fatalityFx')) {
      if (typeof onComplete === 'function') onComplete();
      return;
    }

    if (typeof PixelVFX !== 'undefined' && PixelVFX.spawnShatterFatality) {
      PixelVFX.spawnShatterFatality(onComplete);
      return;
    }

    const isReduced = (typeof window !== 'undefined' && window.matchMedia)
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

    const overlay = document.createElement('div');
    overlay.id = 'fatality-fx-overlay';
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 9999;
      display: flex; align-items: center; justify-content: center;
      background: ${isReduced ? 'rgba(0,0,0,0.85)' : '#8b0000'};
      color: #ffd84a; font-size: 32px; font-weight: 900;
      transition: opacity 0.4s ease;
      pointer-events: auto;
    `;
    const boltIco = (typeof ico === 'function') ? ico('bolt', 28, '#f4d64b') : '';
    overlay.innerHTML = `<div style="display:flex;align-items:center;gap:12px;font-family:var(--f-arcade,'Press Start 2P',monospace);letter-spacing:0.14em">${boltIco} FATALITY ${boltIco}</div>`;

    const finish = () => {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (typeof onComplete === 'function') onComplete();
    };

    // Skippable on click or key
    overlay.addEventListener('click', finish);

    if (document.body) document.body.appendChild(overlay);

    // Hard ceiling: max 1.2s duration (1200ms)
    setTimeout(finish, 1200);
  }

  // P4.3 Rematch
  function storeDungeonRunConfig(c, t, seed, enemyList) {
    lastDungeonRunConfig = {
      continent: c,
      tier: t,
      seed: seed,
      enemyList: enemyList ? JSON.parse(JSON.stringify(enemyList)) : []
    };
  }

  function getRematchConfig() {
    if (typeof getFlag === 'function' && !getFlag('rematch')) return null;
    return lastDungeonRunConfig;
  }

  function executeRematch() {
    const cfg = getRematchConfig();
    if (!cfg) return null;

    if (typeof logEvent === 'function') {
      try {
        logEvent('rematch', { accepted: true });
      } catch(e) {}
    }

    return cfg;
  }

  const KillerEngine = {
    onCorrectKill,
    resetKillStreak,
    getKillStreak,
    playBossFatalityFx,
    storeDungeonRunConfig,
    getRematchConfig,
    executeRematch
  };

  if (typeof window !== 'undefined') {
    window.KillerEngine = KillerEngine;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.KillerEngine = KillerEngine;
  }
})();
