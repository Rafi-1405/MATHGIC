// updateJS/67_progression_unlocks.js
// Clear Progression Route, Tier 1 Feature Unlock Spotlight + Bottom-Right Achievement,
// and Tier 2 Silent HUD Notification Badge System

const ProgressionSystem = (() => {
  const CONFIG = {
    toastDurationMs: 5200,
    spotlightTransitionMs: 280,
    ui: {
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
    ELEMENTS: null
  };
  const _mkEl = (kind, ov) => (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.makeElementDefaults)
    ? UILayoutConfig.makeElementDefaults(kind, ov)
    : Object.assign({ anchor: 'center', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, zIndex: 0 }, ov || {});

  const PR_ROUTE_SCENES = ['route', 'pause_nav_route'];
  CONFIG.ELEMENTS = {
    routePanel: _mkEl('box'),
    routeTitle: _mkEl('text', { anchor: 'top-left' }),
    routeCounter: _mkEl('text', { anchor: 'top-right' }),
    routeProgressBar: _mkEl('bar', { anchor: 'top-center' }),
    routeGrid: _mkEl('box'),
    routeBackBtn: _mkEl('button', { anchor: 'bottom-left' }),
    routeCloseBtn: _mkEl('button', { anchor: 'bottom-right' }),
    spotlightCard: _mkEl('box'),
    spotlightKicker: _mkEl('text', { anchor: 'top-left' }),
    spotlightBadgeIcon: _mkEl('icon'),
    spotlightTitle: _mkEl('text'),
    spotlightThetaRow: _mkEl('box'),
    spotlightPortrait: _mkEl('icon'),
    spotlightSpeech: _mkEl('text'),
    spotlightHow: _mkEl('box'),
    spotlightOpenBtn: _mkEl('button', { anchor: 'bottom-center' }),
    unlockToastStack: _mkEl('box', { anchor: 'bottom-right', x: 14, y: 56, zIndex: 27 }),
    unlockToastCard: _mkEl('box', { anchor: 'bottom-right' }),
    unlockToastIcon: _mkEl('icon'),
    unlockToastBody: _mkEl('text')
  };

  if (typeof UILayoutConfig !== 'undefined') {
    if (UILayoutConfig.syncTo) UILayoutConfig.syncTo('progression', CONFIG.ui);
    if (UILayoutConfig.registerModuleElements) {
      UILayoutConfig.registerModuleElements('progression', CONFIG.ELEMENTS, [
        { id: 'routePanel', label: 'Route Map Panel Frame', scenes: PR_ROUTE_SCENES, kind: 'box' },
        { id: 'routeTitle', label: 'Jalur Progresi Title', scenes: PR_ROUTE_SCENES, kind: 'text' },
        { id: 'routeCounter', label: 'Unlocked Counter (X/8)', scenes: PR_ROUTE_SCENES, kind: 'text' },
        { id: 'routeProgressBar', label: 'Overall Unlock Bar', scenes: PR_ROUTE_SCENES, kind: 'bar' },
        { id: 'routeGrid', label: '8 Milestones 2-Col Grid', scenes: PR_ROUTE_SCENES, kind: 'box' },
        { id: 'routeBackBtn', label: 'Route Footer Kembali Button', scenes: PR_ROUTE_SCENES, kind: 'button' },
        { id: 'routeCloseBtn', label: 'Route Footer Tutup Button', scenes: PR_ROUTE_SCENES, kind: 'button' },
        { id: 'spotlightCard', label: 'Forced Spotlight Card', scenes: ['spotlight'], kind: 'box' },
        { id: 'spotlightKicker', label: 'Spotlight Phase Kicker', scenes: ['spotlight'], kind: 'text' },
        { id: 'spotlightBadgeIcon', label: 'Feature Badge Icon', scenes: ['spotlight'], kind: 'icon' },
        { id: 'spotlightTitle', label: 'Feature Headline & Req', scenes: ['spotlight'], kind: 'text' },
        { id: 'spotlightThetaRow', label: 'Theta Pitch Container', scenes: ['spotlight'], kind: 'box' },
        { id: 'spotlightPortrait', label: 'Theta 68px Portrait', scenes: ['spotlight'], kind: 'icon' },
        { id: 'spotlightSpeech', label: 'Theta Dialogue Bubble', scenes: ['spotlight'], kind: 'text' },
        { id: 'spotlightHow', label: 'How Feature Works Banner', scenes: ['spotlight'], kind: 'box' },
        { id: 'spotlightOpenBtn', label: 'Primary CTA Button', scenes: ['spotlight'], kind: 'button' },
        { id: 'unlockToastStack', label: 'Bottom-Right Toast Stack', scenes: ['toast'], kind: 'box' },
        { id: 'unlockToastCard', label: 'Unlock Achievement Toast', scenes: ['toast'], kind: 'box' },
        { id: 'unlockToastIcon', label: 'Toast Feature Icon', scenes: ['toast'], kind: 'icon' },
        { id: 'unlockToastBody', label: 'Toast Achievement Text', scenes: ['toast'], kind: 'text' }
      ], {
        label: 'Progression & Unlocks',
        pasteFile: 'updateJS/67_progression_unlocks.js',
        pasteObject: 'CONFIG.ELEMENTS',
        groupKey: 'progression'
      });
    }
  }

  const ROUTE = [
    {
      id: 'codex',
      order: 1,
      name: 'Kodeks & Buku Kesalahan',
      icon: 'codex',
      reqText: 'Bicara dengan Kaelen atau temukan 1 Artefak',
      thetaPitch: 'Kodeks Rumus dan Buku Kesalahan aktif. Gunakan [C] untuk membuka daftar rumus dan koreksi soal.',
      summary: 'Daftar rumus trigonometri, Lingkaran Satuan, dan Buku Kesalahan.',
      howItWorks: 'Tekan [C] untuk membuka rumus atau meninjau ulang soal yang pernah salah.',
      check: (S) => !!(S && S.c && S.c[0] && (S.c[0].talked || (S.c[0].art && S.c[0].art.length >= 1))),
      progress: (S) => (S && S.c && S.c[0] && (S.c[0].talked || (S.c[0].art && S.c[0].art.length >= 1))) ? 1 : 0,
      openFn: () => { if (typeof cdx === 'function') cdx(); }
    },
    {
      id: 'daily_quests',
      order: 2,
      name: 'Misi & Hadiah Harian',
      icon: 'gift',
      reqText: 'Selesaikan 1 Teka-Teki Cendekiawan di Lembah Rasio',
      thetaPitch: 'Misi Harian dan Kalender Login 7 Hari kini terbuka. Klaim M-Coin gratis setiap hari dari Kompas.',
      summary: 'Hadiah Login 7 Hari dan 3 Misi Harian berhadiah M-Coin.',
      howItWorks: 'Klaim hadiah di menu Misi & Prestasi. Angka di ikon Kompas menandai hadiah siap ambil.',
      check: (S) => !!(S && S.c && S.c[0] && S.c[0].pz && S.c[0].pz.length >= 1),
      progress: (S) => (S && S.c && S.c[0] && S.c[0].pz) ? Math.min(1, S.c[0].pz.length) : 0,
      openFn: () => { if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openDailyQuests(); }
    },
    {
      id: 'wardrobe',
      order: 3,
      name: 'Lemari Arjuna (Kostum & Topi)',
      icon: 'wardrobe',
      reqText: 'Raih 1 M-Coin atau selesaikan 2 Teka-Teki Cendekiawan',
      thetaPitch: 'Lemari Arjuna terbuka. Beli topi dan busana dengan M-Coin untuk bonus gerak, waktu, dan pertahanan.',
      summary: 'Kostum & topi M-Coin dengan bonus tempur dan Sinergi Set (+1 M-Coin/clear).',
      howItWorks: 'Beli item pakai M-Coin (1 / 2 / 5 per monster). Pasangkan topi dan jubah setema untuk bonus clear.',
      check: (S) => !!(S && (((S.mcoinTotal || 0) >= 1) || (S.c && S.c[0] && S.c[0].pz && S.c[0].pz.length >= 2))),
      progress: (S) => {
        if (!S) return 0;
        const m = Math.min(1, (S.mcoinTotal || 0) / 1);
        const p = (S.c && S.c[0] && S.c[0].pz) ? Math.min(1, S.c[0].pz.length / 2) : 0;
        return Math.max(m, p);
      },
      openFn: () => { if (typeof MCoinWardrobe !== 'undefined') MCoinWardrobe.openWardrobe(); }
    },
    {
      id: 'achievements',
      order: 4,
      name: 'Daftar Prestasi',
      icon: 'trophy',
      reqText: 'Selesaikan Dungeon Tier 1 di Lembah Rasio',
      thetaPitch: 'Daftar Prestasi terbuka. Tiap target yang selesai memberi M-Coin tambahan saat diklaim.',
      summary: 'Target pencapaian eksplorasi, akurasi, dan tempur berhadiah M-Coin.',
      howItWorks: 'Selesaikan target, lalu buka menu Prestasi di Kompas untuk mengklaim M-Coin.',
      check: (S) => !!(S && S.c && S.c[0] && S.c[0].cl && S.c[0].cl[0]),
      progress: (S) => (S && S.c && S.c[0] && S.c[0].cl && S.c[0].cl[0]) ? 1 : 0,
      openFn: () => { if (typeof openAchievements === 'function') openAchievements(); }
    },
    {
      id: 'relic_shop',
      order: 5,
      name: 'Balai Relik & Bakat',
      icon: 'relic',
      reqText: 'Kumpulkan total 3 M-Coin atau selesaikan Dungeon Tier 1',
      thetaPitch: 'Toko Relik & Pohon Bakat terbuka. Tukarkan M-Coin untuk relik perlengkapan dan peningkatan pasif.',
      summary: '12 Relik perlengkapan, Ramuan Waktu, dan Pohon Keahlian pasif.',
      howItWorks: 'Beli relik dengan M-Coin, pasang di slot Tas, dan tingkatkan cabang Sinus, Cosinus, atau Tangen.',
      check: (S) => !!(S && (((S.mcoinTotal || 0) >= 3) || (S.c && S.c[0] && S.c[0].cl && S.c[0].cl[0]))),
      progress: (S) => {
        if (!S) return 0;
        const m = Math.min(1, (S.mcoinTotal || 0) / 3);
        const d = (S.c && S.c[0] && S.c[0].cl && S.c[0].cl[0]) ? 1 : 0;
        return Math.max(m, d);
      },
      openFn: () => { if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openShop(); }
    },
    {
      id: 'pillar_affinity',
      order: 6,
      name: 'Afinitas Pilar & Profesi',
      icon: 'pillar',
      reqText: 'Aktifkan Pohon Lembah Rasio atau selesaikan 2 Tier Dungeon',
      thetaPitch: 'Pilar & Profesi terbuka. Pilih spesialisasi Arjuna dan pantau level afinitas tiap benua.',
      summary: 'Level Afinitas 5 Pilar benua dan 3 spesialisasi Profesi Arketipe.',
      howItWorks: 'Soal benar menaikkan level Pilar (+bonus laju pohon) sementara Arketipe memberi gaya bermain pasif.',
      check: (S) => !!(S && S.c && S.c[0] && (S.c[0].act || (S.c[0].cl && S.c[0].cl.filter(Boolean).length >= 2))),
      progress: (S) => {
        if (!S || !S.c || !S.c[0]) return 0;
        if (S.c[0].act) return 1;
        return Math.min(1, ((S.c[0].cl || []).filter(Boolean).length) / 2);
      },
      openFn: () => { if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openPillarHub('affinity'); }
    },
    {
      id: 'social_hall',
      order: 7,
      name: 'Gelar, Peringkat & Aula',
      icon: 'medal',
      reqText: 'Berlayar ke Benua ke-2 atau raih total 10 M-Coin',
      thetaPitch: 'Gelar & Peringkat terbuka. Pasang gelar kehormatan dan bandingkan skor di papan peringkat.',
      summary: 'Gelar kehormatan, papan peringkat cendekiawan, dan catatan refleksi.',
      howItWorks: 'Pilih gelar aktif, cek posisi peringkatmu, dan catat strategi di Aula Cendekiawan.',
      check: (S) => !!(S && ((S.c && S.c[0] && S.c[0].act && S.c[1] && S.c[1].seen) || (S.mcoinTotal || 0) >= 10)),
      progress: (S) => {
        if (!S) return 0;
        if (S.c && S.c[0] && S.c[0].act && S.c[1] && S.c[1].seen) return 1;
        return Math.min(1, (S.mcoinTotal || 0) / 10);
      },
      openFn: () => { if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openSocialHub('titles'); }
    },
    {
      id: 'boss_rematch',
      order: 8,
      name: 'Arena Rematch Penjaga',
      icon: 'crossedSwords',
      reqText: 'Aktifkan 2 Pohon Yggdrasil atau taklukkan Dungeon Tier 3',
      thetaPitch: 'Arena Rematch terbuka. Tantang ulang Penjaga Benua dengan aturan khusus untuk +5 M-Coin Boss.',
      summary: 'Duel ulang 5 Penjaga Benua dengan pengubah tantangan.',
      howItWorks: 'Pilih Penjaga dan tantangan tambahan, lalu menangkan duel sebelum waktu habis.',
      check: (S) => !!(S && S.c && ((S.c.filter(x => x.act).length >= 2) || S.c.some(x => x.cl && x.cl[2]))),
      progress: (S) => {
        if (!S || !S.c) return 0;
        const acts = S.c.filter(x => x.act).length;
        const t3 = S.c.some(x => x.cl && x.cl[2]) ? 1 : 0;
        return Math.max(t3, Math.min(1, acts / 2));
      },
      openFn: () => { if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openRematch(); }
    }
  ];

  const FEATURE_TO_PAUSE_ID = {
    daily_quests: 'daily_quests',
    achievements: 'achievements',
    pillar_affinity: 'pillar_affinity',
    archetypes: 'pillar_affinity',
    pillar_hub: 'pillar_affinity',
    titles: 'social_hall',
    leaderboard: 'social_hall',
    clan_hall: 'social_hall',
    social_hub: 'social_hall',
    boss_rematch: 'boss_rematch'
  };

  const COMPASS_FEATURE_TARGETS = {
    daily_quests: ['journal', 'daily_quests'],
    achievements: ['journal', 'achievements'],
    pillar_affinity: ['codex', 'pillar_hub'],
    social_hall: ['codex', 'social_hub'],
    boss_rematch: ['relic', 'boss_rematch']
  };

  const FIELD_FEATURE_TABS = {
    codex: 'codex',
    wardrobe: 'wardrobe',
    relic_shop: 'shop'
  };

  const pendingSpotlights = [];
  let activeSpotlightFeat = null;
  let backStack = [];

  function ensureState(saveObj) {
    const target = saveObj || (typeof S !== 'undefined' ? S : null);
    if (!target || typeof target !== 'object') return null;
    if (!target.unlocks || typeof target.unlocks !== 'object') target.unlocks = {};
    if (!target.unlocksSeen || typeof target.unlocksSeen !== 'object') target.unlocksSeen = {};
    return target;
  }

  function getFeatureSpec(id) {
    return ROUTE.find(r => r.id === id) || null;
  }

  function getFeatureIdForMenu(subId) {
    return FEATURE_TO_PAUSE_ID[subId] || null;
  }

  function isFeatureUnlocked(id) {
    const s = ensureState();
    if (!s) return true;
    if (s.unl) return true;
    return Boolean(s.unlocks && s.unlocks[id]);
  }

  function getLockedReason(id) {
    const feat = getFeatureSpec(id);
    if (!feat) return 'Fitur ini terbuka seiring progres petualanganmu.';
    return feat.reqText;
  }

  function getNextMilestone() {
    const s = ensureState();
    return ROUTE.find(r => !isFeatureUnlocked(r.id) || !(s && s.unlocks && s.unlocks[r.id])) || null;
  }

  function _ico(name, sz, col) {
    if (typeof ico === 'function') return ico(name, sz || 16, col || '#f4d64b');
    if (typeof MathgicIcons !== 'undefined' && MathgicIcons.get) return MathgicIcons.get(name, sz || 16, col || '#f4d64b');
    return '';
  }

  // Tier 1: Bottom-right achievement banner inside #st
  function showBottomRightUnlockToast(feat) {
    if (typeof document === 'undefined' || !feat) return;
    let stack = document.getElementById('unlock-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'unlock-toast-stack';
      const st = document.getElementById('st') || document.body;
      if (st && st.appendChild) st.appendChild(stack);
    }
    const u = CONFIG.ui || {};
    stack.style.bottom = `${Number(u.toastBottomPx != null ? u.toastBottomPx : 56)}px`;
    stack.style.right = `${Number(u.toastRightPx != null ? u.toastRightPx : 14)}px`;
    stack.style.maxWidth = `min(${Number(u.toastMaxWidthPx || 360)}px, calc(100% - 28px))`;
    stack.style.transform = (u.toastScale != null && Number(u.toastScale) !== 1) ? `scale(${Number(u.toastScale)})` : '';
    stack.style.transformOrigin = 'bottom right';
    const toastToken = `${feat.id}_${Date.now()}`;
    stack.dataset.toastToken = toastToken;
    stack.innerHTML = `<div class="unlock-ach-toast" data-ui-el="progression.unlockToastCard" data-feat-id="${feat.id}">
      <div class="unlock-ach-icon" data-ui-el="progression.unlockToastIcon">${_ico(feat.icon, 22, '#f4d64b')}</div>
      <div class="unlock-ach-body" data-ui-el="progression.unlockToastBody">
        <div class="unlock-ach-kicker">FITUR BARU TERBUKA · TAHAP ${feat.order}/8</div>
        <div class="unlock-ach-title">${feat.name}</div>
        <div class="unlock-ach-sub">${feat.summary}</div>
      </div>
    </div>`;
    stack.setAttribute('data-ui-el', 'progression.unlockToastStack');
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements(stack.parentNode || document, { moduleKeys: ['progression'] });
    }

    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
    const toastEl = stack.querySelector ? stack.querySelector('.unlock-ach-toast') : null;
    if (toastEl && typeof anime === 'function' && (typeof SETTINGS === 'undefined' || !SETTINGS || !SETTINGS.reducedMotion)) {
      try {
        anime({
          targets: toastEl,
          translateX: [90, 0],
          opacity: [0, 1],
          duration: 420,
          easing: 'easeOutBack'
        });
      } catch (_e) {}
    }

    clearTimeout(stack._hideTimer);
    stack._hideTimer = setTimeout(() => {
      if (stack && stack.dataset && stack.dataset.toastToken === toastToken) {
        stack.innerHTML = '';
      }
    }, CONFIG.toastDurationMs);
  }

  // Tier 1: Forced Feature Spotlight requiring the player to view the unlocked feature
  function showForcedSpotlight(feat) {
    if (!feat) return false;
    activeSpotlightFeat = feat;
    if (typeof K !== 'undefined') { K.l = 0; K.r = 0; K.u = 0; K.d = 0; }
    if (typeof document === 'undefined') return true;

    let ov = document.getElementById('feature-spotlight');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'feature-spotlight';
      const st = document.getElementById('st') || document.body;
      if (st && st.appendChild) st.appendChild(ov);
    }

    const thetaSvg = (typeof Sprites !== 'undefined' && Sprites.getThetaSVG)
      ? Sprites.getThetaSVG(68, 'happy')
      : _ico('theta', 48, '#1fd0c4');
    const featIco = _ico(feat.icon, 26, '#f4d64b');

    const u = CONFIG.ui || {};
    const cardTransform = (Number(u.spotlightOffsetX || 0) !== 0 || Number(u.spotlightOffsetY || 0) !== 0 || (u.spotlightScale != null && Number(u.spotlightScale) !== 1))
      ? `transform:translate(${Number(u.spotlightOffsetX || 0)}px,${Number(u.spotlightOffsetY || 0)}px) scale(${Number(u.spotlightScale != null ? u.spotlightScale : 1)});transform-origin:center center;` : '';
    ov.innerHTML = `
      <div class="spotlight-card" data-ui-el="progression.spotlightCard" style="width:min(${Number(u.spotlightWidthPx || 540)}px,100%);${cardTransform}">
        <div class="spotlight-kicker" data-ui-el="progression.spotlightKicker">PROGRESI BARU TERCAPAI · TAHAP ${feat.order}/8</div>
        <div class="spotlight-header">
          <div class="spotlight-badge-icon" data-ui-el="progression.spotlightBadgeIcon">${featIco}</div>
          <div data-ui-el="progression.spotlightTitle">
            <h2 class="spotlight-title">${feat.name}</h2>
            <div class="spotlight-req">Syarat Terpenuhi: ${feat.reqText}</div>
          </div>
        </div>
        <div class="spotlight-theta-row" data-ui-el="progression.spotlightThetaRow">
          <div class="spotlight-theta-portrait" data-ui-el="progression.spotlightPortrait">${thetaSvg}</div>
          <div class="spotlight-speech" data-ui-el="progression.spotlightSpeech">
            <div class="spotlight-speaker">Theta (θ) — Pemandu Ekspedisi</div>
            <p>${feat.thetaPitch}</p>
          </div>
        </div>
        <div class="spotlight-how" data-ui-el="progression.spotlightHow">
          <b>Cara Kerja Fitur Ini:</b> ${feat.howItWorks}
        </div>
        <div class="spotlight-actions">
          <button type="button" id="spotlight-open-btn" data-ui-el="progression.spotlightOpenBtn" class="spotlight-btn-primary" onclick="ProgressionSystem.acceptAndOpenSpotlight()">Buka &amp; Lihat ${feat.name} Sekarang</button>
        </div>
      </div>
    `;
    ov.style.display = 'flex';
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements(ov, { moduleKeys: ['progression'] });
    }
    return true;
  }

  function pauseActiveSpotlight() {
    if (!activeSpotlightFeat) return false;
    const feat = activeSpotlightFeat;
    activeSpotlightFeat = null;
    if (!pendingSpotlights.some(f => f && f.id === feat.id)) {
      pendingSpotlights.unshift(feat);
    }
    if (typeof document !== 'undefined') {
      const ov = document.getElementById('feature-spotlight');
      if (ov) {
        ov.style.display = 'none';
        ov.innerHTML = '';
      }
    }
    return true;
  }

  function dismissSpotlightOnly() {
    if (activeSpotlightFeat) {
      const s = ensureState();
      if (s) s.unlocksSeen[activeSpotlightFeat.id] = Date.now();
    }
    const feat = activeSpotlightFeat;
    activeSpotlightFeat = null;
    if (typeof document !== 'undefined') {
      const ov = document.getElementById('feature-spotlight');
      if (ov) {
        ov.style.display = 'none';
        ov.innerHTML = '';
      }
    }
    if (typeof save === 'function') save();
    return feat;
  }

  function acceptAndOpenSpotlight() {
    const feat = dismissSpotlightOnly();
    if (feat) {
      openFeatureById(feat.id, { fromSpotlight: true });
    }
  }

  function flushSpotlights() {
    if (activeSpotlightFeat) return true;
    if (!pendingSpotlights.length) return false;
    const isPauseShowing = typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen();
    const isOverworldFree = (typeof scr === 'undefined' || scr === 'world') && (typeof MO === 'undefined' || !MO) && !isPauseShowing;
    if (!isOverworldFree) return false;
    const nextFeat = pendingSpotlights.shift();
    if (nextFeat) {
      return showForcedSpotlight(nextFeat);
    }
    return false;
  }

  function checkUnlocks(opts) {
    const s = ensureState();
    if (!s) return [];
    const silent = Boolean(opts && opts.silent);
    const newlyUnlocked = [];

    for (const feat of ROUTE) {
      if (!s.unlocks[feat.id] && feat.check(s)) {
        s.unlocks[feat.id] = Date.now();
        newlyUnlocked.push(feat);
        if (!silent) {
          pendingSpotlights.push(feat);
        } else {
          s.unlocksSeen[feat.id] = Date.now();
        }
      }
    }

    if (newlyUnlocked.length) {
      if (typeof save === 'function') save();
      if (!silent) {
        // Show bottom-right achievement banner immediately for the latest unlock
        showBottomRightUnlockToast(newlyUnlocked[newlyUnlocked.length - 1]);
        flushSpotlights();
      }
      refreshHudBadge();
    }
    return newlyUnlocked;
  }

  function triggerUnlockShowcase(featId) {
    const s = ensureState();
    const feat = getFeatureSpec(featId) || ROUTE[2]; // default wardrobe showcase
    if (!s || !feat) return null;
    s.unlocks[feat.id] = Date.now();
    delete s.unlocksSeen[feat.id];
    if (typeof save === 'function') save();
    pendingSpotlights.length = 0;
    showBottomRightUnlockToast(feat);
    showForcedSpotlight(feat);
    refreshHudBadge();
    return feat;
  }

  function resetAllUnlocks() {
    const s = ensureState();
    if (!s) return;
    s.unl = 0;
    s.unlocks = {};
    s.unlocksSeen = {};
    pendingSpotlights.length = 0;
    dismissSpotlightOnly();
    if (typeof save === 'function') save();
    refreshHudBadge();
  }

  // Tier 2: Silent HUD notification aggregator (Daily Reward + Completed Daily Quests + Unclaimed Achievements)
  function getBadgeBreakdown() {
    const s = ensureState();
    const res = {
      dailyReward: 0,
      dailyQuests: 0,
      achievements: 0,
      total: 0,
      bySector: { journal: 0, codex: 0, relic: 0 }
    };
    if (!s) return res;

    const dqOpen = isFeatureUnlocked('daily_quests');
    if (dqOpen && typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.canClaimDailyReward) {
      if (MCoinWardrobe.canClaimDailyReward()) {
        res.dailyReward = 1;
      }
    }

    if (dqOpen && typeof InfiniteProgression !== 'undefined' && InfiniteProgression.getDailyQuests) {
      const quests = InfiniteProgression.getDailyQuests() || [];
      quests.forEach(q => {
        const isDone = Boolean(s.bartle && s.bartle.questsDone && s.bartle.questsDone[q.id]);
        const prog = InfiniteProgression.getQuestProgress ? InfiniteProgression.getQuestProgress(q) : 0;
        if (!isDone && prog >= q.target) {
          res.dailyQuests++;
        }
      });
    }

    if (isFeatureUnlocked('achievements') && typeof ACH_LIST !== 'undefined' && Array.isArray(ACH_LIST)) {
      const achMap = s.ach || {};
      const claimedMap = s.achClaimed || {};
      ACH_LIST.forEach(a => {
        if (achMap[a.id] && !claimedMap[a.id]) {
          res.achievements++;
        }
      });
    }

    res.total = res.dailyReward + res.dailyQuests + res.achievements;
    res.bySector.journal = res.dailyReward + res.dailyQuests + res.achievements;
    res.bySector.codex = 0;
    res.bySector.relic = 0;
    return res;
  }

  function refreshHudBadge() {
    if (typeof document !== 'undefined') {
      const bd = getBadgeBreakdown();
      const badgeEl = document.getElementById('hud-compass-badge');
      const btnEl = document.getElementById('hud-compass-btn');

      if (badgeEl) {
        if (bd.total > 0) {
          badgeEl.textContent = bd.total > 9 ? '9+' : String(bd.total);
          badgeEl.style.display = 'inline-flex';
          badgeEl.setAttribute('data-count', String(bd.total));
        } else {
          badgeEl.textContent = '0';
          badgeEl.style.display = 'none';
          badgeEl.setAttribute('data-count', '0');
        }
      }
      if (btnEl) {
        const parts = [];
        if (bd.dailyReward > 0) parts.push('Hadiah Login Harian');
        if (bd.dailyQuests > 0) parts.push(`${bd.dailyQuests} Misi Harian siap klaim`);
        if (bd.achievements > 0) parts.push(`${bd.achievements} Prestasi belum diklaim`);
        btnEl.title = parts.length
          ? `Kompas [Esc] — Hadiah siap klaim: ${parts.join(', ')}`
          : 'Buka Menu Kompas [Esc]';
      }
      if (typeof MainMenu !== 'undefined' && MainMenu.refreshBadgesAndHeader) {
        MainMenu.refreshBadgesAndHeader();
      }
      if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.refreshDock) {
        ThetaCompanion.refreshDock();
      }
      return bd;
    }
    return getBadgeBreakdown();
  }

  function setBackHandler(fn, label) {
    if (typeof fn !== 'function') return;
    const lbl = label || 'Kembali';
    if (!backStack.length || backStack[backStack.length - 1].label !== lbl) {
      backStack.push({ fn, label: lbl });
    } else {
      backStack[backStack.length - 1] = { fn, label: lbl };
    }
  }

  function clearBackHandler() {
    backStack = [];
  }

  function goBack() {
    if (typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen() && MainMenu.isInlineViewOpen && MainMenu.isInlineViewOpen() && MainMenu.getSubStack && MainMenu.getSubStack().length > 1) {
      MainMenu.popSubLevel();
      return true;
    }
    if (backStack.length > 0) {
      const entry = backStack.pop();
      if (entry && typeof entry.fn === 'function') entry.fn();
      return true;
    }
    if (typeof cl === 'function') cl();
    return false;
  }

  function getBackButtonHtml() {
    const inPauseNested = typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen() &&
      MainMenu.isInlineViewOpen && MainMenu.isInlineViewOpen() && MainMenu.getSubStack && MainMenu.getSubStack().length > 2;
    if (!inPauseNested && backStack.length === 0) return '';
    return `<button class="wood" onclick="ProgressionSystem.goBack()" style="display:inline-flex;align-items:center;gap:5px">${_ico('arrowLeft', 12, '#f4d64b')} Kembali</button>`;
  }

  function renderLockedPreviewHtml(featId, opts) {
    const feat = getFeatureSpec(featId);
    const s = ensureState();
    const pct = feat ? Math.round((feat.progress(s) || 0) * 100) : 0;
    const fromRoute = Boolean(opts && opts.fromRoute);
    const inCompass = typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen() &&
      MainMenu.isInlineViewOpen && MainMenu.isInlineViewOpen();
    const backHtml = getBackButtonHtml();
    const routeBtnHtml = fromRoute
      ? ''
      : `<button class="wood" onclick="ProgressionSystem.openRouteMap()">Lihat Jalur Progresi</button>`;
    if (inCompass) {
      return `<div class="card compass-themed-panel" style="max-width:520px;margin:0 auto;padding:14px;background:rgba(16,22,28,0.94);border:1.5px solid rgba(154,168,180,0.45);border-radius:6px;text-align:center">
        <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:8px">
          ${_ico('lock', 20, '#b0bec5')}
          <b style="font-size:15px;color:#e0e8ee">${feat ? feat.name : 'Fitur Terkunci'}</b>
        </div>
        <div style="font-size:12px;color:#ffd84a;margin-bottom:8px">Syarat Buka: <b>${feat ? feat.reqText : '-'}</b></div>
        <div style="width:100%;height:7px;background:rgba(255,255,255,0.08);border-radius:4px;overflow:hidden;margin:8px 0">
          <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#1fd0c4,#ffd84a)"></div>
        </div>
        <div style="font-size:11px;color:#9eb4b8;margin-bottom:12px">Progres: ${pct}%</div>
        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
          ${backHtml}
          ${routeBtnHtml}
          <button class="wood" onclick="cl()">Tutup</button>
        </div>
      </div>`;
    }
    return `<div class="card" style="max-width:520px;margin:0 auto;padding:14px;background:#f6ead0;border:2px solid #8b5e3c;border-radius:0;text-align:center;color:#2a180c">
      <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:8px">
        ${_ico('lock', 20, '#5c2f10')}
        <b style="font-size:15px;color:#2a180c">${feat ? feat.name : 'Fitur Terkunci'}</b>
      </div>
      <div style="font-size:12px;color:#5c2f10;margin-bottom:8px">Syarat Buka: <b>${feat ? feat.reqText : '-'}</b></div>
      <div style="width:100%;height:8px;background:#d6be93;border:1px solid #8b5e3c;border-radius:0;overflow:hidden;margin:8px 0">
        <div style="width:${pct}%;height:100%;background:#2d633b"></div>
      </div>
      <div style="font-size:11px;color:#634328;margin-bottom:12px">Progres: ${pct}%</div>
      <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
        ${backHtml}
        ${routeBtnHtml}
        <button class="wood" onclick="cl()">Tutup</button>
      </div>
    </div>`;
  }

  function openRouteMap() {
    const s = ensureState();
    const nextM = getNextMilestone();
    const unlockedCount = ROUTE.filter(r => isFeatureUnlocked(r.id)).length;
    const totalPct = Math.round((unlockedCount / ROUTE.length) * 100);

    const rows = ROUTE.map(r => {
      const open = isFeatureUnlocked(r.id);
      const isNext = !open && nextM && nextM.id === r.id;
      const pct = Math.round((r.progress(s) || 0) * 100);
      const cardStyle = open
        ? 'background:rgba(4,16,24,0.92);border:1.5px solid #1fd0c4;'
        : (isNext
            ? 'background:rgba(18,22,20,0.92);border:1.5px solid rgba(244,214,75,0.65);opacity:0.92;'
            : 'background:rgba(24,32,38,0.72);border:1.5px solid rgba(140,152,162,0.32);filter:grayscale(0.75);opacity:0.72;');
      const statusBadge = open
        ? `<span style="font-size:10px;padding:2px 7px;border-radius:3px;background:rgba(31,208,196,0.18);border:1px solid #1fd0c4;color:#1fd0c4;font-weight:700">TERBUKA</span>`
        : (isNext
            ? `<span style="font-size:10px;padding:2px 7px;border-radius:3px;background:rgba(244,214,75,0.16);border:1px solid #f4d64b;color:#f4d64b;font-weight:700">TARGET</span>`
            : `<span style="font-size:10px;padding:2px 7px;border-radius:3px;background:rgba(120,132,142,0.16);border:1px solid rgba(140,152,162,0.45);color:#b0bec5;font-weight:700">TERKUNCI</span>`);
      const actionBtn = open
        ? `<button class="wood" onclick="event.stopPropagation();ProgressionSystem.openFeatureById('${r.id}',{fromRoute:true})" style="font-size:10px;padding:3px 9px">Buka</button>`
        : `<button class="wood" onclick="event.stopPropagation();ProgressionSystem.openFeatureById('${r.id}',{fromRoute:true})" style="font-size:10px;padding:3px 9px;background:rgba(45,54,62,0.7)!important;border-color:rgba(140,152,162,0.4)!important;color:#c2cdd6!important">Syarat</button>`;

      return `<div class="card" onclick="ProgressionSystem.openFeatureById('${r.id}',{fromRoute:true})" style="margin:0;padding:5px 8px;${cardStyle}cursor:pointer;text-align:left;min-width:0">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1">
            <span style="width:22px;height:22px;border-radius:4px;display:grid;place-items:center;background:${open ? 'rgba(31,208,196,0.12)' : 'rgba(130,142,152,0.12)'};border:1px solid ${open ? 'rgba(244,214,75,0.4)' : 'rgba(140,152,162,0.35)'};flex-shrink:0">${_ico(open ? r.icon : 'lock', 13, open ? '#f4d64b' : '#b0bec5')}</span>
            <div style="min-width:0;flex:1">
              <div style="font-size:11px;font-weight:700;color:${open ? '#f5ebc6' : '#cfd8df'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.order}. ${r.name}</div>
              <div style="font-size:9.5px;color:${open ? '#9eb4b8' : (isNext ? '#ffd84a' : '#9aa8b4')};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${open ? r.summary : r.reqText}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
            ${statusBadge}
            ${actionBtn}
          </div>
        </div>
        ${!open ? `<div style="width:100%;height:3px;background:rgba(255,255,255,0.08);border-radius:3px;margin-top:4px;overflow:hidden"><div style="width:${pct}%;height:100%;background:${isNext ? '#f4d64b' : '#8fa0ad'}"></div></div>` : ''}
      </div>`;
    }).join('');

    const u = CONFIG.ui || {};
    const rCols = Math.max(1, Math.round(Number(u.routeCols || 2)));
    const gridColsCss = (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildGridCols)
      ? UILayoutConfig.buildGridCols(rCols) : (rCols === 2 ? '1fr 1fr' : `repeat(${rCols},minmax(0,1fr))`);
    const rGap = Number(u.routeGapPx != null ? u.routeGapPx : 5);
    const panelStyle = (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildPanelStyleAttr)
      ? UILayoutConfig.buildPanelStyleAttr({ scale: u.routeScale, offsetX: u.routeOffsetX, offsetY: u.routeOffsetY }) : '';
    const backRaw = getBackButtonHtml();
    const backHtml = backRaw ? backRaw.replace('<button class="wood"', '<button class="wood" data-ui-el="progression.routeBackBtn"') : '';
    const html = `<div class="ui-fixed-panel compass-themed-panel" data-ui-el="progression.routePanel"${panelStyle ? ` style="${panelStyle}"` : ''}>
      <div style="flex-shrink:0;margin-bottom:5px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
          <h3 class="ui-panel-title" data-ui-el="progression.routeTitle" style="margin:0;display:inline-flex;align-items:center;gap:7px;color:#f4d64b">${_ico('route', 16, '#f4d64b')} Jalur Progresi</h3>
          <span data-ui-el="progression.routeCounter" style="font-size:12px;font-weight:700;color:#1fd0c4;font-family:var(--f-math,'Perfect DOS VGA 437',monospace);font-variant-numeric:tabular-nums">${unlockedCount}/${ROUTE.length} Terbuka</span>
        </div>
        <div data-ui-el="progression.routeProgressBar" style="width:100%;height:4px;background:rgba(255,255,255,0.08);border-radius:3px;overflow:hidden"><div style="width:${totalPct}%;height:100%;background:linear-gradient(90deg,#1fd0c4,#ffd84a)"></div></div>
      </div>
      <div class="ui-fixed-body" style="justify-content:flex-start">
        <div data-ui-el="progression.routeGrid" style="display:grid;grid-template-columns:${gridColsCss};gap:${rGap}px">${rows}</div>
      </div>
      <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="progression.routeCloseBtn" onclick="cl()">Tutup</button></div>
    </div>`;

    if (typeof pn === 'function') pn(html);
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements();
    }
  }

  function openFeatureById(id, opts) {
    const feat = getFeatureSpec(id);
    if (!feat) return;
    const fromRoute = Boolean(opts && opts.fromRoute);
    const inPause = typeof MainMenu !== 'undefined' && MainMenu.isPauseOpen && MainMenu.isPauseOpen();
    const inInline = inPause && MainMenu.isInlineViewOpen && MainMenu.isInlineViewOpen();
    const fieldTab = FIELD_FEATURE_TABS[id] || null;
    const compassTarget = COMPASS_FEATURE_TARGETS[id] || null;
    const unlocked = isFeatureUnlocked(id);

    // Strictly separate UI surfaces for unlocked features:
    // Outside-Compass features never render inside the Compass; Compass features open via Pause Compass in-world.
    if (unlocked && fieldTab) {
      if (inPause && MainMenu.closePauseCompass) MainMenu.closePauseCompass();
      clearBackHandler();
      if (typeof FieldWindow !== 'undefined' && FieldWindow.open) {
        FieldWindow.open(fieldTab);
      } else if (typeof feat.openFn === 'function') {
        feat.openFn();
      }
      return;
    }

    if (unlocked && compassTarget && !inPause && typeof UIDebugger === 'undefined' &&
        typeof MainMenu !== 'undefined' && MainMenu.openPauseToSub && typeof scr !== 'undefined' && scr !== 'title') {
      if (typeof cl === 'function') cl(null, true);
      clearBackHandler();
      MainMenu.openPauseToSub(compassTarget[0], compassTarget[1]);
      return;
    }

    if (fromRoute) {
      if (inInline && MainMenu.pushSubLevel) {
        MainMenu.pushSubLevel({ id: 'route_feat_' + id, title: feat.name, type: 'inline', html: '' });
      } else {
        setBackHandler(() => openRouteMap(), 'Jalur Progresi');
      }
    }
    if (!unlocked) {
      if (typeof pn === 'function') pn(renderLockedPreviewHtml(id, opts));
      return;
    }
    if (typeof feat.openFn === 'function') feat.openFn();
  }

  return {
    CONFIG,
    ROUTE,
    ensureState,
    getFeatureSpec,
    getFeatureIdForMenu,
    isFeatureUnlocked,
    getLockedReason,
    getNextMilestone,
    checkUnlocks,
    flushSpotlights,
    showBottomRightUnlockToast,
    showForcedSpotlight,
    acceptAndOpenSpotlight,
    dismissSpotlightOnly,
    pauseActiveSpotlight,
    triggerUnlockShowcase,
    resetAllUnlocks,
    getBadgeBreakdown,
    refreshHudBadge,
    setBackHandler,
    clearBackHandler,
    goBack,
    getBackButtonHtml,
    renderLockedPreviewHtml,
    openRouteMap,
    openFeatureById,
    isSpotlightActive: () => Boolean(activeSpotlightFeat),
    isSpotlightOpen: () => Boolean(activeSpotlightFeat),
    clearPendingSpotlights: () => { pendingSpotlights.length = 0; },
    getPendingCount: () => pendingSpotlights.length
  };
})();

if (typeof window !== 'undefined') window.ProgressionSystem = ProgressionSystem;
if (typeof globalThis !== 'undefined') globalThis.ProgressionSystem = ProgressionSystem;
if (typeof module !== 'undefined' && module.exports) module.exports = ProgressionSystem;
