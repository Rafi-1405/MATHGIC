// updateJS/64_boss_rematch.js
// Killer Mode: Continental Guardian Rematch Arena and Kill-Streak Announcements
// Adheres to Global Code Architecture: Centralized CONFIG, Zero Magic Numbers, Dynamic Modularity.

const BossRematch = (() => {
  const CONFIG = {
    REMATCH_REWARD_BASE: 45,
    REMATCH_REWARD_BONUS_PER_MODIFIER: 20,
    BANNER_DISPLAY_DURATION_MS: 1800,
    MODIFIERS: {
      speed_run: { id: 'speed_run', name: 'Ujian Waktu (30 Detik)', desc: 'Kalahkan penjaga sebelum waktu 30 detik habis', timeLimitSec: 30 },
      blind_angle: { id: 'blind_angle', name: 'Sudut Buta (Blind Angle)', desc: 'Diagram trigonometri menyembunyikan sudut acuan', timeLimitSec: 0 },
      inverted_quadrant: { id: 'inverted_quadrant', name: 'Kuadran Terbalik', desc: 'Nilai perbandingan sudut dibalik tanda negatifnya', timeLimitSec: 0 }
    },
    GUARDIANS: [
      { id: 'kaelen', name: 'Kaelen Sang Penjaga Rasio', continent: 0, title: 'Penjaga Lembah Rasio', baseHp: 3, domain: 'ratio' },
      { id: 'seraphina', name: 'Seraphina Sang Penenun Cosinus', continent: 1, title: 'Penjaga Ngarai Identitas', baseHp: 4, domain: 'cosr' },
      { id: 'valerius', name: 'Valerius Sang Penguasa Tangen', continent: 2, title: 'Penjaga Gletser Harmonik', baseHp: 5, domain: 'elev' },
      { id: 'noctis', name: 'Noctis Penakluk Gema Gelombang', continent: 3, title: 'Penjaga Labyrinth Sudut', baseHp: 6, domain: 'sp' },
      { id: 'gema', name: 'Gema Sang Harmoni Kosmik', continent: 4, title: 'Penjaga Menara Mistik', baseHp: 8, domain: 'd3' }
    ]
  };

  let activeRematch = null;

  /**
   * Spawns an animated kill-streak banner in DOM.
   * @param {string} streakLabel - e.g. 'FIRST BLOOD', 'DOUBLE KILL', 'GODLIKE'
   */
  function showKillStreakBanner(streakLabel) {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById('mathgic-streak-banner');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }

    const banner = document.createElement('div');
    banner.id = 'mathgic-streak-banner';
    banner.className = 'streak-banner-glow';

    const isGodlike = streakLabel.includes('GODLIKE');
    banner.style.cssText = `
      position: fixed; top: 18%; left: 50%; transform: translateX(-50%);
      z-index: 10001; pointer-events: none;
      padding: 10px 28px; border-radius: 8px;
      font-weight: 900; font-size: ${isGodlike ? '26px' : '22px'};
      letter-spacing: 3px; text-align: center;
      color: ${isGodlike ? '#ffd84a' : '#ffffff'};
      background: ${isGodlike ? 'linear-gradient(135deg, rgba(80,10,10,0.92), rgba(180,30,30,0.95))' : 'rgba(20, 15, 35, 0.92)'};
      border: 2px solid ${isGodlike ? '#ffd84a' : '#5bc0be'};
      box-shadow: 0 0 20px ${isGodlike ? 'rgba(255, 216, 74, 0.7)' : 'rgba(91, 192, 190, 0.5)'};
      animation: streakPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      transition: opacity 0.5s ease;
    `;
    const swIco = (typeof ico === 'function') ? ico('crossedSwords', 20, '#f4d64b') : '';
    banner.innerHTML = `<div style="display:flex;align-items:center;gap:10px;font-family:var(--f-arcade,'Press Start 2P',monospace);font-size:13px">${swIco}<span>${streakLabel}</span>${swIco}</div>`;

    document.body.appendChild(banner);

    // Audio cue
    if (typeof MathgicAudio !== 'undefined') {
      if (isGodlike) MathgicAudio.playFatalityBoom();
      else MathgicAudio.playBladeClank();
    }

    setTimeout(() => {
      banner.style.opacity = '0';
      setTimeout(() => {
        if (banner.parentNode) banner.parentNode.removeChild(banner);
      }, 500);
    }, CONFIG.BANNER_DISPLAY_DURATION_MS);
  }

  /**
   * Starts a boss rematch session with chosen modifiers.
   * @param {string} guardianId
   * @param {Array<string>} modifierIds
   */
  function startRematch(guardianId, modifierIds = []) {
    const guardian = CONFIG.GUARDIANS.find(g => g.id === guardianId);
    if (!guardian) return { success: false, reason: 'Guardian tidak ditemukan' };

    activeRematch = {
      guardian,
      modifiers: modifierIds,
      remainingHp: guardian.baseHp,
      timeStarted: Date.now(),
      isComplete: false
    };

    if (typeof logEvent === 'function') {
      try {
        logEvent('boss_rematch_start', { guardian: guardianId, modifiers: modifierIds });
      } catch (e) {}
    }

    return { success: true, rematch: activeRematch };
  }

  /**
   * Submits an answer against the active rematch guardian.
   * @param {boolean} isCorrect
   */
  function submitRematchAnswer(isCorrect) {
    if (!activeRematch || activeRematch.isComplete) {
      return { success: false, reason: 'Tidak ada sesi rematch aktif' };
    }

    if (isCorrect) {
      activeRematch.remainingHp--;
      if (typeof CombatJuice !== 'undefined') {
        CombatJuice.triggerHitStop();
      }

      if (activeRematch.remainingHp <= 0) {
        activeRematch.isComplete = true;
        return completeRematch();
      }

      return {
        success: true,
        remainingHp: activeRematch.remainingHp,
        isDefeated: false
      };
    } else {
      return {
        success: true,
        remainingHp: activeRematch.remainingHp,
        isDefeated: false,
        mistakePenalty: true
      };
    }
  }

  /**
   * Completes the rematch session and awards rewards.
   */
  function completeRematch() {
    if (!activeRematch) return null;
    const modCount = activeRematch.modifiers.length;
    const reward = CONFIG.REMATCH_REWARD_BASE + (modCount * CONFIG.REMATCH_REWARD_BONUS_PER_MODIFIER);
    const mcoinReward = 5 + (modCount * 2);

    if (typeof S !== 'undefined' && S) {
      S.mat = (S.mat || 0) + reward;
      if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.awardMCoin) {
        MCoinWardrobe.awardMCoin(mcoinReward, `rematch_${activeRematch.guardian.id}`);
      } else {
        S.mcoin = (S.mcoin || 0) + mcoinReward;
        S.mcoinTotal = (S.mcoinTotal || 0) + mcoinReward;
      }
      if (!S.bartle) S.bartle = {};
      if (!S.bartle.rematchWins) S.bartle.rematchWins = {};
      S.bartle.rematchWins[activeRematch.guardian.id] = (S.bartle.rematchWins[activeRematch.guardian.id] || 0) + 1;
      if (typeof save === 'function') save();
    }

    if (typeof logEvent === 'function') {
      try {
        logEvent('boss_rematch_victory', {
          guardian: activeRematch.guardian.id,
          modifiers: activeRematch.modifiers,
          reward,
          mcoinReward
        });
      } catch (e) {}
    }

    if (typeof MathgicAudio !== 'undefined') {
      MathgicAudio.playLevelUp();
    }

    const summary = {
      guardian: activeRematch.guardian.name,
      reward,
      mcoinReward,
      modifiersCount: modCount,
      totalWins: (typeof S !== 'undefined' && S.bartle && S.bartle.rematchWins)
        ? S.bartle.rematchWins[activeRematch.guardian.id]
        : 1
    };

    activeRematch = null;
    return { success: true, isDefeated: true, summary };
  }

  return {
    CONFIG,
    showKillStreakBanner,
    startRematch,
    submitRematchAnswer,
    completeRematch,
    getActiveRematch: () => activeRematch,
    getGuardians: () => CONFIG.GUARDIANS,
    getModifiers: () => CONFIG.MODIFIERS
  };
})();

if (typeof window !== 'undefined') {
  window.BossRematch = BossRematch;
}
if (typeof globalThis !== 'undefined') {
  globalThis.BossRematch = BossRematch;
}
if (typeof global !== 'undefined') {
  global.BossRematch = BossRematch;
}
