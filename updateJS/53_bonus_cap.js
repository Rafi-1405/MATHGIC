// updateJS/53_bonus_cap.js
// P0.5: Global Multiplier Bonus Cap (+60% Maximum)

(function () {
  const MAX_BONUS = 0.60; // 60% hard cap

  function applyBonuses(base, bonuses) {
    let sum = 0;
    if (Array.isArray(bonuses)) {
      sum = bonuses.reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
    } else if (bonuses && typeof bonuses === 'object') {
      sum = Object.values(bonuses).reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
    } else if (typeof bonuses === 'number') {
      sum = bonuses;
    }

    const cappedBonus = Math.min(MAX_BONUS, Math.max(0, sum));
    const finalValue = Math.round(base * (1 + cappedBonus));

    return finalValue;
  }

  function getCappedBonus(bonuses) {
    let sum = 0;
    if (Array.isArray(bonuses)) {
      sum = bonuses.reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
    } else if (bonuses && typeof bonuses === 'object') {
      sum = Object.values(bonuses).reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
    } else if (typeof bonuses === 'number') {
      sum = bonuses;
    }
    return Math.min(MAX_BONUS, Math.max(0, sum));
  }

  const BonusCap = {
    MAX_BONUS,
    applyBonuses,
    getCappedBonus
  };

  if (typeof window !== 'undefined') {
    window.BonusCap = BonusCap;
    window.applyBonuses = applyBonuses;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.BonusCap = BonusCap;
    globalThis.applyBonuses = applyBonuses;
  }
})();
