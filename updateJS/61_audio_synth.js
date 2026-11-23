// updateJS/61_audio_synth.js
// Unified Nihilore.com CC BY 4.0 Soundtrack BGM Engine & Crisp Combat/UI SFX
// Removes procedural oscillator ambient drones ("bacteria music") in favor of orchestral Nihilore tracks.

const MathgicAudio = (() => {
  const BGM_TRACKS = {
    menu: { id: 'menu', url: 'audio/nihilore_lore.mp3', title: 'Lore', artist: 'Nihilore' },
    cutscene: { id: 'cutscene', url: 'audio/nihilore_lore.mp3', title: 'Lore', artist: 'Nihilore' },
    map: { id: 'map', url: 'audio/nihilore_lore.mp3', title: 'Lore', artist: 'Nihilore' },
    world: { id: 'world', url: 'audio/nihilore_woods.mp3', title: 'The Woods Shall Wave on Mountains', artist: 'Nihilore' },
    dungeon: { id: 'dungeon', url: 'audio/nihilore_iridal.mp3', title: 'Iridal', artist: 'Nihilore' }
  };

  let ctx = null;
  let sfxEnabled = true;
  let sfxVolume = 0.8;
  let bgmEnabled = true;
  let bgmVolume = 0.45;
  let currentTrackKey = 'menu';
  let currentAudioEl = null;
  let fadeTimer = null;
  let gestureBound = false;

  try {
    if (typeof localStorage !== 'undefined') {
      const saved = JSON.parse(localStorage.getItem('mathgic_audio_prefs') || 'null');
      if (saved && typeof saved === 'object') {
        if (typeof saved.bgmEnabled === 'boolean') bgmEnabled = saved.bgmEnabled;
        if (typeof saved.bgmVolume === 'number') bgmVolume = Math.max(0, Math.min(1, saved.bgmVolume));
        if (typeof saved.sfxEnabled === 'boolean') sfxEnabled = saved.sfxEnabled;
        if (typeof saved.sfxVolume === 'number') sfxVolume = Math.max(0, Math.min(1, saved.sfxVolume));
      }
    }
  } catch (e) {}

  function savePrefs() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('mathgic_audio_prefs', JSON.stringify({
          bgmEnabled, bgmVolume, sfxEnabled, sfxVolume
        }));
      }
    } catch (e) {}
  }

  function getAudioContext() {
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          ctx = new AudioCtx();
        } catch (e) {}
      }
    }
    if (ctx && ctx.state === 'suspended') {
      try {
        ctx.resume();
      } catch (e) {}
    }
    return ctx;
  }

  function bindUnlockGesture() {
    if (gestureBound || typeof window === 'undefined' || !window.addEventListener) return;
    gestureBound = true;
    const onFirstGesture = () => {
      getAudioContext();
      if (bgmEnabled && currentAudioEl && currentAudioEl.paused) {
        try {
          const p = currentAudioEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (e) {}
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
  }

  function resolveTrackKey(modeOrMood) {
    const raw = String(modeOrMood || '').toLowerCase();
    if (!raw || raw === 'off' || raw === 'stop') return null;
    if (raw.includes('dungeon') || raw === 'dg' || raw === 'tense_dungeon') return 'dungeon';
    if (raw.includes('world') || raw === 'serene_world' || raw === 'pil') return 'world';
    if (raw.includes('map') || raw.includes('peta')) return 'map';
    if (raw.includes('cutscene')) return 'cutscene';
    return 'menu';
  }

  function applyAudioElementVolume(el, targetVol) {
    if (!el) return;
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    const clamped = bgmEnabled ? Math.max(0, Math.min(1, targetVol)) : 0;
    if (typeof setInterval !== 'function') {
      el.volume = clamped;
      return;
    }
    let step = 0;
    const startVol = typeof el.volume === 'number' ? el.volume : 0;
    fadeTimer = setInterval(() => {
      step++;
      const k = Math.min(1, step / 10);
      try {
        el.volume = Math.max(0, Math.min(1, startVol + (clamped - startVol) * k));
      } catch (e) {}
      if (k >= 1) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        if (!bgmEnabled && el && typeof el.pause === 'function') {
          try { el.pause(); } catch (e) {}
        }
      }
    }, 35);
  }

  function setBgmTrack(modeOrMood) {
    const key = resolveTrackKey(modeOrMood);
    if (!key) {
      stopMusic();
      return null;
    }
    currentTrackKey = key;
    const track = BGM_TRACKS[key] || BGM_TRACKS.menu;
    bindUnlockGesture();

    if (typeof Audio !== 'undefined') {
      const sameSrc = currentAudioEl && currentAudioEl._trackUrl === track.url;
      if (!sameSrc) {
        if (currentAudioEl) {
          try { currentAudioEl.pause(); } catch (e) {}
        }
        try {
          const el = new Audio(track.url);
          el.loop = true;
          el.preload = 'none';
          el._trackUrl = track.url;
          el.volume = 0;
          currentAudioEl = el;
        } catch (e) {
          currentAudioEl = null;
        }
      }
      if (currentAudioEl) {
        if (bgmEnabled) {
          try {
            const p = currentAudioEl.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch (e) {}
          applyAudioElementVolume(currentAudioEl, bgmVolume);
        } else {
          try { currentAudioEl.pause(); } catch (e) {}
        }
      }
    }
    return track;
  }

  function setMood(mood) {
    return setBgmTrack(mood);
  }

  function stopMusic() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    if (currentAudioEl) {
      try {
        currentAudioEl.pause();
        currentAudioEl.volume = 0;
      } catch (e) {}
    }
  }

  function setBgmEnabled(enabled) {
    bgmEnabled = !!enabled;
    savePrefs();
    if (!bgmEnabled) {
      stopMusic();
    } else {
      setBgmTrack(currentTrackKey);
    }
  }

  function toggleBgm() {
    setBgmEnabled(!bgmEnabled);
    return bgmEnabled;
  }

  function isBgmEnabled() {
    return bgmEnabled;
  }

  function setBgmVolume(vol) {
    bgmVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    savePrefs();
    if (currentAudioEl && bgmEnabled) {
      try { currentAudioEl.volume = bgmVolume; } catch (e) {}
    }
  }

  function getBgmVolume() {
    return bgmVolume;
  }

  function init() {
    getAudioContext();
    bindUnlockGesture();
    return ctx;
  }

  function stopBgm() {
    stopMusic();
  }

  function getHostSfx() {
    if (typeof window !== 'undefined' && window.Sfx) return window.Sfx;
    if (typeof Sfx !== 'undefined') return Sfx;
    return null;
  }

  function getBgmInfo() {
    const track = BGM_TRACKS[currentTrackKey] || BGM_TRACKS.menu;
    return {
      enabled: bgmEnabled,
      volume: bgmVolume,
      trackKey: currentTrackKey,
      title: track.title,
      trackTitle: track.title,
      artist: track.artist,
      url: track.url,
      source: 'nihilore.com',
      license: 'CC BY 4.0 (nihilore.com)',
      credit: `Music by ${track.artist} (nihilore.com) — CC BY 4.0`
    };
  }

  function syncWithGlobalSfx(enabled, vol) {
    const hostSfx = getHostSfx();
    if (hostSfx) {
      if (typeof enabled === 'boolean' && hostSfx.isEnabled && hostSfx.isEnabled() !== enabled) {
        if (hostSfx.setEnabled) hostSfx.setEnabled(enabled, true);
      }
      if (typeof vol === 'number' && hostSfx.setVolume) {
        hostSfx.setVolume(vol, true);
      }
    }
  }

  function setSfxEnabled(enabled, fromSync) {
    sfxEnabled = !!enabled;
    savePrefs();
    if (!fromSync) syncWithGlobalSfx(sfxEnabled, undefined);
  }

  function isSfxEnabled() {
    const hostSfx = getHostSfx();
    if (hostSfx && hostSfx.isEnabled) {
      return hostSfx.isEnabled();
    }
    return sfxEnabled;
  }

  function setSfxVolume(vol, fromSync) {
    sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    savePrefs();
    if (!fromSync) syncWithGlobalSfx(undefined, sfxVolume);
  }

  function getSfxVolume() {
    const hostSfx = getHostSfx();
    if (hostSfx && hostSfx.getVolume) {
      return hostSfx.getVolume();
    }
    return sfxVolume;
  }

  // ---- Clean UI / Combat SFX Chimes ----
  function playUiClick() {
    if (!isSfxEnabled()) return;
    const c = getAudioContext();
    if (!c) return;
    try {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
      gain.gain.setValueAtTime(0.12 * getSfxVolume(), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch (e) {}
  }

  function playBladeClank() {
    if (!isSfxEnabled()) return;
    const c = getAudioContext();
    if (!c) return;
    try {
      const now = c.currentTime;
      const vol = getSfxVolume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(1420, now + 0.04);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
      gain.gain.setValueAtTime(0.22 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch (e) {}
  }

  function playFatalityBoom() {
    if (!isSfxEnabled()) return;
    const c = getAudioContext();
    if (!c) return;
    try {
      const now = c.currentTime;
      const vol = getSfxVolume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(128, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.35);
      gain.gain.setValueAtTime(0.32 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.42);
    } catch (e) {}
  }

  function playWaterDrop() { playUiClick(); }
  function playWind() { playUiClick(); }

  function playLevelUp() {
    if (!isSfxEnabled()) return;
    const c = getAudioContext();
    if (!c) return;
    try {
      const now = c.currentTime;
      const vol = getSfxVolume();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.14 * vol, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.28);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.3);
      });
    } catch (e) {}
  }

  function unlock() {
    getAudioContext();
    setBgmTrack(currentTrackKey);
  }

  return {
    BGM_TRACKS,
    init,
    getAudioContext,
    setBgmTrack,
    setMood,
    stopMusic,
    stopBgm,
    setBgmEnabled,
    toggleBgm,
    isBgmEnabled,
    setBgmVolume,
    getBgmVolume,
    getBgmInfo,
    setSfxEnabled,
    isSfxEnabled,
    setSfxVolume,
    getSfxVolume,
    playUiClick,
    playBladeClank,
    playFatalityBoom,
    playWaterDrop,
    playWind,
    playLevelUp,
    unlock
  };
})();

if (typeof window !== 'undefined') window.MathgicAudio = MathgicAudio;
if (typeof globalThis !== 'undefined') globalThis.MathgicAudio = MathgicAudio;
if (typeof global !== 'undefined') global.MathgicAudio = MathgicAudio;
