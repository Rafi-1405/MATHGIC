/**
 * ui_layout_config.js - Shared Top-Level UI Size, Scale & Position Configuration
 *
 * Edit values inside CONFIG below to tune panel dimensions, scale multipliers,
 * screen offsets, grid columns, paddings, and HUD placement across every UI module.
 * All debuggers in ASSETS_DEBUG/ can adjust these live and export updated JSON.
 */
const UILayoutConfig = (() => {
  const CONFIG = {
    modal: {
      scale: 1,
      maxWidthPx: 660,
      heightPx: 420,
      maxHeightVh: 78,
      offsetX: 0,
      offsetY: 22,
      paddingX: 18,
      paddingY: 14,
      bodyGapPx: 6,
      footerGapPx: 6,
      footerPaddingTopPx: 6,
      fontScale: 1
    },
    overworldHud: {
      scale: 1,
      topPx: 0,
      paddingX: 14,
      paddingY: 8,
      gapPx: 10,
      panelHeightPx: 54,
      energyMinWidthPx: 214,
      energyMaxWidthPx: 316,
      questMaxWidthPx: 340,
      buttonHeightPx: 34,
      toastTopPx: 68,
      toastOffsetX: 0,
      ctrlHintBottomPx: 8,
      ctrlHintLeftPx: 8
    },
    dungeonHud: {
      topBarTopPx: 6,
      topBarSidePx: 8,
      topBarHeightPx: 48,
      topBarScale: 1,
      minimapTopPx: 58,
      minimapLeftPx: 8,
      minimapWidthPx: 120,
      minimapHeightPx: 90,
      minimapScale: 1,
      combatWidthPx: 720,
      combatBottomPx: 8,
      combatOffsetX: 0,
      combatScale: 1,
      codexDrawerTopPx: 58,
      codexDrawerRightPx: 8,
      codexDrawerWidthPx: 264,
      hintBottomPx: 8
    },
    mainMenu: {
      scale: 1,
      headerHeightPct: 10.5,
      footerHeightPct: 7.5,
      cameraWidthPct: 76,
      cameraOffsetX: 0,
      cameraOffsetY: 0,
      zoomDesktop: 2.15,
      zoomCompact: 1.55,
      zoomDepthGhost: 1.48,
      subRoomMinPct: 26,
      subRoomMaxPct: 48,
      subRoomWidePct: 55,
      subRoomHeightPct: 86,
      subRoomTopPct: 50,
      subRoomLeftWidePct: 70.5,
      subRoomRightWidePct: 29.5,
      subRoomCenterWidePct: 49.5,
      ghostWidthPct: 15,
      ghostMaxHeightPct: 86,
      ghostLeftPct: 32.5,
      ghostRightPct: 67.0,
      ghostCenterPct: 11.5,
      ghostTopPct: 50,
      leanDepthMult: 1.32,
      centerSwingLeanX: 0.37,
      centerSwingLeanY: 0
    },
    shop: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      gridCols: 2,
      gridGapPx: 7,
      cardPaddingX: 9,
      cardPaddingY: 7,
      slotCols: 3,
      skillCols: 3,
      fontScale: 1
    },
    dailyQuests: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      questCols: 3,
      gridGapPx: 6,
      streakPaddingY: 5,
      cardPaddingPx: 7,
      fontScale: 1
    },
    pillarHub: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      affinityCols: 3,
      archetypeCols: 3,
      gridGapPx: 7,
      cardPaddingPx: 8,
      fontScale: 1
    },
    socialHub: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      leaderboardCols: 2,
      titlesCols: 2,
      rowGapPx: 4,
      rowPaddingX: 7,
      rowPaddingY: 4,
      hallPostsPerPage: 2,
      fontScale: 1
    },
    rematch: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      gridCols: 2,
      gridGapPx: 6,
      cardPaddingX: 9,
      cardPaddingY: 6,
      fontScale: 1
    },
    wardrobe: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      previewSizePx: 54,
      gridCols: 3,
      gridGapPx: 6,
      cardPaddingPx: 6,
      loginStripCols: 7,
      fontScale: 1
    },
    progression: {
      routeScale: 1,
      routeOffsetX: 0,
      routeOffsetY: 0,
      routeCols: 2,
      routeGapPx: 5,
      spotlightWidthPx: 540,
      spotlightScale: 1,
      spotlightOffsetX: 0,
      spotlightOffsetY: 0,
      toastBottomPx: 56,
      toastRightPx: 14,
      toastMaxWidthPx: 360,
      toastScale: 1
    },
    theta: {
      dockWidthPx: 288,
      dockHeightPx: 66,
      dockBottomPx: 12,
      dockLeftPx: 12,
      dockScale: 1,
      avatarSizePx: 38,
      guideScale: 1,
      guideOffsetX: 0,
      guideOffsetY: 0,
      topicBoxHeightPx: 88,
      fontScale: 1
    },
    overlay: {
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
    coreModals: {
      settingsScale: 1,
      settingsOffsetX: 0,
      settingsOffsetY: 0,
      achievementsCols: 2,
      achievementsGapPx: 6,
      achievementsPerPage: 6,
      codexPerPage: 4,
      reviewPerPage: 2,
      pillarAltarMaxWidthPx: 840,
      pillarAltarScale: 1,
      pillarAltarOffsetY: 0
    }
  };

  const DEFAULTS = JSON.parse(JSON.stringify(CONFIG));

  function cloneVal(v) {
    return (v !== null && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
  }

  function get(section) {
    if (!section) return CONFIG;
    return CONFIG[section] || null;
  }

  function set(path, value) {
    const parts = String(path || '').split('.').filter(Boolean);
    if (!parts.length) return false;
    let cur = CONFIG;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
    return true;
  }

  function reset(section) {
    if (section && DEFAULTS[section]) {
      CONFIG[section] = cloneVal(DEFAULTS[section]);
    } else if (!section) {
      Object.keys(DEFAULTS).forEach(k => {
        CONFIG[k] = cloneVal(DEFAULTS[k]);
      });
    }
    if (typeof document !== 'undefined') apply();
    return CONFIG;
  }

  function exportJSON(section) {
    if (section && CONFIG[section]) return JSON.stringify(CONFIG[section], null, 2);
    return JSON.stringify(CONFIG, null, 2);
  }

  function syncTo(section, targetObj) {
    const src = CONFIG[section];
    if (!src || !targetObj || typeof targetObj !== 'object') return targetObj;
    Object.keys(src).forEach(k => {
      if (src[k] !== undefined) targetObj[k] = src[k];
    });
    return targetObj;
  }

  function mergeFrom(section, sourceObj) {
    if (!section || !sourceObj || typeof sourceObj !== 'object') return;
    if (!CONFIG[section] || typeof CONFIG[section] !== 'object') CONFIG[section] = {};
    Object.keys(sourceObj).forEach(k => {
      if (sourceObj[k] !== undefined) CONFIG[section][k] = sourceObj[k];
    });
  }

  function buildPanelStyleAttr(sectionCfg, extra) {
    if (!sectionCfg) return '';
    const parts = [];
    const sx = Number(sectionCfg.offsetX || 0);
    const sy = Number(sectionCfg.offsetY || 0);
    const sc = Number(sectionCfg.scale != null ? sectionCfg.scale : 1);
    const fs = Number(sectionCfg.fontScale != null ? sectionCfg.fontScale : 1);
    if (sx !== 0 || sy !== 0 || sc !== 1) {
      parts.push(`transform:translate(${sx}px,${sy}px) scale(${sc});transform-origin:center center`);
    }
    if (fs !== 1) {
      parts.push(`font-size:${(fs * 100).toFixed(1)}%`);
    }
    if (extra) parts.push(extra);
    return parts.join(';');
  }

  function buildGridCols(cols) {
    const n = Math.max(1, Math.round(Number(cols) || 1));
    if (n === 1) return '1fr';
    if (n === 2) return '1fr 1fr';
    if (n === 3) return '1fr 1fr 1fr';
    return `repeat(${n},minmax(0,1fr))`;
  }

  function buildCssText() {
    const m = CONFIG.modal;
    const h = CONFIG.overworldHud;
    const d = CONFIG.dungeonHud;
    const p = CONFIG.progression;
    const t = CONFIG.theta;
    const o = CONFIG.overlay;

    const pnTransform = `translate(calc(-50% + ${m.offsetX}px), calc(-50% + ${m.offsetY}px))` +
      (m.scale !== 1 ? ` scale(${m.scale})` : '');
    const hudTransform = h.scale !== 1 ? `transform:scale(${h.scale});transform-origin:top center;` : '';
    const tstTransform = `translateX(calc(-50% + ${h.toastOffsetX}px))`;
    const spotlightTransform = (p.spotlightOffsetX !== 0 || p.spotlightOffsetY !== 0 || p.spotlightScale !== 1)
      ? `transform:translate(${p.spotlightOffsetX}px, ${p.spotlightOffsetY}px) scale(${p.spotlightScale});transform-origin:center center;`
      : '';
    const toastStackTransform = p.toastScale !== 1 ? `transform:scale(${p.toastScale});transform-origin:bottom right;` : '';
    const thetaDockTransform = t.dockScale !== 1 ? `transform:scale(${t.dockScale});transform-origin:bottom left;` : '';
    const combatTransform = `translateX(calc(-50% + ${d.combatOffsetX}px))` +
      (d.combatScale !== 1 ? ` scale(${d.combatScale});transform-origin:bottom center` : '');

    return `
      #pn {
        top: 50%;
        transform: ${pnTransform};
        padding: ${m.paddingY}px ${m.paddingX}px;
        ${m.fontScale !== 1 ? `font-size: calc(var(--fs, 15px) * ${m.fontScale});` : ''}
      }
      .ui-fixed-panel {
        max-width: ${m.maxWidthPx}px;
        height: min(${m.heightPx}px, calc(${m.maxHeightVh}vh - 24px));
      }
      .mm-inline-host .ui-fixed-panel {
        max-width: 100%;
        height: 100%;
      }
      .ui-fixed-body {
        gap: ${m.bodyGapPx}px;
      }
      .ui-fixed-footer {
        gap: ${m.footerGapPx}px;
        padding-top: ${m.footerPaddingTopPx}px;
      }

      #hud {
        top: ${h.topPx}px;
        padding: ${h.paddingY}px ${h.paddingX}px;
        gap: ${h.gapPx}px;
        ${hudTransform}
      }
      .hud-panel { height: ${h.panelHeightPx}px; }
      .hud-energy { min-width: ${h.energyMinWidthPx}px; max-width: ${h.energyMaxWidthPx}px; }
      .hud-quest { max-width: ${h.questMaxWidthPx}px; }
      .hud-mcoin-box, .hud-shard-box, .hud-btn, .hud-btn-icon { height: ${h.buttonHeightPx}px; }
      .hud-btn-icon { width: ${h.buttonHeightPx}px; }
      #tst { top: ${h.toastTopPx}px !important; transform: ${tstTransform} !important; }
      #world-ctrl-hint { bottom: ${h.ctrlHintBottomPx}px !important; left: ${h.ctrlHintLeftPx}px !important; }

      #dg-top {
        top: ${d.topBarTopPx}px !important;
        left: ${d.topBarSidePx}px !important;
        right: ${d.topBarSidePx}px !important;
        height: ${d.topBarHeightPx}px !important;
        ${d.topBarScale !== 1 ? `transform:scale(${d.topBarScale});transform-origin:top center;` : ''}
      }
      #dg-mm-box {
        top: ${d.minimapTopPx}px !important;
        left: ${d.minimapLeftPx}px !important;
        ${d.minimapScale !== 1 ? `transform:scale(${d.minimapScale});transform-origin:top left;` : ''}
      }
      #dg-mm-box #mm {
        width: ${d.minimapWidthPx}px !important;
        height: ${d.minimapHeightPx}px !important;
      }
      #dg-combat {
        width: min(${d.combatWidthPx}px, calc(100% - 16px)) !important;
        bottom: ${d.combatBottomPx}px !important;
        transform: ${combatTransform} !important;
      }
      #dh #cx {
        top: ${d.codexDrawerTopPx}px !important;
        right: ${d.codexDrawerRightPx}px !important;
        width: min(${d.codexDrawerWidthPx}px, calc(100% - 16px)) !important;
      }
      #dg-hint-banner { bottom: ${d.hintBottomPx}px !important; }

      #unlock-toast-stack {
        bottom: ${p.toastBottomPx}px;
        right: ${p.toastRightPx}px;
        max-width: min(${p.toastMaxWidthPx}px, calc(100% - 28px));
        ${toastStackTransform}
      }
      .spotlight-card {
        width: min(${p.spotlightWidthPx}px, 100%);
        ${spotlightTransform}
      }

      #theta-dock {
        width: min(${t.dockWidthPx}px, calc(100% - 24px));
        height: ${t.dockHeightPx}px;
        bottom: ${t.dockBottomPx}px;
        left: ${t.dockLeftPx}px;
        ${thetaDockTransform}
      }
      .theta-dock-avatar {
        width: ${t.avatarSizePx}px;
        height: ${t.avatarSizePx}px;
      }

      .wm-stage {
        max-width: ${o.worldMapMaxWidthPx}px;
      }
    `;
  }

  function apply(targetDoc) {
    if (typeof document === 'undefined' && !targetDoc) return;
    const doc = targetDoc || document;
    if (!doc || !doc.head) return;
    let st = doc.getElementById('mathgic-ui-layout-vars');
    if (!st) {
      st = doc.createElement('style');
      st.id = 'mathgic-ui-layout-vars';
      doc.head.appendChild(st);
    }
    st.textContent = buildCssText();

    if (typeof MainMenu !== 'undefined' && MainMenu && MainMenu.applyLayoutConfig) {
      MainMenu.applyLayoutConfig();
    }
    if (typeof Overlay !== 'undefined' && Overlay && Overlay.applyLayoutConfig) {
      Overlay.applyLayoutConfig();
    }
  }

  return {
    CONFIG,
    DEFAULTS,
    get,
    set,
    reset,
    exportJSON,
    syncTo,
    mergeFrom,
    buildPanelStyleAttr,
    buildGridCols,
    buildCssText,
    apply
  };
})();

if (typeof window !== 'undefined') window.UILayoutConfig = UILayoutConfig;
if (typeof globalThis !== 'undefined') globalThis.UILayoutConfig = UILayoutConfig;
if (typeof module !== 'undefined' && module.exports) module.exports = UILayoutConfig;
