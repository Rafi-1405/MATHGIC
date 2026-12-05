/* ---- Audio Back-Compat Shim (Sfx -> MathgicAudio, Spec 3.4, zero own AudioContext) ---- */
const Sfx = (() => {
  function eng() {
    return (
      (typeof window !== 'undefined' && window.MathgicAudio) ||
      (typeof MathgicAudio !== 'undefined' ? MathgicAudio : null)
    );
  }
  function play(t) {
    const a = eng();
    if (!a || !a.isSfxEnabled || !a.isSfxEnabled()) return;
    if (typeof a.playLegacySfx === 'function') a.playLegacySfx(t);
    else if (a.sfx && typeof a.sfx.play === 'function') a.sfx.play(t);
  }
  function setEnabled(en, _fromSync) {
    const b = !!en;
    try {
      localStorage.setItem('mathgic_sfx', b ? '1' : '0');
    } catch (_e) {}
    const a = eng();
    if (a && a.setSfxEnabled) a.setSfxEnabled(b, true);
  }
  function isEnabled() {
    const a = eng();
    return a && a.isSfxEnabled ? !!a.isSfxEnabled() : true;
  }
  function setVolume(v, _fromSync) {
    const n = parseFloat(v);
    if (!Number.isFinite(n)) return;
    const clamped = Math.max(0, Math.min(1, n));
    try {
      localStorage.setItem('mathgic_vol', clamped);
    } catch (_e) {}
    const a = eng();
    if (a && a.setSfxVolume) a.setSfxVolume(clamped, true);
  }
  function getVolume() {
    const a = eng();
    return a && a.getSfxVolume ? a.getSfxVolume() : 0.8;
  }
  function toggle() {
    const next = !isEnabled();
    setEnabled(next);
    if (typeof toast === 'function') toast(next ? 'Suara Aktif' : 'Suara Mati');
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    const _unlockOnce = () => {
      if (typeof AudioHooks !== 'undefined' && AudioHooks.onFirstGesture)
        AudioHooks.onFirstGesture();
    };
    window.addEventListener('pointerdown', _unlockOnce, { once: true, passive: true });
    window.addEventListener('keydown', _unlockOnce, { once: true, passive: true });
  }
  return { _isShim: true, play, toggle, setEnabled, isEnabled, getVolume, setVolume };
})();
if (typeof window !== 'undefined') window.Sfx = Sfx;
if (typeof globalThis !== 'undefined') globalThis.Sfx = Sfx;

/* ---- Settings & Performance (QoL 8, 18) ---- */
const SETTINGS = {
  sound: 1,
  shake: 1,
  scanlines: 1,
  lowHpVignette: 1,
  reducedMotion: 0,
  directExp: 1,
  nonColorCues: 0,
  fontSize: 'M',
  fontIdx: 0,
  fontPx: 0,
  minimap: 1,
  perfMode: -1,
  resourceCheat: 0,
  heroGender: 'm',
  heroHat: 'none',
  heroCos: 'none',
};
let PERF = 0,
  perfManual = -1,
  perfFrameMs = [],
  perfHighTime = 0,
  perfLowTime = 0;

const DEV_FONTS = [
  {
    name: 'Pixel Mix (5 Font Aktif)',
    family: "'Pixellari', 'Perfect DOS VGA 437', monospace",
    bodyFamily: "'Pixel Arial 11', 'Pixellari', monospace",
    mathFamily: "'Perfect DOS VGA 437', 'Pixellari', monospace",
    vhsFamily: "'EAS VHS', 'Pixellari', monospace",
    arcadeFamily: "'Press Start 2P', 'Perfect DOS VGA 437', monospace",
  },
  {
    name: 'Pixellari (RPG Crisp)',
    family: "'Pixellari', monospace",
    bodyFamily: "'Pixellari', monospace",
    mathFamily: "'Perfect DOS VGA 437', monospace",
    vhsFamily: "'Pixellari', monospace",
    arcadeFamily: "'Pixellari', monospace",
  },
  {
    name: 'Pixel Arial 11 (Bersih)',
    family: "'Pixel Arial 11', monospace",
    bodyFamily: "'Pixel Arial 11', monospace",
    mathFamily: "'Perfect DOS VGA 437', monospace",
    vhsFamily: "'Pixel Arial 11', monospace",
    arcadeFamily: "'Pixel Arial 11', monospace",
  },
  {
    name: 'Perfect DOS VGA 437',
    family: "'Perfect DOS VGA 437', monospace",
    bodyFamily: "'Perfect DOS VGA 437', monospace",
    mathFamily: "'Perfect DOS VGA 437', monospace",
    vhsFamily: "'Perfect DOS VGA 437', monospace",
    arcadeFamily: "'Perfect DOS VGA 437', monospace",
  },
  {
    name: 'EAS VHS (Siaran Retro)',
    family: "'EAS VHS', monospace",
    bodyFamily: "'EAS VHS', monospace",
    mathFamily: "'Perfect DOS VGA 437', monospace",
    vhsFamily: "'EAS VHS', monospace",
    arcadeFamily: "'EAS VHS', monospace",
  },
  {
    name: 'Press Start 2P (Arcade)',
    family: "'Press Start 2P', monospace",
    bodyFamily: "'Press Start 2P', monospace",
    mathFamily: "'Press Start 2P', monospace",
    vhsFamily: "'Press Start 2P', monospace",
    arcadeFamily: "'Press Start 2P', monospace",
  },
];
let curFontIdx = 0;

function applyCustomFont(idx) {
  curFontIdx = idx !== undefined ? idx : SETTINGS.fontIdx || 0;
  curFontIdx = ((curFontIdx % DEV_FONTS.length) + DEV_FONTS.length) % DEV_FONTS.length;
  SETTINGS.fontIdx = curFontIdx;
  const f = DEV_FONTS[curFontIdx];
  const bodyFam = f.bodyFamily || "'Pixel Arial 11', 'Pixellari', monospace";
  const root = document.documentElement;
  if (root && root.style) {
    root.style.setProperty('--f-custom', f.family);
    root.style.setProperty('--f-title', f.family);
    root.style.setProperty('--f-body', bodyFam);
    root.style.setProperty('--f-ui', bodyFam);
    if (f.mathFamily) root.style.setProperty('--f-math', f.mathFamily);
    if (f.vhsFamily) root.style.setProperty('--f-vhs', f.vhsFamily);
    if (f.arcadeFamily) root.style.setProperty('--f-arcade', f.arcadeFamily);
  }
  if (document.body) {
    document.body.style.fontFamily = bodyFam;
  }
  const nameEl = document.getElementById('dev-font-name');
  if (nameEl) nameEl.textContent = f.name;
}

function cycleDevFont(dir) {
  curFontIdx = (((curFontIdx + dir) % DEV_FONTS.length) + DEV_FONTS.length) % DEV_FONTS.length;
  SETTINGS.fontIdx = curFontIdx;
  saveSettings();
  applyCustomFont(curFontIdx);
  toast('Font aktif: ' + DEV_FONTS[curFontIdx].name);
}

function setDevFontSize(px) {
  const p = Math.max(10, Math.min(26, parseInt(px) || 15));
  SETTINGS.fontPx = p;
  saveSettings();
  const root = document.documentElement;
  if (root && root.style) {
    root.style.setProperty('--fs', p + 'px');
    root.style.setProperty('--fs-q', p + 2 + 'px');
  }
  if (document.body) {
    document.body.style.fontSize = p + 'px';
  }
  const fsEl = document.getElementById('dev-fs-num');
  if (fsEl) fsEl.textContent = p + 'px';
}

function setPerf(mode) {
  PERF = mode ? 1 : 0;
  const st = $('#st');
  if (st) {
    if (PERF || !SETTINGS.scanlines) st.classList.add('no-crt');
    else st.classList.remove('no-crt');
  }
}
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('mathgic_settings'));
    if (s) Object.assign(SETTINGS, s);
  } catch (e) {}
  applySettings();
}
function saveSettings() {
  try {
    localStorage.setItem('mathgic_settings', JSON.stringify(SETTINGS));
  } catch (e) {}
  applySettings();
}
function applyFontSize() {
  const p =
    typeof SETTINGS !== 'undefined' && SETTINGS.fontPx
      ? SETTINGS.fontPx
      : SETTINGS.fontSize === 'S'
        ? 13
        : SETTINGS.fontSize === 'L'
          ? 17
          : 15;
  const fs = p + 'px';
  const qFs = p + 2 + 'px';
  const root = document.documentElement;
  if (root && root.style) {
    root.style.setProperty('--fs', fs);
    root.style.setProperty('--fs-q', qFs);
  }
  if (document.body) {
    document.body.style.fontSize = fs;
  }
  const st =
    typeof $ === 'function'
      ? $('#st')
      : typeof document !== 'undefined'
        ? document.getElementById('st')
        : null;
  if (st && st.style) {
    st.style.setProperty('--fs', fs);
    st.style.setProperty('--fs-q', qFs);
  }
  const pn =
    typeof $ === 'function'
      ? $('#pn')
      : typeof document !== 'undefined'
        ? document.getElementById('pn')
        : null;
  if (pn && pn.style) {
    pn.style.setProperty('--fs', fs);
  }
}
function cycleFontSize() {
  const cur = typeof SETTINGS !== 'undefined' && SETTINGS.fontSize ? SETTINGS.fontSize : 'M';
  const next = cur === 'S' ? 'M' : cur === 'M' ? 'L' : 'S';
  SETTINGS.fontSize = next;
  SETTINGS.fontPx = 0;
  saveSettings();
  applyFontSize();
  openSettings('display');
}
function applySettings() {
  applyFontSize();
  applyCustomFont();
  const st = typeof $ === 'function' ? $('#st') : null;
  if (st) {
    if (!SETTINGS.scanlines) st.classList.add('no-crt');
    else if (!PERF) st.classList.remove('no-crt');
    if (!SETTINGS.lowHpVignette) st.classList.add('no-vignette');
    else st.classList.remove('no-vignette');
  }
  if (SETTINGS.perfMode !== -1) setPerf(SETTINGS.perfMode);
  applyHudCollapsedState();
}

function applyHudCollapsedState() {
  if (typeof document === 'undefined') return false;
  const hud = document.getElementById('hud');
  const collapsed = Boolean(typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.hudCollapsed);
  if (hud && hud.classList && hud.classList.toggle)
    hud.classList.toggle('hud-collapsed', collapsed);
  const btn = document.getElementById('hud-collapse-btn');
  if (btn && btn.setAttribute) {
    btn.setAttribute('aria-pressed', collapsed ? 'true' : 'false');
    btn.title = collapsed ? 'Perluas HUD' : 'Perkecil HUD';
  }
  return collapsed;
}

function toggleHudCollapse(force) {
  if (typeof SETTINGS === 'undefined' || !SETTINGS) return false;
  SETTINGS.hudCollapsed =
    typeof force === 'boolean' ? (force ? 1 : 0) : SETTINGS.hudCollapsed ? 0 : 1;
  if (typeof saveSettings === 'function') saveSettings();
  else applyHudCollapsedState();
  return Boolean(SETTINGS.hudCollapsed);
}

const FieldWindow = (function () {
  const TABS = [
    { id: 'codex', label: 'Kodeks', title: 'Kodeks Rumus', featId: 'codex', ico: 'book' },
    { id: 'mistakes', label: 'Revisi', title: 'Revisi Kesalahan', featId: null, ico: 'scroll' },
    {
      id: 'wardrobe',
      label: 'Lemari',
      title: 'Lemari Arjuna',
      featId: 'wardrobe',
      ico: 'wardrobe',
    },
    { id: 'theta', label: 'Theta', title: 'Panduan Theta', featId: null, ico: 'theta' },
  ];
  let _open = false;
  let _minimized = false;
  let _activeTab = 'codex';
  let _suppressCloseReset = false;

  const _ic = (n, sz, col) =>
    typeof ico === 'function' ? ico(n, sz || 12, col || 'currentColor') : '';
  const _norm = (id) => {
    if (id === 'review') return 'mistakes';
    return TABS.some((t) => t.id === id) ? id : 'codex';
  };
  const _getMistakeCount = () => {
    if (typeof S === 'undefined' || !S) return 0;
    if (Array.isArray(S.review)) return S.review.length;
    if (Array.isArray(S.mistakes)) return S.mistakes.length;
    return 0;
  };
  const _isLocked = (tab) => {
    if (!tab || !tab.featId) return false;
    return false;
  };

  function shouldWrap(tabId) {
    if (!_open || _minimized) return false;
    if (
      typeof UIDebugger !== 'undefined' ||
      (typeof window !== 'undefined' && window.__UI_DEBUGGER_ACTIVE)
    )
      return false;
    return true;
  }

  function refreshBadge() {
    if (typeof document === 'undefined') return 0;
    const n = _getMistakeCount();
    const el = document.getElementById('hud-field-badge');
    if (el) {
      el.textContent = n > 99 ? '99+' : String(n);
      el.style.display = n > 0 ? 'inline-flex' : 'none';
    }
    return n;
  }

  function updateDock() {
    if (typeof document === 'undefined') return;
    const dock = document.getElementById('field-win-dock');
    if (!dock) return;
    if (!_open || !_minimized) {
      dock.style.display = 'none';
      dock.innerHTML = '';
      return;
    }
    const spec = TABS.find((t) => t.id === _activeTab) || TABS[0];
    dock.innerHTML = `<button type="button" class="wood field-dock-restore" onclick="FieldWindow.restore()">${_ic(spec.ico, 12, '#fff2c6')} Buku: ${spec.label}</button><button type="button" class="field-dock-close" onclick="FieldWindow.close()" title="Tutup Buku">X</button>`;
    dock.style.display = 'inline-flex';
  }

  function wrapHtml(tabId, innerHtml) {
    const cur = _norm(tabId || _activeTab);
    _activeTab = cur;
    const spec = TABS.find((t) => t.id === cur) || TABS[0];
    const mCount = _getMistakeCount();
    const tabBtns = TABS.map((t) => {
      const locked = _isLocked(t);
      const isAct = t.id === cur;
      const badge =
        t.id === 'mistakes' && mCount > 0
          ? `<span class="field-win-tab-badge">${mCount}</span>`
          : '';
      const lockMark = locked ? _ic('lock', 10, 'currentColor') : '';
      return `<button type="button" class="field-win-tab${isAct ? ' is-active' : ''}${locked ? ' is-locked' : ''}" data-field-tab="${t.id}" onclick="FieldWindow.open('${t.id}')">${_ic(t.ico, 11, isAct ? '#fff7de' : '#5c2f10')}${t.label}${lockMark}${badge}</button>`;
    }).join('');
    return `<div class="field-win-shell" data-field-active="${cur}">
      <div class="field-win-bar">
        <div class="field-win-title">${_ic('book', 13, '#ffd84a')} <span>Buku Ekspedisi · ${spec.title}</span></div>
        <div class="field-win-ctrls">
          <button type="button" class="field-win-ctrl" onclick="FieldWindow.minimize()" title="Kecilkan Jendela">_</button>
          <button type="button" class="field-win-ctrl" onclick="FieldWindow.close()" title="Tutup [Esc]">X</button>
        </div>
      </div>
      <div class="field-win-tabs">${tabBtns}</div>
      <div class="field-win-content">${innerHtml}</div>
    </div>`;
  }

  function open(tabId) {
    const norm = _norm(tabId || _activeTab);
    if (
      typeof MainMenu !== 'undefined' &&
      MainMenu.isPauseOpen &&
      MainMenu.isPauseOpen() &&
      MainMenu.closePauseCompass
    ) {
      MainMenu.closePauseCompass();
    }
    _activeTab = norm;
    _open = true;
    _minimized = false;
    updateDock();
    refreshBadge();

    if (norm === 'codex' && typeof cdx === 'function') cdx();
    else if (norm === 'mistakes' && typeof reviewBook === 'function') reviewBook();
    else if (
      norm === 'wardrobe' &&
      typeof MCoinWardrobe !== 'undefined' &&
      MCoinWardrobe.openWardrobe
    )
      MCoinWardrobe.openWardrobe();
    else if (norm === 'theta' && typeof ThetaCompanion !== 'undefined' && ThetaCompanion.openGuide)
      ThetaCompanion.openGuide(null, { fromFieldWindow: true });
    return true;
  }

  function minimize() {
    if (!_open) return false;
    _minimized = true;
    _suppressCloseReset = true;
    if (typeof cl === 'function') cl(null, true);
    _suppressCloseReset = false;
    updateDock();
    return true;
  }

  function restore() {
    if (!_open && !_minimized) return open(_activeTab);
    return open(_activeTab);
  }

  function close(silentResetOnly) {
    _open = false;
    _minimized = false;
    updateDock();
    if (!silentResetOnly && typeof MO !== 'undefined' && MO && typeof cl === 'function') {
      cl(null, true);
    }
    return true;
  }

  function toggle(tabId) {
    if (_open && !_minimized && (!tabId || _norm(tabId) === _activeTab)) {
      return close();
    }
    if (_open && _minimized && !tabId) {
      return restore();
    }
    return open(tabId || _activeTab);
  }

  function onExternalPanelClose() {
    if (_suppressCloseReset) return;
    _open = false;
    _minimized = false;
    updateDock();
  }

  return {
    TABS,
    getTabIds: () => TABS.map((t) => t.id),
    getActiveTab: () => _activeTab,
    isOpen: () => _open && !_minimized,
    isMinimized: () => _open && _minimized,
    shouldWrap,
    wrapHtml,
    open,
    minimize,
    restore,
    close,
    toggle,
    refreshBadge,
    updateDock,
    onExternalPanelClose,
  };
})();
window.toggleHudCollapse = toggleHudCollapse;
window.FieldWindow = FieldWindow;
var _curSettingsTab = typeof _curSettingsTab !== 'undefined' ? _curSettingsTab : 'audio';
function openSettings(tab) {
  if (tab) _curSettingsTab = tab;
  const s = SETTINGS;
  const t = _curSettingsTab;
  const vol = typeof Sfx !== 'undefined' && Sfx.getVolume ? Math.round(Sfx.getVolume() * 100) : 80;
  const _ic = (n, sz, col) =>
    typeof ico === 'function' ? ico(n, sz || 14, col || 'currentColor') : '';

  let tabBody = '';
  if (t === 'audio') {
    const bgmInfo =
      typeof MathgicAudio !== 'undefined' && MathgicAudio.getBgmInfo
        ? MathgicAudio.getBgmInfo()
        : {
            enabled: true,
            volume: 0.55,
            trackTitle: 'Sequenced Score',
            credit: 'Mathgic Sequenced Score',
          };
    const bgmOn = !!bgmInfo.enabled;
    const bgmVol = Math.round((bgmInfo.volume != null ? bgmInfo.volume : 0.55) * 100);
    const classOn =
      typeof MathgicAudio !== 'undefined' && MathgicAudio.isClassroomMode
        ? MathgicAudio.isClassroomMode()
        : false;
    const engOn =
      typeof MathgicAudio !== 'undefined' && MathgicAudio.isEngineEnabled
        ? MathgicAudio.isEngineEnabled()
        : true;
    tabBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:2px 0;border-bottom:1px solid rgba(244,214,75,0.16)">
        <span style="font-weight:600;font-size:12px">Efek Suara (SFX)</span>
        <button onclick="Sfx.toggle();openSettings('audio')" style="padding:3px 10px;font-size:11px;display:inline-flex;align-items:center;gap:5px">${_ic(Sfx.isEnabled() ? 'soundOn' : 'soundOff', 13, Sfx.isEnabled() ? '#1fd0c4' : '#ff8a8a')} ${Sfx.isEnabled() ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:2px 0;border-bottom:1px solid rgba(244,214,75,0.16)">
        <span style="font-weight:600;font-size:12px">Volume Suara: <b class="go" id="vol-txt">${vol}%</b></span>
        <input type="range" id="vol-slider" min="0" max="100" value="${vol}" style="width:120px;margin:2px 0;cursor:pointer"
          oninput="Sfx.setVolume(this.value/100);const el=$('#vol-txt');if(el)el.textContent=this.value+'%'"
          onchange="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ui_click');else Sfx.play('click')">
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:2px 0;border-bottom:1px solid rgba(244,214,75,0.16)">
        <span style="font-weight:600;font-size:12px;display:inline-flex;align-items:center;gap:5px">${_ic('music', 13, '#1fd0c4')} Musik Latar (BGM)</span>
        <button onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.toggleBgm)MathgicAudio.toggleBgm();openSettings('audio')" style="padding:3px 10px;font-size:11px;display:inline-flex;align-items:center;gap:5px">${_ic(bgmOn ? 'soundOn' : 'soundOff', 13, bgmOn ? '#1fd0c4' : '#ff8a8a')} ${bgmOn ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:2px 0;border-bottom:1px solid rgba(244,214,75,0.16)">
        <span style="font-weight:600;font-size:12px">Volume BGM: <b class="go" id="bgm-vol-txt">${bgmVol}%</b></span>
        <input type="range" id="bgm-vol-slider" min="0" max="100" value="${bgmVol}" style="width:120px;margin:2px 0;cursor:pointer"
          oninput="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.bus&&MathgicAudio.bus.set)MathgicAudio.bus.set('music',this.value/100);const el=$('#bgm-vol-txt');if(el)el.textContent=this.value+'%'">
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:2px 0;border-bottom:1px solid rgba(244,214,75,0.16)">
        <span style="font-weight:600;font-size:12px">Mode Kelas (Musik Mati, SFX 40%)</span>
        <button onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.setClassroomMode)MathgicAudio.setClassroomMode(!MathgicAudio.isClassroomMode());openSettings('audio')" style="padding:3px 10px;font-size:11px;display:inline-flex;align-items:center;gap:5px">${classOn ? 'Aktif' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:2px 0;border-bottom:1px solid rgba(244,214,75,0.16)">
        <span style="font-weight:600;font-size:12px">Mesin Audio</span>
        <button onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.setEngineEnabled)MathgicAudio.setEngineEnabled(!MathgicAudio.isEngineEnabled());openSettings('audio')" style="padding:3px 10px;font-size:11px;display:inline-flex;align-items:center;gap:5px">${engOn ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="font-size:10px;color:#b8cfd4;padding:3px 0;border-bottom:1px solid rgba(244,214,75,0.16);text-align:center">Trek aktif: <b style="color:#f5db67">${bgmInfo.trackTitle || bgmInfo.trackKey || 'Tidak aktif'}</b> · ${bgmInfo.credit || 'Mathgic Adaptive Score'}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:30px;padding:3px 0;flex-wrap:wrap;gap:4px">
        <span style="font-weight:600;font-size:12px">Uji Suara</span>
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          <button onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ui_click')" style="padding:3px 8px;font-size:10.5px;display:inline-flex;align-items:center;gap:3px">${_ic('play', 11, '#f4d64b')} Klik</button>
          <button onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ach_unlock')" style="padding:3px 8px;font-size:10.5px;display:inline-flex;align-items:center;gap:3px">${_ic('trophy', 11, '#f4d64b')} Menang</button>
          <button onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ui_open')" style="padding:3px 8px;font-size:10.5px;display:inline-flex;align-items:center;gap:3px">${_ic('wind', 11, '#1fd0c4')} Angin</button>
          <button onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('pickup_heal')" style="padding:3px 8px;font-size:10.5px;display:inline-flex;align-items:center;gap:3px">${_ic('droplet', 11, '#1fd0c4')} Air</button>
          <button onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('hit_light')" style="padding:3px 8px;font-size:10.5px;display:inline-flex;align-items:center;gap:3px">${_ic('sword', 11, '#f4d64b')} Pedang</button>
        </div>
      </div>`;
  } else if (t === 'display') {
    tabBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:4px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Gaya Font</span>
        <div style="display:flex;align-items:center;gap:4px">
          <button onclick="cycleDevFont(-1);openSettings()" style="padding:2px 8px" title="Font Sebelumnya">${_ic('arrowLeft', 12, '#f4d64b')}</button>
          <span style="font-size:11px;font-weight:700;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${(DEV_FONTS[curFontIdx] || DEV_FONTS[0]).name}</span>
          <button onclick="cycleDevFont(1);openSettings()" style="padding:2px 8px" title="Font Berikutnya">${_ic('arrowRight', 12, '#f4d64b')}</button>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:4px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Ukuran Font (<b class="go">${SETTINGS.fontPx || 15}px</b>)</span>
        <input type="range" min="11" max="24" value="${SETTINGS.fontPx || 15}" oninput="setDevFontSize(+this.value);const el=$('#pn .go');if(el)el.textContent=this.value+'px'" style="width:110px;cursor:pointer">
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:3px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Garis Layar (CRT)</span>
        <button onclick="SETTINGS.scanlines=SETTINGS.scanlines?0:1;saveSettings();openSettings()">${s.scanlines ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:3px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Vignette Darah Rendah</span>
        <button onclick="SETTINGS.lowHpVignette=SETTINGS.lowHpVignette?0:1;saveSettings();openSettings()">${s.lowHpVignette ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:3px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Guncangan Layar</span>
        <button onclick="SETTINGS.shake=SETTINGS.shake?0:1;saveSettings();openSettings()">${s.shake ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:3px 0">
        <span style="font-weight:600;font-size:13px">Kurangi Gerakan</span>
        <button onclick="SETTINGS.reducedMotion=SETTINGS.reducedMotion?0:1;saveSettings();openSettings()">${s.reducedMotion ? 'Nyala' : 'Mati'}</button>
      </div>`;
  } else if (t === 'controls') {
    tabBody = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;font-size:12px;padding:4px 0">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('compass', 13, '#1fd0c4')} Gerak</span>
          <b class="go" style="font-size:11.5px">WASD / Panah</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('bolt', 13, '#f4d64b')} Dash</span>
          <b class="go" style="font-size:11.5px">Shift / Spasi</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('scroll', 13, '#1fd0c4')} Interaksi</span>
          <b class="go" style="font-size:11.5px">E</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('map', 13, '#1fd0c4')} Peta Dunia</span>
          <b class="go" style="font-size:11.5px">M</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('book', 13, '#f4d64b')} Buku Ekspedisi</span>
          <b class="go" style="font-size:11.5px">B</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('codex', 13, '#f4d64b')} Kodeks / Revisi</span>
          <b class="go" style="font-size:11.5px">C / R</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('crossedSwords', 13, '#f4d64b')} Target Musuh</span>
          <b class="go" style="font-size:11.5px">1-4 / Klik Kartu</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('wind', 13, '#1fd0c4')} Kabur</span>
          <b class="go" style="font-size:11.5px">F</b>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(2,12,19,0.55);border-radius:4px;border:1px solid rgba(244,214,75,0.2)">
          <span style="font-weight:600;display:inline-flex;align-items:center;gap:6px">${_ic('pause', 13, '#f4d64b')} Kompas / Jeda</span>
          <b class="go" style="font-size:11.5px">Esc / P</b>
        </div>
      </div>`;
  } else if (t === 'gameplay') {
    tabBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:4px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Penjelasan Soal</span>
        <button onclick="SETTINGS.directExp=SETTINGS.directExp?0:1;saveSettings();openSettings()">${s.directExp !== 0 ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:4px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Penanda Non-Warna</span>
        <button onclick="SETTINGS.nonColorCues=SETTINGS.nonColorCues?0:1;saveSettings();openSettings()">${s.nonColorCues ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:4px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Tampilan Minimap</span>
        <button onclick="togMinimap();openSettings()">${s.minimap !== 0 ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:4px 0;border-bottom:1px solid rgba(244,214,75,0.18)">
        <span style="font-weight:600;font-size:13px">Getaran Sentuh</span>
        <button onclick="SETTINGS.vibrate=SETTINGS.vibrate?0:1;saveSettings();openSettings()">${s.vibrate ? 'Nyala' : 'Mati'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:34px;padding:4px 0">
        <span style="font-weight:600;font-size:13px">Posisi Keypad</span>
        <button onclick="cycleHandMode()">${s.handMode === 'right' ? 'Kanan' : s.handMode === 'left' ? 'Kiri' : 'Tengah'}</button>
      </div>`;
  } else if (t === 'system') {
    const syncInf =
      typeof Telemetry !== 'undefined' && Telemetry.getSyncStats
        ? Telemetry.getSyncStats()
        : null;
    const hasPrev = (() => {
      try { return !!localStorage.getItem('mathgic_save_prev'); } catch (_e) { return false; }
    })();
    const hasCorrupt = (() => {
      try { return !!localStorage.getItem('mathgic_save_corrupt'); } catch (_e) { return false; }
    })();
    const saveStateText =
      _saveHealth.quotaError
        ? 'Penuh (QuotaExceeded)'
        : _saveHealth.recoveredFromBackup
          ? 'Dipulihkan dari Cadangan'
          : hasCorrupt
            ? 'Normal (ada file rusak dikarantina)'
            : 'Normal';
    const saveStateCol =
      _saveHealth.quotaError ? '#ff8a8a' : _saveHealth.recoveredFromBackup ? '#f4d64b' : '#6bcb77';
    const lastSyncStr = syncInf && syncInf.lastSuccessTs
      ? syncInf.lastSuccessTs.slice(11, 19) + ' UTC (' + (syncInf.lastTransport || 'ok') + ')'
      : 'Belum terkirim';
    const pendCount = syncInf
      ? (syncInf.queuedPayloads || 0) + (syncInf.hasExitBackup ? 1 : 0)
      : 0;
    const evCount = syncInf ? syncInf.bufferedEvents || 0 : 0;
    const errLine = syncInf && syncInf.lastError
      ? `<div style="font-size:10px;color:#ff9b9b;margin-top:2px">Error terakhir: ${syncInf.lastError}</div>`
      : '';
    tabBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:3px 0;border-bottom:1px solid rgba(244,214,75,0.16)">
        <span style="font-weight:600;font-size:12px">Mode Kinerja</span>
        <div style="display:flex;gap:3px">
          <button ${s.perfMode === -1 ? 'class=go' : ''} style="padding:3px 7px;font-size:11px" onclick="SETTINGS.perfMode=-1;saveSettings();openSettings()">Auto (${typeof PERF !== 'undefined' && PERF ? 'Hemat' : 'Tinggi'})</button>
          <button ${s.perfMode === 0 ? 'class=go' : ''} style="padding:3px 7px;font-size:11px" onclick="SETTINGS.perfMode=0;saveSettings();openSettings()">Tinggi</button>
          <button ${s.perfMode === 1 ? 'class=go' : ''} style="padding:3px 7px;font-size:11px" onclick="SETTINGS.perfMode=1;saveSettings();openSettings()">Hemat</button>
        </div>
      </div>
      <div style="padding:6px 8px;margin:5px 0;background:rgba(2,12,19,0.62);border:1px solid rgba(31,208,196,0.32);border-radius:4px;font-size:10.5px;line-height:1.45;text-align:left">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <span>PID: <b style="color:#f5db67;font-family:var(--f-math)">${PID || (syncInf && Telemetry.getPlayerId ? Telemetry.getPlayerId() : '-')}</b> · Log: <b style="color:#e9dfc7;font-family:var(--f-math)">${(LOG && LOG.length) || 0}</b></span>
          <span style="color:${saveStateCol};font-weight:700">${saveStateText}</span>
        </div>
        <div style="color:#c6ddd8;margin-top:2px">
          Sheet terakhir: <b style="color:#e9dfc7">${lastSyncStr}</b> · Terkirim: <b style="color:#6bcb77;font-family:var(--f-math)">${(syncInf && syncInf.totalSentCount) || 0}</b>
        </div>
        <div style="color:#c6ddd8">
          Antrean offline: <b style="color:${pendCount > 0 ? '#f4d64b' : '#6bcb77'};font-family:var(--f-math)">${pendCount}</b> · Buffer event: <b style="font-family:var(--f-math)">${evCount}</b> · Gagal: <b style="color:${syncInf && syncInf.failedSubmissionCount > 0 ? '#ff8a8a' : '#c6ddd8'};font-family:var(--f-math)">${(syncInf && syncInf.failedSubmissionCount) || 0}</b>
        </div>
        ${errLine}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:3px 0;border-bottom:1px solid rgba(244,214,75,0.16);flex-wrap:wrap;gap:4px">
        <span style="font-weight:600;font-size:12px">Sinkron Spreadsheet</span>
        <button class="go" style="padding:3px 10px;font-size:11px" onclick="syncTelemetryNow(true)">${_ic('refresh', 12, '#f5db67')} Kirim Sekarang</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:3px 0;border-bottom:1px solid rgba(244,214,75,0.16);flex-wrap:wrap;gap:4px">
        <span style="font-weight:600;font-size:12px">Cadangan &amp; Ekspor</span>
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          <button style="padding:3px 8px;font-size:10.5px" onclick="exportSave()">Ekspor JSON</button>
          <button style="padding:3px 8px;font-size:10.5px" onclick="importSave()">Impor JSON</button>
          <button style="padding:3px 8px;font-size:10.5px" onclick="csv()">CSV</button>
          ${hasPrev ? '<button style="padding:3px 8px;font-size:10.5px" onclick="restoreBackupSave()">Pulihkan Backup</button>' : ''}
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;min-height:28px;padding:3px 0;flex-wrap:wrap;gap:4px">
        <span style="font-weight:600;font-size:12px">Pemeliharaan</span>
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          <button onclick="S.tips={};save();toast('Tips panduan di-reset!');" style="padding:3px 8px;font-size:10.5px">${_ic('refresh', 11, '#1fd0c4')} Reset Tips</button>
          <button onclick="resetP()" style="color:#ff8a8a;border-color:#ff5252;padding:3px 9px;font-size:10.5px;font-weight:700">${_ic('trash', 11, '#ff8a8a')} Hapus Save</button>
        </div>
      </div>`;
  }

  const gearIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.getGearSVG
      ? MathgicIcons.getGearSVG(18)
      : _ic('gear', 18, '#f4d64b');
  const cmCfg =
    typeof UILayoutConfig !== 'undefined' &&
    UILayoutConfig.CONFIG &&
    UILayoutConfig.CONFIG.coreModals
      ? UILayoutConfig.CONFIG.coreModals
      : {};
  const setStyle =
    typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildPanelStyleAttr
      ? UILayoutConfig.buildPanelStyleAttr({
          scale: cmCfg.settingsScale,
          offsetX: cmCfg.settingsOffsetX,
          offsetY: cmCfg.settingsOffsetY,
        })
      : '';
  pn(`<div class="ui-fixed-panel compass-themed-panel" data-ui-el="coreModals.modalPanel"${setStyle ? ` style="${setStyle}"` : ''}>
    <div style="flex-shrink:0">
      <div class="ui-panel-title" data-ui-el="coreModals.modalTitle" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <h3 style="margin:0;font-size:15px;display:flex;align-items:center;gap:6px">${gearIco} Pengaturan <small style="font-size:11px;opacity:0.6;font-weight:normal">(Esc)</small></h3>
      </div>
      <div style="display:flex;gap:4px;margin-bottom:7px;justify-content:center;flex-wrap:nowrap">
        <button ${t === 'audio' ? 'class=go' : ''} style="flex:1;min-width:54px;padding:5px 2px;font-size:11px;font-weight:600" onclick="openSettings('audio')">Audio</button>
        <button ${t === 'display' ? 'class=go' : ''} style="flex:1;min-width:54px;padding:5px 2px;font-size:11px;font-weight:600" onclick="openSettings('display')">Grafik</button>
        <button ${t === 'controls' ? 'class=go' : ''} style="flex:1;min-width:54px;padding:5px 2px;font-size:11px;font-weight:600" onclick="openSettings('controls')">Kontrol</button>
        <button ${t === 'gameplay' ? 'class=go' : ''} style="flex:1;min-width:54px;padding:5px 2px;font-size:11px;font-weight:600" onclick="openSettings('gameplay')">Gameplay</button>
        <button ${t === 'system' ? 'class=go' : ''} style="flex:1;min-width:54px;padding:5px 2px;font-size:11px;font-weight:600" onclick="openSettings('system')">Data</button>
      </div>
    </div>
    <div class="card ui-fixed-body" data-ui-el="coreModals.modalBody" style="margin:0;padding:8px 12px;justify-content:flex-start">
      ${tabBody}
    </div>
    <div class="ui-fixed-footer" data-ui-el="coreModals.modalFooter">
      <button class="wood" onclick="cl()">${T.close}</button>
    </div>
  </div>`);
}
window.openSettings = openSettings;
/* ---- Contextual Tips (QoL 9) ---- */
function tip(id, text) {
  if (!S) return;
  if (!S.tips) S.tips = {};
  if (S.tips[id]) return;
  S.tips[id] = 1;
  save();
  toast(text);
}

/* ---- Objective Tracker (QoL 10) ---- */
function nextGoal(c) {
  if (!S || !S.c || !S.c[c]) return '';
  const C = S.c[c];
  if (C.act) return 'Pohon telah aktif · Jelajahi benua lain';
  if (C.cnt >= CF.target[c]) return 'Energi cukup! Aktifkan Pohon di menu';
  for (let t = 0; t < 5; t++) {
    if (C.pz.length < CF.need[c][t])
      return `Selesaikan Teka-teki (${C.pz.length}/${CF.need[c][t]})`;
    if (!bought(c, t)) return `Beli Dungeon Tier ${t + 1} (${CF.cost[c][t]} serpihan)`;
    if (!C.cl[t]) return `Selesaikan Dungeon Tier ${t + 1} (min ${CD.thr[t]} pt)`;
  }
  return `Kumpulkan poin pohon (${fmt(C.cnt)}/${fmt(CF.target[c])})`;
}

/* ---- Preferences (QoL 1) ---- */
function savePrefs() {
  try {
    localStorage.setItem('mathgic_prefs', JSON.stringify({ hintOn, tempo }));
  } catch (e) {}
}
function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem('mathgic_prefs'));
    if (p) {
      if (p.hintOn !== undefined) hintOn = p.hintOn ? 1 : 0;
      if (p.tempo !== undefined) tempo = +p.tempo || 0;
    }
  } catch (e) {}
}

/* ---- Draft Clear Long Press (QoL 6) ---- */
let clrTimer = null,
  clrFired = false;
function startClearTimer() {
  clrFired = false;
  clrTimer = setTimeout(() => {
    clrFired = true;
    const ce = cur();
    if (ce) {
      ce.dr = '';
      const el = $('#dr');
      if (el) el.textContent = '';
      const prev = $('#dr-prev');
      if (prev) prev.innerHTML = '';
      toast('Draft dibersihkan');
    }
  }, 450);
}
function endClearTimer() {
  if (clrTimer) {
    clearTimeout(clrTimer);
    clrTimer = null;
  }
}
function cancelClearTimer() {
  if (clrTimer) {
    clearTimeout(clrTimer);
    clrTimer = null;
  }
}
function shortKpBack() {
  if (!clrFired) kp('⌫');
}

/* ---- Draft Preview Helper (QoL 17) ---- */
function getDraftPreview(e) {
  if (!e || !e.dr) return '';
  if (e.pr.k == 'set') {
    const parts = e.dr.split(',').map((s) => num(s.trim()));
    if (parts.some(isNaN)) return '<span class="bad">format belum dikenali</span>';
    return `= [${parts.map(r2).join(', ')}]`;
  }
  const v = num(e.dr);
  if (isNaN(v)) return '<span class="bad">format belum dikenali</span>';
  return `= ${r2(v)}`;
}

/* ---- Save Backup & Restore with SHA-256 Tamper Signature (QoL 19) ---- */
const SAVE_SALT = 'mathgic_salt_v1#2026';
const _saveHealth = {
  lastSaveTs: null,
  recoveredFromBackup: false,
  quotaError: false,
  lastError: null,
};
let _pendingImportPayload = null;

function _sha256FallbackHex(str) {
  const bytes =
    typeof TextEncoder !== 'undefined'
      ? Array.from(new TextEncoder().encode(str))
      : Array.from(unescape(encodeURIComponent(str))).map((c) => c.charCodeAt(0));
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  for (let s = 24; s >= 0; s -= 8) bytes.push((hi >>> s) & 0xff);
  for (let s = 24; s >= 0; s -= 8) bytes.push((lo >>> s) & 0xff);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Int32Array(64);
  for (let i = 0; i < bytes.length; i += 64) {
    for (let j = 0; j < 16; j++) {
      w[j] = (bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3];
    }
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

async function hashPayload(str) {
  const input = str + SAVE_SALT;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    try {
      const buf = new TextEncoder().encode(input);
      const hashBuf = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch (_e) {}
  }
  return _sha256FallbackHex(input);
}

async function parseAndValidateSaveText(rawText) {
  const obj = JSON.parse(String(rawText || ''));
  if (!obj || typeof obj !== 'object') throw new Error('File save kosong atau tidak valid.');
  // Signed envelope from exportSave()
  if (obj.payload && obj.signature) {
    const expectedSig = await hashPayload(obj.payload);
    if (expectedSig !== obj.signature) {
      throw new Error('Save file is corrupted or has been modified.');
    }
    const data = JSON.parse(obj.payload);
    if (!data || !data.save || !Array.isArray(data.save.c) || data.save.c.length !== 5) {
      throw new Error('Struktur data save tidak sesuai.');
    }
    return { data, payloadStr: obj.payload, signed: true };
  }
  // Legacy raw save object ({ c: [...] } or { save: { c: [...] } })
  const rawSave = obj.save && Array.isArray(obj.save.c) ? obj.save : obj;
  if (!rawSave || !Array.isArray(rawSave.c) || rawSave.c.length !== 5) {
    throw new Error('File save tidak valid: payload, signature, atau 5 benua tidak ditemukan.');
  }
  const data = { save: rawSave, log: Array.isArray(obj.log) ? obj.log : null, pid: obj.pid || '', version: obj.version || 'legacy' };
  return { data, payloadStr: JSON.stringify(data), signed: false };
}

function applyParsedSaveData(data) {
  if (!data || !data.save || !Array.isArray(data.save.c) || data.save.c.length !== 5) {
    throw new Error('Struktur data save tidak sesuai.');
  }
  S = migrateBartleSave(JSON.parse(JSON.stringify(data.save)));
  if (Array.isArray(data.log)) LOG = data.log;
  if (data.pid) {
    PID = String(data.pid).trim();
    try { localStorage.setItem('mathgic3pid', PID); } catch (_e) {}
    if (typeof Telemetry !== 'undefined' && Telemetry.setParticipantId) {
      try { Telemetry.setParticipantId(PID); } catch (_e) {}
    }
  }
  save();
  saveLog();
  if (typeof Telemetry !== 'undefined' && Telemetry.send) {
    try { Telemetry.send('save_imported'); } catch (_e) {}
  }
}

async function applyImportedSaveText(rawText) {
  const { data } = await parseAndValidateSaveText(rawText);
  applyParsedSaveData(data);
  return data;
}
window.applyImportedSaveText = applyImportedSaveText;

async function syncTelemetryNow(reopenSettings) {
  save();
  saveLog();
  if (typeof Telemetry === 'undefined' || !Telemetry.forceSyncNow) {
    toast('Modul sinkronisasi tidak tersedia.');
    return;
  }
  toast('Mengirim data ke spreadsheet...');
  const res = await Telemetry.forceSyncNow('manual_sync');
  if (res.ok) {
    toast(`Terkirim ke spreadsheet (${res.transport}${res.flushed ? ', +' + res.flushed + ' antrean' : ''})`);
  } else {
    toast(`Disimpan ke antrean offline (${res.remaining})${res.error ? ': ' + res.error : ''}`);
  }
  if (reopenSettings) openSettings('system');
}
window.syncTelemetryNow = syncTelemetryNow;

function restoreBackupSave() {
  try {
    const prev = localStorage.getItem('mathgic_save_prev');
    if (!prev) { toast('Tidak ada cadangan save.'); return; }
    const parsed = JSON.parse(prev);
    if (!parsed || !Array.isArray(parsed.c) || parsed.c.length !== 5) {
      toast('Cadangan save tidak valid.');
      return;
    }
    S = migrateBartleSave(parsed);
    _saveHealth.recoveredFromBackup = true;
    localStorage.setItem(KEY, JSON.stringify(S));
    mem = JSON.parse(JSON.stringify(S));
    toast('Save dipulihkan dari cadangan sebelumnya!');
    openSettings('system');
  } catch (e) {
    toast('Gagal memulihkan cadangan: ' + e.message);
  }
}
window.restoreBackupSave = restoreBackupSave;

async function exportSave() {
  save();
  saveLog();
  const data = { save: S, log: LOG, pid: PID, version: 'v4', exportedAt: new Date().toISOString() };
  const payloadStr = JSON.stringify(data);
  const signature = await hashPayload(payloadStr);
  const out = JSON.stringify({ payload: payloadStr, signature }, null, 2);
  const blob = new Blob([out], { type: 'application/json' });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `mathgic_save_${PID || 'player'}_${Date.now()}.json`;
  a.click();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_e) {} }, 2000);
}
function importSave() {
  let inp = document.getElementById('import-file-input');
  if (!inp) {
    inp = document.createElement('input');
    inp.id = 'import-file-input';
    inp.type = 'file';
    inp.accept = '.json,.sav';
    inp.style.display = 'none';
    document.body.appendChild(inp);
  }
  inp.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { data, payloadStr, signed } = await parseAndValidateSaveText(text);
      _pendingImportPayload = payloadStr;
      pn(
        `<h3>Pulihkan Progres?</h3><p>Data simpanan valid (${signed ? 'terverifikasi SHA-256' : 'format lama'}) dari PID: <b>${data.pid || '-'}</b>.<br>Memulihkan akan menimpa progres saat ini.</p><div style="display:flex;justify-content:center;gap:8px;margin-top:10px"><button class="go" onclick="confirmImportSave()">Ya, Pulihkan</button><button onclick="_pendingImportPayload=null;cl()">Batal</button></div>`,
      );
    } catch (err) {
      if (typeof toast === 'function') toast('Impor gagal: ' + err.message);
      else alert('Gagal membaca file: ' + err.message);
    }
    inp.value = '';
  };
  inp.click();
}
function confirmImportSave(encoded) {
  try {
    const raw = encoded ? decodeURIComponent(encoded) : _pendingImportPayload;
    if (!raw) throw new Error('Data impor tidak ditemukan.');
    const data = JSON.parse(raw);
    _pendingImportPayload = null;
    applyParsedSaveData(data);
    toast('Progres berhasil dipulihkan!');
    cl();
    setScr('title');
  } catch (e) {
    if (typeof toast === 'function') toast('Gagal memulihkan: ' + e.message);
    else alert('Gagal memulihkan: ' + e.message);
  }
}

/* ---- Mistake Notebook (QoL 16) ---- */
var _revPage = typeof _revPage !== 'undefined' ? _revPage : 0;
function reviewBook(page) {
  const _ic = (n, sz, col) =>
    typeof ico === 'function' ? ico(n, sz || 14, col || 'currentColor') : '';
  const list = S.review || [];
  if (typeof Telemetry !== 'undefined' && Telemetry.recordReviewOpened) {
    try {
      Telemetry.recordReviewOpened(list.length);
    } catch (_e) {}
  }
  const cmCfg =
    typeof UILayoutConfig !== 'undefined' &&
    UILayoutConfig.CONFIG &&
    UILayoutConfig.CONFIG.coreModals
      ? UILayoutConfig.CONFIG.coreModals
      : {};
  const perPage = Math.max(1, Math.round(Number(cmCfg.reviewPerPage || 2)));
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  if (typeof page === 'number') _revPage = Math.max(0, Math.min(totalPages - 1, page));
  else _revPage = Math.max(0, Math.min(totalPages - 1, _revPage || 0));
  const slice = list.slice(_revPage * perPage, (_revPage + 1) * perPage);
  const cardsHtml =
    list.length === 0
      ? '<p style="text-align:center;padding:24px 0;color:#634328">Belum ada catatan kesalahan tersimpan.</p>'
      : `<div data-ui-el="coreModals.reviewCardsList" style="display:grid;grid-template-columns:${slice.length > 1 ? '1fr 1fr' : '1fr'};gap:8px">${slice
          .map((w) => {
            const badge =
              w.badge ||
              (typeof getMistakeBadge === 'function' ? getMistakeBadge(w) : 'Salah Hitung');
            const badgeColor = badge === 'Salah Hitung Akhir' ? '#9c4212' : '#9e2828';
            return `<div class="card" style="margin:0;padding:8px 10px;background:#fffdf7;border:1px solid #a8875a;border-radius:4px;color:#18100a;text-align:left;display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <span style="font-size:10px;font-weight:700;color:#1e4270">${T.cn[w.c] || 'Benua'} · T${w.t != null ? w.t + 1 : '-'}</span>
            <span style="font-size:9px;padding:1px 6px;border-radius:3px;background:${badgeColor};color:#ffffff;font-weight:700">${badge}</span>
          </div>
          <div style="font-size:11.5px;font-weight:700;color:#140d07;margin-bottom:4px;display:flex;align-items:flex-start;gap:5px;line-height:1.35">${_ic('quest', 13, '#8f1d24')} <span>${w.q}</span></div>
          ${w.dr ? `<div style="font-size:10.5px;color:#8f1d24;margin-bottom:3px"><b>Jawaban:</b> ${w.dr}</div>` : ''}
          <div style="background:#f1e3c4;border-left:3px solid #1e4270;padding:4px 8px;border-radius:0 3px 3px 0;margin:3px 0;font-size:10.5px;color:#18100a;line-height:1.35">${w.x || 'Gunakan konsep rumus dasar trigonometri yang bersesuaian.'}</div>
          ${w.ans != null ? `<div style="font-size:10.5px;color:#14532d;font-weight:700;margin-top:3px">Kunci: ${w.ans}</div>` : ''}
        </div>
        <button onclick="jumpToKodeksTopic('${w.c != null ? w.c : 0}')" style="margin-top:5px;padding:3px 8px;font-size:10px;align-self:flex-start;display:inline-flex;align-items:center;gap:4px">${_ic('codex', 11, '#fff2c6')} Lihat Rumus Terkait</button>
      </div>`;
          })
          .join('')}</div>`;
  const pagerHtml =
    totalPages > 1
      ? `<span class="ui-pager"><button class="wood" ${_revPage <= 0 ? 'disabled' : ''} onclick="reviewBook(${_revPage - 1})" style="padding:3px 8px">&lt;</button><span>${_revPage + 1}/${totalPages}</span><button class="wood" ${_revPage >= totalPages - 1 ? 'disabled' : ''} onclick="reviewBook(${_revPage + 1})" style="padding:3px 8px">&gt;</button></span>`
      : '';
  const backHtml = '';

  let html = `<div class="ui-fixed-panel" data-ui-el="coreModals.modalPanel">
    <div style="flex-shrink:0;margin-bottom:4px">
      <h3 class="ui-panel-title" data-ui-el="coreModals.modalTitle" style="margin:0 0 2px;display:inline-flex;align-items:center;gap:7px;font-size:15px;color:#5c2f10">${_ic('scroll', 16, '#5c2f10')} Buku Catatan Kesalahan (${list.length})</h3>
    </div>
    <div id="review-scroll-body" class="ui-fixed-body" data-ui-el="coreModals.modalBody" style="padding:7px 9px;border:1px solid #a8875a;border-radius:4px;background:#ead8b2;text-align:left">
      ${cardsHtml}
    </div>
    <div class="ui-fixed-footer" data-ui-el="coreModals.modalFooter">
      ${pagerHtml}
      <button ${list.length === 0 ? 'disabled' : ''} onclick="S.review=[];save();reviewBook(0)" style="padding:4px 10px;font-size:11px;display:inline-flex;align-items:center;gap:4px">${_ic('trash', 12, '#ffb0b0')} Hapus Semua</button>
      <button onclick="if(typeof FieldWindow!=='undefined'&&FieldWindow.isOpen())FieldWindow.open('codex');else cdx()" style="padding:4px 10px;font-size:11px;display:inline-flex;align-items:center;gap:4px">${_ic('codex', 12, '#fff2c6')} Kembali ke Kodeks</button>
      ${backHtml}
      <button class="wood" onclick="if(typeof Telemetry!=='undefined'&&Telemetry.recordReviewClosed)Telemetry.recordReviewClosed();cl()" style="padding:4px 12px;font-size:11px">${T.close}</button>
    </div>
  </div>`;

  if (typeof FieldWindow !== 'undefined') {
    if (FieldWindow.refreshBadge) FieldWindow.refreshBadge();
    if (FieldWindow.shouldWrap && FieldWindow.shouldWrap('mistakes')) {
      html = FieldWindow.wrapHtml('mistakes', html);
    }
  }
  pn(html);
}

const T = {
  intro: [
    'Kau terbangun di zaman asing, tanpa ingatan tentang dirimu.',
    'Lima Pohon gelombang di lima benua telah padam.',
    'Aktifkan semuanya dan pulihkan dunia.',
  ],
  go: 'Mulai / Lanjutkan',
  reset: 'Hapus Save',
  map: 'Peta Dunia',
  mat: 'Serpihan',
  back: 'Kembali',
  cn: ['Lembah Rasio', 'Ngarai Identitas', 'Gletser Harmonik', 'Labyrinth Sudut', 'Menara Mistik'],
  cnSub: [
    'Bab I \u00b7 Rasio (Kelas X)',
    'Bab II \u00b7 Gema (Kelas XI)',
    'Bab III \u00b7 Aturan Sudut (Kelas XII)',
    'Bab IV \u00b7 Ujian Campuran I',
    'Bab V \u00b7 Ujian Puncak II',
  ],
  locked: 'Terkunci',
  open: 'Terbuka',
  done: 'Pohon Aktif',
  enter: 'Jelajah',
  pil: 'Pohon',
  act: 'Aktifkan Pohon',
  buy: 'Buka',
  hint: 'Bisikan Kodeks',
  on: 'NYALA',
  off: 'MATI (hadiah x2)',
  start: 'Masuk',
  skip: 'Lewati (dev: benar)',
  next: 'Lanjut',
  win: 'MENANG!',
  lose: 'Kalah\u2026 coba lagi',
  limit: 'Batas tercapai, coba tier lebih tinggi',
  rew: 'Hadiah',
  ex: 'WASD/panah: jalan \u00b7 E: interaksi',
  art: 'Artefak ditemukan!',
  end: 'Semua Pohon aktif \u2014 dunia pulih!',
  wrong: 'Belum tepat, coba lagi.',
  retry: 'Ulangi',
  close: 'Tutup',
  needpz: 'Selesaikan teka-teki penghuni dulu',
  tools: [
    ['Resonator', 'laju dasar'],
    ['Rotor', 'pengali laju'],
    ['Phase Gear', '+50% Resonator & Rotor'],
    ['Fusion Core', 'bonus hasil kali dua keluaran tertinggi'],
    ['Prism Lens', '+10% global per alat dimiliki'],
  ],
  mm: 'Aturan apa yang dipakai? Ketik: sinus atau cosinus',
  sealed:
    'Segel catatan masih tertutup: selesaikan teka-teki penghuni benua ini agar isinya terbaca.',
  lore: 'Kristal bergetar dan memperlihatkan catatan pendahulu.',
};
const ST = [
  {
    nm: 'Penjaga Pohon Hayat',
    e: 'Kau tiba di Lembah Rasio. Pohon Hayat berdiri di puncak utara sementara pelabuhan ekspedisi di tepi barat menantang samudra terbuka.',
    n: [
      'Aku penjaga Pohon Hayat di Lembah Rasio. Dahulu Pohon di puncak utara mengalirkan energi pasang-surut kehidupan, kini ia padam.',
      'Temui para sarjana di jalan dan jawab teka-teki mereka. Gerbang Reruntuhan Ujian di timur hanya membuka pintu bagi yang paham rasio segitiga.',
      'Cari juga kristal tersembunyi di hutan dan padang utara; ia menyimpan catatan dan rumus para pendahulu.',
    ],
    a: 'Gelombang pertama bergetar di Pohon Lembah Rasio. Kehidupan kembali, jalan menuju Ngarai Identitas terbuka.',
  },
  {
    nm: 'Peramal Gelombang',
    e: 'Ngarai Identitas dipenuhi gema. Setiap bunyi punya kembaran di sisi lain lingkaran.',
    n: [
      'Pohon di ngarai ini mati karena gemanya hilang. Setiap nilai punya dua akar; carilah keduanya.',
      'Para penenun di jalan akan mengujimu. Jangan terburu-buru.',
      'Ruang ujian di ujung tebing makin sulit; naiklah tingkat demi tingkat.',
    ],
    a: 'Gema kembali selaras. Cahaya Pohon kedua merambat menuju Gletser Harmonik.',
  },
  {
    nm: 'Kartografer Tua',
    e: 'Gletser Harmonik: kota es yang dibangun dari jarak dan sudut. Peta lama hanya terbaca oleh yang bisa menghitung.',
    n: [
      'Aku menggambar peta dunia ini di atas puncak Gletser Harmonik. Dua aturan membimbing kami: sinus dan cosinus.',
      'Pilih aturan yang tepat sebelum menghitung. Itu rahasia kartografer.',
      'Pohon ketiga adalah gerbang menuju Labyrinth Sudut.',
    ],
    a: 'Pohon Gletser Harmonik menyala. Gerbang menuju Labyrinth Sudut terbuka di cakrawala.',
  },
  {
    nm: 'Burung Hantu Bijak',
    e: 'Labyrinth Sudut. Langit menggelap; persoalan dari seluruh benua bercampur dan hadiahnya tiga kali lipat.',
    n: [
      'Di dalam labirin ini tak ada lagi teka-teki dasar, hanya kau dan ujian terpadu.',
      'Kuasai tiap benua dahulu, baru kembali dengan percaya diri.',
    ],
    a: 'Pohon keempat bersinar terang. Tinggal Menara Mistik yang menanti.',
  },
  {
    nm: 'Penjaga Terakhir',
    e: 'Menara Mistik, puncak terakhir dunia. Pohon kelima berdenyut pelan di antara bintang-bintang.',
    n: [
      'Kau sudah sejauh ini, Penjaga Rasio. Satu Pohon lagi di Menara Mistik akan memulihkan seluruh dunia.',
      'Ujian di menara ini paling sulit; hadiahnya lima kali lipat.',
    ],
    a: 'Kelima Pohon menyala serentak. Dunia pulih, dan zaman asing ini mengenalmu kembali.',
  },
];
const CF = {
  base: [1, 2, 3, 5, 8],
  tm: [1, 10, 100, 1e3, 1e4],
  cost: [
    [0, 2, 4, 6, 8],
    [0, 2, 4, 6, 8],
    [0, 2, 4, 6, 8],
    [0, 1, 1, 2, 2],
    [0, 1, 1, 2, 2],
  ],
  need: [
    [1, 1, 2, 3, 3],
    [1, 1, 2, 3, 3],
    [1, 1, 2, 3, 3],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
  ],
  chal: [1, 1, 1, 3, 5],
  target: [6e4, 1.2e5, 1.8e5, 9e5, 2.4e6],
  cap: 10,
  mat: 6,
  tt: [2, 2, 2, 0, 0],
  len: 6,
  hearts: 3,
};
const CS = MathgicEngine.CS;
/* kuis: [pertanyaan, benar, [salah]] */
const PZ = MathgicEngine.PZ;
const $ = (s) => document.querySelector(s),
  _rng = () => (typeof MathgicPRNG !== 'undefined' ? MathgicPRNG.game().next() : Math.random()),
  R = (a, b) => a + Math.floor(_rng() * (b - a + 1)),
  P = (a) => a[R(0, a.length - 1)],
  r2 = MathgicEngine.r2,
  rd = MathgicEngine.rd,
  dg = MathgicEngine.dg;
const fmt = (n) => {
  if (n < 1000) return '' + Math.round(n * 10) / 10;
  const s = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'],
    i = Math.min(6, Math.floor(Math.log10(n) / 3));
  return (n / 10 ** (3 * i)).toFixed(2) + s[i];
};
const num = MathgicEngine.num;
let mem = null;
let KEY = 'mathgic3';
let LKEY = 'mathgic3log';
let DEVOK = false;
try {
  DEVOK = typeof location !== 'undefined' && /[?&]dev=1(?:&|$)/i.test(location.search || '');
} catch (_e) {}
(() => {
  const wrap = document.getElementById('floating-dev-tools');
  const db = document.getElementById('devb');
  if (wrap) wrap.style.display = DEVOK ? 'inline-flex' : 'none';
  if (db) db.style.display = DEVOK ? 'inline-flex' : 'none';
})();
const fresh = () =>
  migrateBartleSave({
    mat: 0,
    mcoin: 0,
    mcoinTotal: 0,
    cur: 0,
    tools: [0, 0, 0, 0, 0],
    unl: 0,
    unlocks: {},
    unlocksSeen: {},
    wardrobe: { ownedHats: ['none'], ownedCos: ['none'] },
    dailyReward: { dayIndex: 0, lastClaimDay: '', claimedCount: 0 },
    achClaimed: {},
    tips: {},
    review: [],
    ach: {},
    seenTutSlider: 0,
    seenTutCombat: 0,
    seenTutDungeon: 0,
    c: [0, 1, 2, 3, 4].map(() => ({
      tu: [0, 0, 0, 0, 0],
      cl: [0, 0, 0, 0, 0],
      fr: [0, 0, 0, 0, 0],
      er: [0, 0, 0, 0, 0],
      cnt: 0,
      act: 0,
      art: [],
      pz: [],
      seen: 0,
      best: [0, 0, 0, 0, 0],
      hist: [[], [], [], [], []],
    })),
  });
var _saveCount = 0;
function migrateBartleSave(saveObj) {
  if (!saveObj || typeof saveObj !== 'object') return saveObj;
  if (!saveObj.bartle || typeof saveObj.bartle !== 'object') {
    saveObj.bartle = {
      v: 1,
      flags: {},
      quests: { day: '', items: [] },
      streak: { days: 0, lastDay: '', graceUsed: 0, windowStart: '' },
      affinity: {
        p0: { xp: 0, level: 1 },
        p1: { xp: 0, level: 1 },
        p2: { xp: 0, level: 1 },
        p3: { xp: 0, level: 1 },
        p4: { xp: 0, level: 1 },
      },
      stars: {},
      owned: [],
      equipment: { head: null, body: null, accessory: null },
      skills: { sinus: 0, cosinus: 0, tangen: 0 },
      questProgress: {},
      questsDone: {},
      titles: { owned: ['Pelajar Rasio Sudut'], active: 'Pelajar Rasio Sudut' },
      log: [],
    };
  } else if (!saveObj.bartle.v || saveObj.bartle.v < 1) {
    saveObj.bartle.v = 1;
  }
  if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.ensureState) {
    MCoinWardrobe.ensureState(saveObj);
  } else {
    if (typeof saveObj.mcoin !== 'number') saveObj.mcoin = 0;
    if (typeof saveObj.mcoinTotal !== 'number') saveObj.mcoinTotal = Math.max(0, saveObj.mcoin);
    if (!saveObj.wardrobe) saveObj.wardrobe = { ownedHats: ['none'], ownedCos: ['none'] };
    if (!saveObj.dailyReward)
      saveObj.dailyReward = { dayIndex: 0, lastClaimDay: '', claimedCount: 0 };
    if (!saveObj.achClaimed) saveObj.achClaimed = {};
  }
  if (!saveObj.unlocks) saveObj.unlocks = {};
  if (!saveObj.unlocksSeen) saveObj.unlocksSeen = {};
  if (saveObj.bartle && saveObj.bartle.affinity) {
    Object.keys(saveObj.bartle.affinity).forEach((k) => {
      if (/^\d+$/.test(k)) delete saveObj.bartle.affinity[k];
    });
  }
  return saveObj;
}
function safeSave(origSaveFn) {
  _saveCount++;
  try {
    const cur = localStorage.getItem(KEY);
    if (cur && cur.charCodeAt(0) === 123) {
      localStorage.setItem('mathgic_save_prev', cur);
    }
  } catch (e) {}
  if (typeof origSaveFn === 'function') origSaveFn();
}
function safeLoad(origLoadFn) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return typeof origLoadFn === 'function' ? origLoadFn() : null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.c) && parsed.c.length === 5) {
      return migrateBartleSave(parsed);
    }
    throw new Error('Invalid save schema');
  } catch (err) {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) localStorage.setItem('mathgic_save_corrupt', raw);
      const prev = localStorage.getItem('mathgic_save_prev');
      if (prev) {
        const parsedPrev = JSON.parse(prev);
        if (parsedPrev && Array.isArray(parsedPrev.c)) {
          _saveHealth.recoveredFromBackup = true;
          if (typeof toast === 'function') toast('Save dipulihkan dari cadangan otomatis');
          return migrateBartleSave(parsedPrev);
        }
      }
    } catch (e) {}
    _saveHealth.lastError = (err && err.message) || 'corrupt_save';
    if (typeof toast === 'function') toast('Data rusak, memulai simpanan baru');
    return typeof origLoadFn === 'function' ? origLoadFn() : null;
  }
}
function load() {
  return safeLoad(() => mem);
}
function save() {
  try {
    safeSave(() => {
      const serialized = JSON.stringify(S);
      mem = JSON.parse(serialized);
      localStorage.setItem(KEY, serialized);
      _saveHealth.lastSaveTs = new Date().toISOString();
      _saveHealth.quotaError = false;
      _saveHealth.lastError = null;
    });
  } catch (e) {
    const isQuota = !!(
      e &&
      (e.name === 'QuotaExceededError' ||
        e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        e.code === 22 ||
        e.code === 1014 ||
        /quota/i.test(String(e.message || '')))
    );
    _saveHealth.quotaError = isQuota;
    _saveHealth.lastError = (e && e.message) || 'save_failed';
    if (isQuota && typeof toast === 'function' && !save._quotaWarned) {
      save._quotaWarned = 1;
      toast('Penyimpanan penuh (QuotaExceededError)! Ekspor data CSV/JSON di Pengaturan.');
      setTimeout(() => {
        save._quotaWarned = 0;
      }, 8000);
    }
  }
  if (scr == 'world' || scr == 'map') {
    const sm = $('#savemark');
    if (sm) {
      sm.style.display = 'block';
      sm.style.opacity = '1';
      clearTimeout(save.h);
      save.h = setTimeout(() => {
        sm.style.opacity = '0';
        setTimeout(() => (sm.style.display = 'none'), 300);
      }, 1000);
    }
  }
}
let S = load() || fresh(),
  scr = 'title',
  MO = 0,
  run = null,
  EX = null,
  pz = null,
  hintOn = 1,
  ts = 1,
  dev = 1,
  devPanelOpen = 0,
  wl = 0;
const K = { l: 0, r: 0, u: 0, d: 0 };
const unl = (i) => S.unl || i == 0 || S.c[i - 1].act,
  bought = (c, t) => S.unl || CF.cost[c][t] == 0 || S.c[c].tu[t],
  rw = (c, t, h) => CF.base[c] * CF.tm[t] * (h ? 1 : 2) * CF.chal[c];
const csOK = (c, i) =>
  S.unl || (c > 2 ? S.c[c].art.length > 0 : S.c[c].art.includes(i) && S.c[c].pz.includes(i));
/* research log: separate store, never cleared by progress reset */
let LOG = (() => {
    try {
      return JSON.parse(localStorage.getItem(LKEY)) || [];
    } catch (e) {
      return [];
    }
  })(),
  PID = (() => {
    const m = /[?&]pid=([\w-]{3,12})/.exec(
      (typeof location !== 'undefined' && location.search) || '',
    );
    if (m) return m[1];
    try {
      return localStorage.getItem('mathgic3pid') || '';
    } catch (e) {
      return '';
    }
  })(),
  SID = Math.random().toString(36).slice(2, 8);
const RESEARCH_MODE = /[?&](research=1|pid=[\w-]+)/.test(
  (typeof location !== 'undefined' && location.search) || '',
);
function saveLog() {
  try {
    localStorage.setItem(LKEY, JSON.stringify(LOG));
  } catch (e) {}
}
if (S.log && S.log.length) {
  S.log.forEach((r) =>
    LOG.push({
      id: LOG.length + 1,
      ts: r[0],
      pid: null,
      sid: null,
      build: 'v3.0',
      mode: 'legacy',
      continent: r[1],
      tier: r[2],
      generator: r[3],
      correct: r[4],
      hintUsed: r[5],
      attempts: r[6],
      responseMs: r[7],
      devSkip: r[8],
    }),
  );
  delete S.log;
  saveLog();
  save();
}
function lg(c, t, y, ok, h, a, ms, d, raw, prm) {
  LOG.push({
    id: LOG.length + 1,
    ts: new Date().toISOString(),
    pid: PID,
    sid: SID,
    build: 'v3.1',
    mode: t < 0 ? 'puzzle' : y == 'abandon' ? 'abandon' : 'dungeon',
    continent: c + 1,
    tier: t + 1,
    generator: y,
    prompt: prm || '',
    rawAnswer: raw == null ? '' : String(raw),
    correct: ok ? 1 : 0,
    hintUsed: h ? 1 : 0,
    attempts: a,
    responseMs: ms,
    devSkip: d ? 1 : 0,
    viewport: innerWidth + 'x' + innerHeight,
  });
  saveLog();
  if (typeof logEvent === 'function') {
    try {
      logEvent('answer', { tier: t + 1, correct: !!ok, ms: ms || 0, hint_used: !!h });
    } catch (e) {}
  }
}
function startG() {
  let v = PID;
  const inp = $('#pid');
  if (inp && inp.value && inp.value.trim()) v = inp.value.trim();
  if (!v && PID) v = PID;
  if (!v && !RESEARCH_MODE) {
    v =
      'ARJ' +
      (SID || '001')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 5)
        .padEnd(3, '0');
  }
  if (!/^[\w-]{3,12}$/.test(v)) {
    const pe = $('#pe');
    if (pe)
      pe.textContent = 'Harap masukkan kode peserta (3-12 karakter huruf/angka) sebelum memulai.';
    const pidEl = $('#pid');
    if (pidEl) {
      pidEl.focus();
      pidEl.style.borderColor = '#ff4444';
    }
    return;
  }
  PID = v;
  try {
    localStorage.setItem('mathgic3pid', v);
  } catch (e) {}
  if (typeof Telemetry !== 'undefined') {
    try {
      if (Telemetry.setParticipantId) Telemetry.setParticipantId(v);
      if (Telemetry.markSessionStarted) Telemetry.markSessionStarted({ build: 'v4.1' });
      if (Telemetry.send) Telemetry.send('session_start');
    } catch (_e) {}
  }
  if (typeof logEvent === 'function') {
    try {
      logEvent('session_start', { build: 'v4.0-core', preset: 'core', flags: {} });
    } catch (e) {}
  }
  if (
    typeof EventLogger !== 'undefined' &&
    EventLogger.isWeeklyExportReminderDue &&
    EventLogger.isWeeklyExportReminderDue()
  ) {
    setTimeout(() => {
      if (typeof toast === 'function')
        toast('Pengingat: Waktunya ekspor data penelitian mingguan!');
    }, 1500);
  }
  if (!S.seenIntro && !isPidLocked() && typeof Cutscenes !== 'undefined') {
    Cutscenes.play('intro', () => {
      S.seenIntro = 1;
      save();
      setScr('map');
    });
  } else {
    setScr('map');
  }
}
function executeResetProgress() {
  const resetKeys = [
    'mathgic3',
    'mathgic_save_prev',
    'mathgic_relics_progression',
    'mathgic_boss_rematch_records',
  ];
  resetKeys.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  });
  mem = null;
  S = fresh();
  if (typeof SETTINGS !== 'undefined' && SETTINGS) {
    SETTINGS.heroHat = 'none';
    SETTINGS.heroCos = 'none';
    saveSettings();
  }
  save();
  cl();
  if (typeof toast === 'function') toast('Save permainan berhasil dihapus!');
  setScr('title');
}
function resetP() {
  const _ic = (n, sz, col) =>
    typeof ico === 'function' ? ico(n, sz || 16, col || 'currentColor') : '';
  pn(`<div style="text-align:center;padding:8px">
    <h3 style="margin-top:0;color:#8f1d24;display:inline-flex;align-items:center;gap:6px">${_ic('trash', 16, '#8f1d24')} Hapus Save &amp; Reset Progres</h3>
    <p style="color:#18100a">Hapus seluruh data save permainan (level, pohon, dan serpihan) dan mulai dari awal?<br><small style="color:#4a321d;font-weight:600">Data log penelitian tetap tersimpan aman.</small></p>
    <div style="display:flex;justify-content:center;gap:10px;margin-top:12px">
      <button class="wood" onclick="executeResetProgress()" style="background:#9e1c1c;color:#ffffff;border-color:#6b1111;font-weight:700">Ya, Hapus Save</button>
      <button class="wood" onclick="cl()">Batal</button>
    </div>
  </div>`);
}
function executeWipe(bypassTextCheck) {
  const inp = $('#wi');
  const val = inp ? (inp.value || '').trim().toUpperCase() : '';
  if (!bypassTextCheck && val !== 'HAPUS') {
    const errEl = $('#wipe-err');
    if (errEl) {
      errEl.textContent = 'Ketik kata HAPUS (huruf besar/kecil) untuk konfirmasi.';
      errEl.style.display = 'block';
    } else if (typeof toast === 'function') {
      toast('Ketik HAPUS untuk mengonfirmasi penghapusan.');
    }
    if (inp) {
      inp.focus();
      inp.style.borderColor = '#ff4444';
    }
    return;
  }
  const keysToPurge = [
    'mathgic3',
    'mathgic3log',
    'mathgic_save_prev',
    'mathgic_save_corrupt',
    'mathgic_relics_progression',
    'mathgic_boss_rematch_records',
    'mathgic_ghost_clan_roster',
    'mathgic_student_reflection_log',
    'mathgic_bartle_event_log',
    'mathgic_flags',
    'mathgic3pid',
    'mathgic_settings',
    'mathgic_prefs',
    'mathgic_sfx',
    'mathgic_vol',
    'mathgic_audio_prefs',
    'mathgic_entity_scale',
    'mathgic_event_log',
    'mathgic_last_export_ts',
    'mathgic_telemetry_queue',
    'mathgic_telemetry_exit_backup',
    'mathgic_telemetry_event_buf',
    'mathgic_telemetry_sync_stats',
    'mathgic_telemetry_run_idx',
    'mathgic_telemetry_pid',
    'mathgic_telemetry_last_log_id',
    'mathgic_telemetry_seq',
  ];
  keysToPurge.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  });
  if (typeof Telemetry !== 'undefined' && Telemetry.clearLocalTelemetry) {
    try { Telemetry.clearLocalTelemetry(); } catch (_e) {}
  }
  if (typeof EventLogger !== 'undefined' && EventLogger.resetCache) EventLogger.resetCache();
  LOG = [];
  mem = null;
  S = fresh();
  PID = '';
  try {
    save();
  } catch (e) {}
  cl();
  if (typeof toast === 'function') toast('Semua data dan log berhasil dihapus bersih!');
  setScr('title');
}
function wipe() {
  const _ic = (n, sz, col) =>
    typeof ico === 'function' ? ico(n, sz || 16, col || 'currentColor') : '';
  pn(`<div style="text-align:center;padding:8px">
    <h3 style="color:#8f1d24;margin-top:0;display:inline-flex;align-items:center;gap:6px">${_ic('warn', 16, '#8f1d24')} Hapus Semua Data &amp; Log</h3>
    <p class=bad style="margin:6px 0;color:#7a1818">Tindakan ini menghapus SELURUH data simpanan dan riwayat penelitian. Ekspor dulu bila perlu.</p>
    <p style="font-size:12px;margin:8px 0;color:#18100a">Ketik <b>HAPUS</b> di bawah untuk konfirmasi:</p>
    <input type=text id=wi placeholder="Ketik HAPUS" style="text-align:center;padding:6px 10px;border-radius:4px;border:1.5px solid #8f1d24;background:#fffdf7;color:#140d07;font-size:13px;font-weight:700;width:180px;margin:0 auto 8px;display:block" onkeydown="if(event.key==='Enter')executeWipe(false)">
    <div id="wipe-err" style="color:#8f1d24;font-size:11px;font-weight:700;display:none;margin-bottom:8px"></div>
    <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
      <button class="wood" onclick="executeWipe(false)" style="background:#9e1c1c;color:#ffffff;border-color:#6b1111;font-weight:700">Hapus Permanen</button>
      <button class="wood" onclick="cl()">Batal</button>
    </div>
  </div>`);
}
function csv(j) {
  const H = [
    'id',
    'ts',
    'pid',
    'sid',
    'build',
    'mode',
    'continent',
    'tier',
    'generator',
    'prompt',
    'rawAnswer',
    'correct',
    'hintUsed',
    'attempts',
    'responseMs',
    'devSkip',
    'viewport',
    'enemyType',
    'concurrent',
    'tempo',
    'stayTime',
    'escaped',
    'carried',
    'banked',
    'hpLeft',
    'maxConcurrent',
    'fled',
  ];
  let s, ty;
  if (j) {
    s = JSON.stringify(LOG);
    ty = 'application/json';
  } else {
    const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    s = H.join(',') + '\n' + LOG.map((r) => H.map((h) => q(r[h])).join(',')).join('\n');
    ty = 'text/csv';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([s], { type: ty }));
  a.download = 'mathgic_' + (PID || 'anon') + (j ? '.json' : '.csv');
  a.click();
}
const PN = $('#pn'),
  O = $('#ov');
function pn(h, cb) {
  if (
    typeof MainMenu !== 'undefined' &&
    MainMenu.isInlineViewOpen &&
    MainMenu.isInlineViewOpen() &&
    MainMenu.updateInlineHtml
  ) {
    MainMenu.updateInlineHtml(h);
    if (cb) cb();
    return;
  }
  if (PN && PN.classList) {
    if (PN.classList.toggle)
      PN.classList.toggle('is-compass-modal', String(h || '').includes('compass-themed-panel'));
  }
  if (typeof Overlay !== 'undefined' && Overlay.showPanel) {
    Overlay.showPanel(h, cb);
  } else {
    MO = 1;
    K.l = K.r = K.u = K.d = 0;
    PN.innerHTML = h;
    PN.style.display = 'block';
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements)
      UILayoutConfig.applyElements(PN);
    const i = $('#in');
    if (i) i.focus();
    if (cb) cb();
  }
}
function cl(cb, immediate) {
  if (
    typeof MainMenu !== 'undefined' &&
    MainMenu.isInlineViewOpen &&
    MainMenu.isInlineViewOpen() &&
    MainMenu.popSubLevel
  ) {
    MainMenu.popSubLevel();
    if (cb) cb();
    return;
  }
  const wasPz = !!pz;
  const done = () => {
    if (wasPz && typeof AudioHooks !== 'undefined' && AudioHooks.onPuzzleClose) {
      AudioHooks.onPuzzleClose();
    }
    if (PN && PN.classList && PN.classList.remove) PN.classList.remove('is-compass-modal');
    if (typeof FieldWindow !== 'undefined' && FieldWindow.onExternalPanelClose)
      FieldWindow.onExternalPanelClose();
    if (cb) cb();
    refreshAchHudBadge();
    if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.refreshDock)
      ThetaCompanion.refreshDock();
  };
  if (typeof Overlay !== 'undefined' && Overlay.closePanel) {
    Overlay.closePanel(done, immediate);
  } else {
    MO = 0;
    pz = null;
    run = null;
    PN.style.display = 'none';
    hc();
    done();
  }
}
function bk() {
  if (run) runR();
  else cl();
}
function hc() {}
/* ---------- SVG soal & Generator soal (delegated to canonical MathgicEngine) ---------- */
const tri = MathgicEngine.tri;
const CUBE = MathgicEngine.CUBE;
const TREE_SHADES = [
  { primary: '#4AC96A', secondary: '#E5CD82', glow: 'rgba(74,201,106,0.45)', tint: '#3F7A4A' },
  { primary: '#1FD0C4', secondary: '#7EC8E3', glow: 'rgba(31,208,196,0.45)', tint: '#1A7A76' },
  { primary: '#6CE5E8', secondary: '#B8E6FF', glow: 'rgba(108,229,232,0.45)', tint: '#2D6D8E' },
  { primary: '#B388FF', secondary: '#E2B8FF', glow: 'rgba(179,136,255,0.45)', tint: '#66469A' },
  { primary: '#FFD84A', secondary: '#FF8C69', glow: 'rgba(255,216,74,0.50)', tint: '#B8892D' },
];
const wave = (p, a, c = 0) => {
  const sh = TREE_SHADES[c % TREE_SHADES.length];
  return `<svg class=wv viewBox="0 0 240 80" preserveAspectRatio="none" data-p="${p}" data-a="${a ? 1 : 0}" data-c="${c}" style="color:${sh.primary};${p >= 1 ? `filter:drop-shadow(0 0 8px ${sh.glow});` : ''}"><path d="" fill=none stroke="currentColor" stroke-width=3 stroke-linecap="round"/><path d="" fill=none stroke="${sh.secondary}" stroke-width=2 stroke-linecap="round" opacity=0/><path d="" fill=none stroke="currentColor" stroke-width=1.6 stroke-linecap="round" opacity=0/><path d="" fill=none stroke="${sh.secondary}" stroke-width=1.2 stroke-linecap="round" opacity=0/><ellipse cx="-10" cy="40" rx="1.6" ry="5.5" fill="${sh.secondary}" opacity=0/><ellipse cx="-10" cy="40" rx="1.4" ry="4.8" fill="#FFF2B4" opacity=0/></svg>`;
};
const TR = MathgicEngine.TR;
const KV = MathgicEngine.KV;
const G = MathgicEngine.G;
const GC = MathgicEngine.GC;
function mk(c, t) {
  return MathgicEngine.mk(c, t);
}
function chk(v, p) {
  return MathgicEngine.chk(v, p);
}
/* ---------- Alat / pilar ---------- */
let LT =
  performance.now(); /* delta time; one tick credits at most 10 s (no real offline progress) */
function getActiveMission(c) {
  const C = S.c[c];
  if (!C) return { title: 'Jelajahi Benua', badge: 'Quest', kind: 'talk' };
  if (!C.talked)
    return {
      title: 'Bicara dengan ' + (ST[c] ? ST[c].nm : 'Penjaga Benua'),
      badge: 'Mulai Quest',
      kind: 'talk',
    };
  const pzs = PZ[c] || [];
  if (c <= 2) {
    const mi = pzs.findIndex((_, i) => !C.pz.includes(i));
    if (mi >= 0)
      return {
        title: 'Temui ' + pzs[mi].n,
        badge: `${C.pz.length}/${pzs.length} Selesai`,
        kind: 'scholar',
        i: mi,
      };
  }
  if (!C.act && C.cnt >= CF.target[c])
    return { title: 'Aktifkan Pohon ' + T.cn[c], badge: 'Siap!', kind: 'pillar' };
  if (!C.act) {
    let nt = 0;
    while (nt < 4 && C.cl[nt]) nt++;
    if (!C.cl[0])
      return {
        title: 'Selesaikan Dungeon Tier 1',
        badge: `Min. ${CD.thr[0]} pt`,
        kind: 'dungeon',
        t: 0,
      };
    return {
      title: nextGoal(c),
      badge: `Tier ${nt + 1} · ${fmt(C.cnt)}/${fmt(CF.target[c])}`,
      kind: 'dungeon',
      t: nt,
    };
  }
  if (c < 4 && S.c[c + 1] && !S.c[c + 1].act)
    return { title: 'Portal ke ' + T.cn[c + 1], badge: 'Benua Baru', kind: 'portal', nextC: c + 1 };
  return { title: 'Kelima Pohon Dunia Pulih!', badge: 'Pulih', kind: 'ending' };
}
function runActiveMission() {
  const c = S.cur,
    m = getActiveMission(c);
  if (m.kind === 'pillar') {
    pilOpen(1);
    return;
  }
  if (m.kind === 'portal') {
    if (typeof Overlay !== 'undefined' && Overlay.openMap) Overlay.openMap();
    else setScr('map');
    return;
  }
  if (m.kind === 'ending') {
    if (typeof Cutscenes !== 'undefined' && Cutscenes.play)
      Cutscenes.play('ending', () => {
        setScr('map');
      });
    else setScr('map');
    return;
  }
  if ((m.kind === 'scholar' || m.kind === 'dungeon') && EX && EX.E) {
    const nr = near();
    if (
      nr &&
      ((m.kind === 'scholar' && nr.t === 'pz' && nr.i === m.i) ||
        (m.kind === 'dungeon' && nr.t === 'dg' && nr.i === m.t))
    ) {
      act();
      return;
    }
    const ent = EX.E.find(
      (o) =>
        (m.kind === 'scholar' && o.t === 'pz' && o.i === m.i) ||
        (m.kind === 'dungeon' && o.t === 'dg' && o.i === m.t),
    );
    if (ent && EX && typeof EX.x === 'number') {
      const dx = ent.x - EX.x,
        dy = ent.y - EX.y,
        dist = Math.max(1, Math.round(Math.hypot(dx, dy)));
      const dir =
        Math.abs(dx) >= Math.abs(dy)
          ? dx >= 0
            ? 'Timur'
            : 'Barat'
          : dy >= 0
            ? 'Selatan'
            : 'Utara';
      toast(`${m.title}: ${dist} petak ke ${dir}`);
    }
  }
  talk(0);
}
let _lastHudShard = -1,
  _lastHudMCoin = -1;
const _hudCache = {
  goalDisp: null,
  title: null,
  badge: null,
  hv: null,
  hr: null,
  hm: null,
  hmc: null,
  pct: null,
};
function tick() {
  const now = performance.now(),
    dt = Math.min(10, (now - LT) / 1000);
  LT = now;
  const c = S.cur,
    C = S.c[c];
  const gEl = $('#goal'),
    wantGoalDisp = scr == 'world' ? 'flex' : 'none';
  if (gEl) {
    if (_hudCache.goalDisp !== wantGoalDisp) {
      gEl.style.display = wantGoalDisp;
      _hudCache.goalDisp = wantGoalDisp;
    }
    if (scr == 'world') {
      const gTitle = $('#goal-title'),
        gBadge = $('#goal-badge'),
        m = getActiveMission(c);
      if (gTitle && gBadge) {
        if (_hudCache.title !== m.title) {
          gTitle.textContent = m.title;
          _hudCache.title = m.title;
        }
        if (_hudCache.badge !== m.badge) {
          gBadge.textContent = m.badge;
          _hudCache.badge = m.badge;
        }
      } else if (_hudCache.title !== m.title) {
        gEl.textContent = m.title;
        _hudCache.title = m.title;
      }
    }
  }
  const v = fmt(C.cnt) + ' / ' + fmt(CF.target[c]),
    hrText = '';
  const pctStr = Math.min(100, Math.max(0, (C.cnt / CF.target[c]) * 100)).toFixed(1) + '%';
  const a = $('#hv');
  if (a) {
    if (_hudCache.hv !== v) {
      a.textContent = v;
      _hudCache.hv = v;
    }
    if (_hudCache.hr !== hrText) {
      const hrEl = $('#hr');
      if (hrEl) hrEl.textContent = hrText;
      _hudCache.hr = hrText;
    }
    const mcoinVal = S && typeof S.mcoin === 'number' ? S.mcoin : 0;
    if (_hudCache.hmc !== mcoinVal) {
      const hmcEl = $('#hmc');
      if (hmcEl) {
        hmcEl.textContent = mcoinVal;
        _hudCache.hmc = mcoinVal;
        if (_lastHudMCoin !== mcoinVal) {
          _lastHudMCoin = mcoinVal;
          if (typeof anime === 'function' && (!SETTINGS || !SETTINGS.reducedMotion)) {
            try {
              anime({
                targets: hmcEl,
                scale: [1.28, 1],
                duration: 360,
                easing: 'easeOutElastic(1, .6)',
              });
            } catch (e) {}
          }
        }
      }
    }
    if (_hudCache.hm !== S.mat) {
      const hmEl = $('#hm');
      if (hmEl) {
        hmEl.textContent = S.mat;
        _hudCache.hm = S.mat;
        if (_lastHudShard !== S.mat) {
          _lastHudShard = S.mat;
          if (typeof anime === 'function' && (!SETTINGS || !SETTINGS.reducedMotion)) {
            try {
              anime({
                targets: hmEl,
                scale: [1.26, 1],
                duration: 360,
                easing: 'easeOutElastic(1, .6)',
              });
            } catch (e) {}
          }
        }
      }
    }
    if (_hudCache.pct !== pctStr) {
      const fillEl = $('#energy-fill');
      if (fillEl) fillEl.style.width = pctStr;
      _hudCache.pct = pctStr;
    }
  }
  if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.refreshDock)
    ThetaCompanion.refreshDock();
  const d = $('#pc');
  if (d && d.textContent !== v) d.textContent = v;
}
setInterval(tick, 100);
setInterval(save, 5000);
/* ---------- Dunia top-down (tile 32px) ---------- */
const cv = $('#cv'),
  X = cv.getContext('2d'),
  VW = 640,
  VH = 360,
  TS = 32;
X.imageSmoothingEnabled = false;
if ('imageSmoothingQuality' in X) X.imageSmoothingQuality = 'low';
const HERO_CUTOUT_CFG = {
  centerOffsetY: 18,
  radius: 54,
  feather: 54,
  rimColor: 'transparent',
  rimAlphaCut: 0,
  rimAlphaBase: 0,
  rimWidth: 0,
};
const FG_CV =
  typeof document !== 'undefined' && document.createElement
    ? document.createElement('canvas')
    : null;
let FG_X = null;
if (FG_CV) {
  FG_CV.width = VW;
  FG_CV.height = VH;
  FG_X = FG_CV.getContext('2d');
  if (FG_X) {
    FG_X.imageSmoothingEnabled = false;
    if ('imageSmoothingQuality' in FG_X) FG_X.imageSmoothingQuality = 'low';
  }
}
const rc = (x, y, w, h, c, ctx = X) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
var PAL =
  typeof MapTilemap !== 'undefined'
    ? MapTilemap.PAL
    : [
        ['#6fae5a', '#69a655'],
        ['#c9b27a', '#c2aa72'],
        ['#9aa6b0', '#929ea8'],
        ['#6a6f96', '#646990'],
        ['#8a5a78', '#845470'],
      ];
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const blk = (g, x, y) => {
  const r = g[Math.floor(y)];
  return !r || r[Math.floor(x)] !== 0;
};
function mv(o, dx, dy, g, r) {
  const f = (x, y) =>
    !(blk(g, x - r, y - r) || blk(g, x + r, y - r) || blk(g, x - r, y + r) || blk(g, x + r, y + r));
  if (f(o.x + dx, o.y)) o.x += dx;
  if (f(o.x, o.y + dy)) o.y += dy;
}
function bld(c) {
  const W = 56,
    H = 32,
    rn = rnd(c * 997 + 13),
    g = [],
    ch = c > 2;
  const schPos = [
    [16.5, 12.5],
    [16.5, 24.5],
    [28.5, 25.5],
  ];
  const artPos = [
    [16.5, 8.5],
    [16.5, 28.0],
    [28.5, 28.5],
  ];
  const E = [
    { t: 'pil', x: 28.5, y: 11.5, n: T.pil },
    { t: 'dock', x: 5.5, y: 18, n: 'Dermaga Ekspedisi (Peta Dunia)' },
    {
      t: 'st',
      x: 28.5,
      y: 17.5,
      n: ST[c].nm,
      col: '#3b6ea5',
      hat: '#e8e8f0',
      spriteId: typeof Sprites !== 'undefined' ? Sprites.getGuardianId(c) : 'kaelen',
    },
  ];
  if (ch) E.push({ t: 'art', i: 0, x: 28.5, y: 5.5, n: 'Artefak' });
  else
    for (let i = 0; i < 3; i++)
      E.push(
        {
          t: 'pz',
          i,
          x: schPos[i][0],
          y: schPos[i][1],
          n: PZ[c][i].n,
          col: ['#a24a3a', '#4a8a5a', '#8a5aa2'][i],
          hat: ['#222', '#e8c040', '#c0392b'][i],
          spriteId: typeof Sprites !== 'undefined' ? Sprites.getScholarId(c, i) : 'bram',
        },
        { t: 'art', i, x: artPos[i][0], y: artPos[i][1], n: 'Artefak' },
      );
  for (let t = 0; t < 5; t++)
    E.push({
      t: 'dg',
      i: t,
      x: 38.5 + t * 2.8,
      y: t % 2 ? 23.5 : 12.5,
      n: 'Gerbang Runtuhan ' + (t + 1),
    });
  for (let y = 0; y < H; y++) {
    g[y] = [];
    for (let x = 0; x < W; x++) {
      const inDock = y >= 17 && y <= 19 && x >= 5 && x <= 10;
      const onLand =
        typeof MapTilemap !== 'undefined' && MapTilemap.isIslandLand
          ? MapTilemap.isIslandLand(x, y, W, H)
          : x >= 10 &&
            x <= W - 3 &&
            y >= 2 &&
            y <= H - 3 &&
            !((x === 10 || x === W - 3) && (y === 2 || y === H - 3));
      g[y][x] = !onLand && !inDock ? 1 : 0;
    }
  }
  const tp = [];
  for (let k = 0; k < 1400 && tp.length < 48; k++) {
    const x = 11 + Math.floor(rn() * (W - 15)),
      y = 3 + Math.floor(rn() * (H - 7));
    const onRoad =
      Math.abs(y - 18) <= 1 ||
      (Math.abs(x - 28) <= 2 && y >= 10 && y <= 26) ||
      (Math.abs(x - 16) <= 1 && y >= 11 && y <= 25);
    if (
      onRoad ||
      Math.hypot(x - 28.5, y - 11.5) < 6.2 ||
      E.some((o) => Math.hypot(o.x - x, o.y - y) < 3.8) ||
      tp.some((q) => Math.hypot(q[0] - x, q[1] - y) < 3.6)
    )
      continue;
    tp.push([x, y]);
    g[y][x] = 1;
  }
  const worldObj = {
    c,
    E: noArt ? E.filter((o) => o.t != 'art') : E,
    g,
    W,
    H,
    x: 14,
    y: 18,
    dir: 1,
    mv: 0,
    dashCd: 0,
    dashT: 0,
    dashDirX: 1,
    dashDirY: 0,
    camZoom: 1,
    camFocusX: 14 * TS,
    camFocusY: 18 * TS,
  };
  if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.resetPos)
    ThetaCompanion.resetPos(worldObj);
  return worldObj;
}
function dgBD(ex, ey, o, c, ctx = X) {
  const t = o.i,
    C = S.c[c],
    ok = S.unl || C.pz.length >= CF.need[c][t],
    open = ok && bought(c, t);
  const col = ['#e05848', '#e89228', '#2ec4b6', '#9d6ae0', '#f4d64b'][t];
  const nowS = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  // Ground shadow & stepped obsidian plinth
  rc(ex - 34, ey + 36, 68, 7, 'rgba(2,10,16,0.52)', ctx);
  rc(ex - 32, ey + 28, 64, 10, '#141e28', ctx);
  rc(ex - 30, ey + 28, 60, 2, '#b99d38', ctx);
  rc(ex - 28, ey + 22, 56, 6, '#1e2d3a', ctx);
  // Twin ancient rune monolith columns
  rc(ex - 28, ey - 14, 11, 42, '#243544', ctx);
  rc(ex + 17, ey - 14, 11, 42, '#243544', ctx);
  rc(ex - 26, ey - 12, 3, 38, '#374c5e', ctx);
  rc(ex + 19, ey - 12, 3, 38, '#374c5e', ctx);
  // Glowing vertical rune glyphs
  for (let r = 0; r < 4; r++) {
    const ry = ey - 6 + r * 8;
    rc(ex - 23, ry, 3, 4, open ? col : '#3a4a58', ctx);
    rc(ex + 20, ry, 3, 4, open ? col : '#3a4a58', ctx);
  }
  // Stepped pediment arch & burnished gold keystone
  rc(ex - 31, ey - 20, 62, 7, '#1a2834', ctx);
  rc(ex - 24, ey - 26, 48, 6, '#243544', ctx);
  rc(ex - 14, ey - 31, 28, 5, '#2f4456', ctx);
  rc(ex - 31, ey - 20, 62, 2, '#9c8432', ctx);
  rc(ex - 5, ey - 29, 10, 9, '#f4d64b', ctx);
  rc(ex - 2, ey - 27, 4, 5, open ? '#1fd0c4' : '#031119', ctx);
  // Inner archway portal core
  rc(ex - 15, ey - 13, 30, 38, '#061018', ctx);
  if (open) {
    const pulse = Math.sin(nowS * 4 + t) * 2;
    rc(ex - 12, ey - 10, 24, 33, mx('#092836', col, 0.35), ctx);
    rc(ex - 8 + pulse * 0.4, ey - 6, 16 - pulse * 0.8, 26, mx('#1fd0c4', col, 0.45), ctx);
    rc(ex - 3, ey + 1, 6, 12, '#f4f8ff', ctx);
  } else {
    // Sealed stone slab with crossed chains and pixel padlock
    rc(ex - 13, ey - 11, 26, 34, '#141c24', ctx);
    rc(ex - 13, ey + 4, 26, 3, '#6a5228', ctx);
    rc(ex - 6, ey + 1, 12, 9, '#8c6e32', ctx);
    rc(ex - 3, ey - 3, 6, 5, '#8c6e32', ctx);
    rc(ex - 1, ey - 1, 2, 3, '#061018', ctx);
  }
  if (C.cl[t]) {
    rc(ex + 32, ey - 36, 2, 28, '#8c6e32', ctx);
    rc(ex + 34, ey - 36, 12, 9, '#1fd0c4', ctx);
    rc(ex + 34, ey - 29, 12, 2, '#f4d64b', ctx);
  }
  ctx.font = 'bold 12px "Perfect DOS VGA 437",monospace';
  const lbl = (open ? '' : 'SEGEL ') + (t + 1);
  const bw = Math.max(28, lbl.length * 8 + 10);
  rc(ex - bw / 2, ey - 48, bw, 14, 'rgba(3,17,25,0.88)', ctx);
  rc(ex - bw / 2, ey - 48, bw, 1, open ? 'rgba(31,208,196,0.7)' : 'rgba(244,214,75,0.45)', ctx);
  ctx.fillStyle = open ? '#1fd0c4' : '#f4d64b';
  ctx.fillText(lbl, ex, ey - 37);
}
const near = () =>
  EX &&
  EX.E.filter(
    (o) =>
      !(o.t == 'art' && S.c[EX.c].art.includes(o.i)) &&
      Math.hypot(o.x - EX.x, o.y - EX.y) <
        (o.t == 'dg' || o.t == 'pil' || o.t == 'dock' ? 2.1 : 1.4),
  ).sort((a, b) => Math.hypot(a.x - EX.x, a.y - EX.y) - Math.hypot(b.x - EX.x, b.y - EX.y))[0];
function drawWorldEnt(ctx, o, ex, ey, c, C, t, pilOpts) {
  if (o.t == 'pil') pilarD(ex, ey, c, pilOpts, ctx);
  else if (o.t == 'dock') {
    const p = Math.sin(t / 260) * 2;
    rc(ex - 12, ey - 24 + p, 24, 18, 'rgba(3,17,25,0.86)', ctx);
    rc(ex - 12, ey - 24 + p, 24, 2, '#f4d64b', ctx);
    rc(ex - 3, ey - 19 + p, 6, 6, '#1fd0c4', ctx);
    rc(ex - 1, ey - 13 + p, 2, 4, '#f4d64b', ctx);
    rc(ex - 6, ey - 10 + p, 12, 2, '#f4d64b', ctx);
  } else if (o.t == 'dg') dgBD(ex, ey, o, c, ctx);
  else if (o.t == 'art') {
    const al = Math.max(0, Math.min(1, (5 - Math.hypot(o.x - EX.x, o.y - EX.y)) / 2.5));
    if (al > 0) {
      ctx.globalAlpha = al;
      const y = ey + Math.sin(t / 200) * 3;
      for (let r = -9; r <= 9; r++)
        rc(
          ex - (10 - Math.abs(r)),
          y + r,
          (10 - Math.abs(r)) * 2,
          1,
          r < 0 ? '#4ff0ff' : '#2ab8d0',
          ctx,
        );
      rc(ex - 2, y - 4, 4, 4, '#fff', ctx);
      ctx.globalAlpha = 1;
    }
  } else {
    if (typeof Sprites !== 'undefined')
      Sprites.drawNPC(ctx, ex, ey, o.spriteId || 'kaelen', t / 1000);
    else chibi(ex, ey, o.col, o.hat, 0, 0, ctx);
    if (!(o.t == 'pz' && C.pz.includes(o.i))) {
      ctx.font = 'bold 16px "Press Start 2P","Pixellari",monospace';
      ctx.fillStyle = '#ffd84a';
      ctx.fillText('!', ex, ey - 30 + Math.sin(t / 180) * 3);
    }
  }
}
function drawW(t) {
  const { E, g, W, H, c } = EX,
    C = S.c[c];
  const inTreeZone = scr === 'pil' || Math.hypot(EX.x - 28.5, EX.y - 11.5) < 7.2;
  const inDockZone = !inTreeZone && EX.x < 12.0 && Math.abs(EX.y - 18) < 4.5;
  const targetZoom = inTreeZone ? 0.5 : 1.0;
  const targetFocusX = inTreeZone
    ? 28.5 * TS
    : inDockZone
      ? Math.max(-2.5, EX.x - 4.2) * TS
      : EX.x * TS;
  const targetFocusY = inTreeZone ? 11.5 * TS - 88 : EX.y * TS;
  const dtCam =
    typeof EX._lastCamT === 'number' && t > EX._lastCamT
      ? Math.min(0.05, (t - EX._lastCamT) / 1000)
      : 0;
  const instantCam = EX._lastCamT === undefined || dtCam === 0;
  EX._lastCamT = t;
  if (instantCam || typeof EX.camZoom !== 'number') {
    EX.camZoom = targetZoom;
    EX.camFocusX = targetFocusX;
    EX.camFocusY = targetFocusY;
  } else {
    const rate = 1 - Math.exp(-11 * dtCam);
    EX.camZoom += (targetZoom - EX.camZoom) * rate;
    EX.camFocusX += (targetFocusX - EX.camFocusX) * rate;
    EX.camFocusY += (targetFocusY - EX.camFocusY) * rate;
    if (Math.abs(targetZoom - EX.camZoom) < 0.004) EX.camZoom = targetZoom;
  }
  const z = EX.camZoom || 1,
    viewW = VW / z,
    viewH = VH / z;
  const minCx = inDockZone ? -240 : 0;
  const minCy = inTreeZone ? -160 : 0;
  const cx = Math.max(minCx, Math.min(W * TS - viewW, EX.camFocusX - viewW / 2));
  const cy = Math.max(minCy, Math.min(H * TS - viewH, EX.camFocusY - viewH / 2));
  const x0 = Math.floor(cx / TS),
    y0 = Math.floor(cy / TS);
  EX.cam = [cx, cy];
  X.textAlign = 'center';
  X.save();
  X.scale(z, z);
  if (typeof MapTilemap !== 'undefined')
    MapTilemap.draw(X, cx, cy, viewW, viewH, c, g, W, H, t / 1000);
  else
    for (let y = Math.max(0, y0); y <= y0 + Math.ceil(viewH / TS) + 1 && y < H; y++)
      for (let x = Math.max(0, x0); x <= x0 + Math.ceil(viewW / TS) + 1 && x < W; x++)
        tileW(x, y, x * TS - cx, y * TS - cy, c, g, W, H);
  const px = EX.x * TS - cx,
    py = EX.y * TS - cy;
  const heroFace = K.u ? 'b' : EX.face || 'f';
  const heroOpts = { mv: EX.mv, dir: EX.dir || 1, face: heroFace, dash: EX.dashT > 0 };
  const heroScaleRatio =
    (typeof Sprites !== 'undefined' && Sprites.scale ? Sprites.scale : 1.5) / 1.5;
  const heroCx = Math.round(px),
    heroCy = Math.round(py - HERO_CUTOUT_CFG.centerOffsetY * heroScaleRatio);
  const circleR = Math.round(HERO_CUTOUT_CFG.radius * heroScaleRatio);
  const renderItems = [...E, { t: 'hero', y: EX.y, x: EX.x }].sort((a, b) =>
    a.y === b.y ? (a.t === 'hero' ? 1 : b.t === 'hero' ? -1 : 0) : a.y - b.y,
  );
  const heroIdx = renderItems.findIndex((o) => o.t === 'hero');
  const fgItems = [];
  const npcFg = [];
  for (let i = 0; i < renderItems.length; i++) {
    const o = renderItems[i];
    if (i === heroIdx) continue;
    if (o.t == 'art' && C.art.includes(o.i)) continue;
    const ex = o.x * TS - cx,
      ey = o.y * TS - cy;
    if (ex < -150 || ex > viewW + 150 || ey < -260 || ey > viewH + 100) continue;
    if (i < heroIdx) {
      drawWorldEnt(X, o, ex, ey, c, C, t, null);
    } else if (o.t === 'st' || o.t === 'pz') {
      npcFg.push({ o, ex, ey });
    } else {
      if (o.t == 'pil') pilarD(ex, ey, c, { layer: 'bg' }, X);
      fgItems.push({ o, ex, ey });
    }
  }
  if (typeof Sprites !== 'undefined') Sprites.drawHero(X, px, py, t / 1000, heroOpts);
  else
    chibi(
      px,
      py,
      '#2ab8d0',
      '#ffd84a',
      EX.mv ? Math.abs(Math.sin(t / 90)) * 3 : 0,
      EX.mv && Math.floor(t / 150) % 2,
      X,
    );
  if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.drawInWorld)
    ThetaCompanion.drawInWorld(X, cx, cy, t / 1000);
  if (fgItems.length > 0) {
    const needsCutout = fgItems.some(({ o, ex, ey }) => {
      const reachX = o.t === 'pil' ? 175 : o.t === 'dock' ? 140 : 56;
      const reachTop = o.t === 'pil' ? 270 : 72;
      return Math.abs(ex - heroCx) <= circleR + reachX && ey - heroCy <= circleR + reachTop;
    });
    if (needsCutout && FG_X && FG_CV) {
      FG_X.clearRect(0, 0, VW, VH);
      FG_X.save();
      FG_X.scale(z, z);
      FG_X.textAlign = 'center';
      for (let i = 0; i < fgItems.length; i++) {
        const { o, ex, ey } = fgItems[i];
        drawWorldEnt(
          FG_X,
          o,
          ex,
          ey,
          c,
          C,
          t,
          o.t == 'pil' ? { layer: 'fg', reuseState: true } : null,
        );
      }
      FG_X.save();
      FG_X.globalCompositeOperation = 'destination-out';
      // Smooth opacity gradient from 0% foreground over hero center to 100% at invisible boundary circleR
      const grad = FG_X.createRadialGradient(heroCx, heroCy, 0, heroCx, heroCy, circleR);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.28, 'rgba(0,0,0,1)');
      grad.addColorStop(0.62, 'rgba(0,0,0,0.68)');
      grad.addColorStop(0.86, 'rgba(0,0,0,0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      FG_X.fillStyle = grad;
      FG_X.beginPath();
      FG_X.arc(heroCx, heroCy, circleR, 0, Math.PI * 2);
      FG_X.fill();
      FG_X.restore();
      FG_X.restore();
      X.drawImage(FG_CV, 0, 0, viewW, viewH);
    } else {
      for (let i = 0; i < fgItems.length; i++) {
        const { o, ex, ey } = fgItems[i];
        drawWorldEnt(
          X,
          o,
          ex,
          ey,
          c,
          C,
          t,
          o.t == 'pil' ? { layer: 'fg', reuseState: true } : null,
        );
      }
    }
  }
  for (let i = 0; i < npcFg.length; i++) {
    const { o, ex, ey } = npcFg[i];
    drawWorldEnt(X, o, ex, ey, c, C, t, null);
  }
  if (typeof Sprites !== 'undefined') {
    if (Sprites.drawQuestArrow) Sprites.drawQuestArrow(X, px, py, EX, t / 1000, C);
    else if (Sprites.drawGuardianArrow) Sprites.drawGuardianArrow(X, px, py, EX, t / 1000, C);
  }
  if (EX.dashCd > 0) {
    const bw = 24,
      bh = 4,
      bx = Math.round(px - bw / 2),
      by = Math.round(py + 5);
    const rem = Math.max(0, Math.min(1, EX.dashCd / 2.0));
    const fw = Math.round((bw - 2) * rem);
    rc(bx, by, bw, bh, '#0e0a1c');
    rc(bx + 1, by + 1, bw - 2, bh - 2, '#241a2e');
    if (fw > 0) rc(bx + 1, by + 1, fw, bh - 2, '#d9a441');
    const sc = Math.sin(t / 30) > 0 ? '#fff1d0' : '#ff4a22';
    rc(bx + fw, by, 2, bh, sc);
  }
  X.restore();
  const e = near();
  if (e && !MO) {
    const spx = px * z,
      spy = py * z;
    X.font = 'bold 12px "Perfect DOS VGA 437",monospace';
    const s = '[E] ' + e.n,
      w = X.measureText(s).width + 14;
    rc(spx - w / 2, spy - 56, w, 19, 'rgba(3,17,25,0.92)');
    rc(spx - w / 2, spy - 56, w, 1, 'rgba(244,214,75,0.65)');
    X.fillStyle = '#f4d64b';
    X.fillText(s, spx, spy - 42);
  }
}
function act() {
  if (scr == 'dg') return cyc(1);
  if (scr != 'world' || MO) return;
  const e = near();
  if (!e) return;
  ({
    pil: () => pilOpen(1),
    st: () => talk(0),
    pz: () => openPz(e.i),
    art: () => getArt(e),
    dg: () => dm(e.i),
    dock: () => setScr('map'),
  })[e.t]();
}
const KM = {
  w: 'u',
  arrowup: 'u',
  s: 'd',
  arrowdown: 'd',
  a: 'l',
  arrowleft: 'l',
  d: 'r',
  arrowright: 'r',
};
window.onkeydown = onkeydown = (e) => {
  const k = e.key ? e.key.toLowerCase() : '';
  const target = e.target;
  const pnEl = $('#pn');
  const isPnOpen = typeof MO !== 'undefined' ? MO : pnEl && pnEl.style.display === 'block';
  if (k === 'tab' && isPnOpen && pnEl) {
    const focusables = Array.from(
      pnEl.querySelectorAll('button:not([disabled]), input, select, [tabindex="0"]'),
    );
    if (focusables.length > 0) {
      e.preventDefault();
      const activeIdx = focusables.indexOf(document.activeElement);
      const nextIdx = e.shiftKey
        ? activeIdx <= 0
          ? focusables.length - 1
          : activeIdx - 1
        : (activeIdx + 1) % focusables.length;
      focusables[nextIdx].focus();
      return;
    }
  }
  const isInput =
    target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
  if (isInput) {
    if (e.key === 'Escape') {
      target.blur();
      if (MO) {
        cl();
        return;
      }
    }
    return;
  }

  if (typeof Cutscenes !== 'undefined' && Cutscenes.isActive()) {
    if (k == 'arrowleft') {
      e.preventDefault();
      Cutscenes.prev();
    }
    return;
  }
  if (k == '`') {
    e.preventDefault();
    togDev();
    return;
  }

  // Title screen shortcut guards: only close open modal, no map or settings popups on naked title
  if (scr == 'title') {
    if (k == 'escape') {
      e.preventDefault();
      if (typeof Overlay !== 'undefined' && Overlay.getActive() === 'settings') {
        Overlay.closeSettings();
        return;
      }
      if (MO) {
        cl();
        return;
      }
    }
    return;
  }

  if (k == 'escape') {
    e.preventDefault();
    if (typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen()) {
      if (MainMenu.isSubOpen && MainMenu.isSubOpen()) {
        if (MainMenu.popSubLevel) MainMenu.popSubLevel();
        else if (MainMenu.closeSubMenu) MainMenu.closeSubMenu();
      } else if (MainMenu.closePauseCompass) {
        MainMenu.closePauseCompass();
      }
      return;
    }
    if (typeof Overlay !== 'undefined' && Overlay.isMapOpen()) {
      Overlay.closeMap();
      return;
    }
    const cx = $('#cx');
    if (cx && cx.style.display == 'block') {
      cdxD();
      return;
    }
    if (typeof Overlay !== 'undefined' && Overlay.getActive() === 'settings') {
      Overlay.closeSettings();
      return;
    }
    if (MO) {
      cl();
      return;
    }
    if (scr == 'map') {
      if (typeof Overlay !== 'undefined' && Overlay.closeMap) Overlay.closeMap();
      else enter(S.cur || 0);
      return;
    }
    if (scr == 'pil') {
      setScr(wl ? 'world' : 'map');
      return;
    }
    if (scr == 'dg' && DG) {
      const ce = cur();
      if (ce && ce.dr) {
        ce.dr = '';
        const dEl = $('#dr');
        if (dEl) dEl.textContent = '';
        const pEl = $('#dr-prev');
        if (pEl) pEl.innerHTML = '';
        return;
      }
      pause();
      return;
    }
    if (scr == 'world') {
      if (typeof MainMenu !== 'undefined' && MainMenu.togglePauseCompass) {
        MainMenu.togglePauseCompass();
      } else if (typeof Overlay !== 'undefined' && Overlay.toggleSettings) {
        Overlay.toggleSettings();
      } else if (typeof openSettings === 'function') {
        openSettings();
      }
    }
    return;
  }
  if (typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen()) return;
  if (k == 'm') {
    e.preventDefault();
    if (scr == 'world') {
      if (typeof Overlay !== 'undefined' && Overlay.toggleMap) Overlay.toggleMap();
      else setScr('map');
      return;
    } else if (scr == 'map') {
      enter(S.cur || 0);
      return;
    } else if (scr == 'dg' && DG) {
      togMinimap();
      return;
    }
    return;
  }
  if (k == 'b') {
    e.preventDefault();
    if (scr == 'world' && typeof FieldWindow !== 'undefined') {
      FieldWindow.toggle();
    }
    return;
  }
  if (k == 'r') {
    e.preventDefault();
    if (scr == 'world' && typeof FieldWindow !== 'undefined') {
      FieldWindow.open('mistakes');
    }
    return;
  }
  if (k == 'c' || k == 'h') {
    e.preventDefault();
    if (scr == 'dg' && DG) {
      if (DG.hint) {
        cdxD();
      } else {
        togHint();
      }
      return;
    } else if (scr == 'world') {
      if (typeof FieldWindow !== 'undefined' && FieldWindow.isOpen) {
        if (
          FieldWindow.isOpen() &&
          FieldWindow.getActiveTab &&
          FieldWindow.getActiveTab() === 'codex'
        )
          FieldWindow.close();
        else FieldWindow.open('codex');
      } else if (typeof Overlay !== 'undefined' && Overlay.toggleCodex) {
        Overlay.toggleCodex();
      } else {
        if (MO) {
          cl();
        } else {
          cdx();
        }
      }
      return;
    }
    return;
  }
  if (MO) {
    if (k == 'escape' || k == 'c') {
      e.preventDefault();
      cl();
      return;
    }
    return;
  }
  const m = KM[k];
  if (scr == 'world') {
    if (m) K[m] = 1;
    else if (k == 'shift' || k == ' ') {
      e.preventDefault();
      worldDash();
      return;
    } else if (k == 'e') act();
    if (k.startsWith('arrow')) e.preventDefault();
    return;
  }
  if (scr == 'map') {
    if (k == 'm' || k == 'escape') {
      e.preventDefault();
      enter(S.cur || 0);
      return;
    }
  }
  if (scr == 'dg' && DG) {
    if (m) K[m] = 1;
    else if (k == 'shift') dash();
    else if (k == 'e') act();
    else if (k == 'q') cyc(-1);
    else if (k == 'f') dgFlee();
    else if (k == 'p') pause();
    else if (k == 'm') {
      e.preventDefault();
      togMinimap();
      return;
    } else if (k == 'h') {
      e.preventDefault();
      if (DG.hint) {
        cdxD();
      } else {
        togHint();
      }
      return;
    } else if (k == 'escape' || k == 'delete') {
      const ce = cur();
      if (ce) {
        ce.dr = '';
        const dEl = $('#dr');
        if (dEl) dEl.textContent = '';
        const pEl = $('#dr-prev');
        if (pEl) pEl.innerHTML = '';
        e.preventDefault();
        return;
      }
    } else if (cur() && cur().pr.k == 'ch' && /^[1-6]$/.test(k)) {
      e.preventDefault();
      const idx = +k - 1;
      const opt = cur().pr.o[idx];
      if (opt !== undefined) kc(opt, idx);
      return;
    } else if (k == 'enter') {
      const ce = cur();
      if (ce && !DG.pause) {
        e.preventDefault();
        sub();
      }
      return;
    } else if (k == 'backspace') kp('⌫');
    else if (/^[0-9.,\-\/; √π°()]$/.test(e.key)) kp(e.key);
    else return;
    e.preventDefault();
  }
};
onkeyup = (e) => {
  const m = KM[e.key.toLowerCase()];
  if (m) K[m] = 0;
};
/* ---------- Fantasy sprites, Yggdrasil trees, outdoor tiles, world map ---------- */
const mx =
  typeof MapTilemap !== 'undefined' && MapTilemap.mx
    ? MapTilemap.mx
    : (a, b, t) => {
        const f = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
          A = f(a),
          B = f(b);
        return (
          '#' +
          A.map((v, i) =>
            Math.round(v + (B[i] - v) * t)
              .toString(16)
              .padStart(2, '0'),
          ).join('')
        );
      };
/* SVG Sprites handled by mathgic_character_sprite.js */
var TC = [
  ['#4cae52', '#3a8a42', '#8ae08a'],
  ['#c0a040', '#9a7a2a', '#ecd078'],
  ['#5a8a9a', '#436c7a', '#9ad0e0'],
  ['#7a6ac0', '#5a4ca0', '#b4a8f0'],
  ['#c0608a', '#984468', '#f0a0c4'],
];
function chibi(ex, ey, col, hat, bob, leg, ctx = X) {
  if (typeof Sprites !== 'undefined')
    Sprites.drawNPC(ctx, ex, ey, col == '#3b6ea5' ? 'kaelen' : 'bram', 0);
}
function hero(px, py, t, d) {
  if (typeof Sprites !== 'undefined') Sprites.drawHero(X, px, py, (t || 0) / 1000, d || {});
}
function yggD(ex, ey, p, a, t, opts, ctx = X) {
  if (typeof Yggdrasil !== 'undefined') return Yggdrasil.draw(ctx, ex, ey, p, a, t, opts);
}
function pilarD(ex, ey, c, opts, ctx = X) {
  const C = S.c[c],
    p = Math.min(1, C.cnt / CF.target[c]);
  const treeOpts = Object.assign({}, opts || {}, { island: c });
  yggD(ex, ey, p, C.act, performance.now() / 1000, treeOpts, ctx);
  if (opts && opts.layer === 'bg') return;
  ctx.font = 'bold 13px "Pixellari","Perfect DOS VGA 437",monospace';
  const s = fmt(C.cnt) + ' / ' + fmt(CF.target[c]),
    w = ctx.measureText(s).width + 10,
    ly = ey - 168;
  rc(ex - w / 2, ly, w, 18, 'rgba(20,10,30,.85)', ctx);
  ctx.fillStyle = C.act || p >= 1 ? '#ffd84a' : p < 0.02 ? '#a89a8a' : '#4ff0ff';
  ctx.fillText(s, ex, ly + 14);
}
function treeD(sx, sy, c, h) {
  if (typeof MapTilemap !== 'undefined') return MapTilemap.treeD(X, sx, sy, c, h);
}
function tileW(x, y, sx, sy, c, g, W, H) {
  if (typeof MapTilemap !== 'undefined')
    return MapTilemap.tileW(X, x, y, sx, sy, c, g, W, H, performance.now() / 1000);
}
function vit(i) {
  const C = S.c[i],
    target = CF.target[i] || 1;
  if (typeof Yggdrasil !== 'undefined' && Yggdrasil.getVitality) {
    const v = Yggdrasil.getVitality(i, C.cnt, target);
    return { p: v.p, C, s: C.act || v.p >= 1 ? ['Berseri Penuh', '#ffd84a'] : v.s };
  }
  const p = Math.min(1, C.cnt / target);
  return {
    p,
    C,
    s:
      C.act || p >= 1
        ? ['Berseri Penuh', '#ffd84a']
        : p < 0.01
          ? ['Layu / Mati', '#a89a8a']
          : p < 0.34
            ? ['Sekarat', '#c09a5a']
            : p < 0.67
              ? ['Pulih', '#b0d060']
              : ['Subur', '#6bcb77'],
  };
}
function treeSvg(p, a) {
  return typeof Yggdrasil !== 'undefined' ? Yggdrasil.getSVG(p, a) : '';
}
function blob(cx, cy, rx, ry, sd, k) {
  const r = rnd(sd),
    a = [];
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * 6.283,
      m = (0.78 + r() * 0.38) * k;
    a.push(
      Math.round((cx + Math.cos(t) * rx * m) / 4) * 4 +
        ',' +
        Math.round((cy + Math.sin(t) * ry * m) / 4) * 4,
    );
  }
  return a.join(' ');
}
function blobPath(cx, cy, rx, ry, sd, k) {
  const r = rnd(sd),
    pts = [],
    N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283185;
    const wave =
      1 +
      0.13 * Math.sin(a * 3 + sd * 1.7) +
      0.09 * Math.cos(a * 5 - sd * 1.1) +
      (r() - 0.5) * 0.18;
    pts.push([cx + Math.cos(a) * rx * wave * k, cy + Math.sin(a) * ry * wave * k]);
  }
  const mid = (p, q) => ((p[0] + q[0]) / 2).toFixed(1) + ',' + ((p[1] + q[1]) / 2).toFixed(1);
  let d = 'M' + mid(pts[N - 1], pts[0]);
  for (let i = 0; i < N; i++) {
    const next = pts[(i + 1) % N];
    d += 'Q' + pts[i][0].toFixed(1) + ',' + pts[i][1].toFixed(1) + ' ' + mid(pts[i], next);
  }
  return d + 'Z';
}
function buildWorldMapMarkup(opts) {
  const o = opts || {},
    isOv = !!o.isOverlay;
  const P = [
      [115, 105, 0.95],
      [320, 82, 1],
      [525, 112, 0.9],
      [205, 265, 1],
      [440, 268, 1.05],
    ],
    cl = ['#6fae5a', '#c9b27a', '#9aa6b0', '#8a82c0', '#c0709a'];
  const bgClick = isOv ? 'Overlay.hideMapTree()' : 'mapTreeX()';
  const routes = [
    [0, 1],
    [1, 2],
    [1, 3],
    [3, 4],
  ]
    .map(([a, b]) => {
      const [x0, y0] = P[a],
        [x1, y1] = P[b],
        mx0 = (x0 + x1) / 2,
        my0 = (y0 + y1) / 2 + (a === 1 && b === 3 ? 22 : -16);
      const active = unl(b);
      return `<path d="M${x0},${y0} Q${mx0},${my0} ${x1},${y1}" fill="none" stroke="${active ? 'rgba(232,198,112,0.52)' : 'rgba(180,196,214,0.2)'}" stroke-width="${active ? 2 : 1.4}" stroke-dasharray="${active ? '5 4' : '3 5'}"/>`;
    })
    .join('');
  const waves = Array.from({ length: 22 }, (_, i) => {
    const wx = 24 + ((i * 97) % 584),
      wy = 22 + ((i * 59) % 316);
    return `<path d="M${wx},${wy} q5,-3 10,0 q5,3 10,0" fill="none" stroke="rgba(165,212,235,0.22)" stroke-width="1.2" stroke-linecap="round"/>`;
  }).join('');
  const compass = `<g transform="translate(52 308)" opacity="0.55" style="pointer-events:none">
    <circle r="20" fill="rgba(8,20,38,0.45)" stroke="#d9b466" stroke-width="1"/>
    <circle r="14" fill="none" stroke="rgba(217,180,102,0.45)" stroke-width="0.8"/>
    <polygon points="0,-18 3.5,-4 0,-7 -3.5,-4" fill="#f3d485"/>
    <polygon points="0,18 3,4 0,7 -3,4" fill="#9eb4c8"/>
    <polygon points="18,0 4,3 7,0 4,-3" fill="#d9b466"/>
    <polygon points="-18,0 -4,3 -7,0 -4,-3" fill="#d9b466"/>
    <text x="0" y="-22" style="font-size:8px;fill:#f3d485;stroke:none;font-weight:700">U</text>
  </g>`;
  let svg = `<svg class="wm" viewBox="0 0 640 360" onclick="${bgClick}"><defs>
    <radialGradient id="seaGrad-${isOv ? 'ov' : 'wm'}" cx="50%" cy="45%" r="70%">
      <stop offset="0%" stop-color="#19486b"/>
      <stop offset="65%" stop-color="#0f304f"/>
      <stop offset="100%" stop-color="#081d34"/>
    </radialGradient>
  </defs>
  <rect width="640" height="360" fill="url(#seaGrad-${isOv ? 'ov' : 'wm'})"/>
  <rect x="6" y="6" width="628" height="348" rx="4" fill="none" stroke="rgba(217,180,102,0.28)" stroke-width="1.2"/>
  <g style="pointer-events:none">${waves}${routes}${compass}</g>`;
  let treeCanvases = '';
  P.forEach(([x, y, k], i) => {
    const u = unl(i),
      V = vit(i),
      g = u ? cl[i] : mx(cl[i], '#4a4a55', 0.55);
    const isCurrent = typeof S !== 'undefined' && S.cur === i;
    const goAct = isOv ? `Overlay.mapSelect(${i})` : `mapGo(${i})`;
    const trAct = isOv ? `Overlay.showMapTree(${i},${x},${y})` : `mapTree(${i},${x},${y})`;
    const cname = typeof T !== 'undefined' && T.cn && T.cn[i] ? T.cn[i] : 'Benua ' + (i + 1);
    const csub = typeof T !== 'undefined' && T.cnSub && T.cnSub[i] ? T.cnSub[i] : '';
    const badge = isOv && isCurrent ? ' · LOKASI' : '';
    const isletX = x + (i % 2 ? 66 : -66),
      isletY = y + (i < 3 ? 22 : -24);
    let biomeMarks = '';
    if (i === 0)
      biomeMarks = `<circle cx="${x - 26}" cy="${y - 6}" r="5" fill="#4f8b42"/><circle cx="${x + 28}" cy="${y + 4}" r="4.5" fill="#5b9a4b"/><circle cx="${x - 18}" cy="${y + 10}" r="4" fill="#467c3a"/>`;
    else if (i === 1)
      biomeMarks = `<polygon points="${x - 32},${y + 6} ${x - 22},${y - 6} ${x - 12},${y + 6}" fill="#a68852"/><polygon points="${x + 16},${y + 8} ${x + 26},${y - 4} ${x + 36},${y + 8}" fill="#9b7c46"/>`;
    else if (i === 2)
      biomeMarks = `<polygon points="${x - 32},${y + 8} ${x - 20},${y - 12} ${x - 8},${y + 8}" fill="#7f8e9c"/><polygon points="${x - 23},${y - 4} ${x - 20},${y - 12} ${x - 17},${y - 4}" fill="#eef5fc"/><polygon points="${x + 16},${y + 8} ${x + 26},${y - 9} ${x + 36},${y + 8}" fill="#7b8a99"/>`;
    else if (i === 3)
      biomeMarks = `<rect x="${x - 28}" y="${y - 8}" width="4" height="11" fill="#635b96"/><rect x="${x + 24}" y="${y - 5}" width="4" height="10" fill="#635b96"/><circle cx="${x + 26}" cy="${y - 8}" r="2" fill="#d9b466"/>`;
    else
      biomeMarks = `<circle cx="${x - 28}" cy="${y - 6}" r="2.2" fill="#ffd97d"/><circle cx="${x + 27}" cy="${y - 4}" r="2.2" fill="#ffd97d"/><circle cx="${x - 20}" cy="${y + 9}" r="1.8" fill="#bfe8ff"/>`;

    svg += `<g class="cont ${u ? '' : 'lk'}" onclick="event.stopPropagation();${goAct}">
      <title>${cname}${csub ? ' (' + csub + ')' : ''}</title>
      <path d="${blobPath(isletX, isletY, 20, 12, i + 11, 1)}" fill="rgba(4,12,24,0.34)"/>
      <path d="${blobPath(isletX, isletY - 1, 19, 11, i + 11, 1)}" fill="#dfd09e"/>
      <path d="${blobPath(isletX, isletY - 1, 14, 8, i + 11, 1)}" fill="${g}"/>
      <path d="${blobPath(x, y + 5, 88, 48, i + 3, 1.16)}" fill="rgba(78,176,188,0.2)"/>
      <path d="${blobPath(x, y + 4, 82, 45, i + 3, 1.06)}" fill="rgba(4,12,24,0.36)"/>
      <path d="${blobPath(x, y, 82, 45, i + 3, 1.06)}" fill="#e5d5a1"/>
      <path d="${blobPath(x, y, 80, 43, i + 3, 0.9)}" fill="${g}"/>
      <path d="${blobPath(x - 3, y - 3, 58, 31, i + 3, 0.72)}" fill="${mx(g, '#ffffff', 0.16)}"/>
      ${biomeMarks}
      <rect x="${x - 68}" y="${y + 13}" width="136" height="29" rx="5" fill="rgba(4,16,28,0.88)" stroke="${u ? 'rgba(244,214,75,0.62)' : 'rgba(158,180,200,0.38)'}" stroke-width="0.9"/>
      <circle cx="${x - 58}" cy="${y + 27.5}" r="3.2" fill="${u ? V.s[1] : '#7b98ad'}"/>
      <text x="${x - 50}" y="${y + 25}" text-anchor="start" style="text-anchor:start;font-size:9px;fill:${u ? '#fff5cf' : '#d2dfe8'};font-weight:700;stroke:none">${cname}${badge}</text>
      <text x="${x - 50}" y="${y + 36.5}" text-anchor="start" style="text-anchor:start;font-size:7.6px;fill:${u ? V.s[1] : '#9eb8cc'};font-weight:700;stroke:none">${u ? V.s[0] : (T && T.locked) || 'Terkunci'}</text>
    </g>
    <g class="trI" transform="translate(${x} ${y - 4})" onclick="event.stopPropagation();${trAct}">${treeSvg(V.p, V.C.act)}</g>`;

    treeCanvases += `<canvas class="map-tree-cv" data-tree-idx="${i}" data-ov="${isOv ? 1 : 0}" width="110" height="96" style="position:absolute;left:${((x - 55) / 6.4).toFixed(2)}%;top:${((y - 80) / 3.6).toFixed(2)}%;width:${(110 / 6.4).toFixed(2)}%;height:${(96 / 3.6).toFixed(2)}%;cursor:pointer;z-index:2;pointer-events:auto" title="Yggdrasil \u2014 ${cname}${csub ? ' (' + csub + ')' : ''}" onclick="event.stopPropagation();${trAct}"></canvas>`;
  });
  svg += '</svg>';
  return { svg, treeCanvases };
}
function renderMapTrees(tSec, container) {
  if (typeof Yggdrasil === 'undefined' || !Yggdrasil.draw) return;
  const root = container || document;
  const cvs = root.querySelectorAll('.map-tree-cv');
  if (!cvs || !cvs.length) return;
  const nowSec = tSec || 0;
  const quantTick = SETTINGS.reducedMotion ? 0 : Math.floor(nowSec * 8); // max 8Hz soft foliage sway so Peta Dunia UI stays locked at 60fps
  cvs.forEach((cv) => {
    if (!cv || !cv.dataset || cv.dataset.treeIdx == null) return;
    const i = +cv.dataset.treeIdx;
    if (!Number.isInteger(i) || i < 0 || typeof S === 'undefined' || !S || !S.c || !S.c[i]) return;
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    const V = vit(i);
    const sig = i + '_' + V.p.toFixed(2) + '_' + (V.C.act ? 1 : 0) + '_' + quantTick;
    if (cv.dataset.lastTreeSig === sig) return;
    cv.dataset.lastTreeSig = sig;
    ctx.clearRect(0, 0, cv.width, cv.height);
    Yggdrasil.draw(ctx, cv.width / 2, cv.height - 8, V.p, !!V.C.act, nowSec, {
      scale: 0.22,
      key: 'wm_' + (cv.dataset.ov === '1' ? 'ov_' : '') + i,
      island: i,
      light: true,
      aura: false,
      ground: false,
      roots: false,
      particles: false,
      wind: SETTINGS.reducedMotion ? 0 : 0.45,
      smooth: false,
    });
    const svgEl = cv.parentElement && cv.parentElement.querySelector('svg.wm');
    if (svgEl) svgEl.classList.add('map-cv-ready');
  });
}
function mapUI() {
  const m = buildWorldMapMarkup({ isOverlay: false });
  const guideMsg =
    '<small style="color:rgba(198,221,216,0.74)">Klik benua untuk berlayar · klik pohon untuk melihat vitalitas pohon · gunakan Kompas [Esc] untuk arsip & relik</small>';
  const curContinentName =
    typeof T !== 'undefined' && T.cn && T.cn[S.cur || 0]
      ? T.cn[S.cur || 0]
      : 'Benua ' + ((S.cur || 0) + 1);
  const ic = (n, c = '#f4d64b') =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(n, 15, c) : '';
  const epilogBanner = S.c.every((c) => c.act)
    ? `<div style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:12px;padding:8px 16px;background:rgba(3,17,25,0.92);border:1px solid rgba(244,214,75,0.55);border-radius:4px;box-shadow:0 6px 24px rgba(0,0,0,0.65)"><span style="font-family:var(--f-title);font-size:13.5px;letter-spacing:0.06em;color:#f4d64b">${ic('sun', 16, '#f4d64b')} ${T.end}</span><button onclick="Cutscenes.play('ending',()=>{setScr('map')})" style="border-color:rgba(31,208,196,0.6);color:#1fd0c4;font-size:11px;padding:5px 12px">Putar Epilog Fajar Kelima Pohon</button></div>`
    : '';
  return `<div class="wm-fullscreen-shell" style="position:relative;display:flex;flex-direction:column;width:100%;height:100%;padding:10px 18px 14px;box-sizing:border-box;background:radial-gradient(circle at 50% 45%, rgba(7,55,62,0.38), rgba(2,10,16,0.98))">
    <div style="display:flex;justify-content:space-between;flex-wrap:nowrap;align-items:center;gap:12px;padding-bottom:8px;border-bottom:1px solid rgba(244,214,75,0.22);flex-shrink:0">
      <div style="display:flex;flex-direction:column;gap:2px;min-width:0">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <h2 style="margin:0;display:flex;align-items:center;gap:7px;font-family:var(--f-title);font-size:16px;letter-spacing:0.1em;color:#f5db67;text-transform:uppercase">${ic('compass', 16, '#f4d64b')} ${T.map}</h2>
          <span style="display:inline-flex;align-items:center;gap:5px;padding:2px 9px;background:rgba(4,20,30,0.9);border:1px solid rgba(31,208,196,0.45);border-radius:4px;font-size:11px;color:#e6f7f5">${ic('shard', 12, '#1fd0c4')} ${T.mat}: <b style="color:#f5db67;font-family:var(--f-math)">${S.mat}</b></span>
        </div>
        <div id="mmsg">${guideMsg}</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
        <button onclick="if(typeof MainMenu!=='undefined'&&MainMenu.openPauseCompass){MainMenu.openPauseCompass();}" style="display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 12px;font-size:10.5px;letter-spacing:0.06em;text-transform:uppercase;white-space:nowrap">${ic('compass', 13, '#1fd0c4')} Kompas</button>
        <button onclick="enter(S.cur||0)" style="display:inline-flex;align-items:center;gap:5px;height:32px;border-color:rgba(31,208,196,0.7);color:#ecfffd;background:rgba(10,54,62,0.92);font-weight:700;padding:0 12px;font-size:10.5px;letter-spacing:0.06em;text-transform:uppercase;white-space:nowrap;cursor:pointer">${ic('sword', 13, '#f4d64b')} Kembali (${curContinentName}) [Esc]</button>
      </div>
    </div>
    <div class="wm-stage" style="position:relative;flex:1 1 auto;min-height:0;margin-top:8px;width:100%;height:100%;display:flex;align-items:center;justify-content:center">${m.svg}${m.treeCanvases}<div id="mt" class="pb" style="display:none;position:absolute;z-index:6" onclick="event.stopPropagation()"></div>${epilogBanner}</div>
  </div>`;
}
function mapGo(i) {
  if (!unl(i)) {
    const m = $('#mmsg');
    if (m) {
      m.innerHTML =
        '<small style="color:#ff8a8a">Aktifkan pohon benua sebelumnya terlebih dahulu.</small>';
      m.classList.remove('sh');
      void m.offsetWidth;
      m.classList.add('sh');
    }
    return;
  }
  if (S.cur === i && scr === 'world') {
    return;
  }
  enter(i);
}
function mapTree(i, x, y) {
  const V = vit(i),
    el = $('#mt'),
    csub = (T.cnSub && T.cnSub[i]) || '';
  if (!el) return;
  const trIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico
      ? MathgicIcons.ico('tree', 14, '#1e5c31')
      : '';
  const vDark = V.p >= 1 ? '#734905' : V.p < 0.01 ? '#5c4d3e' : V.p < 0.34 ? '#8f1d24' : V.p < 0.67 ? '#5c4b0c' : '#1e5c31';
  el.innerHTML = `<b style="display:flex;align-items:center;gap:6px;color:#3f1f09;font-size:12.5px">${trIco} Yggdrasil \u2014 ${T.cn[i]}</b>${csub ? `<div style="font-size:10px;color:#4a321d;margin:2px 0">${csub}</div>` : ''}<div style="margin-top:4px;font-size:11.5px;color:#18100a">Vitalitas: <b style="color:${vDark}">${V.s[0]}</b></div><div class="hp" style="margin:5px 0"><i style="width:${V.p * 100}%;background:${vDark}"></i></div><small style="color:#3a2413;font-family:var(--f-math);font-weight:700">${fmt(V.C.cnt)} / ${fmt(CF.target[i])} (${Math.round(V.p * 100)}%)</small><div style="display:flex;gap:6px;margin-top:8px"><button onclick="S.cur=${i};pilOpen(0)">${T.pil}</button><button onclick="mapTreeX()">Tutup</button></div>`;
  el.style.left = Math.min(66, Math.max(1, x / 6.4 - 18)) + '%';
  el.style.top = Math.min(60, y / 3.6 + 3) + '%';
  el.style.display = 'block';
}
function mapTreeX() {
  const el = $('#mt');
  if (el) el.style.display = 'none';
}
/* Auto-pause when tab/window is hidden (QoL 5) */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && DG && !DG.pause && !DG.over) pause();
  if (typeof AudioHooks !== 'undefined' && AudioHooks.onVisibilityChange) {
    AudioHooks.onVisibilityChange(document.hidden);
  }
});
window.addEventListener('blur', () => {
  if (DG && !DG.pause && !DG.over) pause();
});

let last = 0;
(function loop(t) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const dt = Math.min(0.05, (t - last) / 1000);
  const frameMs = t - last;
  last = t;
  if (perfManual === -1) {
    perfFrameMs.push(frameMs);
    if (perfFrameMs.length > 120) perfFrameMs.shift();
    const avgMs = perfFrameMs.reduce((a, b) => a + b, 0) / perfFrameMs.length;
    if (avgMs > 24) {
      perfHighTime += dt;
      perfLowTime = 0;
      if (perfHighTime >= 2 && !PERF) setPerf(1);
    } else if (avgMs < 14) {
      perfLowTime += dt;
      perfHighTime = 0;
      if (perfLowTime >= 5 && PERF) setPerf(0);
    }
  }
  if (!EX) EX = bld(S.cur || 0);
  const tutActive = typeof Overlay !== 'undefined' && Overlay.isTutorialActive();
  const hitStopped =
    typeof CombatJuice !== 'undefined' && CombatJuice.isPaused && CombatJuice.isPaused();
  if (scr == 'dg' && DG) {
    if (!tutActive && !hitStopped) upd(dt);
    if (DG) drawD(t);
  } else if (scr == 'world' || scr == 'title' || scr == 'pil') {
    if (scr == 'world' && !MO && !tutActive) {
      if (EX.dashCd > 0) EX.dashCd = Math.max(0, EX.dashCd - dt);
      if (EX.dashT > 0) {
        EX.dashT = Math.max(0, EX.dashT - dt);
        mv(EX, EX.dashDirX * 14 * dt, EX.dashDirY * 14 * dt, EX.g, 0.3);
      }
      const dx = K.r - K.l,
        dy = K.d - K.u;
      EX.mv = dx || dy ? 1 : 0;
      if (dx > 0) EX.dir = 1;
      else if (dx < 0) EX.dir = -1;
      if (K.u) EX.face = 'b';
      else if (K.d) EX.face = 'f';
      if (dx || dy) {
        const l = Math.hypot(dx, dy);
        mv(EX, (dx / l) * 5 * dt, (dy / l) * 5 * dt, EX.g, 0.3);
      }
    } else EX.mv = 0;
    if (scr == 'world' && typeof ThetaCompanion !== 'undefined' && ThetaCompanion.update)
      ThetaCompanion.update(dt, EX);
    drawW(t);
  } else if (scr == 'map') {
    if (typeof renderMapTrees === 'function') renderMapTrees(t / 1000, O);
  }
  const mapOvEl = document.getElementById('map-overlay-root');
  if (mapOvEl && mapOvEl.classList.contains('open') && typeof renderMapTrees === 'function') {
    renderMapTrees(t / 1000, mapOvEl);
  }
  if (!SETTINGS.reducedMotion) {
    document.querySelectorAll('.wv').forEach((s) => {
      const p = Math.max(0, +s.dataset.p || 0),
        m = 6 + 28 * Math.min(1, p);
      const speed = 0.0024 + p * 0.0068;
      const phase = t * speed;
      const lineCount = p >= 0.85 ? 4 : p >= 0.55 ? 3 : p >= 0.25 ? 2 : 1;
      const kids = s.children || (s.firstChild ? [s.firstChild] : []);
      for (let l = 0; l < 4; l++) {
        const pathEl = kids[l];
        if (!pathEl) continue;
        if (l >= lineCount) {
          pathEl.setAttribute('opacity', '0');
          continue;
        }
        const freq = 12.57 * (1 + l * 0.35),
          amp = m * (1 - l * 0.18),
          shift = phase * (1 + l * 0.28) + l * 1.4;
        let d = '';
        for (let x = 0; x <= 240; x += 4)
          d +=
            (x ? 'L' : 'M') + x + ' ' + (40 - amp * Math.sin((x / 240) * freq + shift)).toFixed(1);
        pathEl.setAttribute('d', d);
        pathEl.setAttribute('opacity', l === 0 ? '1' : (0.78 - l * 0.16).toFixed(2));
        if (l === 0)
          pathEl.setAttribute(
            'stroke-width',
            p >= 1 ? (3.1 + Math.sin(t * 0.008) * 0.7).toFixed(2) : '3',
          );
      }
      for (let n = 0; n < 2; n++) {
        const dot = kids[4 + n];
        if (!dot) continue;
        if (p >= 1) {
          const u = (t * (0.00038 + n * 0.00014) + n * 0.5) % 1,
            nx = u * 240,
            ny = 40 - m * Math.sin(u * 12.57 + phase);
          dot.setAttribute('cx', nx.toFixed(1));
          dot.setAttribute('cy', ny.toFixed(1));
          dot.setAttribute('opacity', (0.75 + 0.25 * Math.sin(t * 0.01 + n)).toFixed(2));
        } else {
          dot.setAttribute('opacity', '0');
        }
      }
    });
  }
})(0);
/* ---------- Cerita / artefak / kodeks ---------- */
const CS_Y = MathgicEngine.CS_Y;
const csH = (k, ys) =>
  `<div class=card ${ys ? `data-y="${ys}"` : ''} style="margin:4px 0"><b class=gl>${k.t}</b><br>${k.b}</div>`;
function getGuardianDialogue(c) {
  const C = S.c[c],
    totalPz = (PZ[c] || []).length,
    pzSolved = (C.pz || []).length;
  const clearedTiers = (C.cl || []).filter(Boolean).length;
  const target = CF.target[c] || 1,
    pct = Math.min(100, Math.round((C.cnt / target) * 100));
  if (C.act) {
    return {
      stageLabel: 'Pohon Pulih',
      lines: [ST[c].a],
      canActivate: false,
    };
  }
  if (C.cnt >= target) {
    return {
      stageLabel: 'Siap Aktivasi',
      lines: [
        `Energi Pohon di ${T.cn[c]} telah meluap penuh (${fmt(C.cnt)} / ${fmt(target)})! Aktifkan Pohon sekarang agar aliran gelombang kembali hidup.`,
      ],
      canActivate: true,
    };
  }
  if (clearedTiers >= 3 || (c > 2 && clearedTiers >= 1)) {
    return {
      stageLabel: `Tier Ujian: ${clearedTiers}/5`,
      lines: [
        `Luar biasa! Kau telah menaklukkan ${clearedTiers} tingkatan ruang ujian di ${T.cn[c]}. Energi Pohon kini terisi ${pct}%. Lanjutkan perjuanganmu hingga mencapai ${fmt(target)} untuk membangunkan Pohon.`,
      ],
      canActivate: false,
    };
  }
  if (totalPz > 0 && pzSolved >= totalPz && clearedTiers > 0) {
    return {
      stageLabel: 'Ujian Berjalan',
      lines: [
        `Seluruh Cendekiawan di ${T.cn[c]} sudah mempercayaimu (${pzSolved}/${totalPz}), dan kau sudah menembus ruang ujian (${clearedTiers}/5). Kumpulkan energi Pohon (${pct}%) atau taklukkan tier berikutnya!`,
      ],
      canActivate: false,
    };
  }
  if (totalPz > 0 && pzSolved >= totalPz) {
    return {
      stageLabel: 'Gerbang Terbuka',
      lines: [
        `Bagus sekali! Kau telah menolong semua ${pzSolved} Cendekiawan di ${T.cn[c]}. Pintu ruang ujian di sisi timur kini menantimu \u2014 kumpulkan energi hingga ${fmt(target)} untuk mengaktifkan Pohon.`,
      ],
      canActivate: false,
    };
  }
  if (C.talked && pzSolved > 0) {
    return {
      stageLabel: `Cendekiawan ${pzSolved}/${totalPz}`,
      lines: [
        `Kau telah membantu ${pzSolved} dari ${totalPz} Cendekiawan di ${T.cn[c]}. Sapa sarjana yang tersisa di pulau ini atau jelajahi ruang ujian.`,
      ],
      canActivate: false,
    };
  }
  if (C.talked) {
    return {
      stageLabel: 'Sedang Menjelajah',
      lines: [ST[c].n[ST[c].n.length - 1]],
      canActivate: false,
    };
  }
  return {
    stageLabel: 'Pertemuan Pertama',
    lines: ST[c].n,
    canActivate: false,
  };
}
function talk(i) {
  const c = EX.c,
    C = S.c[c],
    dlg = getGuardianDialogue(c),
    L = dlg.lines,
    idx = Math.max(0, Math.min(i || 0, L.length - 1)),
    hasMore = idx + 1 < L.length;
  C.talked = 1;
  save();
  const pSvg =
    typeof Sprites !== 'undefined'
      ? `<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;padding:8px 10px;background:#f6ead0;border:2px solid #8b5e3c;text-align:left"><div style="width:52px;height:52px;flex-shrink:0;display:grid;place-items:center;background:#e6d2aa;border:2px solid #5c3a21;image-rendering:pixelated">${Sprites.getSVG(Sprites.getGuardianId(c), {}, 44)}</div><div><h3 style="margin:0;color:#5c2f10;text-align:left;font-size:16px">${ST[c].nm}</h3><small style="font-family:var(--f-vhs);color:#634328;font-size:11px">Penjaga ${T.cn[c]} / ${dlg.stageLabel}</small></div></div>`
      : `<h3 style="color:#5c2f10">${ST[c].nm}</h3>`;
  const icB =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico
      ? MathgicIcons.ico('bolt', 14, '#fff7de')
      : '';
  const pilAction = dlg.canActivate
    ? `<button onclick="cl();pilOpen(1)" style="display:inline-flex;align-items:center;gap:6px;background:#2d633b!important;color:#fff7de!important;border-color:#1e4528!important;font-weight:700">${icB} Buka Altar Pohon</button>`
    : '';
  pn(
    `${pSvg}<div style="padding:8px 10px;background:#f6ead0;border:2px solid #8b5e3c;margin-bottom:10px;text-align:left;color:#2a180c;line-height:1.45">${L[idx]}</div><div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap">${pilAction}<button onclick="${hasMore ? `talk(${idx + 1})` : 'cl()'}">${hasMore ? T.next : T.close}</button></div>`,
  );
}
function getArt(e) {
  const c = EX.c,
    C = S.c[c];
  if (!C.art.includes(e.i)) C.art.push(e.i);
  save();
  fxB(e.x * TS, e.y * TS, '#4ff0ff', 26, 120, 0.9);
  const ok = csOK(c, e.i);
  const ic = (n, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(n, 16, col) : '';
  const infoText = ok
    ? `<div style="background:#e6f0df;border:2px solid #2d633b;padding:9px 11px;border-radius:0;margin:8px 0;text-align:left">
      <b style="display:flex;align-items:center;gap:6px;color:#2d633b">${ic('book', '#2d633b')} Rumus Terbuka di Kodeks!</b>
      <p style="margin:4px 0 0;font-size:12px;color:#2a180c">Pengetahuan ini kini dapat kamu buka kapan saja di Buku Ekspedisi (atau tekan tombol C / H saat di dungeon) untuk membantumu menjawab soal matematika.</p>
    </div>`
    : `<div style="background:#f5dcd9;border:2px solid #9e2828;padding:9px 11px;border-radius:0;margin:8px 0;text-align:left">
      <b style="display:flex;align-items:center;gap:6px;color:#9e2828">${ic('lock', '#9e2828')} Segel Pengetahuan Masih Tertutup</b>
      <p style="margin:4px 0 0;font-size:12px;color:#661a1a">Artefak ini menyimpan rumus penting, namun segelnya terkunci. Selesaikan teka-teki sarjana di benua ini terlebih dahulu agar rumus dapat dibaca di Kodeks!</p>
    </div>`;
  pn(
    `<h3 style="display:flex;align-items:center;justify-content:center;gap:6px;color:#234975">${ic('shard', '#234975')} ${T.art}</h3><p style="color:#2a180c">${T.lore}</p>${infoText}${ok ? csH(CS[c][e.i]) : ''}<button onclick="cl()">Paham &amp; Lanjutkan</button>`,
  );
}

function isPidLocked() {
  const hasLog = typeof LOG !== 'undefined' && Array.isArray(LOG) && LOG.length > 0;
  const hasProg =
    typeof S !== 'undefined' &&
    S &&
    Array.isArray(S.c) &&
    S.c.some((x) => (x.best && x.best.some((b) => b > 0)) || x.act);
  return hasLog || hasProg;
}
function copyPid() {
  const pid = typeof PID !== 'undefined' ? PID : '';
  if (!pid) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(pid)
      .then(() => toast('Kode peserta disalin: ' + pid))
      .catch(() => fallbackCopyPid(pid));
  } else fallbackCopyPid(pid);
}
function fallbackCopyPid(val) {
  try {
    const ta = document.createElement('textarea');
    ta.value = val;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    toast('Kode peserta disalin: ' + val);
  } catch (e) {}
}

var ACH_LIST = [
  {
    id: 'ach_a1',
    type: 'Achiever',
    mcoin: 5,
    name: 'Penakluk Pertama',
    desc: 'Selesaikan dungeon pertamamu',
  },
  {
    id: 'ach_a2',
    type: 'Achiever',
    mcoin: 10,
    name: 'Penguasa Benua',
    desc: 'Selesaikan 5 tier dungeon dalam satu benua',
  },
  {
    id: 'ach_a3',
    type: 'Achiever',
    mcoin: 6,
    name: 'Master Tanpa Bisikan',
    desc: 'Selesaikan dungeon tanpa membuka Bisikan Kodeks',
  },
  {
    id: 'ach_e1',
    type: 'Explorer',
    mcoin: 5,
    name: 'Kartografer Teliti',
    desc: 'Buka 100% peta lantai dalam satu run',
  },
  {
    id: 'ach_e2',
    type: 'Explorer',
    mcoin: 5,
    name: 'Pemburu Peti',
    desc: 'Buka 3 peti dalam satu dungeon',
  },
  {
    id: 'ach_e3',
    type: 'Explorer',
    mcoin: 6,
    name: 'Penjaga Sejarah',
    desc: 'Temukan 3 artefak pengetahuan',
  },
  {
    id: 'ach_s1',
    type: 'Scholar',
    mcoin: 4,
    name: 'Belajar dari Kesalahan',
    desc: 'Buka Buku Catatan Kesalahan',
  },
  {
    id: 'ach_s2',
    type: 'Scholar',
    mcoin: 4,
    name: 'Teka-teki Selesai',
    desc: 'Selesaikan teka-teki penghuni dunia',
  },
  {
    id: 'ach_s3',
    type: 'Scholar',
    mcoin: 4,
    name: 'Disiplin Riset',
    desc: 'Ekspor berkas save atau salin kode peserta',
  },
  {
    id: 'ach_k1',
    type: 'Killer',
    mcoin: 5,
    name: 'Kilat Berhitung',
    desc: 'Jawab soal dengan benar dalam tempo < 3 detik',
  },
  {
    id: 'ach_k2',
    type: 'Killer',
    mcoin: 6,
    name: 'Lolos dari Maut',
    desc: 'Kabur dari dungeon dengan HP < 20',
  },
  {
    id: 'ach_k3',
    type: 'Killer',
    mcoin: 8,
    name: 'Pantang Gentar',
    desc: 'Kalahkan 5 musuh dalam 1 run tanpa kabur',
  },
  {
    id: 'ach_mc1',
    type: 'Economy',
    mcoin: 3,
    name: 'Pemburu M-Coin',
    desc: 'Dapatkan M-Coin pertamamu dari monster dungeon',
  },
  {
    id: 'ach_wd1',
    type: 'Wardrobe',
    mcoin: 5,
    name: 'Gaya Penjaga Rasio',
    desc: 'Beli kostum atau topi pertama di Lemari Arjuna',
  },
];

function unlockAch(id) {
  if (typeof S === 'undefined' || !S) return;
  if (!S.ach) S.ach = {};
  if (S.ach[id]) return;
  S.ach[id] = Date.now();
  save();
  refreshAchHudBadge();
  const ach = ACH_LIST.find((a) => a.id === id);
  if (ach) {
    toast(
      'Prestasi Selesai: ' + ach.name + ' (+' + (ach.mcoin || 5) + ' M-Coin siap klaim di Kompas)',
    );
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('correct');
  }
}

function claimAchievement(id) {
  if (typeof S === 'undefined' || !S) return false;
  if (!S.ach || !S.ach[id]) return false;
  if (!S.achClaimed) S.achClaimed = {};
  if (S.achClaimed[id]) return false;
  const ach = ACH_LIST.find((a) => a.id === id);
  const mc = ach ? ach.mcoin || 5 : 5;
  S.achClaimed[id] = Date.now();
  if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.awardMCoin) {
    MCoinWardrobe.awardMCoin(mc, 'ach_' + id);
  } else {
    S.mcoin = (S.mcoin || 0) + mc;
    S.mcoinTotal = (S.mcoinTotal || 0) + mc;
    save();
  }
  if (typeof toast === 'function') toast('Klaim Prestasi: +' + mc + ' M-Coin!');
  refreshAchHudBadge();
  openAchievements();
  return true;
}

function claimAllAchievements() {
  if (typeof S === 'undefined' || !S || !S.ach) return 0;
  if (!S.achClaimed) S.achClaimed = {};
  let totalMc = 0,
    cnt = 0;
  ACH_LIST.forEach((a) => {
    if (S.ach[a.id] && !S.achClaimed[a.id]) {
      S.achClaimed[a.id] = Date.now();
      totalMc += a.mcoin || 5;
      cnt++;
    }
  });
  if (cnt > 0) {
    if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.awardMCoin) {
      MCoinWardrobe.awardMCoin(totalMc, 'ach_claim_all');
    } else {
      S.mcoin = (S.mcoin || 0) + totalMc;
      S.mcoinTotal = (S.mcoinTotal || 0) + totalMc;
      save();
    }
    if (typeof toast === 'function')
      toast('Berhasil klaim ' + cnt + ' prestasi (+' + totalMc + ' M-Coin)!');
    refreshAchHudBadge();
  }
  openAchievements();
  return cnt;
}

function getUnclaimedAchCount() {
  if (typeof S === 'undefined' || !S || !S.ach) return 0;
  const claimed = S.achClaimed || {};
  return ACH_LIST.filter((a) => !!S.ach[a.id] && !claimed[a.id]).length;
}
function refreshAchHudBadge() {
  const el = $('#hud-compass-badge');
  if (!el) return;
  const cnt = getUnclaimedAchCount();
  el.textContent = cnt > 9 ? '9+' : String(cnt);
  el.style.display = cnt > 0 ? 'inline-flex' : 'none';
}
var _achPage = typeof _achPage !== 'undefined' ? _achPage : 0;
function openAchievements(page) {
  const unlocked = typeof S !== 'undefined' && S && S.ach ? S.ach : {};
  const claimed = typeof S !== 'undefined' && S && S.achClaimed ? S.achClaimed : {};
  const count = ACH_LIST.filter((a) => !!unlocked[a.id]).length;
  const claimableCount = ACH_LIST.filter((a) => unlocked[a.id] && !claimed[a.id]).length;
  const trophyIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.getTrophySVG
      ? MathgicIcons.getTrophySVG(15)
      : typeof MathgicIcons !== 'undefined' && MathgicIcons.ico
        ? MathgicIcons.ico('trophy', 15, '#f4d64b')
        : '';
  const lockIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico
      ? MathgicIcons.ico('lock', 13, 'rgba(198,221,216,0.55)')
      : '';
  const coinIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG
      ? MathgicIcons.getMCoinSVG(11)
      : '';
  const cmCfg =
    typeof UILayoutConfig !== 'undefined' &&
    UILayoutConfig.CONFIG &&
    UILayoutConfig.CONFIG.coreModals
      ? UILayoutConfig.CONFIG.coreModals
      : {};
  const perPage = Math.max(1, Math.round(Number(cmCfg.achievementsPerPage || 6)));
  const achCols = Math.max(1, Math.round(Number(cmCfg.achievementsCols || 2)));
  const achGap = Number(cmCfg.achievementsGapPx != null ? cmCfg.achievementsGapPx : 6);
  const achGridCols =
    typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildGridCols
      ? UILayoutConfig.buildGridCols(achCols)
      : '1fr 1fr';
  const totalPages = Math.max(1, Math.ceil(ACH_LIST.length / perPage));
  if (typeof page === 'number') _achPage = Math.max(0, Math.min(totalPages - 1, page));
  else _achPage = Math.max(0, Math.min(totalPages - 1, _achPage || 0));
  const slice = ACH_LIST.slice(_achPage * perPage, (_achPage + 1) * perPage);
  const body = slice
    .map((a) => {
      const isDone = !!unlocked[a.id];
      const isClaimed = !!claimed[a.id];
      const mc = a.mcoin || 5;
      let rightEl = '';
      if (!isDone) {
        rightEl = `<span class="bad" style="font-size:9.5px;font-weight:700;white-space:nowrap;flex-shrink:0">+${mc}M</span>`;
      } else if (!isClaimed) {
        rightEl = `<button onclick="claimAchievement('${a.id}')" style="padding:2px 8px;font-size:10px;font-weight:800;background:linear-gradient(135deg,#f4d64b,#c89c28);color:#031119;border-color:#ffd84a;white-space:nowrap;flex-shrink:0">+${mc}${coinIco}</button>`;
      } else {
        rightEl = `<span class="ok" style="font-size:9.5px;font-weight:700;color:#1fd0c4;white-space:nowrap;flex-shrink:0">DIKLAIM</span>`;
      }
      return `<div class="card ${isDone ? '' : 'lock'}" style="margin:0;padding:6px 8px;display:flex;justify-content:space-between;align-items:center;gap:6px;text-align:left;min-width:0;border-color:${isDone && !isClaimed ? '#ffd84a' : ''}">
      <div style="min-width:0;flex:1"><div style="font-size:11px;font-weight:700;display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${isDone ? trophyIco : lockIco} <span style="overflow:hidden;text-overflow:ellipsis">${a.name}</span></div><div style="font-size:10px;opacity:0.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.desc}</div></div>
      ${rightEl}
    </div>`;
    })
    .join('');
  const pagerHtml =
    totalPages > 1
      ? `<span class="ui-pager"><button class="wood" ${_achPage <= 0 ? 'disabled' : ''} onclick="openAchievements(${_achPage - 1})" style="padding:3px 8px">&lt;</button><span>${_achPage + 1}/${totalPages}</span><button class="wood" ${_achPage >= totalPages - 1 ? 'disabled' : ''} onclick="openAchievements(${_achPage + 1})" style="padding:3px 8px">&gt;</button></span>`
      : '';
  const backHtml = '';
  pn(`<div class="ui-fixed-panel compass-themed-panel" data-ui-el="coreModals.modalPanel">
    <div style="flex-shrink:0;margin-bottom:6px">
      <h3 class="ui-panel-title" data-ui-el="coreModals.modalTitle" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;margin:0 0 2px;font-size:15px">${trophyIco} Daftar Prestasi (${count}/${ACH_LIST.length})</h3>
      <div style="font-size:10.5px;color:#1fd0c4">Klaim prestasi selesai untuk hadiah M-Coin.</div>
    </div>
    <div class="ui-fixed-body" data-ui-el="coreModals.modalBody" style="justify-content:flex-start">
      <div data-ui-el="coreModals.achievementsGrid" style="display:grid;grid-template-columns:${achGridCols};gap:${achGap}px">${body}</div>
    </div>
    <div class="ui-fixed-footer" data-ui-el="coreModals.modalFooter">
      ${pagerHtml}
      ${claimableCount > 0 ? `<button onclick="claimAllAchievements()" style="padding:4px 10px;font-size:10.5px;font-weight:800;background:linear-gradient(135deg,#ffd84a,#c89c28);color:#031119;border-color:#fff3b0">Klaim Semua (${claimableCount})</button>` : ''}
      ${backHtml}
      <button class="wood" onclick="cl()" style="padding:4px 12px;font-size:11px">Tutup</button>
    </div>
  </div>`);
}

function renderTrendSparkline(c, t) {
  if (typeof S === 'undefined' || !S || !S.c || !S.c[c]) return '';
  const allHist = S.c[c].hist && S.c[c].hist[t] ? S.c[c].hist[t] : [];
  const hist = allHist.filter((h) => h.clear);
  if (!hist || hist.length < 2) return '';
  const times = hist.map((h) => h.tm).reverse();
  const min = Math.min(...times),
    max = Math.max(...times),
    range = max - min || 1,
    W = 160,
    H = 36,
    pad = 6;
  const points = times.map((tm, idx) => {
    const x = pad + (idx / (times.length - 1)) * (W - pad * 2);
    const y = H - pad - ((tm - min) / range) * (H - pad * 2);
    return { x: Math.round(x), y: Math.round(y), tm };
  });
  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const dots = points
    .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#5c2f10" />`)
    .join('');
  const firstT = times[0],
    lastT = times[times.length - 1],
    improved = lastT < firstT,
    pct = Math.abs(Math.round(((lastT - firstT) / (firstT || 1)) * 100));
  const ic = (n, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(n, 13, col) : '';
  const note = improved
    ? `<small class="ok" style="color:#2d633b;font-weight:700;display:inline-flex;align-items:center;gap:4px">${ic('bolt', '#2d633b')} Selesai ${pct}% lebih cepat dari run sebelumnya!</small>`
    : `<small style="color:#634328;font-weight:600;display:inline-flex;align-items:center;gap:4px">${ic('clock', '#5c2f10')} Waktu penyelesaian stabil (${lastT}s)</small>`;
  return `<div class="card" style="margin:4px 0 8px;padding:8px 10px;background:#f6ead0;border:2px solid #8b5e3c;border-radius:0;text-align:center"><div style="font-size:11px;font-weight:700;color:#5c2f10;margin-bottom:4px;display:inline-flex;align-items:center;gap:5px">${ic('chart', '#5c2f10')} Tren Waktu Penyelesaian Tier (Selesai):</div><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;margin:0 auto"><polyline points="${polyline}" fill="none" stroke="#234975" stroke-width="2.2" stroke-linecap="round" />${dots}</svg><div style="margin-top:3px">${note}</div></div>`;
}

function togMinimap() {
  SETTINGS.minimap = SETTINGS.minimap ? 0 : 1;
  saveSettings();
  const disp = SETTINGS.minimap ? 'block' : 'none';
  const mm = $('#mm'),
    box = $('#dg-mm-box');
  if (box) box.style.display = disp;
  if (mm) mm.style.display = disp;
  toast(SETTINGS.minimap ? 'Minimap: Nyala' : 'Minimap: Sembunyi');
}
var _cdxTab = typeof _cdxTab !== 'undefined' ? _cdxTab : 'formulas';
var _cdxPage = typeof _cdxPage !== 'undefined' ? _cdxPage : 0;
function cdx(tab, page) {
  if (typeof Telemetry !== 'undefined' && Telemetry.setActivity) {
    try { Telemetry.setActivity('reading_material'); } catch (_e) {}
  }
  if (tab && ['formulas', 'circle'].includes(tab)) {
    _cdxTab = tab;
    if (typeof page !== 'number') _cdxPage = 0;
  }
  const unitCircle =
    typeof renderUnitCircleWidget === 'function' ? renderUnitCircleWidget({ compact: true }) : '';
  const items = [];
  CS.forEach((L, c) =>
    L.forEach((k, i) => {
      if (csOK(c, i)) items.push({ c, k, y: CS_Y[c] && CS_Y[c][i] });
    }),
  );
  const cmCfg =
    typeof UILayoutConfig !== 'undefined' &&
    UILayoutConfig.CONFIG &&
    UILayoutConfig.CONFIG.coreModals
      ? UILayoutConfig.CONFIG.coreModals
      : {};
  const perPage = Math.max(1, Math.round(Number(cmCfg.codexPerPage || 4)));
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  if (typeof page === 'number') _cdxPage = Math.max(0, Math.min(totalPages - 1, page));
  else _cdxPage = Math.max(0, Math.min(totalPages - 1, _cdxPage || 0));
  const pageItems = items.slice(_cdxPage * perPage, (_cdxPage + 1) * perPage);
  const formulasHtml = pageItems.length
    ? `<div data-ui-el="coreModals.codexFormulaList" style="display:grid;grid-template-columns:${pageItems.length > 1 ? '1fr 1fr' : '1fr'};gap:6px">${pageItems.map((it) => `<div><small style="color:#5c2f10;font-weight:700;letter-spacing:0.05em;font-size:10px">${T.cn[it.c]}</small>${csH(it.k, it.y)}</div>`).join('')}</div>`
    : '<p style="text-align:center;padding:24px 0;color:#634328">Belum ada materi kodeks yang terbuka.</p>';
  const bodyContent = _cdxTab === 'circle' ? unitCircle || formulasHtml : formulasHtml;
  const pagerHtml =
    _cdxTab === 'formulas' && totalPages > 1
      ? `<span class="ui-pager"><button class="wood" ${_cdxPage <= 0 ? 'disabled' : ''} onclick="cdx('formulas',${_cdxPage - 1})" style="padding:3px 8px">&lt;</button><span>${_cdxPage + 1}/${totalPages}</span><button class="wood" ${_cdxPage >= totalPages - 1 ? 'disabled' : ''} onclick="cdx('formulas',${_cdxPage + 1})" style="padding:3px 8px">&gt;</button></span>`
      : '';
  const ic = (n, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(n, 14, col) : '';
  let html = `<div class="ui-fixed-panel" data-ui-el="coreModals.modalPanel">
    <div style="flex-shrink:0;margin-bottom:5px">
      <h3 class="ui-panel-title" data-ui-el="coreModals.modalTitle" style="margin:0 0 5px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:15px;color:#5c2f10">${ic('book', '#5c2f10')} Kodeks</h3>
      <div style="display:flex;gap:6px;justify-content:center">
        <button ${_cdxTab === 'formulas' ? 'class=go' : ''} onclick="cdx('formulas',0)" style="font-size:11px;padding:4px 12px">Rumus (${items.length})</button>
        <button ${_cdxTab === 'circle' ? 'class=go' : ''} onclick="cdx('circle')" style="font-size:11px;padding:4px 12px">Lingkaran Satuan</button>
      </div>
    </div>
    <div id="cdx-scroll-body" class="ui-fixed-body" data-ui-el="coreModals.modalBody" style="padding:8px 10px;border:1px solid #a8875a;border-radius:4px;background:#ead8b2;text-align:left;justify-content:flex-start">
      ${bodyContent}
    </div>
    <div class="ui-fixed-footer" data-ui-el="coreModals.modalFooter">
      ${pagerHtml}
      <button onclick="if(typeof FieldWindow!=='undefined'&&FieldWindow.isOpen())FieldWindow.open('mistakes');else reviewBook()" style="padding:5px 12px;font-family:var(--f-body);font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:5px;white-space:nowrap">${ic('scroll', '#fff2c6')} Buku Catatan Kesalahan (${(S.review || []).length})</button>
      <button class="wood" onclick="bk()" style="padding:5px 14px;font-family:var(--f-body);font-size:11px;font-weight:700">${T.close}</button>
    </div>
  </div>`;
  if (
    typeof FieldWindow !== 'undefined' &&
    FieldWindow.shouldWrap &&
    FieldWindow.shouldWrap('codex')
  ) {
    html = FieldWindow.wrapHtml('codex', html);
  }
  pn(html);
}
/* ---------- Dungeon real-time top-down ---------- */
const CD = {
  sc: 0.1,
  thr: [60, 90, 120, 150, 200],
  keep: 0.25,
  ta: [1.5, 1, 0.7],
  ts: [0.7, 1, 1.3],
  tn: ['Santai', 'Normal', 'Tantang'],
  E: {
    G: { n: 'Kurcaci Siku', hp: 1, ai: 8, dm: 10, sp: 3, off: -1, pt: 10, mcoin: 1, c: '#6bb04a' },
    F: { n: 'Siluman Radian', hp: 1, ai: 5, dm: 7, sp: 4, off: 0, pt: 15, mcoin: 1, c: '#e0b030' },
    B: {
      n: 'Golem Hipotenusa',
      hp: 3,
      ai: 12,
      dm: 25,
      sp: 2.2,
      off: 1,
      pt: 40,
      mcoin: 5,
      c: '#a03030',
    },
    C: {
      n: 'Penyihir Kosinus',
      hp: 2,
      ai: 10,
      dm: 18,
      sp: 2.6,
      off: 1,
      pt: 30,
      mcoin: 2,
      c: '#8a50c8',
    },
  },
};
CF.target = [6e4, 1.5e5, 2.5e5, 9e5, 2.4e6];
let DG = null,
  tempo = 1,
  spMul = 1,
  LAST = null;
loadPrefs();
loadSettings();
const fmtT = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'),
  tOf = (d, e) => Math.max(0, Math.min(4, d.t + CD.E[e.ty].off)),
  np = (d, e) => {
    let p =
      d.rematch && e.isGuardianBoss && typeof G !== 'undefined' && G[d.rematch.domain]
        ? G[d.rematch.domain](Math.max(1, d.t + 1))
        : mkE(d.c, tOf(d, e), e.ty);
    if (d.rematchMods && d.rematchMods.includes('blind_angle') && p && p.svg)
      p = { ...p, svg: p.svg.replace(/\d+°/g, '?°') };
    return p;
  };
/* each enemy type draws from its own (overlapping) slice of the continent's question generators */
function mkE(c, t, ty) {
  return MathgicEngine.mkE(c, t, ty, Object.keys(CD.E));
}

function dm(t) {
  const c = EX.c,
    C = S.c[c],
    need = CF.need[c][t],
    n = C.pz.length,
    ok = S.unl || n >= need,
    b = bought(c, t);
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 15, col) : '';
  const bestPts = (C.best && C.best[t]) || 0;
  const historyStr =
    C.hist && C.hist[t] && C.hist[t].length
      ? C.hist[t]
          .map((h) => `${h.pts} pt (${h.clear ? 'Selesai' : 'Gugur'}, ${fmtT(h.tm)})`)
          .join(' · ')
      : '-';
  const capProgress = C.fr[t]
    ? `<div style="margin:4px 0"><small>Batas Hadiah: ${fmt(C.er[t])} / ${fmt(CF.cap * C.fr[t])}</small><div style="width:100%;height:5px;background:#d6be93;border:1px solid #8b5e3c;overflow:hidden"><div style="width:${Math.min(100, (C.er[t] / (CF.cap * C.fr[t])) * 100)}%;height:100%;background:#2d633b"></div></div>${C.er[t] >= CF.cap * C.fr[t] ? '<small class=bad>Batas hadiah tercapai, coba tier lebih tinggi</small>' : ''}</div>`
    : '';
  const hintToggleCard = `<div class="card" style="margin:8px 0;padding:10px 12px;background:${hintOn ? '#f6ead0' : '#ebd7b0'};border:2px solid ${hintOn ? '#234975' : '#7a4f0d'};border-radius:0;text-align:left">
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
    <div style="flex:1;min-width:180px">
      <div style="font-weight:700;font-size:12.5px;color:${hintOn ? '#234975' : '#5c2f10'};display:flex;align-items:center;gap:6px">
        ${hintOn ? ic('book', '#234975') + ' Mode Bisikan Kodeks: AKTIF (Hadiah x1)' : ic('bolt', '#7a4f0d') + ' Mode Murni Tanpa Bisikan: AKTIF (BONUS HADIAH x2)'}
      </div>
      <div style="font-size:11px;color:#634328;margin-top:3px">
        ${hintOn ? 'Kodeks rumus bebas dibuka saat bermain · Hadiah poin normal (x1).' : 'Tantangan murni: Seluruh hadiah poin dikalikan 2 (x2)! Membuka Kodeks saat pertarungan akan membatalkan bonus ini.'}
      </div>
    </div>
    <button onclick="hintOn=!hintOn;savePrefs();dm(${t})" style="font-weight:700;padding:5px 12px;background:${hintOn ? '#234975' : '#2d633b'}!important;border:2px solid #3b2313!important;color:#fff7de!important">
      ${hintOn ? 'Matikan (Ambil x2)' : 'Nyalakan (Bantuan)'}
    </button>
  </div>
</div>`;
  const body = !ok
    ? `<p class=bad style="display:flex;align-items:center;justify-content:center;gap:6px">${ic('lock', '#8f1d24')} ${T.needpz}: ${n}/${need}</p>`
    : !b
      ? `<p class=bad>${T.mat}: ${CF.cost[c][t]} (kamu punya ${S.mat})</p><div style="display:flex;justify-content:center;gap:8px;margin-top:8px"><button ${S.mat < CF.cost[c][t] ? 'disabled' : ''} onclick="buy(${c},${t})">${T.buy}</button><button onclick="cl()">${T.close}</button></div>`
      : `<div class="card" style="margin:6px 0;padding:7px 10px"><small style="color:#18100a">Target selesai: <b>${CD.thr[t]} pt</b> · Rekor terbaik: <b>${bestPts} pt</b><br>Riwayat: ${historyStr}</small>${capProgress}</div>${hintToggleCard}<p style="display:flex;align-items:center;justify-content:center;gap:5px;flex-wrap:wrap;margin:6px 0"><span>Tempo:</span> ${CD.tn.map((x, i) => `<button ${i == tempo ? 'class="go"' : ''} onclick="tempo=${i};savePrefs();dm(${t})">${x}</button>`).join('')}</p><p style="margin:4px 0 8px"><small style="color:#4a321d">Kumpulkan poin lalu kabur lewat pintu keluar (min. ${CD.thr[t]} pt untuk clear). Disentuh musuh = terkunci bertarung (F = kabur).</small></p><div style="display:flex;justify-content:center;gap:10px;margin-top:6px"><button onclick="go(${t})" style="background:#1e5c31!important;border-color:#133c20!important;color:#ffffff!important;padding:6px 20px">${T.start}</button><button onclick="cl()" style="padding:6px 16px">${T.close}</button></div>`;
  const closeFallback = !ok ? `<div style="margin-top:8px"><button onclick="cl()">${T.close}</button></div>` : '';
  pn(
    `<h3 style="display:flex;align-items:center;justify-content:center;gap:6px;color:#3f1f09;margin:0 0 3px">${ic('portal', '#1e4270')} Gerbang Runtuhan ${t + 1} \u2014 ${T.cn[c]} ${C.cl[t] ? ic('check', '#1e5c31') : ''}</h3><p style="margin:2px 0 6px;color:#4a321d">${T.rew}: <b style="color:#18100a">poin \u00d7 ${fmt(CF.tm[t] * CD.sc * (hintOn ? 1 : 2) * CF.chal[c])}</b></p>${body}${closeFallback}`,
  );
}
function buy(c, t) {
  if (S.mat >= CF.cost[c][t]) {
    S.mat -= CF.cost[c][t];
    S.c[c].tu[t] = 1;
    if (typeof Telemetry !== 'undefined' && Telemetry.recordUpgradeAcquired) {
      try {
        Telemetry.recordUpgradeAcquired({ upgradeKind: 'tier_unlock', continent: c + 1, tier: t + 1, costShards: CF.cost[c][t] });
      } catch (_e) {}
    }
    save();
    dm(t);
  }
}
function genDG() {
  const W = 40,
    H = 30;
  for (;;) {
    const g = Array.from({ length: H }, () => Array(W).fill(1)),
      Rs = [];
    for (let k = 0; k < 80 && Rs.length < 11; k++) {
      const w = R(4, 8),
        h = R(4, 7),
        x = R(1, W - w - 1),
        y = R(1, H - h - 1);
      if (
        Rs.some((r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)
      )
        continue;
      Rs.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = 0;
    }
    if (Rs.length < 8) continue;
    for (let i = 1; i < Rs.length; i++) {
      const a = Rs[i - 1],
        b = Rs[i];
      for (let x = Math.min(a.cx, b.cx); x <= Math.max(a.cx, b.cx); x++) g[a.cy][x] = 0;
      for (let y = Math.min(a.cy, b.cy); y <= Math.max(a.cy, b.cy); y++) g[y][b.cx] = 0;
    }
    return { g, W, H, Rs };
  }
}
function spawnEn(d, ty, x, y) {
  const e = {
    id: d.nid++,
    ty,
    x,
    y,
    hp: CD.E[ty].hp,
    mx: CD.E[ty].hp,
    dr: '',
    at: 0,
    eng: 0,
    st: 'idle',
    wd: 0,
    wa: [0, 0],
    stun: 0,
    ri: 0,
  };
  e.pr = np(d, e);
  d.en.push(e);
  return e;
}
function newDG(a, b, cArg) {
  const isRematchSig = typeof b === 'number' && cArg && typeof cArg === 'object';
  const c = isRematchSig ? a : EX ? EX.c : 0,
    t = isRematchSig ? b : typeof a === 'number' ? a : 0,
    opts = isRematchSig ? cArg : b && typeof b === 'object' ? b : {};
  const m = genDG(),
    g = m.g,
    fl = [];
  g.forEach((r, y) =>
    r.forEach((v, x) => {
      if (!v) fl.push([x, y]);
    }),
  );
  const s = m.Rs[0],
    ex = m.Rs.reduce((aR, r) =>
      Math.abs(r.cx - s.cx) + Math.abs(r.cy - s.cy) >
      Math.abs(aR.cx - s.cx) + Math.abs(aR.cy - s.cy)
        ? r
        : aR,
    ),
    used = new Set([s.cx + ',' + s.cy, ex.cx + ',' + ex.cy]),
    pk = (md) => {
      for (let i = 0; i < 600; i++) {
        const p = P(fl);
        if (!used.has(p + '') && Math.hypot(p[0] - s.cx, p[1] - s.cy) >= md) {
          used.add(p + '');
          return p;
        }
      }
      return P(fl);
    },
    items = [];
  for (let i = 0; i < 8; i++) {
    const p = pk(6),
      dd = Math.hypot(p[0] - s.cx, p[1] - s.cy);
    items.push({
      k: 'ch',
      x: p[0],
      y: p[1],
      v: Math.round((15 + dd * 2.5) * (0.8 + _rng() * 0.4)),
      o: 0,
    });
  }
  for (let i = 0; i < 10; i++) {
    const p = pk(5);
    items.push({ k: 'tr', x: p[0], y: p[1], o: 0 });
  }
  for (let i = 0; i < 4; i++) {
    const p = pk(4);
    items.push({ k: 'hp', x: p[0], y: p[1], o: 0 });
  }
  const d = {
    c,
    t,
    g,
    W: m.W,
    H: m.H,
    Rs: m.Rs,
    fls: fl,
    x: s.cx + 0.5,
    y: s.cy + 0.5,
    dir: [0, 1],
    hp: 100,
    pts: 0,
    mcoinEarned: 0,
    tm: 0,
    hint: hintOn,
    tempo,
    items,
    ex: { x: ex.cx, y: ex.cy },
    en: [],
    nid: 1,
    sp: 8,
    exp: g.map((r) => r.map(() => 0)),
    dash: 0,
    dashT: 0,
    cp: 0,
    ec: 0,
    shrineHold: 0,
    fx: 0,
    tc: 0,
    lock: 0,
    sel: 0,
    selT: 0,
    ui: 0,
    ua: 1,
    kills: 0,
    ok: 0,
    tot: 0,
    solve: [],
    taken: 0,
    maxc: 0,
    wrong: [],
    god: 0,
    pause: 0,
    dv: 0,
    over: 0,
    inv: 0,
    fz: 0,
    fled: 0,
    cam: null,
    angleShieldUsed: 0,
    cosAutoFixUsed: 0,
    healCrystalUsed: 0,
    trapShieldUsed: 0,
    regenTimer: 0,
    wardrobeRegenTimer: 0,
    timePotionBonus: 0,
  };
  for (let i = 0; i < 5; i++) {
    const p = pk(9);
    spawnEn(d, P(['G', 'G', 'F', 'B']), p[0] + 0.5, p[1] + 0.5);
  }
  return d;
}
function go(t) {
  cl(null, true);
  DG = newDG(t);
  DG.itemsCollected = 0;
  DG.healingItemsUsed = 0;
  DG.upgradesAcquired = 0;
  if (typeof Telemetry !== 'undefined' && Telemetry.startRun) {
    try {
      Telemetry.startRun({
        continent: DG.c + 1,
        tier: DG.t + 1,
        tempo: CD.tn[DG.tempo],
        hintEnabled: !!DG.hint,
      });
    } catch (_e) {}
  }
  K.l = K.r = K.u = K.d = 0;
  scr = 'dg';
  setScr('dg');
  if (typeof AudioHooks !== 'undefined' && AudioHooks.onDungeonStart) {
    AudioHooks.onDungeonStart(DG.c, DG.t, CD.tn[DG.tempo]);
  }
  buildH();
  cardsR();
  ansR();
  devr();
  if (
    typeof Overlay !== 'undefined' &&
    Overlay.startDungeonExplorationTutorial &&
    typeof S !== 'undefined' &&
    !S.seenTutDungeon
  ) {
    setTimeout(() => {
      if (scr === 'dg' && typeof DG !== 'undefined' && DG && !DG.over && !MO)
        Overlay.startDungeonExplorationTutorial();
    }, 250);
  }
}
const los = (a, b, g) => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.4);
  for (let i = 1; i < n; i++)
    if (blk(g, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return 0;
  return 1;
};
function getMods() {
  return null;
}
function enemyDelay(d, e) {
  const mods = getMods();
  return (
    CD.E[e.ty].ai * CD.ta[d.tempo] + (mods ? mods.extraThinkTime : 0) + (d.timePotionBonus || 0)
  );
}
function dmg(d, n, force) {
  if (d.god || d.over) return;
  if (!force && d.tm < d.inv) return;
  const mods = getMods();
  if (!force && mods) {
    if (mods.blockChance > 0 && _rng() < mods.blockChance) {
      toast('Aegis Sudut Apit menangkis serangan!');
      return;
    }
    if (mods.angleShield && !d.angleShieldUsed) {
      d.angleShieldUsed = 1;
      toast('Jimat Sudut menghalau serangan!');
      return;
    }
    if (mods.damageMult < 1) n = Math.max(1, Math.round(n * mods.damageMult));
  }
  d.hp = Math.max(0, d.hp - n);
  if (d.hp > 0 && d.hp < 25 && mods && mods.healCrystal && !d.healCrystalUsed) {
    d.healCrystalUsed = 1;
    d.hp = Math.min(100, d.hp + 30);
    if (typeof PixelVFX !== 'undefined' && PixelVFX.spawnHealAura)
      PixelVFX.spawnHealAura(d.x * TS, d.y * TS);
    toast('Kristal Pemulih memulihkan +30 HP!');
  }
  if (d.hp < 30) tip('low_hp', 'Darah kritis! Cari potion hijau untuk memulihkan HP.');
  d.taken += n;
  shake(force ? 4 : 7);
  fxB(d.x * TS, d.y * TS - 10, '#ff5a5a', 12, 100, 0.5);
  d.cp = 0;
  d.ec = 0;
  d.fx = d.tm + 0.2;
  if (d.hp <= 0) endDG(0);
}
function spawnRand(d) {
  if (d.en.length >= 14) return;
  const t = d.tm,
    w = t < 60 ? { G: 10, F: 1 } : t < 150 ? { G: 6, F: 3, B: 2 } : { G: 4, F: 3, B: 3, C: 3 },
    ks = Object.keys(w);
  let r = _rng() * ks.reduce((a, k) => a + w[k], 0),
    ty = ks[0];
  for (const k of ks) {
    if ((r -= w[k]) <= 0) {
      ty = k;
      break;
    }
  }
  for (let i = 0; i < 60; i++) {
    const p = P(d.fls),
      x = p[0] + 0.5,
      y = p[1] + 0.5;
    if (
      Math.hypot(x - d.x, y - d.y) >= 8 &&
      (Math.abs(x - d.x) > 10.5 || Math.abs(y - d.y) > 6.3)
    ) {
      spawnEn(d, ty, x, y);
      return;
    }
  }
}
function upd(dt) {
  const d = DG;
  if (
    !d ||
    d.pause ||
    MO ||
    d.over ||
    (typeof Overlay !== 'undefined' && Overlay.isTutorialActive()) ||
    (typeof CombatJuice !== 'undefined' && CombatJuice.isPaused && CombatJuice.isPaused())
  )
    return;
  d.tm += dt;
  const T_ = d.tm,
    mods = getMods();
  if (d.rematch && d.rematchLimit > 0 && T_ >= d.rematchLimit) {
    toast('Waktu Rematch Habis!');
    return endDG(0);
  }
  const eg0 = d.en.filter((e) => e.eng),
    fz = eg0.length > 0;
  eg0.forEach((e, i) => (e.ri = i));
  d.fz = fz;
  let dx = K.r - K.l,
    dy = K.d - K.u;
  if (dx || dy) {
    const l = Math.hypot(dx, dy);
    dx /= l;
    dy /= l;
    d.dir = [dx, dy];
    if (K.u) d.face = 'b';
    else if (K.d) d.face = 'f';
  }
  if (fz) d.dashT = 0;
  const walkSp = 4.5 * (mods ? mods.moveSpeedMult : 1),
    dashSp = 14 * (mods ? mods.dashMult : 1);
  if (d.dashT > 0) {
    d.dashT -= dt;
    mv(d, d.dir[0] * dashSp * dt, d.dir[1] * dashSp * dt, d.g, 0.3);
  } else if (!fz && (dx || dy)) mv(d, dx * walkSp * dt, dy * walkSp * dt, d.g, 0.3);
  if (d.dash > 0) d.dash -= dt;
  if (mods && mods.regenPer4Sec && !fz && d.hp > 0 && d.hp < 100) {
    d.regenTimer = (d.regenTimer || 0) + dt;
    if (d.regenTimer >= 4) {
      d.regenTimer -= 4;
      d.hp = Math.min(100, d.hp + 1);
    }
  }
  if (mods && mods.regenPer6Sec && !fz && d.hp > 0 && d.hp < 100) {
    d.wardrobeRegenTimer = (d.wardrobeRegenTimer || 0) + dt;
    if (d.wardrobeRegenTimer >= 6) {
      d.wardrobeRegenTimer -= 6;
      d.hp = Math.min(100, d.hp + mods.regenPer6Sec);
    }
  }
  const tx = Math.floor(d.x),
    ty = Math.floor(d.y);
  for (let y = ty - 7; y <= ty + 7; y++)
    for (let x = tx - 7; x <= tx + 7; x++)
      if (d.g[y] && d.g[y][x] !== undefined && Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) < 6.5)
        d.exp[y][x] = 1;
  const ch = d.items.find(
    (i) => i.k == 'ch' && !i.o && Math.hypot(i.x + 0.5 - d.x, i.y + 0.5 - d.y) < 0.7,
  );
  if (ch && !fz) {
    d.cp += dt;
    tip('chest', 'Tahan di dekat peti untuk membukanya!');
    if (d.cp >= 1.5) {
      ch.o = 1;
      d.itemsCollected = (d.itemsCollected || 0) + 1;
      const chPts = Math.round(ch.v * (mods ? mods.chestBonusMult : 1));
      d.pts += chPts;
      if (typeof Telemetry !== 'undefined' && Telemetry.recordItemCollected) {
        try { Telemetry.recordItemCollected({ itemKind: 'chest', value: chPts }); } catch (_e) {}
      }
      if (mods && mods.chestBonusMult > 1 && typeof S !== 'undefined') {
        S.mat = (S.mat || 0) + 1;
        toast('+' + chPts + ' poin · +1 Serpihan');
      } else toast('+' + chPts + ' poin');
      fxB((ch.x + 0.5) * TS, (ch.y + 0.5) * TS, '#ffd84a', 22, 110, 0.8);
      d.cp = 0;
    }
  } else d.cp = 0;
  d.items.forEach((i) => {
    if (i.o || i.x != tx || i.y != ty) return;
    if (i.k == 'tr') {
      if (mods && mods.trapImmuneOnce && !d.trapShieldUsed) {
        d.trapShieldUsed = 1;
        i.o = 1;
        toast('Mahkota Eudoxus menahan jebakan pertama!');
      } else if (T_ > d.tc) {
        d.tc = T_ + 1;
        dmg(d, 10);
      }
    } else if (i.k == 'hp') {
      i.o = 1;
      d.itemsCollected = (d.itemsCollected || 0) + 1;
      d.healingItemsUsed = (d.healingItemsUsed || 0) + 1;
      if (typeof Telemetry !== 'undefined' && Telemetry.recordItemCollected) {
        try { Telemetry.recordItemCollected({ itemKind: 'heal_potion', value: 25 }); } catch (_e) {}
      }
      fxB((i.x + 0.5) * TS, (i.y + 0.5) * TS, '#6bcb77', 14, 80, 0.7);
      if (typeof PixelVFX !== 'undefined' && PixelVFX.spawnHealAura)
        PixelVFX.spawnHealAura(d.x * TS, d.y * TS);
      Sfx.play('chime');
      d.hp = Math.min(100, d.hp + 25);
    }
  });
  if (d.over) return;
  if (!fz && Math.hypot(d.ex.x + 0.5 - d.x, d.ex.y + 0.5 - d.y) < 0.7) {
    tip('exit', 'Pintu keluar! Tahan di sini untuk kabur dan menyimpan poin.');
    d.ec += dt;
    if (d.ec >= 1.5) return endDG(1);
  } else d.ec = 0;
  d.sp -= dt;
  if (spMul > 0 && d.sp <= 0) {
    d.sp = (12 - 9 * Math.min(1, T_ / 300)) / (CD.ts[d.tempo] * spMul);
    spawnRand(d);
  }
  d.en.forEach((e) => {
    if (d.over) return;
    const E = CD.E[e.ty],
      dist = Math.hypot(e.x - d.x, e.y - d.y),
      iv = enemyDelay(d, e);
    if (e.ty === 'B' && e.hp === 1 && e.mx > 1 && !e.enraged) {
      e.enraged = 1;
      if (e.eng) e.at = Math.min(e.at, T_ + Math.max(2, iv * 0.7));
      fxB(e.x * TS, e.y * TS, '#ff5a5a', 10, 90, 0.4);
      if (typeof CombatJuice !== 'undefined')
        CombatJuice.spawnFloatingText(e.x * TS, e.y * TS - 22, 'MURKA!', '#ff5a5a', true);
    }
    if (!e.eng) {
      if (T_ < e.stun) return;
      if (e.st != 'chase' && dist < 6 && los(e, d, d.g)) e.st = 'chase';
      if (e.st == 'chase' && dist > 10) e.st = 'idle';
      if (e.st == 'chase') {
        const l = dist || 1;
        let chSp = E.sp;
        if (e.ty === 'F') {
          e.dashCd = (e.dashCd || 0) - dt;
          e.dashT = Math.max(0, (e.dashT || 0) - dt);
          if (e.dashCd <= 0 && dist > 1.3 && dist < 5.5) {
            e.dashT = 0.45;
            e.dashCd = 2.4;
            fxB(e.x * TS, e.y * TS, '#ffd84a', 5, 55, 0.25);
          }
          if (e.dashT > 0) chSp *= 1.85;
        } else if (e.ty === 'B' && e.enraged) chSp *= 1.25;
        mv(e, ((d.x - e.x) / l) * chSp * dt, ((d.y - e.y) / l) * chSp * dt, d.g, 0.3);
        const engDist = e.ty === 'C' ? 1.35 : 1;
        if (dist < engDist) {
          e.eng = 1;
          e.at = T_ + iv;
          e.ri = eg0.length;
          e.dr = '';
          if (e.ty === 'C') e.castCd = 3.2;
          if (typeof AudioHooks !== 'undefined' && AudioHooks.onEncounterLock) {
            const ecMap = { G: 'grunt', F: 'cepat', B: 'brute', C: 'caster' };
            AudioHooks.onEncounterLock(eg0.length === 0, d.c, ecMap[e.ty] || 'grunt');
          }
          if (typeof Telemetry !== 'undefined') {
            try {
              if (Telemetry.recordEncounterStarted)
                Telemetry.recordEncounterStarted({ enemyId: e.id, enemyType: CD.E[e.ty].n, continent: d.c + 1, tier: d.t + 1 });
              if (Telemetry.recordQuestionPresented)
                Telemetry.recordQuestionPresented(e.pr, { continent: d.c + 1, tier: d.t + 1, enemyType: CD.E[e.ty].n });
            } catch (_e) {}
          }
          tip('engage', 'Terkunci! Jawab soal di kanan atau tekan F untuk kabur.');
        }
      } else {
        e.wd -= dt;
        if (e.wd <= 0) {
          e.wd = R(15, 30) / 10;
          const a = _rng() * 6.28;
          e.wa = [Math.cos(a), Math.sin(a)];
        }
        mv(e, e.wa[0] * E.sp * 0.4 * dt, e.wa[1] * E.sp * 0.4 * dt, d.g, 0.3);
      }
    } else {
      if (dist > 6) {
        e.eng = 0;
        e.st = 'chase';
      } else {
        {
          const n = Math.max(1, eg0.length),
            an = -1.57 + (6.283 * (e.ri || 0)) / n,
            orbR = e.ty === 'C' ? 1.25 : 0.9;
          let gx = d.x + Math.cos(an) * orbR,
            gy = d.y + Math.sin(an) * orbR,
            hold = 0.08;
          if (blk(d.g, gx, gy)) {
            gx = d.x;
            gy = d.y;
            hold = 0.9;
          }
          const l = Math.hypot(gx - e.x, gy - e.y);
          if (l > hold) {
            const st = Math.min(l - hold, E.sp * dt);
            mv(e, ((gx - e.x) / l) * st, ((gy - e.y) / l) * st, d.g, 0.3);
          }
        }
        if (e.ty === 'C') {
          e.castCd = (e.castCd !== undefined ? e.castCd : 3.2) - dt;
          if (e.castCd <= 0) {
            e.castCd = 3.2;
            fxB(e.x * TS, e.y * TS, '#b37dff', 8, 70, 0.35);
            if (typeof CombatJuice !== 'undefined')
              CombatJuice.spawnFloatingText(
                e.x * TS,
                e.y * TS - 20,
                'Akselerasi!',
                '#b37dff',
                false,
              );
            d.en.forEach((z) => {
              if (z.eng) z.at = Math.max(T_ + 0.8, z.at - 0.65);
            });
          }
        }
        if (T_ >= e.at) {
          e.warned = 0;
          const hitDm = e.ty === 'B' && e.enraged ? Math.round(E.dm * 1.2) : E.dm;
          if (typeof Telemetry !== 'undefined' && Telemetry.recordQuestionTimedOut) {
            try { Telemetry.recordQuestionTimedOut(e.pr, { enemyType: CD.E[e.ty].n, damage: hitDm }); } catch (_e) {}
          }
          dmg(d, hitDm);
          e.at = T_ + iv;
        }
      }
    }
  });
  if (d.over) return;
  const eg = d.en.filter((e) => e.eng);
  d.maxc = Math.max(d.maxc, eg.length);
  if (!eg.some((e) => e.id == d.sel)) {
    const urg = [...eg].sort((a, b) => a.at - b.at)[0];
    d.sel = urg ? urg.id : 0;
    d.selT = T_;
    d.ua = 1;
  }
  d.ui -= dt;
  if (d.ui <= 0) {
    d.ui = 0.2;
    cardsR();
  }
  if (d.ua) {
    d.ua = 0;
    ansR();
  }
}
const cur = () => {
  const d = DG;
  return d && d.en.find((e) => e.id == d.sel && e.eng);
};
function dismissWrongExp() {
  if (typeof DG !== 'undefined' && DG) {
    DG.wrongExp = null;
    DG.lastWrong = null;
    if (DG.expTimer) {
      clearTimeout(DG.expTimer);
      DG.expTimer = null;
    }
  }
  if (typeof ansR === 'function') ansR();
}
function sub(bypass) {
  const d = DG,
    e = cur();
  if (!d || !e || d.pause) return;
  if (!bypass && d.tm < d.lock) {
    toast('Terkunci sebentar…');
    return;
  }
  if (e.pr.k != 'ch' && !e.dr) return;
  const ok = chk(e.dr, e.pr);
  const inp = $('#inp');
  if (inp && e.pr.k != 'ch') {
    inp.style.transition = 'all .2s';
    if (ok) {
      inp.style.borderColor = '#2e7d32';
      inp.style.background = '#e8f5e9';
      inp.style.color = '#1b5e20';
    } else {
      inp.style.borderColor = '#c62828';
      inp.style.background = '#ffebee';
      inp.style.color = '#b71c1c';
    }
  }
  fin(e, ok, e.dr, 0);
}
function fin(e, ok, v, dv) {
  const d = DG,
    p = e.pr,
    ms = (d.tm - d.selT) * 1000,
    eg = d.en.filter((z) => z.eng).length,
    mods = getMods();
  d.tot++;
  lg(d.c, d.t, p.y, ok, d.hint, 1, Math.round(ms), dv, v, p.q);
  const errCategory = ok
    ? null
    : typeof MathgicEngine !== 'undefined' && MathgicEngine.classifyError
      ? MathgicEngine.classifyError(v, p)
      : 'unclassified_error';
  Object.assign(LOG[LOG.length - 1], {
    questionId: p.questionId || null,
    questionTopic: p.questionTopic || p.y,
    questionSubtopic: p.questionSubtopic || p.y,
    questionGradeLevel: p.questionGradeLevel || null,
    generationSeed: p.generationSeed != null ? p.generationSeed : null,
    targetMisconception: p.targetMisconception || null,
    errorCategory: errCategory,
    enemyType: CD.E[e.ty].n,
    concurrent: eg,
    tempo: CD.tn[d.tempo],
  });
  saveLog();
  if (typeof Telemetry !== 'undefined' && Telemetry.recordQuestionAnswered) {
    try {
      Telemetry.recordQuestionAnswered(p, {
        submittedAnswer: v,
        correct: !!ok,
        responseMs: Math.round(ms),
        hintUsed: !!d.hint,
        explanationViewed: !ok && typeof SETTINGS !== 'undefined' && SETTINGS.directExp !== 0,
        questionCompleted: !!ok,
        errorCategory: errCategory,
        continent: d.c + 1,
        tier: d.t + 1,
        enemyType: CD.E[e.ty].n,
      });
    } catch (_e) {}
  }
  if (!ok && mods && mods.cosAutoFix && !d.cosAutoFixUsed) {
    d.cosAutoFixUsed = 1;
    ok = 1;
    toast('Benteng Proyeksi mengoreksi jawaban!');
  }
  if (ok) {
    d.lastWrong = null;
    d.stepHintText = null;
    let ptGain = CD.E[e.ty].pt;
    if (mods) {
      if (mods.ptBonusMult > 0) ptGain = Math.round(ptGain * (1 + mods.ptBonusMult));
      if (mods.pythBonus > 1 && p.y === 'ratio') ptGain = Math.round(ptGain * mods.pythBonus);
      if (!d.hint && mods.noHintBonusMult > 0)
        ptGain = Math.round(ptGain * (1 + mods.noHintBonusMult));
    }
    Sfx.play('correct');
    if (typeof MathgicAudio !== 'undefined') MathgicAudio.playBladeClank();
    toast('Benar! +' + ptGain + ' Poin');
    if (typeof CombatJuice !== 'undefined') {
      CombatJuice.triggerHitStop();
      CombatJuice.spawnFloatingText(
        e.x * TS,
        e.y * TS - 15,
        '+' + ptGain + ' Poin',
        '#6bcb77',
        true,
      );
      CombatJuice.spawnImpactSparks(e.x * TS, e.y * TS, 0, '#ffd84a');
    }
    if (typeof PixelVFX !== 'undefined' && PixelVFX.spawnCollectBurst)
      PixelVFX.spawnCollectBurst(e.x * TS, e.y * TS, 'gold');
    d.ok++;
    d.solve.push(ms);
    e.hp--;
    if (mods && mods.splashOnCorrect) {
      const splashTarget = d.en.find((z) => z !== e && z.eng && z.hp > 1);
      if (splashTarget) splashTarget.hp--;
    }
    if (e.hp <= 0) {
      fxB(e.x * TS, e.y * TS, CD.E[e.ty].c, 18, 120, 0.7);
      shake(3);
      d.pts += ptGain;
      d.kills++;
      if (typeof Telemetry !== 'undefined') {
        try {
          if (Telemetry.recordKill) Telemetry.recordKill();
          if (Telemetry.recordEncounterCompleted)
            Telemetry.recordEncounterCompleted({ enemyId: e.id, enemyType: CD.E[e.ty].n, outcome: 'defeated' });
        } catch (_e) {}
      }
      if (typeof S !== 'undefined') {
        let shardGain = e.ty === 'B' ? 3 : 1;
        if (mods && e.ty === 'B' && mods.bossShardMult > 1) shardGain *= mods.bossShardMult;
        if (mods && mods.radianShardBonus && p.y === 'rad') shardGain += 1;
        S.mat = (S.mat || 0) + shardGain;
        if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.awardMonsterKill) {
          MCoinWardrobe.awardMonsterKill(e.ty, { x: e.x * TS, y: e.y * TS - 30, isBoss: false });
        } else {
          const mc = (CD.E[e.ty] && CD.E[e.ty].mcoin) || 1;
          S.mcoin = (S.mcoin || 0) + mc;
          S.mcoinTotal = (S.mcoinTotal || 0) + mc;
          d.mcoinEarned = (d.mcoinEarned || 0) + mc;
          if (typeof CombatJuice !== 'undefined')
            CombatJuice.spawnFloatingText(
              e.x * TS,
              e.y * TS - 30,
              '+' + mc + ' M-Coin',
              '#ffd84a',
              true,
            );
        }
        unlockAch('ach_mc1');
      }
      d.en = d.en.filter((z) => z !== e);
      d.sel = 0;
      if (
        !d.en.some((z) => z.eng) &&
        typeof AudioHooks !== 'undefined' &&
        AudioHooks.onEncounterClear
      ) {
        AudioHooks.onEncounterClear(d.c);
      }
    } else {
      if (e.ty === 'C') e.castCd = 3.2;
      e.pr = np(d, e);
      if (typeof Telemetry !== 'undefined' && Telemetry.recordQuestionPresented) {
        try { Telemetry.recordQuestionPresented(e.pr, { continent: d.c + 1, tier: d.t + 1, enemyType: CD.E[e.ty].n }); } catch (_e) {}
      }
      fxB(e.x * TS, e.y * TS, '#fff', 6, 70, 0.35);
    }
  } else {
    Sfx.play('wrong');
    toast('Belum Tepat!');
    if (typeof CombatJuice !== 'undefined')
      CombatJuice.spawnFloatingText(e.x * TS, e.y * TS - 15, 'Meleset', '#ff5a5a', false);
    if (!S.review) S.review = [];
    const badge =
      typeof num === 'function' && p.ans != null && Math.abs(num(v) - num(p.ans)) <= 1
        ? 'Salah Hitung Akhir'
        : 'Salah Konsep/Rumus';
    S.review.unshift({
      questionId: p.questionId || null,
      q: p.q,
      x: p.x,
      ans: p.ans,
      c: d.c,
      t: d.t,
      y: p.y,
      dr: v,
      badge,
      errorCategory: errCategory,
      targetMisconception: p.targetMisconception || null,
      ts: Date.now(),
    });
    if (S.review.length > 30) S.review.length = 30;
    d.lock = d.tm + 0.8;
    shake(2);
    d.wrong.push({ q: p.q, x: p.x, ans: p.ans, dr: v, badge, errorCategory: errCategory, c: d.c, t: d.t, y: p.y });
    if (typeof SETTINGS !== 'undefined' && SETTINGS.directExp !== 0 && p.x) {
      d.wrongExp = { q: p.q, x: p.x, t: d.tm + 6, expires: Date.now() + 6000 };
      if (typeof Telemetry !== 'undefined' && Telemetry.recordExplanationOpened) {
        try { Telemetry.recordExplanationOpened(p, 'wrong_feedback'); } catch (_e) {}
      }
      if (d.expTimer) clearTimeout(d.expTimer);
      d.expTimer = setTimeout(() => {
        if (typeof DG !== 'undefined' && DG && DG.wrongExp) {
          DG.wrongExp = null;
          if (typeof ansR === 'function') ansR();
        }
      }, 6000);
    }
    d.lastWrong = { e, pr: p, dr: v, ty: e.ty };
    e.pr = np(d, e);
    if (typeof Telemetry !== 'undefined' && Telemetry.recordQuestionPresented) {
      try { Telemetry.recordQuestionPresented(e.pr, { continent: d.c + 1, tier: d.t + 1, enemyType: CD.E[e.ty].n }); } catch (_e) {}
    }
  }
  e.dr = '';
  d.ua = 1;
  d.selT = d.tm;
}
function kp(k) {
  if (typeof triggerHaptic === 'function') triggerHaptic();
  const e = cur();
  if (!e || DG.pause || e.pr.k == 'ch') return;
  if (k == '\u21B5') return sub();
  if (k == '\u232B') e.dr = e.dr.slice(0, -1);
  else if (e.dr.length < 24) e.dr += k;
  const s = $('#dr');
  if (s) s.textContent = e.dr;
  const prev = $('#dr-prev');
  if (prev) prev.innerHTML = getDraftPreview(e);
}
function kc(o, i) {
  if (typeof triggerHaptic === 'function') triggerHaptic();
  const e = cur();
  if (!e || DG.pause) return;
  if (DG.tm < DG.lock) {
    toast('Terkunci sebentar…');
    return;
  }
  const ok = chk(o, e.pr);
  const btn = i !== undefined ? $(`#dg-opt-${i}`) : null;
  if (btn) {
    const all = document.querySelectorAll('.dg-choice-btn');
    all.forEach((b) => (b.disabled = true));
    const bIc =
      typeof MathgicIcons !== 'undefined' && MathgicIcons.ico
        ? MathgicIcons.ico(ok ? 'check' : 'close', 12, '#fff')
        : '';
    if (ok) {
      btn.style.setProperty('background', '#2e7d32', 'important');
      btn.style.setProperty('border-color', '#4caf50', 'important');
      btn.style.setProperty('color', '#fff', 'important');
      btn.innerHTML = `<span style="margin-right:4px;display:inline-flex">${bIc}</span> <b>${o}</b> <span style="font-size:9px;color:#a5d6a7;margin-left:auto">(BENAR!)</span>`;
    } else {
      btn.style.setProperty('background', '#c62828', 'important');
      btn.style.setProperty('border-color', '#ef5350', 'important');
      btn.style.setProperty('color', '#fff', 'important');
      btn.innerHTML = `<span style="margin-right:4px;display:inline-flex">${bIc}</span> <b>${o}</b> <span style="font-size:9px;color:#ffcdd2;margin-left:auto">(SALAH)</span>`;
    }
  }
  setTimeout(() => {
    if (!cur()) return;
    e.dr = o;
    sub(1);
  }, 200);
}
function dgFlee(id) {
  const d = DG;
  if (!d || d.pause || d.over) return;
  const e = d.en.find((z) => z.eng && z.id == (id || d.sel));
  if (!e) return;
  const E = CD.E[e.ty],
    cost = 2 * E.dm;
  if (typeof playRetreatFx === 'function') playRetreatFx(e);
  else if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('whoosh');
  d.fled++;
  if (typeof Telemetry !== 'undefined') {
    try {
      if (Telemetry.recordQuestionAbandoned && e.pr)
        Telemetry.recordQuestionAbandoned(e.pr, 'fled', { enemyType: CD.E[e.ty].n });
      if (Telemetry.recordEncounterFled)
        Telemetry.recordEncounterFled({ enemyId: e.id, enemyType: CD.E[e.ty].n, hpCost: cost });
    } catch (_e) {}
  }
  e.eng = 0;
  e.st = 'chase';
  e.dr = '';
  e.stun = d.tm + 1.5;
  let kx = e.x - d.x,
    ky = e.y - d.y;
  const l = Math.hypot(kx, ky) || 1;
  kx /= l;
  ky /= l;
  for (let i = 0; i < 6; i++) mv(e, kx * 0.2, ky * 0.2, d.g, 0.3);
  dmg(d, cost, 1);
  if (d.over) return;
  d.inv = d.tm + 0.5;
  if (
    !d.en.some((z) => z.eng) &&
    typeof AudioHooks !== 'undefined' &&
    AudioHooks.onEncounterClear
  ) {
    AudioHooks.onEncounterClear(d.c);
  }
  toast('Kabur dari ' + E.n + '! −' + cost + ' HP');
  d.ua = 1;
  cardsR();
}
function dgPick(ev) {
  const d = DG;
  if (scr != 'dg' || !d || !d.cam) return null;
  const r = cv.getBoundingClientRect(),
    wx = ((ev.clientX - r.left) / r.width) * VW + d.cam[0],
    wy = ((ev.clientY - r.top) / r.height) * VH + d.cam[1];
  let b = null,
    bd = 1;
  d.en.forEach((e) => {
    if (!e.eng) return;
    const q = Math.hypot(e.x * TS - wx, e.y * TS - wy) / TS;
    if (q < bd) {
      bd = q;
      b = e;
    }
  });
  return b;
}
cv.addEventListener('pointerdown', (ev) => {
  if (scr == 'world' && !MO && EX) {
    const z = EX.camZoom || 1,
      r = cv.getBoundingClientRect(),
      cx = EX.cam ? EX.cam[0] : Math.max(0, Math.min(EX.W * TS - VW, EX.x * TS - VW / 2)),
      cy = EX.cam ? EX.cam[1] : Math.max(0, Math.min(EX.H * TS - VH, EX.y * TS - VH / 2));
    const wx = ((ev.clientX - r.left) / r.width) * (VW / z) + cx,
      wy = ((ev.clientY - r.top) / r.height) * (VH / z) + cy;
    const ne = near();
    if (ne && Math.hypot(ne.x * TS - wx, ne.y * TS - wy) <= TS * 1.6) {
      act();
      return;
    }
    if (
      typeof ThetaCompanion !== 'undefined' &&
      ThetaCompanion.hitTestWorld &&
      ThetaCompanion.hitTestWorld(wx, wy)
    ) {
      if (typeof FieldWindow !== 'undefined' && FieldWindow.open) FieldWindow.open('theta');
      else ThetaCompanion.openGuide(null, { fromMenu: false });
      return;
    }
  }
  const d = DG;
  if (!d || d.pause) return;
  const b = dgPick(ev);
  if (b) dgSel(b.id);
});
cv.addEventListener('pointermove', (ev) => {
  cv.style.cursor = DG && dgPick(ev) ? 'pointer' : 'default';
});
function dgSel(id) {
  const d = DG;
  if (!d) return;
  d.sel = id;
  d.selT = d.tm;
  d.ua = 1;
  cardsR();
  ansR();
  if (typeof autoFocusEnemyCard === 'function') autoFocusEnemyCard();
}
function cyc(n) {
  const d = DG,
    eg = d && d.en.filter((e) => e.eng);
  if (!eg || !eg.length) return;
  let i = eg.findIndex((e) => e.id == d.sel);
  i = (i + n + eg.length) % eg.length;
  dgSel(eg[i].id);
}
function pause() {
  const d = DG;
  if (!d || d.over) return;
  d.pause ^= 1;
  let pOv = $('#pause-overlay');
  if (d.pause) {
    if (!pOv) {
      pOv = document.createElement('div');
      pOv.id = 'pause-overlay';
      pOv.style.cssText =
        'position:absolute;inset:0;background:rgba(16,9,4,0.84);display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:25;padding:16px;font-family:inherit';
      pOv.innerHTML = `<div class="pb" style="padding:18px 26px;text-align:center;max-width:360px"><h2 style="margin:0 0 8px;font-family:var(--f-arcade);font-size:13px;color:#5c2f10;letter-spacing:0.08em">JEDA EKSPEDISI</h2><p style="margin:0 0 12px;color:#2a180c;font-size:12.5px">Tekan P atau tombol Lanjut untuk melanjutkan</p><button style="font-size:13px;padding:7px 20px" onclick="pause()">Lanjut</button></div>`;
      $('#st').appendChild(pOv);
    } else {
      pOv.style.display = 'flex';
    }
  } else {
    if (pOv) pOv.style.display = 'none';
  }
  const a = $('#ans'),
    cb = $('#dg-combat');
  if (a) a.style.visibility = d.pause ? 'hidden' : 'visible';
  if (cb) cb.style.visibility = d.pause ? 'hidden' : 'visible';
  if (typeof AudioHooks !== 'undefined' && AudioHooks.onDungeonPause) {
    AudioHooks.onDungeonPause(!!d.pause);
  }
}
function worldDash() {
  if (!EX || EX.dashCd > 0 || MO || scr != 'world') return;
  const dx = K.r - K.l,
    dy = K.d - K.u;
  let vx = 0,
    vy = 0;
  if (dx || dy) {
    const l = Math.hypot(dx, dy);
    vx = dx / l;
    vy = dy / l;
  } else {
    if (EX.face == 'b') vy = -1;
    else if (EX.face == 'f') vy = 1;
    else if (EX.dir == -1) vx = -1;
    else vx = 1;
  }
  EX.dashDirX = vx;
  EX.dashDirY = vy;
  EX.dashT = 0.16;
  EX.dashCd = 2.0;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('dash');
  if (typeof fxB === 'function') fxB(EX.x * TS, EX.y * TS, '#ffd84a', 8, 50, 0.35);
}
function dash() {
  if (scr == 'world') return worldDash();
  const d = DG;
  if (scr != 'dg' || !d || d.pause) return;
  if (d.fz) {
    toast('Terkunci! Kabur dari semua musuh dulu');
    return;
  }
  if (d.dash <= 0) {
    d.dash = 3;
    d.dashT = 0.15;
  }
}
function toast(m) {
  const e = $('#tst');
  if (!e) return;
  e.textContent = m;
  e.style.display = 'block';
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (e.style.display = 'none'), 1500);
}
function openFormulaHint() {
  const d = DG;
  if (!d || d.over) return;
  if (!d.hint) {
    d.hint = 1;
    d.hintTainted = 1;
    hintOn = 1;
    savePrefs();
    const tp = $('#tempo');
    if (tp) tp.innerHTML = `${CD.tn[d.tempo]} · <span style="color:#e85d5d"><s>x2</s> x1</span>`;
    if (typeof toast === 'function') toast('Kodeks dibuka (hadiah x1)');
  }
  cdxD(true);
  if (typeof highlightCurrentFormula === 'function') highlightCurrentFormula();
}
function toggleCombatUnitCircle() {
  const d = DG;
  if (!d || d.over) return;
  d.showUnitCircle = !d.showUnitCircle;
  ansR();
}
function ansR() {
  const d = DG,
    e = cur(),
    el = $('#ans'),
    root = $('#dg-combat');
  if (!d || !el) return;
  const hb = $('#dg-hint-banner');
  if (!e) {
    if (root) root.style.display = 'none';
    if (hb) hb.style.display = 'block';
    el.innerHTML = '';
    return;
  }
  if (root) root.style.display = 'block';
  if (hb) hb.style.display = 'none';
  const p = e.pr,
    ch = p.k == 'ch',
    mods = getMods();
  const E = CD.E[e.ty],
    iv = enemyDelay(d, e),
    rem = Math.max(0, e.at - d.tm);
  const isWarn = rem < 2;
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 12, col) : '';
  const cosLensCue =
    mods && mods.showSideHints && ['ratio', 'd3', 'sp'].includes(p.y)
      ? `<div style="font-size:9px;color:#1e6b2c;background:#e8f5e9;border:1px solid #81c784;border-radius:3px;padding:1px 5px;margin-top:2px;font-weight:700">Sisi: sin=de/mi · cos=sa/mi · tan=de/sa</div>`
      : '';
  const timePotBtn = '';
  const hintText = ch
    ? 'Pilih salah satu jawaban (tombol 1-6)'
    : p.k == 'set'
      ? 'Tulis semua akar dipisah koma, mis. 30, 150'
      : 'Jawab angka (2 desimal) atau pecahan/akar, mis. √3/2';
  const symRow = !ch
    ? `<div style="display:flex;gap:3px;margin:2px 0">${['π', '°', '(', ')'].map((k) => `<button class="wood fn kp-b" style="flex:1;height:23px;font-size:11px;padding:0;display:inline-flex;align-items:center;justify-content:center" onclick="kp('${k}')">${k}</button>`).join('')}</div>`
    : '';
  const numKeypad = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '-']
    .map(
      (k) =>
        `<button class="wood kp-b" style="height:24px;font-size:12.5px;font-weight:700;padding:0;display:inline-flex;align-items:center;justify-content:center" onclick="kp('${k}')">${k}</button>`,
    )
    .join('');
  const sideKeypad = `<button class="wood fn kp-b" id="btn-back" style="height:24px;font-size:10.5px;font-weight:700;color:#f8dfa2!important;background:#28170c!important;padding:0;display:inline-flex;align-items:center;justify-content:center" onpointerdown="startClearTimer()" onpointerup="endClearTimer()" onpointerleave="cancelClearTimer()" onclick="shortKpBack()">DEL</button><button class="wood fn kp-b" style="height:24px;font-size:11.5px;font-weight:700;color:#f8dfa2!important;background:#28170c!important;padding:0;display:inline-flex;align-items:center;justify-content:center" onclick="kp('√')">√</button><button class="wood fn kp-b" style="height:24px;font-size:11.5px;font-weight:700;color:#f8dfa2!important;background:#28170c!important;padding:0;display:inline-flex;align-items:center;justify-content:center" onclick="kp('/')">/</button><button class="wood fn kp-b" style="height:24px;font-size:11.5px;font-weight:700;color:#f8dfa2!important;background:#28170c!important;padding:0;display:inline-flex;align-items:center;justify-content:center" onclick="kp(',')">,</button>`;
  const choiceButtons = ch
    ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:2px">${p.o.map((o, i) => `<button class="wood dg-choice-btn" id="dg-opt-${i}" style="min-height:31px;padding:4px 9px;font-size:11px;font-weight:700;text-align:left;display:flex;align-items:center;justify-content:flex-start;overflow:hidden;border:1.5px solid #a87b2d;border-radius:4px;color:#fdf6e4;cursor:pointer" onclick="kc('${o.replace(/'/g, "\\'")}',${i})"><span style="color:#f5db67;font-size:10px;margin-right:5px;flex-shrink:0">${i + 1}.</span><span style="overflow:hidden;text-overflow:ellipsis">${o}</span></button>`).join('')}</div>`
    : '';
  const isReduced = typeof SETTINGS !== 'undefined' && SETTINGS.reducedMotion;
  const retryBtn = d.lastWrong
    ? `<div style="display:flex;gap:5px;margin-top:4px;flex-wrap:wrap"><button class="wood" style="flex:1;padding:3px 8px;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap" onclick="event.stopPropagation();retryProblem()">Coba Lagi</button><button class="wood" style="padding:3px 8px;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap" onclick="event.stopPropagation();stepHint()">Langkah (+3s)</button><button class="wood" style="padding:3px 9px;font-size:10px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap" onclick="event.stopPropagation();dismissWrongExp()">Lanjut &gt;</button></div>`
    : '';
  const expHtml =
    d.wrongExp &&
    d.wrongExp.x &&
    (Date.now() < (d.wrongExp.expires || Infinity) || d.tm < d.wrongExp.t)
      ? `<div id="wrong-exp" class="card" style="margin-bottom:5px;padding:5px 8px;background:#fffaf0;border:1px solid #a8875a;border-left:3.5px solid #8f1d24;border-radius:4px;cursor:pointer;font-size:10.5px;line-height:1.32;color:#140d07;${isReduced ? '' : 'animation:fi .18s'}" onclick="dismissWrongExp()"><div style="display:flex;justify-content:space-between;align-items:center;color:#8f1d24;font-weight:700"><span style="display:inline-flex;align-items:center;gap:4px">${ic('book', '#8f1d24')} Pembahasan:</span><span style="font-size:9px;background:#efe1c0;border:1px solid #a8875a;color:#3f1f09;padding:1px 6px;border-radius:3px">Paham [X]</span></div><div style="margin-top:2px;color:#140d07;font-weight:600">${d.wrongExp.x}</div>${retryBtn}</div>`
      : '';
  const fleeBtn = `<button class="wood flee ${isWarn ? 'danger' : ''}" style="height:29px;width:100%;padding:0 8px;margin:0;font-size:10.5px;font-weight:800;line-height:1;border:1.5px solid #c95959!important;background:#7d1c1c!important;color:#ffffff!important;border-radius:4px!important;box-shadow:0 1px 2px rgba(0,0,0,0.4)!important;cursor:pointer;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:4px;white-space:nowrap" onpointerdown="event.stopPropagation();dgFlee(${e.id})" title="Kabur dari musuh ini [F]">${ic('wind', '#ffdada')} KABUR [F] <small class="num" style="display:inline;font-size:9px;color:#ffdada">(-${2 * E.dm})</small></button>`;
  const fleeCue = '';
  const devSkipBtn =
    typeof dev !== 'undefined' && dev
      ? `<button class="wood" style="padding:2px 8px;font-size:9.5px;line-height:1.2;margin-top:3px;align-self:flex-start;white-space:nowrap;height:auto" onclick="dgSkip()">${typeof T !== 'undefined' ? T.skip : 'Skip'}</button>`
      : '';

  const rightColContent = ch
    ? `<div style="display:flex;flex-direction:column;justify-content:space-between;height:100%">
      ${choiceButtons}
      <div style="margin-top:5px">${fleeBtn}</div>
      ${timePotBtn}
      ${fleeCue}
      ${devSkipBtn}
    </div>`
    : `<div class="input num" id="inp" style="display:flex;align-items:center;height:27px;padding:0 8px;border-radius:4px;font-size:14px;font-weight:700;background:#fffdf7;border:1.5px solid #7a561c;box-shadow:inset 0 1px 2px rgba(42,24,12,0.18);color:#140d07;margin:0 0 2px"><span class="val" id="val" style="flex:1;white-space:nowrap;overflow:hidden">› <span id="dr">${e.dr}</span></span></div>
     <div id="dr-prev" style="font-size:9.5px;color:#3a2413;font-weight:600;margin-bottom:2px;min-height:11px;line-height:1">${typeof getDraftPreview === 'function' ? getDraftPreview(e) : ''}</div>
     <div class="pad" style="display:grid;grid-template-columns:3fr 1fr;gap:3px;margin-bottom:2px">
       <div class="keys" style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px">${numKeypad}</div>
       <div class="side" style="display:grid;grid-template-rows:repeat(4,1fr);gap:2px">${sideKeypad}</div>
     </div>
     ${symRow}
     <div class="actions" style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:3px">
       ${fleeBtn}
       <button class="submit" id="go" style="height:29px;margin:0;border-radius:4px;font-family:var(--f-body);font-weight:800;font-size:11.5px;line-height:1;display:flex;align-items:center;justify-content:center;gap:3px;color:#140d07!important;background:#e0aa43!important;border:1.5px solid #6b460a!important;box-shadow:0 1px 2px rgba(0,0,0,0.35)!important;cursor:pointer;white-space:nowrap" onclick="sub()">Jawab <kbd style="font-size:9px;color:#2b1a06;opacity:0.85;margin-left:2px">Enter</kbd></button>
     </div>
     ${timePotBtn}
     ${fleeCue}
     ${devSkipBtn}`;

  const figHtml = p.svg
    ? `<div class="figure" style="height:74px;max-height:76px;border-radius:4px;background:#fffdf8;border:1px solid #a8875a;display:flex;align-items:center;justify-content:center;padding:2px;margin-bottom:3px;overflow:hidden">${p.svg}</div>`
    : '';

  const showCircleTrig = ['ratio', 'rad', 'eq', 'sp', 'sine', 'cosr', 'rule', 'd3', '3d'].includes(
    p.y,
  );
  const helperStrip = `<div id="dg-helper-strip" style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px"><button class="wood" style="padding:2px 7px;margin:0;font-size:9.5px;font-weight:700;display:inline-flex;align-items:center;gap:3px;height:22px" onclick="openFormulaHint()">${ic('book', 'currentColor')} Rumus</button><button class="wood" style="padding:2px 7px;margin:0;font-size:9.5px;font-weight:700;display:inline-flex;align-items:center;gap:3px;height:22px" onclick="stepHint()">${ic('compass', 'currentColor')} Langkah (+3s)</button>${showCircleTrig ? `<button class="wood" style="padding:2px 7px;margin:0;font-size:9.5px;font-weight:700;display:inline-flex;align-items:center;gap:3px;height:22px;${d.showUnitCircle ? 'background:#1e4270!important;border-color:#132a47!important;color:#ffffff!important' : ''}" onclick="toggleCombatUnitCircle()">${ic('circle', 'currentColor')} Lingkaran</button>` : ''}</div>`;
  const stepHintBox = d.stepHintText
    ? `<div id="dg-step-hint" style="margin:3px 0 0;padding:3px 7px;background:#f5ecd6;color:#140d07;border:1px solid #a8875a;border-left:3px solid #1e4270;border-radius:3px;font-size:9.5px;line-height:1.28;font-weight:600">${d.stepHintText}</div>`
    : '';
  const combatCircleBox =
    showCircleTrig && d.showUnitCircle && typeof renderUnitCircleWidget === 'function'
      ? `<div id="dg-unit-circle" style="margin-top:3px">${renderUnitCircleWidget({ compact: true })}</div>`
      : '';
  const mcoinVal =
    typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.getMonsterCoinValue
      ? MCoinWardrobe.getMonsterCoinValue(e.ty, !!e.isGuardianBoss)
      : (E && E.mcoin) || 1;
  const coinIcoSmall =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG
      ? MathgicIcons.getMCoinSVG(10)
      : '';
  const leftColContent = `
    <div class="phead" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:2px;gap:6px">
      <h2 style="font-family:var(--f-title);font-weight:800;font-size:12.5px;color:#140d07;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:inline-flex;align-items:center;gap:4px">${E.n} <small style="font-family:var(--f-body);font-size:9.5px;color:#4a321d">T${tOf(d, e) + 1}</small> <span class="num" style="display:inline-flex;align-items:center;gap:2px;font-size:9px;padding:1px 4px;border-radius:3px;background:#2f1c0e;color:#ffd84a;border:1px solid #a87b2d">${coinIcoSmall}+${mcoinVal}M</span></h2>
      <span class="num" style="font-weight:700;font-size:10.5px;color:#8f1d24;flex-shrink:0">${'●'.repeat(e.hp)}${'○'.repeat(e.mx - e.hp)}</span>
    </div>
    <div class="pcd ${isWarn ? 'hot' : ''}" style="display:flex;align-items:center;gap:5px;font-size:9.5px;color:#4a321d;margin-bottom:3px">
      <span>Menyerang:</span>
      <b class="num" id="pcd" style="min-width:28px;font-size:10.5px;color:${isWarn ? '#b8252f' : '#140d07'}">${rem.toFixed(1)}s</b>
      <div class="bar" style="flex:1;height:5px;border-radius:3px"><i id="pbar" style="width:${(100 * rem) / iv}%;background:${isWarn ? '#b8252f' : '#c9721e'}"></i></div>
    </div>
    ${figHtml}
    <p class="dg-q-box">${p.q}</p>
    <div style="font-size:9px;color:#4a321d;line-height:1.2">${hintText}</div>
    ${cosLensCue}
    ${helperStrip}
    ${stepHintBox}
    ${combatCircleBox}
  `;

  el.innerHTML =
    expHtml +
    `
    <div class="dg-combat-grid" style="display:grid;grid-template-columns:1.05fr 1fr;gap:10px;align-items:start">
      <div class="dg-col-left" data-ui-el="dungeonHud.answerPrompt" style="min-width:0">${leftColContent}</div>
      <div class="dg-col-right" data-ui-el="dungeonHud.answerKeypad" style="min-width:0">${rightColContent}</div>
    </div>
  `;
  if (root) root.style.visibility = d.pause ? 'hidden' : 'visible';
  if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements)
    UILayoutConfig.applyElements(el);
}
function cardsR() {
  const d = DG,
    el = $('#cards'),
    root = $('#dg-combat'),
    dhEl = $('#dh');
  if (!d || !el) return;
  const eg = d.en.filter((e) => e.eng);
  if (dhEl) dhEl.classList.toggle('in-combat', eg.length > 0);
  if (typeof document !== 'undefined' && document.body)
    document.body.classList.toggle('dg-in-combat', eg.length > 0);
  if (eg.length > 0) {
    const tstEl = $('#tst');
    if (tstEl && tstEl.textContent && tstEl.textContent.includes('Menjelajahi'))
      tstEl.style.display = 'none';
  }
  if (!eg.length) {
    if (root) root.style.display = 'none';
    el.innerHTML = '';
    return;
  }
  if (root) root.style.display = 'block';

  if (
    typeof Overlay !== 'undefined' &&
    Overlay.startCombatTutorial &&
    typeof S !== 'undefined' &&
    !S.seenTutCombat
  ) {
    if (!d.tutCombatTriggered && !Overlay.isTutorialActive()) {
      d.tutCombatTriggered = 1;
      setTimeout(() => {
        if (scr === 'dg' && typeof DG !== 'undefined' && DG && !DG.over && !MO)
          Overlay.startCombatTutorial();
      }, 250);
    }
  }

  const swIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico
      ? MathgicIcons.ico('sword', 13, 'currentColor')
      : '';
  let html = `<div data-ui-el="dungeonHud.enemyCardsHeader" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;border-bottom:1px solid rgba(106,75,42,0.3);padding-bottom:2px">
    <span style="font-family:var(--f-body);font-size:11px;font-weight:800;color:var(--ink);display:inline-flex;align-items:center;gap:4px">${swIco} Musuh Menyerang (${eg.length})</span>
    <span style="font-size:9px;color:var(--ink-2);font-weight:600">Klik / [1-${Math.min(4, eg.length)}] Target</span>
  </div>
  <div data-ui-el="dungeonHud.enemyCardsRow" style="display:flex;gap:6px;align-items:stretch;overflow-x:auto;padding-bottom:2px">`;

  html += eg
    .map((e, i) => {
      const E = CD.E[e.ty],
        iv = E.ai * CD.ta[d.tempo],
        rem = Math.max(0, e.at - d.tm);
      const isWarn = rem < 2;
      const isSel = e.id === d.sel;
      if (rem <= 2 && !e.warned) {
        e.warned = 1;
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('warn');
      }
      const svgIcon =
        typeof Sprites !== 'undefined' && Sprites.getSVG && Sprites.getEnemyId
          ? Sprites.getSVG(Sprites.getEnemyId(e.ty), {}, 22)
          : `<span style="font-size:13px">${e.ty}</span>`;

      const mcoinBadgeVal =
        typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.getMonsterCoinValue
          ? MCoinWardrobe.getMonsterCoinValue(e.ty, !!e.isGuardianBoss)
          : (E && E.mcoin) || 1;
      const coinMini =
        typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG
          ? MathgicIcons.getMCoinSVG(9)
          : '';
      return `<div class="mini-enemy-card row ${isSel ? 'sel' : ''} ${isWarn ? 'danger' : ''}" style="flex:1 1 0;min-width:128px;padding:4px 6px;border-radius:4px;cursor:pointer;background:${isSel ? '#f9edd0' : isWarn ? '#fce4e2' : '#f4e7c9'};border:${isSel ? '1.5px solid #734905' : isWarn ? '1.5px solid #b8252f' : '1px solid #a8875a'};display:flex;flex-direction:row;align-items:center;gap:6px;text-align:left;position:relative" onpointerdown="dgSel(${e.id})" title="Klik untuk target (${i + 1}) · Drop: ${mcoinBadgeVal} M-Coin">
      <span class="seal" style="width:17px;height:17px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;font-size:9.5px;font-weight:800;color:${isSel ? '#140d07' : '#fff5d6'};background:${isSel ? '#e0aa43' : '#2f1c0e'};border-radius:3px;font-family:var(--f-math)">${i + 1}</span>
      <div style="width:22px;height:22px;flex-shrink:0;display:flex;align-items:center;justify-content:center">${svgIcon}</div>
      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:3px">
          <b style="font-size:9.5px;color:#140d07;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${E.n}</b>
          ${isSel ? '<span style="font-size:7.5px;font-weight:800;background:#734905;color:#fff8e6;padding:0 3px;border-radius:2px;flex-shrink:0">TARGET</span>' : ''}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:8.5px;font-family:var(--f-math)">
          <span style="color:${isWarn ? '#b8252f' : '#3a2413'};font-weight:700">${rem.toFixed(1)}s</span>
          <span style="color:#8f1d24;line-height:1">${'●'.repeat(e.hp)}${'○'.repeat(e.mx - e.hp)}</span>
          <span style="display:inline-flex;align-items:center;gap:1px;font-size:8px;font-weight:800;color:#5c3a06">${coinMini}${mcoinBadgeVal}M</span>
        </div>
        <div style="width:100%;height:3px;background:rgba(24,16,10,0.16);border-radius:2px;overflow:hidden">
          <div style="width:${Math.max(0, (100 * rem) / iv)}%;height:100%;background:${isWarn ? '#b8252f' : '#c9721e'}"></div>
        </div>
      </div>
      <button class="flee-btn" onclick="event.stopPropagation();dgFlee(${e.id})" style="font-size:8.5px;padding:2px 5px;margin:0;height:20px;line-height:1;background:#5c201d;color:#ffffff;border:1px solid #a8423f;border-radius:3px;cursor:pointer;flex-shrink:0" title="Kabur dari ${E.n}">Kabur</button>
    </div>`;
    })
    .join('');
  html += `</div>`;
  el.innerHTML = html;
  if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements)
    UILayoutConfig.applyElements(el);
}
function togHint(force) {
  const d = DG;
  if (!d || d.over) return;
  if (!d.hint && force !== true) {
    if (!d.pause) pause();
    const icB =
      typeof MathgicIcons !== 'undefined' && MathgicIcons.ico
        ? MathgicIcons.ico('book', 16, '#5c2f10')
        : '';
    pn(
      `<h3 style="display:flex;align-items:center;justify-content:center;gap:7px;color:#5c2f10">${icB} Buka Bisikan Kodeks?</h3><p class="bad" style="margin:8px 0"><b>Peringatan Hadiah:</b> Membuka Bisikan Kodeks akan <b>menghanguskan bonus hadiah x2</b> untuk sisa run ini!</p><button class="bad" style="background:#9e2828!important;border-color:#5c1414!important;color:#fff7de!important" onclick="confirmTogHint()">Buka &amp; Hanguskan x2</button><button onclick="cl();if(DG&&DG.pause)pause()">Batal</button>`,
    );
    return;
  }
  d.hint = 1;
  d.hintTainted = 1;
  hintOn = 1;
  savePrefs();
  buildH();
  if (d.en && d.en.some((e) => e.eng)) {
    cardsR();
    ansR();
  }
  const el = $('#cx');
  if (!el || el.style.display != 'block') cdxD();
  toast('Bisikan Kodeks aktif (hadiah x1)');
}
function confirmTogHint() {
  cl();
  if (DG && DG.pause) pause();
  togHint(true);
}
function buildH() {
  const d = DG;
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 13, col) : '';
  const multText = d.hintTainted
    ? '· <span style="color:#e85d5d"><s>x2</s> x1</span>'
    : d.hint
      ? ''
      : '· <b class=go>x2</b>';
  const hintBtn = d.hint
    ? `<button class="wood" onclick="cdxD()" style="height:29px;padding:0 9px;font-size:10.5px;font-weight:700;border-color:#d49819!important;color:#fff5d6!important;display:inline-flex;align-items:center;gap:4px" title="Buka Rumus Kodeks (H)">${ic('book', '#f5db67')} Kodeks [H]</button>`
    : `<button class="wood" onclick="togHint()" style="height:29px;padding:0 9px;font-size:10.5px;font-weight:700;border-color:#f4d64b!important;color:#f5db67!important;display:inline-flex;align-items:center;gap:4px" title="Mode Bonus x2 Aktif! Klik akan membatalkan bonus x2">${ic('bolt', '#f4d64b')} Kodeks x2</button>`;
  const mmDisp =
    typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.minimap === 0 ? 'none' : 'block';
  const mmDef =
    typeof UILayoutConfig !== 'undefined' &&
    UILayoutConfig.ELEMENT_DEFAULTS &&
    UILayoutConfig.ELEMENT_DEFAULTS.dungeonHud &&
    UILayoutConfig.ELEMENT_DEFAULTS.dungeonHud.minimapBox
      ? UILayoutConfig.ELEMENT_DEFAULTS.dungeonHud.minimapBox
      : typeof UILayoutConfig !== 'undefined' &&
          UILayoutConfig.CONFIG &&
          UILayoutConfig.CONFIG.ELEMENTS &&
          UILayoutConfig.CONFIG.ELEMENTS.dungeonHud
        ? UILayoutConfig.CONFIG.ELEMENTS.dungeonHud.minimapBox
        : null;
  const mmTop = mmDef && mmDef.y != null ? mmDef.y : 58;
  const mmLeft = mmDef && mmDef.x != null ? mmDef.x : 8;
  $('#dh').innerHTML =
    `<header id="dg-top" data-ui-el="dungeonHud.topBar" style="position:absolute;top:6px;left:10px;right:10px;height:40px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;z-index:4;gap:8px;box-sizing:border-box"><div class="wood vitals" id="vitals" data-ui-el="dungeonHud.vitalsPanel" style="pointer-events:auto"><label>HP</label><div class="bar" data-ui-el="dungeonHud.hpBar" style="height:8px;border-radius:3px"><i id="hpb" style="width:${d.hp}%;background:#4ec968"></i></div><b class="num" id="hpTxt"><span id="hpn">${Math.ceil(d.hp)}</span>/100</b><label>DASH</label><div class="bar" data-ui-el="dungeonHud.dashBar" style="height:6px;border-radius:3px"><i id="dsb" style="width:${100 - (Math.max(0, d.dash) / 3) * 100}%;background:var(--dash)"></i></div><span style="font-size:9px;color:#f5db67;text-align:right;opacity:0.85">⇧</span></div><div class="sheet hscroll" data-ui-el="dungeonHud.statusBanner" style="height:38px;padding:2px 18px;gap:14px;pointer-events:auto"><div class="stat" data-ui-el="dungeonHud.targetStat"><b class="num"><span id="cpt">${d.pts}</span> <i>/ <span id="goal">${CD.thr[d.t]}</span></i></b><small>Target</small></div><div class="stat" data-ui-el="dungeonHud.timerStat"><b class="num" id="tmv">0:00</b><small>Waktu</small></div><div class="threat" data-ui-el="dungeonHud.threatMeter"><div class="h"><span>Ancaman</span><b id="tempo">${CD.tn[d.tempo]} ${multText}</b></div><div class="bar" style="height:5px;border-radius:3px"><i id="thb" style="width:0;background:#c9721e"></i></div></div></div><div class="menu" data-ui-el="dungeonHud.actionMenu" style="pointer-events:auto;margin-right:2px">${hintBtn}<button class="wood" onclick="pause()">Jeda [P]</button><button class="wood" onclick="dgQuit()">Keluar</button></div></header><div id="dg-hint-banner" data-ui-el="dungeonHud.hintBanner" style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#f7eed9;border:1.5px solid #4a2f1a;color:#18100a;padding:4px 12px;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.45);font-size:10px;font-weight:700;pointer-events:none;z-index:4;max-width:calc(100% - 24px);text-align:center">Kalahkan musuh &amp; menuju portal EXIT sebelum HP habis · [F] Kabur</div><div id="dg-mm-box" data-ui-el="dungeonHud.minimapBox" class="wood" style="position:absolute;top:${mmTop}px;left:${mmLeft}px;padding:3px;border-radius:4px;box-shadow:0 3px 10px rgba(0,0,0,0.5);z-index:4;pointer-events:auto;display:${mmDisp}"><canvas id=mm data-ui-el="dungeonHud.minimapCanvas" width=120 height=90 style="width:112px;height:84px;background:#031119;border:1px solid #7d5432;border-radius:3px;display:block"></canvas></div><div id="dg-combat" data-ui-el="dungeonHud.combatPanel" class="sheet" style="position:absolute;left:50%;bottom:8px;transform:translateX(-50%);width:min(680px,calc(100% - 20px));max-height:calc(100% - 56px);overflow-y:auto;overflow-x:hidden;z-index:10;padding:7px 11px 6px;box-sizing:border-box;border-radius:6px;box-shadow:0 8px 26px rgba(0,0,0,0.65);display:none;background:linear-gradient(180deg,#f7eed9 0%,#ead8b2 100%);border:1.5px solid #4a2f1a"><div id="cards" style="margin-bottom:5px"></div><div id="ans"></div></div><div id=cx data-ui-el="dungeonHud.codexDrawer" class="sheet vscroll" style="display:none;position:absolute;right:10px;left:auto;top:52px;width:min(256px,calc(100% - 20px));box-sizing:border-box;max-height:calc(100% - 62px);overflow-y:auto;z-index:16;padding:12px 12px 16px;border-radius:5px"></div>`;
  if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements)
    UILayoutConfig.applyElements(document.getElementById('dh'));
}
function cdxD(forceOpen) {
  const el = $('#cx');
  if (!el) return;
  if (!forceOpen && el.style.display == 'block') {
    el.style.display = 'none';
    return;
  }
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 14, col) : '';
  const unlockedCards = CS.map((L, c) =>
    L.map((k, i) => (csOK(c, i) ? csH(k, CS_Y[c] && CS_Y[c][i]) : '')).join(''),
  ).join('');
  el.innerHTML =
    `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid rgba(106,75,42,0.4);padding-bottom:4px"><b style="font-family:var(--f-title);font-size:14px;color:var(--ink);display:inline-flex;align-items:center;gap:5px">${ic('book', 'var(--ink)')} Kodeks Trigonometri</b><button class="wood" style="padding:2px 8px;font-size:11px" onclick="cdxD()">Tutup</button></div>` +
    (unlockedCards ||
      `<div class=card style="margin:4px 0"><small>Temukan artefak pengetahuan di benua untuk membuka lembar rumus lengkap, atau aktifkan <b>Lingkaran Satuan</b>.</small></div>`);
  el.style.display = 'block';
  if (typeof Telemetry !== 'undefined') {
    try {
      if (Telemetry.setActivity) Telemetry.setActivity('reading_material');
      const curEn = typeof cur === 'function' ? cur() : null;
      if (curEn && curEn.pr && Telemetry.recordHintUsed) {
        Telemetry.recordHintUsed(curEn.pr, 'codex');
      }
    } catch (_e) {}
  }
}
function drawD(t) {
  const d = DG,
    cx = Math.max(0, Math.min(d.W * TS - VW, d.x * TS - VW / 2)),
    cy = Math.max(0, Math.min(d.H * TS - VH, d.y * TS - VH / 2)),
    x0 = Math.floor(cx / TS),
    y0 = Math.floor(cy / TS),
    vs = (x, y) => Math.hypot(x - d.x, y - d.y) < 6.5;
  d.cam = [cx, cy];
  const dBiome =
    typeof MapTilemap !== 'undefined' && MapTilemap.getDungeonBiome
      ? MapTilemap.getDungeonBiome(d.c)
      : {
          voidBg: '#07040f',
          wallBody: '#4a3a5c',
          wallTop: '#6a5a7c',
          wallMortar: '#382a48',
          wallBase: '#2c2038',
          floorA: '#2e2540',
          floorB: '#2a213a',
          mmWall: '#4a3a5c',
          mmFloor: '#6a5a8a',
        };
  X.fillStyle = dBiome.voidBg;
  X.fillRect(0, 0, VW, VH);
  X.textAlign = 'center';
  const sec = t >= 100 ? t / 1000 : t || 0;
  for (let y = y0; y <= y0 + 12 && y < d.H; y++)
    for (let x = x0; x <= x0 + 20 && x < d.W; x++) {
      if (!d.exp[y][x]) continue;
      const sx = x * TS - cx,
        sy = y * TS - cy;
      if (typeof MapTilemap !== 'undefined' && MapTilemap.drawDungeonTile) {
        MapTilemap.drawDungeonTile(X, x, y, sx, sy, d.c, !!d.g[y][x], vs(x + 0.5, y + 0.5));
      } else {
        if (d.g[y][x]) {
          rc(sx, sy, TS, TS, dBiome.wallBody);
          rc(sx, sy, TS, 4, dBiome.wallTop);
          rc(sx, sy + 15, TS, 2, dBiome.wallMortar);
          rc(sx + (y & 1 ? 8 : 20), sy + 4, 2, 11, dBiome.wallMortar);
          rc(sx + (y & 1 ? 20 : 8), sy + 17, 2, 15, dBiome.wallMortar);
          rc(sx, sy + TS - 3, TS, 3, dBiome.wallBase);
        } else {
          rc(sx, sy, TS, TS, (x + y) % 2 ? dBiome.floorA : dBiome.floorB);
          const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
          if (h % 4 == 0)
            rc(sx + (h % 26) + 2, sy + ((h >> 6) % 26) + 2, 3, 2, 'rgba(255,255,255,.07)');
          rc(sx, sy, TS, 1, 'rgba(0,0,0,.2)');
          rc(sx, sy, 1, TS, 'rgba(0,0,0,.2)');
        }
        if (!vs(x + 0.5, y + 0.5)) rc(sx, sy, TS, TS, 'rgba(0,0,12,.55)');
      }
    }
  d.items.forEach((i) => {
    if (!d.exp[i.y][i.x] || i.o) return;
    const sx = i.x * TS - cx,
      sy = i.y * TS - cy;
    if (i.k == 'ch') {
      if (typeof MathgicIcons !== 'undefined' && MathgicIcons.drawChest)
        MathgicIcons.drawChest(X, sx, sy, sec);
      else {
        rc(sx + 5, sy + 10, 22, 16, '#c8902a');
        rc(sx + 5, sy + 10, 22, 5, '#e8b040');
        rc(sx + 14, sy + 16, 4, 5, '#442');
      }
    } else if (i.k == 'tr') {
      if (typeof MathgicIcons !== 'undefined' && MathgicIcons.drawSpikes)
        MathgicIcons.drawSpikes(X, sx, sy, sec);
      else {
        for (let k = 0; k < 3; k++) {
          rc(sx + 4 + k * 9, sy + 16, 6, 10, '#bbb');
          rc(sx + 6 + k * 9, sy + 12, 2, 4, '#ddd');
        }
      }
    } else {
      if (typeof MathgicIcons !== 'undefined' && MathgicIcons.drawPotion)
        MathgicIcons.drawPotion(X, sx, sy, sec);
      else {
        rc(sx + 12, sy + 8, 8, 16, '#38c172');
        rc(sx + 8, sy + 12, 16, 8, '#38c172');
      }
    }
  });
  const ex = d.ex;
  if (d.exp[ex.y][ex.x]) {
    const sx = ex.x * TS - cx,
      sy = ex.y * TS - cy;
    if (typeof MathgicIcons !== 'undefined' && MathgicIcons.drawExit)
      MathgicIcons.drawExit(X, sx, sy, sec);
    else {
      const p = Math.sin(sec * 4) * 2;
      rc(sx + 4, sy + 4, 24, 24, 'rgba(255,216,74,.35)');
      rc(sx + 8 - p / 2, sy + 8 - p / 2, 16 + p, 16 + p, '#ffd84a');
      X.fillStyle = '#000';
      X.font = 'bold 8px "Press Start 2P",monospace';
      X.fillText('EXIT', sx + 16, sy + 20);
    }
  }
  if (d.exp[d.ex.y][d.ex.x]) {
    if (!d.exitSeen) {
      d.exitSeen = 1;
      toast('Pintu EXIT ditemukan!');
    }
    const exPx = d.ex.x * TS + TS / 2,
      eyPx = d.ex.y * TS + TS / 2,
      scrX = exPx - cx,
      scrY = eyPx - cy;
    if (scrX < 15 || scrX > VW - 15 || scrY < 15 || scrY > VH - 15) {
      const dx = d.ex.x - d.x,
        dy = d.ex.y - d.y,
        ang = Math.atan2(dy, dx),
        dist = Math.round(Math.hypot(dx, dy));
      const midX = VW / 2,
        midY = VH / 2,
        pad = 24;
      const ax = Math.max(pad, Math.min(VW - pad, midX + Math.cos(ang) * (midX - pad)));
      const ay = Math.max(pad, Math.min(VH - pad, midY + Math.sin(ang) * (midY - pad)));
      X.save();
      X.translate(ax, ay);
      X.rotate(ang);
      X.fillStyle = '#ffd84a';
      X.beginPath();
      X.moveTo(10, 0);
      X.lineTo(-6, -6);
      X.lineTo(-3, 0);
      X.lineTo(-6, 6);
      X.closePath();
      X.fill();
      X.restore();
      X.save();
      X.font = '10px "Perfect DOS VGA 437",monospace';
      X.fillStyle = '#ffd84a';
      X.textAlign = 'center';
      X.fillText(dist + 't', ax, ay + 14);
      X.restore();
    }
  }
  if (typeof drawTargetReticle === 'function') drawTargetReticle(X, cx, cy, d, sec);
  if (typeof drawAttackTether === 'function') drawAttackTether(X, cx, cy, d, sec);
  d.en.forEach((e) => {
    if (!vs(e.x, e.y)) return;
    const E = CD.E[e.ty],
      sx = e.x * TS - cx,
      sy = e.y * TS - cy;
    if (e.eng && typeof CombatJuice !== 'undefined' && CombatJuice.drawRuneCircle) {
      CombatJuice.drawRuneCircle(
        X,
        sx,
        sy + 4,
        sec,
        e.id === d.sel ? 'rgba(255,216,74,0.68)' : 'rgba(217,72,63,0.45)',
      );
    }
    X.globalAlpha = d.tm < e.stun ? 0.5 : 1;
    if (typeof Sprites !== 'undefined')
      Sprites.drawEnemy(X, sx, sy, e.ty, sec, e.eng, d.tm < e.stun);
    else enD(sx, sy, e, E, sec);
    if (e.id == d.sel) {
      X.strokeStyle = '#ffd84a';
      X.lineWidth = 2;
      X.strokeRect(sx - 13, sy - 13, 26, 26);
    }
    X.globalAlpha = 1;
  });
  const px = d.x * TS - cx,
    py = d.y * TS - cy;
  if (d.tm < d.inv && Math.floor(sec * 14) % 2) X.globalAlpha = 0.2;
  const isMoving = !!((K.l || K.r || K.u || K.d) && !d.fz);
  const heroDir =
    d.dir && Array.isArray(d.dir) ? (d.dir[0] < -0.3 ? -1 : d.dir[0] > 0.3 ? 1 : 1) : 1;
  if (typeof Sprites !== 'undefined')
    Sprites.drawHero(X, px, py, sec, {
      ...d,
      mv: isMoving ? 1 : 0,
      dir: heroDir,
      face: K.u ? 'b' : d.face || 'f',
      dash: d.dashT > 0,
    });
  else hero(px, py, sec, d);
  X.globalAlpha = 1;
  if (d.fz) {
    X.strokeStyle = '#e85d5d';
    X.lineWidth = 2;
    X.beginPath();
    X.arc(px, py - 6, 22, 0, 6.283);
    X.stroke();
  }
  const pr = Math.max(d.cp, d.ec) / 1.5;
  if (pr > 0) {
    rc(px - 14, py - 32, 28, 5, '#000');
    rc(px - 14, py - 32, 28 * pr, 5, '#6bcb77');
  }
  if (typeof drawLowHpVignette === 'function') drawLowHpVignette(X, d, sec);
  if (
    !SETTINGS.reducedMotion &&
    typeof MapTilemap !== 'undefined' &&
    MapTilemap.drawDungeonAmbience
  )
    MapTilemap.drawDungeonAmbience(X, d.c, VW, VH, sec);
  if (typeof checkRoomDiscovery === 'function') checkRoomDiscovery(d);
  if (typeof PixelVFX !== 'undefined' && PixelVFX.updateAndDraw)
    PixelVFX.updateAndDraw(X, 0.016, d.cam || [0, 0]);
  if (typeof CombatJuice !== 'undefined' && CombatJuice.updateAndDraw)
    CombatJuice.updateAndDraw(X, 0.016, d.cam || [0, 0]);
  const m = $('#mm');
  if (m) {
    const q = m.getContext('2d');
    q.fillStyle = dBiome.voidBg || '#0b0618';
    q.fillRect(0, 0, 120, 90);
    for (let y = 0; y < d.H; y++)
      for (let x = 0; x < d.W; x++)
        if (d.exp[y][x]) {
          q.fillStyle = d.g[y][x] ? dBiome.mmWall || '#4a3a5c' : dBiome.mmFloor || '#6a5a8a';
          q.fillRect(x * 3, y * 3, 3, 3);
        }
    if (d.exp[ex.y][ex.x]) {
      q.fillStyle = '#ffd84a';
      q.fillRect(ex.x * 3 - 1, ex.y * 3 - 1, 5, 5);
    }
    q.fillStyle = '#4ff0ff';
    q.fillRect(d.x * 3 - 1, d.y * 3 - 1, 4, 4);
    const a = Math.atan2(ex.y + 0.5 - d.y, ex.x + 0.5 - d.x);
    q.strokeStyle = '#ffd84a';
    q.beginPath();
    q.moveTo(d.x * 3, d.y * 3);
    q.lineTo(d.x * 3 + Math.cos(a) * 14, d.y * 3 + Math.sin(a) * 14);
    q.stroke();
  }
  const g_ = (id) => $('#' + id);
  if (g_('hpn')) {
    g_('hpn').textContent = Math.ceil(d.hp);
    g_('hpb').style.width = d.hp + '%';
    g_('hpb').style.background = d.hp > 50 ? '#6bcb77' : d.hp > 25 ? '#e8a03c' : '#d9483f';
    const clearTh = d.pts >= CD.thr[d.t];
    const cptEl = g_('cpt');
    if (cptEl) {
      cptEl.innerHTML = clearTh ? d.pts + ' <span style="color:#14532d;font-weight:800">[OK]</span>' : d.pts;
      cptEl.style.color = clearTh ? '#14532d' : '';
    }
    const thrb = g_('thrb');
    if (thrb) thrb.style.width = Math.min(100, (d.pts / CD.thr[d.t]) * 100) + '%';
    if (g_('tmv')) {
      if (d.rematch && d.rematchLimit > 0) {
        g_('tmv').textContent = fmtT(Math.max(0, d.rematchLimit - d.tm));
      } else {
        g_('tmv').textContent = fmtT(d.tm);
      }
    }
    if (g_('thb')) g_('thb').style.width = Math.min(100, d.tm / 3) + '%';
    if (g_('dsb')) g_('dsb').style.width = 100 - (Math.max(0, d.dash) / 3) * 100 + '%';
    const vitalsEl = g_('vitals');
    if (vitalsEl) vitalsEl.classList.toggle('low', d.hp < 30);
    const curE = cur();
    if (curE) {
      const pcdEl = g_('pcd'),
        pbarEl = g_('pbar');
      if (pcdEl && pbarEl) {
        const rem = Math.max(0, curE.at - d.tm),
          iv = enemyDelay(d, curE);
        pcdEl.textContent = rem.toFixed(1) + 's';
        pcdEl.style.color = rem < 2 ? 'var(--crimson-hi)' : 'var(--ink)';
        pbarEl.style.width = Math.max(0, (100 * rem) / iv) + '%';
        pbarEl.style.background = rem < 2 ? 'var(--crimson-hi)' : '#d9822b';
      }
    }
  }
}
function endDG(esc) {
  const d = DG;
  if (!d || d.over) return;
  d.over = 1;
  const { c, t } = d,
    C = S.c[c],
    ban = esc ? d.pts : Math.floor(d.pts * CD.keep),
    clear = esc && ban >= CD.thr[t];
  let r = d.rematch ? 0 : Math.round(ban * CF.tm[t] * (d.hint ? 1 : 2) * CF.chal[c] * CD.sc),
    m = '';
  if (!d.rematch) {
    if (!C.best) C.best = [0, 0, 0, 0, 0];
    if (ban > C.best[t]) C.best[t] = ban;
    if (!C.hist) C.hist = [[], [], [], [], []];
    if (!C.hist[t]) C.hist[t] = [];
    C.hist[t].unshift({ pts: ban, clear, tm: Math.round(d.tm) });
    if (C.hist[t].length > 3) C.hist[t].length = 3;
    if (C.fr[t] && C.er[t] >= CF.cap * C.fr[t]) {
      r = 0;
      m = T.limit;
    } else {
      if (clear && !C.fr[t]) C.fr[t] = r;
      C.er[t] += r;
      C.cnt += r;
    }
    if (clear && !C.cl[t]) {
      C.cl[t] = 1;
      S.mat++;
      if (C.cl.every((x) => x === 1)) unlockAch('ach_a2');
    }
  }
  if (clear) {
    const wm =
      typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.getWardrobeModifiers
        ? MCoinWardrobe.getWardrobeModifiers()
        : null;
    if (wm && wm.setBonusMcoin > 0 && typeof MCoinWardrobe.awardMCoin === 'function') {
      MCoinWardrobe.awardMCoin(wm.setBonusMcoin, 'wardrobe_set_clear');
      d.mcoinEarned = (d.mcoinEarned || 0) + wm.setBonusMcoin;
      m += (m ? ' · ' : '') + ('Sinergi Kostum +' + wm.setBonusMcoin + ' M-Coin!');
    }
    unlockAch('ach_a1');
    if (clear && !d.hint) unlockAch('ach_a3');
    if (clear && d.hp < 20) unlockAch('ach_k2');
    if (d.kills >= 5 && d.fled === 0) unlockAch('ach_k3');
  }
  if (typeof logEvent === 'function') {
    try {
      logEvent('dungeon_end', {
        outcome: esc
          ? clear
            ? 'cleared'
            : 'escaped'
          : d.hp <= 0
            ? 'died'
            : d.fled
              ? 'fled'
              : 'escaped',
        score: ban || 0,
        minutes: +(d.tm / 60).toFixed(2),
      });
    } catch (e) {}
  }
  LOG.push({
    id: LOG.length + 1,
    ts: new Date().toISOString(),
    pid: PID,
    sid: SID,
    build: 'v4',
    mode: 'run',
    continent: c + 1,
    tier: t + 1,
    hintUsed: d.hint ? 1 : 0,
    tempo: CD.tn[d.tempo],
    stayTime: Math.round(d.tm),
    escaped: esc ? 1 : 0,
    carried: d.pts,
    banked: ban,
    hpLeft: d.hp,
    maxConcurrent: d.maxc,
    fled: d.fled,
    devSkip: d.dv,
  });
  saveLog();
  save();
  if (typeof Telemetry !== 'undefined' && Telemetry.sendRunEnd) {
    try {
      if (!esc && d.hp <= 0 && Telemetry.recordPlayerDied) {
        Telemetry.recordPlayerDied({ continent: c + 1, tier: t + 1, damageReceived: Math.round(d.taken || 0) });
      }
      if (esc && Telemetry.recordExtractionCompleted) {
        Telemetry.recordExtractionCompleted({ continent: c + 1, tier: t + 1, cleared: !!clear, bankedPts: ban });
      }
      Telemetry.sendRunEnd({
        continent: c + 1,
        tier: t + 1,
        dungeonTierReached: t + 1,
        tempo: CD.tn[d.tempo],
        hintUsed: d.hint ? 1 : 0,
        stayTimeSec: Math.round(d.tm),
        escaped: esc ? 1 : 0,
        cleared: clear ? 1 : 0,
        extractionStatus: esc ? (clear ? 'cleared' : 'extracted') : 'failed',
        runTerminationReason: esc ? (clear ? 'cleared' : 'extracted') : d.hp <= 0 ? 'died' : 'quit',
        hpLeft: Math.ceil(d.hp),
        playerHealthRemaining: Math.ceil(d.hp),
        deaths: !esc && d.hp <= 0 ? 1 : 0,
        damageReceived: Math.round(d.taken || 0),
        carriedPts: d.pts,
        bankedPts: ban,
        treeEnergyGain: r,
        mcoinEarned: d.mcoinEarned || 0,
        kills: d.kills || 0,
        enemiesDefeated: d.kills || 0,
        encountersCompleted: d.kills || 0,
        encountersFled: d.fled || 0,
        encountersFailed: !esc && d.hp <= 0 ? 1 : 0,
        itemsCollected: d.itemsCollected || 0,
        upgradesAcquired: d.upgradesAcquired || 0,
        healingItemsUsed: d.healingItemsUsed || 0,
        ok: d.ok || 0,
        tot: d.tot || 0,
        avgSolveMs: d.solve.length
          ? Math.round(d.solve.reduce((a, b) => a + b, 0) / d.solve.length)
          : 0,
        maxConcurrent: d.maxc || 0,
        fled: d.fled || 0,
        devSkip: d.dv ? 1 : 0,
        wrongCount: (d.wrong && d.wrong.length) || 0,
      });
    } catch (e) {}
  }
  const acc = d.tot ? Math.round((100 * d.ok) / d.tot) : 0,
    avg = d.solve.length
      ? (d.solve.reduce((a, b) => a + b, 0) / d.solve.length / 1000).toFixed(1)
      : '-';
  LAST = d;
  DG = null;
  K.l = K.r = K.u = K.d = 0;
  scr = 'world';
  setScr('world');
  if (typeof AudioHooks !== 'undefined' && AudioHooks.onSettingsTest) {
    const jingleId = clear ? 'jingle_tier_clear' : esc ? 'jingle_extraction' : 'jingle_death';
    AudioHooks.onSettingsTest(jingleId);
  }
  const nextTierBtn =
    clear && t < 4 ? `<button onclick="dm(${t + 1})">Tier Berikutnya</button>` : '';
  const pilPct = Math.min(100, (C.cnt / CF.target[c]) * 100);
  const pilReady = C.cnt >= CF.target[c];
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 15, col) : '';
  const pilBtn = pilReady
    ? `<button class="go" style="background:#2d633b!important;color:#fff7de!important;border-color:#1e4528!important;font-weight:bold;display:inline-flex;align-items:center;gap:6px;margin:4px auto" onclick="pilOpen(1)">${ic('pillar', '#fff7de')} Aktifkan Pohon!</button>`
    : '';
  const reviewIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.getReviewSVG
      ? MathgicIcons.getReviewSVG(26)
      : ic('scroll', '#5c2f10');
  const reviewTopBanner = d.wrong.length
    ? `<div style="margin:0 0 10px;background:#f6ead0;border:2px solid #9e2828;border-radius:0;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;gap:8px" onclick="rev()"><div style="display:flex;align-items:center;gap:10px;text-align:left">${reviewIco}<div><div style="font-size:12px;font-weight:700;color:#9e2828">Ada ${d.wrong.length} Kesalahan Soal yang Perlu Dipelajari!</div><div style="font-size:10px;color:#634328">Buka pembahasan untuk memahami rumus &amp; cara pengerjaannya.</div></div></div><button style="margin:0;padding:6px 12px;font-size:11px;font-weight:700;background:#9e2828!important;border-color:#5c1414!important;color:#fff7de!important;white-space:nowrap" onclick="event.stopPropagation();rev()">Review Kesalahan (${d.wrong.length})</button></div>`
    : '';
  const mcEarned =
    (d.mcoinEarned || 0) +
    (d.rematchSummary && d.rematchSummary.mcoinReward ? d.rematchSummary.mcoinReward : 0);
  const mcStatIco =
    typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG
      ? MathgicIcons.getMCoinSVG(13)
      : ic('mcoin', '#7a4f0d');
  const statGrid = `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:6px 0 8px"><div class="card" style="padding:7px 4px;text-align:center"><div style="font-size:10px;color:#634328;font-weight:700;display:flex;align-items:center;justify-content:center;gap:4px">${ic('clock', '#234975')} Waktu</div><b style="font-size:15px;color:#2a180c">${fmtT(d.tm)}</b></div><div class="card" style="padding:7px 4px;text-align:center"><div style="font-size:10px;color:#634328;font-weight:700;display:flex;align-items:center;justify-content:center;gap:4px">${ic('shard', '#2d633b')} Poin</div><b style="font-size:15px;color:${clear ? '#2d633b' : '#2a180c'}">${ban} <small style="font-size:10px;font-weight:normal;color:#634328">/${CD.thr[t]}</small></b></div><div class="card" style="padding:7px 4px;text-align:center"><div style="font-size:10px;color:#634328;font-weight:700;display:flex;align-items:center;justify-content:center;gap:4px">${ic('compass', '#5c2f10')} Akurasi</div><b style="font-size:15px;color:#2a180c">${acc}% <small style="font-size:10px;font-weight:normal;color:#634328">(${d.ok}/${d.tot})</small></b></div><div class="card" style="padding:7px 4px;text-align:center"><div style="font-size:10px;color:#634328;font-weight:700;display:flex;align-items:center;justify-content:center;gap:4px">${ic('bolt', '#5c2f10')} Pohon</div><b style="font-size:15px;color:#234975">+${fmt(r)}</b></div><div class="card" style="padding:7px 4px;text-align:center;border-color:#7a4f0d"><div style="font-size:10px;color:#7a4f0d;font-weight:700;display:flex;align-items:center;justify-content:center;gap:4px">${mcStatIco} M-Coin</div><b style="font-size:15px;color:#7a4f0d">+${mcEarned}</b></div></div><div style="display:flex;justify-content:space-around;padding:5px 8px;font-size:10.5px;color:#2a180c;background:#e6d2aa;border:2px solid #8b5e3c;border-radius:0;margin-bottom:8px"><span>HP: <b>${Math.ceil(d.hp)}/100</b></span><span>Kalah: <b>${d.kills || 0} musuh</b></span><span>Kabur: <b>${d.fled}x</b></span><span>Rerata: <b>${avg}s</b></span></div>`;
  const retryBtn = `<button class="retry-btn" id="btn-dg-retry" style="margin:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 16px;border-color:#132a47!important;background:#1e4270!important;color:#ffffff!important;cursor:pointer;font-size:11.5px;font-weight:700" onclick="dm(${t})" title="Coba lagi tier ini">${typeof MathgicIcons !== 'undefined' && MathgicIcons.getRetrySVG ? MathgicIcons.getRetrySVG(14, '#ffffff') : ic('reset', '#ffffff')} Ulangi</button>`;
  const bottomActionRow = `<div style="display:flex;gap:8px;align-items:center;margin-top:8px;justify-content:center;flex-wrap:wrap"><button style="margin:0;height:34px;padding:0 18px;font-size:11.5px;font-weight:700" onclick="cl()">Tutup</button>${nextTierBtn}${retryBtn}</div>`;
  const rematchBanner = d.rematchSummary
    ? `<div class="card" style="margin:0 0 8px;padding:8px 12px;background:#f6ead0;color:#5c2f10;border:2px solid #7a4f0d;border-radius:0;text-align:center"><b>REMATCH BERHASIL: ${d.rematchSummary.guardian}</b><div style="font-size:12px;color:#2a180c;margin-top:2px">+${d.rematchSummary.mcoinReward || 5} M-Coin · +${d.rematchSummary.reward} Serpihan Bonus · Total Kemenangan: ${d.rematchSummary.totalWins}x</div></div>`
    : '';
  pn(
    `<h2 class="${esc ? 'ok' : 'bad'}" style="margin:0 0 8px;font-size:17px;text-align:center;display:flex;align-items:center;justify-content:center;gap:8px">${esc ? ic('check', '#2d633b') + ' Kabur dengan Selamat!' : ic('shield', '#9e2828') + ' Gugur…'}${clear ? ' · <span style="color:#234975">Tier Selesai</span>' : ''}</h2>${rematchBanner}${reviewTopBanner}${statGrid}<div class="card" style="margin:4px 0 8px;padding:7px 10px"><div style="display:flex;justify-content:space-between;font-size:11px;color:#634328"><span>Energi Pohon (${T.cn[c]}):</span><b style="color:#5c2f10">${fmt(C.cnt)} / ${fmt(CF.target[c])}</b></div><div style="width:100%;height:7px;background:#d6be93;border:1px solid #8b5e3c;border-radius:0;margin-top:4px;overflow:hidden"><div style="width:${pilPct}%;height:100%;background:${pilReady ? '#7a4f0d' : '#2d633b'}"></div></div></div>${pilBtn}${clear ? renderTrendSparkline(c, t) : ''}${bottomActionRow}`,
  );
  if (typeof FieldWindow !== 'undefined' && FieldWindow.refreshBadge) FieldWindow.refreshBadge();
}
function rev() {
  const list = (LAST && LAST.wrong) || [];
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 14, col) : '';
  const cardsHtml =
    list.length === 0
      ? '<p style="text-align:center;padding:16px 0;color:#634328">Tidak ada kesalahan tercatat pada ekspedisi ini.</p>'
      : list
          .map((w, i) => {
            const badge = w.badge || 'Salah Konsep/Rumus';
            const badgeColor = badge === 'Salah Hitung Akhir' ? '#9c4212' : '#9e2828';
            return `<div class="card" style="margin:8px 0;padding:10px 12px;text-align:left">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <span style="font-size:11px;font-weight:700;color:#5c2f10">Soal #${i + 1}</span>
          <span style="font-size:10px;padding:2px 8px;border-radius:0;background:${badgeColor};color:#fff7de;font-weight:700">${badge}</span>
        </div>
        <div style="font-size:13px;font-weight:700;color:#2a180c;margin-bottom:4px">${w.q}</div>
        ${w.dr ? `<div style="font-size:12px;color:#9e2828;margin-bottom:4px;display:flex;align-items:center;gap:5px">${ic('close', '#9e2828')} <b>Jawaban Anda:</b> ${w.dr}</div>` : ''}
        <div style="background:#e6d2aa;border-left:4px solid #234975;padding:6px 10px;border-radius:0;margin:6px 0">
          <div style="font-size:11px;font-weight:700;color:#234975;margin-bottom:2px">CARA MENGHITUNG &amp; LANGKAH DETAIL:</div>
          <div style="font-size:12px;color:#2a180c;line-height:1.45;white-space:pre-line">${w.x || 'Gunakan konsep dasar trigonometri yang bersesuaian.'}</div>
        </div>
        ${w.ans != null ? `<div style="font-size:12px;color:#2d633b;font-weight:700;margin-top:4px;display:flex;align-items:center;gap:5px">${ic('check', '#2d633b')} <b>Kunci Jawaban Akhir:</b> ${w.ans}</div>` : ''}
      </div>`;
          })
          .join('');

  pn(`<div style="display:flex;flex-direction:column;max-height:min(520px,calc(80vh - 20px));box-sizing:border-box">
    <div style="flex-shrink:0;margin-bottom:8px">
      <h3 style="margin:2px 0 6px;display:flex;align-items:center;justify-content:center;gap:7px;color:#5c2f10">${ic('scroll', '#5c2f10')} Review Kesalahan Dungeon (${list.length})</h3>
      <p style="font-size:11px;color:#634328;margin:0 0 8px">Pelajari cara menghitung dan langkah pengerjaan yang benar dari kesalahanmu:</p>
      <div style="display:flex;gap:8px;justify-content:center">
        <button onclick="cl()" style="padding:5px 16px;font-size:13px;font-weight:bold">${T.close} (Esc)</button>
      </div>
    </div>
    <div style="flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;margin:4px 0;padding:8px 10px;border:2px solid #8b5e3c;border-radius:0;background:#e6d2aa;text-align:left">
      ${cardsHtml}
    </div>
  </div>`);
}
function dgQuit() {
  pn(
    `<p>Keluar dari dungeon? Poin yang dibawa hilang.</p><button onclick="dgQx()">Ya, keluar</button><button onclick="cl()">Lanjut main</button>`,
  );
}
function dgQx() {
  cl();
  if (DG) {
    DG.pts = 0;
    endDG(0);
  }
}
function dgSkip() {
  const e = cur();
  if (e) {
    DG.dv = 1;
    fin(e, 1, '', 1);
  }
}
function dgSp(k) {
  const d = DG;
  if (!d) return;
  for (let i = 0; i < 60; i++) {
    const p = P(d.fls),
      dd = Math.hypot(p[0] + 0.5 - d.x, p[1] + 0.5 - d.y);
    if (dd >= 3 && dd <= 6) {
      spawnEn(d, k, p[0] + 0.5, p[1] + 0.5).st = 'chase';
      return;
    }
  }
}
function dgRv() {
  DG.exp.forEach((r) => r.fill(1));
}
function dgDevH() {
  return DG
    ? `<br>Dungeon: <button onclick="DG.god^=1">God</button>${['G', 'F', 'B', 'C'].map((k) => `<button onclick="dgSp('${k}')">+${CD.E[k].n}</button>`).join('')}<br><button onclick="DG.hp=Math.min(100,DG.hp+50)">+HP</button><button onclick="DG.tm+=60">+60s</button><button onclick="dgRv()">Peta</button><button onclick="DG.x=DG.ex.x+.5;DG.y=DG.ex.y+.5">Ke exit</button> Spawn <button onclick="spMul=0">x0</button><button onclick="spMul=1">x1</button><button onclick="spMul=3">x3</button>`
    : '';
}
/* ---------- Visual FX layer (particles, shake, glow, light, vignette) ---------- */
var noArt = 0;
const FXP = [],
  SH = { a: 0 };
let VIG = null,
  _ft = performance.now();
function fxB(x, y, col, n, sp, life) {
  if (SETTINGS.reducedMotion) n = Math.ceil(n / 4);
  else if (PERF) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = _rng() * 6.283,
      v = (0.3 + _rng()) * (sp || 60);
    FXP.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 25,
      l: life || 0.6,
      m: life || 0.6,
      c: col,
      s: 2 + ((_rng() * 2) | 0),
    });
  }
  if (FXP.length > 400) FXP.splice(0, FXP.length - 400);
}
function shake(a) {
  if (!SETTINGS.shake) return;
  SH.a = Math.max(SH.a, a);
}
function glow(x, y, r, c, a) {
  if (PERF && r > 60) return;
  const g = X.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  X.globalCompositeOperation = 'lighter';
  X.globalAlpha = a;
  X.fillStyle = g;
  X.fillRect(x - r, y - r, r * 2, r * 2);
  X.globalAlpha = 1;
  X.globalCompositeOperation = 'source-over';
}
function vig() {
  if (!VIG) {
    VIG = document.createElement('canvas');
    VIG.width = VW;
    VIG.height = VH;
    const q = VIG.getContext('2d'),
      g = q.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.62);
    g.addColorStop(0, 'rgba(8,4,20,0)');
    g.addColorStop(1, 'rgba(8,4,20,.6)');
    q.fillStyle = g;
    q.fillRect(0, 0, VW, VH);
  }
  X.drawImage(VIG, 0, 0);
}
function fxPost(cam, t) {
  const n = performance.now(),
    dt = Math.min(0.05, (n - _ft) / 1000);
  _ft = n;
  SH.a = Math.max(0, SH.a - dt * 28);
  for (let i = FXP.length - 1; i >= 0; i--) {
    const p = FXP[i];
    p.l -= dt;
    if (p.l <= 0) {
      FXP.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 100 * dt;
    X.globalAlpha = p.l / p.m;
    rc(p.x - cam[0], p.y - cam[1], p.s, p.s, p.c);
  }
  for (let i = 0; i < 14; i++) {
    X.globalAlpha = 0.22 + 0.2 * Math.sin(t * 2 + i);
    rc(
      (i * 131 + t * (6 + (i % 4) * 3)) % VW,
      (i * 71 + Math.sin(t * 0.7 + i) * 14 + t * (3 + (i % 3) * 2)) % VH,
      2,
      2,
      scr == 'dg' ? '#b8a0ff' : '#fff8c0',
    );
  }
  X.globalAlpha = 1;
}
function enD(sx, sy, e, E, t) {
  if (typeof Sprites !== 'undefined')
    Sprites.drawEnemy(X, sx, sy, e ? e.ty : 'G', (t || 0) / 1000, e ? e.eng : false, false);
}
const _dD = drawD,
  _dW = drawW;
drawD = function (t) {
  X.save();
  if (SH.a > 0.2) X.translate((_rng() - 0.5) * SH.a, (_rng() - 0.5) * SH.a);
  _dD(t);
  const d = DG;
  let cam = [0, 0];
  const sec = t >= 100 ? t / 1000 : t || 0;
  if (d && d.cam) {
    cam = d.cam;
    const px = d.x * TS - cam[0],
      py = d.y * TS - cam[1];
    glow(px, py, 120, 'rgba(255,190,90,.55)', 0.3 + 0.04 * Math.sin(sec * 5));
    d.items.forEach((i) => {
      if (i.o || !d.exp[i.y] || !d.exp[i.y][i.x]) return;
      if (i.k == 'ch')
        glow((i.x + 0.5) * TS - cam[0], (i.y + 0.5) * TS - cam[1], 34, 'rgba(255,216,74,.7)', 0.35);
      else if (i.k == 'hp')
        glow((i.x + 0.5) * TS - cam[0], (i.y + 0.5) * TS - cam[1], 26, 'rgba(255,90,90,.7)', 0.3);
    });
    if (d.exp[d.ex.y] && d.exp[d.ex.y][d.ex.x])
      glow(
        (d.ex.x + 0.5) * TS - cam[0],
        (d.ex.y + 0.5) * TS - cam[1],
        46,
        'rgba(255,216,74,.8)',
        0.35 + 0.1 * Math.sin(sec * 4),
      );
    $('#st').classList.toggle('low', d.hp < 30);
  }
  fxPost(cam, sec);
  X.restore();
  vig();
};
drawW = function (t) {
  X.save();
  if (SH.a > 0.2) X.translate((_rng() - 0.5) * SH.a, (_rng() - 0.5) * SH.a);
  _dW(t);
  const cam = EX.cam || [0, 0],
    z = EX.camZoom || 1,
    viewW = VW / z,
    viewH = VH / z,
    C = S.c[EX.c],
    s = t / 1000;
  X.save();
  X.scale(z, z);
  EX.E.forEach((o) => {
    const ex = o.x * TS - cam[0],
      ey = o.y * TS - cam[1];
    if (ex < -150 || ex > viewW + 150 || ey < -260 || ey > viewH + 100) return;
    if (o.t == 'art' && !C.art.includes(o.i))
      glow(ex, ey, 44, 'rgba(31,208,196,.85)', 0.3 + 0.12 * Math.sin(s * 4 + o.x));
  });
  X.restore();
  $('#st').classList.remove('low');
  fxPost(cam, s);
  X.restore();
  vig();
};
function devRmArt() {
  try {
    noArt = 1;
    let n = 0;
    if (EX && Array.isArray(EX.E)) {
      const b = EX.E.length;
      EX.E = EX.E.filter((o) => o.t != 'art');
      n = b - EX.E.length;
    }
    const m = $('#dvm');
    if (m) m.textContent = 'Removed ' + n + ' artifact(s)';
  } catch (e) {
    console.warn(e);
  }
}
/* ---------- Teka-teki kuis ---------- */
function openPz(i) {
  pz = { c: EX.c, i, q: 0, th: 30, tr: 0, t0: Date.now(), o: 0 };
  if (typeof AudioHooks !== 'undefined' && AudioHooks.onPuzzleOpen) AudioHooks.onPuzzleOpen();
  pzr();
  if (
    typeof Overlay !== 'undefined' &&
    Overlay.startSliderTutorial &&
    typeof S !== 'undefined' &&
    !S.seenTutSlider
  ) {
    setTimeout(() => {
      Overlay.startSliderTutorial();
    }, 250);
  }
}
function pzSvg() {
  const t = pz.th,
    P1 = PZ[pz.c][pz.i],
    a = rd(t),
    s = Math.sin(a),
    co = Math.cos(a);
  if (P1.k == 'tri') {
    const k = 15,
      ox = 60,
      oy = 155,
      x = ox + 10 * k * co,
      y = oy - 10 * k * s;
    const tanStr = Math.abs(co) < 1e-4 ? '∞ (tak hingga)' : r2(s / co);

    return `<svg width="100%" height="150" viewBox="0 0 360 180" class="math-svg" style="display:block;margin:0 auto;max-width:320px;background:#fffdf8;border:1px solid #a8875a;border-radius:4px">
      <line x1="25" y1="${oy}" x2="335" y2="${oy}" stroke="#8b5e3c" stroke-width="2" stroke-dasharray="4 4" />
      <polyline points="${x - 12},${oy} ${x - 12},${oy - 12} ${x},${oy - 12}" fill="none" stroke="#2a180c" stroke-width="1.5" />
      <polygon points="${ox},${oy} ${x},${oy} ${x},${y}" fill="rgba(35, 73, 117, 0.14)" stroke="#5c2f10" stroke-width="2.5" stroke-linejoin="round" />
      <path d="M ${ox + 24} ${oy} A 24 24 0 0 0 ${ox + 24 * Math.cos(a)} ${oy - 24 * Math.sin(a)}" fill="none" stroke="#7a4f0d" stroke-width="2" />
      <text x="${ox + 32}" y="${oy - 6}" fill="#7a4f0d" font-size="12" font-weight="700">θ=${t}°</text>
      <text x="${x + 8}" y="${(oy + y) / 2 + 4}" fill="#234975" font-size="11" font-weight="700">depan (${r2(10 * s)})</text>
      <text x="${(ox + x) / 2}" y="${oy + 16}" fill="#2d633b" font-size="11" font-weight="700" text-anchor="middle">samping (${r2(10 * co)})</text>
      <text x="${(ox + x) / 2 - 8}" y="${(oy + y) / 2 - 4}" fill="#9e2828" font-size="11" font-weight="700" text-anchor="end">miring (10)</text>
    </svg>
    <div style="width:100%;box-sizing:border-box;margin:4px 0;padding:6px 10px;background:#e6d2aa;border:2px solid #8b5e3c;border-radius:0;font-family:var(--f-math);font-size:13px;line-height:18px;color:#2a180c;font-weight:700;text-align:center">
      <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:2px">
        <span style="color:#234975">depan: <b>${r2(10 * s)}</b></span> ·
        <span style="color:#2d633b">samping: <b>${r2(10 * co)}</b></span> ·
        <span style="color:#9e2828">miring: <b>10</b></span>
      </div>
      <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;font-weight:800">
        <span style="color:#234975">sin=${r2(s)}</span> ·
        <span style="color:#2d633b">cos=${r2(co)}</span> ·
        <span style="color:#7a4f0d">tan=${tanStr}</span>
      </div>
    </div>`;
  }
  const cx = 180,
    cy = 90,
    r = 65,
    px = cx + r * co,
    py = cy - r * s;
  return `<svg width="100%" height="150" viewBox="0 0 360 180" class="math-svg" style="display:block;margin:0 auto;max-width:320px;background:#fffdf8;border:1px solid #a8875a;border-radius:4px">
    <line x1="75" y1="${cy}" x2="285" y2="${cy}" stroke="#8b5e3c" stroke-width="1.5" />
    <line x1="${cx}" y1="12" x2="${cx}" y2="168" stroke="#8b5e3c" stroke-width="1.5" />
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#ebd7b0" stroke="#2a180c" stroke-width="2" />
    <line x1="${cx}" y1="${cy}" x2="${px}" y2="${cy}" stroke="#2d633b" stroke-width="3" />
    <line x1="${px}" y1="${cy}" x2="${px}" y2="${py}" stroke="#234975" stroke-width="2.5" stroke-dasharray="3 2" />
    <line x1="${cx}" y1="${cy}" x2="${px}" y2="${py}" stroke="#9e2828" stroke-width="2.5" />
    <circle cx="${cx}" cy="${cy}" r="3.5" fill="#5c2f10" />
    <circle cx="${px}" cy="${py}" r="6" fill="#7a4f0d" stroke="#f6ead0" stroke-width="2" />
    <text x="${cx + 12}" y="${cy - 6}" fill="#7a4f0d" font-size="12" font-weight="700">θ=${t}°</text>
  </svg>
  <div style="width:100%;box-sizing:border-box;margin:4px 0;padding:6px 10px;background:#e6d2aa;border:2px solid #8b5e3c;border-radius:0;font-family:var(--f-math);font-size:13px;line-height:18px;color:#2a180c;font-weight:700;text-align:center">
    θ=${t}° (${r2(t / 180)}π rad)<br>
    <span style="color:#234975">sin=${r2(s)}</span> · <span style="color:#2d633b">cos=${r2(co)}</span>
  </div>`;
}
function updatePzTh(val) {
  if (!pz) return;
  const P1 = PZ[pz.c][pz.i],
    tr = P1.k == 'tri',
    minTh = tr ? 5 : 0,
    maxTh = tr ? 90 : 360;
  val = Math.max(minTh, Math.min(maxTh, Math.round(+val || 0)));
  pz.th = val;
  const rng = $('#pz-range'),
    num = $('#pz-num'),
    v = $('#pzv');
  if (rng && +rng.value !== val) {
    rng.value = val;
    rng.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const pct = Math.round(((val - minTh) / Math.max(1, maxTh - minTh)) * 100);
  const rf = $('#pz-range-fill'),
    rt = $('#pz-range-thumb');
  if (rf) rf.style.width = pct + '%';
  if (rt) rt.style.left = pct + '%';
  if (num && +num.value !== val) {
    num.value = val;
    num.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (v) v.innerHTML = pzSvg();
}
function stepPzTh(delta) {
  if (!pz) return;
  updatePzTh((pz.th || 0) + delta);
}
function pzr() {
  const P1 = PZ[pz.c][pz.i],
    q = P1.q[pz.q],
    tr = P1.k == 'tri',
    minTh = tr ? 5 : 0,
    maxTh = tr ? 90 : 360;
  if (typeof Telemetry !== 'undefined' && Telemetry.recordQuestionPresented) {
    try {
      const qid = `pz_c${pz.c}_i${pz.i}_q${pz.q}`;
      if (pz._lastPresentedId !== qid) {
        pz._lastPresentedId = qid;
        Telemetry.recordQuestionPresented(
          {
            questionId: qid,
            questionTopic: P1.plainTitle || P1.n,
            questionSubtopic: 'concept_check',
            questionGradeLevel: ['X', 'XI', 'XII'][pz.c] || 'X',
            questionDifficulty: 1,
            generatorName: 'puzzle',
            q: q[0],
            expectedAnswer: q[1],
            targetMisconception: 'concept_check_error',
          },
          { continent: pz.c + 1, tier: 0 },
        );
      }
    } catch (_e) {}
  }
  const pzPct = Math.round(((pz.th - minTh) / Math.max(1, maxTh - minTh)) * 100);
  if (!pz.o)
    pz.o =
      typeof MathgicPRNG !== 'undefined' && MathgicPRNG.game
        ? MathgicPRNG.game().shuffle([q[1], ...q[2]])
        : [q[1], ...q[2]].sort(() => _rng() - 0.5);
  pn(`<div style="margin-bottom:6px;text-align:center">
    <b class="go" style="font-size:14.5px;color:#3f1f09">${P1.n}</b>
    <div style="color:#4a321d;font-size:10.5px;font-style:italic">"${P1.s.replace(/^"+|"+$/g, '')}"</div>
  </div>
  <div class="pz-container">
  <div class="pz-col-left" style="display:flex;flex-direction:column;align-items:center;min-width:0">
    <div id="pzv" style="width:100%;max-width:320px;margin:0 auto">${pzSvg()}</div>
    <div style="display:flex;align-items:center;justify-content:center;gap:5px;width:100%;max-width:320px;margin-top:4px">
      <button onclick="stepPzTh(-1)" style="padding:2px 8px;font-size:10.5px;font-weight:700" title="Kurangi 1°">-1°</button>
      <div style="position:relative;flex:1;height:20px;display:block"><div style="position:relative;width:100%;height:7px;margin-top:6px;background:#3b2415;border:1.5px solid #7d5432;border-radius:4px;box-sizing:border-box;overflow:visible;pointer-events:none"><div id="pz-range-fill" style="width:${pzPct}%;height:100%;background:#d49819;border-radius:3px"></div><div id="pz-range-thumb" style="position:absolute;top:-5px;left:${pzPct}%;margin-left:-6px;width:12px;height:15px;background:#ffd84a;border:1.5px solid #3b2313;border-radius:3px;box-shadow:0 1px 2px rgba(0,0,0,0.4);box-sizing:border-box;pointer-events:none"></div></div><input type="range" class="fantasy-slider" id="pz-range" min="${minTh}" max="${maxTh}" value="${pz.th}" oninput="updatePzTh(this.value)" style="position:absolute;inset:0;z-index:2;width:100%;height:20px;margin:0;padding:0!important;opacity:0;cursor:pointer"></div>
      <button onclick="stepPzTh(1)" style="padding:2px 8px;font-size:10.5px;font-weight:700" title="Tambah 1°">+1°</button>
      <div style="display:flex;align-items:center;gap:2px">
        <input type="number" id="pz-num" min="${minTh}" max="${maxTh}" value="${pz.th}" oninput="updatePzTh(this.value)" style="width:46px;padding:2px 4px;font-size:11.5px;font-weight:700;text-align:center">
        <span style="font-size:11px;font-weight:700;color:#18100a">°</span>
      </div>
    </div>
    <div style="font-size:9.5px;color:#1e4270;font-weight:700;margin-top:3px;text-align:center">
      Geser slider untuk mengamati perubahan sisi &amp; sudut
    </div>
  </div>

  <div class="pz-col-right" style="display:flex;flex-direction:column;gap:6px;width:100%;min-width:0">
    <small style="color:#4a321d;text-align:left;font-size:10.5px;line-height:1.35">${P1.t}</small>
    <div class="card" style="padding:9px 11px;text-align:left;background:#fffdf7;border:1.5px solid #9c7a4c;border-left:3.5px solid #1e4270;border-radius:4px;opacity:1">
      <div style="font-size:9.5px;color:#1e4270;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:3px">Soal Teka-Teki (${pz.q + 1}/${P1.q.length})</div>
      <div style="font-size:12.5px;color:#140d07;font-weight:700;line-height:1.4">
        ${q[0]}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:2px 0">
      ${pz.o.map((o, j) => `<button id="ob${j}" onclick="pa(${j})" style="min-height:34px;padding:5px 8px;margin:0;font-size:11.5px;font-weight:700;text-align:center;color:#fdf6e4">${o}</button>`).join('')}
    </div>
    <div id="pm" style="min-height:16px;font-size:10.5px;font-weight:700;text-align:center"></div>
    <div style="display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px">
      ${dev ? `<button onclick="pa(0,1)" style="font-size:10px;padding:4px 10px;height:29px">${T.skip}</button>` : ''}
      <button onclick="cl()" style="height:29px;padding:4px 16px;font-size:11.5px;font-weight:700">${T.close}</button>
    </div>
  </div>
</div>`);
}
function pa(j, d) {
  const P1 = PZ[pz.c][pz.i],
    q = P1.q[pz.q],
    ok = d || pz.o[j] == q[1];
  pz.tr++;
  lg(pz.c, -1, 'quiz', ok, 0, pz.tr, Date.now() - pz.t0, d, d ? '' : pz.o[j], q[0]);
  if (typeof Telemetry !== 'undefined' && Telemetry.recordQuestionAnswered) {
    try {
      const qid = `pz_c${pz.c}_i${pz.i}_q${pz.q}`;
      Telemetry.recordQuestionAnswered(
        {
          questionId: qid,
          questionTopic: P1.plainTitle || P1.n,
          questionSubtopic: 'concept_check',
          questionGradeLevel: ['X', 'XI', 'XII'][pz.c] || 'X',
          questionDifficulty: 1,
          generatorName: 'puzzle',
          expectedAnswer: q[1],
          targetMisconception: 'concept_check_error',
        },
        {
          submittedAnswer: d ? '[dev_skip]' : pz.o[j],
          correct: !!ok,
          attemptNumber: pz.tr,
          responseMs: Date.now() - pz.t0,
          questionCompleted: !!ok,
          continent: pz.c + 1,
          tier: 0,
        },
      );
    } catch (_e) {}
  }
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 13, col) : '';
  if (!ok) {
    const btn = $('#ob' + j);
    if (btn) {
      btn.disabled = true;
      btn.style.setProperty('background', '#9e2828', 'important');
      btn.style.setProperty('border-color', '#5c1414', 'important');
      btn.style.setProperty('color', '#fff7de', 'important');
      btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px">${ic('close', '#fff7de')} ${pz.o[j]}</span>`;
    }
    const pm = $('#pm');
    if (pm)
      pm.innerHTML =
        '<span style="color:#9e2828;font-weight:700">Jawaban belum tepat!</span> Coba gunakan slider/input sudut di atas.';
    return;
  }
  const btn = $('#ob' + j);
  if (btn) {
    btn.style.setProperty('background', '#2d633b', 'important');
    btn.style.setProperty('border-color', '#1e4528', 'important');
    btn.style.setProperty('color', '#fff7de', 'important');
    btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px">${ic('check', '#fff7de')} ${pz.o[j]} (BENAR!)</span>`;
  }
  const allBtns = document.querySelectorAll('#pn button');
  allBtns.forEach((b) => {
    if (b !== btn) b.disabled = true;
  });
  const pm = $('#pm');
  if (pm) pm.innerHTML = '<span style="color:#2d633b;font-weight:700">Benar sekali!</span>';
  setTimeout(() => {
    if (!pz) return;
    pz.q++;
    pz.tr = 0;
    pz.o = 0;
    pz.t0 = Date.now();
    if (pz.q < P1.q.length) return pzr();
    const c = pz.c,
      i = pz.i,
      C = S.c[c],
      nw = !C.pz.includes(i);
    if (nw) {
      C.pz.push(i);
      S.mat += CF.mat;
    }
    save();
    pn(
      `<h3 class=ok style="display:flex;align-items:center;justify-content:center;gap:6px">${ic('check', '#2d633b')} Teka-teki selesai ${nw ? '+' + CF.mat + ' ' + T.mat : ''}</h3>${csOK(c, i) ? csH(CS[c][i]) : `<p>Penghuni berbisik: catatan tentang ini tersimpan di sebuah artefak kristal di dekat sini. Temukan untuk membacanya.</p>`}<button onclick="cl()">OK</button>`,
    );
    pz = null;
  }, 200);
}
/* ---------- Layar overlay ---------- */
function openResearchPidModal() {
  const locked = isPidLocked();
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 15, col) : '';
  pn(`<div class="compass-themed-panel" style="text-align:center;max-width:440px;margin:0 auto">
    <h3 style="margin:0 0 6px;display:flex;align-items:center;justify-content:center;gap:6px">${ic('codex', '#f4d64b')} Mode Peneliti &amp; Kode Peserta</h3>
    <p style="font-size:12px;margin:0 0 8px">Untuk penggunaan riset kelas, masukkan atau salin Kode Peserta di bawah ini (atau buka URL dengan <code>?research=1</code>).</p>
    ${
      locked
        ? `<div style="padding:8px;background:rgba(15,82,78,0.28);border:1px solid rgba(31,208,196,0.55);border-radius:4px;margin-bottom:8px">
      Kode Peserta: <b style="font-family:var(--f-math)">${PID || '-'}</b> <small style="color:#1fd0c4">Terkunci</small>
    </div>`
        : `<div style="display:flex;justify-content:center;gap:6px;margin-bottom:8px">
      <input type="text" id="pid" maxlength="16" placeholder="Contoh: P01 / Rafi" value="${PID}" style="font-size:14px;font-weight:700;text-align:center;padding:6px 10px;width:180px;border-radius:3px">
      <button onclick="const inp=$('#pid'),val=(inp&&inp.value||'').trim();if(!/^[\\w-]{3,12}$/.test(val)){toast('Kode harus 3-12 karakter');return}PID=val;try{localStorage.setItem('mathgic3pid',val);}catch(e){}if(typeof Telemetry!=='undefined'&&Telemetry.setParticipantId)Telemetry.setParticipantId(val);toast('Kode peserta disimpan: '+val);cl();setScr('title')">Simpan</button>
    </div>`
    }
    <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap">
      <button onclick="copyPid()" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;padding:5px 12px">${ic('scroll', '#1fd0c4')} Salin Kode</button>
      <button onclick="csv()" style="white-space:nowrap;padding:5px 12px">Ekspor CSV</button>
      <button onclick="cl()" style="white-space:nowrap;padding:5px 12px">Tutup</button>
    </div>
  </div>`);
}
function titleUI() {
  return typeof MainMenu !== 'undefined' && MainMenu.render ? MainMenu.render() : '';
}
function pilOpen(w) {
  wl = w;
  setScr('pil');
}
function actP(c) {
  const wasAll = S.c.every((x) => x.act);
  S.c[c].act = 1;
  const allNow = S.c.every((x) => x.act);
  save();
  if (typeof AudioHooks !== 'undefined' && AudioHooks.onPillarRestored) {
    AudioHooks.onPillarRestored(
      c,
      S.c.map((x) => (x.act ? 1 : 0)),
    );
  } else if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('correct');
  }
  if (allNow && (!wasAll || !S.seenEnding) && typeof Cutscenes !== 'undefined' && Cutscenes.play) {
    S.seenEnding = 1;
    S.worldRestored = 1;
    save();
    Cutscenes.play('ending', () => {
      setScr('map');
      pn(
        `<h3 class=go>${T.end}</h3><p>${ST[c].a}</p><p style="font-size:12px;opacity:0.85">Mode Bebas, Koleksi Lemari, dan seluruh Benua tetap terbuka untuk penjelajahan selanjutnya.</p><button onclick="cl()">Lanjutkan Jelajah</button>`,
      );
    });
    return;
  }
  if (typeof Telemetry !== 'undefined' && Telemetry.send) {
    try { Telemetry.send('pillar_restored', { continent: c + 1, allRestored: !!allNow }); } catch (_e) {}
  }
  toast(`${T.done} — Resonansi Pohon ${T.cn[c]} mengalir penuh!`);
  if (scr === 'pil') setScr('pil');
  else {
    setScr(wl ? 'world' : 'map');
    pn(`<h3 class=go>${T.done}</h3><p>${ST[c].a}</p><button onclick="cl()">OK</button>`);
  }
}
function pilUI() {
  const c = S.cur,
    C = S.c[c],
    p = Math.min(1, C.cnt / CF.target[c]),
    pct = Math.round(p * 100),
    csub = (T.cnSub && T.cnSub[c]) || '';
  const ic = (nm, col) =>
    typeof MathgicIcons !== 'undefined' && MathgicIcons.ico ? MathgicIcons.ico(nm, 14, col) : '';
  const sapRing = `<svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="rgba(21,55,13,0.75)" stroke="#728E6D" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M24 38 V20 M24 26 L16 18 M24 24 L32 16 M24 38 L17 42 M24 38 L31 42" stroke="#E5CD82" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="24" cy="14" r="5" fill="#728E6D" opacity="0.85"/><circle cx="16" cy="18" r="3" fill="#E5CD82" opacity="0.75"/><circle cx="32" cy="16" r="3" fill="#E5CD82" opacity="0.75"/></svg>`;
  const cmCfg =
    typeof UILayoutConfig !== 'undefined' &&
    UILayoutConfig.CONFIG &&
    UILayoutConfig.CONFIG.coreModals
      ? UILayoutConfig.CONFIG.coreModals
      : {};
  const altMaxW = Number(cmCfg.pillarAltarMaxWidthPx || 840);
  const altScale = Number(cmCfg.pillarAltarScale != null ? cmCfg.pillarAltarScale : 1);
  const altOy = Number(cmCfg.pillarAltarOffsetY || 0);
  const altTf =
    altScale !== 1 || altOy !== 0
      ? `transform:translateY(${altOy}px) scale(${altScale});transform-origin:top center;`
      : '';
  return `<div data-ui-el="coreModals.pillarAltarCard" style="max-width:${altMaxW}px;${altTf}margin:14px auto;padding:16px 20px;background:linear-gradient(165deg,rgba(21,55,13,0.92) 0%,rgba(30,59,47,0.95) 55%,rgba(28,40,22,0.97) 100%);border:1.5px solid #728E6D;border-top:3px solid #E5CD82;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,0.48);color:#F5F0E6">
  <div data-ui-el="coreModals.pillarAltarHeader" style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid rgba(114,142,109,0.45)">
    <div style="display:flex;align-items:center;gap:12px">
      ${sapRing}
      <div>
        <div style="font-size:9.5px;letter-spacing:0.12em;text-transform:uppercase;color:#c8dec0;font-weight:700">Jantung Kanopi Yggdrasil · Vitalitas ${pct}%</div>
        <h2 style="margin:2px 0 0;color:#f5db67;font-family:var(--f-title);letter-spacing:0.04em;font-size:17px">${T.pil} — ${T.cn[c]}</h2>
        ${csub ? `<small style="color:#d8e4d1">${csub}</small>` : ''}
      </div>
    </div>
    <button onclick="setScr(wl?'world':'map')" style="background:#28301C;border:1.5px solid #E5CD82;color:#f5db67;padding:6px 14px;border-radius:4px;font-family:var(--f-title);white-space:nowrap">${T.back}</button>
  </div>
  <div data-ui-el="coreModals.pillarAltarWave" style="margin-top:12px;padding:14px 16px;background:rgba(16,38,20,0.82);border:1px solid rgba(229,205,130,0.36);border-radius:5px;text-align:center">
    <div style="font-size:9.5px;letter-spacing:0.12em;text-transform:uppercase;color:#c8dec0;font-weight:700;margin-bottom:4px">Energi Pemulihan Pohon Hayat</div>
    ${wave(p, C.act, c)}
    <h3 id=pc style="margin:6px 0 4px;color:#ffffff;font-family:var(--f-math);font-size:17px">${fmt(C.cnt)} / ${fmt(CF.target[c])}</h3>
    <div style="display:flex;align-items:center;justify-content:center;gap:10px;font-size:12px;color:#d8e4d1;flex-wrap:wrap">
      <span style="display:inline-flex;align-items:center;gap:5px">${ic('shard', '#E5CD82')} Serpihan: <b style="color:#FFF2B4;font-family:var(--f-math)">${S.mat || 0}</b></span>
    </div>
    <div style="margin-top:10px">
      ${C.act ? `<span style="display:inline-block;padding:5px 14px;background:rgba(114,142,109,0.28);border:1.5px solid #E5CD82;border-radius:4px;color:#f5db67;font-size:10.5px;font-weight:700">${T.done}</span>` : `<button style="background:#2F5E38;border:1.5px solid #E5CD82;color:#FFF2B4;padding:7px 20px;height:auto;min-height:34px;border-radius:4px;font-family:var(--f-title);font-size:12.5px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center" ${C.cnt >= CF.target[c] ? '' : 'disabled'} onclick="actP(${c})">${T.act}</button>`}
    </div>
  </div>
  <div data-ui-el="coreModals.pillarAltarNote" style="margin-top:10px;padding:8px 10px;background:rgba(10,24,18,0.68);border-left:3px solid #E5CD82;border-radius:0 4px 4px 0;font-size:11px;color:#D8E4D1;text-align:left">
    <b>Alur Pemulihan:</b> Selesaikan dungeon benua untuk mengisi <b>Energi Pohon</b> dan mengaktifkan Pilar. <b>Serpihan</b> membuka Tier Dungeon baru, dan <b>M-Coin</b> membuka kostum kosmetik di Lemari Arjuna.
  </div>
</div>`;
}
function setScr(s) {
  scr = s;
  if (typeof document !== 'undefined') {
    const sb = document.getElementById('mathgic-streak-banner');
    if (sb && sb.parentNode) sb.parentNode.removeChild(sb);
    if (s !== 'dg') {
      document.querySelectorAll('#fatality-fx-overlay').forEach((el) => {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
    }
  }
  if (typeof MainMenu !== 'undefined' && MainMenu.closePauseCompass) MainMenu.closePauseCompass();
  if (typeof FieldWindow !== 'undefined' && FieldWindow.close && s !== 'world')
    FieldWindow.close(true);
  if (s != 'dg') {
    DG = null;
    const dh = $('#dh');
    if (dh) dh.classList.remove('in-combat');
    if (typeof document !== 'undefined' && document.body)
      document.body.classList.remove('dg-in-combat');
  }
  if (
    typeof Overlay !== 'undefined' &&
    Overlay.abortTutorial &&
    Overlay.isTutorialActive &&
    Overlay.isTutorialActive()
  )
    Overlay.abortTutorial();
  $('#dh').style.display = s == 'dg' ? 'block' : 'none';
  const w = s == 'world' || s == 'dg';
  O.style.display = w ? 'none' : 'block';
  if (O && O.classList) {
    O.classList.toggle('map-full-mode', s === 'map');
    O.classList.toggle('pil-overlay-mode', s === 'pil');
  }
  $('#hud').style.display = s == 'world' ? 'flex' : 'none';
  applyHudCollapsedState();
  const tcShow =
    (s === 'world' || s === 'dg') &&
    typeof window !== 'undefined' &&
    window.innerWidth <= 900 &&
    Boolean(
      (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0),
    );
  const tcEl = $('#tc');
  if (tcEl) tcEl.style.display = tcShow ? 'block' : 'none';
  const wh = $('#world-ctrl-hint');
  if (wh) wh.style.display = 'none';
  if ((s == 'title' || s == 'pil') && !EX) EX = bld(S.cur || 0);
  if (s == 'pil' && EX) {
    EX.camZoom = 0.5;
    EX.camFocusX = 28.5 * TS;
    EX.camFocusY = 11.5 * TS - 88;
  }
  if (!w) O.innerHTML = { title: titleUI, map: mapUI, pil: pilUI }[s]();
  if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements)
    UILayoutConfig.applyElements(document);
  if (!w && typeof window !== 'undefined' && typeof window.animateMathgicUI === 'function') {
    try {
      window.animateMathgicUI(O);
    } catch (_e) {}
  }
  if (s == 'title' && typeof MainMenu !== 'undefined' && MainMenu.bindEvents) MainMenu.bindEvents();
  if (s == 'map' && typeof renderMapTrees === 'function')
    renderMapTrees((typeof performance !== 'undefined' ? performance.now() : 0) / 1000, O);
  if (typeof AudioHooks !== 'undefined') {
    if (AudioHooks.onPillarsSync && S && Array.isArray(S.c)) {
      AudioHooks.onPillarsSync(S.c.map((x) => (x.act ? 1 : 0)));
    }
    if (s !== 'dg' && AudioHooks.onScreen) {
      const ci = (S && S.cur) || 0;
      const vObj = typeof vit === 'function' ? vit(ci) : null;
      AudioHooks.onScreen(s, {
        continent: ci,
        worldRestored: !!(S && S.worldRestored),
        vitality: vObj ? vObj.p : 0,
      });
    }
  }
  if (typeof FieldWindow !== 'undefined' && FieldWindow.refreshBadge) FieldWindow.refreshBadge();
  if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.refreshDock)
    ThetaCompanion.refreshDock();
  devr();
}
function enter(c) {
  S.cur = c;
  EX = bld(c);
  wl = 1;
  run = null;
  DG = null;
  pz = null;
  PN.style.display = 'none';
  MO = 0;
  setScr('world');
  const C = S.c[c];
  if (!C.seen) {
    C.seen = 1;
    save();
    pn(
      `<h3 class=go>${T.cn[c]}</h3><p>${ST[c].e}</p><small>${T.ex}</small><br><button onclick="cl()">OK</button>`,
    );
  }
}
/* ---------- Dev ---------- */
function togDev() {
  if (!DEVOK) return;
  dev = 1;
  devPanelOpen = !devPanelOpen;
  devr();
  if (pz) pzr();
  else if (run && !run.show && !run.end) runR();
}
function dv(f) {
  f();
  save();
  if (scr != 'world') setScr(scr);
}
function devr() {
  const el = $('#dev');
  if (!el) return;
  const inPause = Boolean(
    typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen(),
  );
  el.style.display = dev && devPanelOpen && scr !== 'title' && !inPause ? 'block' : 'none';
  const wrap = $('#floating-dev-tools');
  if (wrap) wrap.style.display = DEVOK && !inPause ? 'inline-flex' : 'none';
  const db = $('#devb');
  if (db) db.style.display = DEVOK && !inPause ? 'inline-flex' : 'none';
  const curFontName = (DEV_FONTS[curFontIdx] || DEV_FONTS[0]).name;
  const curPx = SETTINGS.fontPx || 15;
  const curMC = S && typeof S.mcoin === 'number' ? S.mcoin : 0;
  const featBtns = '';
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="color:#f4d64b">DEV MODE &amp; INSPECTOR</b><button onclick="togDev()">Tutup [\`]</button></div>
<div class="dev-sec">
  <div class="dev-hdr">Auto-Play Showcase (Observasi Otomatis)</div>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.startFullTour()" style="background:#144d4a;border-color:#1fd0c4;color:#fff;font-weight:800">Auto-Play Semua Fitur Baru</button>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.stop()" style="border-color:#ff7a7a;color:#ffb0b0">Stop Auto-Play</button><br>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.demoThetaWalk()">Theta Overworld</button>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.demoCombatMCoin()">Combat M-Coin 1/2/5</button>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.demoWardrobeShowcase()">Wardrobe Demo</button>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.demoTier2Badge()">Tier-2 HUD Badge</button><br>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.startCutsceneTour('intro')">Auto-Play Cutscene Intro</button>
  <button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.startCutsceneTour('ending')">Auto-Play Cutscene Ending</button>
</div>
<div class="dev-sec">
  <div class="dev-hdr">M-Coin (${curMC}) &amp; Drop Monster (1 / 2 / 5)</div>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.awardMCoin(10,'dev');devr();}">+10 M-Coin</button>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.awardMCoin(50,'dev');devr();}">+50 M-Coin</button>
  <button onclick="dv(()=>{S.mcoin=0;S.mcoinTotal=0;});devr()" style="border-color:#ff7a7a;color:#ffb0b0">Reset M-Coin</button><br>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.awardMonsterKill('G');devr();}">Drop G (+1M)</button>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.awardMonsterKill('F');devr();}">Drop F (+1M)</button>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.awardMonsterKill('C');devr();}">Drop C (+2M)</button>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.awardMonsterKill('B');devr();}">Drop Golem (+5M)</button>
</div>
<div class="dev-sec">
  <div class="dev-hdr">Lemari Kostum, Prestasi &amp; Maskot Theta</div>
  <button onclick="if(typeof MCoinWardrobe!=='undefined')MCoinWardrobe.openWardrobe()">Buka Lemari Arjuna</button>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.unlockAllCosmetics();toast('Semua Kostum Dibuka');}">Unlock All Kostum</button>
  <button onclick="if(typeof MCoinWardrobe!=='undefined'){MCoinWardrobe.resetWardrobe();toast('Kostum di-reset');}" style="border-color:#ff7a7a;color:#ffb0b0">Reset Kostum</button><br>
  <button onclick="if(typeof ThetaCompanion!=='undefined')ThetaCompanion.openGuide()">Panduan Theta</button>
  <button onclick="if(typeof ThetaCompanion!=='undefined'){ThetaCompanion.setEmote('!',3);}">Theta Emote (!)</button>
  <button onclick="openAchievements()">Prestasi</button>
  </div>
<div class="dev-sec">
  <div class="dev-hdr">Cutscenes Jump Auto-Play</div>
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((ai) => `<button onclick="if(typeof DevAutoPlay!=='undefined')DevAutoPlay.startCutsceneTour(${ai})">Act ${ai + 1}</button>`).join('')}
</div>
<div class="dev-sec">
  <div class="dev-hdr">World, Dungeon &amp; Save Tools</div>
  <button onclick="devSkip()">${T.skip}</button><button onclick="dv(()=>{S.unl=1})">Buka semua</button><button onclick="dv(()=>S.mat+=10)">+Serpihan</button><button onclick="dv(()=>{const C=S.c[S.cur];C.cnt=Math.max(C.cnt,1)*10})">Energi x10</button><button onclick="dv(()=>{const C=S.c[S.cur];C.cnt=Math.max(C.cnt,1)*1000})">x1000</button><button onclick="dv(()=>{const C=S.c[S.cur];C.cnt=CF.target[S.cur];C.act=1})">Pohon selesai</button><br>
  Lompat: ${[0, 1, 2, 3, 4].map((i) => `<button onclick="enter(${i})">${i + 1}</button>`).join('')}${dgDevH()}<br><button onclick="devRmArt()" style="border-color:#ff7a7a;color:#ffb0b0">Remove All Artifacts</button> <small id=dvm></small><br>Waktu: <button onclick="ts=1">x1</button><button onclick="ts=10">x10</button> <button onclick="csv()">CSV</button><button onclick="executeResetProgress()">Reset</button>
</div>
<div class="dev-sec">
  <div class="dev-hdr">Font &amp; Ukuran Teks: <b id="dev-font-name" style="color:#ffd84a">${curFontName}</b></div>
  <div style="display:flex;align-items:center;gap:4px;margin-bottom:4px">
    <button onclick="cycleDevFont(-1)">&lt; Prev Font</button>
    <button onclick="cycleDevFont(1)">Next Font &gt;</button>
  </div>
  <div style="display:flex;align-items:center;gap:6px">
    <span style="font-size:11px">Ukuran:</span>
    <input type="range" min="11" max="24" value="${curPx}" oninput="setDevFontSize(+this.value)" style="flex:1;cursor:pointer">
    <span id="dev-fs-num" style="font-size:11px;font-weight:bold;min-width:32px">${curPx}px</span>
  </div>
</div>`;
}
function devSkip() {
  if (DG) {
    dgSkip();
    return;
  }
  if (pz) pa(0, 1);
  else if (run && !run.end && !run.show) A('', 1);
}
if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.apply) UILayoutConfig.apply();
applyHudCollapsedState();
if (typeof FieldWindow !== 'undefined' && FieldWindow.refreshBadge) FieldWindow.refreshBadge();
setScr('title');
