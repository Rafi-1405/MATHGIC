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
      fontScale: 1
    },
    followOffsetX: -1.15,
    followOffsetY: -0.35,
    followLerpRate: 7.5,
    hitRadiusTiles: 1.25,
    coinEmoteSec: 2.6,
    bobSpeed: 3.4,
    ELEMENTS: null
  };
  const _mkEl = (kind, ov) => (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.makeElementDefaults)
    ? UILayoutConfig.makeElementDefaults(kind, ov)
    : Object.assign({ anchor: 'center', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, zIndex: 0 }, ov || {});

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
    closeBtn: _mkEl('button', { anchor: 'bottom-right' })
  };

  if (typeof UILayoutConfig !== 'undefined') {
    if (UILayoutConfig.syncTo) UILayoutConfig.syncTo('theta', CONFIG.ui);
    if (UILayoutConfig.registerModuleElements) {
      UILayoutConfig.registerModuleElements('theta', CONFIG.ELEMENTS, [
        { id: 'dockContainer', label: 'Theta Dock Root (#theta-dock)', scenes: ['dock_expanded', 'dock_minimized', 'hud_theta'], kind: 'box' },
        { id: 'dockCard', label: 'Theta Expanded Dock Card', scenes: TH_DOCK_SCENES, kind: 'box' },
        { id: 'dockAvatar', label: 'Dock Pixel Portrait', scenes: TH_DOCK_SCENES, kind: 'icon' },
        { id: 'dockCopy', label: 'Dock Title & Step Hint', scenes: TH_DOCK_SCENES, kind: 'text' },
        { id: 'dockMinBtn', label: 'Dock Minimize [-]', scenes: TH_DOCK_SCENES, kind: 'button' },
        { id: 'dockMiniPill', label: 'Minimized Theta Pill', scenes: ['dock_minimized'], kind: 'button' },
        { id: 'guidePanel', label: 'Panduan Theta Panel', scenes: TH_GUIDE_ALL, kind: 'box' },
        { id: 'guideTitle', label: 'Theta (theta) Heading', scenes: TH_GUIDE_ALL, kind: 'text' },
        { id: 'stepCard', label: 'Recommended Step Card', scenes: TH_GUIDE_ALL, kind: 'box' },
        { id: 'stepPortrait', label: 'Guide 52px Portrait', scenes: TH_GUIDE_ALL, kind: 'icon' },
        { id: 'stepDialogue', label: 'Step Title & Dialogue', scenes: TH_GUIDE_ALL, kind: 'text' },
        { id: 'stepActionBtn', label: 'Step Gold CTA Button', scenes: TH_GUIDE_ALL, kind: 'button' },
        { id: 'stepRouteBtn', label: 'Jalur Progresi Shortcut', scenes: TH_GUIDE_ALL, kind: 'button' },
        { id: 'topicsBox', label: 'System Topics Section', scenes: TH_GUIDE_TOPICS, kind: 'box' },
        { id: 'topicsTabs', label: '5 Topic Switcher Tabs', scenes: TH_GUIDE_TOPICS, kind: 'box' },
        { id: 'topicsContent', label: 'Selected Topic Rule Box', scenes: TH_GUIDE_TOPICS, kind: 'box' },
        { id: 'backBtn', label: 'Footer Kembali Button', scenes: TH_GUIDE_ALL, kind: 'button' },
        { id: 'closeBtn', label: 'Footer Tutup Button', scenes: TH_GUIDE_ALL, kind: 'button' }
      ], {
        label: 'Theta Companion',
        pasteFile: 'updateJS/68_theta_companion.js',
        pasteObject: 'CONFIG.ELEMENTS',
        groupKey: 'theta'
      });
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
    lastDockSig: ''
  };

  const TOPICS = {
    mcoin: {
      id: 'mcoin',
      tabLabel: 'M-Coin',
      title: 'M-Coin vs Energi Pohon',
      body: '<b>M-Coin</b> untuk membeli Kostum &amp; Relik. Nilai tiap monster:<br>- Kurcaci Siku &amp; Siluman Radian: <b>1 M-Coin</b><br>- Penyihir Kosinus: <b>2 M-Coin</b><br>- Golem Hipotenusa &amp; Boss Rematch: <b>5 M-Coin</b><br><b>Energi Pohon</b> &amp; <b>Serpihan</b> khusus menghidupkan Pohon Yggdrasil.'
    },
    daily: {
      id: 'daily',
      tabLabel: 'Harian',
      title: 'Misi & Hadiah Harian',
      body: '- <b>Login 7 Hari:</b> Klaim M-Coin gratis sekali sehari (+3 s/d +25 M-Coin).<br>- <b>3 Misi Harian:</b> Target acak harian berhadiah M-Coin &amp; pengali Energi.<br>- Angka pada tombol <b>Kompas</b> menandakan hadiah siap diklaim.'
    },
    wardrobe: {
      id: 'wardrobe',
      tabLabel: 'Lemari',
      title: 'Lemari Arjuna (Kostum)',
      body: '- Semua topi &amp; busana berawal terkunci dan dibeli memakai <b>M-Coin</b>.<br>- Tiap item memberi bonus tempur (+Gerak, +Waktu, -Damage, +Poin).<br>- Memakai topi &amp; busana satu tema mengaktifkan <b>+1 M-Coin/Clear</b>.'
    },
    achievements: {
      id: 'achievements',
      tabLabel: 'Prestasi',
      title: 'Daftar Prestasi',
      body: '- Selesaikan target tempur &amp; eksplorasi untuk membuka klaim M-Coin.<br>- Fitur baru muncul di kanan-bawah &amp; membuka panelnya langsung.<br>- Prestasi biasa hanya menyalakan angka di ikon <b>Kompas</b>.'
    },
    relics: {
      id: 'relics',
      tabLabel: 'Relik',
      title: 'Balai Relik & Bakat',
      body: '- Beli 12 Relik perlengkapan dan Ramuan Waktu (+5s) memakai <b>M-Coin</b>.<br>- Pasang maksimal 1 Kepala, 1 Tubuh, dan 1 Aksesori di Tas Relik.<br>- Tingkatkan 3 cabang pasif: <b>Sinus</b>, <b>Cosinus</b>, dan <b>Tangen</b>.'
    }
  };

  function getCurrentStep() {
    if (typeof S === 'undefined' || !S || !Array.isArray(S.c)) {
      return {
        id: 'welcome',
        stepNum: 1,
        totalSteps: 12,
        title: 'Mulai Petualangan',
        mood: 'normal',
        shortTip: 'Tekan [Esc] atau klik Theta.',
        dialogue: 'Ikuti penanda misi di peta untuk membuka Kodeks dan dungeon pertama.',
        ctaLabel: 'Lihat Jalur Progresi',
        ctaAction: () => { if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.openRouteMap(); }
      };
    }

    const cIdx = S.cur || 0;
    const totalPz = (typeof PZ !== 'undefined' && PZ[0]) ? PZ[0].length : 3;
    const wardrobeCount = (S.wardrobe ? ((S.wardrobe.ownedHats || []).length + (S.wardrobe.ownedCos || []).length - 2) : 0);

    if (!S.c[0].talked) {
      return {
        id: 'welcome_guardian',
        stepNum: 1,
        totalSteps: 12,
        title: 'Temui Penjaga Pohon',
        mood: 'alert',
        shortTip: 'Ke plaza tengah-utara, tekan [E] dekat Kaelen.',
        dialogue: 'Jalan ke utara-tengah pulau dan tekan [E] pada Kaelen untuk membuka Kodeks.',
        ctaLabel: 'Arahkan ke Kaelen',
        ctaAction: () => { if (typeof runActiveMission === 'function') runActiveMission(); }
      };
    }

    if ((S.c[0].pz || []).length < 1) {
      return {
        id: 'first_scholar',
        stepNum: 2,
        totalSteps: 12,
        title: 'Bantu Cendekiawan',
        mood: 'normal',
        shortTip: 'Tekan [E] di NPC tanda seru untuk Misi Harian.',
        dialogue: 'Bicara dengan Cendekiawan bertanda seru lalu jawab 1 teka-teki untuk membuka Misi & Hadiah Harian.',
        ctaLabel: 'Arahkan ke Cendekiawan',
        ctaAction: () => { if (typeof runActiveMission === 'function') runActiveMission(); }
      };
    }

    if ((S.mcoinTotal || 0) < 1 && !(S.unlocks && S.unlocks.wardrobe)) {
      return {
        id: 'first_mcoin',
        stepNum: 3,
        totalSteps: 12,
        title: 'Cari M-Coin Pertama',
        mood: 'alert',
        shortTip: 'Masuk Gerbang 1 (timur), kalahkan monster.',
        dialogue: 'Masuk Gerbang Runtuhan 1 di sisi timur pulau. Kalahkan monster (+1/+2/+5 M-Coin) untuk membuka Lemari Arjuna.',
        ctaLabel: 'Pergi ke Gerbang 1',
        ctaAction: () => { if (typeof runActiveMission === 'function') runActiveMission(); }
      };
    }

    if (wardrobeCount === 0 && (S.mcoin || 0) >= 8 && (typeof ProgressionSystem === 'undefined' || ProgressionSystem.isFeatureUnlocked('wardrobe'))) {
      return {
        id: 'first_wardrobe',
        stepNum: 4,
        totalSteps: 12,
        title: 'Beli Kostum Pertama',
        mood: 'happy',
        shortTip: 'Punya >= 8 M-Coin. Beli Topi Miring W di Lemari.',
        dialogue: 'M-Coin cukup untuk Topi Miring W (8 M-Coin). Buka Lemari Arjuna untuk mendapat +6% kecepatan gerak.',
        ctaLabel: 'Buka Lemari Arjuna',
        ctaAction: () => { if (typeof MCoinWardrobe !== 'undefined') MCoinWardrobe.openWardrobe(); }
      };
    }

    if (!S.c[0].cl[0]) {
      return {
        id: 'clear_tier1',
        stepNum: 5,
        totalSteps: 12,
        title: 'Selesaikan Tier 1',
        mood: 'normal',
        shortTip: 'Kumpulkan 60 pt di dungeon lalu masuk portal EXIT.',
        dialogue: 'Masuk Gerbang 1, kumpulkan minimal 60 poin dari monster, lalu tahan di portal EXIT untuk membuka Prestasi & Balai Relik.',
        ctaLabel: 'Pergi ke Gerbang 1',
        ctaAction: () => { if (typeof runActiveMission === 'function') runActiveMission(); }
      };
    }

    if ((S.c[0].pz || []).length < totalPz) {
      return {
        id: 'finish_scholars',
        stepNum: 6,
        totalSteps: 12,
        title: 'Bantu Semua Cendekiawan',
        mood: 'normal',
        shortTip: `Progres Cendekiawan: ${(S.c[0].pz || []).length}/${totalPz} di Lembah Rasio.`,
        dialogue: `Selesaikan seluruh ${totalPz} Cendekiawan di pulau ini agar akses Gerbang Tier lanjutan terbuka.`,
        ctaLabel: 'Arahkan ke Cendekiawan',
        ctaAction: () => { if (typeof runActiveMission === 'function') runActiveMission(); }
      };
    }

    if (!S.c[0].act && S.c[0].cnt < (typeof CF !== 'undefined' ? CF.target[0] : 60000)) {
      return {
        id: 'charge_tree1',
        stepNum: 7,
        totalSteps: 12,
        title: 'Isi Energi Pohon',
        mood: 'thinking',
        shortTip: 'Gunakan Serpihan untuk upgrade alat di Altar Pohon.',
        dialogue: 'Energi Pohon naik tiap soal benar dan alat Yggdrasil. Buka Altar Pohon di utara untuk upgrade alat pakai Serpihan.',
        ctaLabel: 'Buka Altar Pohon',
        ctaAction: () => { if (typeof pilOpen === 'function') pilOpen(1); }
      };
    }

    if (!S.c[0].act && S.c[0].cnt >= (typeof CF !== 'undefined' ? CF.target[0] : 60000)) {
      return {
        id: 'activate_tree1',
        stepNum: 8,
        totalSteps: 12,
        title: 'Aktifkan Pohon Rasio',
        mood: 'happy',
        shortTip: 'Energi penuh! Buka Pohon utara & tekan Aktifkan.',
        dialogue: 'Energi Pohon Lembah Rasio sudah penuh. Aktifkan Pohon di puncak utara untuk membuka jalan ke Benua 2.',
        ctaLabel: 'Aktifkan Sekarang',
        ctaAction: () => { if (typeof pilOpen === 'function') pilOpen(1); }
      };
    }

    if (S.c[0].act && cIdx === 0 && !(S.c[1] && S.c[1].seen)) {
      return {
        id: 'sail_c2',
        stepNum: 9,
        totalSteps: 12,
        title: 'Ke Ngarai Identitas',
        mood: 'happy',
        shortTip: 'Jalan ke Dermaga barat (kiri) atau tekan [M].',
        dialogue: 'Benua ke-2 sudah terbuka. Pergi ke Dermaga barat (tepi kiri) atau tekan [M] untuk berlayar ke Ngarai Identitas.',
        ctaLabel: 'Buka Peta Dunia [M]',
        ctaAction: () => { if (typeof Overlay !== 'undefined' && Overlay.openMap) Overlay.openMap(); else if (typeof setScr === 'function') setScr('map'); }
      };
    }

    const activeTrees = S.c.filter(x => x.act).length;
    if (activeTrees < 3) {
      return {
        id: 'mid_continents',
        stepNum: 10,
        totalSteps: 12,
        title: 'Pulihkan Pohon 2-3',
        mood: 'normal',
        shortTip: `Pohon Aktif: ${activeTrees}/5 · Upgrade Relik dengan M-Coin.`,
        dialogue: 'Selesaikan dungeon di benua baru dan pasang relik dari Toko Relik & Bakat agar waktu jawab serta pertahanan naik.',
        ctaLabel: 'Buka Balai Relik',
        ctaAction: () => { if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openShop(); }
      };
    }

    if (activeTrees < 5) {
      return {
        id: 'rematch_and_endgame',
        stepNum: 11,
        totalSteps: 12,
        title: 'Tantang Benua 4-5',
        mood: 'alert',
        shortTip: `Pohon Aktif: ${activeTrees}/5 · Coba Rematch (+5 M-Coin).`,
        dialogue: 'Pulihkan 2 pohon terakhir sambil menguji Arena Rematch Penjaga untuk hadiah +5 M-Coin per kemenangan.',
        ctaLabel: 'Buka Arena Rematch',
        ctaAction: () => { if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.openFeatureById('boss_rematch'); }
      };
    }

    return {
      id: 'world_restored',
      stepNum: 12,
      totalSteps: 12,
      title: 'Semua Pohon Pulih',
      mood: 'happy',
      shortTip: `Pohon Aktif: 5/5 · Lengkapi Koleksi & Rematch.`,
      dialogue: 'Ke-5 Pohon Yggdrasil sudah aktif. Lengkapi seluruh koleksi kostum di Lemari Arjuna dan selesaikan prestasi tersisa.',
      ctaLabel: 'Buka Jalur Progresi',
      ctaAction: () => { if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.openRouteMap(); }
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
    state.mood = (Date.now() < state.emoteUntil) ? 'happy' : step.mood;

    const dir = world.dir || 1;
    const targetX = (world.x || 14) + (dir > 0 ? CONFIG.followOffsetX : -CONFIG.followOffsetX);
    const targetY = (world.y || 18) + CONFIG.followOffsetY + Math.sin((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.0024) * 0.14;

    const rate = 1 - Math.exp(-CONFIG.followLerpRate * Math.min(0.05, dt || 0.016));
    const dx = targetX - state.x;
    const dy = targetY - state.y;
    state.x += dx * rate;
    state.y += dy * rate;
    if (Math.abs(dx) > 0.06) state.dir = dx >= 0 ? 1 : -1;
    else state.dir = dir;

    if (Date.now() >= state.emoteUntil) {
      const bd = (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBadgeBreakdown)
        ? ProgressionSystem.getBadgeBreakdown() : { total: 0 };
      if (bd.total > 0) state.emote = '!';
      else if (step.stepNum <= 3) state.emote = 'theta';
      else state.emote = null;
    }
  }

  function drawInWorld(ctx, cx, cy, tSec) {
    if (!ctx || typeof Sprites === 'undefined' || !Sprites.drawTheta) return;
    const tileSz = (typeof TS === 'number') ? TS : 32;
    const tx = state.x * tileSz - cx;
    const ty = state.y * tileSz - cy;
    Sprites.drawTheta(ctx, tx, ty, tSec || 0, {
      flip: state.dir < 0,
      mood: state.mood,
      emote: state.emote,
      scale: 0.90
    });
  }

  function hitTestWorld(wx, wy) {
    const tileSz = (typeof TS === 'number') ? TS : 32;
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

    const shouldShow = (typeof scr === 'undefined' || scr === 'world') &&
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
    dock.style.transform = (u.dockScale != null && Number(u.dockScale) !== 1) ? `scale(${Number(u.dockScale)})` : '';
    dock.style.transformOrigin = 'bottom left';
    const avEl = dock.querySelector ? dock.querySelector('.theta-dock-avatar') : null;
    if (avEl && avEl.style) {
      const avSz = Number(u.avatarSizePx || 38);
      avEl.style.width = `${avSz}px`;
      avEl.style.height = `${avSz}px`;
    }

    const step = getCurrentStep();
    const bd = (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBadgeBreakdown)
      ? ProgressionSystem.getBadgeBreakdown() : { total: 0 };
    const sig = [step.id, step.stepNum, step.mood, state.collapsed ? 1 : 0, bd.total].join('|');
    if (state.lastDockSig === sig) {
      if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
        UILayoutConfig.applyElements(dock.parentNode || document, { moduleKeys: ['theta'] });
      }
      return;
    }
    state.lastDockSig = sig;

    const portrait = (typeof Sprites !== 'undefined' && Sprites.getThetaSVG)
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
    const inPause = Boolean(typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen());
    const fromMenu = Boolean((opts && opts.fromMenu) || inPause);
    const fromField = Boolean(opts && opts.fromFieldWindow);
    const showTopics = fromMenu || fromField || (typeof topicId === 'string' && topicId.length > 0);
    const topicKey = (topicId && TOPICS[topicId]) ? topicId : 'mcoin';
    const topic = TOPICS[topicKey];
    const thetaSvg = (typeof Sprites !== 'undefined' && Sprites.getThetaSVG)
      ? Sprites.getThetaSVG(48, step.mood) : '';
    const thIco = (typeof ico === 'function') ? ico('theta', 17, '#234975') : '';

    window._thetaActiveAction = () => {
      if (typeof cl === 'function') cl(() => { if (step.ctaAction) step.ctaAction(); }, true);
      else if (step.ctaAction) step.ctaAction();
    };
    window._thetaOpenRoute = () => {
      if (typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen() &&
          MainMenu.isInlineViewOpen && MainMenu.isInlineViewOpen() && MainMenu.pushSubLevel) {
        MainMenu.pushSubLevel({ id: 'route_from_theta', title: 'Jalur Progresi', type: 'inline', html: '' });
        if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.openRouteMap();
        return;
      }
      if (typeof MainMenu !== 'undefined' && MainMenu.openPauseToSub && typeof UIDebugger === 'undefined' &&
          typeof scr !== 'undefined' && scr !== 'title') {
        if (typeof cl === 'function') cl(null, true);
        MainMenu.openPauseToSub('map', 'progression_route');
        return;
      }
      if (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.setBackHandler) {
        ProgressionSystem.setBackHandler(() => openGuide(showTopics ? topicKey : null, { fromMenu, fromFieldWindow: fromField }), 'Panduan Theta');
      }
      if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.openRouteMap();
    };

    const u = CONFIG.ui || {};
    const topicBoxH = Math.max(48, Math.round(Number(u.topicBoxHeightPx || 88)));
    const panelStyle = (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildPanelStyleAttr)
      ? UILayoutConfig.buildPanelStyleAttr({ scale: u.guideScale, offsetX: u.guideOffsetX, offsetY: u.guideOffsetY, fontScale: u.fontScale }) : '';
    const topicSection = showTopics
      ? `<div data-ui-el="theta.topicsBox" style="flex:1 1 0;min-height:0;display:flex;flex-direction:column;text-align:left;background:#f6ead0;border:2px solid #8b5e3c;border-radius:0;padding:6px 9px;margin:0">
          <div style="font-size:10.5px;font-weight:700;color:#5c2f10;margin-bottom:4px;flex-shrink:0">Tanya Theta Tentang Sistem Permainan:</div>
          <div data-ui-el="theta.topicsTabs" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-bottom:5px;flex-shrink:0">
            ${Object.keys(TOPICS).map(k => `<button class="wood" onclick="ThetaCompanion.openGuide('${k}',{fromMenu:${fromMenu},fromFieldWindow:${fromField}})" style="font-size:10.5px;padding:3px 2px;width:100%;min-width:0;${k === topicKey ? 'background:#234975!important;border-color:#152c47!important;color:#fff7de!important;font-weight:700' : 'opacity:0.86'}">${TOPICS[k].tabLabel}</button>`).join('')}
          </div>
          <div data-ui-el="theta.topicsContent" style="flex:1 1 0;min-height:${topicBoxH}px;overflow:hidden;box-sizing:border-box;padding:6px 9px;background:#e6d2aa;border-left:4px solid #234975;border-radius:0;font-size:10.5px;color:#2a180c;line-height:1.36">
            <b style="color:#5c2f10">${topic.title}</b><br>${topic.body}
          </div>
        </div>`
      : '';

    const rawBackHtml = (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '';
    const backHtml = rawBackHtml ? rawBackHtml.replace('<button class="wood"', '<button class="wood" data-ui-el="theta.backBtn"') : '';
    const closeBtnHtml = inPause ? '' : '<button class="wood" data-ui-el="theta.closeBtn" onclick="cl()">Tutup</button>';
    const footerHtml = (backHtml || closeBtnHtml)
      ? `<div class="ui-fixed-footer">${backHtml}${closeBtnHtml}</div>`
      : '';

    const stepCardHtml = `<div data-ui-el="theta.stepCard" style="flex-shrink:0;display:flex;gap:10px;align-items:center;background:#f6ead0;border:2px solid #8b5e3c;border-radius:0;padding:6px 10px;margin-bottom:${showTopics ? '6px' : '8px'};text-align:left">
        <div data-ui-el="theta.stepPortrait" style="width:52px;height:52px;flex-shrink:0;display:grid;place-items:center;background:#e6d2aa;border:2px solid #8b5e3c;border-radius:0;image-rendering:pixelated">${thetaSvg}</div>
        <div style="flex:1;min-width:0">
          <div data-ui-el="theta.stepDialogue">
            <div style="font-size:9.5px;letter-spacing:0.08em;text-transform:uppercase;color:#7a4f0d;font-weight:700">Langkah ${step.stepNum}/${step.totalSteps}</div>
            <b style="font-size:12.5px;color:#5c2f10">${step.title}</b>
            <p style="font-size:10.5px;color:#2a180c;margin:2px 0 5px;line-height:1.34">${step.dialogue}</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="wood" data-ui-el="theta.stepActionBtn" onclick="window._thetaActiveAction&&window._thetaActiveAction()" style="font-size:10.5px;padding:3px 10px;background:#2d633b!important;color:#fff7de!important;border-color:#1e4528!important;font-weight:700">${step.ctaLabel}</button>
            <button class="wood" data-ui-el="theta.stepRouteBtn" onclick="window._thetaOpenRoute&&window._thetaOpenRoute()" style="font-size:10.5px;padding:3px 10px">Jalur Progresi (8)</button>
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

    if (typeof FieldWindow !== 'undefined' && FieldWindow.shouldWrap && FieldWindow.shouldWrap('theta')) {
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
    _state: () => state
  };
})();

if (typeof window !== 'undefined') window.ThetaCompanion = ThetaCompanion;
if (typeof globalThis !== 'undefined') globalThis.ThetaCompanion = ThetaCompanion;
if (typeof module !== 'undefined' && module.exports) module.exports = ThetaCompanion;
