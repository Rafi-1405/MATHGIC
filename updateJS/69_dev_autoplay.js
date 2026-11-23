// updateJS/69_dev_autoplay.js
// Expanded Dev Mode Auto-Play Showcase & Inspector for Cutscenes and New Gameplay Systems

const DevAutoPlay = (() => {
  const CONFIG = {
    defaultStepMs: 3600,
    cutsceneStepMs: 3200,
    walkSpeedPx: 1.0
  };

  let running = false;
  let paused = false;
  let activeTitle = '';
  let steps = [];
  let stepIdx = -1;
  let timerId = null;
  let animTickId = null;

  function _clearTimers() {
    if (timerId) { clearTimeout(timerId); timerId = null; }
    if (animTickId) { clearInterval(animTickId); animTickId = null; }
  }

  function ensureBar() {
    if (typeof document === 'undefined') return null;
    let bar = document.getElementById('dev-autoplay-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'dev-autoplay-bar';
      const st = document.getElementById('st') || document.body;
      if (st && st.appendChild) st.appendChild(bar);
    }
    return bar;
  }

  function renderBar() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('dev-autoplay-bar') || (running ? ensureBar() : null);
    if (!bar) return;
    if (!running) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    const curStep = steps[stepIdx] || { title: 'Memuat...', desc: '' };
    const total = steps.length || 1;
    bar.style.display = 'flex';
    bar.innerHTML = `
      <div class="dap-info">
        <span class="dap-tag">AUTO-PLAY · ${activeTitle} (${stepIdx + 1}/${total})</span>
        <b class="dap-title">${curStep.title}</b>
        <small class="dap-desc">${curStep.desc || ''}</small>
      </div>
      <div class="dap-btns">
        <button type="button" onclick="DevAutoPlay.togglePause()">${paused ? 'Lanjut' : 'Jeda'}</button>
        <button type="button" onclick="DevAutoPlay.nextStep()">Lompat</button>
        <button type="button" class="dap-stop" onclick="DevAutoPlay.stop()">Stop</button>
      </div>
    `;
  }

  function scheduleNext(ms) {
    _clearTimers();
    if (!running || paused) return;
    timerId = setTimeout(() => {
      if (running && !paused) nextStep();
    }, ms || CONFIG.defaultStepMs);
  }

  function runSequence(title, seqList) {
    stop(true);
    if (!Array.isArray(seqList) || !seqList.length) return false;
    running = true;
    paused = false;
    activeTitle = title;
    steps = seqList;
    stepIdx = -1;
    ensureBar();
    nextStep();
    return true;
  }

  function nextStep() {
    _clearTimers();
    if (!running) return false;
    stepIdx++;
    if (stepIdx >= steps.length) {
      const doneTitle = activeTitle;
      stop();
      if (typeof toast === 'function') toast(`Auto-Play "${doneTitle}" selesai!`);
      return false;
    }
    const st = steps[stepIdx];
    renderBar();
    try {
      if (st && typeof st.run === 'function') st.run();
    } catch (e) {
      if (typeof console !== 'undefined' && console.warn) console.warn('DevAutoPlay step err:', e);
    }
    if (running && !paused) {
      scheduleNext((st && st.ms) || CONFIG.defaultStepMs);
    }
    return true;
  }

  function togglePause() {
    if (!running) return false;
    paused = !paused;
    renderBar();
    if (!paused) {
      const st = steps[stepIdx];
      scheduleNext((st && st.ms) || 2200);
    } else {
      _clearTimers();
    }
    return paused;
  }

  function stop(silent) {
    _clearTimers();
    running = false;
    paused = false;
    steps = [];
    stepIdx = -1;
    if (typeof K !== 'undefined') { K.l = 0; K.r = 0; K.u = 0; K.d = 0; }
    if (!silent && typeof Cutscenes !== 'undefined' && Cutscenes.isActive && Cutscenes.isActive() && Cutscenes.skip) {
      try { Cutscenes.skip(); } catch (_e) {}
    }
    renderBar();
    if (typeof devr === 'function' && !silent) devr();
  }

  function prepWorldClean() {
    if (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.dismissSpotlightOnly) {
      ProgressionSystem.dismissSpotlightOnly();
    }
    if (typeof MainMenu !== 'undefined' && MainMenu.closePauseCompass) {
      MainMenu.closePauseCompass();
    }
    if (typeof Cutscenes !== 'undefined' && Cutscenes.isActive && Cutscenes.isActive() && Cutscenes.skip) {
      try { Cutscenes.skip(); } catch (_e) {}
    }
    if (typeof cl === 'function') cl(null, true);
    if (typeof S !== 'undefined' && S && S.c && S.c[0]) S.c[0].seen = 1;
    if (typeof enter === 'function') enter(0);
  }

  function buildFullTourSteps() {
    return [
      {
        title: '1. Maskot Theta & HUD M-Coin',
        desc: 'Theta melayang mengikuti Arjuna di Overworld; HUD menampilkan M-Coin terpisah dari Energi Pohon.',
        ms: 3600,
        run() {
          prepWorldClean();
          if (typeof MCoinWardrobe !== 'undefined') MCoinWardrobe.awardMCoin(12, 'dev_tour');
          if (typeof ThetaCompanion !== 'undefined') ThetaCompanion.setEmote('theta', 3.5);
          if (typeof K !== 'undefined') K.r = 1;
          animTickId = setInterval(() => {
            if (typeof EX !== 'undefined' && EX && EX.x > 20 && typeof K !== 'undefined') {
              K.r = 0; K.u = 1;
            }
          }, 200);
        }
      },
      {
        title: '2. Panduan Resmi Theta (M-Coin vs Energi Pohon)',
        desc: 'Theta menjelaskan nilai M-Coin (1 / 2 / 5) dan perbedaan Energi Pohon Yggdrasil.',
        ms: 3800,
        run() {
          if (typeof K !== 'undefined') { K.l = 0; K.r = 0; K.u = 0; K.d = 0; }
          if (typeof ThetaCompanion !== 'undefined') ThetaCompanion.openGuide('mcoin');
        }
      },
      {
        title: '3. Combat Monster M-Coin (1 / 2 / 5)',
        desc: 'Lihat badge +1 (Kurcaci/Siluman), +2 (Penyihir), +5 (Golem) dan efek jatuh M-Coin saat dikalahkan!',
        ms: 4800,
        run() {
          if (typeof cl === 'function') cl(null, true);
          if (typeof go === 'function') go(0);
          if (typeof DG !== 'undefined' && DG && typeof spawnEn === 'function') {
            DG.en = [];
            const types = ['G', 'F', 'C', 'B'];
            types.forEach((ty, i) => {
              const e = spawnEn(DG, ty, DG.x + 0.8 + i * 0.25, DG.y + 0.2);
              e.eng = 1;
              e.hp = 1;
              e.mx = 1;
              e.at = DG.tm + 30;
            });
            DG.sel = DG.en[0].id;
            if (typeof cardsR === 'function') cardsR();
            if (typeof ansR === 'function') ansR();

            let killCursor = 0;
            animTickId = setInterval(() => {
              if (!DG || killCursor >= 4 || !DG.en.length) {
                clearInterval(animTickId); animTickId = null;
                return;
              }
              const target = DG.en[0];
              if (target && typeof fin === 'function') {
                DG.sel = target.id;
                fin(target, true, String(target.pr.ans || '1'), 0);
                killCursor++;
              }
            }, 950);
          }
        }
      },
      {
        title: '4. Tier-1 Feature Unlock (Banner Kanan-Bawah + Spotlight)',
        desc: 'Membuka fitur terkunci memunculkan achievement kanan-bawah & memaksa pemain melihat fitur!',
        ms: 4200,
        run() {
          prepWorldClean();
          if (typeof S !== 'undefined' && S && S.unlocks) {
            delete S.unlocks.wardrobe;
            delete S.unlocksSeen.wardrobe;
          }
          if (typeof ProgressionSystem !== 'undefined') {
            ProgressionSystem.triggerUnlockShowcase('wardrobe');
          }
        }
      },
      {
        title: '5. Lemari Arjuna: Beli & Pakai Kostum M-Coin',
        desc: 'Masuk ke Butik Lemari Arjuna, beli Fascinator & Gaun Merak, lalu aktifkan Set Sinergi.',
        ms: 4400,
        run() {
          if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.acceptAndOpenSpotlight();
          if (typeof MCoinWardrobe !== 'undefined') {
            MCoinWardrobe.awardMCoin(45, 'dev_wardrobe');
            MCoinWardrobe.openWardrobe('all');
            setTimeout(() => {
              if (!running) return;
              MCoinWardrobe.buyCosmetic('hat', 'fascinator');
              MCoinWardrobe.buyCosmetic('cos', 'peacock');
              MCoinWardrobe.openWardrobe('all');
            }, 1300);
          }
        }
      },
      {
        title: '6. Tier-2 Silent Notification Badge (HUD Kompas)',
        desc: 'Hadiah Harian, Misi Siap, & Prestasi Biasa menyalakan angka badge di Kompas HUD tanpa interupsi!',
        ms: 3800,
        run() {
          prepWorldClean();
          triggerTier2DemoState();
          if (typeof ThetaCompanion !== 'undefined') ThetaCompanion.setEmote('!', 3.2);
        }
      },
      {
        title: '7. Pause Kompas + Hadiah Harian & Daftar Prestasi',
        desc: 'Indikator terbaca di Kompas, lalu melihat Misi/Hadiah Harian & Daftar Prestasi yang sudah dijelaskan.',
        ms: 4200,
        run() {
          if (typeof MainMenu !== 'undefined' && MainMenu.openPauseCompass) {
            MainMenu.openPauseCompass();
            setTimeout(() => {
              if (!running) return;
              MainMenu.closePauseCompass();
              if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openDailyQuests();
            }, 1600);
          } else if (typeof openAchievements === 'function') {
            openAchievements();
          }
        }
      },
      {
        title: '8. Balai Relik (M-Coin) & Jalur Progresi',
        desc: 'Melihat Toko Relik dengan M-Coin lalu memeriksa Jalur Progresi 8 Fitur.',
        ms: 4000,
        run() {
          if (typeof InfiniteProgression !== 'undefined') InfiniteProgression.openShop('shop');
          setTimeout(() => {
            if (!running) return;
            if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.openRouteMap();
          }, 1900);
        }
      },
      {
        title: '9. Auto-Play Cutscene Intro (Skena & Interaksi Otomatis)',
        desc: 'Memutar cutscene pembuka dengan penyelesaian interaksi & pergantian adegan otomatis.',
        ms: 6800,
        run() {
          if (typeof cl === 'function') cl(null, true);
          if (typeof Cutscenes !== 'undefined' && Cutscenes.play) {
            Cutscenes.play('intro', () => {
              if (typeof enter === 'function') enter(0);
            });
            animTickId = setInterval(() => {
              if (!Cutscenes.isActive()) { clearInterval(animTickId); animTickId = null; return; }
              const st = Cutscenes._state ? Cutscenes._state() : null;
              if (st && st.interType && !st.done) {
                Cutscenes.completeInter();
              } else {
                Cutscenes.next();
              }
            }, 2200);
          }
        }
      }
    ];
  }

  function triggerTier2DemoState() {
    if (typeof S === 'undefined' || !S) return;
    if (typeof MCoinWardrobe !== 'undefined') MCoinWardrobe.ensureState(S);
    if (typeof ProgressionSystem !== 'undefined') ProgressionSystem.ensureState(S);
    S.unlocks.daily_quests = Date.now();
    S.unlocks.achievements = Date.now();
    if (S.dailyReward) S.dailyReward.lastClaimDay = '';
    if (!S.ach) S.ach = {};
    S.ach.ach_a1 = Date.now();
    if (S.achClaimed) delete S.achClaimed.ach_a1;
    if (typeof InfiniteProgression !== 'undefined' && InfiniteProgression.getDailyQuests) {
      const qs = InfiniteProgression.getDailyQuests();
      if (qs[0]) {
        if (!S.bartle) S.bartle = {};
        if (!S.bartle.questProgress) S.bartle.questProgress = {};
        if (S.bartle.questsDone) delete S.bartle.questsDone[qs[0].id];
        S.bartle.questProgress[qs[0].id] = qs[0].target;
      }
    }
    if (typeof save === 'function') save();
    if (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.refreshHudBadge) {
      ProgressionSystem.refreshHudBadge();
    }
    if (typeof toast === 'function') toast('Tier-2 Aktif: Cek angka notifikasi di ikon Kompas HUD!');
  }

  function startFullTour() {
    return runSequence('Tur Lengkap Fitur Baru', buildFullTourSteps());
  }

  function demoCombatMCoin() {
    return runSequence('Combat M-Coin 1/2/5', [buildFullTourSteps()[2]]);
  }

  function demoTier1Unlock(featId) {
    return runSequence('Tier-1 Unlock & Spotlight', [{
      title: 'Tier-1 Unlock Showcase',
      desc: 'Menampilkan Banner Prestasi Kanan-Bawah + Paksa Spotlight Theta.',
      ms: 4500,
      run() {
        prepWorldClean();
        if (typeof ProgressionSystem !== 'undefined') {
          ProgressionSystem.triggerUnlockShowcase(featId || 'wardrobe');
        }
      }
    }]);
  }

  function demoTier2Badge() {
    return runSequence('Tier-2 Silent Badge', [buildFullTourSteps()[5]]);
  }

  function demoWardrobeShowcase() {
    return runSequence('Wardrobe Showcase', [buildFullTourSteps()[4]]);
  }

  function demoThetaWalk() {
    return runSequence('Theta Overworld Follow', [buildFullTourSteps()[0]]);
  }

  function startCutsceneTour(modeOrAct) {
    if (typeof Cutscenes === 'undefined' || !Cutscenes.play) {
      if (typeof toast === 'function') toast('Cutscenes tidak tersedia.');
      return false;
    }
    const label = typeof modeOrAct === 'number' ? `Babak ${modeOrAct + 1}` : String(modeOrAct || 'intro').toUpperCase();
    return runSequence(`Cutscene ${label}`, [{
      title: `Memutar Cutscene (${label})`,
      desc: 'Interaksi dan transisi adegan berjalan otomatis untuk inspeksi.',
      ms: 14000,
      run() {
        if (typeof cl === 'function') cl(null, true);
        if (typeof modeOrAct === 'number') {
          Cutscenes.play('intro', () => { if (typeof enter === 'function') enter(0); });
          setTimeout(() => {
            if (Cutscenes.isActive()) Cutscenes.jumpTo(modeOrAct, 0);
          }, 80);
        } else {
          Cutscenes.play(modeOrAct === 'ending' ? 'ending' : 'intro', () => {
            if (typeof enter === 'function') enter(0);
          });
        }
        animTickId = setInterval(() => {
          if (!Cutscenes.isActive()) {
            clearInterval(animTickId); animTickId = null;
            return;
          }
          const st = Cutscenes._state ? Cutscenes._state() : null;
          if (st && st.interType && !st.done) {
            Cutscenes.completeInter();
          } else {
            Cutscenes.next();
          }
        }, CONFIG.cutsceneStepMs);
      }
    }]);
  }

  return {
    CONFIG,
    startFullTour,
    demoCombatMCoin,
    demoTier1Unlock,
    demoTier2Badge,
    demoWardrobeShowcase,
    demoThetaWalk,
    startCutsceneTour,
    triggerTier2DemoState,
    nextStep,
    togglePause,
    stop,
    isRunning: () => running,
    isPaused: () => paused,
    getState: () => ({ running, paused, activeTitle, stepIdx, totalSteps: steps.length })
  };
})();

if (typeof window !== 'undefined') window.DevAutoPlay = DevAutoPlay;
if (typeof globalThis !== 'undefined') globalThis.DevAutoPlay = DevAutoPlay;
if (typeof module !== 'undefined' && module.exports) module.exports = DevAutoPlay;
