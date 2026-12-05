/**
 * main_menu.js - Constellation Compass Main & Pause Menu for Mathgic
 *
 * Divides the compass into 5 symmetric radial bearings, tracks pointer angle
 * continuously, provides subtle non-flickering hover nudge feedback on nodes,
 * and supports unlimited nested sub-menus + inline expedition panels directly
 * inside the zoomed compass viewport using the ColorHunt Constellation palette.
 */
const MainMenu = (() => {
  // Tunable layout, tabular-button, and motion configuration (%)
  const CONFIG = {
    layout: {
      scale: 1,
      headerHeightPct: 10.5,
      footerHeightPct: 7.5,
      cameraWidthPct: 76,
      cameraOffsetX: 0,
      cameraOffsetY: 0,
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
      zoomDesktop: 2.15,
      zoomCompact: 1.55,
      zoomDepthGhost: 1.48,
      compactBreakpointPx: 700,
    },
    tabularButtons: {
      enabled: true,
      nodeMinPct: 20,
      nodeMaxPct: 34,
      nodePadPct: 3.5,
      rowBtnMinPct: 22,
      rowBtnMaxPct: 48,
      rowBtnPadPct: 3,
      gridGapPct: 2.2,
      maxGridCols: 5,
    },
    motion: {
      cameraMs: 680,
      easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
      staggerMs: 35,
      staggerCap: 8,
    },
    ELEMENTS: null,
  };
  const _mkEl = (kind, ov) =>
    typeof UILayoutConfig !== 'undefined' && UILayoutConfig.makeElementDefaults
      ? UILayoutConfig.makeElementDefaults(kind, ov)
      : Object.assign(
          {
            anchor: 'center',
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            opacity: 1,
            visible: true,
            zIndex: 0,
          },
          ov || {},
        );

  const MM_ALL_SCENES = [
    'pause_idle',
    'pause_sys_audio',
    'compass_depth2',
    'pause_journal_social',
    'pause_relic_shop',
    'pause_nav_route',
    'title_idle',
    'title_depth2',
  ];
  const MM_PAUSE_SCENES = [
    'pause_idle',
    'pause_sys_audio',
    'compass_depth2',
    'pause_journal_social',
    'pause_relic_shop',
    'pause_nav_route',
  ];
  const MM_TITLE_SCENES = ['title_idle', 'title_depth2'];
  const MM_SUB_SCENES = [
    'pause_sys_audio',
    'compass_depth2',
    'pause_journal_social',
    'pause_relic_shop',
    'pause_nav_route',
    'title_depth2',
  ];

  CONFIG.ELEMENTS = {
    menuHeader: _mkEl('box', { anchor: 'top-center', zIndex: 10 }),
    brandMark: _mkEl('badge', { anchor: 'center' }),
    brandText: _mkEl('text', { anchor: 'center-left' }),
    quickSfx: _mkEl('button', { anchor: 'center' }),
    quickBgm: _mkEl('button', { anchor: 'center' }),
    quickKeys: _mkEl('button', { anchor: 'center' }),
    pauseCurrency: _mkEl('text', { anchor: 'center-right' }),
    pauseClose: _mkEl('button', { anchor: 'top-right' }),
    signalDot: _mkEl('icon', { anchor: 'center' }),
    signalStatus: _mkEl('text', { anchor: 'center-right' }),
    camera: _mkEl('box', { anchor: 'center' }),
    radarSweep: _mkEl('ring', { anchor: 'center' }),
    constellationOrbit: _mkEl('ring', { anchor: 'center' }),
    constellationStars: _mkEl('canvas', { anchor: 'center' }),
    constellationWeb: _mkEl('ring', { anchor: 'center' }),
    dialOuterCircle: _mkEl('ring', { anchor: 'center' }),
    dialInnerCircle: _mkEl('ring', { anchor: 'center' }),
    dialTicks: _mkEl('ring', { anchor: 'center' }),
    dialDegreeLabels: _mkEl('text', { anchor: 'center' }),
    outerRing: _mkEl('ring', { anchor: 'center' }),
    innerRing: _mkEl('ring', { anchor: 'center' }),
    coordTop: _mkEl('text', { anchor: 'top-center' }),
    coordBottom: _mkEl('text', { anchor: 'bottom-center' }),
    needle: _mkEl('needle', { anchor: 'center', zIndex: 2 }),
    needleNorth: _mkEl('needle', { anchor: 'bottom-center' }),
    needleSouth: _mkEl('needle', { anchor: 'top-center' }),
    pivotHub: _mkEl('icon', { anchor: 'center', zIndex: 4 }),
    centerReadout: _mkEl('box', { anchor: 'center', zIndex: 3 }),
    readoutIndex: _mkEl('text', { anchor: 'top-center' }),
    readoutTitle: _mkEl('text', { anchor: 'center' }),
    readoutSub: _mkEl('text', { anchor: 'bottom-center' }),
    sector_map: _mkEl('button', { anchor: 'top-center', zIndex: 8 }),
    sector_journal: _mkEl('button', { anchor: 'center-right', zIndex: 8 }),
    sectorBadge_journal: _mkEl('badge', { anchor: 'top-right', zIndex: 12 }),
    sector_codex: _mkEl('button', { anchor: 'bottom-right', zIndex: 8 }),
    sector_relic: _mkEl('button', { anchor: 'bottom-left', zIndex: 8 }),
    sector_system: _mkEl('button', { anchor: 'center-left', zIndex: 8 }),
    title_start: _mkEl('button', { anchor: 'top-center', zIndex: 8 }),
    title_settings: _mkEl('button', { anchor: 'center-right', zIndex: 8 }),
    title_credit: _mkEl('button', { anchor: 'bottom-right', zIndex: 8 }),
    title_import: _mkEl('button', { anchor: 'bottom-left', zIndex: 8 }),
    title_load: _mkEl('button', { anchor: 'center-left', zIndex: 8 }),
    subPanel: _mkEl('box', { anchor: 'center', zIndex: 16 }),
    subBreadcrumb: _mkEl('text', { anchor: 'top-left' }),
    subRoomTitle: _mkEl('text', { anchor: 'top-left' }),
    subBtnList: _mkEl('box', { anchor: 'center' }),
    subLeafBox: _mkEl('box', { anchor: 'center' }),
    mmInlineHost: _mkEl('box', { anchor: 'center' }),
    subPrevBtn: _mkEl('button', { anchor: 'bottom-left' }),
    subBackBtn: _mkEl('button', { anchor: 'bottom-left' }),
    subRootBtn: _mkEl('button', { anchor: 'bottom-center' }),
    subGhost: _mkEl('box', { anchor: 'center-left', zIndex: 14 }),
    subGhostEyebrow: _mkEl('text', { anchor: 'top-left' }),
    subGhostItems: _mkEl('box', { anchor: 'center' }),
    menuFooter: _mkEl('box', { anchor: 'bottom-center', zIndex: 10 }),
    footerLeft: _mkEl('text', { anchor: 'bottom-left' }),
    footerCenter: _mkEl('text', { anchor: 'bottom-center' }),
    footerVersion: _mkEl('text', { anchor: 'bottom-right' }),
  };

  if (typeof UILayoutConfig !== 'undefined') {
    if (UILayoutConfig.syncTo) UILayoutConfig.syncTo('mainMenu', CONFIG.layout);
    if (UILayoutConfig.registerModuleElements) {
      UILayoutConfig.registerModuleElements(
        'mainMenu',
        CONFIG.ELEMENTS,
        [
          { id: 'menuHeader', label: 'Top Header Bar', scenes: MM_ALL_SCENES, kind: 'box' },
          {
            id: 'brandMark',
            label: 'Brand Logo Diamond (M)',
            scenes: MM_ALL_SCENES,
            kind: 'badge',
          },
          { id: 'brandText', label: 'Brand Title & Subtitle', scenes: MM_ALL_SCENES, kind: 'text' },
          { id: 'quickSfx', label: 'Quick SFX Toggle', scenes: MM_PAUSE_SCENES, kind: 'button' },
          { id: 'quickBgm', label: 'Quick BGM Toggle', scenes: MM_PAUSE_SCENES, kind: 'button' },
          {
            id: 'quickKeys',
            label: 'Quick Controls Button',
            scenes: MM_PAUSE_SCENES,
            kind: 'button',
          },
          {
            id: 'pauseCurrency',
            label: 'Continent & M-Coin Strip',
            scenes: MM_PAUSE_SCENES,
            kind: 'text',
          },
          {
            id: 'pauseClose',
            label: 'Kembali [Esc] Button',
            scenes: MM_PAUSE_SCENES,
            kind: 'button',
          },
          { id: 'signalDot', label: 'Signal Pulse Dot', scenes: MM_TITLE_SCENES, kind: 'icon' },
          {
            id: 'signalStatus',
            label: 'Signal Online Label',
            scenes: MM_TITLE_SCENES,
            kind: 'text',
          },
          { id: 'camera', label: 'Compass Camera Stage', scenes: MM_ALL_SCENES, kind: 'box' },
          {
            id: 'radarSweep',
            label: 'Radar Sweep Glow',
            scenes: MM_ALL_SCENES,
            kind: 'ring',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'constellationOrbit',
            label: 'Constellation Orbit Ellipses',
            scenes: MM_ALL_SCENES,
            kind: 'ring',
            svgCenter: [200, 200],
          },
          {
            id: 'constellationStars',
            label: 'Background Starfield Dots',
            scenes: MM_ALL_SCENES,
            kind: 'canvas',
            svgCenter: [200, 200],
          },
          {
            id: 'constellationWeb',
            label: 'Pentagon Constellation Web',
            scenes: MM_ALL_SCENES,
            kind: 'ring',
            svgCenter: [200, 200],
          },
          {
            id: 'dialOuterCircle',
            label: 'Degree Dial Outer Ring',
            scenes: MM_ALL_SCENES,
            kind: 'ring',
            svgCenter: [200, 200],
          },
          {
            id: 'dialInnerCircle',
            label: 'Degree Dial Inner Ring',
            scenes: MM_ALL_SCENES,
            kind: 'ring',
            svgCenter: [200, 200],
          },
          {
            id: 'dialTicks',
            label: 'Degree Dial Tick Marks',
            scenes: MM_ALL_SCENES,
            kind: 'ring',
            svgCenter: [200, 200],
          },
          {
            id: 'dialDegreeLabels',
            label: 'Degree Numerals (000-315)',
            scenes: MM_ALL_SCENES,
            kind: 'text',
            svgCenter: [200, 200],
          },
          {
            id: 'outerRing',
            label: 'Outer Compass Ring Bezel',
            scenes: MM_ALL_SCENES,
            kind: 'ring',
          },
          { id: 'innerRing', label: 'Inner Dashed Ring', scenes: MM_ALL_SCENES, kind: 'ring' },
          {
            id: 'coordTop',
            label: 'Top Coordinate (N 00)',
            scenes: MM_ALL_SCENES,
            kind: 'text',
            baseTransform: 'translateX(-50%)',
          },
          {
            id: 'coordBottom',
            label: 'Bottom Coordinate (S 42)',
            scenes: MM_ALL_SCENES,
            kind: 'text',
            baseTransform: 'translateX(-50%)',
          },
          {
            id: 'needle',
            label: 'Compass Needle Container',
            scenes: MM_ALL_SCENES,
            kind: 'needle',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'needleNorth',
            label: 'Needle North Pointer',
            scenes: MM_ALL_SCENES,
            kind: 'needle',
            baseTransform: 'translateX(-50%)',
          },
          {
            id: 'needleSouth',
            label: 'Needle South Counterweight',
            scenes: MM_ALL_SCENES,
            kind: 'needle',
            baseTransform: 'translateX(-50%)',
          },
          {
            id: 'pivotHub',
            label: 'Center Brass Pivot Axle',
            scenes: MM_ALL_SCENES,
            kind: 'icon',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'centerReadout',
            label: 'Center Hub Readout',
            scenes: MM_ALL_SCENES,
            kind: 'box',
            baseTransform: 'translateX(-50%)',
          },
          { id: 'readoutIndex', label: 'Center Index Digits', scenes: MM_ALL_SCENES, kind: 'text' },
          {
            id: 'readoutTitle',
            label: 'Center Title Headline',
            scenes: MM_ALL_SCENES,
            kind: 'text',
          },
          {
            id: 'readoutSub',
            label: 'Center Instruction Prompt',
            scenes: MM_ALL_SCENES,
            kind: 'text',
          },
          {
            id: 'sector_map',
            label: '01 Navigasi Button',
            scenes: MM_PAUSE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'sector_journal',
            label: '02 Misi & Prestasi Button',
            scenes: MM_PAUSE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'sectorBadge_journal',
            label: '02 Unclaimed Badge Pill',
            selector: '[data-mm="radial-menu"] .menu-node[data-id="journal"] .mm-node-badge',
            scenes: MM_PAUSE_SCENES,
            kind: 'badge',
          },
          {
            id: 'sector_codex',
            label: '03 Kodeks Button',
            scenes: MM_PAUSE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'sector_relic',
            label: '04 Perlengkapan Button',
            scenes: MM_PAUSE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'sector_system',
            label: '05 Pengaturan Button',
            scenes: MM_PAUSE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'title_start',
            label: '01 Start Game Button',
            scenes: MM_TITLE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'title_settings',
            label: '02 Settings Button',
            scenes: MM_TITLE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'title_credit',
            label: '03 Credit Button',
            scenes: MM_TITLE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'title_import',
            label: '04 Import Save Button',
            scenes: MM_TITLE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'title_load',
            label: '05 Load Save Button',
            scenes: MM_TITLE_SCENES,
            kind: 'button',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'subPanel',
            label: 'Active Sub-Menu Panel',
            scenes: MM_SUB_SCENES,
            kind: 'box',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'subBreadcrumb',
            label: 'Sub-Menu Breadcrumb',
            scenes: MM_SUB_SCENES,
            kind: 'text',
          },
          { id: 'subRoomTitle', label: 'Sub-Room Title', scenes: MM_SUB_SCENES, kind: 'text' },
          { id: 'subBtnList', label: 'Sub-Menu Button List', scenes: MM_SUB_SCENES, kind: 'box' },
          {
            id: 'subLeafBox',
            label: 'Leaf Controls Card',
            selector: '[data-mm="sub-panel"] .mm-leaf-box',
            scenes: ['pause_sys_audio', 'compass_depth2', 'title_depth2'],
            kind: 'box',
          },
          {
            id: 'mmInlineHost',
            label: 'Inline Embedded Host',
            scenes: ['pause_nav_route', 'pause_journal_social', 'pause_relic_shop'],
            kind: 'box',
          },
          { id: 'subPrevBtn', label: 'Step Back Arrow [<]', scenes: MM_SUB_SCENES, kind: 'button' },
          {
            id: 'subBackBtn',
            label: 'Kembali [Esc] Button',
            scenes: MM_SUB_SCENES,
            kind: 'button',
          },
          { id: 'subRootBtn', label: 'Kompas Utama Button', scenes: MM_SUB_SCENES, kind: 'button' },
          {
            id: 'subGhost',
            label: 'Previous-Depth Ghost Column',
            scenes: MM_SUB_SCENES,
            kind: 'box',
            baseTransform: 'translate(-50%, -50%)',
          },
          {
            id: 'subGhostEyebrow',
            label: 'Ghost Column Parent Title',
            scenes: MM_SUB_SCENES,
            kind: 'text',
          },
          {
            id: 'subGhostItems',
            label: 'Ghost Sibling Options List',
            scenes: MM_SUB_SCENES,
            kind: 'box',
          },
          { id: 'menuFooter', label: 'Bottom Footer Bar', scenes: MM_ALL_SCENES, kind: 'box' },
          { id: 'footerLeft', label: 'Footer Left Prompt', scenes: MM_ALL_SCENES, kind: 'text' },
          { id: 'footerCenter', label: 'Footer Center Hint', scenes: MM_ALL_SCENES, kind: 'text' },
          {
            id: 'footerVersion',
            label: 'Version Readout (V 2.5.00)',
            scenes: MM_ALL_SCENES,
            kind: 'text',
          },
        ],
        {
          label: 'Compass Menu',
          pasteFile: 'src/js/ui/main_menu.js',
          pasteObject: 'CONFIG.ELEMENTS',
          groupKey: 'layout',
        },
      );
    }
  }

  // Exact 5-point polar symmetry (R = 42.5% from 50%,50% center)
  // 0deg:(50, 7.5), 72deg:(90.4, 36.9), 144deg:(75.0, 84.4), 216deg:(25.0, 84.4), 288deg:(9.6, 36.9)
  const MENU_ITEMS = [
    {
      id: 'start',
      label: 'Start Game',
      code: '01',
      deg: 0,
      x: 50,
      y: 7.5,
      anchorX: 0,
      anchorY: 0.22,
      subPos: { left: 50, top: 38, align: 'center' },
      subs: [
        { id: 'continue', label: 'Continue', requiresProg: true },
        { id: 'new_game', label: 'New Game' },
      ],
    },
    {
      id: 'settings',
      label: 'Settings',
      code: '02',
      deg: 72,
      x: 90.4,
      y: 36.9,
      anchorX: -0.28,
      anchorY: -0.06,
      subPos: { left: 62, top: 50, align: 'left' },
      subs: [
        { id: 'nav_audio_display', label: 'Audio & Display', hasChildren: true },
        { id: 'nav_accessibility', label: 'Accessibility', hasChildren: true },
        { id: 'nav_system', label: 'Sistem & Simpanan', hasChildren: true },
      ],
    },
    {
      id: 'credit',
      label: 'Credit',
      code: '03',
      deg: 144,
      x: 75.0,
      y: 84.4,
      anchorX: -0.28,
      anchorY: -0.06,
      subPos: { left: 62, top: 52, align: 'left' },
      subs: [
        { id: 'archive', label: 'Archive Manifest' },
        { id: 'intro', label: 'Play Intro' },
      ],
    },
    {
      id: 'import',
      label: 'Import Save',
      code: '04',
      deg: 216,
      x: 25.0,
      y: 84.4,
      anchorX: 0.28,
      anchorY: -0.06,
      subPos: { left: 38, top: 52, align: 'right' },
      subs: [
        { id: 'choose_file', label: 'Select Save File' },
        { id: 'export_save', label: 'Export Save' },
      ],
    },
    {
      id: 'load',
      label: 'Load Save',
      code: '05',
      deg: 288,
      x: 9.6,
      y: 36.9,
      anchorX: 0.28,
      anchorY: -0.06,
      subPos: { left: 38, top: 50, align: 'right' },
      subs: [
        { id: 'resume_local', label: 'Resume Local', requiresProg: true },
        { id: 'wipe_local', label: 'Clear Local Data' },
      ],
    },
  ];

  const PAUSE_ITEMS = [
    {
      id: 'map',
      label: 'Navigasi',
      code: '01',
      deg: 0,
      x: 50,
      y: 7.5,
      anchorX: 0,
      anchorY: 0.22,
      subPos: { left: 50, top: 38, align: 'center' },
      subs: [
        { id: 'open_full_map', label: 'Peta Dunia' },
        { id: 'return_island', label: 'Lanjut Bermain' },
      ],
    },
    {
      id: 'journal',
      label: 'Prestasi',
      code: '02',
      deg: 72,
      x: 90.4,
      y: 36.9,
      anchorX: -0.28,
      anchorY: -0.06,
      subPos: { left: 62, top: 50, align: 'left' },
      subs: [{ id: 'achievements', label: 'Daftar Prestasi', priority: 2 }],
    },
    {
      id: 'codex',
      label: 'Buku & Lemari',
      code: '03',
      deg: 144,
      x: 75.0,
      y: 84.4,
      anchorX: -0.28,
      anchorY: -0.06,
      subPos: { left: 62, top: 52, align: 'left' },
      subs: [
        { id: 'field_codex', label: 'Kodeks Rumus', priority: 1 },
        { id: 'field_mistakes', label: 'Revisi Kesalahan', priority: 2 },
        { id: 'field_wardrobe', label: 'Lemari Arjuna', priority: 3 },
        { id: 'field_theta', label: 'Panduan Theta', priority: 4 },
      ],
    },
    {
      id: 'relic',
      label: 'Ekspedisi',
      code: '04',
      deg: 216,
      x: 25.0,
      y: 84.4,
      anchorX: 0.28,
      anchorY: -0.06,
      subPos: { left: 38, top: 52, align: 'right' },
      subs: [{ id: 'expedition_records', label: 'Catatan Ekspedisi', priority: 2 }],
    },
    {
      id: 'system',
      label: 'Pengaturan',
      code: '05',
      deg: 288,
      x: 9.6,
      y: 36.9,
      anchorX: 0.28,
      anchorY: -0.06,
      subPos: { left: 38, top: 50, align: 'right' },
      subs: [
        { id: 'leaf_quick_audio', label: 'Audio', hasChildren: true },
        { id: 'leaf_quick_controls', label: 'Kontrol & Keybind', hasChildren: true },
        { id: 'leaf_quick_display', label: 'Grafik & Tampilan', hasChildren: true },
        { id: 'leaf_quick_gameplay', label: 'Gameplay', hasChildren: true },
        { id: 'leaf_quick_data', label: 'Simpanan & Data', hasChildren: true },
        { id: 'exit_title', label: 'Keluar ke Menu Utama' },
      ],
    },
  ];

  // Deep Nested Settings Tree inside the Constellation Compass (Title screen legacy preservation)
  const NESTED_NODES = {
    nav_settings_root: {
      title: 'Pengaturan Ekspedisi',
      items: [
        { id: 'nav_audio_display', label: 'Audio & Display', hasChildren: true },
        { id: 'nav_accessibility', label: 'Accessibility', hasChildren: true },
        { id: 'nav_system', label: 'Sistem & Simpanan', hasChildren: true },
      ],
    },
    nav_audio_display: {
      title: 'Audio & Display',
      items: [
        { id: 'nav_audio_branch', label: 'Audio & Musik', hasChildren: true },
        { id: 'nav_display_branch', label: 'Tampilan & Tipografi', hasChildren: true },
        { id: 'nav_fx_branch', label: 'Efek Layar & Gerakan', hasChildren: true },
      ],
    },
    nav_audio_branch: {
      title: 'Audio & Musik',
      items: [
        { id: 'leaf_audio_switches', label: 'Sakelar SFX & Musik', hasChildren: true },
        { id: 'leaf_audio_volumes', label: 'Keseimbangan Volume', hasChildren: true },
        { id: 'leaf_audio_test', label: 'Uji Instrumen & Suara', hasChildren: true },
      ],
    },
    nav_display_branch: {
      title: 'Tampilan & Tipografi',
      items: [
        { id: 'leaf_font_family', label: 'Pilih Gaya Huruf', hasChildren: true },
        { id: 'leaf_font_size', label: 'Ukuran Teks & Skala HUD', hasChildren: true },
      ],
    },
    nav_fx_branch: {
      title: 'Efek Layar & Gerakan',
      items: [{ id: 'leaf_visual_effects', label: 'CRT, Vignette & Gerak', hasChildren: true }],
    },
    nav_accessibility: {
      title: 'Accessibility',
      items: [
        { id: 'leaf_learning_aids', label: 'Bantuan Soal & Minimap', hasChildren: true },
        { id: 'nav_controls_branch', label: 'Kontrol & Ergonomi', hasChildren: true },
      ],
    },
    nav_controls_branch: {
      title: 'Kontrol & Ergonomi',
      items: [
        { id: 'leaf_ergonomics', label: 'Keypad & Haptik Sentuh', hasChildren: true },
        { id: 'leaf_keybindings', label: 'Peta Tombol Navigasi', hasChildren: true },
      ],
    },
    nav_system: {
      title: 'Sistem & Simpanan',
      items: [
        { id: 'leaf_perf_mode', label: 'Mode Kinerja Render', hasChildren: true },
        { id: 'leaf_save_ops', label: 'Kelola Tips & Data', hasChildren: true },
      ],
    },
  };

  let hoveredItem = null;
  let sectorItem = null;
  let selectedItem = null;
  let subStack = [];
  let activeNavRoot = null;
  let activeNavNode = null;
  let lastAnimatedLevelKey = '';
  let pauseOpen = false;
  let message = 'Awaiting command';
  let angle = -18;
  let pointerBound = false;
  let keyBound = false;
  let needleRafPending = false;

  const EXTRA_BRANCH_NODES = {};

  function buildExpeditionRecordsHtml() {
    const continents = typeof S !== 'undefined' && S && Array.isArray(S.c) ? S.c : [];
    const names =
      typeof T !== 'undefined' && T && Array.isArray(T.cn)
        ? T.cn
        : ['Benua 1', 'Benua 2', 'Benua 3', 'Benua 4', 'Benua 5'];
    const targets =
      typeof CF !== 'undefined' && CF && Array.isArray(CF.target)
        ? CF.target
        : [6e4, 1.5e5, 2.5e5, 9e5, 2.4e6];
    const fmtFn = typeof fmt === 'function' ? fmt : (n) => String(Math.round(Number(n || 0)));
    const rows = names
      .map((nm, idx) => {
        const c = continents[idx] || {};
        const cleared = Array.isArray(c.cl) ? c.cl.filter(Boolean).length : 0;
        const pzDone = Array.isArray(c.pz) ? c.pz.length : 0;
        const best =
          Array.isArray(c.best) && c.best.length
            ? Math.max(...c.best.map((x) => Number(x || 0)))
            : 0;
        const pct = Math.min(100, Math.round((Number(c.cnt || 0) / (targets[idx] || 1)) * 100));
        const status = c.act ? 'Pulih' : `${pct}% (${fmtFn(c.cnt || 0)})`;
        return `<div class="card" style="margin:0;padding:5px 8px;display:flex;justify-content:space-between;align-items:center;gap:6px">
        <div style="min-width:0;flex:1">
          <b style="font-size:11px;color:${c.act ? '#FFF2B4' : '#E5CD82'}">${idx + 1}. ${nm}</b>
          <div style="font-size:9.5px;color:rgb(206 224 236 / 0.78)">Pohon: ${status} · Cendekiawan: ${pzDone}/3 · Tier: ${cleared}/5</div>
        </div>
        <span style="font-size:10px;color:#7EC8E3;font-weight:700;white-space:nowrap">Rekor ${best} pt</span>
      </div>`;
      })
      .join('');
    const hasEnding =
      typeof S !== 'undefined' &&
      S &&
      (S.seenEnding ||
        S.worldRestored ||
        (continents.length && continents.every((x) => x && x.act)));
    const epilogBtn = hasEnding
      ? `<button type="button" onclick="MainMenu.closePauseCompass();if(typeof Cutscenes!=='undefined'&&Cutscenes.play)Cutscenes.play('ending',()=>{if(typeof setScr==='function')setScr('world')})" style="margin-top:6px">Putar Epilog Fajar Kelima Pohon</button>`
      : `<div style="font-size:9.5px;color:rgb(206 224 236 / 0.68);margin-top:4px">Aktifkan kelima Pohon Yggdrasil untuk membuka Epilog Dunia.</div>`;
    return `<div class="ui-fixed-panel compass-themed-panel" data-ui-el="rematch.panel">
      <div class="ui-fixed-body" style="justify-content:flex-start;gap:5px">
        <div style="display:flex;flex-direction:column;gap:4px">${rows}</div>
        <div style="text-align:center">${epilogBtn}</div>
      </div>
    </div>`;
  }

  const INLINE_OPENERS = {
    archive: () => `
      <div class="card">
        <p style="margin:0 0 6px"><b style="color:#FFF2B4">Mathgic</b> \u2014 Interactive Trigonometry Expedition</p>
        <p style="margin:0;line-height:1.5">Explore five harmonic continents, awaken Sacred Yggdrasil sanctuaries, and restore the Keeper of Ratios.</p>
      </div>
      <div class="card">
        <p style="margin:0;font-size:11px;color:#7EC8E3">Archive Manifest \u00b7 Audio Score: Mathgic Sequenced Score</p>
      </div>
    `,
    achievements: () => {
      if (typeof openAchievements === 'function') openAchievements();
    },
    expedition_records: () => buildExpeditionRecordsHtml(),
  };

  function runInlineOpener(id) {
    const fn = INLINE_OPENERS[id];
    return typeof fn === 'function' ? fn() : undefined;
  }

  function getBranchSpec(subId) {
    return NESTED_NODES[subId] || EXTRA_BRANCH_NODES[subId] || null;
  }

  function classifyNodeType(id) {
    if (getBranchSpec(id)) return 'menu';
    if (String(id).startsWith('leaf_')) return 'leaf';
    if (Object.prototype.hasOwnProperty.call(INLINE_OPENERS, id)) return 'inline';
    return 'action';
  }

  /**
   * Build an isolated, non-circular doubly linked tree for a single main compass button.
   * Siblings share prev/next links at the same depth (null at first and last) and parent links
   * upward. Main buttons are never linked to each other.
   */
  function buildButtonNavTree(mainItem) {
    if (!mainItem) return null;
    const buildChildren = (rawItems, parentNode, depth, ancestors) => {
      const list = [];
      for (const raw of rawItems || []) {
        if (!raw || !raw.id || ancestors.has(raw.id)) continue;
        const spec = getBranchSpec(raw.id);
        const nodeType = classifyNodeType(raw.id);
        const node = {
          id: raw.id,
          buttonId: mainItem.id,
          title: spec ? spec.title : raw.label || raw.id,
          type: nodeType,
          leafId: nodeType === 'leaf' ? raw.id : null,
          items: spec ? spec.items : null,
          html: '',
          requiresProg: Boolean(raw.requiresProg),
          depth,
          parent: parentNode,
          prev: null,
          next: null,
          children: [],
          firstChild: null,
          isNavigableView: nodeType !== 'action',
        };
        if (spec && spec.items && spec.items.length) {
          const nextAncestors = new Set(ancestors);
          nextAncestors.add(raw.id);
          node.children = buildChildren(spec.items, node, depth + 1, nextAncestors);
          node.firstChild = node.children[0] || null;
        }
        list.push(node);
      }
      // Non-circular doubly linked list across siblings at this depth
      for (let i = 0; i < list.length; i++) {
        list[i].prev = i > 0 ? list[i - 1] : null;
        list[i].next = i < list.length - 1 ? list[i + 1] : null;
      }
      return list;
    };

    const rootNode = {
      id: mainItem.id,
      buttonId: mainItem.id,
      title: mainItem.label,
      type: 'menu',
      leafId: null,
      items: mainItem.subs || [],
      html: '',
      requiresProg: false,
      depth: 0,
      parent: null,
      prev: null,
      next: null,
      children: [],
      firstChild: null,
      isNavigableView: true,
    };
    const ancestors = new Set([mainItem.id]);
    rootNode.children = buildChildren(mainItem.subs || [], rootNode, 1, ancestors);
    rootNode.firstChild = rootNode.children[0] || null;
    return rootNode;
  }

  function buildButtonNavTreeById(buttonId, isPause) {
    const pool = isPause ? PAUSE_ITEMS : MENU_ITEMS;
    const item = pool.find((m) => m.id === buttonId);
    return buildButtonNavTree(item);
  }

  function buildDialSvg() {
    let tickLines = '';
    let tickLabels = '';
    for (let d = 0; d < 360; d += 5) {
      const major = d % 45 === 0;
      const mid = d % 15 === 0;
      const r1 = major ? 128 : mid ? 133 : 137;
      const r2 = 144;
      const rad = (d - 90) * (Math.PI / 180);
      const x1 = (200 + Math.cos(rad) * r1).toFixed(1);
      const y1 = (200 + Math.sin(rad) * r1).toFixed(1);
      const x2 = (200 + Math.cos(rad) * r2).toFixed(1);
      const y2 = (200 + Math.sin(rad) * r2).toFixed(1);
      const opacity = major ? '0.52' : mid ? '0.30' : '0.16';
      const sw = major ? '1.2' : '0.8';
      tickLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#E5CD82" stroke-opacity="${opacity}" stroke-width="${sw}" />`;

      if (major) {
        const lr = 116;
        const lx = (200 + Math.cos(rad) * lr).toFixed(1);
        const ly = (200 + Math.sin(rad) * lr).toFixed(1);
        const label = String(d).padStart(3, '0');
        tickLabels += `<text x="${lx}" y="${ly}" fill="#E5CD82" fill-opacity="0.48" font-size="8.5" font-family="'Perfect DOS VGA 437', monospace" text-anchor="middle" dominant-baseline="central">${label}</text>`;
      }
    }
    return `<svg class="degree-dial" viewBox="0 0 400 400" aria-hidden="true">
      <g data-ui-el="mainMenu.dialOuterCircle"><circle cx="200" cy="200" r="144" fill="none" stroke="rgba(229, 205, 130, 0.28)" stroke-width="0.9" /></g>
      <g data-ui-el="mainMenu.dialInnerCircle"><circle cx="200" cy="200" r="128" fill="none" stroke="rgba(126, 200, 227, 0.20)" stroke-width="0.8" /></g>
      <g data-ui-el="mainMenu.dialTicks">${tickLines}</g>
      <g data-ui-el="mainMenu.dialDegreeLabels">${tickLabels}</g>
    </svg>`;
  }

  function buildConstellationSvg() {
    // 5-vertex astral pentagon + celestial star points in ColorHunt Midnight/Starlight palette
    const pts = [0, 72, 144, 216, 288].map((deg) => {
      const rad = (deg - 90) * (Math.PI / 180);
      return {
        x: (200 + Math.cos(rad) * 162).toFixed(1),
        y: (200 + Math.sin(rad) * 162).toFixed(1),
        ix: (200 + Math.cos(rad) * 92).toFixed(1),
        iy: (200 + Math.sin(rad) * 92).toFixed(1),
      };
    });
    let web = '';
    for (let i = 0; i < 5; i++) {
      const a = pts[i],
        b = pts[(i + 2) % 5],
        n = pts[(i + 1) % 5];
      web += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="rgba(126, 200, 227, 0.14)" stroke-width="0.7" stroke-dasharray="3 4" />`;
      web += `<line x1="${a.x}" y1="${a.y}" x2="${n.x}" y2="${n.y}" stroke="rgba(229, 205, 130, 0.12)" stroke-width="0.6" />`;
      web += `<line x1="${a.ix}" y1="${a.iy}" x2="${a.x}" y2="${a.y}" stroke="rgba(229, 205, 130, 0.18)" stroke-width="0.7" />`;
      web += `<circle cx="${a.x}" cy="${a.y}" r="2.2" fill="#FFF2B4" fill-opacity="0.72" />`;
      web += `<circle cx="${a.ix}" cy="${a.iy}" r="1.5" fill="#7EC8E3" fill-opacity="0.6" />`;
    }
    // Deterministic seeded background starfield inside compass sphere
    let stars = '';
    let seed = 1794;
    for (let s = 0; s < 36; s++) {
      seed = (seed * 16807) % 2147483647;
      const a = ((seed % 3600) / 3600) * Math.PI * 2;
      seed = (seed * 16807) % 2147483647;
      const r = 34 + ((seed % 1000) / 1000) * 148;
      const sx = (200 + Math.cos(a) * r).toFixed(1);
      const sy = (200 + Math.sin(a) * r).toFixed(1);
      const rad = s % 5 === 0 ? '1.3' : '0.8';
      const col = s % 3 === 0 ? '#7EC8E3' : '#FFF2B4';
      const op = s % 4 === 0 ? '0.68' : '0.32';
      stars += `<circle cx="${sx}" cy="${sy}" r="${rad}" fill="${col}" fill-opacity="${op}" />`;
    }
    return `<svg class="constellation-map" viewBox="0 0 400 400" aria-hidden="true">
      <g data-ui-el="mainMenu.constellationOrbit">
        <circle cx="200" cy="200" r="168" fill="none" stroke="rgba(229, 205, 130, 0.16)" stroke-width="0.8" stroke-dasharray="2 6" />
        <ellipse cx="200" cy="200" rx="146" ry="72" transform="rotate(-18 200 200)" fill="none" stroke="rgba(60, 91, 111, 0.34)" stroke-width="0.7" />
        <ellipse cx="200" cy="200" rx="146" ry="72" transform="rotate(54 200 200)" fill="none" stroke="rgba(60, 91, 111, 0.28)" stroke-width="0.7" />
      </g>
      <g data-ui-el="mainMenu.constellationStars">${stars}</g>
      <g data-ui-el="mainMenu.constellationWeb">${web}</g>
    </svg>`;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById('mathgic-main-menu-styles'))
      return;
    const style = document.createElement('style');
    style.id = 'mathgic-main-menu-styles';
    style.textContent = `
      #ov:has(.game-menu) {
        padding: 0 !important;
        overflow: hidden !important;
        background: oklch(0.21 0.045 253) !important;
      }

      #mm-pause-overlay {
        position: absolute;
        inset: 0;
        z-index: 28;
        background: rgb(10 25 47 / 0.94);
        backdrop-filter: blur(6px);
        display: flex;
        flex-direction: column;
      }

      /* ColorHunt Constellation Compass Palette (perceptually balanced OKLCH tokens):
         Midnight Navy #0A192F, Deep Indigo #153448, Muted Slate #3C5B6F,
         Starlight Gold #E5CD82, Bright Starlight #FFF2B4, Astral Cyan #7EC8E3 */
      .game-menu {
        --navy-deep: oklch(0.21 0.045 253);
        --navy-mid: oklch(0.31 0.055 236);
        --slate: oklch(0.45 0.052 232);
        --gold: oklch(0.84 0.095 92);
        --gold-soft: oklch(0.64 0.08 89);
        --starlight: oklch(0.95 0.075 98);
        --cyan: oklch(0.80 0.085 215);
        --danger: oklch(0.73 0.16 22);
        --border-gold: rgb(229 205 130 / 0.34);
        --border-cyan: rgb(126 200 227 / 0.32);
        --border-subtle: rgb(229 205 130 / 0.16);
        --border-ink: rgb(0 0 0 / 0.28);
        --mm-r-outer: 0.65em;
        --mm-pad: 0.25em;
        --mm-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
        color: var(--gold);
        font-family: var(--f-vhs, "EAS VHS", monospace);
        font-size-adjust: from-font;
        font-variant-numeric: tabular-nums;
        font-synthesis: none;
        container-type: size;
        container-name: mm-stage;
        position: relative;
        width: 100%;
        height: 100%;
        min-height: 100%;
        overflow: hidden;
        background:
          radial-gradient(circle at 50% 48%, rgb(21 52 72 / 0.65), transparent 44%),
          radial-gradient(circle at 50% 50%, oklch(0.27 0.05 238) 0%, var(--navy-deep) 54%, oklch(0.16 0.038 254) 100%);
        isolation: isolate;
      }

      :is(#ov, #mm-pause-overlay) .game-menu button {
        color: inherit;
        background: transparent;
        border: 0;
        border-radius: 0;
        box-shadow: none;
        margin: 0;
        padding: 0;
        height: auto;
        min-height: 0 !important;
        min-width: 0 !important;
        line-height: normal;
        font: inherit;
        vertical-align: baseline;
        text-shadow: none;
        display: block;
      }

      :is(#ov, #mm-pause-overlay) .game-menu button:hover:not(:disabled),
      :is(#ov, #mm-pause-overlay) .game-menu button:active:not(:disabled) {
        filter: none;
        box-shadow: none;
        background: transparent;
      }

      :is(#ov, #mm-pause-overlay) .game-menu :is(button, input):focus-visible {
        outline: 2px solid var(--cyan);
        outline-offset: 2px;
      }

      .game-menu::before,
      .game-menu::after {
        position: absolute;
        z-index: 4;
        left: 0;
        width: 100%;
        height: 1px;
        content: "";
        background: linear-gradient(90deg, transparent, rgb(229 205 130 / 0.36), transparent);
      }

      .game-menu::before { top: var(--mm-hdr-h, 10.5%); }
      .game-menu::after { bottom: var(--mm-ftr-h, 7.5%); }

      .grain {
        position: absolute;
        z-index: 5;
        inset: 0;
        pointer-events: none;
        opacity: 0.14;
        background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.18'/%3E%3C/svg%3E");
        mix-blend-mode: screen;
      }

      .menu-header,
      .menu-footer {
        position: absolute;
        z-index: 20;
        left: max(3.2%, env(safe-area-inset-left, 0px));
        right: max(3.2%, env(safe-area-inset-right, 0px));
        display: flex;
        align-items: center;
        justify-content: space-between;
        text-transform: uppercase;
      }

      .menu-header {
        top: 0;
        height: var(--mm-hdr-h, 10.5%);
        padding-top: env(safe-area-inset-top, 0px);
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 0.9em;
        font-family: var(--f-logo, "Cinzel", serif);
        font-kerning: normal;
        font-size: clamp(0.85rem, 2.1cqmin, 1.35rem);
        line-height: 1.1;
        letter-spacing: 0.2em;
        color: var(--starlight);
      }

      .brand small {
        display: block;
        margin-bottom: 0.25em;
        color: rgb(229 205 130 / 0.65);
        font: 400 0.48em/1 var(--f-vhs, "EAS VHS", monospace);
        letter-spacing: 0.26em;
      }

      .brand-mark {
        display: grid;
        width: 2.2em;
        aspect-ratio: 1;
        place-items: center;
        border: 1px solid rgb(229 205 130 / 0.65);
        background: rgb(21 52 72 / 0.48);
        box-shadow: 0 1px 2px rgb(0 0 0 / 0.25), 0 6px 14px rgb(0 0 0 / 0.22);
        transform: rotate(45deg);
        font-size: 1em;
      }

      .brand-mark > span {
        transform: rotate(-45deg);
        display: inline-block;
      }

      .system-state {
        display: flex;
        align-items: center;
        gap: 0.9em;
        color: rgb(206 224 236 / 0.8);
        font-size: clamp(0.5rem, 1.15cqmin, 0.72rem);
        letter-spacing: 0.18em;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-header-btn {
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        padding: 0.45em 1.15em !important;
        border: 1px solid var(--border-gold) !important;
        border-radius: calc(var(--mm-r-outer) - var(--mm-pad)) !important;
        background: rgb(21 52 72 / 0.6) !important;
        color: var(--starlight) !important;
        font-size: clamp(0.55rem, 1.25cqmin, 0.78rem) !important;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        white-space: nowrap;
        cursor: pointer;
        box-shadow: 0 1px 1px var(--border-ink), 0 4px 10px rgb(0 0 0 / 0.2) !important;
        transition: transform 150ms var(--mm-ease-out), border-color 180ms ease, background 180ms ease;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-header-btn:hover:not(:disabled) {
        background: rgb(229 205 130 / 0.2) !important;
        border-color: var(--starlight) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-header-btn:active:not(:disabled) {
        transform: scale(0.96);
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-quick-btn {
        padding: 0.36em 0.72em !important;
        font-size: clamp(0.48rem, 1.08cqmin, 0.7rem) !important;
        border-color: var(--border-cyan) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-quick-btn.active {
        background: rgb(31 112 128 / 0.36) !important;
        border-color: var(--cyan) !important;
        color: var(--starlight) !important;
      }

      .signal-dot {
        display: inline-block;
        width: 6px;
        height: 6px;
        min-width: 0;
        min-height: 0;
        flex: 0 0 auto;
        border-radius: 50%;
        background: var(--cyan);
        box-shadow: none;
        animation: mm-pulse 2.2s ease-in-out infinite;
      }

      .viewport {
        position: absolute;
        inset: calc(var(--mm-hdr-h, 10.5%) + 0.1%) 0 calc(var(--mm-ftr-h, 7.5%) + 0.1%);
        display: grid;
        place-items: center;
        overflow: hidden;
      }

      .camera {
        width: var(--mm-cam-px, min(76vw, 68vh));
        height: var(--mm-cam-px, min(76vw, 68vh));
        transform-origin: 50% 50%;
        transform: translate3d(0%, 0%, 0) scale(1);
        transition: transform 420ms var(--mm-ease-out);
        will-change: transform;
      }

      .compass-shell {
        position: relative;
        width: 100%;
        height: 100%;
      }

      .constellation-map,
      .degree-dial {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }

      .degree-dial {
        inset: 12%;
        width: 76%;
        height: 76%;
      }

      .outer-ring,
      .inner-ring {
        position: absolute;
        border-radius: 50%;
        pointer-events: none;
      }

      .outer-ring {
        inset: 12%;
        border: 1px solid rgb(229 205 130 / 0.72);
        box-shadow:
          0 0 2.2em rgb(126 200 227 / 0.1),
          inset 0 0 2em rgb(21 52 72 / 0.45);
      }

      .outer-ring::before,
      .outer-ring::after {
        position: absolute;
        inset: -1.6%;
        border: 1px dashed rgb(229 205 130 / 0.28);
        border-radius: 50%;
        content: "";
      }

      .outer-ring::after {
        inset: 2.6%;
        border-style: dotted;
        border-color: rgb(126 200 227 / 0.28);
      }

      .inner-ring {
        inset: 25%;
        border: 1px solid rgb(126 200 227 / 0.34);
      }

      .inner-ring::before,
      .inner-ring::after {
        position: absolute;
        top: 50%;
        left: -8%;
        width: 116%;
        height: 1px;
        content: "";
        background: linear-gradient(90deg, transparent, rgb(126 200 227 / 0.24), transparent);
      }

      .inner-ring::after {
        transform: rotate(90deg);
      }

      .radar-sweep {
        position: absolute;
        z-index: -1;
        inset: 25%;
        border-radius: 50%;
        opacity: 0.16;
        background: conic-gradient(from 230deg, transparent 0deg, transparent 290deg, var(--cyan) 360deg);
        animation: mm-scan 9s linear infinite;
      }

      .coordinates {
        position: absolute;
        left: 50%;
        color: rgb(229 205 130 / 0.5);
        font-size: clamp(0.45rem, 1.05cqmin, 0.68rem);
        letter-spacing: 0.22em;
        transform: translateX(-50%);
      }

      .coordinates--top { top: 15.5%; }
      .coordinates--bottom { bottom: 15.5%; }

      .needle {
        position: absolute;
        z-index: 2;
        top: 50%;
        left: 50%;
        width: 3.8%;
        height: 76%;
        transform-origin: 50% 50%;
        transform: translate(-50%, -50%) rotate(-18deg);
        transition: transform 60ms linear;
        will-change: transform;
        pointer-events: none;
      }

      .needle-north,
      .needle-south {
        position: absolute;
        left: 50%;
        width: 92%;
        transform: translateX(-50%);
        clip-path: polygon(50% 0, 100% 100%, 50% 80%, 0 100%);
      }

      .needle-north {
        top: 0;
        height: 50%;
        background: linear-gradient(90deg, oklch(0.48 0.08 88), var(--starlight) 48%, var(--gold) 54%, oklch(0.45 0.075 88));
        filter: drop-shadow(0 0 0.6em rgb(229 205 130 / 0.85));
      }

      .needle-south {
        bottom: 0;
        height: 44%;
        transform: translateX(-50%) rotate(180deg);
        background: linear-gradient(90deg, var(--navy-mid), var(--cyan) 50%, var(--navy-deep));
        opacity: 0.78;
      }

      .pivot {
        position: absolute;
        z-index: 4;
        top: 50%;
        left: 50%;
        display: grid;
        width: 5.4%;
        aspect-ratio: 1;
        place-items: center;
        border: 1px solid var(--gold);
        border-radius: 50%;
        background: var(--navy-deep);
        box-shadow: 0 1px 2px var(--border-ink), 0 0 1.6em rgb(229 205 130 / 0.28);
        transform: translate(-50%, -50%);
      }

      .pivot span {
        width: 22%;
        aspect-ratio: 1;
        border-radius: 50%;
        background: var(--starlight);
      }

      .center-readout {
        position: absolute;
        z-index: 3;
        top: 56%;
        left: 50%;
        display: flex;
        min-width: 34%;
        flex-direction: column;
        align-items: center;
        padding: 1.4% 3.2%;
        border-radius: 999em;
        background: radial-gradient(ellipse at center, rgb(10 25 47 / 0.94) 45%, transparent 76%);
        transform: translateX(-50%);
        text-align: center;
        pointer-events: none;
        transition: opacity 280ms ease;
      }

      .center-readout--hidden {
        opacity: 0;
      }

      .readout-index {
        color: rgb(126 200 227 / 0.85);
        font-family: var(--f-arcade, "Press Start 2P", monospace);
        font-size: clamp(0.42rem, 0.92cqmin, 0.6rem);
        letter-spacing: 0.2em;
      }

      .center-readout strong {
        margin: 0.22em 0 0.28em;
        font: 500 clamp(0.68rem, 1.48cqmin, 0.94rem)/1.25 var(--f-arcade, "Press Start 2P", monospace);
        font-kerning: normal;
        text-wrap: balance;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--starlight);
        text-shadow: 0 0.15em 1em oklch(0.14 0.04 254);
      }

      .center-readout small {
        color: rgb(206 224 236 / 0.72);
        font-family: var(--f-body, "Pixel Arial 11", monospace);
        font-size: clamp(0.46rem, 0.95cqmin, 0.62rem);
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .radial-menu {
        position: absolute;
        inset: 0;
      }

      /* Tabular Buttons: all 5 radial nodes share uniform % width (--mm-node-w) measured largest-first */
      :is(#ov, #mm-pause-overlay) .game-menu .menu-node {
        position: absolute;
        z-index: 8;
        display: grid;
        justify-items: center;
        width: var(--mm-node-w, 25%);
        min-width: 0;
        padding: 1.4% 2%;
        border: 0;
        background: transparent;
        transform: translate(-50%, -50%);
        cursor: pointer;
        text-align: center;
        text-transform: uppercase;
        transition: opacity 320ms ease, transform 220ms var(--mm-ease-out);
      }

      :is(#ov, #mm-pause-overlay) .game-menu .menu-node:hover,
      :is(#ov, #mm-pause-overlay) .game-menu .menu-node:active {
        background: transparent !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .menu-node:hover:not(.menu-node--selected),
      :is(#ov, #mm-pause-overlay) .game-menu .menu-node:focus-visible:not(.menu-node--selected) {
        transform: translate(-50%, -50%);
      }

      :is(#ov, #mm-pause-overlay) .game-menu .menu-node:active:not(.menu-node--selected) {
        transform: translate(-50%, -50%);
      }

      .menu-node--sector .node-index {
        color: var(--cyan);
      }

      .menu-node--dim {
        opacity: 0 !important;
        pointer-events: none;
      }

      .menu-node::before,
      .menu-node::after {
        position: absolute;
        top: 50%;
        width: 14%;
        height: 1px;
        content: "";
        background: rgb(229 205 130 / 0.45);
        transition: width 260ms var(--mm-ease-out), background 260ms ease;
      }

      .menu-node::before { left: -8%; }
      .menu-node::after { right: -8%; }

      .node-index {
        margin-bottom: 0.35em;
        color: rgb(126 200 227 / 0.78);
        font-family: var(--f-arcade, "Press Start 2P", monospace);
        font-size: clamp(0.4rem, 0.85cqmin, 0.56rem);
        letter-spacing: 0.14em;
        transition: color 220ms ease;
      }

      .node-label {
        white-space: nowrap;
        font: 500 clamp(0.68rem, 1.38cqmin, 0.92rem)/1.2 var(--f-title, "Pixellari", monospace);
        font-kerning: normal;
        letter-spacing: 0.08em;
        color: var(--gold);
        text-shadow: 0 0.15em 0.6em oklch(0.14 0.04 254);
        transition: color 220ms ease, text-shadow 220ms ease;
      }

      .node-marker {
        position: absolute;
        bottom: -0.35em;
        left: 50%;
        width: 0.42em;
        aspect-ratio: 1;
        border: 1px solid var(--gold);
        transform: translateX(-50%) rotate(45deg);
        transition: background 220ms ease;
      }

      .menu-node:hover .node-label,
      .menu-node:focus-visible .node-label,
      .menu-node--sector .node-label,
      .menu-node--selected .node-label {
        color: var(--starlight);
        text-shadow: 0 0 0.9em rgb(229 205 130 / 0.65);
      }

      .menu-node:hover::before,
      .menu-node:hover::after,
      .menu-node:focus-visible::before,
      .menu-node:focus-visible::after {
        background: rgb(255 242 180 / 0.72);
      }

      .menu-node--selected::before,
      .menu-node--selected::after {
        opacity: 0;
        width: 0;
      }

      .menu-node--selected .node-marker {
        background: var(--starlight);
      }

      /* Inline Nested Compass Sub-Menu Room (origin-aware, fixed full-height, zero scroll) */
      .sub-menu-room {
        position: absolute;
        z-index: 16;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        gap: 0.9cqh;
        width: var(--mm-room-w, 30%);
        max-width: 84%;
        height: var(--mm-room-h, 86%);
        max-height: var(--mm-room-h, 86%);
        padding: 0.35em 0 0.2em;
        overflow: hidden;
        box-sizing: border-box;
        transform: translate(-50%, -50%);
        opacity: 0;
        pointer-events: none;
        transition: opacity 220ms ease, left 280ms var(--mm-ease-out);
      }

      .sub-menu-room--wide {
        width: var(--mm-wide-w, 55%);
        max-width: calc(var(--mm-wide-w, 55%) + 1%);
        height: var(--mm-room-h, 86%);
        max-height: var(--mm-room-h, 86%);
        background: transparent;
        border: 0;
        padding: 0;
        box-shadow: none;
        overflow: hidden;
      }

      /* Previous-1 Pushed-Back Sub-Menu Column */
      .sub-menu-ghost {
        position: absolute;
        z-index: 14;
        display: flex;
        flex-direction: column;
        gap: 0.7cqh;
        width: var(--mm-ghost-w, 15%);
        max-height: var(--mm-ghost-h, 86%);
        overflow: hidden;
        transform: translate(-50%, -50%);
        opacity: 0;
        pointer-events: none;
        cursor: pointer;
        filter: none;
        transition: opacity 220ms ease, left 280ms var(--mm-ease-out);
      }

      .sub-menu-ghost.open {
        opacity: 0.62;
        pointer-events: auto;
      }

      .sub-menu-ghost.open:hover {
        opacity: 0.92;
      }

      .sub-menu-ghost .sub-ghost-item:hover {
        color: var(--starlight);
        border-color: var(--starlight);
      }

      .sub-menu-ghost .sub-ghost-eyebrow {
        font-size: clamp(0.45rem, 1cqmin, 0.65rem);
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--cyan);
        border-bottom: 1px solid var(--border-subtle);
        padding-bottom: 0.45em;
        margin-bottom: 0.2em;
      }

      .sub-menu-ghost .sub-ghost-item {
        padding: 0.45em 0.65em;
        border-left: 2px solid var(--border-gold);
        background: linear-gradient(90deg, rgb(21 52 72 / 0.28), transparent);
        font-family: var(--f-title, "Pixellari", monospace);
        font-size: clamp(0.6rem, 1.25cqmin, 0.8rem);
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: rgb(206 224 236 / 0.74);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sub-menu-ghost .sub-ghost-item--active {
        border-left: 2px solid var(--starlight);
        color: var(--starlight);
        background: linear-gradient(90deg, rgb(229 205 130 / 0.18), transparent);
      }

      .sub-menu-ghost--right .sub-ghost-item {
        text-align: left;
        border-left: 0;
        border-right: 2px solid var(--border-gold);
        background: linear-gradient(270deg, rgb(21 52 72 / 0.28), transparent);
      }

      .sub-menu-ghost--right .sub-ghost-item--active {
        border-right: 2px solid var(--starlight);
        background: linear-gradient(270deg, rgb(229 205 130 / 0.18), transparent);
      }

      .sub-menu-room.open {
        opacity: 1;
        pointer-events: auto;
      }

      .sub-menu-room--left { align-items: flex-start; text-align: left; transform-origin: left center; }
      .sub-menu-room--right { align-items: flex-end; text-align: right; transform-origin: right center; }
      .sub-menu-room--center { align-items: center; text-align: center; transform-origin: top center; }

      .sub-room-eyebrow {
        font-family: var(--f-vhs, "EAS VHS", monospace);
        font-size: clamp(0.46rem, 1cqmin, 0.65rem);
        letter-spacing: 0.08em;
        line-height: 1.25;
        text-transform: uppercase;
        text-align: left;
        color: var(--cyan);
        border-bottom: 1px solid var(--border-gold);
        padding-bottom: 0.35em;
        width: 100%;
        box-sizing: border-box;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sub-room-title {
        font-family: var(--f-title, "Pixellari", monospace);
        font-kerning: normal;
        text-wrap: balance;
        font-size: clamp(0.76rem, 1.56cqmin, 1rem);
        line-height: 1.2;
        letter-spacing: 0.08em;
        color: var(--starlight);
        text-transform: uppercase;
        margin: 0;
      }

      .sub-menu-room--wide .sub-room-title {
        align-self: center;
        text-align: center;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-btn {
        position: relative;
        box-sizing: border-box;
        width: 100%;
        display: flex !important;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 0.52em 0.9em !important;
        border: 0 !important;
        border-left: 2px solid rgb(229 205 130 / 0.5) !important;
        background: linear-gradient(90deg, rgb(21 52 72 / 0.55), rgb(10 25 47 / 0.12)) !important;
        font-family: var(--f-title, "Pixellari", monospace) !important;
        font-kerning: normal;
        font-size: clamp(0.7rem, 1.42cqmin, 0.9rem) !important;
        line-height: 1.2 !important;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        text-align: inherit;
        white-space: nowrap;
        cursor: pointer;
        color: var(--gold) !important;
        text-shadow: 0 0.15em 0.8em oklch(0.13 0.03 254);
        box-shadow: 0 1px 1px rgb(0 0 0 / 0.18), 0 4px 10px rgb(0 0 0 / 0.16);
        transition: border-color 140ms ease, color 140ms ease, background 140ms ease, transform 160ms var(--mm-ease-out);
      }

      .sub-btn-copy {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        min-width: 0;
      }

      .sub-menu-room--right .sub-btn-copy {
        align-items: flex-end;
        text-align: right;
      }

      .sub-menu-room--center .sub-btn-copy {
        align-items: center;
        text-align: center;
      }

      .sub-btn-title {
        display: block;
      }

      .sub-btn-desc {
        display: block;
        font-family: var(--f-body, "Pixel Arial 11", monospace);
        font-size: clamp(0.48rem, 0.96cqmin, 0.62rem);
        letter-spacing: 0.02em;
        text-transform: none;
        color: rgb(206 224 236 / 0.78);
        font-weight: 400;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }

      .sub-btn-chev {
        font-family: var(--f-math, "Perfect DOS VGA 437", monospace);
        font-size: 0.82em;
        color: var(--cyan);
        opacity: 0.82;
        flex-shrink: 0;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-menu-room--right .sub-btn {
        flex-direction: row-reverse;
        border-left: 0 !important;
        border-right: 2px solid rgb(229 205 130 / 0.5) !important;
        background: linear-gradient(270deg, rgb(21 52 72 / 0.55), rgb(10 25 47 / 0.12)) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-menu-room--center .sub-btn {
        justify-content: center;
        border-left: 0 !important;
        border-bottom: 1px solid var(--border-gold) !important;
        background: rgb(21 52 72 / 0.34) !important;
        text-align: center;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-btn:hover:not(:disabled) {
        border-color: var(--starlight) !important;
        color: var(--starlight) !important;
        background: linear-gradient(90deg, rgb(229 205 130 / 0.18), transparent) !important;
        transform: none !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-menu-room--right .sub-btn:hover:not(:disabled) {
        background: linear-gradient(270deg, rgb(229 205 130 / 0.18), transparent) !important;
        transform: none !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-menu-room--center .sub-btn:hover:not(:disabled) {
        background: rgb(229 205 130 / 0.16) !important;
        transform: none !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-btn--locked {
        background: linear-gradient(90deg, rgb(44 54 62 / 0.42), rgb(20 26 32 / 0.14)) !important;
        border-left-color: rgb(142 154 164 / 0.34) !important;
        color: rgb(164 176 186 / 0.56) !important;
        filter: grayscale(0.85);
        opacity: 0.68;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-menu-room--right .sub-btn--locked {
        background: linear-gradient(270deg, rgb(44 54 62 / 0.42), rgb(20 26 32 / 0.14)) !important;
        border-right-color: rgb(142 154 164 / 0.34) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-btn--locked .sub-btn-chev {
        color: rgb(156 168 178 / 0.55);
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-btn--locked:hover:not(:disabled) {
        opacity: 0.86;
        border-color: rgb(172 184 194 / 0.58) !important;
        color: rgb(202 212 220 / 0.82) !important;
        background: linear-gradient(90deg, rgb(64 76 88 / 0.48), rgb(26 34 42 / 0.16)) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-menu-room--right .sub-btn--locked:hover:not(:disabled) {
        background: linear-gradient(270deg, rgb(64 76 88 / 0.48), rgb(26 34 42 / 0.16)) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-btn:active:not(:disabled) {
        transform: scale(0.985) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      /* Nested Leaf Controls inside Compass Room (full-height coherent box, zero scroll) */
      .mm-leaf-box {
        width: 100%;
        flex: 1 1 0;
        min-height: 0;
        height: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        gap: 0.45cqh;
        padding: 10px 14px;
        overflow: hidden;
        background: linear-gradient(90deg, rgb(21 52 72 / 0.44), rgb(10 25 47 / 0.04) 85%);
        border: 0;
        border-left: 2px solid rgb(229 205 130 / 0.55);
        text-align: left;
      }

      .mm-leaf-note {
        font-size: clamp(0.62rem, 1.35cqmin, 0.76rem);
        color: rgb(206 224 236 / 0.74);
        line-height: 1.45;
      }

      .mm-leaf-prompt {
        font-size: clamp(0.66rem, 1.45cqmin, 0.82rem);
        color: var(--cyan);
        margin-bottom: 0.4em;
      }

      .mm-ctrl-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 3%;
        padding: 5px 0;
        border-bottom: 1px solid var(--border-subtle);
        font-size: clamp(0.62rem, 1.26cqmin, 0.76rem);
        line-height: 1.35;
        color: oklch(0.93 0.012 248);
      }

      .mm-ctrl-row:last-child { border-bottom: 0; }

      .mm-num-val {
        display: inline-block;
        min-width: 4.5ch;
        text-align: right;
        font-variant-numeric: tabular-nums;
        color: var(--starlight);
      }

      .mm-range {
        width: 36%;
        min-width: 28%;
        accent-color: var(--gold);
        cursor: pointer;
      }

      .mm-range--cyan {
        accent-color: var(--cyan);
      }

      /* Tabular Control Buttons: uniform % widths via --mm-row-btn-w & --mm-grid-cols */
      :is(#ov, #mm-pause-overlay) .game-menu .mm-ctrl-btn {
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        gap: 0.45em;
        padding: 0.48em 0.9em !important;
        border: 1px solid rgb(229 205 130 / 0.52) !important;
        background: rgb(21 52 72 / 0.85) !important;
        color: var(--starlight) !important;
        font-family: var(--f-math, "Perfect DOS VGA 437", monospace) !important;
        font-size: clamp(0.66rem, 1.4cqmin, 0.82rem) !important;
        line-height: 1.2 !important;
        letter-spacing: 0.08em;
        text-align: center;
        white-space: nowrap;
        box-sizing: border-box;
        cursor: pointer;
        border-radius: calc(var(--mm-r-outer) - var(--mm-pad)) !important;
        box-shadow: 0 1px 1px var(--border-ink), 0 4px 8px rgb(0 0 0 / 0.18) !important;
        transition: transform 140ms var(--mm-ease-out), background 140ms ease, border-color 140ms ease, color 140ms ease;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-ctrl-row > .mm-ctrl-btn:not(.mm-stepper-btn) {
        width: var(--mm-row-btn-w, 28%);
        min-width: var(--mm-row-btn-w, 28%);
        flex-shrink: 0;
      }

      .mm-btn-grid {
        display: grid;
        grid-template-columns: repeat(var(--mm-grid-cols, 3), minmax(0, 1fr));
        gap: 2.2%;
        row-gap: 0.55em;
        width: 100%;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-btn-grid .mm-ctrl-btn {
        width: 100%;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .mm-stepper {
        display: inline-flex;
        align-items: center;
        gap: 0.5em;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-stepper-btn {
        width: 2.3em;
        aspect-ratio: 1;
        padding: 0 !important;
      }

      .mm-font-name {
        color: var(--starlight);
        font-size: 0.92em;
        min-width: 14ch;
        text-align: center;
      }

      .mm-preview-row {
        display: flex;
        align-items: center;
        gap: 4%;
        width: 100%;
      }

      .mm-preview-frame {
        width: 22%;
        aspect-ratio: 1;
        padding: var(--mm-pad);
        border: 1px solid var(--gold);
        background: var(--navy-deep);
        border-radius: var(--mm-r-outer);
        box-shadow: 0 1px 2px var(--border-ink), 0 6px 14px rgb(0 0 0 / 0.25);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .mm-preview-frame svg {
        width: 100%;
        height: 100%;
        border-radius: calc(var(--mm-r-outer) - var(--mm-pad));
      }

      .mm-preview-col {
        display: flex;
        flex-direction: column;
        gap: 0.6em;
        flex: 1;
        min-width: 0;
      }

      .mm-preview-title {
        color: var(--starlight);
        font-weight: 600;
      }

      .mm-ico-play {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transform: translateX(14%);
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-btn-danger {
        border-color: var(--danger) !important;
        color: oklch(0.84 0.11 22) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-ctrl-btn:hover:not(:disabled) {
        background: rgb(229 205 130 / 0.22) !important;
        border-color: var(--starlight) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-ctrl-btn:active:not(:disabled) {
        transform: scale(0.96) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .mm-ctrl-btn.active {
        background: rgb(126 200 227 / 0.22) !important;
        border-color: var(--cyan) !important;
        color: oklch(0.98 0.01 240) !important;
      }

      .mm-inline-host {
        width: 100%;
        flex: 1 1 0;
        min-height: 0;
        height: 100%;
        max-height: none;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        padding-block: 4px;
        box-sizing: border-box;
        color: oklch(0.93 0.012 248);
        text-align: left;
        font-family: var(--f-body, "Pixel Arial 11", monospace);
        font-size: clamp(0.64rem, 1.32cqmin, 0.78rem);
        line-height: 1.45;
      }

      .mm-inline-host .ui-panel-title {
        display: none !important;
      }

      .mm-inline-host p {
        text-wrap: pretty;
        max-width: 65ch;
      }

      .mm-inline-host h3, .mm-inline-host h2 {
        font-family: var(--f-title, "Pixellari", monospace);
        font-kerning: normal;
        text-wrap: balance;
        color: var(--starlight);
        margin: 0 0 0.5em;
      }

      .mm-inline-host button {
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        gap: 0.45em;
        min-width: var(--mm-inline-btn-w, auto);
        min-height: 0 !important;
        white-space: nowrap !important;
        line-height: 1.2 !important;
        padding: 4px 10px;
        border: 1px solid var(--border-gold) !important;
        border-radius: calc(var(--mm-r-outer) - var(--mm-pad)) !important;
        background: rgb(21 52 72 / 0.82) !important;
        color: var(--starlight) !important;
        font-size: 0.92em;
        cursor: pointer;
        margin: 0.2em !important;
        transition: transform 140ms var(--mm-ease-out), border-color 180ms ease;
      }

      .mm-inline-host button:active:not(:disabled) {
        transform: scale(0.96);
      }

      .mm-inline-host .card {
        background: linear-gradient(90deg, rgb(21 52 72 / 0.42), rgb(10 25 47 / 0.04) 88%);
        border: 0;
        border-left: 2px solid rgb(229 205 130 / 0.48);
        padding: 1.6% 2.4% 1.6% 3%;
        margin-bottom: 1.4%;
      }

      .sub-nav-actions {
        display: flex;
        flex-wrap: nowrap;
        white-space: nowrap;
        gap: 1.2em;
        align-items: center;
        flex-shrink: 0;
        margin-top: auto;
        padding-top: 4px;
      }

      .sub-menu-room--wide .sub-nav-actions {
        align-self: center;
      }

      .sub-menu-room--right .sub-nav-actions {
        padding-right: 4px;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-back-btn {
        position: relative;
        display: inline-flex !important;
        align-items: center;
        flex-shrink: 0;
        font-family: var(--f-vhs, "EAS VHS", monospace) !important;
        font-size: clamp(0.55rem, 1.25cqmin, 0.74rem) !important;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: rgb(206 224 236 / 0.78) !important;
        cursor: pointer;
        padding: 0.4em 0.35em !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-back-btn::after {
        content: "";
        position: absolute;
        inset: -0.5em -0.4em;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-back-btn:hover {
        color: var(--starlight) !important;
        background: transparent !important;
        transform: none !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-step-btn {
        position: relative;
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        width: 2.3em;
        aspect-ratio: 1;
        padding: 0 !important;
        border: 1px solid var(--border-gold) !important;
        border-radius: calc(var(--mm-r-outer) - var(--mm-pad)) !important;
        background: rgb(10 25 47 / 0.5) !important;
        color: var(--gold) !important;
        letter-spacing: 0 !important;
        transition: border-color 140ms ease, color 140ms ease, background 140ms ease, transform 140ms var(--mm-ease-out);
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-step-btn::after {
        content: "";
        position: absolute;
        inset: -0.65em;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-step-btn svg {
        width: 58%;
        height: 58%;
        transform: translateX(-6%);
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-step-btn:hover:not(:disabled) {
        color: var(--starlight) !important;
        border-color: rgb(255 242 180 / 0.72) !important;
        background: rgb(24 52 74 / 0.72) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-step-btn:active:not(:disabled) {
        transform: scale(0.95) !important;
      }

      :is(#ov, #mm-pause-overlay) .game-menu .sub-step-btn:disabled {
        opacity: 0.28;
        cursor: default;
        pointer-events: none;
      }

      .menu-footer {
        bottom: 0;
        height: var(--mm-ftr-h, 7.5%);
        padding-bottom: env(safe-area-inset-bottom, 0px);
        color: rgb(206 224 236 / 0.5);
        font-size: clamp(0.45rem, 1cqmin, 0.66rem);
        letter-spacing: 0.16em;
      }

      .footer-center {
        color: rgb(229 205 130 / 0.65);
      }

      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        clip-path: inset(50%);
        opacity: 0;
        pointer-events: none;
        white-space: nowrap;
      }

      .mm-node-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5em;
        padding: 0.1em 0.45em;
        margin-left: 0.4em;
        border-radius: 99px;
        background: oklch(0.60 0.20 25);
        color: #fff6dc;
        font-size: 0.78em;
        font-weight: 800;
        border: 1px solid #ffd84a;
      }

      .sub-btn-meta {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .sub-menu-room--right .sub-btn-meta {
        flex-direction: row-reverse;
      }
      .sub-btn-pill {
        margin: 0;
        flex-shrink: 0;
        padding: 0.12em 0.45em;
        border-radius: 3px;
        font-size: 0.72em;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .sub-btn-pill--lock {
        display: inline-flex;
        align-items: center;
        gap: 0.32em;
        background: rgb(94 106 116 / 0.22);
        border: 1px solid rgb(148 160 170 / 0.38);
        color: rgb(186 196 204 / 0.8);
      }
      .sub-btn-pill--new {
        background: oklch(0.58 0.19 25);
        border: 1px solid #ffd84a;
        color: #fff6dc;
      }

      @keyframes mm-scan {
        to { transform: rotate(360deg); }
      }

      @keyframes mm-pulse {
        50% {
          opacity: 0.35;
        }
      }

      @container mm-stage (max-width: 34em) {
        .sub-menu-ghost { display: none !important; }
        .sub-menu-room,
        .sub-menu-room--wide { width: 86%; max-width: 90%; left: 50% !important; top: 50% !important; }
      }

      @container mm-stage (max-height: 36em) {
        .menu-header { height: 11.5%; }
        .game-menu::before { top: 11.5%; }
        .viewport { inset: 11.6% 0 8.6%; }
        .menu-footer { height: 8.5%; }
        .game-menu::after { bottom: 8.5%; }
      }

      @media (max-width: 560px) {
        .camera { width: var(--mm-cam-px, min(88vw, 66vh)); height: var(--mm-cam-px, min(88vw, 66vh)); }
        .sub-menu-ghost { display: none !important; }
        .menu-node::before,
        .menu-node::after,
        .footer-center,
        .coordinates { display: none; }
        .sub-menu-room,
        .sub-menu-room--wide { width: 88%; max-width: 92%; left: 50% !important; top: 50% !important; }
      }

      @media (max-height: 620px) {
        .menu-header { height: 11.5%; }
        .game-menu::before { top: 11.5%; }
        .viewport { inset: 11.6% 0 8.6%; }
        .menu-footer { height: 8.5%; }
        .game-menu::after { bottom: 8.5%; }
      }

      @media (prefers-reduced-motion: reduce) {
        .game-menu *,
        .game-menu *::before,
        .game-menu *::after {
          scroll-behavior: auto !important;
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
          transition-delay: 0ms !important;
        }
      }
    `;
    if (document.head) document.head.appendChild(style);
  }

  function scopeRoot() {
    if (typeof document === 'undefined') return null;
    if (pauseOpen) {
      const ov = document.getElementById('mm-pause-overlay');
      if (ov) return ov;
    }
    return document.getElementById('ov') || document;
  }

  function mmEl(role) {
    if (typeof document === 'undefined') return null;
    const sc = scopeRoot();
    const byId = document.getElementById((pauseOpen ? 'mmp-' : 'mm-') + role);
    if (sc && sc.nodeType === 1) {
      return sc.querySelector(`[data-mm="${role}"]`) || byId;
    }
    return byId;
  }

  function activeItems() {
    return pauseOpen ? PAUSE_ITEMS : MENU_ITEMS;
  }

  function animateCompassOpen(sc) {
    if (!sc) return;
    const nodes = sc.querySelectorAll('.menu-node');
    if (nodes && nodes.length) {
      nodes.forEach((n) => {
        n.style.opacity = '1';
      });
    }
    const dialCircles = sc.querySelectorAll('.degree-dial circle');
    if (dialCircles && dialCircles.length) {
      dialCircles.forEach((c) => {
        c.style.strokeDashoffset = '';
      });
    }
  }

  function hasProgress() {
    return (
      typeof S !== 'undefined' &&
      S &&
      (S.mat > 0 || (S.c && S.c.some((x) => x.act || x.cnt > 0 || (x.pz && x.pz.length > 0))))
    );
  }

  function getSectorForBearing(degFromNorth, customItems) {
    const items = customItems || activeItems();
    const norm = ((degFromNorth % 360) + 360) % 360;
    let best = items[0];
    let bestDiff = 360;
    for (const item of items) {
      const diff = Math.abs(((norm - item.deg + 540) % 360) - 180);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = item;
      }
    }
    return best;
  }

  function measureNaturalWidth(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return 0;
    const prevW = el.style.width;
    const prevMin = el.style.minWidth;
    const prevFlex = el.style.flex;
    const prevJustify = el.style.justifySelf;
    el.style.width = 'auto';
    el.style.minWidth = '0';
    el.style.flex = 'none';
    el.style.justifySelf = 'start';
    let maxW = Math.ceil(Math.max(el.getBoundingClientRect().width || 0, el.scrollWidth || 0));

    const altRaw = el.dataset && el.dataset.altLabels;
    if (altRaw && el.parentNode && typeof el.cloneNode === 'function') {
      const variants = altRaw
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      if (variants.length) {
        const clone = el.cloneNode(true);
        clone.style.visibility = 'hidden';
        clone.style.position = 'absolute';
        clone.style.left = '-9999px';
        clone.style.top = '-9999px';
        clone.style.width = 'auto';
        clone.style.minWidth = '0';
        clone.style.flex = 'none';
        clone.style.justifySelf = 'start';
        clone.style.pointerEvents = 'none';
        clone.removeAttribute('id');
        // Replace trailing text node (keeping any leading icon SVG/span intact)
        const textNodes = [];
        for (let i = 0; i < clone.childNodes.length; i++) {
          if (clone.childNodes[i].nodeType === 3) textNodes.push(clone.childNodes[i]);
        }
        el.parentNode.appendChild(clone);
        for (const label of variants) {
          if (textNodes.length) {
            textNodes[textNodes.length - 1].nodeValue =
              (el.querySelector('svg') ? ' ' : '') + label;
          } else {
            clone.textContent = label;
          }
          const w = Math.ceil(
            Math.max(clone.getBoundingClientRect().width || 0, clone.scrollWidth || 0),
          );
          if (w > maxW) maxW = w;
        }
        el.parentNode.removeChild(clone);
      }
    }

    el.style.width = prevW;
    el.style.minWidth = prevMin;
    el.style.flex = prevFlex;
    el.style.justifySelf = prevJustify;
    return maxW;
  }

  function syncUniformButtonWidths(scope) {
    if (!CONFIG.tabularButtons.enabled || typeof document === 'undefined') return;
    const sc = scope || scopeRoot();
    if (!sc || sc.nodeType !== 1) return;
    const shell = sc.querySelector('[data-mm="compass"]');
    const vp = sc.querySelector('[data-mm="viewport"]');
    const clampPct = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    // 1. Radial compass nodes -> sorted largest-first -> % of compass shell
    const radial = sc.querySelector('[data-mm="radial-menu"]');
    if (radial && shell && typeof shell.getBoundingClientRect === 'function') {
      const shellW = shell.getBoundingClientRect().width;
      if (shellW > 0) {
        const nodes = Array.from(radial.querySelectorAll('.menu-node'));
        const widths = nodes.map(measureNaturalWidth).sort((a, b) => b - a);
        const maxW = widths[0] || 0;
        if (maxW > 0) {
          const pct = clampPct(
            (maxW / shellW) * 100 + CONFIG.tabularButtons.nodePadPct,
            CONFIG.tabularButtons.nodeMinPct,
            CONFIG.tabularButtons.nodeMaxPct,
          );
          radial.style.setProperty('--mm-node-w', `${pct.toFixed(2)}%`);
        }
      }
    }

    // 2. Non-wide sub-menu stack rooms -> sorted largest-first -> % of viewport
    const room = sc.querySelector('[data-mm="sub-panel"]');
    if (
      room &&
      !room.classList.contains('sub-menu-room--wide') &&
      vp &&
      typeof vp.getBoundingClientRect === 'function'
    ) {
      const vpW = vp.getBoundingClientRect().width;
      if (vpW > 0) {
        const subBtns = Array.from(room.querySelectorAll('.sub-btn'));
        if (subBtns.length) {
          const widths = subBtns.map(measureNaturalWidth).sort((a, b) => b - a);
          const maxW = widths[0] || 0;
          if (maxW > 0) {
            const pct = clampPct(
              (maxW / vpW) * 100 + 5,
              CONFIG.layout.subRoomMinPct,
              CONFIG.layout.subRoomMaxPct,
            );
            room.style.setProperty('--mm-room-w', `${pct.toFixed(2)}%`);
          }
        }
      }
    }

    // 3. Leaf row action buttons -> sorted largest-first -> % of .mm-leaf-box width
    const leafBox = sc.querySelector('.mm-leaf-box');
    if (leafBox && typeof leafBox.getBoundingClientRect === 'function') {
      const boxW = leafBox.getBoundingClientRect().width;
      if (boxW > 0) {
        const rowBtns = Array.from(
          leafBox.querySelectorAll('.mm-ctrl-row > .mm-ctrl-btn:not(.mm-stepper-btn)'),
        );
        if (rowBtns.length) {
          const widths = rowBtns.map(measureNaturalWidth).sort((a, b) => b - a);
          const maxW = widths[0] || 0;
          if (maxW > 0) {
            const pct = clampPct(
              (maxW / boxW) * 100 + CONFIG.tabularButtons.rowBtnPadPct,
              CONFIG.tabularButtons.rowBtnMinPct,
              CONFIG.tabularButtons.rowBtnMaxPct,
            );
            leafBox.style.setProperty('--mm-row-btn-w', `${pct.toFixed(2)}%`);
          }
        }
      }
    }

    // 4. Leaf chip grids -> sorted largest-first -> equal % CSS grid tracks
    sc.querySelectorAll('.mm-btn-grid').forEach((grid) => {
      if (!grid || typeof grid.getBoundingClientRect !== 'function') return;
      const gridW = grid.getBoundingClientRect().width;
      const btns = Array.from(grid.querySelectorAll('.mm-ctrl-btn'));
      if (gridW > 0 && btns.length) {
        const widths = btns.map(measureNaturalWidth).sort((a, b) => b - a);
        const maxW = widths[0] || 0;
        if (maxW > 0) {
          const gapPct = CONFIG.tabularButtons.gridGapPct;
          const cellPct = (maxW / gridW) * 100 + 1.5;
          const cols = Math.max(
            1,
            Math.min(
              btns.length,
              CONFIG.tabularButtons.maxGridCols,
              Math.floor((100 + gapPct) / (cellPct + gapPct)),
            ),
          );
          grid.style.setProperty('--mm-grid-cols', String(cols));
        }
      }
    });

    // 5. Inline progression/archive hosts -> equalize sibling button groups in %
    const inlineHost = sc.querySelector('.mm-inline-host');
    if (inlineHost && typeof inlineHost.getBoundingClientRect === 'function') {
      const hostW = inlineHost.getBoundingClientRect().width;
      if (hostW > 0) {
        const seen = new Set();
        inlineHost.querySelectorAll('button').forEach((btn) => {
          const p = btn.parentNode;
          if (
            !p ||
            seen.has(p) ||
            p.classList.contains('ui-fixed-footer') ||
            p.classList.contains('ui-pager') ||
            p.classList.contains('card')
          )
            return;
          seen.add(p);
          const sibs = Array.from(p.children).filter((c) => c.tagName === 'BUTTON');
          if (sibs.length >= 2) {
            const pW = p.getBoundingClientRect().width || hostW;
            const widths = sibs.map(measureNaturalWidth).sort((a, b) => b - a);
            const maxW = widths[0] || 0;
            if (maxW > 0 && pW > 0) {
              const totalAllPct = ((maxW * sibs.length) / pW) * 100;
              if (totalAllPct > 86) {
                p.style.removeProperty('--mm-inline-btn-w');
                return;
              }
              const pct = clampPct((maxW / pW) * 100 + 1.2, 14, 44);
              p.style.setProperty('--mm-inline-btn-w', `${pct.toFixed(2)}%`);
            }
          }
        });
      }
    }
  }

  function observeMenuResize(sc) {
    if (typeof window === 'undefined' || !sc || typeof ResizeObserver !== 'function') return;
    const menuEl = sc.querySelector('.game-menu');
    if (!menuEl || menuEl._mmRoBound) return;
    menuEl._mmRoBound = true;
    const ro = new ResizeObserver(() => {
      syncCameraSize(menuEl);
      if (selectedItem) updateView();
      syncUniformButtonWidths(scopeRoot());
    });
    ro.observe(menuEl);
  }

  function getLayout() {
    return CONFIG.layout;
  }

  function syncCameraSize(menuEl, L) {
    if (!menuEl || !menuEl.style) return;
    const cfg = L || getLayout();
    const menuW =
      menuEl.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1024) || 1024;
    const menuH =
      menuEl.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 576) || 576;
    const camWPct = Math.max(20, Number(cfg.cameraWidthPct || 76));
    const camHPct = Math.max(20, camWPct - 8);
    const camPx = Math.max(
      120,
      Math.floor(Math.min(menuW * (camWPct / 100), menuH * (camHPct / 100))),
    );
    menuEl.style.setProperty('--mm-cam-px', `${camPx}px`);
  }

  function applyLayoutConfig() {
    if (typeof document === 'undefined') return;
    const L = getLayout();
    const roots = [
      document.getElementById('ov'),
      document.getElementById('mm-pause-overlay'),
    ].filter(Boolean);
    roots.forEach((r) => {
      const m = r.querySelector ? r.querySelector('.game-menu') : null;
      if (!m || !m.style) return;
      m.style.setProperty('--mm-hdr-h', `${L.headerHeightPct}%`);
      m.style.setProperty('--mm-ftr-h', `${L.footerHeightPct}%`);
      m.style.setProperty('--mm-cam-w', String(L.cameraWidthPct));
      m.style.setProperty('--mm-cam-h', String(Math.max(40, Number(L.cameraWidthPct) - 8)));
      m.style.setProperty('--mm-wide-w', `${L.subRoomWidePct}%`);
      m.style.setProperty('--mm-room-h', `${L.subRoomHeightPct}%`);
      m.style.setProperty('--mm-ghost-w', `${L.ghostWidthPct}%`);
      m.style.setProperty('--mm-ghost-h', `${L.ghostMaxHeightPct}%`);
      m.style.transform =
        L.scale != null && Number(L.scale) !== 1 ? `scale(${Number(L.scale)})` : '';
      m.style.transformOrigin = 'center center';
      syncCameraSize(m, L);
    });
    updateView();
    if (selectedItem) {
      renderPrevGhostLevel();
      renderTopStackLevel();
    }
  }

  function updateView() {
    const sc = scopeRoot();
    const cam = mmEl('camera');
    const vp = mmEl('viewport');
    const readout = mmEl('center-readout');
    const idxEl = mmEl('readout-index');
    const titleEl = mmEl('readout-title');
    const subEl = mmEl('readout-sub');

    const active = selectedItem || hoveredItem || sectorItem;
    const L = getLayout();

    if (cam) {
      const ox = Number(L.cameraOffsetX || 0);
      const oy = Number(L.cameraOffsetY || 0);
      if (selectedItem && vp) {
        const vw = vp.clientWidth || 1280;
        const vh = vp.clientHeight || 580;
        const cw = cam.offsetWidth || 500;
        const ch = cam.offsetHeight || 500;
        const depthCount = subStack ? subStack.length : 1;
        const depthStep = Math.max(0, Math.min(depthCount - 1, 3));
        const hasDepthGhost = depthCount >= 2;
        const baseZoom = vw <= L.compactBreakpointPx ? L.zoomCompact : L.zoomDesktop;
        const zoom = hasDepthGhost ? L.zoomDepthGhost : baseZoom * (1 + depthStep * 0.04);
        const dx = ((selectedItem.x - 50) / 100) * cw;
        const dy = ((selectedItem.y - 50) / 100) * ch;
        const top = subStack && subStack.length ? subStack[subStack.length - 1] : null;
        const isWideActive = Boolean(top && (top.type === 'leaf' || top.type === 'inline'));
        const swingCenterRight = selectedItem.anchorX === 0 && (hasDepthGhost || isWideActive);
        const leanX = swingCenterRight
          ? Number(L.centerSwingLeanX)
          : selectedItem.anchorX *
            (hasDepthGhost ? Number(L.leanDepthMult) : 1 + Math.min(depthStep, 2) * 0.09);
        const leanY = swingCenterRight
          ? Number(L.centerSwingLeanY || 0)
          : selectedItem.anchorX === 0
            ? selectedItem.anchorY * Math.max(0.62, 1 - depthStep * 0.12)
            : selectedItem.anchorY * (1 + Math.min(depthStep, 2) * 0.08);
        const targetX = leanX * vw;
        const targetY = leanY * vh;
        const txPct = ((targetX - dx * zoom) / cw) * 100;
        const tyPct = ((targetY - dy * zoom) / ch) * 100;
        const camTf = `translate3d(calc(${txPct.toFixed(2)}% + ${ox}px), calc(${tyPct.toFixed(2)}% + ${oy}px), 0) scale(${zoom})`;
        if (cam.dataset) cam.dataset.uiBaseTransform = camTf;
        cam.style.transform = camTf;
      } else {
        const camTf =
          ox || oy
            ? `translate3d(${ox}px, ${oy}px, 0) scale(1)`
            : 'translate3d(0%, 0%, 0) scale(1)';
        if (cam.dataset) cam.dataset.uiBaseTransform = camTf;
        cam.style.transform = camTf;
      }
    }

    if (readout) {
      readout.classList.toggle('center-readout--hidden', Boolean(selectedItem));
    }
    if (idxEl) idxEl.textContent = active ? active.code : '00';
    if (titleEl)
      titleEl.textContent = active ? active.label : pauseOpen ? 'Kompas Ekspedisi' : 'Main Menu';
    if (subEl)
      subEl.textContent = hoveredItem
        ? 'Klik untuk membuka'
        : sectorItem
          ? `Bearing ${String(sectorItem.deg).padStart(3, '0')}\u00b0`
          : message;

    if (sc) {
      sc.querySelectorAll('[data-mm="radial-menu"] .menu-node').forEach((btn) => {
        const id = btn.dataset.id;
        btn.classList.toggle(
          'menu-node--sector',
          Boolean(!selectedItem && active && active.id === id),
        );
        btn.classList.toggle(
          'menu-node--selected',
          Boolean(selectedItem && selectedItem.id === id),
        );
        btn.classList.toggle('menu-node--dim', Boolean(selectedItem && selectedItem.id !== id));
      });
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
        UILayoutConfig.applyElements(sc, { moduleKeys: ['mainMenu'] });
      }
    }
  }

  function renderLeafHtml(leafId) {
    const s = typeof SETTINGS !== 'undefined' && SETTINGS ? SETTINGS : {};
    const _ic = (n, sz, col) =>
      typeof ico === 'function' ? ico(n, sz || 13, col || '#E5CD82') : '';
    const rerenderCall = `MainMenu.refreshCurrentLevel()`;

    if (leafId === 'leaf_audio_switches') {
      const sfxOn = typeof Sfx !== 'undefined' && Sfx.isEnabled ? Sfx.isEnabled() : true;
      const bgmInfo =
        typeof MathgicAudio !== 'undefined' && MathgicAudio.getBgmInfo
          ? MathgicAudio.getBgmInfo()
          : { enabled: true, trackTitle: 'Sequenced Score', credit: 'Mathgic Sequenced Score' };
      const classOn =
        typeof MathgicAudio !== 'undefined' && MathgicAudio.isClassroomMode
          ? MathgicAudio.isClassroomMode()
          : false;
      const engOn =
        typeof MathgicAudio !== 'undefined' && MathgicAudio.isEngineEnabled
          ? MathgicAudio.isEngineEnabled()
          : true;
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row">
          <span>Efek Suara (SFX)</span>
          <button type="button" class="mm-ctrl-btn ${sfxOn ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="if(typeof Sfx!=='undefined'&&Sfx.toggle)Sfx.toggle();${rerenderCall}">${_ic(sfxOn ? 'soundOn' : 'soundOff', 13)} ${sfxOn ? 'Nyala' : 'Mati'}</button>
        </div>
        <div class="mm-ctrl-row">
          <span>Musik Latar (${bgmInfo.trackTitle || 'Sequenced Score'})</span>
          <button type="button" class="mm-ctrl-btn ${bgmInfo.enabled ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.toggleBgm)MathgicAudio.toggleBgm();${rerenderCall}">${_ic(bgmInfo.enabled ? 'soundOn' : 'soundOff', 13)} ${bgmInfo.enabled ? 'Nyala' : 'Mati'}</button>
        </div>
        <div class="mm-ctrl-row">
          <span>Mode Kelas</span>
          <button type="button" class="mm-ctrl-btn ${classOn ? 'active' : ''}" data-alt-labels="Aktif|Mati" onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.setClassroomMode)MathgicAudio.setClassroomMode(!MathgicAudio.isClassroomMode());${rerenderCall}">${classOn ? 'Aktif' : 'Mati'}</button>
        </div>
        <div class="mm-ctrl-row">
          <span>Mesin Audio</span>
          <button type="button" class="mm-ctrl-btn ${engOn ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.setEngineEnabled)MathgicAudio.setEngineEnabled(!MathgicAudio.isEngineEnabled());${rerenderCall}">${engOn ? 'Nyala' : 'Mati'}</button>
        </div>
        <div class="mm-leaf-note">${bgmInfo.credit || 'Mathgic Sequenced Score'}</div>
      </div>`;
    }
    if (leafId === 'leaf_audio_volumes') {
      const vol =
        typeof Sfx !== 'undefined' && Sfx.getVolume ? Math.round(Sfx.getVolume() * 100) : 80;
      const bgmInfo =
        typeof MathgicAudio !== 'undefined' && MathgicAudio.getBgmInfo
          ? MathgicAudio.getBgmInfo()
          : { volume: 0.55 };
      const bVol = Math.round((bgmInfo.volume != null ? bgmInfo.volume : 0.55) * 100);
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row">
          <span>Volume SFX: <b id="mm-sfx-pct" class="mm-num-val">${vol}%</b></span>
          <input type="range" class="mm-range" min="0" max="100" value="${vol}" oninput="if(typeof Sfx!=='undefined'&&Sfx.setVolume)Sfx.setVolume(this.value/100);const e=document.getElementById('mm-sfx-pct');if(e)e.textContent=this.value+'%'" />
        </div>
        <div class="mm-ctrl-row">
          <span>Volume BGM: <b id="mm-bgm-pct" class="mm-num-val">${bVol}%</b></span>
          <input type="range" class="mm-range mm-range--cyan" min="0" max="100" value="${bVol}" oninput="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.bus&&MathgicAudio.bus.set)MathgicAudio.bus.set('music',this.value/100);const e=document.getElementById('mm-bgm-pct');if(e)e.textContent=this.value+'%'" />
        </div>
      </div>`;
    }
    if (leafId === 'leaf_audio_test') {
      return `<div class="mm-leaf-box">
        <div class="mm-leaf-prompt">Ketuk untuk menguji instrumen audio:</div>
        <div class="mm-btn-grid">
          <button type="button" class="mm-ctrl-btn" style="--i:0" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ui_click')"><span class="mm-ico-play">${_ic('play', 12)}</span> Klik</button>
          <button type="button" class="mm-ctrl-btn" style="--i:1" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ach_unlock')">${_ic('trophy', 12)} Menang</button>
          <button type="button" class="mm-ctrl-btn" style="--i:2" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ui_open')">${_ic('wind', 12)} Angin</button>
          <button type="button" class="mm-ctrl-btn" style="--i:3" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('pickup_heal')">${_ic('droplet', 12)} Air</button>
          <button type="button" class="mm-ctrl-btn" style="--i:4" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('hit_light')">${_ic('sword', 12)} Pedang</button>
        </div>
      </div>`;
    }
    if (leafId === 'leaf_font_family') {
      const fName =
        typeof DEV_FONTS !== 'undefined' &&
        typeof curFontIdx !== 'undefined' &&
        DEV_FONTS[curFontIdx]
          ? DEV_FONTS[curFontIdx].name
          : 'Default Serif';
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row">
          <span>Gaya Huruf Saat Ini</span>
          <div class="mm-stepper">
            <button type="button" class="mm-ctrl-btn mm-stepper-btn" onclick="if(typeof cycleDevFont==='function')cycleDevFont(-1);${rerenderCall}">&lt;</button>
            <b class="mm-font-name">${fName}</b>
            <button type="button" class="mm-ctrl-btn mm-stepper-btn" onclick="if(typeof cycleDevFont==='function')cycleDevFont(1);${rerenderCall}">&gt;</button>
          </div>
        </div>
      </div>`;
    }
    if (leafId === 'leaf_font_size') {
      const px = s.fontPx || 15;
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row">
          <span>Ukuran Teks: <b id="mm-font-px" class="mm-num-val">${px}px</b></span>
          <input type="range" class="mm-range" min="11" max="24" value="${px}" oninput="if(typeof setDevFontSize==='function')setDevFontSize(+this.value);const e=document.getElementById('mm-font-px');if(e)e.textContent=this.value+'px'" />
        </div>
      </div>`;
    }
    if (leafId === 'leaf_visual_effects') {
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row"><span>Garis Layar (CRT)</span><button type="button" class="mm-ctrl-btn ${s.scanlines ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.scanlines=SETTINGS.scanlines?0:1;saveSettings();${rerenderCall}">${s.scanlines ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Efek Darah Rendah (Vignette)</span><button type="button" class="mm-ctrl-btn ${s.lowHpVignette ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.lowHpVignette=SETTINGS.lowHpVignette?0:1;saveSettings();${rerenderCall}">${s.lowHpVignette ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Guncangan Layar (Shake)</span><button type="button" class="mm-ctrl-btn ${s.shake ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.shake=SETTINGS.shake?0:1;saveSettings();${rerenderCall}">${s.shake ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Kurangi Gerakan</span><button type="button" class="mm-ctrl-btn ${s.reducedMotion ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.reducedMotion=SETTINGS.reducedMotion?0:1;saveSettings();${rerenderCall}">${s.reducedMotion ? 'Nyala' : 'Mati'}</button></div>
      </div>`;
    }
    if (leafId === 'leaf_learning_aids') {
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row"><span>Penjelasan Langsung di Soal</span><button type="button" class="mm-ctrl-btn ${s.directExp !== 0 ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.directExp=SETTINGS.directExp?0:1;saveSettings();${rerenderCall}">${s.directExp !== 0 ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Penanda Non-Warna (A11y)</span><button type="button" class="mm-ctrl-btn ${s.nonColorCues ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.nonColorCues=SETTINGS.nonColorCues?0:1;saveSettings();${rerenderCall}">${s.nonColorCues ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Tampilan Minimap</span><button type="button" class="mm-ctrl-btn ${s.minimap !== 0 ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="if(typeof togMinimap==='function')togMinimap();${rerenderCall}">${s.minimap !== 0 ? 'Nyala' : 'Mati'}</button></div>
      </div>`;
    }
    if (leafId === 'leaf_ergonomics') {
      const hm = s.handMode === 'right' ? 'Kanan' : s.handMode === 'left' ? 'Kiri' : 'Tengah';
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row"><span>Getaran Sentuh (Haptik)</span><button type="button" class="mm-ctrl-btn ${s.vibrate ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.vibrate=SETTINGS.vibrate?0:1;saveSettings();${rerenderCall}">${s.vibrate ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Posisi Keypad Satu Tangan</span><button type="button" class="mm-ctrl-btn" data-alt-labels="Kiri|Tengah|Kanan" onclick="if(typeof cycleHandMode==='function')cycleHandMode();${rerenderCall}">${hm}</button></div>
      </div>`;
    }
    if (leafId === 'leaf_keybindings') {
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row"><span>Gerak / Navigasi</span><b style="color:#FFF2B4">WASD / Panah</b></div>
        <div class="mm-ctrl-row"><span>Lari Cepat (Dash)</span><b style="color:#FFF2B4">Shift / Spasi</b></div>
        <div class="mm-ctrl-row"><span>Interaksi NPC &amp; Pohon</span><b style="color:#FFF2B4">Tombol E</b></div>
        <div class="mm-ctrl-row"><span>Peta / Buku &amp; Tas / Kodeks</span><b style="color:#FFF2B4">M / B / C</b></div>
        <div class="mm-ctrl-row"><span>Kompas Ekspedisi</span><b style="color:#FFF2B4">Esc / P</b></div>
      </div>`;
    }
    if (leafId === 'leaf_perf_mode') {
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row">
          <span>Mode Render</span>
          <div class="mm-btn-grid" style="width:62%">
            <button type="button" class="mm-ctrl-btn ${s.perfMode === -1 ? 'active' : ''}" style="--i:0" onclick="SETTINGS.perfMode=-1;saveSettings();${rerenderCall}">Auto</button>
            <button type="button" class="mm-ctrl-btn ${s.perfMode === 0 ? 'active' : ''}" style="--i:1" onclick="SETTINGS.perfMode=0;saveSettings();${rerenderCall}">Tinggi</button>
            <button type="button" class="mm-ctrl-btn ${s.perfMode === 1 ? 'active' : ''}" style="--i:2" onclick="SETTINGS.perfMode=1;saveSettings();${rerenderCall}">Hemat</button>
          </div>
        </div>
      </div>`;
    }
    if (leafId === 'leaf_save_ops' || leafId === 'leaf_quick_data') {
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row"><span>Kirim Data ke Spreadsheet</span><button type="button" class="mm-ctrl-btn active" onclick="if(typeof syncTelemetryNow==='function')syncTelemetryNow(false);else if(typeof Telemetry!=='undefined'&&Telemetry.forceSyncNow)Telemetry.forceSyncNow('manual_sync')">Kirim Sekarang</button></div>
        <div class="mm-ctrl-row"><span>Ekspor / Impor Save (.json)</span><div class="mm-btn-grid" style="width:52%"><button type="button" class="mm-ctrl-btn" onclick="if(typeof exportSave==='function')exportSave()">Ekspor</button><button type="button" class="mm-ctrl-btn" onclick="if(typeof importSave==='function')importSave()">Impor</button></div></div>
        <div class="mm-ctrl-row"><span>Reset Tips Panduan</span><button type="button" class="mm-ctrl-btn" onclick="if(typeof S!=='undefined'){S.tips={};save();}if(typeof toast==='function')toast('Tips di-reset');${rerenderCall}">Reset Tips</button></div>
        <div class="mm-ctrl-row"><span>Unduh Riwayat CSV</span><button type="button" class="mm-ctrl-btn" onclick="if(typeof csv==='function')csv()">Unduh CSV</button></div>
        <div class="mm-ctrl-row"><span>Hapus Data Simpanan</span><button type="button" class="mm-ctrl-btn mm-btn-danger" onclick="if(typeof resetP==='function')resetP()">Hapus Save</button></div>
      </div>`;
    }
    if (leafId === 'leaf_quick_audio') {
      const sfxOn = typeof Sfx !== 'undefined' && Sfx.isEnabled ? Sfx.isEnabled() : true;
      const vol =
        typeof Sfx !== 'undefined' && Sfx.getVolume ? Math.round(Sfx.getVolume() * 100) : 80;
      const bgmInfo =
        typeof MathgicAudio !== 'undefined' && MathgicAudio.getBgmInfo
          ? MathgicAudio.getBgmInfo()
          : { enabled: true, volume: 0.45 };
      const bVol = Math.round((bgmInfo.volume != null ? bgmInfo.volume : 0.45) * 100);
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row">
          <span>Efek Suara (SFX)</span>
          <button type="button" class="mm-ctrl-btn ${sfxOn ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="if(typeof Sfx!=='undefined'&&Sfx.toggle)Sfx.toggle();${rerenderCall};MainMenu.refreshBadgesAndHeader()">${_ic(sfxOn ? 'soundOn' : 'soundOff', 13)} ${sfxOn ? 'Nyala' : 'Mati'}</button>
        </div>
        <div class="mm-ctrl-row">
          <span>Volume SFX: <b id="mm-qsfx-pct" class="mm-num-val">${vol}%</b></span>
          <input type="range" class="mm-range" min="0" max="100" value="${vol}" oninput="if(typeof Sfx!=='undefined'&&Sfx.setVolume)Sfx.setVolume(this.value/100);const e=document.getElementById('mm-qsfx-pct');if(e)e.textContent=this.value+'%'" />
        </div>
        <div class="mm-ctrl-row">
          <span>Musik Latar (BGM)</span>
          <button type="button" class="mm-ctrl-btn ${bgmInfo.enabled ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.toggleBgm)MathgicAudio.toggleBgm();${rerenderCall};MainMenu.refreshBadgesAndHeader()">${_ic(bgmInfo.enabled ? 'soundOn' : 'soundOff', 13)} ${bgmInfo.enabled ? 'Nyala' : 'Mati'}</button>
        </div>
        <div class="mm-ctrl-row">
          <span>Volume BGM: <b id="mm-qbgm-pct" class="mm-num-val">${bVol}%</b></span>
          <input type="range" class="mm-range mm-range--cyan" min="0" max="100" value="${bVol}" oninput="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.bus&&MathgicAudio.bus.set)MathgicAudio.bus.set('music',this.value/100);const e=document.getElementById('mm-qbgm-pct');if(e)e.textContent=this.value+'%'" />
        </div>
        <div class="mm-ctrl-row">
          <span>Uji Suara</span>
          <div class="mm-btn-grid" style="width:58%">
            <button type="button" class="mm-ctrl-btn" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ui_click')">Klik</button>
            <button type="button" class="mm-ctrl-btn" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('ach_unlock')">Menang</button>
            <button type="button" class="mm-ctrl-btn" onclick="if(typeof AudioHooks!=='undefined')AudioHooks.onSettingsTest('hit_light')">Pedang</button>
          </div>
        </div>
      </div>`;
    }
    if (leafId === 'leaf_quick_controls') {
      const hm = s.handMode === 'right' ? 'Kanan' : s.handMode === 'left' ? 'Kiri' : 'Tengah';
      return `<div class="mm-leaf-box">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;padding-bottom:6px;border-bottom:1px solid var(--border-subtle);font-size:clamp(0.64rem,1.38cqmin,0.78rem)">
          <div style="display:flex;justify-content:space-between"><span>Gerak</span><b style="color:#FFF2B4">WASD / Panah</b></div>
          <div style="display:flex;justify-content:space-between"><span>Dash</span><b style="color:#FFF2B4">Shift / Spasi</b></div>
          <div style="display:flex;justify-content:space-between"><span>Interaksi</span><b style="color:#FFF2B4">E</b></div>
          <div style="display:flex;justify-content:space-between"><span>Peta / Kodeks</span><b style="color:#FFF2B4">M / C</b></div>
          <div style="display:flex;justify-content:space-between"><span>Target Musuh</span><b style="color:#FFF2B4">1 - 4</b></div>
          <div style="display:flex;justify-content:space-between"><span>Kabur / Kompas</span><b style="color:#FFF2B4">F / Esc</b></div>
        </div>
        <div class="mm-ctrl-row"><span>Getaran Sentuh (Haptik)</span><button type="button" class="mm-ctrl-btn ${s.vibrate ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.vibrate=SETTINGS.vibrate?0:1;saveSettings();${rerenderCall}">${s.vibrate ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Posisi Keypad</span><button type="button" class="mm-ctrl-btn" data-alt-labels="Kiri|Tengah|Kanan" onclick="if(typeof cycleHandMode==='function')cycleHandMode();${rerenderCall}">${hm}</button></div>
      </div>`;
    }
    if (leafId === 'leaf_quick_display') {
      const fName =
        typeof DEV_FONTS !== 'undefined' &&
        typeof curFontIdx !== 'undefined' &&
        DEV_FONTS[curFontIdx]
          ? DEV_FONTS[curFontIdx].name
          : 'Default Serif';
      const px = s.fontPx || 15;
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row">
          <span>Gaya Huruf</span>
          <div class="mm-stepper">
            <button type="button" class="mm-ctrl-btn mm-stepper-btn" onclick="if(typeof cycleDevFont==='function')cycleDevFont(-1);${rerenderCall}">&lt;</button>
            <b class="mm-font-name">${fName}</b>
            <button type="button" class="mm-ctrl-btn mm-stepper-btn" onclick="if(typeof cycleDevFont==='function')cycleDevFont(1);${rerenderCall}">&gt;</button>
          </div>
        </div>
        <div class="mm-ctrl-row">
          <span>Ukuran Teks: <b id="mm-qfont-px" class="mm-num-val">${px}px</b></span>
          <input type="range" class="mm-range" min="11" max="24" value="${px}" oninput="if(typeof setDevFontSize==='function')setDevFontSize(+this.value);const e=document.getElementById('mm-qfont-px');if(e)e.textContent=this.value+'px'" />
        </div>
        <div class="mm-ctrl-row">
          <span>Mode Kinerja</span>
          <div class="mm-btn-grid" style="width:58%">
            <button type="button" class="mm-ctrl-btn ${s.perfMode === -1 ? 'active' : ''}" onclick="SETTINGS.perfMode=-1;saveSettings();${rerenderCall}">Auto</button>
            <button type="button" class="mm-ctrl-btn ${s.perfMode === 0 ? 'active' : ''}" onclick="SETTINGS.perfMode=0;saveSettings();${rerenderCall}">Tinggi</button>
            <button type="button" class="mm-ctrl-btn ${s.perfMode === 1 ? 'active' : ''}" onclick="SETTINGS.perfMode=1;saveSettings();${rerenderCall}">Hemat</button>
          </div>
        </div>
        <div class="mm-ctrl-row"><span>Garis CRT</span><button type="button" class="mm-ctrl-btn ${s.scanlines ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.scanlines=SETTINGS.scanlines?0:1;saveSettings();${rerenderCall}">${s.scanlines ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Vignette &amp; Shake</span><div class="mm-btn-grid" style="width:52%"><button type="button" class="mm-ctrl-btn ${s.lowHpVignette ? 'active' : ''}" onclick="SETTINGS.lowHpVignette=SETTINGS.lowHpVignette?0:1;saveSettings();${rerenderCall}">Vignette: ${s.lowHpVignette ? 'On' : 'Off'}</button><button type="button" class="mm-ctrl-btn ${s.shake ? 'active' : ''}" onclick="SETTINGS.shake=SETTINGS.shake?0:1;saveSettings();${rerenderCall}">Shake: ${s.shake ? 'On' : 'Off'}</button></div></div>
        <div class="mm-ctrl-row"><span>Kurangi Gerakan</span><button type="button" class="mm-ctrl-btn ${s.reducedMotion ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.reducedMotion=SETTINGS.reducedMotion?0:1;saveSettings();${rerenderCall}">${s.reducedMotion ? 'Nyala' : 'Mati'}</button></div>
      </div>`;
    }
    if (leafId === 'leaf_quick_gameplay') {
      return `<div class="mm-leaf-box">
        <div class="mm-ctrl-row"><span>Tampilan Minimap</span><button type="button" class="mm-ctrl-btn ${s.minimap !== 0 ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="if(typeof togMinimap==='function')togMinimap();${rerenderCall}">${s.minimap !== 0 ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Penjelasan Langsung</span><button type="button" class="mm-ctrl-btn ${s.directExp !== 0 ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.directExp=SETTINGS.directExp?0:1;saveSettings();${rerenderCall}">${s.directExp !== 0 ? 'Nyala' : 'Mati'}</button></div>
        <div class="mm-ctrl-row"><span>Penanda Non-Warna</span><button type="button" class="mm-ctrl-btn ${s.nonColorCues ? 'active' : ''}" data-alt-labels="Nyala|Mati" onclick="SETTINGS.nonColorCues=SETTINGS.nonColorCues?0:1;saveSettings();${rerenderCall}">${s.nonColorCues ? 'Nyala' : 'Mati'}</button></div>
      </div>`;
    }
    return `<div class="mm-leaf-box">Pengaturan diperbarui.</div>`;
  }

  function renderNavChevronSvg(dir) {
    const pts = dir === 'left' ? '15 5 8 12 15 19' : '9 5 16 12 9 19';
    return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function syncStackFromNavNode() {
    if (!activeNavNode) return;
    const chain = [];
    let cur = activeNavNode;
    while (cur) {
      chain.unshift({
        id: cur.id,
        title: cur.title,
        type: cur.type,
        items: cur.items,
        leafId: cur.leafId,
        html: cur.html,
      });
      cur = cur.parent;
    }
    subStack = chain;
  }

  function findNodeInTree(root, subId) {
    if (!root || !subId) return null;
    if (activeNavNode && activeNavNode.children) {
      const direct = activeNavNode.children.find((ch) => ch.id === subId);
      if (direct) return direct;
    }
    const queue = [...(root.children || [])];
    while (queue.length) {
      const n = queue.shift();
      if (n.id === subId) return n;
      if (n.children && n.children.length) queue.push(...n.children);
    }
    return null;
  }

  function activateNavNode(node, pushSpec) {
    if (!node) return;
    activeNavNode = node;
    if (pushSpec) {
      if (pushSpec.title) node.title = pushSpec.title;
      if (pushSpec.type) node.type = pushSpec.type;
      if (pushSpec.items) node.items = pushSpec.items;
      if (pushSpec.leafId) node.leafId = pushSpec.leafId;
      if (Object.prototype.hasOwnProperty.call(pushSpec, 'html')) node.html = pushSpec.html || '';
    } else if (node.type === 'inline') {
      node.html = '';
    }
    syncStackFromNavNode();
    renderTopStackLevel();
    if (node.type === 'inline' && INLINE_OPENERS[node.id] && (!pushSpec || !pushSpec.html)) {
      const res = runInlineOpener(node.id);
      if (typeof res === 'string' && res) updateInlineHtml(res);
    }
  }

  function getActiveNavNode() {
    return activeNavNode;
  }

  function getButtonNavTree(buttonId, isPause) {
    return buildButtonNavTreeById(buttonId, isPause !== undefined ? Boolean(isPause) : pauseOpen);
  }

  function renderPrevGhostLevel() {
    const ghost = mmEl('sub-ghost');
    if (!ghost) return;
    if (!selectedItem || !subStack || subStack.length < 2) {
      ghost.classList.remove('open');
      ghost.className = 'sub-menu-ghost';
      ghost.innerHTML = '';
      return;
    }
    const L = getLayout();
    const prevLevel = subStack[subStack.length - 2];
    const activeChild = subStack[subStack.length - 1];
    let ghostLeft = Number(L.ghostLeftPct);
    let ghostTop = Number(L.ghostTopPct);
    let dirCls = 'sub-menu-ghost--left';
    if (selectedItem.anchorX > 0) {
      ghostLeft = Number(L.ghostRightPct);
      ghostTop = Number(L.ghostTopPct);
      dirCls = 'sub-menu-ghost--right';
    } else if (selectedItem.anchorX === 0) {
      ghostLeft = Number(L.ghostCenterPct);
      ghostTop = Number(L.ghostTopPct);
      dirCls = 'sub-menu-ghost--left';
    }

    const items = (prevLevel.items || []).slice(0, 6);
    const itemsHtml = items
      .map((it) => {
        const isActive =
          activeChild && (it.id === activeChild.id || it.label === activeChild.title);
        return `<div class="sub-ghost-item${isActive ? ' sub-ghost-item--active' : ''}" data-ghost-sub="${it.id}">${it.label}</div>`;
      })
      .join('');

    ghost.className = `sub-menu-ghost ${dirCls}`;
    ghost.classList.add('open');
    ghost.style.left = `${ghostLeft}%`;
    ghost.style.top = `${ghostTop}%`;
    ghost.setAttribute('title', `Kembali ke ${prevLevel.title}`);
    ghost.innerHTML = `<div class="sub-ghost-eyebrow" data-ui-el="mainMenu.subGhostEyebrow">${prevLevel.title}</div><div data-ui-el="mainMenu.subGhostItems" style="display:flex;flex-direction:column;gap:0.7cqh">${itemsHtml}</div>`;
    ghost.onclick = (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      const targetItem =
        e && e.target && typeof e.target.closest === 'function'
          ? e.target.closest('.sub-ghost-item[data-ghost-sub]')
          : null;
      if (targetItem) {
        const subId = targetItem.getAttribute('data-ghost-sub');
        const isAlreadyActive =
          targetItem.classList && targetItem.classList.contains('sub-ghost-item--active');
        if (subId && !isAlreadyActive) {
          popSubLevel();
          handleSubAction(subId);
          return;
        }
      }
      popSubLevel();
    };
  }

  function getSubItemSummary(subId) {
    const s = typeof SETTINGS !== 'undefined' && SETTINGS ? SETTINGS : {};
    const sfxOn = typeof Sfx !== 'undefined' && Sfx.isEnabled ? Sfx.isEnabled() : true;
    const bgmInfo =
      typeof MathgicAudio !== 'undefined' && MathgicAudio.getBgmInfo
        ? MathgicAudio.getBgmInfo()
        : { enabled: true, volume: 0.45 };
    const bVol = Math.round((bgmInfo.volume != null ? bgmInfo.volume : 0.45) * 100);
    const activeTrees =
      typeof S !== 'undefined' && S && Array.isArray(S.c)
        ? S.c.filter((x) => x && x.act).length
        : 0;
    const curC = typeof S !== 'undefined' && S && S.cur != null ? S.cur : 0;
    const cname = typeof T !== 'undefined' && T.cn && T.cn[curC] ? T.cn[curC] : 'Lembah Rasio';

    if (subId === 'continue' || subId === 'resume_local')
      return hasProgress() ? `${cname} / ${activeTrees}/5 Pohon` : 'Belum ada progres';
    if (subId === 'new_game') return 'Mulai perjalanan baru';
    if (subId === 'nav_audio_display') return `SFX ${sfxOn ? 'On' : 'Off'} / ${s.fontPx || 15}px`;
    if (subId === 'nav_accessibility') return `Minimap ${s.minimap !== 0 ? 'On' : 'Off'}`;
    if (subId === 'nav_system')
      return `Render ${s.perfMode === 1 ? 'Hemat' : s.perfMode === 0 ? 'Tinggi' : 'Auto'}`;
    if (subId === 'archive') return 'Info & kredit musik';
    if (subId === 'intro') return 'Putar ulang adegan awal';
    if (subId === 'choose_file') return 'Muat file save (.json)';
    if (subId === 'export_save') return 'Unduh cadangan progres';
    if (subId === 'wipe_local') return 'Hapus data di perangkat';
    if (subId === 'open_full_map') return `${activeTrees}/5 benua pulih`;
    if (subId === 'return_island') return `Tutup kompas ke ${cname}`;
    if (subId === 'achievements') {
      const got = typeof S !== 'undefined' && S && S.ach ? Object.keys(S.ach).length : 0;
      const tot = typeof ACH_LIST !== 'undefined' && Array.isArray(ACH_LIST) ? ACH_LIST.length : 10;
      return `${got}/${tot} prestasi`;
    }
    if (subId === 'field_codex') return 'Rumus & lingkaran satuan';
    if (subId === 'field_mistakes') return 'Catatan soal salah';
    if (subId === 'field_wardrobe') return 'Topi & busana kosmetik';
    if (subId === 'field_theta') return 'Langkah & panduan sistem';
    if (subId === 'expedition_records') return `${activeTrees}/5 Pohon & skor terbaik`;
    if (subId === 'leaf_quick_audio')
      return `SFX ${sfxOn ? 'On' : 'Off'} / BGM ${bgmInfo.enabled ? bVol + '%' : 'Off'}`;
    if (subId === 'leaf_quick_controls')
      return `Keypad: ${s.handMode === 'right' ? 'Kanan' : s.handMode === 'left' ? 'Kiri' : 'Tengah'}`;
    if (subId === 'leaf_quick_display') {
      const fn =
        typeof DEV_FONTS !== 'undefined' &&
        typeof curFontIdx !== 'undefined' &&
        DEV_FONTS[curFontIdx]
          ? DEV_FONTS[curFontIdx].name.split(' ')[0]
          : 'Pixel';
      return `${fn} / ${s.fontPx || 15}px`;
    }
    if (subId === 'leaf_quick_gameplay')
      return `Minimap ${s.minimap !== 0 ? 'On' : 'Off'} / Pembahasan ${s.directExp !== 0 ? 'On' : 'Off'}`;
    if (subId === 'leaf_quick_data') return 'CSV, tips & reset data';
    if (subId === 'exit_title') return 'Kembali ke layar awal';
    return '';
  }

  function renderTopStackLevel() {
    const panel = mmEl('sub-panel');
    if (!panel || !selectedItem || !subStack.length) return;
    const top = subStack[subStack.length - 1];
    const sp = selectedItem.subPos || { left: 50, top: 50, align: 'center' };
    const isWide = top.type === 'leaf' || top.type === 'inline';
    const hasGhost = subStack.length >= 2;

    // Lock uniform full-height & width per sector while leaving dedicated room for depth preview
    const L = getLayout();
    let left = sp.left;
    const topPct = Number(L.subRoomTopPct);
    if (selectedItem.anchorX < 0) {
      left = hasGhost ? (isWide ? Number(L.subRoomLeftWidePct) : 68) : isWide ? 60 : sp.left;
    } else if (selectedItem.anchorX > 0) {
      left = hasGhost ? (isWide ? Number(L.subRoomRightWidePct) : 32) : isWide ? 40 : sp.left;
    } else {
      left = hasGhost ? (isWide ? Number(L.subRoomCenterWidePct) : 53) : 50;
    }

    const trail = subStack.map((lvl) => lvl.title).join(' > ');
    panel.className = `sub-menu-room sub-menu-room--${sp.align}${isWide ? ' sub-menu-room--wide' : ''}`;
    panel.style.left = `${left}%`;
    panel.style.top = `${topPct}%`;

    let bodyHtml = '';
    if (top.type === 'menu') {
      const prog = hasProgress();
      const bd = {
        dailyReward: 0,
        dailyQuests: 0,
        achievements: typeof getUnclaimedAchCount === 'function' ? getUnclaimedAchCount() : 0,
      };
      const lockSvg = typeof ico === 'function' ? ico('lock', 11, 'currentColor') : '';
      const itemsToRender = [...(top.items || [])];
      bodyHtml =
        `<div class="sub-btn-list" data-ui-el="mainMenu.subBtnList" style="display:flex;flex-direction:column;gap:0.9cqh;width:100%">` +
        itemsToRender
          .map((sub, idx) => {
            const disabled = sub.requiresProg && !prog ? 'disabled' : '';
            const isLocked = false;
            let itemCount = 0;
            if (pauseOpen && !isLocked) {
              if (sub.id === 'daily_quests')
                itemCount = (bd.dailyReward || 0) + (bd.dailyQuests || 0);
              else if (sub.id === 'achievements') itemCount = bd.achievements || 0;
            }
            const pill = isLocked
              ? `<span class="sub-btn-pill sub-btn-pill--lock">${lockSvg}Terkunci</span>`
              : itemCount > 0
                ? `<span class="sub-btn-pill sub-btn-pill--new">+${itemCount}</span>`
                : '';
            const chev = sub.hasChildren
              ? `<span class="sub-btn-chev" aria-hidden="true">&gt;</span>`
              : '';
            const metaHtml = pill || chev ? `<span class="sub-btn-meta">${pill}${chev}</span>` : '';
            const summary = getSubItemSummary(sub.id);
            const descHtml = summary ? `<small class="sub-btn-desc">${summary}</small>` : '';
            return `<button type="button" class="sub-btn${isLocked ? ' sub-btn--locked' : ''}" style="--i:${idx}" data-sub="${sub.id}" ${disabled}><span class="sub-btn-copy"><span class="sub-btn-title">${sub.label}</span>${descHtml}</span>${metaHtml}</button>`;
          })
          .join('') +
        `</div>`;
    } else if (top.type === 'leaf') {
      bodyHtml = `<div class="sub-room-title" data-ui-el="mainMenu.subRoomTitle">${top.title}</div>${renderLeafHtml(top.leafId)}`;
    } else if (top.type === 'inline') {
      bodyHtml = `<div class="sub-room-title" data-ui-el="mainMenu.subRoomTitle">${top.title}</div><div class="mm-inline-host" id="mm-inline-host" data-ui-el="mainMenu.mmInlineHost">${top.html || ''}</div>`;
    }

    const prevTitle = subStack.length > 1 ? subStack[subStack.length - 2].title : 'Kompas Utama';
    const backBtnTitle = `Kembali 1 tingkat ke ${prevTitle} [Esc / Panah Kiri]`;
    const backLabel = subStack.length > 1 ? 'Kembali [Esc]' : 'Kembali ke Kompas [Esc]';
    panel.innerHTML = `
      <div class="sub-room-eyebrow" data-ui-el="mainMenu.subBreadcrumb">${selectedItem.code} \u00b7 Bearing ${String(selectedItem.deg).padStart(3, '0')}\u00b0 \u00b7 ${trail}</div>
      ${bodyHtml}
      <div class="sub-nav-actions">
        <button type="button" class="sub-back-btn sub-step-btn" data-mm="sub-prev" data-ui-el="mainMenu.subPrevBtn" title="${backBtnTitle}" aria-label="${backBtnTitle}">${renderNavChevronSvg('left')}</button>
        <button type="button" class="sub-back-btn" data-mm="sub-back" data-ui-el="mainMenu.subBackBtn"${pauseOpen ? '' : ' id="mm-sub-back"'}>${backLabel}</button>
        ${subStack.length > 1 ? `<button type="button" class="sub-back-btn" data-mm="sub-root" data-ui-el="mainMenu.subRootBtn">Kompas Utama</button>` : ''}
      </div>
    `;

    panel.classList.add('open');
    renderPrevGhostLevel();
    syncUniformButtonWidths(scopeRoot());
    if (pauseOpen) refreshBadgesAndHeader();
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements(scopeRoot() || panel, { moduleKeys: ['mainMenu'] });
    }

    const levelKey = `${selectedItem.id}|${top.id || top.leafId || ''}|${subStack.length}`;
    lastAnimatedLevelKey = levelKey;

    const prevBtn = panel.querySelector('[data-mm="sub-prev"]');
    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        popSubLevel();
      });
    }

    const backBtn = panel.querySelector('[data-mm="sub-back"]');
    if (backBtn) {
      backBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        popSubLevel();
      });
    }

    const rootBtn = panel.querySelector('[data-mm="sub-root"]');
    if (rootBtn) {
      rootBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeSubMenu();
      });
    }

    panel.querySelectorAll('.sub-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleSubAction(btn.dataset.sub);
      });
    });

    updateView();
  }

  function pushSubLevel(level) {
    if (!level) return;
    if (activeNavNode) {
      const existing = (activeNavNode.children || []).find(
        (ch) =>
          (level.leafId && ch.leafId === level.leafId) ||
          (level.id && ch.id === level.id) ||
          (level.title && ch.title === level.title),
      );
      if (existing) {
        activateNavNode(existing, level);
        return;
      }
      const transient = {
        id: level.id || level.leafId || `transient_${Date.now()}`,
        buttonId: activeNavNode.buttonId,
        title: level.title || 'Submenu',
        type: level.type || 'menu',
        leafId: level.leafId || null,
        items: level.items || null,
        html: level.html || '',
        requiresProg: false,
        depth: activeNavNode.depth + 1,
        parent: activeNavNode,
        prev: activeNavNode.children.length
          ? activeNavNode.children[activeNavNode.children.length - 1]
          : null,
        next: null,
        children: [],
        firstChild: null,
        isNavigableView: true,
        _isTransient: true,
      };
      if (transient.prev) transient.prev.next = transient;
      activeNavNode.children.push(transient);
      if (!activeNavNode.firstChild) activeNavNode.firstChild = transient;
      activateNavNode(transient, level);
      return;
    }
    subStack.push(level);
    renderTopStackLevel();
  }

  function popSubLevel() {
    if (activeNavNode && activeNavNode.parent) {
      const exited = activeNavNode;
      // Forget transient state & deeper traversed context when backing up 1 depth
      exited.html = '';
      if (exited._isTransient) {
        const siblings = exited.parent.children || [];
        const idx = siblings.indexOf(exited);
        if (idx !== -1) siblings.splice(idx, 1);
      }
      activeNavNode = activeNavNode.parent;
      syncStackFromNavNode();
      renderTopStackLevel();
      if (pauseOpen) refreshBadgesAndHeader();
      return;
    }
    if (subStack.length > 1) {
      subStack.pop();
      renderTopStackLevel();
      if (pauseOpen) refreshBadgesAndHeader();
    } else {
      closeSubMenu();
    }
  }

  function refreshCurrentLevel() {
    renderTopStackLevel();
  }

  function isInlineViewOpen() {
    return Boolean(
      selectedItem && subStack.length > 0 && subStack[subStack.length - 1].type === 'inline',
    );
  }

  function updateInlineHtml(html) {
    if (!subStack.length) return false;
    const top = subStack[subStack.length - 1];
    if (top.type !== 'inline') return false;
    top.html = html;
    if (activeNavNode && activeNavNode.type === 'inline') {
      activeNavNode.html = html;
    }
    const host = document.getElementById('mm-inline-host');
    if (host) {
      host.innerHTML = html;
      syncUniformButtonWidths(scopeRoot());
      if (pauseOpen) refreshBadgesAndHeader();
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
        UILayoutConfig.applyElements(scopeRoot() || host);
      }
      return true;
    }
    renderTopStackLevel();
    return true;
  }

  function openInlineHost(title, fn) {
    pushSubLevel({ title, type: 'inline', html: '' });
    if (typeof fn === 'function') fn();
  }

  function closeSubMenu() {
    selectedItem = null;
    activeNavRoot = null;
    activeNavNode = null;
    subStack = [];
    lastAnimatedLevelKey = '';
    const panel = mmEl('sub-panel');
    if (panel) {
      panel.classList.remove('open');
      panel.className = 'sub-menu-room';
      panel.innerHTML = '';
    }
    const ghost = mmEl('sub-ghost');
    if (ghost) {
      ghost.classList.remove('open');
      ghost.className = 'sub-menu-ghost';
      ghost.innerHTML = '';
      ghost.onclick = null;
    }
    updateView();
    if (pauseOpen) refreshBadgesAndHeader();
  }

  function openSubMenu(item) {
    if (!item) return;
    selectedItem = item;
    activeNavRoot = buildButtonNavTree(item);
    activeNavNode = activeNavRoot;
    syncStackFromNavNode();
    renderTopStackLevel();
  }

  function handlePauseSubAction(subId) {
    const linked = findNodeInTree(activeNavRoot, subId);
    if (linked && linked.isNavigableView) {
      activateNavNode(linked);
      return;
    }

    // Fallback for dynamic nested sub-menus / leaves
    const branch = getBranchSpec(subId);
    if (branch) {
      pushSubLevel({ id: subId, title: branch.title, type: 'menu', items: branch.items });
      return;
    }
    if (subId.startsWith('leaf_')) {
      const label = findSubLabel(subId) || 'Pengaturan';
      pushSubLevel({ id: subId, title: label, type: 'leaf', leafId: subId });
      return;
    }
    if (Object.prototype.hasOwnProperty.call(INLINE_OPENERS, subId)) {
      openInlineHost(findSubLabel(subId) || subId, () => {
        const res = runInlineOpener(subId);
        if (typeof res === 'string' && res) updateInlineHtml(res);
      });
      return;
    }

    // World transitions close compass intentionally
    closePauseCompass();
    if (subId === 'open_full_map') {
      if (typeof Overlay !== 'undefined' && Overlay.openMap) Overlay.openMap();
      else if (typeof setScr === 'function') setScr('map');
      return;
    }
    if (subId === 'return_island') return;
    if (
      subId === 'field_codex' ||
      subId === 'field_mistakes' ||
      subId === 'field_wardrobe' ||
      subId === 'field_theta'
    ) {
      const tab = subId.replace('field_', '');
      if (typeof FieldWindow !== 'undefined' && FieldWindow.open) FieldWindow.open(tab);
      return;
    }
    if (subId === 'export_csv') {
      if (typeof csv === 'function') csv();
      return;
    }
    if (subId === 'exit_title') {
      if (typeof setScr === 'function') setScr('title');
    }
  }

  function findSubLabel(id) {
    for (const item of [...PAUSE_ITEMS, ...MENU_ITEMS]) {
      const m = (item.subs || []).find((x) => x.id === id);
      if (m) return m.label;
    }
    for (const k of Object.keys(NESTED_NODES)) {
      const m = (NESTED_NODES[k].items || []).find((x) => x.id === id);
      if (m) return m.label;
    }
    if (EXTRA_BRANCH_NODES.journal_hub) {
      const m = EXTRA_BRANCH_NODES.journal_hub.items.find((x) => x.id === id);
      if (m) return m.label;
    }
    return '';
  }

  function handleSubAction(subId) {
    if (!subId) return;
    if (pauseOpen) {
      handlePauseSubAction(subId);
      return;
    }

    const linked = findNodeInTree(activeNavRoot, subId);
    if (linked && linked.isNavigableView) {
      activateNavNode(linked);
      return;
    }

    const branch = getBranchSpec(subId);
    if (branch) {
      pushSubLevel({ id: subId, title: branch.title, type: 'menu', items: branch.items });
      return;
    }
    if (subId.startsWith('leaf_')) {
      const label = findSubLabel(subId) || 'Pengaturan';
      pushSubLevel({ id: subId, title: label, type: 'leaf', leafId: subId });
      return;
    }
    if (subId === 'archive') {
      pushSubLevel({
        id: 'archive',
        title: 'Archive Manifest',
        type: 'inline',
        html: INLINE_OPENERS.archive(),
      });
      return;
    }

    if (subId === 'continue' || subId === 'resume_local') {
      closeSubMenu();
      message = 'Charting course...';
      if (typeof startG === 'function') startG();
      return;
    }
    if (subId === 'new_game') {
      closeSubMenu();
      if (typeof fresh === 'function' && typeof S !== 'undefined') {
        S = fresh();
        if (typeof save === 'function') save();
      }
      if (typeof startG === 'function') startG();
      return;
    }
    if (subId === 'intro') {
      closeSubMenu();
      if (typeof Cutscenes !== 'undefined' && Cutscenes.play) {
        Cutscenes.play('intro', () => {
          if (typeof setScr === 'function') setScr('title');
        });
      }
      return;
    }
    if (subId === 'choose_file') {
      const fileInput = document.getElementById('mm-save-file');
      if (fileInput) fileInput.click();
      return;
    }
    if (subId === 'export_save') {
      closeSubMenu();
      if (typeof exportSave === 'function') exportSave();
      return;
    }
    if (subId === 'wipe_local') {
      closeSubMenu();
      if (typeof wipe === 'function') wipe();
    }
  }

  function handleAction(id) {
    const items = activeItems();
    const item = items.find((m) => m.id === id);
    if (!item) return;
    if (selectedItem && selectedItem.id === item.id) {
      closeSubMenu();
    } else {
      openSubMenu(item);
    }
  }

  function bindGlobalPointer() {
    if (typeof window === 'undefined') return;
    if (!pointerBound) {
      pointerBound = true;
      window.addEventListener('pointermove', (event) => {
        const compass = mmEl('compass');
        const needle = mmEl('needle');
        if (!compass || !needle) return;
        const bounds = compass.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const centerX = bounds.left + bounds.width / 2;
        const centerY = bounds.top + bounds.height / 2;
        const targetAngle =
          (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) / Math.PI + 90;
        const delta = ((targetAngle - angle + 540) % 360) - 180;
        angle += delta;

        const applyNeedleRot = (nEl) => {
          if (!nEl) return;
          const base = `translate(-50%, -50%) rotate(${angle}deg)`;
          if (nEl.dataset) nEl.dataset.uiBaseTransform = base;
          nEl.style.transform = base;
          if (
            typeof UILayoutConfig !== 'undefined' &&
            UILayoutConfig.applyElement &&
            UILayoutConfig.getElementMeta
          ) {
            const def = UILayoutConfig.getElementDefaults('mainMenu', 'needle');
            const meta = UILayoutConfig.getElementMeta('mainMenu', 'needle');
            if (def && meta) UILayoutConfig.applyElement(nEl, CONFIG.ELEMENTS.needle, def, meta);
          }
        };
        const scheduleRaf =
          typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
        if (!scheduleRaf) {
          applyNeedleRot(needle);
        } else if (!needleRafPending) {
          needleRafPending = true;
          scheduleRaf(() => {
            needleRafPending = false;
            applyNeedleRot(mmEl('needle'));
          });
        }

        if (!selectedItem && !hoveredItem) {
          const nextSector = getSectorForBearing(targetAngle);
          if (!sectorItem || sectorItem.id !== nextSector.id) {
            sectorItem = nextSector;
            updateView();
          }
        }
      });

      window.addEventListener('resize', () => {
        if (selectedItem) updateView();
        syncUniformButtonWidths(scopeRoot());
      });
    }

    if (!keyBound) {
      keyBound = true;
      window.addEventListener('keydown', (event) => {
        if (!selectedItem) return;
        if (event.key === 'Escape' && !pauseOpen) {
          popSubLevel();
          return;
        }
        const target = event.target;
        const isFormCtrl =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (isFormCtrl) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          popSubLevel();
        }
      });
    }
  }

  function bindCompassNodes(sc) {
    if (!sc) return;
    const vp = sc.querySelector('[data-mm="viewport"]');
    if (vp) {
      vp.addEventListener('click', (event) => {
        if (!selectedItem || (event.target && event.target.isConnected === false)) return;
        if (
          !event.target.closest('.menu-node') &&
          !event.target.closest('.sub-menu-room') &&
          !event.target.closest('.sub-menu-ghost')
        ) {
          closeSubMenu();
        }
      });
    }

    sc.querySelectorAll('[data-mm="radial-menu"] .menu-node').forEach((btn) => {
      btn.addEventListener('pointerenter', () => {
        const item = activeItems().find((m) => m.id === btn.dataset.id);
        hoveredItem = item || null;
        updateView();
      });
      btn.addEventListener('pointerleave', () => {
        hoveredItem = null;
        updateView();
      });
      btn.addEventListener('focus', () => {
        const item = activeItems().find((m) => m.id === btn.dataset.id);
        hoveredItem = item || null;
        updateView();
      });
      btn.addEventListener('blur', () => {
        hoveredItem = null;
        updateView();
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleAction(btn.dataset.id);
      });
    });
  }

  function bindEvents() {
    if (typeof document === 'undefined') return;
    bindGlobalPointer();
    const ov = document.getElementById('ov') || document;
    bindCompassNodes(ov);
    applyLayoutConfig();
    observeMenuResize(ov);
    syncUniformButtonWidths(ov);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(() => syncUniformButtonWidths(scopeRoot())).catch(() => {});
    }
    animateCompassOpen(ov);

    const fileInput = document.getElementById('mm-save-file');
    if (fileInput) {
      fileInput.addEventListener('change', (event) => {
        const file = event.currentTarget.files && event.currentTarget.files[0];
        if (!file) {
          message = 'Import cancelled';
          updateView();
          return;
        }
        message = `Save received: ${file.name}`;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const rawText = String(reader.result || '');
            if (typeof window !== 'undefined' && typeof window.applyImportedSaveText === 'function') {
              await window.applyImportedSaveText(rawText);
            } else {
              const parsed = JSON.parse(rawText);
              const unwrapped = parsed && parsed.payload ? JSON.parse(parsed.payload).save : parsed.save || parsed;
              if (!unwrapped || !Array.isArray(unwrapped.c) || unwrapped.c.length !== 5) {
                throw new Error('Invalid save structure');
              }
              if (typeof S !== 'undefined') {
                Object.assign(S, unwrapped);
                if (typeof save === 'function') save();
              }
            }
            closeSubMenu();
            message = 'Save loaded. Ready to launch';
            if (typeof toast === 'function') toast('Save berhasil dimuat!');
            updateView();
          } catch (e) {
            message = 'Invalid save file format';
            updateView();
          }
        };
        reader.readAsText(file);
      });
    }
  }

  function refreshBadgesAndHeader() {
    if (typeof document === 'undefined' || !pauseOpen) return;
    const ov = document.getElementById('mm-pause-overlay');
    if (!ov) return;

    const achCnt = typeof getUnclaimedAchCount === 'function' ? getUnclaimedAchCount() : 0;
    const bd = {
      dailyReward: 0,
      dailyQuests: 0,
      achievements: achCnt,
      bySector: achCnt > 0 ? { journal: achCnt } : {},
    };

    ov.querySelectorAll('[data-mm="radial-menu"] .menu-node').forEach((btn) => {
      const id = btn.dataset && btn.dataset.id;
      const secCnt = (bd.bySector && bd.bySector[id]) || 0;
      const lbl = btn.querySelector('.node-label');
      if (!lbl) return;
      const existing = lbl.querySelector('.mm-node-badge');
      if (secCnt > 0) {
        if (existing) existing.textContent = String(secCnt);
        else {
          const sp = document.createElement('span');
          sp.className = 'mm-node-badge';
          sp.setAttribute('data-ui-el', `mainMenu.sectorBadge_${id}`);
          sp.textContent = String(secCnt);
          lbl.appendChild(sp);
        }
      } else if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    });

    const subPanel = document.getElementById('mmp-sub-panel');
    if (subPanel) {
      subPanel.querySelectorAll('.sub-btn').forEach((btn) => {
        const subId = btn.dataset && btn.dataset.sub;
        if (!subId) return;
        const isLocked = false;
        if (!isLocked && btn.classList.contains('sub-btn--locked')) {
          btn.classList.remove('sub-btn--locked');
          const lp = btn.querySelector('.sub-btn-pill--lock');
          if (lp && lp.parentNode) {
            const pNode = lp.parentNode;
            pNode.removeChild(lp);
            if (
              pNode.classList &&
              pNode.classList.contains('sub-btn-meta') &&
              !pNode.children.length &&
              pNode.parentNode
            ) {
              pNode.parentNode.removeChild(pNode);
            }
          }
        }
        let itemCount = 0;
        if (!isLocked) {
          if (subId === 'daily_quests') itemCount = (bd.dailyReward || 0) + (bd.dailyQuests || 0);
          else if (subId === 'achievements') itemCount = bd.achievements || 0;
        }
        const existingNew = btn.querySelector('.sub-btn-pill--new');
        if (itemCount > 0) {
          if (existingNew) existingNew.textContent = `+${itemCount}`;
          else {
            const np = document.createElement('span');
            np.className = 'sub-btn-pill sub-btn-pill--new';
            np.textContent = `+${itemCount}`;
            let meta = btn.querySelector('.sub-btn-meta');
            if (!meta) {
              meta = document.createElement('span');
              meta.className = 'sub-btn-meta';
              const chev = btn.querySelector('.sub-btn-chev');
              if (chev && chev.parentNode === btn) {
                btn.insertBefore(meta, chev);
                meta.appendChild(chev);
              } else {
                btn.appendChild(meta);
              }
            }
            const chevInMeta = meta.querySelector('.sub-btn-chev');
            if (chevInMeta) meta.insertBefore(np, chevInMeta);
            else meta.appendChild(np);
          }
        } else if (existingNew && existingNew.parentNode) {
          const pNode = existingNew.parentNode;
          pNode.removeChild(existingNew);
          if (
            pNode.classList &&
            pNode.classList.contains('sub-btn-meta') &&
            !pNode.children.length &&
            pNode.parentNode
          ) {
            pNode.parentNode.removeChild(pNode);
          }
        }
      });
    }

    const curC = typeof S !== 'undefined' && S && S.cur != null ? S.cur : 0;
    const cname =
      typeof T !== 'undefined' && T.cn && T.cn[curC] ? T.cn[curC] : 'Benua ' + (curC + 1);
    const matVal = typeof S !== 'undefined' && S && S.mat != null ? S.mat : 0;
    const mcoinVal = typeof S !== 'undefined' && S && S.mcoin != null ? S.mcoin : 0;
    const curEl = document.getElementById('mm-pause-currency');
    if (curEl) curEl.textContent = `${cname} \u00b7 ${mcoinVal} M-Coin \u00b7 ${matVal} Serpihan`;

    const sfxOn = typeof Sfx !== 'undefined' && Sfx.isEnabled ? Sfx.isEnabled() : true;
    const bgmInfo =
      typeof MathgicAudio !== 'undefined' && MathgicAudio.getBgmInfo
        ? MathgicAudio.getBgmInfo()
        : { enabled: true };
    const qSfx = document.getElementById('mm-quick-sfx');
    if (qSfx) {
      qSfx.textContent = `SFX: ${sfxOn ? 'On' : 'Off'}`;
      qSfx.classList.toggle('active', Boolean(sfxOn));
    }
    const qBgm = document.getElementById('mm-quick-bgm');
    if (qBgm) {
      qBgm.textContent = `BGM: ${bgmInfo.enabled ? 'On' : 'Off'}`;
      qBgm.classList.toggle('active', Boolean(bgmInfo.enabled));
    }
  }

  function openQuickSetting(leafId) {
    if (!pauseOpen) openPauseCompass();
    const sysItem = PAUSE_ITEMS.find((m) => m.id === 'system');
    if (!sysItem) return;
    openSubMenu(sysItem);
    if (leafId) handleSubAction(leafId);
  }

  function openPauseToSub(sectorId, subId) {
    if (!pauseOpen) openPauseCompass();
    const item = PAUSE_ITEMS.find((m) => m.id === sectorId);
    if (!item) return;
    openSubMenu(item);
    if (subId) handleSubAction(subId);
  }

  function buildCompassShellHtml(opts) {
    const isPause = Boolean(opts && opts.isPause);
    const items = isPause ? PAUSE_ITEMS : MENU_ITEMS;
    const dialSvg = buildDialSvg();
    const starSvg = buildConstellationSvg();
    const idAttr = (id) => ` id="${isPause ? 'mmp-' : 'mm-'}${id}"`;
    const achCnt =
      isPause && typeof getUnclaimedAchCount === 'function' ? getUnclaimedAchCount() : 0;
    const bd = { bySector: achCnt > 0 ? { journal: achCnt } : {} };
    const nodesHtml = items
      .map((item) => {
        const secCnt = (bd.bySector && bd.bySector[item.id]) || 0;
        const badge =
          secCnt > 0
            ? `<span data-ui-el="mainMenu.sectorBadge_${item.id}" class="mm-node-badge">${secCnt}</span>`
            : '';
        const elKey = isPause ? `sector_${item.id}` : `title_${item.id}`;
        return `
      <button
        type="button"
        class="menu-node"
        data-id="${item.id}"
        data-ui-el="mainMenu.${elKey}"
        style="left: ${item.x}%; top: ${item.y}%"
      >
        <span class="node-index">${item.code}</span>
        <span class="node-label">${item.label}${badge}</span>
        <span class="node-marker" aria-hidden="true"></span>
      </button>
    `;
      })
      .join('');

    const curC = typeof S !== 'undefined' && S && S.cur != null ? S.cur : 0;
    const cname =
      typeof T !== 'undefined' && T.cn && T.cn[curC] ? T.cn[curC] : 'Benua ' + (curC + 1);
    const matVal = typeof S !== 'undefined' && S && S.mat != null ? S.mat : 0;
    const mcoinVal = typeof S !== 'undefined' && S && S.mcoin != null ? S.mcoin : 0;
    const isRes = typeof RESEARCH_MODE !== 'undefined' && RESEARCH_MODE;
    const sfxOn = typeof Sfx !== 'undefined' && Sfx.isEnabled ? Sfx.isEnabled() : true;
    const bgmInfo =
      typeof MathgicAudio !== 'undefined' && MathgicAudio.getBgmInfo
        ? MathgicAudio.getBgmInfo()
        : { enabled: true };

    const headerRight = isPause
      ? `<div class="system-state">
          <button type="button" id="mm-quick-sfx" data-ui-el="mainMenu.quickSfx" class="mm-header-btn mm-quick-btn${sfxOn ? ' active' : ''}" onclick="if(typeof Sfx!=='undefined'&&Sfx.toggle)Sfx.toggle();MainMenu.refreshBadgesAndHeader()">SFX: ${sfxOn ? 'On' : 'Off'}</button>
          <button type="button" id="mm-quick-bgm" data-ui-el="mainMenu.quickBgm" class="mm-header-btn mm-quick-btn${bgmInfo.enabled ? ' active' : ''}" onclick="if(typeof MathgicAudio!=='undefined'&&MathgicAudio.toggleBgm)MathgicAudio.toggleBgm();MainMenu.refreshBadgesAndHeader()">BGM: ${bgmInfo.enabled ? 'On' : 'Off'}</button>
          <button type="button" id="mm-quick-keys" data-ui-el="mainMenu.quickKeys" class="mm-header-btn mm-quick-btn" onclick="MainMenu.openQuickSetting('leaf_quick_controls')">Kontrol</button>
          <span id="mm-pause-currency" data-ui-el="mainMenu.pauseCurrency">${cname} \u00b7 ${mcoinVal} M-Coin \u00b7 ${matVal} Serpihan</span>
          <button type="button" id="mm-pause-close" data-ui-el="mainMenu.pauseClose" class="mm-header-btn">Kembali [Esc]</button>
        </div>`
      : `<div class="system-state">
          <span class="signal-dot" data-ui-el="mainMenu.signalDot"></span>
          <span data-ui-el="mainMenu.signalStatus">Constellation Bearing Online</span>
          ${isRes && typeof openResearchPidModal === 'function' ? `<button type="button" class="mm-header-btn" onclick="openResearchPidModal()">PID</button>` : ''}
        </div>`;

    return `
      <main class="game-menu">
        <div class="grain" aria-hidden="true"></div>

        <header class="menu-header" data-ui-el="mainMenu.menuHeader">
          <div class="brand">
            <span class="brand-mark" data-ui-el="mainMenu.brandMark"><span>M</span></span>
            <span data-ui-el="mainMenu.brandText">
              <small>${isPause ? 'Navigasi Ekspedisi' : 'Expedition'}</small>
              Mathgic
            </span>
          </div>
          ${headerRight}
        </header>

        <section${idAttr('viewport')} data-mm="viewport" class="viewport" aria-label="${isPause ? 'In-game compass menu' : 'Main game menu'}">
          <div${idAttr('camera')} data-mm="camera" data-ui-el="mainMenu.camera" class="camera">
            <div${idAttr('compass')} data-mm="compass" class="compass-shell">
              <div class="radar-sweep" data-ui-el="mainMenu.radarSweep" aria-hidden="true"></div>
              ${starSvg}
              ${dialSvg}
              <div class="outer-ring" data-ui-el="mainMenu.outerRing" aria-hidden="true"></div>
              <div class="inner-ring" data-ui-el="mainMenu.innerRing" aria-hidden="true"></div>
              <div class="coordinates coordinates--top" data-ui-el="mainMenu.coordTop" aria-hidden="true">N 00°00'00</div>
              <div class="coordinates coordinates--bottom" data-ui-el="mainMenu.coordBottom" aria-hidden="true">S 42°19'08</div>

              <div${idAttr('needle')} data-mm="needle" data-ui-el="mainMenu.needle" data-ui-base-transform="translate(-50%, -50%) rotate(${angle}deg)" class="needle" style="transform: translate(-50%, -50%) rotate(${angle}deg)" aria-hidden="true">
                <span class="needle-north" data-ui-el="mainMenu.needleNorth"></span>
                <span class="needle-south" data-ui-el="mainMenu.needleSouth"></span>
              </div>
              <div class="pivot" data-ui-el="mainMenu.pivotHub" aria-hidden="true">
                <span></span>
              </div>

              <div${idAttr('center-readout')} data-mm="center-readout" data-ui-el="mainMenu.centerReadout" class="center-readout" aria-live="polite">
                <span${idAttr('readout-index')} data-mm="readout-index" data-ui-el="mainMenu.readoutIndex" class="readout-index">00</span>
                <strong${idAttr('readout-title')} data-mm="readout-title" data-ui-el="mainMenu.readoutTitle">${isPause ? 'Kompas Ekspedisi' : 'Main Menu'}</strong>
                <small${idAttr('readout-sub')} data-mm="readout-sub" data-ui-el="mainMenu.readoutSub">${message}</small>
              </div>

              <nav${idAttr('radial-menu')} data-mm="radial-menu" class="radial-menu" aria-label="Game options">
                ${nodesHtml}
              </nav>
            </div>
          </div>

          <div${idAttr('sub-ghost')} data-mm="sub-ghost" data-ui-el="mainMenu.subGhost" class="sub-menu-ghost" aria-hidden="true"></div>
          <div${idAttr('sub-panel')} data-mm="sub-panel" data-ui-el="mainMenu.subPanel" class="sub-menu-room" aria-live="polite"></div>
        </section>

        <footer class="menu-footer" data-ui-el="mainMenu.menuFooter">
          <span data-ui-el="mainMenu.footerLeft">${isPause ? 'Arahkan kompas ke sektor tujuan' : 'Move pointer to calibrate bearing'}</span>
          <span class="footer-center" data-ui-el="mainMenu.footerCenter">${isPause ? 'Klik sektor untuk sub-menu · Esc tutup' : 'Click sector to open · Esc to close'}</span>
          <span data-ui-el="mainMenu.footerVersion">V 2.5.00</span>
        </footer>

        ${isPause ? '' : '<input id="mm-save-file" class="visually-hidden" type="file" accept=".sav,.json" />'}
      </main>
    `;
  }

  function render() {
    injectStyles();
    pauseOpen = false;
    selectedItem = null;
    activeNavRoot = null;
    activeNavNode = null;
    subStack = [];
    lastAnimatedLevelKey = '';
    hoveredItem = null;
    sectorItem = null;
    message = 'Awaiting command';
    return buildCompassShellHtml({ isPause: false });
  }

  function openPauseCompass() {
    if (typeof document === 'undefined') return;
    injectStyles();
    bindGlobalPointer();
    pauseOpen = true;
    selectedItem = null;
    activeNavRoot = null;
    activeNavNode = null;
    subStack = [];
    lastAnimatedLevelKey = '';
    hoveredItem = null;
    sectorItem = null;
    message = 'Pilih sektor navigasi';
    if (typeof K !== 'undefined') K.l = K.r = K.u = K.d = 0;

    let ov = document.getElementById('mm-pause-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'mm-pause-overlay';
      const st = document.getElementById('st') || document.body;
      st.appendChild(ov);
    }
    ov.innerHTML = buildCompassShellHtml({ isPause: true });
    ov.style.display = 'flex';
    if (typeof devr === 'function') devr();
    if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.refreshDock) {
      ThetaCompanion.refreshDock();
    }
    bindCompassNodes(ov);
    applyLayoutConfig();
    observeMenuResize(ov);
    syncUniformButtonWidths(ov);
    animateCompassOpen(ov);

    const closeBtn = ov.querySelector('#mm-pause-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closePauseCompass();
      });
    }
  }

  function closePauseCompass() {
    pauseOpen = false;
    selectedItem = null;
    activeNavRoot = null;
    activeNavNode = null;
    subStack = [];
    lastAnimatedLevelKey = '';
    hoveredItem = null;
    sectorItem = null;
    if (typeof document !== 'undefined') {
      const ov = document.getElementById('mm-pause-overlay');
      if (ov) {
        ov.style.display = 'none';
        ov.innerHTML = '';
      }
    }
    if (typeof devr === 'function') devr();
    if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.refreshDock) {
      ThetaCompanion.refreshDock();
    }
  }

  function togglePauseCompass() {
    if (pauseOpen) closePauseCompass();
    else openPauseCompass();
  }

  function isPauseOpen() {
    return pauseOpen;
  }

  function isSubOpen() {
    return Boolean(selectedItem);
  }

  function getSubStack() {
    return subStack.slice();
  }

  return {
    CONFIG,
    MENU_ITEMS,
    PAUSE_ITEMS,
    applyLayoutConfig,
    render,
    bindEvents,
    handleAction,
    handleSubAction,
    openSubMenu,
    closeSubMenu,
    pushSubLevel,
    popSubLevel,
    refreshCurrentLevel,
    refreshBadgesAndHeader,
    openQuickSetting,
    openPauseToSub,
    isInlineViewOpen,
    updateInlineHtml,
    getSubStack,
    getActiveNavNode,
    getButtonNavTree,
    getSectorForBearing,
    openPauseCompass,
    closePauseCompass,
    togglePauseCompass,
    isPauseOpen,
    isSubOpen,
  };
})();

if (typeof window !== 'undefined') {
  window.MainMenu = MainMenu;
}
