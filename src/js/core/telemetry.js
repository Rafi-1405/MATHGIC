// telemetry.js
// Zero-cost, offline-resilient client-side telemetry module for Mathgic (GitHub Pages -> Google Apps Script)

const TELEMETRY_URL =
  'https://script.google.com/macros/s/AKfycby0ETDmf-1cv6X2uKbkK-FBG0vZMP-Qal0rmqvg_k1ROIVEygdZ07XpCUIcmTYKjTkj/exec';
const TELEMETRY_SECRET = 'TUGAS_AKHIR_MATHGIC';

(function (root) {
  const CONFIG = {
    url: TELEMETRY_URL,
    secret: TELEMETRY_SECRET,
    playerIdKey: 'mathgic_telemetry_pid',
    gamePidKey: 'mathgic3pid',
    queueKey: 'mathgic_telemetry_queue',
    lastLogIdKey: 'mathgic_telemetry_last_log_id',
    maxQueueSize: 50,
    maxNewLogsPerPayload: 40,
    maxPayloadBytes: 48000,
    minHiddenGapMs: 2000,
    buildVersion: 'v4',
  };

  const pageStartTs = Date.now();
  let fallbackSessionId = '';
  let sessionKills = 0;
  let lastSentLogId = readLastLogId();
  let lastHiddenSendTs = 0;
  let isFlushing = false;

  function readLastLogId() {
    try {
      if (typeof localStorage === 'undefined') return 0;
      const n = parseInt(localStorage.getItem(CONFIG.lastLogIdKey) || '0', 10);
      return isFinite(n) && n > 0 ? n : 0;
    } catch (_e) {
      return 0;
    }
  }

  function writeLastLogId(id) {
    lastSentLogId = id;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CONFIG.lastLogIdKey, String(id));
      }
    } catch (_e) {}
  }

  function randomToken() {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
    } catch (_e) {}
    return 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function getSessionId() {
    if (typeof SID !== 'undefined' && SID) return String(SID);
    if (!fallbackSessionId) fallbackSessionId = randomToken();
    return fallbackSessionId;
  }

  function getPlayerId() {
    if (typeof PID !== 'undefined' && PID) return String(PID);
    try {
      if (typeof localStorage !== 'undefined') {
        const gamePid = localStorage.getItem(CONFIG.gamePidKey);
        if (gamePid) return gamePid;
        let anonId = localStorage.getItem(CONFIG.playerIdKey);
        if (!anonId) {
          anonId =
            'anon_' +
            randomToken()
              .replace(/[^a-zA-Z0-9_-]/g, '')
              .slice(0, 16);
          localStorage.setItem(CONFIG.playerIdKey, anonId);
        }
        return anonId;
      }
    } catch (_e) {}
    return 'anon_mem';
  }

  function getTimeOnPageSec() {
    return Math.max(0, Math.round((Date.now() - pageStartTs) / 1000));
  }

  function getActiveTimeSec() {
    try {
      if (
        typeof EventLogger !== 'undefined' &&
        typeof EventLogger.getActiveMinutes === 'function'
      ) {
        return Math.max(0, Math.round(EventLogger.getActiveMinutes() * 60));
      }
    } catch (_e) {}
    return getTimeOnPageSec();
  }

  function recordKill() {
    sessionKills++;
  }

  function getCurrentKills() {
    const activeRunKills =
      typeof DG !== 'undefined' && DG && !DG.over && typeof DG.kills === 'number' ? DG.kills : 0;
    return Math.max(sessionKills, activeRunKills);
  }

  function readSaveSummary() {
    if (typeof S === 'undefined' || !S || !Array.isArray(S.c)) return null;
    const continents = S.c.map((c, idx) => ({
      continent: idx + 1,
      activated: c.act ? 1 : 0,
      treeEnergy: Math.round(c.cnt || 0),
      tiersCleared: Array.isArray(c.cl) ? c.cl.filter(Boolean).length : 0,
      puzzlesSolved: Array.isArray(c.pz) ? c.pz.length : 0,
      artifactsFound: Array.isArray(c.art) ? c.art.length : 0,
    }));
    return {
      currentContinent: (S.cur || 0) + 1,
      treesActivated: continents.filter((c) => c.activated).length,
      shards: S.mat || 0,
      mcoin: S.mcoin || 0,
      mcoinTotal: S.mcoinTotal || 0,
      achievementsUnlocked: S.ach ? Object.keys(S.ach).filter((k) => S.ach[k]).length : 0,
      reviewMistakesCount: Array.isArray(S.review) ? S.review.length : 0,
      continents,
    };
  }

  function readSessionMathStats(sid) {
    if (typeof LOG === 'undefined' || !Array.isArray(LOG)) return null;
    const sessionAnswers = LOG.filter((r) => r && r.mode !== 'run' && (!sid || r.sid === sid));
    let correct = 0;
    let hintUsed = 0;
    let totalMs = 0;
    let msCount = 0;
    const byGenerator = {};

    for (let i = 0; i < sessionAnswers.length; i++) {
      const r = sessionAnswers[i];
      const ok = r.correct ? 1 : 0;
      correct += ok;
      if (r.hintUsed) hintUsed++;
      if (typeof r.responseMs === 'number' && isFinite(r.responseMs)) {
        totalMs += r.responseMs;
        msCount++;
      }
      const gen = r.generator || 'unknown';
      if (!byGenerator[gen]) byGenerator[gen] = { total: 0, correct: 0, msSum: 0, msN: 0 };
      byGenerator[gen].total++;
      byGenerator[gen].correct += ok;
      if (typeof r.responseMs === 'number' && isFinite(r.responseMs)) {
        byGenerator[gen].msSum += r.responseMs;
        byGenerator[gen].msN++;
      }
    }

    const genSummary = {};
    Object.keys(byGenerator).forEach((k) => {
      const g = byGenerator[k];
      genSummary[k] = {
        total: g.total,
        correct: g.correct,
        avgMs: g.msN ? Math.round(g.msSum / g.msN) : 0,
      };
    });

    return {
      answersTotal: sessionAnswers.length,
      answersCorrect: correct,
      accuracyPct: sessionAnswers.length ? Math.round((100 * correct) / sessionAnswers.length) : 0,
      avgResponseMs: msCount ? Math.round(totalMs / msCount) : 0,
      hintUsedCount: hintUsed,
      byGenerator: genSummary,
    };
  }

  function collectUnsentLogs() {
    if (typeof LOG === 'undefined' || !Array.isArray(LOG) || !LOG.length) {
      return { entries: [], nextCursor: lastSentLogId, truncated: 0 };
    }
    const maxId =
      LOG[LOG.length - 1] && typeof LOG[LOG.length - 1].id === 'number'
        ? LOG[LOG.length - 1].id
        : 0;
    const cursor = maxId < lastSentLogId ? 0 : lastSentLogId;
    const unsent = LOG.filter((r) => r && typeof r.id === 'number' && r.id > cursor);
    if (!unsent.length) {
      return { entries: [], nextCursor: cursor, truncated: 0 };
    }
    const nextCursor = unsent[unsent.length - 1].id;
    const truncated = Math.max(0, unsent.length - CONFIG.maxNewLogsPerPayload);
    const slice =
      truncated > 0 ? unsent.slice(unsent.length - CONFIG.maxNewLogsPerPayload) : unsent;
    return { entries: slice, nextCursor, truncated };
  }

  function readActiveDungeonSnapshot() {
    if (typeof DG === 'undefined' || !DG || DG.over) return null;
    return {
      inProgress: true,
      continent: (DG.c || 0) + 1,
      tier: (DG.t || 0) + 1,
      tempo: (typeof CD !== 'undefined' && CD.tn && CD.tn[DG.tempo]) || String(DG.tempo || 0),
      hintUsed: DG.hint ? 1 : 0,
      stayTimeSec: Math.round(DG.tm || 0),
      hpLeft: Math.ceil(DG.hp || 0),
      carriedPts: DG.pts || 0,
      kills: DG.kills || 0,
      ok: DG.ok || 0,
      tot: DG.tot || 0,
      fled: DG.fled || 0,
    };
  }

  function buildPayload(eventTrigger, runSummary, extraOverrides) {
    const sid = getSessionId();
    const pid = getPlayerId();
    const logBatch = collectUnsentLogs();

    const extraData = {
      build: CONFIG.buildVersion,
      clientTs: new Date().toISOString(),
      screen: typeof scr !== 'undefined' ? String(scr) : 'unknown',
      pid: typeof PID !== 'undefined' && PID ? String(PID) : '',
      researchMode: typeof RESEARCH_MODE !== 'undefined' ? !!RESEARCH_MODE : false,
      activeTimeSec: getActiveTimeSec(),
      viewport:
        typeof innerWidth !== 'undefined' && typeof innerHeight !== 'undefined'
          ? innerWidth + 'x' + innerHeight
          : '',
      sessionKills,
      progress: readSaveSummary(),
      mathStats: readSessionMathStats(sid),
      run: runSummary || readActiveDungeonSnapshot(),
      newLogs: logBatch.entries,
    };

    if (logBatch.truncated > 0) {
      extraData.truncatedLogsCount = logBatch.truncated;
    }
    if (extraOverrides && typeof extraOverrides === 'object') {
      Object.assign(extraData, extraOverrides);
    }

    const payload = {
      secret: CONFIG.secret,
      sessionId: sid,
      playerId: pid,
      eventTrigger: eventTrigger,
      timeOnPageSec: getTimeOnPageSec(),
      kills: getCurrentKills(),
      extraData: extraData,
    };

    // Keep serialized payload under safe sendBeacon size budget (64 KiB browser cap)
    let serialized = JSON.stringify(payload);
    while (serialized.length > CONFIG.maxPayloadBytes && payload.extraData.newLogs.length > 0) {
      payload.extraData.newLogs.shift();
      payload.extraData.truncatedLogsCount = (payload.extraData.truncatedLogsCount || 0) + 1;
      serialized = JSON.stringify(payload);
    }

    writeLastLogId(logBatch.nextCursor);
    return { payload, serialized };
  }

  function readQueue() {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(CONFIG.queueKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function writeQueue(queue) {
    try {
      if (typeof localStorage === 'undefined') return;
      const trimmed =
        queue.length > CONFIG.maxQueueSize
          ? queue.slice(queue.length - CONFIG.maxQueueSize)
          : queue;
      if (trimmed.length === 0) {
        localStorage.removeItem(CONFIG.queueKey);
      } else {
        localStorage.setItem(CONFIG.queueKey, JSON.stringify(trimmed));
      }
    } catch (_e) {}
  }

  function enqueuePayload(payload) {
    const queue = readQueue();
    const copy = JSON.parse(JSON.stringify(payload));
    if (!copy.extraData || typeof copy.extraData !== 'object') copy.extraData = {};
    if (!copy.extraData.originalTrigger) copy.extraData.originalTrigger = copy.eventTrigger;
    if (!copy.extraData.queuedAt) copy.extraData.queuedAt = new Date().toISOString();
    queue.push(copy);
    writeQueue(queue);
    return queue.length;
  }

  function isOnline() {
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return navigator.onLine;
    }
    return true;
  }

  function postViaFetch(serialized) {
    if (typeof fetch !== 'function') {
      return Promise.reject(new Error('fetch unavailable'));
    }
    return fetch(CONFIG.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: serialized,
      keepalive: true,
    }).then((res) => {
      if (res && res.type !== 'opaque' && res.ok === false) {
        throw new Error('HTTP ' + res.status);
      }
      return res;
    });
  }

  function sendBeaconOrFetch(payload, serialized) {
    if (!isOnline()) {
      enqueuePayload(payload);
      return Promise.resolve({ queued: true, transport: 'offline_queue' });
    }
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.sendBeacon === 'function' &&
      typeof Blob !== 'undefined'
    ) {
      try {
        const ok = navigator.sendBeacon(CONFIG.url, new Blob([serialized], { type: 'text/plain' }));
        if (ok) return Promise.resolve({ queued: false, transport: 'beacon' });
      } catch (_e) {}
    }
    return postViaFetch(serialized)
      .then(() => ({ queued: false, transport: 'fetch' }))
      .catch(() => {
        enqueuePayload(payload);
        return { queued: true, transport: 'offline_queue' };
      });
  }

  function send(eventTrigger, runSummary, extraOverrides) {
    if (eventTrigger === 'tab_hidden') {
      const now = Date.now();
      if (now - lastHiddenSendTs < CONFIG.minHiddenGapMs) {
        return Promise.resolve({ skipped: true, reason: 'debounced' });
      }
      lastHiddenSendTs = now;
    }

    const { payload, serialized } = buildPayload(eventTrigger, runSummary, extraOverrides);

    if (eventTrigger === 'tab_hidden') {
      return sendBeaconOrFetch(payload, serialized);
    }

    if (!isOnline()) {
      enqueuePayload(payload);
      return Promise.resolve({ queued: true, transport: 'offline_queue' });
    }

    return postViaFetch(serialized)
      .then(() => ({ queued: false, transport: 'fetch' }))
      .catch(() => {
        enqueuePayload(payload);
        return { queued: true, transport: 'offline_queue' };
      });
  }

  function sendRunEnd(runSummary) {
    return send('run_end', runSummary);
  }

  async function flushOfflineQueue() {
    if (isFlushing || !isOnline()) return { flushed: 0, remaining: readQueue().length };
    const queue = readQueue();
    if (!queue.length) return { flushed: 0, remaining: 0 };

    isFlushing = true;
    let flushed = 0;
    try {
      while (queue.length > 0 && isOnline()) {
        const item = queue[0];
        const flushPayload = Object.assign({}, item, {
          secret: CONFIG.secret,
          eventTrigger: 'offline_flush',
          extraData: Object.assign({}, item.extraData || {}, {
            flushedAt: new Date().toISOString(),
          }),
        });
        await postViaFetch(JSON.stringify(flushPayload));
        queue.shift();
        flushed++;
        writeQueue(queue);
      }
    } catch (_e) {
      writeQueue(queue);
    } finally {
      isFlushing = false;
    }
    return { flushed, remaining: queue.length };
  }

  function bindLifecycleListeners() {
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          send('tab_hidden');
        }
      });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('pagehide', function () {
        send('tab_hidden');
      });
      window.addEventListener('online', function () {
        flushOfflineQueue();
      });
      window.addEventListener('load', function () {
        flushOfflineQueue();
      });
      if (typeof document !== 'undefined' && document.readyState === 'complete') {
        flushOfflineQueue();
      }
    }
  }

  bindLifecycleListeners();

  const Telemetry = {
    CONFIG,
    TELEMETRY_URL,
    TELEMETRY_SECRET,
    getSessionId,
    getPlayerId,
    getTimeOnPageSec,
    recordKill,
    buildPayload,
    send,
    sendRunEnd,
    flushOfflineQueue,
    getQueue: readQueue,
  };

  if (typeof window !== 'undefined') window.Telemetry = Telemetry;
  if (typeof globalThis !== 'undefined') globalThis.Telemetry = Telemetry;
  if (typeof module !== 'undefined' && module.exports) module.exports = Telemetry;
})(typeof globalThis !== 'undefined' ? globalThis : window);
