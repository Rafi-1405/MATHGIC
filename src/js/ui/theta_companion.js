// updateJS/68_theta_companion.js
// Companion Mascot "Theta" (θ): Animated Overworld Sprite, 12-Step Progression Director,
// Interactive Guide Modal, and System Explanations

const ThetaCompanion = (() => {
  const CONFIG = {
    ui: {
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
    followOffsetX: -1.15,
    followOffsetY: -0.35,
    followLerpRate: 7.5,
    hitRadiusTiles: 1.25,
    coinEmoteSec: 2.6,
    bobSpeed: 3.4,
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

  const TH_DOCK_SCENES = ['dock_expanded', 'hud_theta'];
  const TH_GUIDE_ALL = ['guide_mcoin', 'guide_relics', 'guide_step_only', 'theta_guide'];
  const TH_GUIDE_TOPICS = ['guide_mcoin', 'guide_relics', 'theta_guide'];

  CONFIG.ELEMENTS = {
    dockContainer: _mkEl('box', { anchor: 'bottom-left', x: 12, y: 12, zIndex: 12 }),
    dockCard: _mkEl('box', { anchor: 'bottom-left' }),
    dockAvatar: _mkEl('icon', { anchor: 'center-left' }),
    dockCopy: _mkEl('text', { anchor: 'center' }),
    dockMinBtn: _mkEl('button', { anchor: 'top-right' }),
    dockMiniPill: _mkEl('button', { anchor: 'bottom-left' }),
    guidePanel: _mkEl('box'),
    guideTitle: _mkEl('text', { anchor: 'top-center' }),
    stepCard: _mkEl('box'),
    stepPortrait: _mkEl('icon', { anchor: 'center-left' }),
    stepDialogue: _mkEl('text'),
    stepActionBtn: _mkEl('button', { anchor: 'bottom-left' }),
    stepRouteBtn: _mkEl('button', { anchor: 'bottom-right' }),
    topicsBox: _mkEl('box'),
    topicsTabs: _mkEl('box'),
    topicsContent: _mkEl('box'),
    backBtn: _mkEl('button', { anchor: 'bottom-left' }),
    closeBtn: _mkEl('button', { anchor: 'bottom-right' }),
  };

  if (typeof UILayoutConfig !== 'undefined') {
    if (UILayoutConfig.syncTo) UILayoutConfig.syncTo('theta', CONFIG.ui);
    if (UILayoutConfig.registerModuleElements) {
      UILayoutConfig.registerModuleElements(
        'theta',
        CONFIG.ELEMENTS,
        [
          {
            id: 'dockContainer',
            label: 'Theta Dock Root (#theta-dock)',
            scenes: ['dock_expanded', 'dock_minimized', 'hud_theta'],
            kind: 'box',
          },
          {
            id: 'dockCard',
            label: 'Theta Expanded Dock Card',
            scenes: TH_DOCK_SCENES,
            kind: 'box',
          },
          { id: 'dockAvatar', label: 'Dock Pixel Portrait', scenes: TH_DOCK_SCENES, kind: 'icon' },
          { id: 'dockCopy', label: 'Dock Title & Step Hint', scenes: TH_DOCK_SCENES, kind: 'text' },
          { id: 'dockMinBtn', label: 'Dock Minimize [-]', scenes: TH_DOCK_SCENES, kind: 'button' },
          {
            id: 'dockMiniPill',
            label: 'Minimized Theta Pill',
            scenes: ['dock_minimized'],
            kind: 'button',
          },
          { id: 'guidePanel', label: 'Panduan Theta Panel', scenes: TH_GUIDE_ALL, kind: 'box' },
          { id: 'guideTitle', label: 'Theta (theta) Heading', scenes: TH_GUIDE_ALL, kind: 'text' },
          { id: 'stepCard', label: 'Recommended Step Card', scenes: TH_GUIDE_ALL, kind: 'box' },
          { id: 'stepPortrait', label: 'Guide 52px Portrait', scenes: TH_GUIDE_ALL, kind: 'icon' },
          {
            id: 'stepDialogue',
            label: 'Step Title & Dialogue',
            scenes: TH_GUIDE_ALL,
            kind: 'text',
          },
          {
            id: 'stepActionBtn',
            label: 'Step Gold CTA Button',
            scenes: TH_GUIDE_ALL,
            kind: 'button',
          },
          {
            id: 'stepRouteBtn',
            label: 'Jalur Progresi Shortcut',
            scenes: TH_GUIDE_ALL,
            kind: 'button',
          },
          { id: 'topicsBox', label: 'System Topics Section', scenes: TH_GUIDE_TOPICS, kind: 'box' },
          {
            id: 'topicsTabs',
            label: '5 Topic Switcher Tabs',
            scenes: TH_GUIDE_TOPICS,
            kind: 'box',
          },
          {
            id: 'topicsContent',
            label: 'Selected Topic Rule Box',
            scenes: TH_GUIDE_TOPICS,
            kind: 'box',
          },
          { id: 'backBtn', label: 'Footer Kembali Button', scenes: TH_GUIDE_ALL, kind: 'button' },
          { id: 'closeBtn', label: 'Footer Tutup Button', scenes: TH_GUIDE_ALL, kind: 'button' },
        ],
        {
          label: 'Theta Companion',
          pasteFile: 'src/js/ui/theta_companion.js',
          pasteObject: 'CONFIG.ELEMENTS',
          groupKey: 'theta',
        },
      );
    }
  }

  const state = {
    x: 12.85,
    y: 17.65,
    dir: 1,
    mood: 'normal',
    emote: null,
    emoteUntil: 0,
    lastStepId: '',
    collapsed: false,
    lastDockSig: '',
  };

  const TOPICS = {
    mcoin: {
      id: 'mcoin',
      tabLabel: 'M-Coin',
      title: 'M-Coin vs Energi Pohon',
      body: '<b>M-Coin</b> untuk membeli Kostum kosmetik di Lemari Arjuna. Nilai tiap monster:<br>- Kurcaci Siku &amp; Siluman Radian: <b>1 M-Coin</b><br>- Penyihir Kosinus: <b>2 M-Coin</b> · Golem Hipotenusa: <b>5 M-Coin</b><br><b>Energi Pohon</b> memulihkan Pohon Yggdrasil, dan <b>Serpihan</b> membuka Tier Dungeon baru.',
    },
    wardrobe: {
      id: 'wardrobe',
      tabLabel: 'Lemari',
      title: 'Lemari Arjuna (Kosmetik)',
      body: '- Semua topi &amp; busana berawal terkunci dan dibeli memakai <b>M-Coin</b>.<br>- Seluruh kostum bersifat <b>kosmetik murni</b> tanpa mengubah statistik tempur.<br>- Gunakan tombol ikon di potret Arjuna untuk berganti tampilan Putra / Putri.',
    },
    achievements: {
      id: 'achievements',
      tabLabel: 'Prestasi',
      title: 'Daftar Prestasi',
      body: '- Selesaikan target tempur &amp; penyelesaian dungeon untuk membuka klaim <b>M-Coin</b>.<br>- Angka pada tombol <b>Kompas</b> menandakan prestasi siap diklaim.<br>- Buka <b>Kompas [Esc] &gt; Prestasi</b> untuk mengklaim hadiah M-Coin.',
    },
  };

  function getCurrentStep() {
    if (typeof S === 'undefined' || !S || !Array.isArray(S.c)) {
      return {
        id: 'welcome',
        stepNum: 1,
        totalSteps: 10,
        title: 'Mulai Petualangan',
        mood: 'normal',
        shortTip: 'Tekan [Esc] atau klik Theta.',
        dialogue:
          'Ikuti penanda misi di peta untuk bertemu Penjaga Pohon dan masuk dungeon pertama.',
        ctaLabel: 'Lanjutkan',
        ctaAction: () => {
          if (typeof cl === 'function') cl();
        },
      };
    }

    const cIdx = S.cur || 0;
    const totalPz = typeof PZ !== 'undefined' && PZ[0] ? PZ[0].length : 3;
    const wardrobeCount = S.wardrobe
      ? (S.wardrobe.ownedHats || []).length + (S.wardrobe.ownedCos || []).length - 2
      : 0;

    if (!S.c[0].talked) {
      return {
        id: 'welcome_guardian',
        stepNum: 1,
        totalSteps: 10,
        title: 'Temui Penjaga Pohon',
        mood: 'alert',
        shortTip: 'Ke plaza tengah-utara, tekan [E] dekat Kaelen.',
        dialogue: 'Jalan ke utara-tengah pulau dan tekan [E] pada Kaelen untuk memulai perjalanan.',
        ctaLabel: 'Arahkan ke Kaelen',
        ctaAction: () => {
          if (typeof runActiveMission === 'function') runActiveMission();
        },
      };
    }

    if ((S.c[0].pz || []).length < 1) {
      return {
        id: 'first_scholar',
        stepNum: 2,
        totalSteps: 10,
        title: 'Bantu Cendekiawan',
        mood: 'normal',
        shortTip: 'Tekan [E] di NPC tanda seru untuk Serpihan.',
        dialogue:
          'Bicara dengan Cendekiawan bertanda seru dan jawab teka-teki untuk mendapat Serpihan pembuka Tier Dungeon.',
        ctaLabel: 'Arahkan ke Cendekiawan',
        ctaAction: () => {
          if (typeof runActiveMission === 'function') runActiveMission();
        },
      };
    }

    if ((S.c[0].pz || []).length < totalPz) {
      return {
        id: 'finish_scholars',
        stepNum: 3,
        totalSteps: 10,
        title: 'Bantu Semua Cendekiawan',
        mood: 'normal',
        shortTip: `Progres Cendekiawan: ${(S.c[0].pz || []).length}/${totalPz} di Lembah Rasio.`,
        dialogue: `Selesaikan seluruh ${totalPz} Cendekiawan di pulau ini untuk mengumpulkan Serpihan pembuka Gerbang Dungeon.`,
        ctaLabel: 'Arahkan ke Cendekiawan',
        ctaAction: () => {
          if (typeof runActiveMission === 'function') runActiveMission();
        },
      };
    }

    if (!S.c[0].cl[0]) {
      return {
        id: 'clear_tier1',
        stepNum: 4,
        totalSteps: 10,
        title: 'Selesaikan Tier 1',
        mood: 'alert',
        shortTip: 'Masuk Gerbang 1, kumpulkan 60 pt, lalu ke EXIT.',
        dialogue:
          'Masuk Gerbang Runtuhan 1 di sisi timur pulau. Kalahkan monster (+Energi Pohon & M-Coin) lalu tahan di portal EXIT.',
        ctaLabel: 'Pergi ke Gerbang 1',
        ctaAction: () => {
          if (typeof runActiveMission === 'function') runActiveMission();
        },
      };
    }

    if (wardrobeCount === 0 && (S.mcoin || 0) >= 8) {
      return {
        id: 'first_wardrobe',
        stepNum: 5,
        totalSteps: 10,
        title: 'Beli Kostum Pertama',
        mood: 'happy',
        shortTip: 'Punya >= 8 M-Coin. Beli kostum di Lemari Arjuna.',
        dialogue: 'M-Coin cukup untuk membeli topi kosmetik pertamamu di Lemari Arjuna.',
        ctaLabel: 'Buka Lemari Arjuna',
        ctaAction: () => {
          if (typeof FieldWindow !== 'undefined') FieldWindow.open('wardrobe');
          else if (typeof MCoinWardrobe !== 'undefined') MCoinWardrobe.openWardrobe();
        },
      };
    }

    if (!S.c[0].act && S.c[0].cnt < (typeof CF !== 'undefined' ? CF.target[0] : 60000)) {
      return {
        id: 'charge_tree1',
        stepNum: 6,
        totalSteps: 10,
        title: 'Isi Energi Pohon',
        mood: 'thinking',
        shortTip: 'Selesaikan Tier Dungeon untuk mengisi Energi Pohon.',
        dialogue:
          'Gunakan Serpihan untuk membuka Tier Dungeon lebih tinggi dan kumpulkan Energi Pohon hingga penuh.',
        ctaLabel: 'Arahkan ke Gerbang',
        ctaAction: () => {
          if (typeof runActiveMission === 'function') runActiveMission();
        },
      };
    }

    if (!S.c[0].act && S.c[0].cnt >= (typeof CF !== 'undefined' ? CF.target[0] : 60000)) {
      return {
        id: 'activate_tree1',
        stepNum: 7,
        totalSteps: 10,
        title: 'Aktifkan Pohon Rasio',
        mood: 'happy',
        shortTip: 'Energi penuh! Buka Pohon utara & tekan Aktifkan.',
        dialogue:
          'Energi Pohon Lembah Rasio sudah penuh. Aktifkan Pohon di puncak utara untuk membuka jalan ke Benua 2.',
        ctaLabel: 'Aktifkan Sekarang',
        ctaAction: () => {
          if (typeof pilOpen === 'function') pilOpen(1);
        },
      };
    }

    if (S.c[0].act && cIdx === 0 && !(S.c[1] && S.c[1].seen)) {
      return {
        id: 'sail_c2',
        stepNum: 8,
        totalSteps: 10,
        title: 'Ke Ngarai Identitas',
        mood: 'happy',
        shortTip: 'Jalan ke Dermaga barat (kiri) atau tekan [M].',
        dialogue:
          'Benua ke-2 sudah terbuka. Pergi ke Dermaga barat (tepi kiri) atau tekan [M] untuk berlayar ke Ngarai Identitas.',
        ctaLabel: 'Buka Peta Dunia [M]',
        ctaAction: () => {
          if (typeof Overlay !== 'undefined' && Overlay.openMap) Overlay.openMap();
          else if (typeof setScr === 'function') setScr('map');
        },
      };
    }

    const activeTrees = S.c.filter((x) => x.act).length;
    if (activeTrees < 5) {
      return {
        id: 'restore_remaining',
        stepNum: 9,
        totalSteps: 10,
        title: 'Pulihkan Pohon Tersisa',
        mood: 'normal',
        shortTip: `Pohon Aktif: ${activeTrees}/5 · Jelajahi benua berikutnya.`,
        dialogue:
          'Selesaikan dungeon di benua berikutnya untuk memulihkan seluruh 5 Pohon Hayat Yggdrasil.',
        ctaLabel: 'Buka Peta Dunia [M]',
        ctaAction: () => {
          if (typeof Overlay !== 'undefined' && Overlay.openMap) Overlay.openMap();
          else if (typeof setScr === 'function') setScr('map');
        },
      };
    }

    return {
      id: 'world_restored',
      stepNum: 10,
      totalSteps: 10,
      title: 'Semua Pohon Pulih',
      mood: 'happy',
      shortTip: 'Pohon Aktif: 5/5 · Dunia Mathgic telah pulih.',
      dialogue:
        'Ke-5 Pohon Yggdrasil sudah aktif. Lengkapi koleksi kostum di Lemari Arjuna dan selesaikan daftar prestasi.',
      ctaLabel: 'Lihat Prestasi',
      ctaAction: () => {
        if (typeof openAchievements === 'function') openAchievements();
      },
    };
  }

  function resetPos(world) {
    if (!world) return;
    state.x = Math.max(2, (world.x || 14) + CONFIG.followOffsetX);
    state.y = Math.max(2, (world.y || 18) + CONFIG.followOffsetY);
    state.dir = world.dir || 1;
  }

  function onMCoinChanged(_amount) {
    state.emote = 'coin';
    state.emoteUntil = Date.now() + CONFIG.coinEmoteSec * 1000;
    state.mood = 'happy';
    refreshDock();
  }

  function setEmote(sym, durationSec) {
    state.emote = sym || 'theta';
    state.emoteUntil = Date.now() + (durationSec || 2.5) * 1000;
  }

  function update(dt, world) {
    if (!world) return;
    const step = getCurrentStep();
    state.mood = Date.now() < state.emoteUntil ? 'happy' : step.mood;

    const dir = world.dir || 1;
    const targetX = (world.x || 14) + (dir > 0 ? CONFIG.followOffsetX : -CONFIG.followOffsetX);
    const targetY =
      (world.y || 18) +
      CONFIG.followOffsetY +
      Math.sin((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.0024) *
        0.14;

    const rate = 1 - Math.exp(-CONFIG.followLerpRate * Math.min(0.05, dt || 0.016));
    const dx = targetX - state.x;
    const dy = targetY - state.y;
    state.x += dx * rate;
    state.y += dy * rate;
    if (Math.abs(dx) > 0.06) state.dir = dx >= 0 ? 1 : -1;
    else state.dir = dir;

    if (Date.now() >= state.emoteUntil) {
      const bd = { total: typeof getUnclaimedAchCount === 'function' ? getUnclaimedAchCount() : 0 };
      if (bd.total > 0) state.emote = '!';
      else if (step.stepNum <= 3) state.emote = 'theta';
      else state.emote = null;
    }
  }

  function drawInWorld(ctx, cx, cy, tSec) {
    if (!ctx || typeof Sprites === 'undefined' || !Sprites.drawTheta) return;
    const tileSz = typeof TS === 'number' ? TS : 32;
    const tx = state.x * tileSz - cx;
    const ty = state.y * tileSz - cy;
    Sprites.drawTheta(ctx, tx, ty, tSec || 0, {
      flip: state.dir < 0,
      mood: state.mood,
      emote: state.emote,
      scale: 0.9,
    });
  }

  function hitTestWorld(wx, wy) {
    const tileSz = typeof TS === 'number' ? TS : 32;
    const d = Math.hypot(state.x * tileSz - wx, state.y * tileSz - wy);
    return d <= tileSz * CONFIG.hitRadiusTiles;
  }

  function toggleCollapsed() {
    state.collapsed = !state.collapsed;
    state.lastDockSig = '';
    refreshDock();
  }

  function refreshDock() {
    if (typeof document === 'undefined') return;
    const dock = document.getElementById('theta-dock');
    if (!dock) return;

    const shouldShow =
      (typeof scr === 'undefined' || scr === 'world') &&
      !(typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen()) &&
      !(typeof Cutscenes !== 'undefined' && Cutscenes.isActive && Cutscenes.isActive());

    if (!shouldShow) {
      if (dock.style.display !== 'none') dock.style.display = 'none';
      return;
    }
    if (dock.style.display !== 'flex') dock.style.display = 'flex';
    dock.setAttribute('data-ui-el', 'theta.dockContainer');
    const u = CONFIG.ui || {};
    dock.style.width = `min(${Number(u.dockWidthPx || 288)}px, calc(100% - 24px))`;
    dock.style.height = `${Number(u.dockHeightPx || 66)}px`;
    dock.style.bottom = `${Number(u.dockBottomPx != null ? u.dockBottomPx : 12)}px`;
    dock.style.left = `${Number(u.dockLeftPx != null ? u.dockLeftPx : 12)}px`;
    dock.style.transform =
      u.dockScale != null && Number(u.dockScale) !== 1 ? `scale(${Number(u.dockScale)})` : '';
    dock.style.transformOrigin = 'bottom left';
    const avEl = dock.querySelector ? dock.querySelector('.theta-dock-avatar') : null;
    if (avEl && avEl.style) {
      const avSz = Number(u.avatarSizePx || 38);
      avEl.style.width = `${avSz}px`;
      avEl.style.height = `${avSz}px`;
    }

    const step = getCurrentStep();
    const bd = { total: typeof getUnclaimedAchCount === 'function' ? getUnclaimedAchCount() : 0 };
    const sig = [step.id, step.stepNum, step.mood, state.collapsed ? 1 : 0, bd.total].join('|');
    if (state.lastDockSig === sig) {
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
        UILayoutConfig.applyElements(dock.parentNode || document, { moduleKeys: ['theta'] });
      }
      return;
    }
    state.lastDockSig = sig;

    const portrait =
      typeof Sprites !== 'undefined' && Sprites.getThetaSVG
        ? Sprites.getThetaSVG(34, step.mood)
        : '';

    if (state.collapsed) {
      dock.innerHTML = `<button type="button" class="theta-dock-pill" data-ui-el="theta.dockMiniPill" onclick="ThetaCompanion.toggleCollapsed()" title="Tampilkan Panduan Theta">
        <span style="image-rendering:pixelated;display:inline-flex">${portrait}</span>
        <span>Theta (${step.stepNum}/12)</span>
      </button>`;
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
        UILayoutConfig.applyElements(dock.parentNode || document, { moduleKeys: ['theta'] });
      }
      return;
    }

    dock.innerHTML = `
      <div class="theta-dock-card" data-ui-el="theta.dockCard" onclick="if(typeof FieldWindow!=='undefined'&&FieldWindow.open){FieldWindow.open('theta');}else{ThetaCompanion.openGuide(null,{fromMenu:false});}" title="Klik untuk melihat langkah misi berikutnya">
        <div class="theta-dock-avatar" data-ui-el="theta.dockAvatar" style="width:${Number(u.avatarSizePx || 38)}px;height:${Number(u.avatarSizePx || 38)}px">${portrait}</div>
        <div class="theta-dock-copy" data-ui-el="theta.dockCopy">
          <div class="theta-dock-kicker">THETA · ${step.stepNum}/${step.totalSteps}</div>
          <div class="theta-dock-title">${step.title}</div>
          <div class="theta-dock-tip">${step.shortTip}</div>
        </div>
        <button type="button" class="theta-dock-min" data-ui-el="theta.dockMinBtn" onclick="event.stopPropagation();ThetaCompanion.toggleCollapsed()" title="Kecilkan">-</button>
      </div>
    `;
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements(dock.parentNode || document, { moduleKeys: ['theta'] });
    }
  }

  function openGuide(topicId, opts) {
    const step = getCurrentStep();
    const inPause = Boolean(
      typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen(),
    );
    const fromMenu = Boolean((opts && opts.fromMenu) || inPause);
    const fromField = Boolean(opts && opts.fromFieldWindow);
    const showTopics = fromMenu || fromField || (typeof topicId === 'string' && topicId.length > 0);
    const topicKey = topicId && TOPICS[topicId] ? topicId : 'mcoin';
    const topic = TOPICS[topicKey];
    const thetaSvg =
      typeof Sprites !== 'undefined' && Sprites.getThetaSVG
        ? Sprites.getThetaSVG(48, step.mood)
        : '';
    const thIco = typeof ico === 'function' ? ico('theta', 17, '#234975') : '';

    window._thetaActiveAction = () => {
      if (typeof cl === 'function')
        cl(() => {
          if (step.ctaAction) step.ctaAction();
        }, true);
      else if (step.ctaAction) step.ctaAction();
    };
    window._thetaOpenRoute = () => {
      if (
        typeof MainMenu !== 'undefined' &&
        MainMenu.isPauseOpen &&
        MainMenu.isPauseOpen() &&
        MainMenu.isInlineViewOpen &&
        MainMenu.isInlineViewOpen() &&
        MainMenu.pushSubLevel
      ) {
        MainMenu.pushSubLevel({
          id: 'route_from_theta',
          title: 'Jalur Progresi',
          type: 'inline',
          html: '',
        });
        return;
      }
      if (
        typeof MainMenu !== 'undefined' &&
        MainMenu.openPauseToSub &&
        typeof UIDebugger === 'undefined' &&
        typeof scr !== 'undefined' &&
        scr !== 'title'
      ) {
        if (typeof cl === 'function') cl(null, true);
        MainMenu.openPauseToSub('map', 'progression_route');
        return;
      }
    };

    const u = CONFIG.ui || {};
    const topicBoxH = Math.max(48, Math.round(Number(u.topicBoxHeightPx || 88)));
    const panelStyle =
      typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildPanelStyleAttr
        ? UILayoutConfig.buildPanelStyleAttr({
            scale: u.guideScale,
            offsetX: u.guideOffsetX,
            offsetY: u.guideOffsetY,
            fontScale: u.fontScale,
          })
        : '';
    const topicSection = showTopics
      ? `<div data-ui-el="theta.topicsBox" style="flex:1 1 0;min-height:0;display:flex;flex-direction:column;text-align:left;background:#fffdf7;border:1px solid #a8875a;border-radius:4px;padding:6px 9px;margin:0">
          <div style="font-size:10.5px;font-weight:700;color:#3f1f09;margin-bottom:4px;flex-shrink:0">Tanya Theta Tentang Sistem Permainan:</div>
          <div data-ui-el="theta.topicsTabs" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-bottom:5px;flex-shrink:0">
            ${Object.keys(TOPICS)
              .map(
                (k) =>
                  `<button class="wood" onclick="ThetaCompanion.openGuide('${k}',{fromMenu:${fromMenu},fromFieldWindow:${fromField}})" style="font-size:10.5px;padding:3px 2px;margin:0;width:100%;min-width:0;${k === topicKey ? 'background:#1e4270!important;border-color:#132a47!important;color:#ffffff!important;font-weight:700' : 'opacity:0.9'}">${TOPICS[k].tabLabel}</button>`,
              )
              .join('')}
          </div>
          <div data-ui-el="theta.topicsContent" style="flex:1 1 0;min-height:${topicBoxH}px;overflow-y:auto;box-sizing:border-box;padding:6px 9px;background:#f1e3c4;border-left:3.5px solid #1e4270;border-radius:0 3px 3px 0;font-size:10.5px;color:#18100a;line-height:1.38">
            <b style="color:#3f1f09">${topic.title}</b><br>${topic.body}
          </div>
        </div>`
      : '';

    const rawBackHtml = '';
    const backHtml = rawBackHtml
      ? rawBackHtml.replace(
          '<button class="wood"',
          '<button class="wood" data-ui-el="theta.backBtn"',
        )
      : '';
    const closeBtnHtml = inPause
      ? ''
      : '<button class="wood" data-ui-el="theta.closeBtn" onclick="cl()">Tutup</button>';
    const footerHtml =
      backHtml || closeBtnHtml
        ? `<div class="ui-fixed-footer">${backHtml}${closeBtnHtml}</div>`
        : '';

    const stepCardHtml = `<div data-ui-el="theta.stepCard" style="flex-shrink:0;display:flex;gap:10px;align-items:center;background:#fffdf7;border:1px solid #a8875a;border-radius:4px;padding:6px 10px;margin-bottom:${showTopics ? '6px' : '8px'};text-align:left">
        <div data-ui-el="theta.stepPortrait" style="width:48px;height:48px;flex-shrink:0;display:grid;place-items:center;background:#f1e3c4;border:1px solid #a8875a;border-radius:4px;image-rendering:pixelated">${thetaSvg}</div>
        <div style="flex:1;min-width:0">
          <div data-ui-el="theta.stepDialogue">
            <div style="font-size:9px;letter-spacing:0.08em;text-transform:uppercase;color:#6e4606;font-weight:800">Langkah ${step.stepNum}/${step.totalSteps}</div>
            <b style="font-size:12px;color:#3f1f09">${step.title}</b>
            <p style="font-size:10.5px;color:#18100a;margin:2px 0 5px;line-height:1.34">${step.dialogue}</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="wood" data-ui-el="theta.stepActionBtn" onclick="window._thetaActiveAction&&window._thetaActiveAction()" style="font-size:10.5px;padding:3px 10px;margin:0;background:#1e5c31!important;color:#ffffff!important;border-color:#133c20!important;font-weight:700">${step.ctaLabel}</button>
          </div>
        </div>
      </div>`;

    let html = showTopics
      ? `<div class="ui-fixed-panel" data-ui-el="theta.guidePanel"${panelStyle ? ` style="${panelStyle}"` : ''}>
          <h3 class="ui-panel-title" data-ui-el="theta.guideTitle" style="margin:0 0 4px;display:inline-flex;align-items:center;justify-content:center;gap:7px;color:#5c2f10">${thIco} Theta (θ) · Pemandu Mathgic</h3>
          <div class="ui-fixed-body">${stepCardHtml}${topicSection}</div>
          ${footerHtml}
        </div>`
      : `<div data-ui-el="theta.guidePanel" style="width:540px;max-width:100%;margin:0 auto;text-align:center${panelStyle ? `;${panelStyle}` : ''}">
          <h3 data-ui-el="theta.guideTitle" style="margin:0 0 6px;display:inline-flex;align-items:center;gap:7px;color:#5c2f10">${thIco} Theta (θ) · Pemandu Mathgic</h3>
          ${stepCardHtml}
          ${footerHtml}
        </div>`;

    if (
      typeof FieldWindow !== 'undefined' &&
      FieldWindow.shouldWrap &&
      FieldWindow.shouldWrap('theta')
    ) {
      html = FieldWindow.wrapHtml('theta', html);
    }

    if (typeof pn === 'function') pn(html);
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements();
    }
  }

  return {
    CONFIG,
    TOPICS,
    getCurrentStep,
    resetPos,
    onMCoinChanged,
    setEmote,
    update,
    drawInWorld,
    hitTestWorld,
    toggleCollapsed,
    refreshDock,
    openGuide,
    _state: () => state,
  };
})();

if (typeof window !== 'undefined') window.ThetaCompanion = ThetaCompanion;
if (typeof globalThis !== 'undefined') globalThis.ThetaCompanion = ThetaCompanion;
if (typeof module !== 'undefined' && module.exports) module.exports = ThetaCompanion;
