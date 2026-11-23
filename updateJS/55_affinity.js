// updateJS/55_affinity.js
// P2.3 & P2.4: Pillar Affinity (Lv 1-10 with 100 x 1.5^(n-1) thresholds) and Star Rating per Tier

(function () {
  // Threshold XP required to achieve level n (1..10)
  function getLevelThreshold(n) {
    if (n <= 1) return 0;
    return Math.round(100 * Math.pow(1.5, n - 1));
  }

  function getAffinityLevelFromXp(xp) {
    let lvl = 1;
    for (let n = 10; n >= 1; n--) {
      if (xp >= getLevelThreshold(n)) {
        lvl = n;
        break;
      }
    }
    return lvl;
  }

  function addPillarXp(pillarIdx, xp) {
    if (typeof getFlag === 'function' && !getFlag('affinity')) return { level: 1, xp: 0 };
    if (typeof S === 'undefined' || !S) return { level: 1, xp: 0 };
    if (!S.bartle) {
      if (typeof migrateBartleSave === 'function') migrateBartleSave(S);
      else S.bartle = {};
    }
    if (!S.bartle.affinity) S.bartle.affinity = {};

    const key = `p${pillarIdx}`;
    if (!S.bartle.affinity[key]) {
      S.bartle.affinity[key] = { xp: 0, level: 1 };
    }

    const aff = S.bartle.affinity[key];
    aff.xp += Math.max(0, xp);
    const oldLevel = aff.level;
    aff.level = getAffinityLevelFromXp(aff.xp);

    if (aff.level > oldLevel) {
      if (typeof toast === 'function') toast(`Afinitas Pilar ${pillarIdx + 1} naik ke Level ${aff.level}!`);
    }

    if (typeof save === 'function') save();
    return aff;
  }

  function getPillarRelicBonus(pillarIdx) {
    if (typeof getFlag === 'function' && !getFlag('affinity')) return 0;
    if (typeof S === 'undefined' || !S || !S.bartle || !S.bartle.affinity) return 0;
    const aff = S.bartle.affinity[`p${pillarIdx}`];
    if (!aff) return 0;

    let bonus = 0;
    if (aff.level >= 3) bonus += 0.05; // +5% relic
    if (aff.level >= 6) bonus += 0.06; // +6% relic
    if (aff.level >= 10) bonus += 0.07; // +7% relic
    return bonus;
  }

  // P2.4 Star Rating per Tier
  function calculateTierStars(stats) {
    if (typeof getFlag === 'function' && !getFlag('stars')) return 0;
    const { clear, totalQuestions, correctQuestions, hintUsed, escaped } = stats;
    if (!clear) return 0;

    const acc = totalQuestions > 0 ? (correctQuestions / totalQuestions) : 0;
    let stars = 1;

    if (acc >= 0.80) {
      stars = 2;
      if (!hintUsed && escaped) {
        stars = 3;
      }
    }

    return stars;
  }

  function recordTierStars(c, t, stars) {
    if (typeof getFlag === 'function' && !getFlag('stars')) return 0;
    if (typeof S === 'undefined' || !S) return stars;
    if (!S.bartle) {
      if (typeof migrateBartleSave === 'function') migrateBartleSave(S);
      else S.bartle = {};
    }
    if (!S.bartle.stars) S.bartle.stars = {};

    const key = `c${c}t${t}`;
    const prev = S.bartle.stars[key] || 0;
    if (stars > prev) {
      S.bartle.stars[key] = stars;
      if (typeof save === 'function') save();
    }
    return S.bartle.stars[key];
  }

  const AffinityStars = {
    getLevelThreshold,
    getAffinityLevelFromXp,
    addPillarXp,
    getPillarRelicBonus,
    calculateTierStars,
    recordTierStars
  };

  if (typeof window !== 'undefined') {
    window.AffinityStars = AffinityStars;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.AffinityStars = AffinityStars;
  }
})();
