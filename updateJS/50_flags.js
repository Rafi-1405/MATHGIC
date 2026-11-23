// updateJS/50_flags.js
// P0.1: Research-validity Feature Flags and Presets for Mathgic

(function () {
  const FLAG_KEYS = [
    'cutscenes',
    'dailyQuests',
    'streak',
    'affinity',
    'stars',
    'shrines',
    'riddleChests',
    'killStreaks',
    'fatalityFx',
    'rematch',
    'ghostBoard',
    'titles',
    'shareCard'
  ];

  const PRESETS = {
    core: FLAG_KEYS.reduce((acc, k) => { acc[k] = false; return acc; }, {}),
    full: FLAG_KEYS.reduce((acc, k) => { acc[k] = true; return acc; }, {})
  };

  // Determine active preset from URL search params or default to 'full'
  function detectInitialPreset() {
    let preset = 'full';
    if (typeof location !== 'undefined' && location.search) {
      const match = /[?&]preset=(core|full)/i.exec(location.search);
      if (match) preset = match[1].toLowerCase();
    }
    return preset;
  }

  const activePresetName = detectInitialPreset();

  const CONFIG = (typeof window !== 'undefined' && window.CONFIG) ? window.CONFIG : {};
  CONFIG.flags = Object.assign({}, PRESETS[activePresetName]);

  // Support granular URL overrides: ?flag_cutscenes=0
  if (typeof location !== 'undefined' && location.search) {
    FLAG_KEYS.forEach(k => {
      const re = new RegExp(`[?&]flag_${k}=([01]|true|false)`, 'i');
      const m = re.exec(location.search);
      if (m) {
        CONFIG.flags[k] = (m[1] === '1' || m[1].toLowerCase() === 'true');
      }
    });
  }

  function getFlag(name) {
    if (!CONFIG || !CONFIG.flags) return false;
    return !!CONFIG.flags[name];
  }

  function setPreset(name) {
    if (!PRESETS[name]) return;
    Object.assign(CONFIG.flags, PRESETS[name]);
  }

  function getActivePreset() {
    const isCore = FLAG_KEYS.every(k => CONFIG.flags[k] === false);
    if (isCore) return 'core';
    const isFull = FLAG_KEYS.every(k => CONFIG.flags[k] === true);
    if (isFull) return 'full';
    return 'custom';
  }

  const Flags = {
    FLAG_KEYS,
    PRESETS,
    CONFIG,
    getFlag,
    setPreset,
    getActivePreset
  };

  if (typeof window !== 'undefined') {
    window.Flags = Flags;
    window.getFlag = getFlag;
    if (!window.CONFIG) window.CONFIG = CONFIG;
    else window.CONFIG.flags = CONFIG.flags;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.Flags = Flags;
    globalThis.getFlag = getFlag;
    if (!globalThis.CONFIG) globalThis.CONFIG = CONFIG;
    else globalThis.CONFIG.flags = CONFIG.flags;
  }
})();
