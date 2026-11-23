// updateJS/52_daykey.js
// P0.3: DayKey with 04:00 AM Rollover and Clock-Jump Detection

(function () {
  let lastObservedTime = Date.now();

  function dayKey(inputDate) {
    const d = inputDate instanceof Date ? new Date(inputDate.getTime()) : (typeof inputDate === 'number' ? new Date(inputDate) : new Date());
    const currentMs = d.getTime();

    // Clock jump backwards detection (> 60 seconds backwards)
    if (currentMs < lastObservedTime - 60000) {
      const diffMs = lastObservedTime - currentMs;
      if (typeof logEvent === 'function') {
        try {
          logEvent('clock_jump', { diff_ms: diffMs });
        } catch(e) {}
      }
    } else {
      lastObservedTime = Math.max(lastObservedTime, currentMs);
    }

    // 04:00 local rollover: If hour is 0, 1, 2, or 3, subtract 4 hours (or 1 day equivalent)
    // Effectively, hour >= 4 belongs to today, hour < 4 belongs to yesterday.
    const shifted = new Date(currentMs - (4 * 3600000));
    const year = shifted.getFullYear();
    const month = String(shifted.getMonth() + 1).padStart(2, '0');
    const day = String(shifted.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  function setLastObservedTime(ts) {
    lastObservedTime = ts;
  }

  function getLastObservedTime() {
    return lastObservedTime;
  }

  const DayKeyUtil = {
    dayKey,
    setLastObservedTime,
    getLastObservedTime
  };

  if (typeof window !== 'undefined') {
    window.DayKeyUtil = DayKeyUtil;
    window.dayKey = dayKey;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.DayKeyUtil = DayKeyUtil;
    globalThis.dayKey = dayKey;
  }
})();
