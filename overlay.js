/**
 * overlay.js - Modal, Overlay & Interactive Spotlight Tutorial System for Mathgic
 * 
 * Distinctly separates HUD (persistent in-game stats/bars) from Overlays (interactive modals).
 * Provides smooth ease-in and ease-out transitions for all popups (Map, Settings, Codex, Dialogs).
 * Provides an interactive dark-spotlight walkthrough tutorial that guides player actions directly.
 */

const Overlay = (() => {
  const CONFIG = {
    ui: {
      modalMaxWidthPx: 720,
      modalScale: 1,
      modalOffsetX: 0,
      modalOffsetY: 0,
      tutorialCardWidthPx: 440,
      tutorialOffsetX: 0,
      tutorialOffsetY: 0,
      mapTopbarPadY: 10,
      mapTopbarPadX: 20,
      worldMapMaxWidthPx: 1040
    },
    ELEMENTS: null
  };
  const _mkEl = (kind, ov) => (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.makeElementDefaults)
    ? UILayoutConfig.makeElementDefaults(kind, ov)
    : Object.assign({ anchor: 'center', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, zIndex: 0 }, ov || {});

  CONFIG.ELEMENTS = {
    modalCard: _mkEl('box', { anchor: 'center' }),
    tutorialRing: _mkEl('box', { anchor: 'top-left' }),
    tutorialCard: _mkEl('box', { anchor: 'center' }),
    tutorialBadge: _mkEl('badge', { anchor: 'top-left' }),
    tutorialTitle: _mkEl('text', { anchor: 'top-left' }),
    tutorialDesc: _mkEl('text', { anchor: 'center' }),
    tutorialActionBox: _mkEl('box', { anchor: 'center' }),
    tutorialNextBtn: _mkEl('button', { anchor: 'bottom-right' }),
    mapTopbar: _mkEl('box', { anchor: 'top-center' }),
    worldMapStage: _mkEl('box', { anchor: 'center' }),
    journalHeader: _mkEl('box', { anchor: 'top-center' }),
    journalGrid: _mkEl('box', { anchor: 'center' }),
    journalFooter: _mkEl('box', { anchor: 'bottom-center' })
  };

  if (typeof UILayoutConfig !== 'undefined') {
    if (UILayoutConfig.syncTo) UILayoutConfig.syncTo('overlay', CONFIG.ui);
    if (UILayoutConfig.registerModuleElements) {
      UILayoutConfig.registerModuleElements('overlay', CONFIG.ELEMENTS, [
        { id: 'modalCard', label: 'Overlay Modal Card (#pn)', scenes: ['overlay_card'], kind: 'box', baseTransform: 'translate(-50%, -50%)' },
        { id: 'tutorialRing', label: 'Spotlight Cutout Ring', scenes: ['tutorial'], kind: 'box' },
        { id: 'tutorialCard', label: 'Spotlight Tutorial Card', scenes: ['tutorial'], kind: 'box' },
        { id: 'tutorialBadge', label: 'Tutorial Panduan Badge', scenes: ['tutorial'], kind: 'badge' },
        { id: 'tutorialTitle', label: 'Tutorial Step Headline', scenes: ['tutorial'], kind: 'text' },
        { id: 'tutorialDesc', label: 'Tutorial Description Text', scenes: ['tutorial'], kind: 'text' },
        { id: 'tutorialActionBox', label: 'Tutorial Cyan Callout Box', scenes: ['tutorial'], kind: 'box' },
        { id: 'tutorialNextBtn', label: 'Tutorial Lanjut CTA', scenes: ['tutorial'], kind: 'button' },
        { id: 'mapTopbar', label: 'World Map Header Bar', scenes: ['world_map'], kind: 'box' },
        { id: 'worldMapStage', label: 'World Map SVG Stage', scenes: ['world_map'], kind: 'box' },
        { id: 'journalHeader', label: 'Journal Hub Banner', scenes: ['journal_hub'], kind: 'box' },
        { id: 'journalGrid', label: 'Journal 6-Feature Grid', scenes: ['journal_hub'], kind: 'box' },
        { id: 'journalFooter', label: 'Journal Utility Footer', scenes: ['journal_hub'], kind: 'box' }
      ], {
        label: 'Overlay & Tutorial',
        pasteFile: 'overlay.js',
        pasteObject: 'CONFIG.ELEMENTS',
        groupKey: 'overlay'
      });
    }
  }

  const _ic = (name, size, col) => (typeof ico === 'function' ? ico(name, size || 14, col || 'currentColor') : '');
  let activeOverlay = null; // 'map' | 'settings' | 'codex' | 'panel' | 'tutorial' | 'journal'
  let curTut = null;
  let tutStepIdx = 0;
  let tutActionCleanup = null;

  // Inject CSS animations & overlay styles
  function injectStyles() {
    if (document.getElementById('mathgic-overlay-styles')) return;
    const style = document.createElement('style');
    style.id = 'mathgic-overlay-styles';
    style.textContent = `
      /* Ease-in and Ease-out animations for modals */
      @keyframes modalIn {
        0% { transform: translate(-50%, calc(-50% + 24px)) scale(0.96); opacity: 0; }
        100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
      }
      @keyframes modalOut {
        0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        100% { transform: translate(-50%, calc(-50% + 18px)) scale(0.96); opacity: 0; }
      }
      @keyframes fadeOverlayIn {
        0% { opacity: 0; }
        100% { opacity: 1; }
      }
      @keyframes fadeOverlayOut {
        0% { opacity: 1; }
        100% { opacity: 0; }
      }
      @keyframes pulseSpotlight {
        0% { box-shadow: 0 0 0 2px #ffd84a, 0 0 12px rgba(255,216,74,0.6); }
        100% { box-shadow: 0 0 0 4px #ffd84a, 0 0 24px rgba(255,216,74,0.95); }
      }

      .ov-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(18, 10, 4, 0.72);
        z-index: 30;
        display: none;
        align-items: center;
        justify-content: center;
        user-select: none;
      }
      .ov-backdrop.open {
        display: flex;
        animation: fadeOverlayIn 0.22s ease-out forwards;
      }
      .ov-backdrop.closing {
        animation: fadeOverlayOut 0.18s ease-in forwards;
        pointer-events: none;
      }

      .ov-modal-card {
        background-color: #ebd7b0;
        background-image:
          repeating-linear-gradient(0deg, rgba(139, 94, 60, 0.04) 0 2px, transparent 2px 4px),
          repeating-linear-gradient(90deg, rgba(139, 94, 60, 0.03) 0 2px, transparent 2px 4px),
          linear-gradient(180deg, #f3e5c8 0%, #e4cfa3 100%);
        color: #2a180c;
        border: 2px solid #3b2313;
        border-radius: 0;
        box-shadow: inset 0 0 0 2px #c8ad7f, 0 0 0 2px #1a0d05, 4px 4px 0 #160b04;
        box-sizing: border-box;
        max-width: min(var(--ov-modal-max-w, 720px), calc(100% - 24px));
        width: calc(100% - 24px);
        max-height: min(92%, calc(100% - 20px));
        overflow-y: auto;
        overflow-x: hidden;
        padding: clamp(10px, 1.8vh, 16px) clamp(12px, 2vw, 18px);
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        font-family: inherit;
        z-index: 35;
      }
      .ov-modal-card.ov-map-fullscreen {
        inset: 0;
        left: 0;
        top: 0;
        transform: none;
        max-width: 100%;
        width: 100%;
        max-height: 100%;
        height: 100%;
        padding: 0;
        border: none;
        border-radius: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: radial-gradient(circle at 50% 50%, #051c29 0%, #020c13 65%, #01060a 100%);
      }
      .ov-modal-card.ov-map-fullscreen.anim-in,
      .ov-modal-card.ov-map-fullscreen.anim-out {
        animation: none;
      }
      .ov-map-topbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: var(--ov-map-pad-y, 10px) var(--ov-map-pad-x, clamp(16px, 3vw, 28px));
        background: linear-gradient(180deg, rgba(3, 14, 22, 0.96), rgba(3, 14, 22, 0.78));
        border-bottom: 1px solid rgba(244, 214, 75, 0.28);
        z-index: 4;
        flex-shrink: 0;
      }
      #map-ov-svg-wrap {
        position: relative;
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 0;
        overflow: hidden;
      }
      #map-ov-svg-wrap .wm-stage {
        width: 100%;
        height: 100%;
        max-width: 100%;
        max-height: 100%;
        margin: 0;
        border: none;
        border-radius: 0;
      }
      .ov-modal-card.anim-in {
        animation: modalIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      .ov-modal-card.anim-out {
        animation: modalOut 0.18s cubic-bezier(0.7, 0, 0.84, 0) forwards;
        pointer-events: none;
      }
      .hub-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
        gap: 8px;
        margin: 8px 0;
      }
      .hub-card-btn {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        text-align: left;
        gap: 4px;
        padding: 10px 12px;
        background: linear-gradient(180deg, rgba(8, 30, 40, 0.94) 0%, rgba(4, 16, 24, 0.98) 100%);
        border: 1px solid rgba(244, 214, 75, 0.36);
        border-radius: 6px;
        color: #e9dfc7;
        cursor: pointer;
        box-shadow: 0 3px 0 rgba(0, 0, 0, 0.65);
        margin: 0;
        width: 100%;
        box-sizing: border-box;
      }
      .hub-card-btn:hover {
        background: linear-gradient(180deg, rgba(14, 48, 56, 0.96) 0%, rgba(6, 26, 36, 0.98) 100%);
        color: #fff6d1;
        filter: brightness(1.06);
        border-color: #1fd0c4;
      }
      .hub-card-btn b {
        font-size: 13px;
        color: #f4d64b;
        font-family: var(--f-title, 'Pixellari', monospace);
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .hub-card-btn small {
        font-size: 10px;
        color: #9eb4b8;
        line-height: 1.3;
      }
      @media (max-width: 540px) {
        .ov-modal-card {
          max-width: calc(100% - 14px);
          width: calc(100% - 14px);
          max-height: calc(100dvh - 16px);
          padding: 10px 12px;
          font-size: 13px;
        }
        .hub-grid {
          grid-template-columns: 1fr 1fr;
          gap: 6px;
        }
        .hub-card-btn {
          padding: 6px 8px;
        }
        .hub-card-btn b { font-size: 11px; }
        .hub-card-btn small { font-size: 9px; }
        #tut-card { padding: 8px 10px; font-size: 12px; }
      }

      /* Tutorial Spotlight Elements */
      #tut-overlay {
        position: absolute;
        inset: 0;
        z-index: 99;
        pointer-events: none;
        display: none;
      }
      #tut-svg-mask {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      #tut-cutout-path {
        pointer-events: auto;
      }
      #tut-spotlight-ring {
        position: absolute;
        border-radius: 0;
        border: 2px solid #f4d64b;
        pointer-events: none;
        animation: pulseSpotlight 1s infinite alternate;
        transition: all 0.25s ease-out;
        z-index: 100;
      }
      #tut-card {
        position: absolute;
        max-width: min(var(--ov-tut-w, 440px), calc(100% - 24px));
        width: calc(100% - 24px);
        background-color: #ebd7b0;
        background-image:
          repeating-linear-gradient(0deg, rgba(139, 94, 60, 0.04) 0 2px, transparent 2px 4px),
          linear-gradient(180deg, #f3e5c8 0%, #e4cfa3 100%);
        border: 2px solid #3b2313;
        border-radius: 0;
        padding: 10px 14px;
        color: #2a180c;
        box-shadow: inset 0 0 0 2px #c8ad7f, 0 0 0 2px #1a0d05, 4px 4px 0 #160b04;
        z-index: 103;
        pointer-events: auto;
        transition: all 0.2s ease-out;
        font-family: inherit;
        box-sizing: border-box;
      }
      .tut-elevated-target {
        position: relative !important;
        z-index: 102 !important;
        pointer-events: auto !important;
        box-shadow: 0 0 0 3px #ffd84a, 0 0 16px rgba(255,216,74,0.6) !important;
      }
    `;
    document.head.appendChild(style);
  }

  // Helper to safely play SFX
  function playSfx(name) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play(name);
  }

  /* =========================================================================
     1. MODAL / DIALOG SYSTEM (#pn wrapper with ease-out)
     ========================================================================= */
  function showPanel(html, onOpen) {
    injectStyles();
    if (curTut && curTut.id !== 'slider_tut') {
      abortTutorial();
    }
    const pn = document.getElementById('pn');
    if (!pn) return;

    const wasOpen = pn.style.display === 'block';
    if (typeof MO !== 'undefined') MO = 1;
    if (typeof K !== 'undefined') K.l = K.r = K.u = K.d = 0;

    pn.setAttribute('data-ui-el', 'overlay.modalCard');
    const _mCfg = (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.CONFIG && UILayoutConfig.CONFIG.modal) ? UILayoutConfig.CONFIG.modal : { offsetX: 0, offsetY: 22, scale: 1 };
    if (pn.dataset) pn.dataset.uiBaseTransform = `translate(calc(-50% + ${_mCfg.offsetX}px), calc(-50% + ${_mCfg.offsetY}px))${_mCfg.scale !== 1 ? ` scale(${_mCfg.scale})` : ''}`;
    pn.innerHTML = html;
    if (!wasOpen) {
      if (pn.dataset) delete pn.dataset.animDone;
      pn.classList.remove('modal-exit', 'anim-out');
      pn.classList.add('modal-enter', 'anim-in');
      pn.style.display = 'block';
      if (typeof window.animateMathgicUI === 'function') window.animateMathgicUI(pn);
    } else {
      pn.classList.remove('modal-enter', 'anim-in', 'modal-exit', 'anim-out');
      pn.style.display = 'block';
    }
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements(pn.parentNode || document, { moduleKeys: ['overlay'] });
    }

    const inp = pn.querySelector('input');
    if (inp) inp.focus();
    if (typeof onOpen === 'function') onOpen();
    activeOverlay = 'panel';
  }

  function closePanel(callback, immediate) {
    const pn = document.getElementById('pn');
    if (!pn || pn.style.display === 'none') {
      if (pn && pn.dataset) delete pn.dataset.animDone;
      if (typeof MO !== 'undefined') MO = 0;
      activeOverlay = activeOverlay === 'panel' ? null : activeOverlay;
      if (typeof callback === 'function') callback();
      return;
    }

    const finalize = () => {
      pn.style.display = 'none';
      if (pn.dataset) delete pn.dataset.animDone;
      pn.classList.remove('modal-enter', 'anim-in', 'modal-exit', 'anim-out');
      if (typeof MO !== 'undefined') MO = 0;
      if (typeof pz !== 'undefined') pz = null;
      if (typeof run !== 'undefined') run = null;
      if (typeof hc === 'function') hc();
      if (curTut && curTut.id === 'slider_tut') finishTutorial();
      activeOverlay = null;
      if (typeof callback === 'function') callback();
    };

    if (immediate) {
      finalize();
      return;
    }

    pn.classList.remove('modal-enter', 'anim-in');
    pn.classList.add('modal-exit', 'anim-out');

    setTimeout(finalize, 180);
  }

  /* =========================================================================
     2. MAP OVERLAY (Non-destructive, does not reset world position)
     ========================================================================= */
  function ensureMapContainer() {
    let el = document.getElementById('map-overlay-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'map-overlay-root';
      el.className = 'ov-backdrop';
      el.innerHTML = `
        <div class="ov-modal-card ov-map-fullscreen">
          <div class="ov-map-topbar" data-ui-el="overlay.mapTopbar">
            <div style="display:flex;align-items:center;gap:10px">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:1px solid rgba(244,214,75,0.55);border-radius:50%;background:rgba(244,214,75,0.08)">${_ic('compassRose', 16, '#f4d64b')}</span>
              <div>
                <div style="font-size:10px;letter-spacing:0.18em;color:#1fd0c4;text-transform:uppercase;font-family:var(--f-vhs,'EAS VHS',monospace)">Kartografi Astra Nusantara</div>
                <h2 style="margin:0;font-size:19px;color:#f5db67;font-family:var(--f-title,'Pixellari',monospace);letter-spacing:0.06em">Peta Dunia Mathgic</h2>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;background:rgba(4,20,28,0.85);border:1px solid rgba(31,208,196,0.35);border-radius:4px;font-size:12px;color:#c6ddd8">
                ${_ic('shard', 14, '#1fd0c4')} Serpihan: <b id="map-ov-mat" class="gl" style="color:#f4d64b">0</b>
              </span>
              <button class="wood" onclick="Overlay.closeMap()" style="display:inline-flex;align-items:center;gap:6px;padding:6px 14px;font-size:12px">
                ${_ic('arrowLeft', 13, '#f4d64b')} Kembali ke Pulau [Esc]
              </button>
            </div>
          </div>
          <div id="map-ov-svg-wrap" data-ui-el="overlay.worldMapStage"></div>
          <div id="map-ov-tree" class="pb" style="display:none;position:absolute;z-index:40" onclick="event.stopPropagation()"></div>
        </div>
      `;
      const st = document.getElementById('st') || document.body;
      st.appendChild(el);

      el.addEventListener('click', (e) => {
        if (e.target === el) closeMap();
      });
    }
    return el;
  }

  function renderMapContent() {
    const wrap = document.getElementById('map-ov-svg-wrap');
    const matEl = document.getElementById('map-ov-mat');
    if (!wrap) return;

    if (matEl && typeof S !== 'undefined') {
      matEl.textContent = S.mat || 0;
    }

    if (typeof buildWorldMapMarkup === 'function') {
      const m = buildWorldMapMarkup({ isOverlay: true });
      wrap.innerHTML = `<div class="wm-stage">${m.svg}${m.treeCanvases}</div>`;
      if (typeof renderMapTrees === 'function') {
        renderMapTrees((typeof performance !== 'undefined' ? performance.now() : 0) / 1000, wrap);
      }
      return;
    }

    const P = [[115,105,.95],[320,82,1],[525,112,.9],[205,265,1],[440,268,1.05]];
    const cl = ['#6fae5a','#c9b27a','#9aa6b0','#8a82c0','#c0709a'];
    let v = `<svg class="wm" viewBox="0 0 640 360" onclick="Overlay.hideMapTree()"><rect width="640" height="360" fill="#0f304f"/>`;
    P.forEach(([x,y], i) => {
      const u = (typeof unl === 'function') ? unl(i) : (i === 0);
      const V = (typeof vit === 'function') ? vit(i) : { p: 0, s: ['Mati', '#ff5a5a'], C: { cnt: 0, act: 0 } };
      const continentName = (typeof T !== 'undefined' && T.cn && T.cn[i]) ? T.cn[i] : ('Benua ' + (i+1));
      v += `<g class="cont ${u?'':'lk'}" onclick="event.stopPropagation();Overlay.mapSelect(${i})"><text x="${x}" y="${y+22}">${continentName}</text></g>`;
    });
    v += `</svg>`;
    wrap.innerHTML = v;
  }

  function openMap() {
    injectStyles();
    if (curTut) abortTutorial();
    const ov = ensureMapContainer();
    renderMapContent();

    ov.classList.remove('closing');
    ov.classList.add('open');
    const card = ov.querySelector('.ov-modal-card');
    if (card) {
      card.classList.remove('anim-out');
      card.classList.add('anim-in');
    }
    if (typeof window.animateMathgicUI === 'function') window.animateMathgicUI(ov);

    if (typeof K !== 'undefined') K.l = K.r = K.u = K.d = 0;
    activeOverlay = 'map';
    playSfx('click');
  }

  function closeMap(callback, immediate) {
    const ov = document.getElementById('map-overlay-root');
    if (!ov || !ov.classList.contains('open')) {
      if (typeof callback === 'function') callback();
      return;
    }

    const card = ov.querySelector('.ov-modal-card');
    const finalize = () => {
      ov.classList.remove('open', 'closing');
      if (card) card.classList.remove('anim-in', 'anim-out');
      hideMapTree();
      activeOverlay = null;
      if (typeof callback === 'function') callback();
    };

    if (immediate) {
      finalize();
      return;
    }

    if (card) {
      card.classList.remove('anim-in');
      card.classList.add('anim-out');
    }
    ov.classList.add('closing');

    setTimeout(finalize, 180);
  }

  function toggleMap() {
    if (activeOverlay === 'map') {
      closeMap();
    } else {
      openMap();
    }
  }

  function ensureJournalContainer() {
    let el = document.getElementById('journal-overlay-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'journal-overlay-root';
      el.className = 'ov-backdrop';
      el.innerHTML = `
        <div class="ov-modal-card" style="max-width:660px;width:calc(100% - 20px);padding:14px 18px">
          <div data-ui-el="overlay.journalHeader" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid rgba(244,214,75,0.22);padding-bottom:8px">
            <h2 style="margin:0;font-size:18px;color:#f5db67;font-family:var(--f-title,'Pixellari',monospace);display:inline-flex;align-items:center;gap:8px">${_ic('scroll', 18, '#f4d64b')} Jurnal Cendekiawan &amp; Balai Fitur</h2>
            <button class="wood" onclick="Overlay.closeJournalHub()" style="padding:4px 10px;font-size:11px;display:inline-flex;align-items:center;gap:5px">${_ic('cross', 12, '#f4d64b')} Tutup [Esc]</button>
          </div>
          <div id="journal-hub-body"></div>
        </div>
      `;
      const st = document.getElementById('st') || document.body;
      st.appendChild(el);
      el.addEventListener('click', (e) => {
        if (e.target === el) closeJournalHub();
      });
    }
    return el;
  }

  function renderJournalContent() {
    const body = document.getElementById('journal-hub-body');
    if (!body) return;
    const mat = (typeof S !== 'undefined' && S.mat) || 0;
    const curC = (typeof S !== 'undefined' && S.cur != null) ? S.cur : 0;
    const curName = (typeof T !== 'undefined' && T.cn && T.cn[curC]) ? T.cn[curC] : ('Benua ' + (curC + 1));
    const hasEnding = typeof S !== 'undefined' && (S.seenEnding || S.worldRestored || (S.c && S.c.every(x => x && x.act)));
    const launch = (fnCall) => `Overlay.closeJournalHub(() => { ${fnCall}; }, true)`;

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#e9dfc7;background:rgba(4,20,28,0.85);border:1px solid rgba(244,214,75,0.34);border-radius:5px;padding:7px 12px;margin-bottom:10px">
        <span style="display:inline-flex;align-items:center;gap:6px">${_ic('compass', 14, '#1fd0c4')} <b>${curName}</b></span>
        <span style="display:inline-flex;align-items:center;gap:6px">${_ic('shard', 14, '#1fd0c4')} Serpihan: <b class="gl" style="color:#f4d64b">${mat}</b></span>
      </div>
      <div class="hub-grid" data-ui-el="overlay.journalGrid">
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openDailyQuests()")}">
          <b>${_ic('clock', 14, '#1fd0c4')} Misi Harian</b>
          <small>Selesaikan tugas harian &amp; klaim serpihan kristal</small>
        </button>
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openPillarAffinity()")}">
          <b>${_ic('sparkle', 14, '#1fd0c4')} Afinitas Pohon</b>
          <small>Bonus resonansi pasif &amp; peringkat bintang tier</small>
        </button>
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openShop()")}">
          <b>${_ic('shop', 14, '#1fd0c4')} Toko &amp; Bakat</b>
          <small>Relik perlengkapan, ramuan, &amp; pohon keahlian</small>
        </button>
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openRematch()")}">
          <b>${_ic('crossedSwords', 14, '#1fd0c4')} Arena Rematch</b>
          <small>Tantang ulang Penjaga benua dengan pengubah ujian</small>
        </button>
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openClanHall()")}">
          <b>${_ic('temple', 14, '#1fd0c4')} Balai Cendekiawan</b>
          <small>Catatan komunitas, refleksi, &amp; target bersama</small>
        </button>
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openLeaderboard()")}">
          <b>${_ic('trophy', 14, '#1fd0c4')} Peringkat</b>
          <small>Gema Para Cendekiawan &amp; catatan kehormatan</small>
        </button>
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openTitles()")}">
          <b>${_ic('medal', 14, '#1fd0c4')} Gelar</b>
          <small>Pilih gelar petualang &amp; lihat pencapaianmu</small>
        </button>
        <button class="hub-card-btn" onclick="${launch("if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openArchetypes()")}">
          <b>${_ic('compassRose', 14, '#1fd0c4')} Arketipe</b>
          <small>Profil gaya belajar &amp; bertarung Bartle</small>
        </button>
      </div>
      <div data-ui-el="overlay.journalFooter" style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:8px">
        <button class="wood" onclick="${launch("Overlay.openMap()")}" style="font-size:11px;padding:5px 11px;display:inline-flex;align-items:center;gap:5px">${_ic('map', 13, '#f4d64b')} Peta Dunia [M]</button>
        <button class="wood" onclick="${launch("if(typeof reviewBook==='function')reviewBook()")}" style="font-size:11px;padding:5px 11px;display:inline-flex;align-items:center;gap:5px">${_ic('codex', 13, '#f4d64b')} Buku Kesalahan</button>
        <button class="wood" onclick="${launch("if(typeof openAchievements==='function')openAchievements()")}" style="font-size:11px;padding:5px 11px;display:inline-flex;align-items:center;gap:5px">${_ic('crown', 13, '#f4d64b')} Daftar Prestasi</button>
        ${hasEnding ? `<button class="wood" onclick="${launch("if(typeof Cutscenes!=='undefined'&&Cutscenes.play)Cutscenes.play('ending')")}" style="font-size:11px;padding:5px 11px;display:inline-flex;align-items:center;gap:5px">${_ic('play', 13, '#1fd0c4')} Tonton Epilog</button>` : ''}
      </div>
    `;
  }

  function openJournalHub() {
    if (typeof FieldWindow !== 'undefined' && FieldWindow.open) {
      FieldWindow.open('codex');
      activeOverlay = 'journal';
      playSfx('click');
      return;
    }
    injectStyles();
    if (curTut) abortTutorial();
    const ov = ensureJournalContainer();
    renderJournalContent();
    ov.classList.remove('closing');
    ov.classList.add('open');
    const card = ov.querySelector('.ov-modal-card');
    if (card) {
      card.classList.remove('anim-out');
      card.classList.add('anim-in');
      if (typeof window.animateMathgicUI === 'function') window.animateMathgicUI(card);
    }
    if (typeof K !== 'undefined') K.l = K.r = K.u = K.d = 0;
    activeOverlay = 'journal';
    playSfx('click');
  }

  function closeJournalHub(callback, immediate) {
    if (typeof FieldWindow !== 'undefined' && FieldWindow.isOpen && FieldWindow.isOpen()) {
      activeOverlay = null;
      if (typeof cl === 'function') cl(callback, immediate);
      else if (typeof callback === 'function') callback();
      return;
    }
    const ov = document.getElementById('journal-overlay-root');
    if (!ov || !ov.classList.contains('open')) {
      activeOverlay = activeOverlay === 'journal' ? null : activeOverlay;
      if (typeof callback === 'function') callback();
      return;
    }
    const card = ov.querySelector('.ov-modal-card');
    const finalize = () => {
      ov.classList.remove('open', 'closing');
      if (card) card.classList.remove('anim-in', 'anim-out');
      activeOverlay = null;
      if (typeof callback === 'function') callback();
    };
    if (immediate) {
      finalize();
      return;
    }
    if (card) {
      card.classList.remove('anim-in');
      card.classList.add('anim-out');
    }
    ov.classList.add('closing');
    setTimeout(finalize, 180);
  }

  function mapSelect(i) {
    if (typeof unl === 'function' && !unl(i)) {
      if (typeof toast === 'function') toast('Terkunci: Selesaikan pohon benua sebelumnya terlebih dahulu.');
      return;
    }

    // If clicking current continent, simply close the map without resetting coordinates!
    if (typeof S !== 'undefined' && S.cur === i) {
      closeMap();
      return;
    }

    // Teleporting to a different unlocked continent
    closeMap(() => {
      if (typeof enter === 'function') {
        enter(i);
      }
    });
  }

  function showMapTree(i, x, y) {
    const V = (typeof vit === 'function') ? vit(i) : null;
    const el = document.getElementById('map-ov-tree');
    if (!el || !V) return;

    const cnName = (typeof T !== 'undefined' && T.cn) ? T.cn[i] : ('Benua ' + (i+1));
    const cnSub = (typeof T !== 'undefined' && T.cnSub && T.cnSub[i]) ? T.cnSub[i] : '';
    el.innerHTML = `
      <b style="display:inline-flex;align-items:center;gap:6px;color:#f5db67;font-family:var(--f-title,'Pixellari',monospace)">${_ic('tree', 15, '#1fd0c4')} Yggdrasil — ${cnName}</b>
      ${cnSub ? `<div style="font-size:10px;color:#9eb4b8;margin-top:2px">${cnSub}</div>` : ''}
      <div style="margin-top:4px;font-size:12px">Vitalitas: <b style="color:${V.s[1]}">${V.s[0]}</b></div>
      <div class="hp" style="margin:5px 0">
        <i style="width:${V.p*100}%;background:linear-gradient(${V.s[1]},#062c34)"></i>
      </div>
      <small style="color:#c6ddd8">${typeof fmt === 'function' ? fmt(V.C.cnt) : V.C.cnt} / ${typeof fmt === 'function' ? fmt(CF.target[i]) : CF.target[i]} (${Math.round(V.p*100)}%)</small><br>
      <div style="display:flex;gap:6px;margin-top:6px">
        <button class="wood" onclick="Overlay.closeMap(()=>{ if(typeof pilOpen==='function') pilOpen(1); })" style="padding:4px 10px;font-size:11px">Buka Pohon</button>
        <button class="wood" onclick="Overlay.hideMapTree()" style="padding:4px 10px;font-size:11px">Tutup</button>
      </div>
    `;
    el.style.left = Math.min(66, Math.max(1, x/6.4 - 18)) + '%';
    el.style.top = Math.min(60, y/3.6 + 3) + '%';
    el.style.display = 'block';
  }

  function hideMapTree() {
    const el = document.getElementById('map-ov-tree');
    if (el) el.style.display = 'none';
  }

  /* =========================================================================
     3. SETTINGS OVERLAY WITH EASE-OUT
     ========================================================================= */
  function openSettings(tab) {
    injectStyles();
    if (curTut) abortTutorial();
    if (typeof window.openSettings === 'function') {
      window.openSettings(tab);
    }
    activeOverlay = 'settings';
  }

  function closeSettings(callback) {
    closePanel(callback);
    activeOverlay = null;
  }

  function toggleSettings() {
    if (activeOverlay === 'settings' || (typeof MO !== 'undefined' && MO)) {
      closeSettings();
    } else {
      openSettings();
    }
  }

  /* =========================================================================
     4. CODEX / CHEATSHEET OVERLAY
     ========================================================================= */
  function openCodex() {
    injectStyles();
    const cx = document.getElementById('cx');
    if (cx && typeof scr !== 'undefined' && scr === 'dg') {
      if (typeof cdxD === 'function') cdxD();
      activeOverlay = 'codex';
      return;
    }
    if (typeof FieldWindow !== 'undefined' && FieldWindow.open) {
      FieldWindow.open('codex');
      activeOverlay = 'codex';
      return;
    }
    if (typeof cdx === 'function') {
      cdx();
      activeOverlay = 'codex';
    }
  }

  function toggleCodex() {
    const cx = document.getElementById('cx');
    if ((cx && cx.style.display === 'block') || activeOverlay === 'codex') {
      if (cx && cx.style.display === 'block') {
        if (typeof cdxD === 'function') cdxD();
      } else {
        closePanel();
      }
      activeOverlay = null;
    } else {
      openCodex();
    }
  }

  /* =========================================================================
     5. INTERACTIVE SPOTLIGHT TUTORIAL SYSTEM
     ========================================================================= */
  let curElevatedEl = null;
  let curElevatedParent = null;
  let curElevatedParentPrevZ = '';

  function ensureTutorialElements() {
    let ov = document.getElementById('tut-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'tut-overlay';
      ov.innerHTML = `
        <svg id="tut-svg-mask" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">
          <path id="tut-cutout-path" fill-rule="evenodd" fill="rgba(6, 3, 12, 0.82)" style="pointer-events:auto" />
        </svg>
        <div id="tut-spotlight-ring" data-ui-el="overlay.tutorialRing"></div>
        <div id="tut-card" data-ui-el="overlay.tutorialCard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <span id="tut-badge" data-ui-el="overlay.tutorialBadge" style="display:inline-flex;align-items:center;gap:5px;font-size:10px;font-weight:bold;letter-spacing:1px;background:#3b2313;color:#f4d64b;border:1px solid #8b5e3c;padding:2px 8px;border-radius:0">
              ${_ic('target', 12, '#f4d64b')} PANDUAN PENTING
            </span>
            <div id="tut-dev-skip" style="display:none">
              <button onclick="Overlay.skipTutorial()" style="font-size:10px;padding:2px 6px;background:#5c201d;border:1px solid #9e2828;color:#fff2e8;cursor:pointer;border-radius:0">
                [Dev Skip]
              </button>
            </div>
          </div>
          <h4 id="tut-title" data-ui-el="overlay.tutorialTitle" style="margin:2px 0 6px;font-size:13.5px;color:#5c2f10;display:flex;align-items:center;gap:6px"></h4>
          <p id="tut-desc" data-ui-el="overlay.tutorialDesc" style="font-size:11.5px;line-height:1.42;color:#2a180c;margin:4px 0 8px"></p>
          <div id="tut-action-box" data-ui-el="overlay.tutorialActionBox" style="font-size:11px;padding:6px 8px;border-radius:0;background:#f6ead0;border:2px solid #8b5e3c;color:#234975;margin-bottom:8px;display:flex;align-items:center;gap:6px"></div>
          <div style="display:flex;justify-content:flex-end">
            <button id="tut-next-btn" data-ui-el="overlay.tutorialNextBtn" style="display:none;align-items:center;gap:5px;padding:5px 14px;font-size:11.5px;font-weight:bold;background:linear-gradient(180deg,#5c3a21 0%,#3b2415 100%);color:#fff2c6;border:2px solid #b8892d;border-radius:0;cursor:pointer" onclick="Overlay.nextTutorialStep()">
              Lanjut ${_ic('arrowRight', 12, '#fff2c6')}
            </button>
          </div>
        </div>
      `;
      const st = document.getElementById('st') || document.body;
      st.appendChild(ov);
    }
    return ov;
  }

  function startTutorial(tutConfig) {
    if (!tutConfig || !tutConfig.steps || !tutConfig.steps.length) return;
    if (curTut && curTut.id === tutConfig.id) return; // Prevent spam re-trigger of SAME tutorial
    if (curTut && curTut.id !== tutConfig.id) {
      finishTutorial(); // Cleanly close prior tutorial
    }
    injectStyles();

    // Player cannot skip; dev skip only visible if dev mode is enabled
    curTut = tutConfig;
    tutStepIdx = 0;

    const ov = ensureTutorialElements();
    ov.style.display = 'block';

    const devSkip = document.getElementById('tut-dev-skip');
    if (devSkip) {
      devSkip.style.display = (typeof dev !== 'undefined' && dev) ? 'block' : 'none';
    }

    renderTutorialStep();
    playSfx('chime');
  }

  function renderTutorialStep() {
    if (!curTut || tutStepIdx >= curTut.steps.length) {
      finishTutorial();
      return;
    }

    if (tutActionCleanup) {
      tutActionCleanup();
      tutActionCleanup = null;
    }
    if (curElevatedEl) {
      curElevatedEl.classList.remove('tut-elevated-target');
      curElevatedEl = null;
    }
    if (curElevatedParent) {
      curElevatedParent.style.zIndex = curElevatedParentPrevZ || '';
      curElevatedParent = null;
    }

    const step = curTut.steps[tutStepIdx];
    const targetEl = (typeof step.target === 'string') ? document.querySelector(step.target) : step.target;
    const stEl = document.getElementById('st') || document.body;

    const svgMask = document.getElementById('tut-svg-mask');
    const cutoutPath = document.getElementById('tut-cutout-path');
    const spotRing = document.getElementById('tut-spotlight-ring');
    const tutCard = document.getElementById('tut-card');
    const tutTitle = document.getElementById('tut-title');
    const tutDesc = document.getElementById('tut-desc');
    const tutAction = document.getElementById('tut-action-box');
    const nextBtn = document.getElementById('tut-next-btn');

    tutTitle.innerHTML = step.title || 'Langkah Tutorial';
    tutDesc.innerHTML = step.desc || '';
    tutAction.innerHTML = step.actionText || 'Silakan lakukan instruksi di atas.';

    const stRect = stEl.getBoundingClientRect();
    const sw = Math.round(stRect.width) || 960;
    const sh = Math.round(stRect.height) || 540;
    if (svgMask) {
      svgMask.setAttribute('viewBox', `0 0 ${sw} ${sh}`);
    }

    if (targetEl && stEl) {
      targetEl.classList.add('tut-elevated-target');
      curElevatedEl = targetEl;

      const parentModal = targetEl.closest('#pn') || targetEl.closest('#dg-combat');
      if (parentModal) {
        curElevatedParent = parentModal;
        curElevatedParentPrevZ = parentModal.style.zIndex;
        parentModal.style.zIndex = '101';
      }

      const tRect = targetEl.getBoundingClientRect();

      // Calculate relative position within #st
      const pad = step.padding || 6;
      const x = Math.max(0, Math.round(tRect.left - stRect.left - pad));
      const y = Math.max(0, Math.round(tRect.top - stRect.top - pad));
      const w = Math.round(tRect.width + pad * 2);
      const h = Math.round(tRect.height + pad * 2);

      // Update SVG cutout with evenodd hole & spotlight ring
      if (cutoutPath) {
        const pathD = `M 0 0 L ${sw} 0 L ${sw} ${sh} L 0 ${sh} Z M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
        cutoutPath.setAttribute('d', pathD);
      }
      if (spotRing) {
        spotRing.style.left = x + 'px';
        spotRing.style.top = y + 'px';
        spotRing.style.width = w + 'px';
        spotRing.style.height = h + 'px';
        spotRing.style.display = 'block';
      }

      // Position the guidance card near the target element taking screen ratio into consideration
      if (tutCard) {
        const tutW = Math.min(440, stRect.width - 24);
        const tutH = tutCard.offsetHeight || 135;

        const spaceBelow = stRect.height - (y + h);
        const spaceAbove = y;
        const spaceRight = stRect.width - (x + w);
        const spaceLeft = x;

        let top, left;

        // In 16:9 widescreen, prefer side-by-side or above/below based on available room
        if (spaceBelow >= tutH + 16) {
          top = y + h + 10;
          left = x + w / 2 - tutW / 2;
        } else if (spaceAbove >= tutH + 16) {
          top = y - tutH - 10;
          left = x + w / 2 - tutW / 2;
        } else if (spaceRight >= tutW + 20) {
          top = y + h / 2 - tutH / 2;
          left = x + w + 14;
        } else if (spaceLeft >= tutW + 20) {
          top = y + h / 2 - tutH / 2;
          left = x - tutW - 14;
        } else {
          top = spaceBelow >= spaceAbove ? (y + h + 8) : (y - tutH - 8);
          left = x + w / 2 - tutW / 2;
        }

        // Strict boundary clamp so card NEVER overflows or clips out of #st
        top = Math.max(8, Math.min(stRect.height - tutH - 8, top));
        left = Math.max(8, Math.min(stRect.width - tutW - 8, left));

        tutCard.style.top = top + 'px';
        tutCard.style.left = left + 'px';
        tutCard.style.transform = 'none';
      }
    } else {
      // Full center card if no specific target
      if (cutoutPath) {
        cutoutPath.setAttribute('d', `M 0 0 L ${sw} 0 L ${sw} ${sh} L 0 ${sh} Z`);
      }
      if (spotRing) spotRing.style.display = 'none';
      if (tutCard) {
        tutCard.style.left = '50%';
        tutCard.style.top = '50%';
        tutCard.style.transform = 'translate(-50%, -50%)';
      }
    }

    // Handle requirement: Action-based or Button-based
    if (step.requiresAction && typeof step.setupAction === 'function') {
      nextBtn.style.display = 'none';
      tutActionCleanup = step.setupAction(() => {
        // Action verified! Show success cue and automatically proceed
        tutAction.innerHTML = `<b style="color:#2d633b;display:inline-flex;align-items:center;gap:5px">${_ic('check', 13, '#2d633b')} Sempurna! Aksi berhasil dicoba.</b>`;
        playSfx('correct');
        setTimeout(() => {
          nextTutorialStep();
        }, 350);
      });
    } else {
      nextBtn.style.display = 'inline-flex';
      const isLast = tutStepIdx === curTut.steps.length - 1;
      nextBtn.innerHTML = step.btnText || (isLast ? `Selesai ${_ic('check', 12, '#fff2c6')}` : `Lanjut ${_ic('arrowRight', 12, '#fff2c6')}`);
    }
  }

  function nextTutorialStep() {
    tutStepIdx++;
    renderTutorialStep();
  }

  function abortTutorial() {
    if (tutActionCleanup) {
      tutActionCleanup();
      tutActionCleanup = null;
    }
    if (curElevatedEl) {
      curElevatedEl.classList.remove('tut-elevated-target');
      curElevatedEl = null;
    }
    if (curElevatedParent) {
      curElevatedParent.style.zIndex = curElevatedParentPrevZ || '';
      curElevatedParent = null;
    }
    const cutoutPath = document.getElementById('tut-cutout-path');
    if (cutoutPath) cutoutPath.setAttribute('d', '');
    const spotRing = document.getElementById('tut-spotlight-ring');
    if (spotRing) spotRing.style.display = 'none';
    const ov = document.getElementById('tut-overlay');
    if (ov) ov.style.display = 'none';
    curTut = null;
  }

  function skipTutorial() {
    finishTutorial();
  }

  function finishTutorial() {
    const doneCb = curTut && curTut.onComplete;
    abortTutorial();
    if (doneCb) {
      doneCb();
    }
  }

  /* =========================================================================
     6. PRE-CONFIGURED INTERACTIVE SPOTLIGHT TUTORIALS
     ========================================================================= */
  function startSliderTutorial(onDone) {
    startTutorial({
      id: 'slider_tut',
      steps: [
        {
          target: '#pz-range',
          padding: 8,
          title: `${_ic('sliders', 15, '#5c2f10')} Slider Sudut (θ)`,
          desc: 'Geser untuk mengubah sudut θ dan melihat perubahan segitiga secara langsung.',
          actionText: `${_ic('arrowRight', 12, '#234975')} <b>Aksi:</b> Geser slider ke kiri atau kanan.`,
          requiresAction: true,
          setupAction: (done) => {
            const rng = document.getElementById('pz-range');
            const num = document.getElementById('pz-num');
            if (!rng && !num) { done(); return () => {}; }
            let completed = false;
            const trigger = () => {
              if (completed) return;
              completed = true;
              done();
            };
            const onInput = () => trigger();
            if (rng) {
              rng.addEventListener('input', onInput);
              rng.addEventListener('change', onInput);
              rng.addEventListener('pointerup', onInput);
            }
            if (num) {
              num.addEventListener('input', onInput);
              num.addEventListener('change', onInput);
            }
            return () => {
              if (rng) {
                rng.removeEventListener('input', onInput);
                rng.removeEventListener('change', onInput);
                rng.removeEventListener('pointerup', onInput);
              }
              if (num) {
                num.removeEventListener('input', onInput);
                num.removeEventListener('change', onInput);
              }
            };
          }
        },
        {
          target: '#pzv',
          padding: 8,
          title: `${_ic('triangleRuler', 15, '#5c2f10')} Nilai Sisi & Rasio`,
          desc: 'Perhatikan panjang sisi (depan, samping, miring) serta nilai sin, cos, tan.',
          actionText: 'Amati perubahan nilai pada diagram.',
          requiresAction: false
        },
        {
          target: '#pn button[id^="ob"]',
          padding: 8,
          title: `${_ic('feather', 15, '#5c2f10')} Jawab Soal`,
          desc: 'Pilih jawaban yang sesuai dengan nilai pada diagram segitiga.',
          actionText: 'Klik jawaban yang benar.',
          requiresAction: false
        }
      ],
      onComplete: () => {
        if (typeof S !== 'undefined') {
          S.seenTutSlider = 1;
          if (typeof save === 'function') save();
        }
        if (typeof onDone === 'function') onDone();
      }
    });
  }

  function startCombatTutorial(onDone) {
    startTutorial({
      id: 'combat_tut',
      steps: [
        {
          target: '#cards',
          padding: 8,
          title: `${_ic('crossedSwords', 15, '#5c2f10')} Musuh Menyerang`,
          desc: 'Baris atas menampilkan musuh, HP, sisa waktu serangan, dan nomor target.',
          actionText: `${_ic('arrowRight', 12, '#234975')} <b>Aksi:</b> Klik salah satu kotak musuh untuk memilih target.`,
          requiresAction: true,
          setupAction: (done) => {
            const cards = document.getElementById('cards');
            if (!cards) { done(); return () => {}; }
            let completed = false;
            const trigger = () => {
              if (completed) return;
              completed = true;
              done();
            };
            const onSelect = () => trigger();
            cards.addEventListener('pointerdown', onSelect);
            cards.addEventListener('click', onSelect);
            return () => {
              cards.removeEventListener('pointerdown', onSelect);
              cards.removeEventListener('click', onSelect);
            };
          }
        },
        {
          target: '#ans',
          padding: 8,
          title: `${_ic('sparkle', 15, '#5c2f10')} Soal Pertarungan`,
          desc: 'Jawab soal sebelum waktu serangan habis untuk mengurangi HP musuh.',
          actionText: 'Jawab soal dengan tepat.',
          requiresAction: false
        },
        {
          target: '#ans .flee',
          padding: 6,
          title: `${_ic('wind', 15, '#5c2f10')} Tombol Kabur [F]`,
          desc: 'Tekan <b>[F]</b> atau klik tombol Kabur jika terdesak (−HP kecil).',
          actionText: 'Tekan F jika ingin kabur.',
          requiresAction: false
        }
      ],
      onComplete: () => {
        if (typeof S !== 'undefined') {
          S.seenTutCombat = 1;
          if (typeof save === 'function') save();
        }
        if (typeof onDone === 'function') onDone();
      }
    });
  }

  function startDungeonExplorationTutorial(onDone) {
    const chestSvg = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getChestSVG) ? MathgicIcons.getChestSVG(56) : _ic('relic', 36, '#7a4f0d');
    const exitSvg = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getExitDoorSVG) ? MathgicIcons.getExitDoorSVG(56) : _ic('archway', 36, '#234975');
    const potSvg = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getPotionSVG) ? MathgicIcons.getPotionSVG(42) : _ic('droplet', 32, '#2d633b');
    const spkSvg = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getSpikesSVG) ? MathgicIcons.getSpikesSVG(42) : _ic('warn', 32, '#9e2828');

    startTutorial({
      id: 'dungeon_tut',
      steps: [
        {
          target: '#dg-top',
          padding: 8,
          title: `${_ic('compass', 15, '#5c2f10')} Status Dungeon`,
          desc: '<b>Target:</b> Minimal <b>60 Poin</b> untuk Clear.<br><b>Darah (HP):</b> Jika HP 0, run gagal dan poin hangus.',
          actionText: 'Pantau HP dan target poin di bar atas.',
          requiresAction: false,
          btnText: `Lanjut ${_ic('arrowRight', 12, '#fff2c6')}`
        },
        {
          target: null,
          title: `${_ic('relic', 15, '#5c2f10')} Peti Harta`,
          desc: `<div style="display:flex;align-items:center;gap:12px;margin:6px 0;background:#e6d2aa;padding:6px 10px;border-radius:0;border:2px solid #8b5e3c">
            ${chestSvg}
            <div style="text-align:left">
              <b style="color:#5c2f10;font-size:12px">Peti Harta Karun</b>
              <div style="font-size:11px;color:#2a180c;margin-top:1px">Kotak emas berisi poin.</div>
            </div>
          </div>
          <b>Cara Ambil:</b> Berdiri diam di atas peti selama <b>1.5 detik</b>.`,
          actionText: 'Ambil peti di labirin untuk menambah poin.',
          requiresAction: false,
          btnText: `Paham Peti ${_ic('arrowRight', 12, '#fff2c6')}`
        },
        {
          target: null,
          title: `${_ic('archway', 15, '#5c2f10')} Pintu EXIT`,
          desc: `<div style="display:flex;align-items:center;gap:12px;margin:6px 0;background:#e6d2aa;padding:6px 10px;border-radius:0;border:2px solid #8b5e3c">
            ${exitSvg}
            <div style="text-align:left">
              <b style="color:#5c2f10;font-size:12px">Pintu Keluar Emas ("EXIT")</b>
              <div style="font-size:11px;color:#2a180c;margin-top:1px">Portal batu bercahaya emas.</div>
            </div>
          </div>
          <b>Fungsi:</b> Simpan seluruh poin & selesaikan tier.<br>
          <b>Cara Kabur:</b> Berdiri di ubin EXIT selama <b>1.5 Detik</b>.<br>
          <b>Navigasi:</b> Ikuti panah penunjuk emas di tepi layar.`,
          actionText: 'Kabur lewat EXIT sebelum HP habis agar poin tersimpan!',
          requiresAction: false,
          btnText: `Paham EXIT ${_ic('arrowRight', 12, '#fff2c6')}`
        },
        {
          target: null,
          title: `${_ic('droplet', 15, '#234975')} Potion & Rintangan`,
          desc: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0">
            <div style="background:#e6f0df;border:2px solid #2d633b;border-radius:0;padding:6px 8px;display:flex;align-items:center;gap:8px">
              ${potSvg}
              <div style="font-size:10.5px;color:#1e4028;text-align:left"><b>Potion (+25 HP):</b><br>Sentuh botol hijau untuk isi darah.</div>
            </div>
            <div style="background:#f5dcd9;border:2px solid #9e2828;border-radius:0;padding:6px 8px;display:flex;align-items:center;gap:8px">
              ${spkSvg}
              <div style="font-size:10.5px;color:#661a1a;text-align:left"><b>Duri (−10 HP):</b><br>Hindari duri lantai perak.</div>
            </div>
          </div>
          <b>Musuh:</b> Sentuh untuk bertarung. Tekan <b>[F]</b> untuk kabur.`,
          actionText: 'WASD / Panah: Jalan · Shift / Spasi: Dash',
          requiresAction: false,
          btnText: `Mulai Ekspedisi ${_ic('crossedSwords', 13, '#fff2c6')}`
        }
      ],
      onComplete: () => {
        if (typeof S !== 'undefined') {
          S.seenTutDungeon = 1;
          if (typeof save === 'function') save();
        }
        if (typeof onDone === 'function') onDone();
      }
    });
  }

  function applyLayoutConfig() {
    if (typeof document === 'undefined' || !document.head) return;
    const u = CONFIG.ui || {};
    let st = document.getElementById('mathgic-overlay-layout-vars');
    if (!st) {
      st = document.createElement('style');
      st.id = 'mathgic-overlay-layout-vars';
      document.head.appendChild(st);
    }
    const mOx = Number(u.modalOffsetX || 0);
    const mOy = Number(u.modalOffsetY || 0);
    const mSc = Number(u.modalScale != null ? u.modalScale : 1);
    const tOx = Number(u.tutorialOffsetX || 0);
    const tOy = Number(u.tutorialOffsetY || 0);
    const mTf = (mOx || mOy || mSc !== 1)
      ? `.ov-modal-card:not(.ov-map-fullscreen){transform:translate(calc(-50% + ${mOx}px),calc(-50% + ${mOy}px)) scale(${mSc});}` : '';
    const tTf = (tOx || tOy)
      ? `#tut-card{margin-left:${tOx}px;margin-top:${tOy}px;}` : '';
    st.textContent = `
      :root {
        --ov-modal-max-w: ${Number(u.modalMaxWidthPx || 720)}px;
        --ov-map-pad-y: ${Number(u.mapTopbarPadY != null ? u.mapTopbarPadY : 10)}px;
        --ov-map-pad-x: ${Number(u.mapTopbarPadX != null ? u.mapTopbarPadX : 20)}px;
        --ov-tut-w: ${Number(u.tutorialCardWidthPx || 440)}px;
      }
      ${mTf}
      ${tTf}
      #map-ov-svg-wrap .wm-stage { max-width: ${Number(u.worldMapMaxWidthPx || 1040)}px; }
    `;
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements(document, { moduleKeys: ['overlay'] });
    }
  }

  return {
    CONFIG,
    applyLayoutConfig,
    showPanel,
    closePanel,
    openMap,
    closeMap,
    toggleMap,
    openJournalHub,
    closeJournalHub,
    mapSelect,
    showMapTree,
    hideMapTree,
    openSettings,
    closeSettings,
    toggleSettings,
    openCodex,
    toggleCodex,
    startTutorial,
    nextTutorialStep,
    skipTutorial,
    abortTutorial,
    startSliderTutorial,
    startCombatTutorial,
    startDungeonExplorationTutorial,
    isTutorialActive: () => Boolean(curTut),
    getActive: () => activeOverlay,
    isMapOpen: () => activeOverlay === 'map',
    isJournalOpen: () => activeOverlay === 'journal' || Boolean(typeof FieldWindow !== 'undefined' && FieldWindow.isOpen && FieldWindow.isOpen())
  };
})();

if (typeof window !== 'undefined') {
  window.Overlay = Overlay;
}
