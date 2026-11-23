const UIDebugger = (() => {
  'use strict';

  const STAGE_PRESETS = [
    { id: '1024x576', label: '1024x576 (Laptop)', w: 1024, h: 576 },
    { id: '1280x720', label: '1280x720 (HD)', w: 1280, h: 720 },
    { id: '1440x810', label: '1440x810 (Large)', w: 1440, h: 810 },
    { id: '800x450', label: '800x450 (Compact)', w: 800, h: 450 }
  ];

  const HISTORY_CONFIG = {
    maxEntries: 200,
    mergeWindowMs: 600
  };

  const clone = v => (v !== null && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;

  function getByPath(obj, path) {
    return String(path || '').split('.').reduce((o, k) => (o && k in o ? o[k] : undefined), obj);
  }

  function setByPath(obj, path, val) {
    const ks = String(path || '').split('.');
    const last = ks.pop();
    const tgt = ks.reduce((o, k) => o[k], obj);
    if (tgt && last) tgt[last] = val;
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
        <div id="world-ctrl-hint" style="position:absolute;bottom:8px;left:8px;background:rgba(243,228,201,0.94);border:1.5px solid #8B5E3C;color:#2B1A0D;padding:5px 10px;border-radius:4px;font-size:11px;z-index:9;pointer-events:none;display:none"><b>Kontrol:</b> WASD / Panah: Jalan · E: Interaksi · Esc: Kompas</div>
        <div id="tst" class="pb" style="position:absolute;top:68px;left:50%;transform:translateX(-50%);z-index:45;display:none;pointer-events:none;padding:6px 14px;font-size:12.5px;border-color:#f4d64b;max-width:min(440px,calc(100% - 24px));text-align:center">Pemberitahuan Demo UI</div>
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
      if (p) { p.innerHTML = html; p.style.display = 'block'; }
    };
    window.cl = (cb) => {
      const p = document.getElementById('pn');
      if (p) { p.style.display = 'none'; p.innerHTML = ''; }
      if (typeof cb === 'function') cb();
    };
    window.bk = () => window.cl();
    window.toast = (msg) => {
      const t = document.getElementById('tst');
      if (t) { t.textContent = msg; t.style.display = 'block'; }
    };
  }

  function create(opts) {
    const stageEl = document.getElementById('st');
    const stageFrame = document.getElementById('stage-frame');
    const viewBar = document.getElementById('view-bar');
    const presetBar = document.getElementById('preset-bar');
    const tabsEl = document.getElementById('tabs');
    const bodyEl = document.getElementById('panel-body');
    const toastEl = document.getElementById('toast');
    const readoutEl = document.getElementById('stage-readout');

    const rootConfig = opts.config;
    const defaults = clone(opts.defaults || rootConfig);
    const tabs = opts.tabs || [];
    const views = opts.views || [];
    let curTab = tabs[0] ? tabs[0].id : 'default';
    let curView = views[0] ? views[0].id : null;
    let curPreset = STAGE_PRESETS.find(p => p.id === (opts.defaultPreset || '1024x576')) || STAGE_PRESETS[0];

    const undoStack = [];
    const redoStack = [];

    function flashToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      clearTimeout(flashToast._t);
      flashToast._t = setTimeout(() => { toastEl.textContent = ''; }, 1800);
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

    function applyAndRefresh() {
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.apply) {
        UILayoutConfig.apply();
      }
      if (typeof opts.onApply === 'function') opts.onApply(curView);
      fitStage();
    }

    function applyEdit(path, val) {
      const before = clone(getByPath(rootConfig, path));
      setByPath(rootConfig, path, val);
      const now = Date.now();
      const top = undoStack[undoStack.length - 1];
      if (top && top.path === path && now - top.time < HISTORY_CONFIG.mergeWindowMs) {
        top.after = clone(val);
        top.time = now;
      } else {
        undoStack.push({ path, before, after: clone(val), time: now });
        if (undoStack.length > HISTORY_CONFIG.maxEntries) undoStack.shift();
      }
      redoStack.length = 0;
      applyAndRefresh();
    }

    function undo() {
      const e = undoStack.pop();
      if (!e) { flashToast('Nothing to undo'); return; }
      setByPath(rootConfig, e.path, clone(e.before));
      redoStack.push(e);
      renderInspector();
      applyAndRefresh();
      flashToast(`Undo: ${e.path}`);
    }

    function redo() {
      const e = redoStack.pop();
      if (!e) { flashToast('Nothing to redo'); return; }
      setByPath(rootConfig, e.path, clone(e.after));
      e.time = 0;
      undoStack.push(e);
      renderInspector();
      applyAndRefresh();
      flashToast(`Redo: ${e.path}`);
    }

    function addDualNumberRow(grp, field) {
      const row = document.createElement('div');
      row.className = 'dbg-param';
      const lb = document.createElement('label');
      lb.textContent = field.label;
      lb.title = field.path;

      const rng = document.createElement('input');
      rng.type = 'range';
      rng.min = field.min;
      rng.max = field.max;
      rng.step = field.step != null ? field.step : 1;

      const num = document.createElement('input');
      num.type = 'number';
      num.min = field.min;
      num.max = field.max;
      num.step = field.step != null ? field.step : 1;
      num.title = `${field.path} (ketik angka langsung atau geser slider)`;
      num.dataset.path = field.path;

      const stepVal = Number(rng.step) || 1;
      const decs = Number.isInteger(stepVal) ? 0 : (String(stepVal).split('.')[1]?.length || 2);
      const cur = getByPath(rootConfig, field.path);
      const fmtNum = v => Number.isInteger(stepVal) ? String(Math.round(Number(v))) : Number(v).toFixed(decs);
      rng.value = cur;
      num.value = fmtNum(cur);

      rng.oninput = () => {
        const v = +rng.value;
        num.value = fmtNum(v);
        applyEdit(field.path, v);
      };
      num.oninput = () => {
        if (num.value === '' || num.value === '-' || num.value === '.') return;
        const v = Number(num.value);
        if (!Number.isFinite(v)) return;
        rng.value = Math.max(field.min, Math.min(field.max, v));
        applyEdit(field.path, v);
      };
      num.onblur = () => {
        const v = Number(num.value);
        if (!Number.isFinite(v)) {
          num.value = fmtNum(getByPath(rootConfig, field.path));
        }
      };

      row.append(lb, rng, num);
      grp.appendChild(row);
    }

    function addToggleRow(grp, field) {
      const row = document.createElement('div');
      row.className = 'dbg-param';
      const lb = document.createElement('label');
      lb.textContent = field.label;
      lb.title = field.path;
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = !!getByPath(rootConfig, field.path);
      const val = document.createElement('span');
      val.style.textAlign = 'right';
      val.textContent = chk.checked ? 'ON' : 'OFF';
      chk.onchange = () => {
        val.textContent = chk.checked ? 'ON' : 'OFF';
        applyEdit(field.path, chk.checked);
      };
      row.append(lb, chk, val);
      grp.appendChild(row);
    }

    function renderInspector() {
      if (!bodyEl) return;
      bodyEl.innerHTML = '';
      const tab = tabs.find(t => t.id === curTab) || tabs[0];
      if (!tab) return;
      (tab.groups || []).forEach(g => {
        const card = document.createElement('div');
        card.className = 'dbg-grp';
        const h = document.createElement('div');
        h.className = 'dbg-grp-title';
        h.textContent = g.title;
        card.appendChild(h);
        (g.fields || []).forEach(f => {
          if (f.type === 'toggle') addToggleRow(card, f);
          else addDualNumberRow(card, f);
        });
        bodyEl.appendChild(card);
      });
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
            fitStage();
            applyAndRefresh();
          };
          presetBar.appendChild(b);
        });
      }
      if (viewBar) {
        viewBar.innerHTML = '';
        views.forEach(v => {
          const b = document.createElement('button');
          b.className = `dbg-btn${v.id === curView ? ' active' : ''}`;
          b.textContent = v.label;
          b.onclick = () => {
            curView = v.id;
            Array.from(viewBar.children).forEach((x, i) => {
              x.className = `dbg-btn${views[i].id === curView ? ' active' : ''}`;
            });
            if (typeof opts.onViewChange === 'function') opts.onViewChange(curView);
            fitStage();
          };
          viewBar.appendChild(b);
        });
      }
      if (tabsEl) {
        tabsEl.innerHTML = '';
        tabs.forEach(t => {
          const b = document.createElement('button');
          b.className = `dbg-btn${t.id === curTab ? ' active' : ''}`;
          b.textContent = t.label;
          b.dataset.tab = t.id;
          b.onclick = () => {
            curTab = t.id;
            Array.from(tabsEl.children).forEach(x => {
              x.className = `dbg-btn${x.dataset.tab === curTab ? ' active' : ''}`;
            });
            renderInspector();
          };
          tabsEl.appendChild(b);
        });
      }
    }

    const bindBtn = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    bindBtn('btn-undo', undo);
    bindBtn('btn-redo', redo);
    bindBtn('btn-reset-tab', () => {
      const tab = tabs.find(t => t.id === curTab);
      if (!tab) return;
      (tab.groups || []).forEach(g => (g.fields || []).forEach(f => {
        const dv = getByPath(defaults, f.path);
        if (dv !== undefined) setByPath(rootConfig, f.path, clone(dv));
      }));
      renderInspector();
      applyAndRefresh();
      flashToast(`Reset ${tab.label} to defaults`);
    });
    bindBtn('btn-copy', async () => {
      const tab = tabs.find(t => t.id === curTab);
      const exportObj = (tab && tab.exportPath) ? getByPath(rootConfig, tab.exportPath) : rootConfig;
      const txt = JSON.stringify(exportObj, null, 2);
      try { await navigator.clipboard.writeText(txt); flashToast('Copied CONFIG JSON!'); }
      catch (_) { flashToast('Logged JSON to console'); console.log(txt); }
    });
    bindBtn('btn-copy-all', async () => {
      const txt = JSON.stringify(rootConfig, null, 2);
      try { await navigator.clipboard.writeText(txt); flashToast('Copied Full CONFIG JSON!'); }
      catch (_) { flashToast('Logged full JSON to console'); console.log(txt); }
    });

    document.addEventListener('keydown', ev => {
      if (!(ev.ctrlKey || ev.metaKey)) return;
      const k = ev.key.toLowerCase();
      if (k !== 'z' && k !== 'y' && k !== 'x') return;
      const t = ev.target;
      if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && (t.type === 'text' || t.type === 'number')))) return;
      ev.preventDefault();
      if (k === 'y' || (k === 'z' && ev.shiftKey)) redo(); else undo();
    });

    if (typeof ResizeObserver === 'function' && stageFrame) {
      new ResizeObserver(fitStage).observe(stageFrame);
    }
    window.addEventListener('resize', fitStage);

    buildBars();
    renderInspector();
    fitStage();
    if (views.length && typeof opts.onViewChange === 'function') opts.onViewChange(curView);
    applyAndRefresh();

    return {
      getState: () => ({ curTab, curView, curPreset }),
      setView: (id) => {
        curView = id;
        buildBars();
        if (typeof opts.onViewChange === 'function') opts.onViewChange(curView);
        fitStage();
      },
      refresh: () => { renderInspector(); applyAndRefresh(); }
    };
  }

  return { installGameMock, create, STAGE_PRESETS };
})();
window.UIDebugger = UIDebugger;
