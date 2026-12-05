/**
 * ui_layout_config.js - Shared Top-Level UI Size, Scale & Position Configuration
 *
 * Dual-layer system (group × element):
 * 1. CONFIG.<group> entries hold group-level master multipliers and grid metrics.
 * 2. CONFIG.ELEMENTS.<module> holds per-element surgical layout & style controls
 *    (anchor, x, y, scale, scaleX, scaleY, width, height, fontSize, letterSpacing,
 *     rotation, opacity, visible, zIndex) for every visible UI element.
 *
 * Defaults match the current layout 1:1 so nothing moves until edited.
 */
const UILayoutConfig = (() => {
  const ANCHORS = [
    'top-left',
    'top-center',
    'top-right',
    'center-left',
    'center',
    'center-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
  ];

  const ANCHOR_ORIGIN = {
    'top-left': '0% 0%',
    'top-center': '50% 0%',
    'top-right': '100% 0%',
    'center-left': '0% 50%',
    center: '50% 50%',
    'center-right': '100% 50%',
    'bottom-left': '0% 100%',
    'bottom-center': '50% 100%',
    'bottom-right': '100% 100%',
  };

  function makeElementDefaults(kind, overrides) {
    const out = {
      anchor: 'center',
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      opacity: 1,
      visible: true,
      zIndex: 0,
    };
    if (['box', 'bar', 'ring', 'canvas', 'needle', 'button', 'icon'].includes(kind)) {
      out.scaleX = 1;
      out.scaleY = 1;
      out.width = 0;
      out.height = 0;
    }
    if (['text', 'button', 'badge'].includes(kind)) {
      out.fontSize = 0;
      out.letterSpacing = 0;
    }
    if (overrides && typeof overrides === 'object') {
      Object.assign(out, overrides);
    }
    return out;
  }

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
      fontScale: 1,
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
      ctrlHintLeftPx: 8,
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
      hintBottomPx: 8,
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
      centerSwingLeanY: 0,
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
      fontScale: 1,
    },
    dailyQuests: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      questCols: 3,
      gridGapPx: 6,
      streakPaddingY: 5,
      cardPaddingPx: 7,
      fontScale: 1,
    },
    pillarHub: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      affinityCols: 3,
      archetypeCols: 3,
      gridGapPx: 7,
      cardPaddingPx: 8,
      fontScale: 1,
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
      fontScale: 1,
    },
    rematch: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      gridCols: 2,
      gridGapPx: 6,
      cardPaddingX: 9,
      cardPaddingY: 6,
      fontScale: 1,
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
      fontScale: 1,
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
      toastScale: 1,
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
      fontScale: 1,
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
      worldMapMaxWidthPx: 1040,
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
      pillarAltarOffsetY: 0,
    },
    ELEMENTS: {
      overworldHud: {
        energyPanel: makeElementDefaults('box', { anchor: 'top-left' }),
        energyIcon: makeElementDefaults('icon', { anchor: 'center' }),
        energyLabel: makeElementDefaults('text', { anchor: 'top-left' }),
        energyBar: makeElementDefaults('bar', { anchor: 'bottom-center' }),
        questPanel: makeElementDefaults('box', { anchor: 'top-center' }),
        questIcon: makeElementDefaults('icon', { anchor: 'center' }),
        questText: makeElementDefaults('text', { anchor: 'center-left' }),
        questBadge: makeElementDefaults('badge', { anchor: 'center-right' }),
        menuPanel: makeElementDefaults('box', { anchor: 'top-right' }),
        mcoinBox: makeElementDefaults('badge', { anchor: 'center' }),
        shardBox: makeElementDefaults('badge', { anchor: 'center' }),
        fieldBookBtn: makeElementDefaults('button', { anchor: 'center' }),
        compassBtn: makeElementDefaults('button', { anchor: 'center' }),
        compassNotifBadge: makeElementDefaults('badge', { anchor: 'top-right' }),
        collapseBtn: makeElementDefaults('button', { anchor: 'center' }),
        worldCtrlHint: makeElementDefaults('box', { anchor: 'bottom-left', x: 8, y: 8, zIndex: 9 }),
        overworldToast: makeElementDefaults('box', {
          anchor: 'top-center',
          x: 0,
          y: 68,
          zIndex: 45,
        }),
      },
      dungeonHud: {
        topBar: makeElementDefaults('box', { anchor: 'top-center', x: 0, y: 6, zIndex: 4 }),
        vitalsPanel: makeElementDefaults('box', { anchor: 'top-left' }),
        hpBar: makeElementDefaults('bar', { anchor: 'center-left' }),
        dashBar: makeElementDefaults('bar', { anchor: 'center-left' }),
        statusBanner: makeElementDefaults('box', { anchor: 'top-center' }),
        targetStat: makeElementDefaults('text', { anchor: 'center' }),
        timerStat: makeElementDefaults('text', { anchor: 'center' }),
        threatMeter: makeElementDefaults('bar', { anchor: 'center-right' }),
        actionMenu: makeElementDefaults('box', { anchor: 'top-right' }),
        minimapBox: makeElementDefaults('box', { anchor: 'top-left', x: 8, y: 58, zIndex: 4 }),
        minimapCanvas: makeElementDefaults('canvas', {
          anchor: 'top-left',
          width: 120,
          height: 90,
        }),
        codexDrawer: makeElementDefaults('box', {
          anchor: 'top-right',
          x: 8,
          y: 58,
          width: 264,
          zIndex: 16,
        }),
        combatPanel: makeElementDefaults('box', {
          anchor: 'bottom-center',
          x: 0,
          y: 8,
          width: 720,
          zIndex: 10,
        }),
        enemyCardsHeader: makeElementDefaults('text', { anchor: 'top-center' }),
        enemyCardsRow: makeElementDefaults('box', { anchor: 'center' }),
        answerPrompt: makeElementDefaults('box', { anchor: 'center-left' }),
        answerKeypad: makeElementDefaults('box', { anchor: 'center-right' }),
        hintBanner: makeElementDefaults('box', { anchor: 'bottom-center', x: 0, y: 8, zIndex: 4 }),
      },
      coreModals: {
        modalPanel: makeElementDefaults('box', { anchor: 'center' }),
        modalTitle: makeElementDefaults('text', { anchor: 'top-center' }),
        modalBody: makeElementDefaults('box', { anchor: 'center' }),
        modalFooter: makeElementDefaults('box', { anchor: 'bottom-center' }),
        settingsAudioCard: makeElementDefaults('box', { anchor: 'top-left' }),
        settingsDisplayCard: makeElementDefaults('box', { anchor: 'top-right' }),
        settingsKeysCard: makeElementDefaults('box', { anchor: 'bottom-center' }),
        achievementsGrid: makeElementDefaults('box', { anchor: 'center' }),
        codexFormulaList: makeElementDefaults('box', { anchor: 'center' }),
        reviewCardsList: makeElementDefaults('box', { anchor: 'center' }),
        pillarAltarCard: makeElementDefaults('box', { anchor: 'center' }),
        pillarAltarHeader: makeElementDefaults('box', { anchor: 'top-center' }),
        pillarAltarWave: makeElementDefaults('box', { anchor: 'center' }),
        pillarAltarNote: makeElementDefaults('text', { anchor: 'bottom-center' }),
      },
    },
  };

  const DEFAULTS = JSON.parse(JSON.stringify(CONFIG));
  const ELEMENT_REGISTRY = {};
  const MODULE_INFO = {};
  const ELEMENT_DEFAULTS = {};

  function cloneVal(v) {
    return v !== null && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
  }

  function registerModuleElements(moduleKey, elementsObj, metaList, moduleInfo) {
    if (!moduleKey || !elementsObj) return;
    if (CONFIG.ELEMENTS[moduleKey] && CONFIG.ELEMENTS[moduleKey] !== elementsObj) {
      const prev = CONFIG.ELEMENTS[moduleKey];
      Object.keys(prev).forEach((k) => {
        if (!elementsObj[k]) elementsObj[k] = prev[k];
      });
    }
    CONFIG.ELEMENTS[moduleKey] = elementsObj;
    ELEMENT_DEFAULTS[moduleKey] = cloneVal(elementsObj);
    DEFAULTS.ELEMENTS[moduleKey] = cloneVal(elementsObj);
    MODULE_INFO[moduleKey] = Object.assign(
      {
        moduleKey,
        label: moduleKey,
        pasteFile: 'src/js/config/ui_layout_config.js',
        pasteObject: `CONFIG.ELEMENTS.${moduleKey}`,
        groupKey: moduleKey,
      },
      moduleInfo || {},
    );

    const modInfo = MODULE_INFO[moduleKey];
    ELEMENT_REGISTRY[moduleKey] = (metaList || []).map((m) =>
      Object.assign(
        {
          moduleKey,
          id: m.id,
          label: m.label || m.id,
          selector: m.selector || `[data-ui-el="${moduleKey}.${m.id}"]`,
          scenes: m.scenes || [],
          kind: m.kind || 'box',
          groupKey: m.groupKey || modInfo.groupKey,
          baseTransform: m.baseTransform || '',
          svgCenter: m.svgCenter || null,
          anchorMode: m.anchorMode || 'auto',
          applyGroupMult: Boolean(m.applyGroupMult),
          pasteFile: m.pasteFile || modInfo.pasteFile,
          pasteObject: m.pasteObject || modInfo.pasteObject,
        },
        m,
      ),
    );
  }

  // Self-register HUD and Core Modal elements stored directly in ui_layout_config.js
  registerModuleElements(
    'overworldHud',
    CONFIG.ELEMENTS.overworldHud,
    [
      {
        id: 'energyPanel',
        label: 'Pohon Energy Panel',
        selector: '#hud .hud-energy',
        scenes: ['overworld', 'hud_theta'],
        kind: 'box',
      },
      {
        id: 'energyIcon',
        label: 'Energy Bolt Icon',
        selector: '#hud .hud-icon-energy',
        scenes: ['overworld', 'hud_theta'],
        kind: 'icon',
      },
      {
        id: 'energyLabel',
        label: 'Pohon Energy Readout',
        selector: '#hud .hud-energy .hud-row',
        scenes: ['overworld', 'hud_theta'],
        kind: 'text',
      },
      {
        id: 'energyBar',
        label: 'Pohon Energy Bar',
        selector: '#hud .hud-bar-track',
        scenes: ['overworld', 'hud_theta'],
        kind: 'bar',
      },
      {
        id: 'questPanel',
        label: 'Active Quest Banner',
        selector: '#hud .hud-quest',
        scenes: ['overworld', 'hud_theta', 'tutorial'],
        kind: 'box',
      },
      {
        id: 'questIcon',
        label: 'Quest Target Icon',
        selector: '#hud .hud-icon-quest',
        scenes: ['overworld', 'hud_theta'],
        kind: 'icon',
      },
      {
        id: 'questText',
        label: 'Active Mission Title',
        selector: '#hud .hud-quest .hud-col',
        scenes: ['overworld', 'hud_theta', 'tutorial'],
        kind: 'text',
      },
      {
        id: 'questBadge',
        label: 'Quest Action Badge',
        selector: '#hud .hud-badge',
        scenes: ['overworld', 'hud_theta'],
        kind: 'badge',
      },
      {
        id: 'menuPanel',
        label: 'Top-Right Currency & Kompas',
        selector: '#hud .hud-menu',
        scenes: ['overworld', 'hud_theta'],
        kind: 'box',
      },
      {
        id: 'mcoinBox',
        label: 'M-Coin Balance Box',
        selector: '#hud .hud-mcoin-box',
        scenes: ['overworld', 'hud_theta'],
        kind: 'badge',
      },
      {
        id: 'shardBox',
        label: 'Serpihan Shard Box',
        selector: '#hud .hud-shard-box',
        scenes: ['overworld', 'hud_theta'],
        kind: 'badge',
      },
      {
        id: 'fieldBookBtn',
        label: 'Buku & Tas [B] Button',
        selector: '#hud-field-btn',
        scenes: ['overworld', 'hud_theta'],
        kind: 'button',
      },
      {
        id: 'compassBtn',
        label: 'Kompas [Esc] Button',
        selector: '#hud-compass-btn',
        scenes: ['overworld', 'hud_theta'],
        kind: 'button',
      },
      {
        id: 'compassNotifBadge',
        label: 'Kompas Unclaimed Counter',
        selector: '#hud .hud-notif-badge',
        scenes: ['overworld', 'hud_theta'],
        kind: 'badge',
      },
      {
        id: 'collapseBtn',
        label: 'Collapse HUD [-] Button',
        selector: '#hud-collapse-btn',
        scenes: ['overworld', 'hud_theta'],
        kind: 'button',
      },
      {
        id: 'worldCtrlHint',
        label: 'Bottom Controls Hint Bar',
        selector: '#world-ctrl-hint',
        scenes: ['overworld', 'hud_theta'],
        kind: 'box',
      },
      {
        id: 'overworldToast',
        label: 'Top Overworld Toast (#tst)',
        selector: '#tst',
        scenes: ['overworld'],
        kind: 'box',
        baseTransform: 'translateX(-50%)',
      },
    ],
    {
      label: 'Overworld HUD',
      pasteFile: 'src/js/config/ui_layout_config.js',
      pasteObject: 'CONFIG.ELEMENTS.overworldHud',
      groupKey: 'overworldHud',
    },
  );

  registerModuleElements(
    'dungeonHud',
    CONFIG.ELEMENTS.dungeonHud,
    [
      {
        id: 'topBar',
        label: 'Dungeon Top Header Bar',
        selector: '#dg-top',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'vitalsPanel',
        label: 'HP & Dash Vitals Plaque',
        selector: '#dg-top #vitals',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'hpBar',
        label: 'Player HP Bar',
        selector: '[data-ui-el="dungeonHud.hpBar"]',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'bar',
      },
      {
        id: 'dashBar',
        label: 'Player Dash Bar',
        selector: '[data-ui-el="dungeonHud.dashBar"]',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'bar',
      },
      {
        id: 'statusBanner',
        label: 'Center Status Scroll',
        selector: '#dg-top .hscroll',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'targetStat',
        label: 'Target Points Readout',
        selector: '[data-ui-el="dungeonHud.targetStat"]',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'text',
      },
      {
        id: 'timerStat',
        label: 'Elapsed Clock (Waktu)',
        selector: '[data-ui-el="dungeonHud.timerStat"]',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'text',
      },
      {
        id: 'threatMeter',
        label: 'Threat Tempo Meter',
        selector: '#dg-top .threat',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'bar',
      },
      {
        id: 'actionMenu',
        label: 'Top-Right Action Buttons',
        selector: '#dg-top .menu',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'minimapBox',
        label: 'Minimap Wooden Bezel',
        selector: '#dg-mm-box',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'minimapCanvas',
        label: 'Minimap Canvas (#mm)',
        selector: '#dg-mm-box #mm',
        scenes: ['dungeon_explore', 'dungeon_combat'],
        kind: 'canvas',
      },
      {
        id: 'codexDrawer',
        label: 'Bisikan Kodeks Drawer (#cx)',
        selector: '#dh #cx',
        scenes: ['dungeon_explore'],
        kind: 'box',
      },
      {
        id: 'combatPanel',
        label: 'Combat Scroll Console',
        selector: '#dg-combat',
        scenes: ['dungeon_combat'],
        kind: 'box',
        baseTransform: 'translateX(-50%)',
      },
      {
        id: 'enemyCardsHeader',
        label: 'Attacking Enemies Header',
        selector: '[data-ui-el="dungeonHud.enemyCardsHeader"]',
        scenes: ['dungeon_combat'],
        kind: 'text',
      },
      {
        id: 'enemyCardsRow',
        label: 'Enemy Selector Cards',
        selector: '#dg-combat [data-ui-el="dungeonHud.enemyCardsRow"]',
        scenes: ['dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'answerPrompt',
        label: 'Trigonometry Question Prompt',
        selector: '[data-ui-el="dungeonHud.answerPrompt"]',
        scenes: ['dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'answerKeypad',
        label: 'Number Keypad & Submit',
        selector: '[data-ui-el="dungeonHud.answerKeypad"]',
        scenes: ['dungeon_combat'],
        kind: 'box',
      },
      {
        id: 'hintBanner',
        label: 'Bottom Explore Hint Banner',
        selector: '#dg-hint-banner',
        scenes: ['dungeon_explore'],
        kind: 'box',
        baseTransform: 'translateX(-50%)',
      },
    ],
    {
      label: 'Dungeon HUD',
      pasteFile: 'src/js/config/ui_layout_config.js',
      pasteObject: 'CONFIG.ELEMENTS.dungeonHud',
      groupKey: 'dungeonHud',
    },
  );

  registerModuleElements(
    'coreModals',
    CONFIG.ELEMENTS.coreModals,
    [
      {
        id: 'modalPanel',
        label: 'Fixed Modal Panel',
        selector: '[data-ui-el="coreModals.modalPanel"]',
        scenes: ['settings', 'achievements', 'codex', 'review'],
        kind: 'box',
      },
      {
        id: 'modalTitle',
        label: 'Modal Heading',
        selector: '[data-ui-el="coreModals.modalTitle"]',
        scenes: ['settings', 'achievements', 'codex', 'review'],
        kind: 'text',
      },
      {
        id: 'modalBody',
        label: 'Modal Body Frame',
        selector: '[data-ui-el="coreModals.modalBody"]',
        scenes: ['settings', 'achievements', 'codex', 'review'],
        kind: 'box',
      },
      {
        id: 'modalFooter',
        label: 'Modal Footer Bar',
        selector: '[data-ui-el="coreModals.modalFooter"]',
        scenes: ['settings', 'achievements', 'codex', 'review'],
        kind: 'box',
      },
      {
        id: 'settingsAudioCard',
        label: 'Audio Settings Card',
        selector: '[data-ui-el="coreModals.settingsAudioCard"]',
        scenes: ['settings'],
        kind: 'box',
      },
      {
        id: 'settingsDisplayCard',
        label: 'Display & A11y Card',
        selector: '[data-ui-el="coreModals.settingsDisplayCard"]',
        scenes: ['settings'],
        kind: 'box',
      },
      {
        id: 'settingsKeysCard',
        label: 'Shortcuts Summary Banner',
        selector: '[data-ui-el="coreModals.settingsKeysCard"]',
        scenes: ['settings'],
        kind: 'box',
      },
      {
        id: 'achievementsGrid',
        label: 'Achievements Cards Grid',
        selector: '[data-ui-el="coreModals.achievementsGrid"]',
        scenes: ['achievements'],
        kind: 'box',
      },
      {
        id: 'codexFormulaList',
        label: 'Codex Formula List',
        selector: '[data-ui-el="coreModals.codexFormulaList"]',
        scenes: ['codex'],
        kind: 'box',
      },
      {
        id: 'reviewCardsList',
        label: 'Mistake Review Cards',
        selector: '[data-ui-el="coreModals.reviewCardsList"]',
        scenes: ['review'],
        kind: 'box',
      },
      {
        id: 'pillarAltarCard',
        label: 'Altar Pohon Frame',
        selector: '[data-ui-el="coreModals.pillarAltarCard"]',
        scenes: ['pillar'],
        kind: 'box',
      },
      {
        id: 'pillarAltarHeader',
        label: 'Altar Canopy Header',
        selector: '[data-ui-el="coreModals.pillarAltarHeader"]',
        scenes: ['pillar'],
        kind: 'box',
      },
      {
        id: 'pillarAltarWave',
        label: 'Altar Sap Wave Box',
        selector: '[data-ui-el="coreModals.pillarAltarWave"]',
        scenes: ['pillar'],
        kind: 'box',
      },
      {
        id: 'pillarAltarNote',
        label: 'Altar Economy Callout',
        selector: '[data-ui-el="coreModals.pillarAltarNote"]',
        scenes: ['pillar'],
        kind: 'text',
      },
    ],
    {
      label: 'Core Modals',
      pasteFile: 'src/js/config/ui_layout_config.js',
      pasteObject: 'CONFIG.ELEMENTS.coreModals',
      groupKey: 'coreModals',
    },
  );

  function isPropEqual(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-6;
    return a === b;
  }

  function isElementAtDefault(cfg, def) {
    if (!cfg || !def) return true;
    const keys = Object.keys(def);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!isPropEqual(cfg[k], def[k])) return false;
    }
    return true;
  }

  function getGroupMultiplier(meta) {
    if (!meta || !meta.applyGroupMult) return { scale: 1, fontScale: 1 };
    const grp = CONFIG[meta.groupKey];
    if (!grp) return { scale: 1, fontScale: 1 };
    return {
      scale: Number(grp.scale != null ? grp.scale : 1),
      fontScale: Number(grp.fontScale != null ? grp.fontScale : 1),
    };
  }

  function saveInitStyle(el) {
    if (!el || !el.dataset) return;
    if (!el.dataset.uiInitSaved) {
      const isSvg = typeof SVGElement !== 'undefined' && el instanceof SVGElement;
      const snap = {
        display: el.style.display || '',
        opacity: el.style.opacity || '',
        zIndex: el.style.zIndex || '',
        transform: isSvg ? el.getAttribute('transform') || '' : el.style.transform || '',
        transformOrigin: el.style.transformOrigin || '',
        width: el.style.width || '',
        maxWidth: el.style.maxWidth || '',
        height: el.style.height || '',
        fontSize: el.style.fontSize || '',
        letterSpacing: el.style.letterSpacing || '',
        top: el.style.top || '',
        left: el.style.left || '',
        right: el.style.right || '',
        bottom: el.style.bottom || '',
      };
      el.dataset.uiInitSaved = JSON.stringify(snap);
    }
  }

  function restoreInitStyle(el) {
    if (!el || !el.dataset || !el.dataset.uiInitSaved) return;
    let snap = null;
    try {
      snap = JSON.parse(el.dataset.uiInitSaved);
    } catch (_) {
      snap = null;
    }
    if (!snap) return;
    const isSvg = typeof SVGElement !== 'undefined' && el instanceof SVGElement;
    el.style.display = snap.display;
    el.style.opacity = snap.opacity;
    el.style.zIndex = snap.zIndex;
    if (isSvg) {
      if (el.dataset.uiBaseTransform !== undefined) {
        if (el.dataset.uiBaseTransform) el.setAttribute('transform', el.dataset.uiBaseTransform);
        else el.removeAttribute('transform');
      } else if (snap.transform) {
        el.setAttribute('transform', snap.transform);
      } else {
        el.removeAttribute('transform');
      }
    } else {
      el.style.transform =
        el.dataset.uiBaseTransform !== undefined ? el.dataset.uiBaseTransform : snap.transform;
    }
    el.style.transformOrigin = snap.transformOrigin;
    el.style.width = snap.width;
    el.style.maxWidth = snap.maxWidth;
    el.style.height = snap.height;
    el.style.fontSize = snap.fontSize;
    el.style.letterSpacing = snap.letterSpacing;
    el.style.top = snap.top;
    el.style.left = snap.left;
    el.style.right = snap.right;
    el.style.bottom = snap.bottom;
    delete el.dataset.uiModified;
    delete el.dataset.uiInitSaved;
  }

  function applyAnchorPositionOverride(el, anchor) {
    const cs = typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
    if (!cs || (cs.position !== 'absolute' && cs.position !== 'fixed')) return null;
    const map = {
      'top-left': { top: '8px', left: '8px', right: 'auto', bottom: 'auto', base: '' },
      'top-center': {
        top: '8px',
        left: '50%',
        right: 'auto',
        bottom: 'auto',
        base: 'translate(-50%, 0)',
      },
      'top-right': { top: '8px', left: 'auto', right: '8px', bottom: 'auto', base: '' },
      'center-left': {
        top: '50%',
        left: '8px',
        right: 'auto',
        bottom: 'auto',
        base: 'translate(0, -50%)',
      },
      center: {
        top: '50%',
        left: '50%',
        right: 'auto',
        bottom: 'auto',
        base: 'translate(-50%, -50%)',
      },
      'center-right': {
        top: '50%',
        left: 'auto',
        right: '8px',
        bottom: 'auto',
        base: 'translate(0, -50%)',
      },
      'bottom-left': { top: 'auto', left: '8px', right: 'auto', bottom: '8px', base: '' },
      'bottom-center': {
        top: 'auto',
        left: '50%',
        right: 'auto',
        bottom: '8px',
        base: 'translate(-50%, 0)',
      },
      'bottom-right': { top: 'auto', left: 'auto', right: '8px', bottom: '8px', base: '' },
    };
    const spec = map[anchor];
    if (!spec) return null;
    el.style.top = spec.top;
    el.style.left = spec.left;
    el.style.right = spec.right;
    el.style.bottom = spec.bottom;
    return spec.base;
  }

  function applyElement(el, cfg, def, meta) {
    if (!el || !cfg || !def) return;
    const mult = getGroupMultiplier(meta);
    const neutralGroup = Math.abs(mult.scale - 1) < 1e-6 && Math.abs(mult.fontScale - 1) < 1e-6;
    if (isElementAtDefault(cfg, def) && neutralGroup) {
      if (el.dataset && el.dataset.uiModified) restoreInitStyle(el);
      return;
    }

    saveInitStyle(el);
    if (el.dataset) el.dataset.uiModified = '1';

    let snap = null;
    try {
      snap = JSON.parse(el.dataset.uiInitSaved);
    } catch (_) {
      snap = {};
    }

    if (cfg.visible === false) {
      el.style.display = 'none';
    } else if (snap && snap.display !== undefined && !isPropEqual(cfg.visible, def.visible)) {
      el.style.display = snap.display === 'none' ? '' : snap.display;
    } else if (snap && el.style.display === 'none' && snap.display !== 'none') {
      el.style.display = snap.display;
    }

    if (!isPropEqual(cfg.opacity, def.opacity)) {
      el.style.opacity = String(cfg.opacity);
    } else if (snap) {
      el.style.opacity = snap.opacity;
    }

    if (!isPropEqual(cfg.zIndex, def.zIndex)) {
      el.style.zIndex = String(Math.round(Number(cfg.zIndex)));
    } else if (snap) {
      el.style.zIndex = snap.zIndex;
    }

    const dx = Number(cfg.x || 0) - Number(def.x || 0);
    const dy = Number(cfg.y || 0) - Number(def.y || 0);
    const rot = Number(cfg.rotation || 0) - Number(def.rotation || 0);
    const sUniform = Number(cfg.scale != null ? cfg.scale : 1) * mult.scale;
    const sx = sUniform * Number(cfg.scaleX != null ? cfg.scaleX : 1);
    const sy = sUniform * Number(cfg.scaleY != null ? cfg.scaleY : 1);

    const isSvg =
      (typeof SVGElement !== 'undefined' && el instanceof SVGElement) ||
      Boolean(meta && meta.svgCenter);
    if (isSvg) {
      const center = meta && Array.isArray(meta.svgCenter) ? meta.svgCenter : [200, 200];
      const cx = center[0],
        cy = center[1];
      const parts = [];
      if (dx !== 0 || dy !== 0) parts.push(`translate(${dx} ${dy})`);
      if (rot !== 0 || Math.abs(sx - 1) > 1e-5 || Math.abs(sy - 1) > 1e-5) {
        parts.push(`translate(${cx} ${cy})`);
        if (rot !== 0) parts.push(`rotate(${rot})`);
        if (Math.abs(sx - 1) > 1e-5 || Math.abs(sy - 1) > 1e-5) parts.push(`scale(${sx} ${sy})`);
        parts.push(`translate(${-cx} ${-cy})`);
      }
      if (parts.length) el.setAttribute('transform', parts.join(' '));
      else el.removeAttribute('transform');
      return;
    }

    el.style.transformOrigin = ANCHOR_ORIGIN[cfg.anchor] || '50% 50%';
    let baseTx =
      el.dataset && el.dataset.uiBaseTransform !== undefined
        ? el.dataset.uiBaseTransform
        : (meta && meta.baseTransform) || (snap && snap.transform) || '';

    if (cfg.anchor !== def.anchor) {
      const anchoredBase = applyAnchorPositionOverride(el, cfg.anchor);
      if (anchoredBase !== null) baseTx = anchoredBase;
    } else if (snap) {
      el.style.top = snap.top;
      el.style.left = snap.left;
      el.style.right = snap.right;
      el.style.bottom = snap.bottom;
    }

    const tfParts = [];
    if (dx !== 0 || dy !== 0) tfParts.push(`translate(${dx}px, ${dy}px)`);
    if (baseTx && baseTx !== 'none') tfParts.push(baseTx);
    if (rot !== 0) tfParts.push(`rotate(${rot}deg)`);
    if (Math.abs(sx - 1) > 1e-5 || Math.abs(sy - 1) > 1e-5) tfParts.push(`scale(${sx}, ${sy})`);
    if (cfg.visible !== false && typeof getComputedStyle === 'function') {
      if (tfParts.length > 0 && getComputedStyle(el).display === 'inline') {
        el.style.display = 'inline-block';
      } else if (tfParts.length === 0 && snap) {
        el.style.display = snap.display;
      }
    }
    el.style.transform = tfParts.join(' ');

    if (cfg.width !== undefined) {
      if (Number(cfg.width) > 0 && !isPropEqual(cfg.width, def.width)) {
        el.style.width = `${Number(cfg.width)}px`;
        el.style.maxWidth = 'none';
      } else if (snap) {
        el.style.width = snap.width;
        el.style.maxWidth = snap.maxWidth;
      }
    }
    if (cfg.height !== undefined) {
      if (Number(cfg.height) > 0 && !isPropEqual(cfg.height, def.height)) {
        el.style.height = `${Number(cfg.height)}px`;
      } else if (snap) {
        el.style.height = snap.height;
      }
    }
    if (cfg.fontSize !== undefined) {
      if (
        Number(cfg.fontSize) > 0 &&
        (!isPropEqual(cfg.fontSize, def.fontSize) || Math.abs(mult.fontScale - 1) > 1e-5)
      ) {
        el.style.fontSize = `${(Number(cfg.fontSize) * mult.fontScale).toFixed(2)}px`;
      } else if (snap) {
        el.style.fontSize = snap.fontSize;
      }
    }
    if (cfg.letterSpacing !== undefined) {
      if (!isPropEqual(cfg.letterSpacing, def.letterSpacing)) {
        el.style.letterSpacing = `${Number(cfg.letterSpacing)}px`;
      } else if (snap) {
        el.style.letterSpacing = snap.letterSpacing;
      }
    }
  }

  function applyElements(rootDocOrEl, opts) {
    if (typeof document === 'undefined' && !rootDocOrEl) return;
    const root = rootDocOrEl || document;
    const filterMods = opts && Array.isArray(opts.moduleKeys) ? opts.moduleKeys : null;
    const mods = filterMods || Object.keys(ELEMENT_REGISTRY);
    mods.forEach((modKey) => {
      const list = ELEMENT_REGISTRY[modKey];
      const modCfg = CONFIG.ELEMENTS[modKey];
      const modDef = ELEMENT_DEFAULTS[modKey];
      if (!list || !modCfg || !modDef) return;
      list.forEach((meta) => {
        const cfg = modCfg[meta.id];
        const def = modDef[meta.id];
        if (!cfg || !def) return;
        let nodes = [];
        try {
          const tagged = root.querySelectorAll(`[data-ui-el="${modKey}.${meta.id}"]`);
          if (tagged && tagged.length) {
            nodes = Array.from(tagged);
          } else if (meta.selector && root.querySelectorAll) {
            nodes = Array.from(root.querySelectorAll(meta.selector));
            nodes.forEach((n) => {
              if (n && !n.getAttribute('data-ui-el'))
                n.setAttribute('data-ui-el', `${modKey}.${meta.id}`);
            });
          }
        } catch (_) {}
        nodes.forEach((node) => applyElement(node, cfg, def, meta));
      });
    });
  }

  function getElementsForScene(sceneId, moduleKeys) {
    const keys = !moduleKeys || moduleKeys === 'all' ? Object.keys(ELEMENT_REGISTRY) : moduleKeys;
    const out = [];
    keys.forEach((modKey) => {
      const list = ELEMENT_REGISTRY[modKey];
      if (!list) return;
      list.forEach((meta) => {
        if (
          !sceneId ||
          (Array.isArray(meta.scenes) &&
            (meta.scenes.includes('*') || meta.scenes.includes(sceneId)))
        ) {
          out.push(meta);
        }
      });
    });
    return out;
  }

  function getElementMeta(moduleKey, elId) {
    const list = ELEMENT_REGISTRY[moduleKey];
    if (!list) return null;
    return list.find((m) => m.id === elId) || null;
  }

  function getModuleInfo(moduleKey) {
    return MODULE_INFO[moduleKey] || null;
  }

  function getElementDefaults(moduleKey, elId) {
    const defs = ELEMENT_DEFAULTS[moduleKey];
    if (!defs) return null;
    return elId ? defs[elId] || null : defs;
  }

  function getChangedEntries(moduleKeys, sceneElements) {
    const keys = !moduleKeys || moduleKeys === 'all' ? Object.keys(ELEMENT_REGISTRY) : moduleKeys;
    const allowedSet = sceneElements
      ? new Set(sceneElements.map((m) => `${m.moduleKey}.${m.id}`))
      : null;
    const diff = {};
    let changeCount = 0;

    keys.forEach((modKey) => {
      const modCfg = CONFIG.ELEMENTS[modKey];
      const modDef = ELEMENT_DEFAULTS[modKey];
      if (!modCfg || !modDef) return;
      Object.keys(modCfg).forEach((elId) => {
        if (allowedSet && !allowedSet.has(`${modKey}.${elId}`)) return;
        const cfg = modCfg[elId];
        const def = modDef[elId];
        if (!cfg || !def) return;
        const elDiff = {};
        Object.keys(def).forEach((prop) => {
          if (!isPropEqual(cfg[prop], def[prop])) {
            elDiff[prop] = cfg[prop];
            changeCount++;
          }
        });
        if (Object.keys(elDiff).length) {
          if (!diff[modKey]) diff[modKey] = {};
          diff[modKey][elId] = elDiff;
        }
      });
    });
    return { diffObj: diff, changeCount };
  }

  function buildExportBlock(scope, opts) {
    const o = opts || {};
    const modKey = o.moduleKey || 'mainMenu';
    const elId = o.elementId;
    const modInfo = MODULE_INFO[modKey] || {
      pasteFile: 'src/js/config/ui_layout_config.js',
      pasteObject: `CONFIG.ELEMENTS.${modKey}`,
    };
    const pasteFile = modInfo.pasteFile;
    const pasteBase = modInfo.pasteObject;

    if (scope === 'element' && elId && CONFIG.ELEMENTS[modKey] && CONFIG.ELEMENTS[modKey][elId]) {
      const obj = CONFIG.ELEMENTS[modKey][elId];
      const target = `${pasteBase}.${elId}`;
      const jsonText = JSON.stringify(obj, null, 2);
      return {
        scope: 'element',
        keyCount: Object.keys(obj).length,
        pasteFile,
        pasteTarget: target,
        jsonText,
        text: `// PASTE INTO: ${pasteFile} -> ${target}\n${jsonText}`,
      };
    }

    if (scope === 'scene') {
      const list = o.sceneElements || [];
      const modsInScene = Array.from(new Set(list.map((m) => m.moduleKey)));
      const singleMod = modsInScene.length === 1 ? modsInScene[0] : null;
      const payload = {};
      list.forEach((m) => {
        const cfg = CONFIG.ELEMENTS[m.moduleKey] && CONFIG.ELEMENTS[m.moduleKey][m.id];
        if (!cfg) return;
        if (singleMod) {
          payload[m.id] = cfg;
        } else {
          if (!payload[m.moduleKey]) payload[m.moduleKey] = {};
          payload[m.moduleKey][m.id] = cfg;
        }
      });
      const jsonText = JSON.stringify(payload, null, 2);
      const targetPath = singleMod
        ? `${(MODULE_INFO[singleMod] || modInfo).pasteObject} (${o.sceneLabel || o.sceneId || 'scene'})`
        : 'CONFIG.ELEMENTS (multi-module scene)';
      const fileForTarget = singleMod
        ? (MODULE_INFO[singleMod] || modInfo).pasteFile
        : modsInScene
            .map((k) => (MODULE_INFO[k] || {}).pasteFile)
            .filter(Boolean)
            .join(', ') || pasteFile;
      return {
        scope: 'scene',
        keyCount: list.length,
        pasteFile: fileForTarget,
        pasteTarget: targetPath,
        jsonText,
        text: `// PASTE INTO: ${fileForTarget} -> ${targetPath}\n${jsonText}`,
      };
    }

    if (scope === 'diff') {
      const { diffObj, changeCount } = getChangedEntries(o.moduleKeys || [modKey], null);
      const modsChanged = Object.keys(diffObj);
      const singleDiffMod =
        modsChanged.length === 1 ? MODULE_INFO[modsChanged[0]] || modInfo : null;
      const targetFile = singleDiffMod ? singleDiffMod.pasteFile : pasteFile;
      const targetPath = singleDiffMod
        ? `${singleDiffMod.pasteObject} (${changeCount} changes)`
        : `CONFIG.ELEMENTS (${changeCount} changes)`;
      const finalPayload = modsChanged.length === 1 ? diffObj[modsChanged[0]] : diffObj;
      const jsonText = JSON.stringify(finalPayload, null, 2);
      return {
        scope: 'diff',
        keyCount: changeCount,
        pasteFile: targetFile,
        pasteTarget: targetPath,
        jsonText,
        text: `// PASTE INTO: ${targetFile} -> ${targetPath}\n${jsonText}`,
      };
    }

    // scope === 'module'
    const allKeys =
      !o.moduleKeys || o.moduleKeys === 'all' ? Object.keys(CONFIG.ELEMENTS) : o.moduleKeys;
    const isMulti = Array.isArray(allKeys) && allKeys.length > 1 && o.forceAllModules;
    const payload = isMulti ? CONFIG.ELEMENTS : CONFIG.ELEMENTS[modKey] || {};
    const elCount = isMulti
      ? allKeys.reduce((acc, k) => acc + Object.keys(CONFIG.ELEMENTS[k] || {}).length, 0)
      : Object.keys(payload).length;
    const targetFile = isMulti ? 'src/js/config/ui_layout_config.js' : pasteFile;
    const targetPath = isMulti ? 'CONFIG.ELEMENTS (all modules)' : pasteBase;
    const jsonText = JSON.stringify(payload, null, 2);
    return {
      scope: 'module',
      keyCount: elCount,
      pasteFile: targetFile,
      pasteTarget: targetPath,
      jsonText,
      text: `// PASTE INTO: ${targetFile} -> ${targetPath}\n${jsonText}`,
    };
  }

  function get(section) {
    if (!section) return CONFIG;
    return CONFIG[section] || null;
  }

  function set(path, value) {
    const parts = String(path || '')
      .split('.')
      .filter(Boolean);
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
      if (CONFIG[section] && typeof CONFIG[section] === 'object') {
        Object.assign(CONFIG[section], cloneVal(DEFAULTS[section]));
      } else {
        CONFIG[section] = cloneVal(DEFAULTS[section]);
      }
    } else if (!section) {
      Object.keys(DEFAULTS).forEach((k) => {
        if (k === 'ELEMENTS') {
          Object.keys(DEFAULTS.ELEMENTS).forEach((mKey) => {
            if (!CONFIG.ELEMENTS[mKey]) CONFIG.ELEMENTS[mKey] = {};
            const mDef = ELEMENT_DEFAULTS[mKey] || DEFAULTS.ELEMENTS[mKey];
            Object.keys(mDef).forEach((eId) => {
              CONFIG.ELEMENTS[mKey][eId] = cloneVal(mDef[eId]);
            });
          });
        } else {
          CONFIG[k] = cloneVal(DEFAULTS[k]);
        }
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
    Object.keys(src).forEach((k) => {
      if (src[k] !== undefined) targetObj[k] = src[k];
    });
    return targetObj;
  }

  function mergeFrom(section, sourceObj) {
    if (!section || !sourceObj || typeof sourceObj !== 'object') return;
    if (!CONFIG[section] || typeof CONFIG[section] !== 'object') CONFIG[section] = {};
    Object.keys(sourceObj).forEach((k) => {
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
      parts.push(
        `transform:translate(${sx}px,${sy}px) scale(${sc});transform-origin:center center`,
      );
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

    const pnTransform =
      `translate(calc(-50% + ${m.offsetX}px), calc(-50% + ${m.offsetY}px))` +
      (m.scale !== 1 ? ` scale(${m.scale})` : '');
    const hudTransform =
      h.scale !== 1 ? `transform:scale(${h.scale});transform-origin:top center;` : '';
    const tstTransform = `translateX(calc(-50% + ${h.toastOffsetX}px))`;
    const spotlightTransform =
      p.spotlightOffsetX !== 0 || p.spotlightOffsetY !== 0 || p.spotlightScale !== 1
        ? `transform:translate(${p.spotlightOffsetX}px, ${p.spotlightOffsetY}px) scale(${p.spotlightScale});transform-origin:center center;`
        : '';
    const toastStackTransform =
      p.toastScale !== 1 ? `transform:scale(${p.toastScale});transform-origin:bottom right;` : '';
    const thetaDockTransform =
      t.dockScale !== 1 ? `transform:scale(${t.dockScale});transform-origin:bottom left;` : '';
    const combatTransform =
      `translateX(calc(-50% + ${d.combatOffsetX}px))` +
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
      #tst { top: ${h.toastTopPx}px; transform: ${tstTransform}; }
      #world-ctrl-hint { bottom: ${h.ctrlHintBottomPx}px; left: ${h.ctrlHintLeftPx}px; }

      #dg-top {
        top: ${d.topBarTopPx}px;
        left: ${d.topBarSidePx}px;
        right: ${d.topBarSidePx}px;
        height: ${d.topBarHeightPx}px;
        ${d.topBarScale !== 1 ? `transform:scale(${d.topBarScale});transform-origin:top center;` : ''}
      }
      #dg-mm-box {
        top: ${d.minimapTopPx}px;
        left: ${d.minimapLeftPx}px;
        ${d.minimapScale !== 1 ? `transform:scale(${d.minimapScale});transform-origin:top left;` : ''}
      }
      #dg-mm-box #mm {
        width: ${d.minimapWidthPx}px;
        height: ${d.minimapHeightPx}px;
      }
      #dg-combat {
        width: min(${d.combatWidthPx}px, calc(100% - 16px));
        bottom: ${d.combatBottomPx}px;
        transform: ${combatTransform};
      }
      #dh #cx {
        top: ${d.codexDrawerTopPx}px;
        right: ${d.codexDrawerRightPx}px;
        width: min(${d.codexDrawerWidthPx}px, calc(100% - 16px));
      }
      #dg-hint-banner { bottom: ${d.hintBottomPx}px; }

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
    applyElements(doc);
  }

  return {
    ANCHORS,
    CONFIG,
    DEFAULTS,
    ELEMENT_REGISTRY,
    ELEMENT_DEFAULTS,
    MODULE_INFO,
    makeElementDefaults,
    registerModuleElements,
    getElementsForScene,
    getElementMeta,
    getModuleInfo,
    getElementDefaults,
    getChangedEntries,
    buildExportBlock,
    applyElement,
    applyElements,
    get,
    set,
    reset,
    exportJSON,
    syncTo,
    mergeFrom,
    buildPanelStyleAttr,
    buildGridCols,
    buildCssText,
    apply,
  };
})();

if (typeof window !== 'undefined') window.UILayoutConfig = UILayoutConfig;
if (typeof globalThis !== 'undefined') globalThis.UILayoutConfig = UILayoutConfig;
if (typeof module !== 'undefined' && module.exports) module.exports = UILayoutConfig;
