const UIDebugger = (() => {
  'use strict';

  const STAGE_PRESETS = [
    { id: '1024x576', label: '1024x576 (Laptop)', w: 1024, h: 576 },
    { id: '1280x720', label: '1280x720 (HD)', w: 1280, h: 720 },
    { id: '1440x810', label: '1440x810 (Large)', w: 1440, h: 810 },
    { id: '800x450', label: '800x450 (Compact)', w: 800, h: 450 }
  ];

  const HISTORY_CONFIG = {
    maxEntries: 300,
    mergeWindowMs: 550
  };

  const PROP_ORDER = [
    'x', 'y', 'scale', 'scaleX', 'scaleY', 'anchor',
    'width', 'height', 'fontSize', 'letterSpacing',
    'rotation', 'opacity', 'zIndex', 'visible'
  ];

  const PROP_SPECS = {
    x: { label: 'X Offset', min: -400, max: 400, step: 1, unit: 'px' },
    y: { label: 'Y Offset', min: -300, max: 300, step: 1, unit: 'px' },
    scale: { label: 'Scale', min: 0.25, max: 2.5, step: 0.02, unit: 'x' },
    scaleX: { label: 'Scale X', min: 0.25, max: 2.5, step: 0.02, unit: 'x' },
    scaleY: { label: 'Scale Y', min: 0.25, max: 2.5, step: 0.02, unit: 'x' },
    width: { label: 'Width', min: 0, max: 1024, step: 2, unit: 'px' },
    height: { label: 'Height', min: 0, max: 576, step: 2, unit: 'px' },
    fontSize: { label: 'Font Size', min: 0, max: 48, step: 0.5, unit: 'px' },
    letterSpacing: { label: 'Letter Spc', min: -4, max: 16, step: 0.2, unit: 'px' },
    rotation: { label: 'Rotation', min: -180, max: 180, step: 1, unit: 'deg' },
    opacity: { label: 'Opacity', min: 0, max: 1, step: 0.05, unit: '' },
    zIndex: { label: 'Z-Index', min: -10, max: 100, step: 1, unit: '' }
  };

  const clone = v => (v !== null && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;

  function getByPath(obj, path) {
    return String(path || '').split('.').reduce((o, k) => (o && k in o ? o[k] : undefined), obj);
  }

  function setByPath(obj, path, val) {
    const ks = String(path || '').split('.');
    const last = ks.pop();
    const tgt = ks.reduce((o, k) => o && o[k], obj);
    if (tgt && last) tgt[last] = val;
  }

  function isSameVal(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-6;
    return a === b;
  }

  function inferGroupUnit(field) {
    if (field.unit !== undefined) return field.unit;
    const lbl = String(field.label || '');
    const p = String(field.path || '');
    if (lbl.includes('%') || p.includes('Pct')) return '%';
    if (lbl.includes('(px)') || p.endsWith('Px') || p.includes('Offset') || p.includes('Padding')) return 'px';
    if (p.toLowerCase().includes('scale') || p.toLowerCase().includes('zoom') || p.toLowerCase().includes('mult')) return 'x';
    return '';
  }

  function installGameMock(stageEl) {
    const stage = stageEl || document.getElementById('st');
    if (stage) {
      stage.innerHTML = `
        <canvas id="cv" width="640" height="360" style="position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"></canvas>
        <div id="hud"></div>
        <div id="dh"></div>
        <div id="pn"></div>
        <div id="ov"></div>
        <div id="theta-dock"></div>
        <div id="unlock-toast-stack"></div>
        <div id="feature-spotlight"></div>
        <div id="world-ctrl-hint" data-ui-el="overworldHud.worldCtrlHint" style="display:none"><b>Kontrol:</b> WASD / Panah: Jalan · E: Interaksi · Esc: Kompas</div>
        <div id="tst" class="pb" data-ui-el="overworldHud.overworldToast" style="display:none">Pemberitahuan Demo UI</div>
      `;
    }

    if (typeof window.$ !== 'function') {
      window.$ = sel => (sel && sel[0] === '#' ? document.getElementById(sel.slice(1)) : document.querySelector(sel));
    }
    window.PID = 'DBG-01';
    window.RESEARCH_MODE = false;
    window.PERF = 0;
    window.MO = 0;
    window.scr = 'world';
    window.T = window.T || {
      cn: ['Lembah Rasio', 'Ngarai Identitas', 'Gletser Harmonik', 'Labyrinth Sudut', 'Menara Mistik'],
      cnSub: ['Bab I · Rasio (Kelas X)', 'Bab II · Gema (Kelas XI)', 'Bab III · Aturan Sudut (Kelas XII)', 'Bab IV · Ujian Campuran I', 'Bab V · Ujian Puncak II'],
      back: 'Kembali',
      close: 'Tutup',
      pil: 'Pohon',
      act: 'Aktifkan Pohon',
      done: 'Pohon Aktif',
      tools: [['Resonator', 'laju dasar'], ['Rotor', 'pengali laju'], ['Phase Gear', '+50% Resonator & Rotor'], ['Fusion Core', 'bonus dua keluaran'], ['Prism Lens', '+10% global/alat']]
    };
    window.CF = window.CF || { target: [6e4, 1.5e5, 2.5e5, 9e5, 2.4e6] };
    window.CD = window.CD || { thr: [60, 90, 120, 150, 200], tn: ['Santai', 'Normal', 'Tantang'] };
    window.CS = window.CS || [
      ['sin θ = y/r', 'cos θ = x/r', 'tan θ = y/x'],
      ['sin²θ + cos²θ = 1', 'tan θ = sin θ / cos θ'],
      ['a / sin A = b / sin B'],
      ['sin(A + B) = sinA cosB + cosA sinB'],
      ['e^(iπ) + 1 = 0']
    ];
    window.CS_Y = window.CS_Y || window.CS.map(l => l.map(x => x));
    window.csOK = () => true;
    window.csH = (k) => `<div style="padding:5px 8px;background:rgba(4,16,24,0.88);border:1px solid rgba(244,214,75,0.34);border-radius:4px;font-size:11px;color:#e9dfc7">${k}</div>`;
    window.fmt = n => {
      const v = Number(n || 0);
      return v >= 1e3 ? (v / 1e3).toFixed(2) + 'K' : String(Math.round(v));
    };
    window.r2 = n => Math.round(Number(n || 0) * 100) / 100;
    window.calc = () => ({ tot: 42, Rg: 12, Rog: 1.5, g: 1.5, fus: 8, pr: 1.2 });
    window.ico = (n, sz, col) => (typeof MathgicIcons !== 'undefined' && MathgicIcons.get)
      ? MathgicIcons.get(n, sz || 14, col || '#f4d64b')
      : '';
    window.SETTINGS = window.SETTINGS || {
      vol: 0.8,
      font: 'default',
      fontPx: 15,
      scanlines: 1,
      lowHpVignette: 1,
      shake: 1,
      reducedMotion: 0,
      directExp: 1,
      nonColorCues: 0,
      minimap: 1,
      vibrate: 1,
      handMode: 'center',
      perfMode: -1,
      heroGender: 'm',
      heroHat: 'cap',
      heroCos: 'streetwear'
    };
    window.S = window.S || {
      cur: 0,
      mat: 50,
      mcoin: 85,
      mcoinTotal: 120,
      tools: [2, 1, 0, 0, 0],
      c: [
        { cnt: 32400, act: 0, seen: 1, talked: 1, art: [1], pz: [1, 2], cl: [1, 0, 0, 0, 0], hist: {} },
        { cnt: 0, act: 0, seen: 0, art: [], pz: [], cl: [] },
        { cnt: 0, act: 0, seen: 0, art: [], pz: [], cl: [] },
        { cnt: 0, act: 0, seen: 0, art: [], pz: [], cl: [] },
        { cnt: 0, act: 0, seen: 0, art: [], pz: [], cl: [] }
      ],
      unlocks: {
        codex: 1, daily_quests: 1, wardrobe: 1, achievements: 1,
        relic_shop: 1, pillar_affinity: 1, social_hall: 1, boss_rematch: 1
      },
      unlocksSeen: {
        codex: 1, daily_quests: 1, wardrobe: 1, achievements: 1,
        relic_shop: 1, pillar_affinity: 1, social_hall: 1, boss_rematch: 1
      },
      cosmeticsOwned: { hats: ['none', 'cap', 'diver'], costumes: ['none', 'streetwear'] },
      ach: { first_clear: 1, puzzle_1: 1, tree_1: 1 },
      achClaimed: { first_clear: 1 },
      review: [
        { c: 0, t: 0, q: 'Nilai sin 30 deg adalah ...', dr: '1', ans: '1/2', badge: 'Salah Rumus', x: 'sin 30 deg = sisi depan / miring = 1/2.' },
        { c: 1, t: 0, q: 'cos(0 deg) + sin(90 deg) = ...', dr: '1', ans: '2', badge: 'Salah Hitung Akhir', x: 'cos 0 = 1 dan sin 90 = 1.' }
      ],
      bartle: {
        stars: { c0_t0: 3, c0_t1: 2 },
        archetype: 'trigonist',
        streak: { days: 4, graceUsed: 0 },
        questsDone: {},
        titles: { owned: ['Pelajar Rasio Sudut', 'Penembak Sinus'], active: 'Penembak Sinus' },
        skills: { sinus: 2, cosinus: 1, tangen: 0 },
        affinity: {
          p0: { xp: 90, level: 4 }, p1: { xp: 45, level: 2 }, p2: { xp: 20, level: 1 },
          p3: { xp: 10, level: 1 }, p4: { xp: 0, level: 1 }
        },
        rematchWins: { g1: 2, g2: 1 },
        owned: [{ uid: 'r1', id: 'time_potion', name: 'Ramuan Waktu', slot: 'consumable', qty: 2 }],
        equipment: { head: { name: 'Topi Sudut' }, body: null, accessory: null }
      }
    };
    window.ACH_LIST = window.ACH_LIST || [
      { id: 'first_clear', name: 'Langkah Pertama', desc: 'Menangkan Dungeon Tier 1', mcoin: 5 },
      { id: 'puzzle_1', name: 'Murid Cendekiawan', desc: 'Selesaikan teka-teki', mcoin: 5 },
      { id: 'tree_1', name: 'Penyuluh Akar', desc: 'Pulihkan Pohon Lembah', mcoin: 10 },
      { id: 'perf_acc', name: 'Akurasi Sempurna', desc: '100% tepat di dungeon', mcoin: 10 },
      { id: 'collector', name: 'Kolektor Artefak', desc: 'Temukan 3 artefak', mcoin: 8 },
      { id: 'speed_runner', name: 'Kilat Rasio', desc: 'Clear di bawah 60s', mcoin: 12 },
      { id: 'master_cos', name: 'Master Kosinus', desc: 'Kuasai Ngarai Identitas', mcoin: 15 }
    ];
    window.getFlag = () => true;
    window.save = () => {};
    window.saveSettings = () => {};
    window.logEvent = () => {};
    window.Sfx = window.Sfx || {
      _on: true, _vol: 0.8,
      isEnabled() { return this._on; },
      toggle() { this._on = !this._on; },
      getVolume() { return this._vol; },
      setVolume(v) { this._vol = v; },
      play() {}
    };
    window.MathgicAudio = window.MathgicAudio || {
      _on: true, _vol: 0.45,
      getBgmInfo() { return { enabled: this._on, volume: this._vol, trackTitle: 'Lore', credit: 'Music by Nihilore — CC BY 4.0' }; },
      toggleBgm() { this._on = !this._on; },
      setBgmVolume(v) { this._vol = v; },
      setBgmTrack() {}, playWind() {}, playWaterDrop() {}, playBladeClank() {}
    };
    window.pn = (html) => {
      const pauseOpen = typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen();
      if (pauseOpen && MainMenu.isInlineViewOpen && MainMenu.isInlineViewOpen() && MainMenu.updateInlineHtml) {
        MainMenu.updateInlineHtml(html);
        return;
      }
      const p = document.getElementById('pn');
      if (p) {
        p.innerHTML = html;
        p.style.display = 'block';
        if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
          UILayoutConfig.applyElements(p);
        }
      }
    };
    window.cl = (cb) => {
      const p = document.getElementById('pn');
      if (p) { p.style.display = 'none'; p.innerHTML = ''; }
      if (typeof cb === 'function') cb();
    };
    window.bk = () => window.cl();
    window.toast = (msg) => {
      const t = document.getElementById('tst');
      if (t) {
        t.textContent = msg;
        t.style.display = 'block';
        if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
          UILayoutConfig.applyElements(document.getElementById('st'));
        }
      }
    };
  }

  function create(opts) {
    const stageEl = document.getElementById('st');
    const stageFrame = document.getElementById('stage-frame');
    const viewBar = document.getElementById('view-bar');
    const presetBar = document.getElementById('preset-bar');
    const bodyEl = document.getElementById('panel-body');
    const toastEl = document.getElementById('toast');
    const readoutEl = document.getElementById('stage-readout');

    const rootConfig = opts.config || {};
    const defaults = clone(opts.defaults || rootConfig);
    const views = opts.views || [];
    const moduleKeys = opts.moduleKeys || 'all';
    const rawGroups = Array.isArray(opts.groupControls) ? opts.groupControls : [];

    let curView = views[0] ? views[0].id : null;
    let curPreset = STAGE_PRESETS.find(p => p.id === (opts.defaultPreset || '1024x576')) || STAGE_PRESETS[0];
    let pickMode = true;
    let selectedKey = null;
    let searchQuery = '';
    let selectedOnly = false;
    let activeExportScope = 'element';
    let visibleElements = [];
    const expandedKeys = new Set();
    let groupExpanded = false;

    const undoStack = [];
    const redoStack = [];

    // Ensure highlight overlay inside stage-frame
    let hlEl = document.getElementById('dbg-el-highlight');
    if (!hlEl && stageFrame) {
      hlEl = document.createElement('div');
      hlEl.id = 'dbg-el-highlight';
      hlEl.innerHTML = '<span class="dbg-hl-label"></span>';
      stageFrame.appendChild(hlEl);
    }
    const hlLabel = hlEl ? hlEl.querySelector('.dbg-hl-label') : null;

    // Ensure right-panel toolbar exists above #panel-body
    let toolbarEl = document.getElementById('dbg-toolbar');
    if (!toolbarEl && bodyEl && bodyEl.parentNode) {
      toolbarEl = document.createElement('div');
      toolbarEl.id = 'dbg-toolbar';
      toolbarEl.className = 'dbg-toolbar';
      toolbarEl.innerHTML = `
        <button class="dbg-btn active" id="btn-pick-mode" title="Click elements inside preview to select them">Pick Element: ON</button>
        <input class="dbg-search" id="dbg-el-search" type="search" placeholder="Filter visible elements...">
        <button class="dbg-btn" id="btn-selected-only" title="Show only selected element controls">Selected Only</button>
        <span class="dbg-pill" id="dbg-el-count">0 elements</span>
      `;
      bodyEl.parentNode.insertBefore(toolbarEl, bodyEl);
    }
    const pickBtn = document.getElementById('btn-pick-mode');
    const searchInput = document.getElementById('dbg-el-search');
    const selectedOnlyBtn = document.getElementById('btn-selected-only');
    const countPill = document.getElementById('dbg-el-count');

    // Ensure explicit export box exists in right card
    let exportBox = document.getElementById('dbg-export-box');
    if (!exportBox && bodyEl && bodyEl.parentNode) {
      exportBox = document.createElement('div');
      exportBox.id = 'dbg-export-box';
      exportBox.className = 'dbg-export-box';
      bodyEl.parentNode.appendChild(exportBox);
    }
    if (exportBox) {
      exportBox.innerHTML = `
        <div class="dbg-export-head">
          <span id="dbg-export-target">Paste Target: --</span>
          <span class="dbg-pill" id="dbg-export-scope-pill">Scope: element</span>
        </div>
        <div class="dbg-export-btns">
          <button class="dbg-btn accent" id="btn-copy-el">Copy This Element</button>
          <button class="dbg-btn accent" id="btn-copy-scene">Copy This Scene</button>
          <button class="dbg-btn accent" id="btn-copy-module">Copy Whole Module</button>
          <button class="dbg-btn accent" id="btn-copy-diff">Copy Changed Values Only (diff - 0 changes)</button>
          <button class="dbg-btn" id="btn-download-json">Download .json</button>
        </div>
        <textarea id="dbg-export-preview" readonly spellcheck="false" aria-label="Live CONFIG Export Preview"></textarea>
      `;
    }

    function flashToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      clearTimeout(flashToast._t);
      flashToast._t = setTimeout(() => { toastEl.textContent = ''; }, 2600);
    }

    function fitStage() {
      if (!stageFrame || !stageEl) return;
      const fw = stageFrame.clientWidth || 720;
      const s = fw / curPreset.w;
      stageEl.style.width = `${curPreset.w}px`;
      stageEl.style.height = `${curPreset.h}px`;
      stageEl.style.transform = `scale(${s.toFixed(4)})`;
      stageEl.style.setProperty('--dbg-vh', `${curPreset.h}px`);
      const modalCfg = (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.CONFIG) ? UILayoutConfig.CONFIG.modal : null;
      if (modalCfg) {
        stageEl.querySelectorAll('.ui-fixed-panel').forEach(p => {
          if (!p.closest('.mm-inline-host')) {
            p.style.maxWidth = `${modalCfg.maxWidthPx}px`;
            p.style.height = `min(${modalCfg.heightPx}px, ${(curPreset.h * (modalCfg.maxHeightVh / 100) - 24).toFixed(1)}px)`;
          }
        });
      }
      if (readoutEl) {
        readoutEl.textContent = `Stage: ${curPreset.w}x${curPreset.h} | Fit: ${s.toFixed(2)}x`;
      }
    }

    function filterOpts() {
      return (moduleKeys && moduleKeys !== 'all') ? { moduleKeys } : {};
    }

    function findElementNodes(meta) {
      if (!stageEl || !meta) return [];
      const attr = `[data-ui-el="${meta.moduleKey}.${meta.id}"]`;
      let nodes = Array.from(stageEl.querySelectorAll(attr));
      if (!nodes.length && meta.selector) {
        try {
          nodes = Array.from(stageEl.querySelectorAll(meta.selector));
          nodes.forEach(n => {
            if (n && !n.getAttribute('data-ui-el')) n.setAttribute('data-ui-el', `${meta.moduleKey}.${meta.id}`);
          });
        } catch (_) {}
      }
      return nodes;
    }

    function isNodeVisibleInStage(node, cfg) {
      if (!node) return false;
      if (cfg && cfg.visible === false) return true;
      const cs = getComputedStyle(node);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      let p = node.parentElement;
      while (p && p !== stageEl) {
        const pcs = getComputedStyle(p);
        if (!pcs || pcs.display === 'none' || pcs.visibility === 'hidden' || parseFloat(pcs.opacity) === 0) return false;
        p = p.parentElement;
      }
      const r = node.getBoundingClientRect();
      if (r.width > 0.5 && r.height > 0.5) return true;
      if (typeof SVGElement !== 'undefined' && node instanceof SVGElement && node.getBBox) {
        try {
          const bb = node.getBBox();
          return bb.width > 0 && bb.height > 0;
        } catch (_) {}
      }
      return false;
    }

    function computeVisibleElements() {
      if (typeof UILayoutConfig === 'undefined' || !UILayoutConfig.getElementsForScene) return [];
      const candidates = UILayoutConfig.getElementsForScene(curView, moduleKeys === 'all' ? undefined : moduleKeys);
      return candidates.filter(meta => {
        const modCfg = UILayoutConfig.CONFIG.ELEMENTS[meta.moduleKey];
        const cfg = modCfg ? modCfg[meta.id] : null;
        const nodes = findElementNodes(meta);
        if (!nodes.length) return false;
        return nodes.some(n => isNodeVisibleInStage(n, cfg));
      });
    }

    function resolveSelectedMeta() {
      if (selectedKey) {
        const found = visibleElements.find(m => `${m.moduleKey}.${m.id}` === selectedKey);
        if (found) return found;
      }
      return visibleElements[0] || null;
    }

    function getActiveGroupControls() {
      return rawGroups.filter(g => !g.scenes || g.scenes === '*' || g.scenes.includes(curView));
    }

    function highlightElement(modKey, elId) {
      if (!hlEl || !stageFrame) return;
      if (!modKey || !elId) {
        hlEl.style.display = 'none';
        return;
      }
      const meta = UILayoutConfig.getElementMeta ? UILayoutConfig.getElementMeta(modKey, elId) : null;
      const nodes = findElementNodes(meta || { moduleKey: modKey, id: elId });
      const node = nodes.find(n => {
        const r = n.getBoundingClientRect();
        return r.width > 0.5 && r.height > 0.5;
      }) || nodes[0];
      if (!node) {
        hlEl.style.display = 'none';
        return;
      }
      const nr = node.getBoundingClientRect();
      const fr = stageFrame.getBoundingClientRect();
      if (nr.width < 0.5 || nr.height < 0.5) {
        hlEl.style.display = 'none';
        return;
      }
      const left = nr.left - fr.left;
      const top = nr.top - fr.top;
      hlEl.style.left = `${left.toFixed(1)}px`;
      hlEl.style.top = `${top.toFixed(1)}px`;
      hlEl.style.width = `${Math.max(4, nr.width).toFixed(1)}px`;
      hlEl.style.height = `${Math.max(4, nr.height).toFixed(1)}px`;
      if (hlLabel) {
        hlLabel.textContent = `${meta ? meta.label : elId} (${modKey}.${elId})`;
        hlLabel.style.top = top < 22 ? '2px' : '-20px';
      }
      hlEl.style.display = 'block';
    }

    function applyElementOverridesOnly() {
      if (typeof UILayoutConfig !== 'undefined') {
        if (UILayoutConfig.applyElements) UILayoutConfig.applyElements(stageEl, filterOpts());
      }
      fitStage();
      if (selectedKey && hlEl && hlEl.style.display === 'block') {
        const [mk, ei] = selectedKey.split('.');
        highlightElement(mk, ei);
      }
    }

    function applyGroupAndScene() {
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.apply) {
        UILayoutConfig.apply();
      }
      if (typeof opts.onApply === 'function') opts.onApply(curView);
      applyElementOverridesOnly();
    }

    function countElementModifications(modKey, elId) {
      const cfg = UILayoutConfig.CONFIG.ELEMENTS[modKey] && UILayoutConfig.CONFIG.ELEMENTS[modKey][elId];
      const def = UILayoutConfig.getElementDefaults ? UILayoutConfig.getElementDefaults(modKey, elId) : null;
      if (!cfg || !def) return 0;
      let count = 0;
      Object.keys(def).forEach(k => {
        if (!isSameVal(cfg[k], def[k])) count++;
      });
      return count;
    }

    function recordEdit(entry) {
      const now = Date.now();
      const top = undoStack[undoStack.length - 1];
      if (top && top.kind === entry.kind && top.key === entry.key && now - top.time < HISTORY_CONFIG.mergeWindowMs) {
        top.after = clone(entry.after);
        top.time = now;
      } else {
        undoStack.push(Object.assign({ time: now }, entry));
        if (undoStack.length > HISTORY_CONFIG.maxEntries) undoStack.shift();
      }
      redoStack.length = 0;
    }

    function undo() {
      const e = undoStack.pop();
      if (!e) { flashToast('Nothing to undo'); return; }
      if (e.kind === 'element') {
        const cfg = UILayoutConfig.CONFIG.ELEMENTS[e.moduleKey] && UILayoutConfig.CONFIG.ELEMENTS[e.moduleKey][e.elementId];
        if (cfg) cfg[e.prop] = clone(e.before);
        selectedKey = `${e.moduleKey}.${e.elementId}`;
        expandedKeys.add(selectedKey);
        applyElementOverridesOnly();
      } else {
        setByPath(rootConfig, e.path, clone(e.before));
        applyGroupAndScene();
        visibleElements = computeVisibleElements();
      }
      redoStack.push(e);
      renderInspector();
      updateExportBox();
      flashToast(`Undo: ${e.key}`);
    }

    function redo() {
      const e = redoStack.pop();
      if (!e) { flashToast('Nothing to redo'); return; }
      if (e.kind === 'element') {
        const cfg = UILayoutConfig.CONFIG.ELEMENTS[e.moduleKey] && UILayoutConfig.CONFIG.ELEMENTS[e.moduleKey][e.elementId];
        if (cfg) cfg[e.prop] = clone(e.after);
        selectedKey = `${e.moduleKey}.${e.elementId}`;
        expandedKeys.add(selectedKey);
        applyElementOverridesOnly();
      } else {
        setByPath(rootConfig, e.path, clone(e.after));
        applyGroupAndScene();
        visibleElements = computeVisibleElements();
      }
      e.time = 0;
      undoStack.push(e);
      renderInspector();
      updateExportBox();
      flashToast(`Redo: ${e.key}`);
    }

    function updateExportBox() {
      if (!exportBox || typeof UILayoutConfig === 'undefined' || !UILayoutConfig.buildExportBlock) return;
      const selMeta = resolveSelectedMeta();
      const modKey = selMeta ? selMeta.moduleKey : ((Array.isArray(moduleKeys) && moduleKeys[0]) || 'mainMenu');
      const elId = selMeta ? selMeta.id : null;
      const sceneObj = views.find(v => v.id === curView);
      const sceneLabel = sceneObj ? sceneObj.label : (curView || 'scene');

      const elCount = modKey && UILayoutConfig.CONFIG.ELEMENTS[modKey]
        ? Object.keys(UILayoutConfig.CONFIG.ELEMENTS[modKey]).length : 0;
      const { changeCount } = UILayoutConfig.getChangedEntries
        ? UILayoutConfig.getChangedEntries(moduleKeys === 'all' ? null : moduleKeys, null)
        : { changeCount: 0 };

      const modInfo = UILayoutConfig.getModuleInfo ? UILayoutConfig.getModuleInfo(modKey) : null;
      const modShortTarget = modInfo ? `${modInfo.label}` : modKey;

      const btnEl = document.getElementById('btn-copy-el');
      const btnScene = document.getElementById('btn-copy-scene');
      const btnMod = document.getElementById('btn-copy-module');
      const btnDiff = document.getElementById('btn-copy-diff');

      if (btnEl) btnEl.textContent = `Copy This Element (${selMeta ? selMeta.label : 'None'})`;
      if (btnScene) btnScene.textContent = `Copy This Scene (${sceneLabel} - ${visibleElements.length} elements)`;
      if (btnMod) btnMod.textContent = `Copy Whole Module (${modShortTarget} - ${elCount} elements)`;
      if (btnDiff) btnDiff.textContent = `Copy Changed Values Only (diff - ${changeCount} changes)`;

      const block = UILayoutConfig.buildExportBlock(activeExportScope, {
        moduleKey: modKey,
        moduleKeys: moduleKeys === 'all' ? null : moduleKeys,
        forceAllModules: moduleKeys === 'all',
        elementId: elId,
        sceneId: curView,
        sceneLabel,
        sceneElements: visibleElements
      });

      const targetEl = document.getElementById('dbg-export-target');
      const scopePill = document.getElementById('dbg-export-scope-pill');
      const previewTa = document.getElementById('dbg-export-preview');
      if (targetEl) targetEl.textContent = `Target: ${block.pasteFile} -> ${block.pasteTarget}`;
      if (scopePill) scopePill.textContent = `Scope: ${activeExportScope}`;
      if (previewTa) previewTa.value = block.text;
    }

    async function copyExportScope(scope) {
      activeExportScope = scope;
      updateExportBox();
      const selMeta = resolveSelectedMeta();
      const modKey = selMeta ? selMeta.moduleKey : ((Array.isArray(moduleKeys) && moduleKeys[0]) || 'mainMenu');
      const elId = selMeta ? selMeta.id : null;
      const sceneObj = views.find(v => v.id === curView);
      const sceneLabel = sceneObj ? sceneObj.label : (curView || 'scene');

      const block = UILayoutConfig.buildExportBlock(scope, {
        moduleKey: modKey,
        moduleKeys: moduleKeys === 'all' ? null : moduleKeys,
        forceAllModules: moduleKeys === 'all',
        elementId: elId,
        sceneId: curView,
        sceneLabel,
        sceneElements: visibleElements
      });

      const previewTa = document.getElementById('dbg-export-preview');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(block.text);
          flashToast(`Copied ${block.keyCount} keys -> paste into ${block.pasteFile} ${block.pasteTarget}`);
          return;
        }
        throw new Error('Clipboard API unavailable');
      } catch (_) {
        if (previewTa) {
          previewTa.focus();
          previewTa.select();
        }
        flashToast(`Clipboard blocked on file:// — select preview above and press Ctrl+C (paste into ${block.pasteFile})`);
      }
    }

    function downloadExportJson() {
      const selMeta = resolveSelectedMeta();
      const modKey = selMeta ? selMeta.moduleKey : ((Array.isArray(moduleKeys) && moduleKeys[0]) || 'mainMenu');
      const sceneObj = views.find(v => v.id === curView);
      const block = UILayoutConfig.buildExportBlock(activeExportScope, {
        moduleKey: modKey,
        moduleKeys: moduleKeys === 'all' ? null : moduleKeys,
        forceAllModules: moduleKeys === 'all',
        elementId: selMeta ? selMeta.id : null,
        sceneId: curView,
        sceneLabel: sceneObj ? sceneObj.label : curView,
        sceneElements: visibleElements
      });
      const blob = new Blob([block.jsonText || block.text], { type: 'application/json;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `mathgic_${modKey}_${curView || 'ui'}_${activeExportScope}.json`;
      a.click();
      flashToast(`Downloaded JSON (${block.keyCount} keys -> ${block.pasteFile})`);
    }

    function bindRowHighlight(el, modKey, elId) {
      if (!modKey || !elId) return;
      el.addEventListener('mouseenter', () => highlightElement(modKey, elId));
      el.addEventListener('focusin', () => {
        selectedKey = `${modKey}.${elId}`;
        highlightElement(modKey, elId);
      });
      el.addEventListener('mouseleave', () => {
        if (selectedKey === `${modKey}.${elId}`) return;
        const [mk, ei] = selectedKey ? selectedKey.split('.') : [];
        highlightElement(mk, ei);
      });
    }

    function updateCardModBadge(card, modKey, elId) {
      if (!card) return;
      const cnt = countElementModifications(modKey, elId);
      card.classList.toggle('is-modified', cnt > 0);
      const badge = card.querySelector('.dbg-el-mod-badge');
      if (badge) {
        badge.style.display = cnt > 0 ? 'inline-block' : 'none';
        badge.textContent = `${cnt} mod`;
      }
    }

    function buildElementNumericRow(card, meta, prop, cfg, def) {
      const spec = PROP_SPECS[prop] || { label: prop, min: -200, max: 200, step: 1, unit: '' };
      const stepVal = spec.step || 1;
      const decs = Number.isInteger(stepVal) ? 0 : (String(stepVal).split('.')[1]?.length || 2);
      const fmtNum = v => Number.isInteger(stepVal) ? String(Math.round(Number(v))) : Number(v).toFixed(decs);

      const row = document.createElement('div');
      row.className = 'dbg-param';
      row.dataset.prop = prop;

      const dot = document.createElement('span');
      dot.className = `dbg-mod-dot${!isSameVal(cfg[prop], def[prop]) ? ' is-modified' : ''}`;
      dot.title = 'Modified from default';

      const lb = document.createElement('label');
      lb.textContent = spec.label;
      lb.title = `${meta.moduleKey}.${meta.id}.${prop}`;

      const rng = document.createElement('input');
      rng.type = 'range';
      rng.min = spec.min;
      rng.max = spec.max;
      rng.step = stepVal;
      rng.value = cfg[prop];

      const num = document.createElement('input');
      num.type = 'number';
      num.min = spec.min;
      num.max = spec.max;
      num.step = stepVal;
      num.value = fmtNum(cfg[prop]);
      num.dataset.elProp = `${meta.moduleKey}.${meta.id}.${prop}`;

      const unit = document.createElement('span');
      unit.className = 'dbg-unit';
      unit.textContent = spec.unit;

      const rst = document.createElement('button');
      rst.type = 'button';
      rst.className = 'dbg-row-reset';
      rst.title = `Reset ${spec.label} to ${def[prop]}`;
      rst.textContent = '\u21BA';

      const delta = document.createElement('div');
      delta.className = 'dbg-drag-delta';
      delta.style.display = 'none';

      let dragStart = null;
      let deltaTimer = null;

      function syncModifiedUI() {
        dot.classList.toggle('is-modified', !isSameVal(cfg[prop], def[prop]));
        updateCardModBadge(card, meta.moduleKey, meta.id);
        updateExportBox();
      }

      function showDelta(fromV, toV) {
        delta.textContent = `${fmtNum(fromV)}${spec.unit} \u2192 ${fmtNum(toV)}${spec.unit}`;
        delta.style.display = 'block';
        clearTimeout(deltaTimer);
        deltaTimer = setTimeout(() => { delta.style.display = 'none'; }, 900);
      }

      rng.addEventListener('pointerdown', () => { dragStart = Number(cfg[prop]); });

      rng.oninput = () => {
        const prev = dragStart !== null ? dragStart : Number(cfg[prop]);
        const v = Number(rng.value);
        num.value = fmtNum(v);
        recordEdit({
          kind: 'element',
          key: `${meta.moduleKey}.${meta.id}.${prop}`,
          moduleKey: meta.moduleKey,
          elementId: meta.id,
          prop,
          before: Number(cfg[prop]),
          after: v
        });
        cfg[prop] = v;
        applyElementOverridesOnly();
        syncModifiedUI();
        showDelta(prev, v);
      };

      rng.addEventListener('change', () => { dragStart = null; });

      num.oninput = () => {
        if (num.value === '' || num.value === '-' || num.value === '.') return;
        const v = Number(num.value);
        if (!Number.isFinite(v)) return;
        const prev = Number(cfg[prop]);
        rng.value = Math.max(spec.min, Math.min(spec.max, v));
        recordEdit({
          kind: 'element',
          key: `${meta.moduleKey}.${meta.id}.${prop}`,
          moduleKey: meta.moduleKey,
          elementId: meta.id,
          prop,
          before: prev,
          after: v
        });
        cfg[prop] = v;
        applyElementOverridesOnly();
        syncModifiedUI();
        showDelta(prev, v);
      };

      num.onblur = () => {
        const v = Number(num.value);
        if (!Number.isFinite(v)) num.value = fmtNum(cfg[prop]);
      };

      rst.onclick = () => {
        const prev = cfg[prop];
        const dv = def[prop];
        if (isSameVal(prev, dv)) return;
        recordEdit({
          kind: 'element',
          key: `${meta.moduleKey}.${meta.id}.${prop}`,
          moduleKey: meta.moduleKey,
          elementId: meta.id,
          prop,
          before: prev,
          after: dv
        });
        cfg[prop] = clone(dv);
        rng.value = dv;
        num.value = fmtNum(dv);
        applyElementOverridesOnly();
        syncModifiedUI();
      };

      bindRowHighlight(row, meta.moduleKey, meta.id);
      row.append(dot, lb, rng, num, unit, rst, delta);
      return row;
    }

    function buildAnchorRow(card, meta, cfg, def) {
      const anchors = (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.ANCHORS)
        ? UILayoutConfig.ANCHORS
        : ['top-left', 'top-center', 'top-right', 'center-left', 'center', 'center-right', 'bottom-left', 'bottom-center', 'bottom-right'];
      const row = document.createElement('div');
      row.className = 'dbg-param dbg-param--select';
      const dot = document.createElement('span');
      dot.className = `dbg-mod-dot${cfg.anchor !== def.anchor ? ' is-modified' : ''}`;
      const lb = document.createElement('label');
      lb.textContent = 'Anchor';
      const sel = document.createElement('select');
      anchors.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        if (a === cfg.anchor) opt.selected = true;
        sel.appendChild(opt);
      });
      const rst = document.createElement('button');
      rst.type = 'button';
      rst.className = 'dbg-row-reset';
      rst.textContent = '\u21BA';
      rst.title = `Reset anchor to ${def.anchor}`;

      const updateAnchor = val => {
        if (val === cfg.anchor) return;
        recordEdit({
          kind: 'element',
          key: `${meta.moduleKey}.${meta.id}.anchor`,
          moduleKey: meta.moduleKey,
          elementId: meta.id,
          prop: 'anchor',
          before: cfg.anchor,
          after: val
        });
        cfg.anchor = val;
        sel.value = val;
        dot.classList.toggle('is-modified', cfg.anchor !== def.anchor);
        applyElementOverridesOnly();
        updateCardModBadge(card, meta.moduleKey, meta.id);
        updateExportBox();
      };
      sel.onchange = () => updateAnchor(sel.value);
      rst.onclick = () => updateAnchor(def.anchor);
      bindRowHighlight(row, meta.moduleKey, meta.id);
      row.append(dot, lb, sel, rst);
      return row;
    }

    function buildVisibleRow(card, meta, cfg, def) {
      const row = document.createElement('div');
      row.className = 'dbg-param dbg-param--toggle';
      const dot = document.createElement('span');
      dot.className = `dbg-mod-dot${cfg.visible !== def.visible ? ' is-modified' : ''}`;
      const lb = document.createElement('label');
      lb.textContent = 'Visible';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = cfg.visible !== false;
      const stateTxt = document.createElement('span');
      stateTxt.className = 'dbg-unit';
      stateTxt.textContent = chk.checked ? 'Shown' : 'Hidden';
      const rst = document.createElement('button');
      rst.type = 'button';
      rst.className = 'dbg-row-reset';
      rst.textContent = '\u21BA';

      const setVis = val => {
        const b = Boolean(val);
        if (b === Boolean(cfg.visible !== false)) return;
        recordEdit({
          kind: 'element',
          key: `${meta.moduleKey}.${meta.id}.visible`,
          moduleKey: meta.moduleKey,
          elementId: meta.id,
          prop: 'visible',
          before: cfg.visible !== false,
          after: b
        });
        cfg.visible = b;
        chk.checked = b;
        stateTxt.textContent = b ? 'Shown' : 'Hidden';
        dot.classList.toggle('is-modified', cfg.visible !== def.visible);
        applyElementOverridesOnly();
        updateCardModBadge(card, meta.moduleKey, meta.id);
        updateExportBox();
      };
      chk.onchange = () => setVis(chk.checked);
      rst.onclick = () => setVis(def.visible !== false);
      bindRowHighlight(row, meta.moduleKey, meta.id);
      row.append(dot, lb, chk, stateTxt, rst);
      return row;
    }

    function buildGroupFieldRow(card, field) {
      const unitStr = inferGroupUnit(field);
      const stepVal = field.step != null ? field.step : 1;
      const decs = Number.isInteger(stepVal) ? 0 : (String(stepVal).split('.')[1]?.length || 2);
      const fmtNum = v => Number.isInteger(stepVal) ? String(Math.round(Number(v))) : Number(v).toFixed(decs);
      const curVal = getByPath(rootConfig, field.path);
      const defVal = getByPath(defaults, field.path);

      const row = document.createElement('div');
      row.className = 'dbg-param';
      const dot = document.createElement('span');
      dot.className = `dbg-mod-dot${defVal !== undefined && !isSameVal(curVal, defVal) ? ' is-modified' : ''}`;
      const lb = document.createElement('label');
      lb.textContent = field.label;
      lb.title = field.path;

      const rng = document.createElement('input');
      rng.type = 'range';
      rng.min = field.min;
      rng.max = field.max;
      rng.step = stepVal;
      rng.value = curVal;

      const num = document.createElement('input');
      num.type = 'number';
      num.min = field.min;
      num.max = field.max;
      num.step = stepVal;
      num.value = fmtNum(curVal);
      num.dataset.path = field.path;

      const unit = document.createElement('span');
      unit.className = 'dbg-unit';
      unit.textContent = unitStr;

      const rst = document.createElement('button');
      rst.type = 'button';
      rst.className = 'dbg-row-reset';
      rst.textContent = '\u21BA';

      const delta = document.createElement('div');
      delta.className = 'dbg-drag-delta';
      delta.style.display = 'none';
      let dragStart = null;
      let deltaTimer = null;

      function applyGroupVal(v) {
        const before = getByPath(rootConfig, field.path);
        recordEdit({ kind: 'group', key: field.path, path: field.path, before: clone(before), after: v });
        setByPath(rootConfig, field.path, v);
        dot.classList.toggle('is-modified', defVal !== undefined && !isSameVal(v, defVal));
        applyGroupAndScene();
        updateExportBox();
        const showFrom = dragStart !== null ? dragStart : before;
        delta.textContent = `${fmtNum(showFrom)}${unitStr} \u2192 ${fmtNum(v)}${unitStr}`;
        delta.style.display = 'block';
        clearTimeout(deltaTimer);
        deltaTimer = setTimeout(() => { delta.style.display = 'none'; }, 900);
      }

      rng.addEventListener('pointerdown', () => { dragStart = Number(getByPath(rootConfig, field.path)); });
      rng.oninput = () => { const v = Number(rng.value); num.value = fmtNum(v); applyGroupVal(v); };
      rng.addEventListener('change', () => { dragStart = null; });
      num.oninput = () => {
        if (num.value === '' || num.value === '-' || num.value === '.') return;
        const v = Number(num.value);
        if (!Number.isFinite(v)) return;
        rng.value = Math.max(field.min, Math.min(field.max, v));
        applyGroupVal(v);
      };
      num.onblur = () => {
        const v = Number(num.value);
        if (!Number.isFinite(v)) num.value = fmtNum(getByPath(rootConfig, field.path));
      };
      rst.onclick = () => {
        if (defVal === undefined) return;
        rng.value = defVal;
        num.value = fmtNum(defVal);
        applyGroupVal(clone(defVal));
      };

      row.append(dot, lb, rng, num, unit, rst, delta);
      return row;
    }

    function applyFilterVisibility() {
      if (!bodyEl) return;
      const q = searchQuery.trim().toLowerCase();
      bodyEl.querySelectorAll('.dbg-el-card').forEach(card => {
        const key = card.dataset.elKey || '';
        const text = (card.dataset.searchText || '').toLowerCase();
        const matchQ = !q || text.includes(q);
        const matchSel = !selectedOnly || key === selectedKey;
        card.style.display = (matchQ && matchSel) ? '' : 'none';
      });
    }

    function renderInspector() {
      if (!bodyEl) return;
      bodyEl.innerHTML = '';

      if (visibleElements.length) {
        const firstKey = `${visibleElements[0].moduleKey}.${visibleElements[0].id}`;
        if (!selectedKey || !visibleElements.some(m => `${m.moduleKey}.${m.id}` === selectedKey)) {
          selectedKey = firstKey;
        }
        if (expandedKeys.size === 0 || !visibleElements.some(m => expandedKeys.has(`${m.moduleKey}.${m.id}`))) {
          expandedKeys.add(selectedKey);
        }
      }

      if (countPill) {
        countPill.textContent = `${visibleElements.length} elements`;
      }

      visibleElements.forEach(meta => {
        const fullKey = `${meta.moduleKey}.${meta.id}`;
        const modCfg = UILayoutConfig.CONFIG.ELEMENTS[meta.moduleKey];
        const cfg = modCfg ? modCfg[meta.id] : null;
        const def = UILayoutConfig.getElementDefaults ? UILayoutConfig.getElementDefaults(meta.moduleKey, meta.id) : null;
        if (!cfg || !def) return;

        const isSel = fullKey === selectedKey;
        const isOpen = expandedKeys.has(fullKey);
        const modCount = countElementModifications(meta.moduleKey, meta.id);

        const card = document.createElement('div');
        card.className = `dbg-el-card${isSel ? ' selected' : ''}${modCount > 0 ? ' is-modified' : ''}`;
        card.dataset.elKey = fullKey;
        card.dataset.searchText = `${meta.label} ${meta.moduleKey} ${meta.id}`;

        const head = document.createElement('div');
        head.className = 'dbg-el-head';
        head.innerHTML = `
          <span class="dbg-el-chev">${isOpen ? '\u25BE' : '\u25B8'}</span>
          <span class="dbg-el-title" title="${meta.label}">${meta.label}</span>
          <span class="dbg-el-id">${fullKey}</span>
          <span class="dbg-el-mod-badge" style="display:${modCount > 0 ? 'inline-block' : 'none'}">${modCount} mod</span>
          <button type="button" class="dbg-el-reset" title="Reset this element">\u21BA</button>
        `;

        const elResetBtn = head.querySelector('.dbg-el-reset');
        elResetBtn.onclick = ev => {
          ev.stopPropagation();
          Object.keys(def).forEach(k => { cfg[k] = clone(def[k]); });
          applyElementOverridesOnly();
          renderInspector();
          updateExportBox();
          flashToast(`Reset ${meta.label}`);
        };

        head.onclick = () => {
          selectedKey = fullKey;
          if (expandedKeys.has(fullKey)) expandedKeys.delete(fullKey);
          else expandedKeys.add(fullKey);
          renderInspector();
          highlightElement(meta.moduleKey, meta.id);
          updateExportBox();
        };

        bindRowHighlight(head, meta.moduleKey, meta.id);
        card.appendChild(head);

        if (isOpen) {
          const elBody = document.createElement('div');
          elBody.className = 'dbg-el-body';
          PROP_ORDER.forEach(prop => {
            if (!(prop in def)) return;
            if (prop === 'anchor') elBody.appendChild(buildAnchorRow(card, meta, cfg, def));
            else if (prop === 'visible') elBody.appendChild(buildVisibleRow(card, meta, cfg, def));
            else elBody.appendChild(buildElementNumericRow(card, meta, prop, cfg, def));
          });
          card.appendChild(elBody);
        }

        bodyEl.appendChild(card);
      });

      const activeGroups = getActiveGroupControls();
      if (activeGroups.length) {
        const gCard = document.createElement('div');
        gCard.className = 'dbg-el-card';
        const gHead = document.createElement('div');
        gHead.className = 'dbg-el-head';
        gHead.innerHTML = `
          <span class="dbg-el-chev">${groupExpanded ? '\u25BE' : '\u25B8'}</span>
          <span class="dbg-el-title">Scene Master Multipliers (group \u00d7 element)</span>
          <span class="dbg-el-id">${activeGroups.length} groups</span>
        `;
        gHead.onclick = () => {
          groupExpanded = !groupExpanded;
          renderInspector();
        };
        gCard.appendChild(gHead);
        if (groupExpanded) {
          const gBody = document.createElement('div');
          gBody.className = 'dbg-el-body';
          activeGroups.forEach(g => {
            const title = document.createElement('div');
            title.className = 'dbg-grp-title';
            title.style.marginTop = '6px';
            title.textContent = g.title;
            gBody.appendChild(title);
            (g.fields || []).forEach(f => gBody.appendChild(buildGroupFieldRow(gCard, f)));
          });
          gCard.appendChild(gBody);
        }
        bodyEl.appendChild(gCard);
      }

      applyFilterVisibility();
    }

    function selectView(viewId) {
      curView = viewId;
      if (viewBar) {
        Array.from(viewBar.children).forEach((btn, i) => {
          btn.className = `dbg-btn${views[i] && views[i].id === curView ? ' active' : ''}`;
        });
      }
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.apply) {
        UILayoutConfig.apply();
      }
      if (typeof opts.onViewChange === 'function') opts.onViewChange(curView);
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
        UILayoutConfig.applyElements(stageEl, filterOpts());
      }
      fitStage();
      visibleElements = computeVisibleElements();
      selectedKey = visibleElements[0] ? `${visibleElements[0].moduleKey}.${visibleElements[0].id}` : null;
      expandedKeys.clear();
      if (selectedKey) expandedKeys.add(selectedKey);
      highlightElement(null, null);
      renderInspector();
      updateExportBox();
    }

    function buildBars() {
      if (presetBar) {
        presetBar.innerHTML = '';
        STAGE_PRESETS.forEach(p => {
          const b = document.createElement('button');
          b.className = `dbg-btn${p.id === curPreset.id ? ' active' : ''}`;
          b.textContent = p.label;
          b.onclick = () => {
            curPreset = p;
            Array.from(presetBar.children).forEach((x, i) => {
              x.className = `dbg-btn${STAGE_PRESETS[i].id === curPreset.id ? ' active' : ''}`;
            });
            applyGroupAndScene();
          };
          presetBar.appendChild(b);
        });
      }
      if (viewBar) {
        viewBar.innerHTML = '';
        views.forEach(v => {
          const b = document.createElement('button');
          b.className = `dbg-btn${v.id === curView ? ' active' : ''}`;
          b.dataset.scene = v.id;
          b.textContent = v.label;
          b.onclick = () => selectView(v.id);
          viewBar.appendChild(b);
        });
      }
    }

    function findHitElementKey(ev) {
      if (!stageEl) return null;
      const visibleSet = new Set(visibleElements.map(m => `${m.moduleKey}.${m.id}`));
      let el = ev.target && ev.target.closest ? ev.target.closest('[data-ui-el]') : null;
      if (el && stageEl.contains(el) && visibleSet.has(el.getAttribute('data-ui-el'))) {
        return el.getAttribute('data-ui-el');
      }
      if (typeof document.elementsFromPoint === 'function') {
        const stack = document.elementsFromPoint(ev.clientX, ev.clientY);
        for (let i = 0; i < stack.length; i++) {
          const cand = stack[i] && stack[i].closest ? stack[i].closest('[data-ui-el]') : null;
          if (cand && stageEl.contains(cand)) {
            const k = cand.getAttribute('data-ui-el');
            if (visibleSet.has(k)) return k;
          }
        }
      }
      return null;
    }

    if (stageEl) {
      stageEl.addEventListener('click', ev => {
        if (!pickMode) return;
        const hitKey = findHitElementKey(ev);
        if (!hitKey) return;
        ev.preventDefault();
        ev.stopPropagation();
        selectedKey = hitKey;
        expandedKeys.add(hitKey);
        activeExportScope = 'element';
        renderInspector();
        const [mk, ei] = hitKey.split('.');
        highlightElement(mk, ei);
        updateExportBox();
        if (bodyEl) {
          const card = bodyEl.querySelector(`.dbg-el-card[data-el-key="${hitKey}"]`);
          if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, true);
    }

    if (pickBtn) {
      pickBtn.onclick = () => {
        pickMode = !pickMode;
        pickBtn.classList.toggle('active', pickMode);
        pickBtn.textContent = pickMode ? 'Pick Element: ON' : 'Pick Element: OFF';
      };
    }
    if (searchInput) {
      searchInput.oninput = () => {
        searchQuery = searchInput.value || '';
        applyFilterVisibility();
      };
    }
    if (selectedOnlyBtn) {
      selectedOnlyBtn.onclick = () => {
        selectedOnly = !selectedOnly;
        selectedOnlyBtn.classList.toggle('active', selectedOnly);
        applyFilterVisibility();
      };
    }

    const bindBtn = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    bindBtn('btn-undo', undo);
    bindBtn('btn-redo', redo);
    bindBtn('btn-reset-tab', () => {
      visibleElements.forEach(meta => {
        const modCfg = UILayoutConfig.CONFIG.ELEMENTS[meta.moduleKey];
        const def = UILayoutConfig.getElementDefaults ? UILayoutConfig.getElementDefaults(meta.moduleKey, meta.id) : null;
        if (modCfg && modCfg[meta.id] && def) {
          Object.keys(def).forEach(k => { modCfg[meta.id][k] = clone(def[k]); });
        }
      });
      getActiveGroupControls().forEach(g => (g.fields || []).forEach(f => {
        const dv = getByPath(defaults, f.path);
        if (dv !== undefined) setByPath(rootConfig, f.path, clone(dv));
      }));
      applyGroupAndScene();
      visibleElements = computeVisibleElements();
      selectedKey = visibleElements[0] ? `${visibleElements[0].moduleKey}.${visibleElements[0].id}` : null;
      expandedKeys.clear();
      if (selectedKey) expandedKeys.add(selectedKey);
      renderInspector();
      updateExportBox();
      flashToast('Reset visible scene controls to defaults');
    });

    bindBtn('btn-copy-el', () => copyExportScope('element'));
    bindBtn('btn-copy-scene', () => copyExportScope('scene'));
    bindBtn('btn-copy-module', () => copyExportScope('module'));
    bindBtn('btn-copy-diff', () => copyExportScope('diff'));
    bindBtn('btn-download-json', downloadExportJson);

    document.addEventListener('keydown', ev => {
      if (!(ev.ctrlKey || ev.metaKey)) return;
      const k = ev.key.toLowerCase();
      if (k !== 'z' && k !== 'y' && k !== 'x') return;
      const t = ev.target;
      if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && (t.type === 'text' || t.type === 'number' || t.type === 'search')))) return;
      ev.preventDefault();
      if (k === 'y' || (k === 'z' && ev.shiftKey)) redo(); else undo();
    });

    if (typeof ResizeObserver === 'function' && stageFrame) {
      new ResizeObserver(() => {
        fitStage();
        if (selectedKey && hlEl && hlEl.style.display === 'block') {
          const [mk, ei] = selectedKey.split('.');
          highlightElement(mk, ei);
        }
      }).observe(stageFrame);
    }
    window.addEventListener('resize', fitStage);

    buildBars();
    if (views.length) selectView(curView);
    else {
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.apply) UILayoutConfig.apply();
      fitStage();
      visibleElements = computeVisibleElements();
      renderInspector();
      updateExportBox();
    }

    return {
      getState: () => ({ curView, curPreset, selectedKey, visibleCount: visibleElements.length }),
      setView: (id) => selectView(id),
      selectElement: (modKey, elId) => {
        const k = `${modKey}.${elId}`;
        selectedKey = k;
        expandedKeys.add(k);
        renderInspector();
        highlightElement(modKey, elId);
        updateExportBox();
      },
      highlight: highlightElement,
      refresh: () => {
        applyGroupAndScene();
        visibleElements = computeVisibleElements();
        renderInspector();
        updateExportBox();
      }
    };
  }

  return { installGameMock, create, STAGE_PRESETS };
})();
window.UIDebugger = UIDebugger;
