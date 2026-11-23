// updateJS/54_quests.js
// P2.1 & P2.2: Seeded Daily Quests (Deterministic by Date+PID) and Streak with Grace Days

(function () {
  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function seededRng(seed) {
    let s = seed;
    return function () {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  function getDailyQuests(mockDate, mockPid) {
    if (typeof getFlag === 'function' && !getFlag('dailyQuests')) return [];

    const now = mockDate || new Date();
    const pid = mockPid || ((typeof PID !== 'undefined' && PID) ? PID : 'ANON');
    const todayKey = (typeof dayKey === 'function') ? dayKey(now) : now.toISOString().slice(0, 10);

    const seed = hashString(todayKey + '_' + pid);
    const rng = seededRng(seed);

    // Continental unlocks
    let maxContinent = 0;
    if (typeof S !== 'undefined' && S && Array.isArray(S.c)) {
      S.c.forEach((c, idx) => {
        if (c.act || (c.cl && c.cl.some(x => x > 0))) maxContinent = Math.max(maxContinent, idx);
      });
    }

    const questPool = [
      { type: 'correct', template: 'Jawab {N} Soal dengan Benar', minN: 3, maxN: 8, rewardBase: 25, mcoinBase: 4 },
      { type: 'nohint', template: 'Selesaikan {N} Soal tanpa Bisikan Kodeks (x2)', minN: 1, maxN: 3, rewardBase: 35, mcoinBase: 6 },
      { type: 'clear', template: 'Selesaikan Dungeon Tier {T} di Benua {C}', minN: 1, maxN: 1, rewardBase: 30, mcoinBase: 8 }
    ];

    const quests = [];
    for (let i = 0; i < 3; i++) {
      const qDef = questPool[i % questPool.length];
      const nVal = Math.floor(rng() * (qDef.maxN - qDef.minN + 1)) + qDef.minN;
      const continent = Math.floor(rng() * (maxContinent + 1));
      const tier = Math.floor(rng() * 3) + 1;

      let desc = qDef.template.replace('{N}', nVal).replace('{T}', tier).replace('{C}', continent + 1);
      const id = `q_${todayKey}_${i}`;

      quests.push({
        id,
        index: i,
        type: qDef.type,
        target: nVal,
        continent,
        tier,
        desc,
        reward: qDef.rewardBase,
        mcoinReward: qDef.mcoinBase || 5
      });
    }

    return quests;
  }

  function updateStreakOnQuestComplete(mockDate) {
    if (typeof getFlag === 'function' && !getFlag('streak')) return { days: 1, graceUsed: 0 };

    const now = mockDate || new Date();
    const todayKey = (typeof dayKey === 'function') ? dayKey(now) : now.toISOString().slice(0, 10);

    if (typeof S === 'undefined' || !S) return { days: 1, graceUsed: 0 };
    if (!S.bartle) {
      if (typeof migrateBartleSave === 'function') migrateBartleSave(S);
      else S.bartle = {};
    }
    if (!S.bartle.streak) {
      S.bartle.streak = { days: 0, lastDay: '', graceUsed: 0, windowStart: todayKey };
    }

    const st = S.bartle.streak;

    // 30-day window check
    const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
    const windowStartMs = st.windowStart ? new Date(st.windowStart).getTime() : nowMs;
    if (nowMs - windowStartMs > 30 * 86400000) {
      st.windowStart = todayKey;
      st.graceUsed = 0;
    }

    if (st.lastDay === todayKey) {
      return st; // Already counted today
    }

    if (!st.lastDay) {
      st.days = 1;
      st.lastDay = todayKey;
    } else {
      const lastMs = new Date(st.lastDay).getTime();
      const diffDays = Math.round((nowMs - lastMs) / 86400000);

      if (diffDays === 1) {
        // Consecutive day
        st.days++;
        st.lastDay = todayKey;
      } else if (diffDays === 2) {
        // 1 missed day -> check grace (+1 automatic grace day from Kodeks Al-Khwarizmi if equipped)
        const extraGrace = (typeof EconomyProgression !== 'undefined' && EconomyProgression.getCombatModifiers)
          ? EconomyProgression.getCombatModifiers().extraGraceDay
          : 0;
        if (st.graceUsed < (2 + extraGrace)) {
          st.graceUsed++;
          st.days++;
          st.lastDay = todayKey;
        } else {
          st.days = 1;
          st.lastDay = todayKey;
        }
      } else {
        // More than 1 missed day
        st.days = 1;
        st.lastDay = todayKey;
      }
    }

    if (typeof logEvent === 'function') {
      try {
        logEvent('streak_update', { days: st.days, grace_used: st.graceUsed });
      } catch(e) {}
    }

    if (typeof save === 'function') save();
    return st;
  }

  function getStreakBonusMultiplier(days) {
    if (typeof getFlag === 'function' && !getFlag('streak')) return 0;
    const d = Math.max(1, days || 1);
    // +5% per streak day, capped at +30% from day 6
    return Math.min(0.30, (d - 1) * 0.05);
  }

  const QuestsEngine = {
    getDailyQuests,
    updateStreakOnQuestComplete,
    getStreakBonusMultiplier
  };

  if (typeof window !== 'undefined') {
    window.QuestsEngine = QuestsEngine;
    window.getDailyQuests = getDailyQuests;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.QuestsEngine = QuestsEngine;
    globalThis.getDailyQuests = getDailyQuests;
  }
})();
