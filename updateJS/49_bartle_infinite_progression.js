/**
 * updateJS/49_bartle_infinite_progression.js
 * Infinite Progression Master Module coordinating Bartle Taxonomy systems:
 * - Flags & Preset enforcement (getFlag)
 * - Achiever: Daily Quests, 7-Day Streaks with Grace Days, Pillar Affinity, Star Mastery, Relic Shop
 * - Explorer: Shrines, Riddle Chests, Tool Archetypes
 * - Killer: Kill Streaks from Correct Solves, Boss Fatality FX, Rematch
 * - Socializer: 8 Labeled Ghost Rivals, 10 Earnable Titles, Canvas Share Card (No PID)
 * - Responsive Grid Rule: 2 columns on desktop, 1 on narrow (<480px), no orphan cards.
 */

const InfiniteProgression = (() => {
  const CONFIG = {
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
    ELEMENTS: null
  };
  const _mkEl = (kind, ov) => (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.makeElementDefaults)
    ? UILayoutConfig.makeElementDefaults(kind, ov)
    : Object.assign({ anchor: 'center', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, zIndex: 0 }, ov || {});

  CONFIG.ELEMENTS = {
    shop: {
      panel: _mkEl('box'),
      title: _mkEl('text', { anchor: 'top-center' }),
      mcoinBadge: _mkEl('badge'),
      shardBadge: _mkEl('badge'),
      tabBar: _mkEl('box'),
      catalogGrid: _mkEl('box'),
      slotGrid: _mkEl('box'),
      bagGrid: _mkEl('box'),
      skillGrid: _mkEl('box'),
      pager: _mkEl('box', { anchor: 'bottom-center' }),
      resetSkillBtn: _mkEl('button', { anchor: 'bottom-left' }),
      backBtn: _mkEl('button', { anchor: 'bottom-center' }),
      closeBtn: _mkEl('button', { anchor: 'bottom-right' })
    },
    socialHub: {
      panel: _mkEl('box'),
      title: _mkEl('text', { anchor: 'top-center' }),
      tabBar: _mkEl('box'),
      titlesGrid: _mkEl('box'),
      leaderboardGrid: _mkEl('box'),
      hallComposer: _mkEl('box'),
      hallFeed: _mkEl('box'),
      pager: _mkEl('box', { anchor: 'bottom-center' }),
      shareCardBtn: _mkEl('button', { anchor: 'bottom-left' }),
      backBtn: _mkEl('button', { anchor: 'bottom-center' }),
      closeBtn: _mkEl('button', { anchor: 'bottom-right' })
    },
    dailyQuests: {
      panel: _mkEl('box'),
      title: _mkEl('text', { anchor: 'top-center' }),
      streakBox: _mkEl('box'),
      streakDays: _mkEl('box'),
      questsGrid: _mkEl('box'),
      backBtn: _mkEl('button', { anchor: 'bottom-left' }),
      closeBtn: _mkEl('button', { anchor: 'bottom-right' })
    },
    pillarHub: {
      panel: _mkEl('box'),
      title: _mkEl('text', { anchor: 'top-center' }),
      tabBar: _mkEl('box'),
      affinityGrid: _mkEl('box'),
      bonusCard: _mkEl('box'),
      archetypesGrid: _mkEl('box'),
      backBtn: _mkEl('button', { anchor: 'bottom-left' }),
      closeBtn: _mkEl('button', { anchor: 'bottom-right' })
    },
    rematch: {
      panel: _mkEl('box'),
      title: _mkEl('text', { anchor: 'top-center' }),
      subtitle: _mkEl('text'),
      modifiersRow: _mkEl('box'),
      guardiansGrid: _mkEl('box'),
      backBtn: _mkEl('button', { anchor: 'bottom-left' }),
      closeBtn: _mkEl('button', { anchor: 'bottom-right' })
    }
  };

  if (typeof UILayoutConfig !== 'undefined') {
    if (UILayoutConfig.syncTo) {
      ['shop', 'dailyQuests', 'pillarHub', 'socialHub', 'rematch'].forEach(sec => UILayoutConfig.syncTo(sec, CONFIG[sec]));
    }
    if (UILayoutConfig.registerModuleElements) {
      UILayoutConfig.registerModuleElements('shop', CONFIG.ELEMENTS.shop, [
        { id: 'panel', label: 'Shop Panel Frame', scenes: ['shop', 'bag', 'skills', 'pause_relic_shop'], kind: 'box' },
        { id: 'title', label: 'Toko Relik Title', scenes: ['shop', 'bag', 'skills', 'pause_relic_shop'], kind: 'text' },
        { id: 'mcoinBadge', label: 'M-Coin Currency Badge', scenes: ['shop', 'bag', 'skills', 'pause_relic_shop'], kind: 'badge' },
        { id: 'shardBadge', label: 'Serpihan Shard Badge', scenes: ['shop', 'bag', 'skills', 'pause_relic_shop'], kind: 'badge' },
        { id: 'tabBar', label: 'Shop Category Tabs', scenes: ['shop', 'bag', 'skills', 'pause_relic_shop'], kind: 'box' },
        { id: 'catalogGrid', label: 'Relic Catalog Grid', scenes: ['shop', 'pause_relic_shop'], kind: 'box' },
        { id: 'slotGrid', label: 'Equipment Slots Row', scenes: ['bag'], kind: 'box' },
        { id: 'bagGrid', label: 'Owned Bag Items Grid', scenes: ['bag'], kind: 'box' },
        { id: 'skillGrid', label: 'Passive Skill Branches', scenes: ['skills'], kind: 'box' },
        { id: 'pager', label: 'Shop Footer Pager', scenes: ['shop', 'bag', 'pause_relic_shop'], kind: 'box' },
        { id: 'resetSkillBtn', label: 'Reset Keahlian Button', scenes: ['skills'], kind: 'button' },
        { id: 'backBtn', label: 'Footer Kembali Button', scenes: ['shop', 'bag', 'skills', 'pause_relic_shop'], kind: 'button' },
        { id: 'closeBtn', label: 'Footer Tutup Button', scenes: ['shop', 'bag', 'skills', 'pause_relic_shop'], kind: 'button' }
      ], { label: 'Shop & Skill Tree', pasteFile: 'updateJS/49_bartle_infinite_progression.js', pasteObject: 'CONFIG.ELEMENTS.shop', groupKey: 'shop' });

      UILayoutConfig.registerModuleElements('socialHub', CONFIG.ELEMENTS.socialHub, [
        { id: 'panel', label: 'Social Hub Panel Frame', scenes: ['titles', 'leaderboard', 'hall', 'standalone_board', 'social', 'pause_journal_social'], kind: 'box' },
        { id: 'title', label: 'Social Hub Title', scenes: ['titles', 'leaderboard', 'hall', 'standalone_board', 'social', 'pause_journal_social'], kind: 'text' },
        { id: 'tabBar', label: 'Social Category Tabs', scenes: ['titles', 'leaderboard', 'hall', 'social', 'pause_journal_social'], kind: 'box' },
        { id: 'titlesGrid', label: 'Gelar Kehormatan Grid', scenes: ['titles', 'pause_journal_social'], kind: 'box' },
        { id: 'leaderboardGrid', label: 'Scholar Leaderboard Grid', scenes: ['leaderboard', 'standalone_board', 'social'], kind: 'box' },
        { id: 'hallComposer', label: 'Reflection Composer Bar', scenes: ['hall'], kind: 'box' },
        { id: 'hallFeed', label: 'Clan Hall Feed List', scenes: ['hall'], kind: 'box' },
        { id: 'pager', label: 'Hall Footer Pager', scenes: ['hall'], kind: 'box' },
        { id: 'shareCardBtn', label: 'Unduh Kartu Prestasi Button', scenes: ['leaderboard', 'standalone_board', 'social'], kind: 'button' },
        { id: 'backBtn', label: 'Footer Kembali Button', scenes: ['titles', 'leaderboard', 'hall', 'standalone_board', 'social', 'pause_journal_social'], kind: 'button' },
        { id: 'closeBtn', label: 'Footer Tutup Button', scenes: ['titles', 'leaderboard', 'hall', 'standalone_board', 'social', 'pause_journal_social'], kind: 'button' }
      ], { label: 'Social Hub', pasteFile: 'updateJS/49_bartle_infinite_progression.js', pasteObject: 'CONFIG.ELEMENTS.socialHub', groupKey: 'socialHub' });

      UILayoutConfig.registerModuleElements('dailyQuests', CONFIG.ELEMENTS.dailyQuests, [
        { id: 'panel', label: 'Daily Quests Panel', scenes: ['daily_quests'], kind: 'box' },
        { id: 'title', label: 'Misi Harian Title', scenes: ['daily_quests'], kind: 'text' },
        { id: 'streakBox', label: 'Streak Bonus Plaque', scenes: ['daily_quests'], kind: 'box' },
        { id: 'streakDays', label: '7-Day Streak Pills', scenes: ['daily_quests'], kind: 'box' },
        { id: 'questsGrid', label: 'Daily Quests 3-Col Grid', scenes: ['daily_quests'], kind: 'box' },
        { id: 'backBtn', label: 'Footer Kembali Button', scenes: ['daily_quests'], kind: 'button' },
        { id: 'closeBtn', label: 'Footer Tutup Button', scenes: ['daily_quests'], kind: 'button' }
      ], { label: 'Daily Quests', pasteFile: 'updateJS/49_bartle_infinite_progression.js', pasteObject: 'CONFIG.ELEMENTS.dailyQuests', groupKey: 'dailyQuests' });

      UILayoutConfig.registerModuleElements('pillarHub', CONFIG.ELEMENTS.pillarHub, [
        { id: 'panel', label: 'Pillar & Profesi Panel', scenes: ['pillar_affinity', 'pillar_archetypes'], kind: 'box' },
        { id: 'title', label: 'Pillar Hub Title', scenes: ['pillar_affinity', 'pillar_archetypes'], kind: 'text' },
        { id: 'tabBar', label: 'Affinity / Archetype Tabs', scenes: ['pillar_affinity', 'pillar_archetypes'], kind: 'box' },
        { id: 'affinityGrid', label: '5 Pillar Affinity Cards', scenes: ['pillar_affinity'], kind: 'box' },
        { id: 'bonusCard', label: 'Passive Relic Bonus Card', scenes: ['pillar_affinity'], kind: 'box' },
        { id: 'archetypesGrid', label: 'Bartle Archetypes Grid', scenes: ['pillar_archetypes'], kind: 'box' },
        { id: 'backBtn', label: 'Footer Kembali Button', scenes: ['pillar_affinity', 'pillar_archetypes'], kind: 'button' },
        { id: 'closeBtn', label: 'Footer Tutup Button', scenes: ['pillar_affinity', 'pillar_archetypes'], kind: 'button' }
      ], { label: 'Pillar Hub', pasteFile: 'updateJS/49_bartle_infinite_progression.js', pasteObject: 'CONFIG.ELEMENTS.pillarHub', groupKey: 'pillarHub' });

      UILayoutConfig.registerModuleElements('rematch', CONFIG.ELEMENTS.rematch, [
        { id: 'panel', label: 'Rematch Arena Panel', scenes: ['rematch', 'pause_relic_shop'], kind: 'box' },
        { id: 'title', label: 'Arena Rematch Title', scenes: ['rematch', 'pause_relic_shop'], kind: 'text' },
        { id: 'subtitle', label: 'M-Coin Bonus Caption', scenes: ['rematch', 'pause_relic_shop'], kind: 'text' },
        { id: 'modifiersRow', label: 'Exam Modifiers Checkboxes', scenes: ['rematch', 'pause_relic_shop'], kind: 'box' },
        { id: 'guardiansGrid', label: 'Guardians Challenge Grid', scenes: ['rematch', 'pause_relic_shop'], kind: 'box' },
        { id: 'backBtn', label: 'Footer Kembali Button', scenes: ['rematch', 'pause_relic_shop'], kind: 'button' },
        { id: 'closeBtn', label: 'Footer Tutup Button', scenes: ['rematch', 'pause_relic_shop'], kind: 'button' }
      ], { label: 'Boss Rematch', pasteFile: 'updateJS/49_bartle_infinite_progression.js', pasteObject: 'CONFIG.ELEMENTS.rematch', groupKey: 'rematch' });
    }
  }
  const _pnShow = (html) => {
    if (typeof pn === 'function') pn(html);
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements();
    }
  };
  const _tagBackBtn = (html, mod) => html
    ? html.replace('<button class="wood"', `<button class="wood" data-ui-el="${mod}.backBtn"`) : '';
  const _gridCols = (n) => (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildGridCols)
    ? UILayoutConfig.buildGridCols(n)
    : (Number(n) === 2 ? '1fr 1fr' : (Number(n) === 3 ? '1fr 1fr 1fr' : `repeat(${Math.max(1, Math.round(n || 1))},minmax(0,1fr))`));
  const _panelStyle = (sec) => (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildPanelStyleAttr)
    ? UILayoutConfig.buildPanelStyleAttr(CONFIG[sec]) : '';

  const _ic = (name, size, col) => (typeof ico === 'function' ? ico(name, size || 14, col || 'currentColor') : '');
  const RUIN_CARD = 'background:rgba(4,16,24,0.88);border:1px solid rgba(244,214,75,0.34);border-radius:6px;color:#e9dfc7;';
  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('style-bartle-infinite')) return;
    const style = document.createElement('style');
    style.id = 'style-bartle-infinite';
    style.textContent = `
      .bartle-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .bartle-grid-3 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 8px;
      }
      @media (max-width: 480px) {
        .bartle-grid-2,
        div[style*="grid-template-columns: 1fr 1fr"],
        div[style*="grid-template-columns:1fr 1fr"] {
          grid-template-columns: 1fr !important;
        }
        .bartle-grid-3,
        div[style*="grid-template-columns: 1fr 1fr 1fr"],
        div[style*="grid-template-columns:1fr 1fr 1fr"] {
          grid-template-columns: 1fr !important;
        }
      }
    `;
    if (document.head) document.head.appendChild(style);
  }

  function ensureState() {
    injectStyles();
    if (typeof S === 'undefined' || !S) return null;
    if (typeof migrateBartleSave === 'function') {
      migrateBartleSave(S);
    }
    if (!S.prog) S.prog = {};
    if (!S.bartle) S.bartle = {};
    return S.bartle;
  }

  // ------------------- ACHIEVER: DAILY QUESTS & STREAK -------------------
  function getDailyQuests(mockDate, mockPid) {
    if (typeof getFlag === 'function' && !getFlag('dailyQuests')) return [];
    if (typeof QuestsEngine !== 'undefined' && QuestsEngine.getDailyQuests) {
      return QuestsEngine.getDailyQuests(mockDate, mockPid);
    }
    return [];
  }

  function getQuestProgress(q) {
    if (!q || typeof S === 'undefined' || !S || !S.bartle || !S.bartle.questProgress) return 0;
    return Math.max(0, Number(S.bartle.questProgress[q.id]) || 0);
  }

  function recordQuestProgress(eventType, payload = {}) {
    if (typeof getFlag === 'function' && !getFlag('dailyQuests')) return;
    const b = ensureState();
    if (!b) return;
    if (!b.questProgress || typeof b.questProgress !== 'object') b.questProgress = {};
    const quests = getDailyQuests();
    let changed = false;
    quests.forEach(q => {
      if (b.questsDone && b.questsDone[q.id]) return;
      const curProg = Math.max(0, Number(b.questProgress[q.id]) || 0);
      if (curProg >= q.target) return;
      let inc = 0;
      if (eventType === 'answer_correct') {
        if (q.type === 'correct') inc = 1;
        else if (q.type === 'nohint' && !payload.hintUsed) inc = 1;
      } else if (eventType === 'dungeon_clear') {
        if (q.type === 'clear' && payload.continent === q.continent && payload.tier === q.tier) {
          inc = 1;
        }
      }
      if (inc > 0) {
        b.questProgress[q.id] = Math.min(q.target, curProg + inc);
        changed = true;
      }
    });
    if (changed && typeof save === 'function') save();
    if (changed && typeof ProgressionSystem !== 'undefined' && ProgressionSystem.refreshHudBadge) {
      ProgressionSystem.refreshHudBadge();
    }
  }

  function completeDailyQuest(idx) {
    if (typeof getFlag === 'function' && !getFlag('dailyQuests')) return false;
    const quests = getDailyQuests();
    const q = quests[idx];
    if (!q) return false;

    if (typeof S !== 'undefined' && S) {
      if (!S.bartle) S.bartle = {};
      if (!S.bartle.questsDone) S.bartle.questsDone = {};
      if (S.bartle.questsDone[q.id]) return false; // already done

      const progress = getQuestProgress(q);
      if (progress < q.target) {
        if (typeof toast === 'function') toast(`Progres misi belum selesai (${progress}/${q.target})`);
        return false;
      }

      const rewardMult = (typeof EconomyProgression !== 'undefined' && EconomyProgression.getCombatModifiers)
        ? EconomyProgression.getCombatModifiers().questRewardMult
        : 1;
      const finalReward = Math.round(q.reward * rewardMult);
      const mcoinGain = Math.max(1, Math.round((q.mcoinReward || 5) * rewardMult));
      S.bartle.questsDone[q.id] = true;
      S.mat = (S.mat || 0) + finalReward;
      if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.awardMCoin) {
        MCoinWardrobe.awardMCoin(mcoinGain, `daily_quest_${q.id}`);
      } else {
        S.mcoin = (S.mcoin || 0) + mcoinGain;
        S.mcoinTotal = (S.mcoinTotal || 0) + mcoinGain;
      }

      // Update streak
      if (typeof QuestsEngine !== 'undefined' && QuestsEngine.updateStreakOnQuestComplete) {
        QuestsEngine.updateStreakOnQuestComplete();
      }

      if (typeof logEvent === 'function') {
        try {
          logEvent('quest_done', { quest_id: q.id, reward: finalReward, mcoin: mcoinGain });
        } catch(e) {}
      }

      if (typeof toast === 'function') toast(`Misi Selesai: +${mcoinGain} M-Coin & +${finalReward} Serpihan!`);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('correct');
      if (typeof save === 'function') save();
      if (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.refreshHudBadge) {
        ProgressionSystem.refreshHudBadge();
      }
      return true;
    }
    return false;
  }

  function openDailyQuests() {
    if (typeof getFlag === 'function' && !getFlag('dailyQuests')) {
      if (typeof toast === 'function') toast('Fitur Misi Harian nonaktif pada preset ini.');
      return;
    }
    ensureState();
    const quests = getDailyQuests();
    const streak = (S.bartle && S.bartle.streak) ? S.bartle.streak : { days: 1, graceUsed: 0 };
    const mult = (1 + (typeof QuestsEngine !== 'undefined' ? QuestsEngine.getStreakBonusMultiplier(streak.days) : 0)).toFixed(2);
    const mcoinIco = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG) ? MathgicIcons.getMCoinSVG(13) : _ic('mcoin', 13, '#ffd84a');
    const dailyLoginStrip = (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.getDailyRewardStripHtml)
      ? MCoinWardrobe.getDailyRewardStripHtml() : '';

    const dqCfg = CONFIG.dailyQuests;
    const dqPad = Number(dqCfg.cardPaddingPx != null ? dqCfg.cardPaddingPx : 7);
    const dqGap = Number(dqCfg.gridGapPx != null ? dqCfg.gridGapPx : 6);
    const dqStyle = _panelStyle('dailyQuests');

    const questCards = quests.map(q => {
      const isDone = !!(S.bartle && S.bartle.questsDone && S.bartle.questsDone[q.id]);
      const progress = Math.min(q.target, getQuestProgress(q));
      const isReady = !isDone && progress >= q.target;
      const pct = Math.round((progress / Math.max(1, q.target)) * 100);
      const qMC = q.mcoinReward || 5;
      return `
        <div class="card" style="margin:0;padding:${dqPad}px ${dqPad + 2}px;${RUIN_CARD}border-color:${isDone ? '#1fd0c4' : (isReady ? '#f4d64b' : 'rgba(244,214,75,0.3)')};display:flex;flex-direction:column;justify-content:space-between;text-align:left">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;gap:4px">
              <span style="font-size:10px;font-weight:700;color:#b99d38;text-transform:uppercase">${_ic('scroll',11,'#f4d64b')} Misi #${q.index + 1}</span>
              <span style="font-size:9.5px;padding:1px 5px;border-radius:3px;background:${isDone ? 'rgba(31,208,196,0.22)' : (isReady ? 'rgba(244,214,75,0.22)' : 'rgba(255,255,255,0.08)')};border:1px solid ${isDone ? '#1fd0c4' : '#f4d64b'};color:${isDone ? '#1fd0c4' : '#f4d64b'};font-weight:bold">${isDone ? 'SELESAI' : `${progress}/${q.target}`}</span>
            </div>
            <div style="font-size:11px;font-weight:bold;color:#f5ebc6;line-height:1.3">${q.desc}</div>
            <div style="width:100%;height:4px;background:rgba(255,255,255,0.08);border-radius:3px;margin-top:5px;overflow:hidden">
              <div style="width:${isDone ? 100 : pct}%;height:100%;background:${isDone ? '#1fd0c4' : '#f4d64b'};border-radius:3px"></div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;padding-top:5px;border-top:1px dashed rgba(244,214,75,0.22);gap:4px">
            <span style="font-size:10px;color:#ffd84a;font-weight:bold;display:inline-flex;align-items:center;gap:3px">${mcoinIco} +${qMC}M <small style="color:#1fd0c4">(+${q.reward})</small></span>
            ${isDone
              ? `<span style="font-size:10px;color:#6bcb77;font-weight:bold;display:inline-flex;align-items:center;gap:3px">${_ic('check',11,'#6bcb77')} Klaim</span>`
              : (isReady
                  ? `<button class="wood" onclick="InfiniteProgression.completeDailyQuest(${q.index});InfiniteProgression.openDailyQuests()" style="padding:2px 8px;font-size:10px">Klaim</button>`
                  : `<button class="wood" disabled style="padding:2px 7px;font-size:10px;opacity:0.5;cursor:not-allowed">${progress}/${q.target}</button>`)}
          </div>
        </div>
      `;
    }).join('');

    const streakPills = [1, 2, 3, 4, 5, 6, 7].map(day => {
      const active = day <= streak.days;
      return `<div style="flex:1;text-align:center;padding:2px 1px;background:${active ? 'rgba(244,214,75,0.22)' : 'rgba(255,255,255,0.04)'};color:${active ? '#f4d64b' : '#7b8a8d'};border-radius:3px;font-weight:bold;font-size:9.5px;border:1px solid ${active ? '#f4d64b' : 'rgba(244,214,75,0.2)'}">H-${day}</div>`;
    }).join('');

    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'dailyQuests');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="dailyQuests.panel"${dqStyle ? ` style="${dqStyle}"` : ''}>
        <div class="ui-fixed-body" style="justify-content:flex-start;gap:5px">
          <div>
            <h3 class="ui-panel-title" data-ui-el="dailyQuests.title" style="margin:0 0 5px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:15px">${_ic('scroll',16,'#f4d64b')} Misi &amp; Hadiah Harian</h3>
            ${dailyLoginStrip}
            <div data-ui-el="dailyQuests.streakBox" style="${RUIN_CARD}padding:${Number(dqCfg.streakPaddingY != null ? dqCfg.streakPaddingY : 5)}px 9px;margin-bottom:6px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span style="font-size:10.5px;color:#f4d64b;font-weight:bold;display:inline-flex;align-items:center;gap:4px">${_ic('flame',12,'#f4d64b')} Runtutan: Hari ${streak.days} (Grace ${streak.graceUsed || 0}/2)</span>
                <span style="font-size:10.5px;color:#1fd0c4;font-weight:bold;font-variant-numeric:tabular-nums">Pengali Energi: ×${mult}</span>
              </div>
              <div data-ui-el="dailyQuests.streakDays" style="display:flex;gap:4px">${streakPills}</div>
            </div>
          </div>
          <div data-ui-el="dailyQuests.questsGrid" style="display:grid;grid-template-columns:${_gridCols(dqCfg.questCols || 3)};gap:${dqGap}px">
            ${questCards}
          </div>
        </div>
        <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="dailyQuests.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;

    _pnShow(html);
  }

  // ------------------- ACHIEVER: PILLAR AFFINITY & ARCHETYPE HUB -------------------
  let activePillarHubTab = 'affinity';
  let lastPillarMode = 'standalone';

  function addAffinityXp(pillarIdx, xp) {
    ensureState();
    if (typeof AffinityStars !== 'undefined') {
      return AffinityStars.addPillarXp(pillarIdx, xp);
    }
  }

  function renderPillarAffinityBody() {
    const PILLARS = ['Lembah Rasio (I)', 'Ngarai Identitas (II)', 'Gletser Harmonik (III)', 'Labyrinth Sudut (IV)', 'Menara Mistik (V)'];
    const pc = CONFIG.pillarHub;
    const pPad = Number(pc.cardPaddingPx != null ? pc.cardPaddingPx : 8);
    const cards = PILLARS.map((nm, i) => {
      const aff = (S.bartle && S.bartle.affinity && S.bartle.affinity[`p${i}`]) || { xp: 0, level: 1 };
      const nextXp = typeof AffinityStars !== 'undefined' ? AffinityStars.getLevelThreshold(Math.min(10, aff.level + 1)) : 150;
      const pct = Math.min(100, Math.round((aff.xp / (nextXp || 1)) * 100));

      return `
        <div class="card" style="margin:0;padding:${Math.max(4, pPad - 1)}px ${pPad + 1}px;${RUIN_CARD}text-align:left;display:flex;flex-direction:column;justify-content:space-between">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;gap:4px">
            <b style="font-size:11px;color:#f4d64b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Pilar ${i + 1}: ${nm}</b>
            <span style="font-size:10px;font-weight:bold;color:#1fd0c4;background:rgba(31,208,196,0.14);border:1px solid rgba(31,208,196,0.4);padding:1px 5px;border-radius:3px;font-variant-numeric:tabular-nums;flex-shrink:0">Lv.${aff.level}/10</span>
          </div>
          <div style="width:100%;height:5px;background:rgba(255,255,255,0.08);border-radius:3px;overflow:hidden;margin:3px 0">
            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#1fd0c4,#f4d64b)"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:9.5px;color:#b8c7c4;font-variant-numeric:tabular-nums">
            <span>${aff.xp} XP</span>
            <span>${pct}%</span>
          </div>
        </div>
      `;
    }).join('');

    const bonusCard = `
      <div class="card" data-ui-el="pillarHub.bonusCard" style="margin:0;padding:7px 9px;${RUIN_CARD}border-color:rgba(31,208,196,0.45);text-align:left;display:flex;flex-direction:column;justify-content:center">
        <b style="font-size:11px;color:#1fd0c4;margin-bottom:3px">Bonus Relik Pasif Pilar</b>
        <div style="font-size:10px;color:#d6dedc;line-height:1.38">Lv.3 (+5%) · Lv.6 (+6%) · Lv.10 (+7%)<br>Maks +20% per Pilar</div>
      </div>
    `;

    return `<div data-ui-el="pillarHub.affinityGrid" style="display:grid;grid-template-columns:${_gridCols(pc.affinityCols || 3)};gap:${Number(pc.gridGapPx != null ? pc.gridGapPx : 7)}px">${cards}${bonusCard}</div>`;
  }

  function openPillarAffinity() {
    if (typeof getFlag === 'function' && !getFlag('affinity')) {
      if (typeof toast === 'function') toast('Fitur Afinitas Pilar nonaktif pada preset ini.');
      return;
    }
    ensureState();
    lastPillarMode = 'standalone';
    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'pillarHub');
    const phStyle = _panelStyle('pillarHub');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="pillarHub.panel"${phStyle ? ` style="${phStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="pillarHub.title" style="margin:0;display:inline-flex;align-items:center;justify-content:center;gap:8px">${_ic('pillar',17,'#f4d64b')} Afinitas Pilar Pohon Hayat</h3>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">${renderPillarAffinityBody()}</div>
        <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="pillarHub.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;

    _pnShow(html);
  }

  // ------------------- ACHIEVER / EXPLORER: UNIFIED SHOP, BAG & SKILL TREE -------------------
  let activeShopTab = 'shop';
  let activeShopPage = 0;
  let activeBagPage = 0;

  function buyItem(id, opts) {
    ensureState();
    if (typeof EconomyProgression !== 'undefined' && EconomyProgression.buyRelic) {
      const res = EconomyProgression.buyRelic(id, opts);
      if (res.success) {
        if (typeof toast === 'function') toast(`Membeli ${res.relic.name}!`);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('correct');
      } else {
        if (typeof toast === 'function') toast(`${res.reason || 'Gagal membeli item'}`);
      }
      openShop(activeShopTab);
      return res;
    }
    return { success: false, reason: 'Modul ekonomi belum siap' };
  }

  const PAPER_CARD = 'background:#f6ead0;border:2px solid #8b5e3c;border-radius:0;color:#2a180c;';

  function renderShopCatalogTab() {
    const catalog = (typeof EconomyProgression !== 'undefined' && EconomyProgression.getCatalog)
      ? EconomyProgression.getCatalog()
      : [];
    const slotLabels = (typeof EconomyProgression !== 'undefined' && EconomyProgression.CONFIG.SLOT_LABELS)
      ? EconomyProgression.CONFIG.SLOT_LABELS
      : { consumable: 'Konsumsi', head: 'Kepala', body: 'Tubuh', accessory: 'Aksesori' };
    const coinIco = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG) ? MathgicIcons.getMCoinSVG(12) : _ic('mcoin', 12, '#7a4f0d');
    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(catalog.length / perPage));
    activeShopPage = Math.max(0, Math.min(totalPages - 1, activeShopPage || 0));
    const slice = catalog.slice(activeShopPage * perPage, (activeShopPage + 1) * perPage);

    const sc = CONFIG.shop;
    const scPx = Number(sc.cardPaddingX != null ? sc.cardPaddingX : 9);
    const scPy = Number(sc.cardPaddingY != null ? sc.cardPaddingY : 7);
    const cards = slice.map(item => {
      const qty = (typeof EconomyProgression !== 'undefined' && EconomyProgression.getOwnedCount)
        ? EconomyProgression.getOwnedCount(item.id, true)
        : 0;
      const mcPrice = item.mcoinPrice || Math.max(4, Math.ceil(item.price / 3));
      const canBuy = (S.mcoin || 0) >= mcPrice;
      return `
        <div class="card" style="margin:0;padding:${scPy}px ${scPx}px;${PAPER_CARD}display:flex;flex-direction:column;justify-content:space-between;text-align:left">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
              <span style="font-size:9.5px;background:#e6d2aa;border:1px solid #234975;color:#234975;padding:1px 5px;border-radius:0;font-weight:bold">${slotLabels[item.slot] || item.slot} · T${item.tier || 1}</span>
              <span style="font-size:9.5px;background:#e6f0df;border:1px solid #2d633b;color:#2d633b;padding:1px 5px;border-radius:0;font-weight:bold">Miliki: ${qty}</span>
            </div>
            <b style="font-size:11.5px;color:#2a180c;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.name}</b>
            <div style="font-size:10px;color:#634328;margin:2px 0 5px;line-height:1.3">${item.desc}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:5px;border-top:1px dashed #b99968">
            <span style="font-size:11px;font-weight:bold;color:#7a4f0d;display:inline-flex;align-items:center;gap:4px">${coinIco} ${mcPrice} M-Coin</span>
            <button class="wood" ${canBuy ? '' : 'disabled'} onclick="InfiniteProgression.buyItem('${item.id}',{currency:'mcoin'})" style="font-size:10.5px;padding:2px 9px;${canBuy ? 'background:#2d633b!important;border-color:#1e4528!important;color:#fff7de!important;' : ''}">Beli</button>
          </div>
        </div>
      `;
    }).join('');

    return {
      body: `<div data-ui-el="shop.catalogGrid" style="display:grid;grid-template-columns:${_gridCols(sc.gridCols || 2)};gap:${Number(sc.gridGapPx != null ? sc.gridGapPx : 7)}px">${cards}</div>`,
      pager: totalPages > 1
        ? `<span class="ui-pager" data-ui-el="shop.pager"><button class="wood" ${activeShopPage <= 0 ? 'disabled' : ''} onclick="InfiniteProgression.openShop('shop',${activeShopPage - 1})" style="padding:3px 8px">&lt;</button><span>${activeShopPage + 1}/${totalPages}</span><button class="wood" ${activeShopPage >= totalPages - 1 ? 'disabled' : ''} onclick="InfiniteProgression.openShop('shop',${activeShopPage + 1})" style="padding:3px 8px">&gt;</button></span>`
        : ''
    };
  }

  function renderBagEquipmentTab() {
    const b = (typeof EconomyProgression !== 'undefined') ? EconomyProgression.ensureEconomyState() : (S.bartle || {});
    const eq = b.equipment || { head: null, body: null, accessory: null };
    const owned = Array.isArray(b.owned) ? b.owned : [];
    const slotMeta = [
      { key: 'head', label: 'Slot Kepala' },
      { key: 'body', label: 'Slot Tubuh' },
      { key: 'accessory', label: 'Slot Aksesori' }
    ];
    const coinIco = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG) ? MathgicIcons.getMCoinSVG(11) : _ic('mcoin', 11, '#7a4f0d');

    const slotCards = slotMeta.map(s => {
      const item = eq[s.key];
      return `
        <div class="card" style="margin:0;padding:6px 8px;${PAPER_CARD}border-color:${item ? '#2d633b' : '#8b5e3c'};text-align:left;display:flex;justify-content:space-between;align-items:center;gap:4px">
          <div style="min-width:0;flex:1">
            <div style="font-size:9.5px;color:#5c2f10;font-weight:bold">${s.label}</div>
            <div style="font-size:11px;font-weight:bold;color:#2a180c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item ? item.name : '<span style="color:#634328">Kosong</span>'}</div>
          </div>
          ${item ? `<button class="wood" onclick="EconomyProgression.unequipItem('${s.key}');InfiniteProgression.openShop('bag')" style="font-size:9.5px;padding:2px 6px;flex-shrink:0">Lepas</button>` : ''}
        </div>
      `;
    }).join('');

    const catList = (typeof EconomyProgression !== 'undefined' && EconomyProgression.getCatalog) ? EconomyProgression.getCatalog() : [];
    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(owned.length / perPage));
    activeBagPage = Math.max(0, Math.min(totalPages - 1, activeBagPage || 0));
    const slice = owned.slice(activeBagPage * perPage, (activeBagPage + 1) * perPage);
    const bagCards = owned.length ? slice.map(item => {
      const cat = catList.find(c => c.id === item.id);
      const mcSell = cat ? (cat.mcoinSell || Math.max(2, Math.floor((cat.mcoinPrice || 6) * 0.6))) : 3;
      return `
      <div class="card" style="margin:0;padding:6px 8px;${PAPER_CARD}text-align:left;display:flex;justify-content:space-between;align-items:center;gap:5px">
        <div style="min-width:0;flex:1">
          <b style="font-size:11px;color:#2a180c;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.name}${item.qty > 1 ? ` ×${item.qty}` : ''}</b>
          <div style="font-size:9.5px;color:#7a4f0d;display:flex;align-items:center;gap:3px;font-weight:700">+${mcSell} ${coinIco} M-Coin</div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          ${['head', 'body', 'accessory'].includes(item.slot) ? `<button class="wood" onclick="EconomyProgression.equipItem('${item.uid}');InfiniteProgression.openShop('bag')" style="font-size:9.5px;padding:2px 7px;background:#234975!important;border-color:#152c47!important;color:#fff7de!important">Pakai</button>` : ''}
          <button class="wood" onclick="EconomyProgression.sellItem('${item.uid}',{currency:'mcoin'});InfiniteProgression.openShop('bag')" style="font-size:9.5px;padding:2px 7px">Jual</button>
        </div>
      </div>
    `;}).join('') : '<div style="grid-column:1/-1;padding:18px;font-size:11px;color:#634328">Tas masih kosong. Beli relik pada tab Toko dengan M-Coin.</div>';

    const sc = CONFIG.shop;
    const scGap = Number(sc.gridGapPx != null ? sc.gridGapPx : 7);
    return {
      body: `
        <div data-ui-el="shop.slotGrid" style="display:grid;grid-template-columns:${_gridCols(sc.slotCols || 3)};gap:${Math.max(4, scGap - 1)}px;margin-bottom:7px">${slotCards}</div>
        <div data-ui-el="shop.bagGrid" style="display:grid;grid-template-columns:${_gridCols(sc.gridCols || 2)};gap:${Math.max(4, scGap - 1)}px">${bagCards}</div>
      `,
      pager: totalPages > 1
        ? `<span class="ui-pager" data-ui-el="shop.pager"><button class="wood" ${activeBagPage <= 0 ? 'disabled' : ''} onclick="InfiniteProgression.openShop('bag',${activeBagPage - 1})" style="padding:3px 8px">&lt;</button><span>${activeBagPage + 1}/${totalPages}</span><button class="wood" ${activeBagPage >= totalPages - 1 ? 'disabled' : ''} onclick="InfiniteProgression.openShop('bag',${activeBagPage + 1})" style="padding:3px 8px">&gt;</button></span>`
        : ''
    };
  }

  function renderSkillTreeTab() {
    const branches = (typeof EconomyProgression !== 'undefined') ? EconomyProgression.getSkillTree() : {};
    const skillLevels = (S.bartle && S.bartle.skills) || { sinus: 0, cosinus: 0, tangen: 0 };
    const mcoinCosts = (typeof EconomyProgression !== 'undefined' && EconomyProgression.CONFIG.SKILL_MCOIN_COSTS)
      ? EconomyProgression.CONFIG.SKILL_MCOIN_COSTS : [8, 16, 28];
    const coinIco = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG) ? MathgicIcons.getMCoinSVG(11) : _ic('mcoin', 11, '#ffd84a');

    const branchHtml = Object.keys(branches).map(bKey => {
      const b = branches[bKey];
      const curLvl = skillLevels[bKey] || 0;
      const nextNode = b.nodes[curLvl];
      const cost = nextNode ? mcoinCosts[curLvl] : 0;
      const canAfford = (S.mcoin || 0) >= cost;

      return `
        <div style="${PAPER_CARD}padding:7px 8px;text-align:left;display:flex;flex-direction:column;justify-content:space-between">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <b style="font-size:10.5px;color:#5c2f10">${b.name}</b>
              <span style="font-size:9.5px;font-weight:bold;color:#234975">${curLvl}/3</span>
            </div>
            ${b.nodes.map((node, i) => `
              <div style="font-size:9.5px;padding:1.5px 0;color:${i < curLvl ? '#2d633b' : '#634328'};line-height:1.25">
                ${i < curLvl ? _ic('check',9,'#2d633b') : '○'} <b>${node.name}</b>: ${node.desc}
              </div>
            `).join('')}
          </div>
          <div style="margin-top:5px;text-align:right">
            ${curLvl < 3
              ? `<button class="wood" ${canAfford ? '' : 'disabled'} onclick="if(typeof EconomyProgression!=='undefined')EconomyProgression.upgradeSkill('${bKey}',{currency:'mcoin'});InfiniteProgression.openShop('skills')" style="font-size:9.5px;padding:2px 7px;${canAfford ? 'background:#2d633b!important;border-color:#1e4528!important;color:#fff7de!important;' : ''}">Naik (${cost} ${coinIco})</button>`
              : '<span style="font-size:9.5px;font-weight:bold;color:#2d633b">MAKSIMAL</span>'}
          </div>
        </div>
      `;
    }).join('');

    const sc = CONFIG.shop;
    return {
      body: `<div class="bartle-grid-3" data-ui-el="shop.skillGrid" style="display:grid;grid-template-columns:${_gridCols(sc.skillCols || 3)};gap:${Number(sc.gridGapPx != null ? sc.gridGapPx : 7)}px">${branchHtml}</div>`,
      extraFooter: `<button class="wood" data-ui-el="shop.resetSkillBtn" onclick="if(typeof EconomyProgression!=='undefined')EconomyProgression.respecSkills({currency:'mcoin'});InfiniteProgression.openShop('skills')" style="font-size:10.5px;padding:4px 10px">Reset Keahlian</button>`
    };
  }

  function openShop(tab, page) {
    ensureState();
    if (tab && ['shop', 'bag', 'skills'].includes(tab)) {
      activeShopTab = tab;
    }
    if (typeof page === 'number') {
      if (activeShopTab === 'bag') activeBagPage = page;
      else activeShopPage = page;
    }
    const tabs = [
      { id: 'shop', label: 'Toko Relik' },
      { id: 'bag', label: 'Tas & Perlengkapan' },
      { id: 'skills', label: 'Pohon Keahlian' }
    ];
    const tabBtns = tabs.map(t => `
      <button class="wood" onclick="InfiniteProgression.openShop('${t.id}',0)" style="font-size:10.5px;padding:4px 9px;${activeShopTab === t.id ? 'background:#234975!important;border:2px solid #152c47!important;color:#fff7de!important;font-weight:bold;' : 'opacity:0.86;'}">${t.label}</button>
    `).join('');
    const coinIco = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG) ? MathgicIcons.getMCoinSVG(13) : _ic('mcoin', 13, '#ffd84a');

    const tabRes = activeShopTab === 'bag'
      ? renderBagEquipmentTab()
      : (activeShopTab === 'skills' ? renderSkillTreeTab() : renderShopCatalogTab());

    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'shop');
    const shopStyle = _panelStyle('shop');

    let html = `
      <div class="ui-fixed-panel" data-ui-el="shop.panel"${shopStyle ? ` style="${shopStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="shop.title" style="margin:0 0 5px;display:inline-flex;align-items:center;justify-content:center;gap:7px;color:#5c2f10">${_ic('relic',16,'#5c2f10')} Toko Relik &amp; Bakat</h3>
          <div style="display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:nowrap">
            <div data-ui-el="shop.mcoinBadge" style="font-size:11px;font-weight:bold;color:#ffd84a;background:#3b2415;border:2px solid #8b5e3c;padding:3px 8px;border-radius:0;display:inline-flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums">
              ${coinIco} ${S.mcoin || 0}M
            </div>
            <div data-ui-el="shop.shardBadge" style="font-size:10.5px;font-weight:bold;color:#2d633b;background:#e6d2aa;border:2px solid #8b5e3c;padding:3px 8px;border-radius:0;display:inline-flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums">
              ${_ic('shard',11,'#2d633b')} ${S.mat || 0}
            </div>
            <div data-ui-el="shop.tabBar" style="display:inline-flex;align-items:center;gap:6px">${tabBtns}</div>
          </div>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">
          ${tabRes.body}
        </div>
        <div class="ui-fixed-footer">${tabRes.pager || ''}${tabRes.extraFooter || ''}${backHtml}<button class="wood" data-ui-el="shop.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;

    if (typeof FieldWindow !== 'undefined' && FieldWindow.shouldWrap && FieldWindow.shouldWrap('shop')) {
      html = FieldWindow.wrapHtml('shop', html);
    }

    _pnShow(html);
  }

  // ------------------- EXPLORER: HERO ARCHETYPES & PILLAR HUB -------------------
  const ARCHETYPES = [
    { id: 'geometer', name: 'Ahli Geometri', desc: 'Pertahanan: +1 jimat perlindungan bawaan.', iconKey: 'triangleRuler' },
    { id: 'trigonist', name: 'Penembak Sinus', desc: 'Serangan: Runtutan benar memberi bonus damage.', iconKey: 'target' },
    { id: 'waveweaver', name: 'Penenun Gelombang', desc: 'Energi: Pengisian pasif pilar +20%.', iconKey: 'sparkle' }
  ];

  function renderArchetypesBody() {
    const curArch = (S.bartle && S.bartle.archetype) || 'geometer';
    const pc = CONFIG.pillarHub;
    const cards = ARCHETYPES.map(a => {
      const isSel = curArch === a.id;
      return `
        <div class="card" style="${RUIN_CARD}margin:0;padding:${Number(pc.cardPaddingPx != null ? pc.cardPaddingPx : 8) + 2}px;${isSel ? 'border:1.5px solid #1fd0c4;background:rgba(15,48,54,0.85);' : ''}display:flex;flex-direction:column;justify-content:space-between;text-align:center">
          <div>
            <div style="margin:0 auto 5px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(244,214,75,0.4);background:rgba(244,214,75,0.08)">${_ic(a.iconKey, 18, isSel ? '#1fd0c4' : '#f4d64b')}</div>
            <b style="font-size:13.5px;color:#f4d64b;font-family:var(--f-title,'Pixellari',monospace)">${a.name}</b>
            <div style="font-size:10.5px;color:#c6ddd8;margin:5px 0;line-height:1.38">${a.desc}</div>
          </div>
          <div style="margin-top:6px">
            ${isSel
              ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10.5px;color:#1fd0c4;font-weight:bold">${_ic('check', 12, '#1fd0c4')} AKTIF</span>`
              : `<button class="wood" onclick="InfiniteProgression.setArchetype('${a.id}')" style="font-size:10.5px;padding:3px 10px">Pilih</button>`}
          </div>
        </div>
      `;
    }).join('');
    return `<div data-ui-el="pillarHub.archetypesGrid" style="display:grid;grid-template-columns:${_gridCols(pc.archetypeCols || 3)};gap:${Number(pc.gridGapPx != null ? pc.gridGapPx : 7) + 1}px">${cards}</div>`;
  }

  function setArchetype(id) {
    ensureState();
    if (!S.bartle) S.bartle = {};
    S.bartle.archetype = id;
    if (typeof toast === 'function') toast(`Profesi aktif: ${ARCHETYPES.find(a => a.id === id).name}!`);
    if (typeof save === 'function') save();
    if (lastPillarMode === 'hub') openPillarHub('archetypes');
    else openArchetypes();
  }

  function openArchetypes() {
    ensureState();
    lastPillarMode = 'standalone';
    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'pillarHub');
    const phStyle = _panelStyle('pillarHub');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="pillarHub.panel"${phStyle ? ` style="${phStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="pillarHub.title" style="margin:0;display:inline-flex;align-items:center;justify-content:center;gap:8px">${_ic('user', 17, '#f4d64b')} Profesi Cendekiawan</h3>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">${renderArchetypesBody()}</div>
        <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="pillarHub.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;

    _pnShow(html);
  }

  function openPillarHub(tab) {
    ensureState();
    lastPillarMode = 'hub';
    if (tab && ['affinity', 'archetypes'].includes(tab)) activePillarHubTab = tab;
    const tabs = [
      { id: 'affinity', label: 'Afinitas Pilar' },
      { id: 'archetypes', label: 'Profesi & Arketipe' }
    ];
    const tabBtns = tabs.map(t => `
      <button class="wood" onclick="InfiniteProgression.openPillarHub('${t.id}')" style="font-size:11px;padding:4px 12px;${activePillarHubTab === t.id ? 'border:1.5px solid #f4d64b;color:#f4d64b;font-weight:bold;' : 'opacity:0.78;'}">${t.label}</button>
    `).join('');
    const bodyHtml = activePillarHubTab === 'archetypes' ? renderArchetypesBody() : renderPillarAffinityBody();
    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'pillarHub');
    const phStyle = _panelStyle('pillarHub');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="pillarHub.panel"${phStyle ? ` style="${phStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="pillarHub.title" style="margin:0 0 5px;display:inline-flex;align-items:center;justify-content:center;gap:8px">${_ic('pillar', 17, '#f4d64b')} Pilar &amp; Profesi Arjuna</h3>
          <div data-ui-el="pillarHub.tabBar" style="display:flex;justify-content:center;gap:6px">${tabBtns}</div>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">${bodyHtml}</div>
        <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="pillarHub.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;
    _pnShow(html);
  }

  // ------------------- KILLER: COMBAT STREAK & SPECIAL MENTIONS -------------------
  function onEnemyDefeated(isBoss) {
    if (typeof KillerEngine !== 'undefined') {
      const res = KillerEngine.onCorrectKill();
      if (res && res.label) {
        showKillStreakBanner(res.label);
      }
      if (isBoss && KillerEngine.playBossFatalityFx) {
        KillerEngine.playBossFatalityFx();
      }
    }
  }

  function showKillStreakBanner(text) {
    if (typeof BossRematch !== 'undefined' && BossRematch.showKillStreakBanner) {
      BossRematch.showKillStreakBanner(text);
    }
  }

  // ------------------- SOCIALIZER: COMBINED SOCIAL HUB, LEADERBOARD, TITLES & HALL -------------------
  let activeSocialHubTab = 'titles';
  let activeHallPage = 0;
  let lastSocialMode = 'standalone';

  function renderLeaderboardBody() {
    const ghosts = (typeof SocialEngine !== 'undefined' && SocialEngine.getGhostLeaderboard)
      ? SocialEngine.getGhostLeaderboard(1)
      : [];

    const playerAlias = (typeof PID !== 'undefined' && PID) ? `Siswa ${PID}` : 'Cendekiawan Mandiri';
    const playerStars = (S.bartle && S.bartle.stars) ? Object.values(S.bartle.stars).reduce((a, b) => a + b, 0) : 0;
    const playerScore = (S.mat || 0) * 100 + playerStars * 1500;
    const playerTitle = (S.bartle && S.bartle.titles && S.bartle.titles.active) || 'Pelajar Rasio Sudut';

    const allEntries = [
      ...ghosts,
      { name: playerAlias, isPlayer: true, score: playerScore, title: playerTitle, badge: 'Peserta Anda' }
    ].sort((a, b) => b.score - a.score);

    const playerRank = allEntries.findIndex(e => e.isPlayer) + 1;
    if (typeof logEvent === 'function') {
      try {
        logEvent('board_view', { ghost_rank: 1, personal_rank: playerRank });
      } catch(e) {}
    }

    const soc = CONFIG.socialHub;
    const rPy = Number(soc.rowPaddingY != null ? soc.rowPaddingY : 4);
    const rPx = Number(soc.rowPaddingX != null ? soc.rowPaddingX : 7);
    const rGap = Number(soc.rowGapPx != null ? soc.rowGapPx : 4);
    const rows = allEntries.slice(0, 8).map((r, idx) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:${rPy}px ${rPx}px;margin:0;min-width:0;${r.isPlayer ? 'background:rgba(31,208,196,0.12);border:1.5px solid #1fd0c4;' : RUIN_CARD}border-radius:4px">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1">
          <span style="font-weight:800;font-size:12px;color:${idx < 3 ? '#f4d64b' : '#8ab3ae'};width:24px;flex-shrink:0;font-family:var(--f-math,'Perfect DOS VGA 437',monospace)">#${idx + 1}</span>
          <div style="text-align:left;min-width:0;flex:1">
            <b style="font-size:11px;color:#f5db67;display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.name} ${r.isPlayer ? _ic('star', 10, '#f4d64b') + ' (ANDA)' : ''}</b>
            <div style="font-size:9.5px;color:#b9c8c5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.title}</div>
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;margin-left:6px">
          <div style="font-size:11.5px;font-weight:bold;color:#1fd0c4;font-family:var(--f-math,'Perfect DOS VGA 437',monospace);font-variant-numeric:tabular-nums">${r.score.toLocaleString()} Pts</div>
        </div>
      </div>
    `).join('');

    return `<div data-ui-el="socialHub.leaderboardGrid" style="display:grid;grid-template-columns:${_gridCols(soc.leaderboardCols || 2)};gap:${rGap}px">${rows}</div>`;
  }

  function openLeaderboard() {
    if (typeof getFlag === 'function' && !getFlag('ghostBoard')) {
      if (typeof toast === 'function') toast('Fitur Papan Peringkat nonaktif pada preset ini.');
      return;
    }
    ensureState();
    lastSocialMode = 'standalone';
    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'socialHub');
    const socStyle = _panelStyle('socialHub');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="socialHub.panel"${socStyle ? ` style="${socStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="socialHub.title" style="margin:0;display:inline-flex;align-items:center;gap:8px">${_ic('trophy', 17, '#f4d64b')} Papan Peringkat Cendekiawan</h3>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">${renderLeaderboardBody()}</div>
        <div class="ui-fixed-footer">
          <button class="wood" data-ui-el="socialHub.shareCardBtn" onclick="InfiniteProgression.downloadShareCard()" style="display:inline-flex;align-items:center;gap:5px">${_ic('scroll', 13, '#f4d64b')} Unduh Kartu Prestasi</button>
          ${backHtml}<button class="wood" data-ui-el="socialHub.closeBtn" onclick="cl()">Tutup</button>
        </div>
      </div>
    `;

    _pnShow(html);
  }

  function downloadShareCard() {
    if (typeof SocialEngine !== 'undefined') {
      const playerAlias = (typeof PID !== 'undefined' && PID) ? `Siswa ${PID}` : 'Cendekiawan Mandiri';
      const playerStars = (S.bartle && S.bartle.stars) ? Object.values(S.bartle.stars).reduce((a, b) => a + b, 0) : 0;
      const playerTitle = (S.bartle && S.bartle.titles && S.bartle.titles.active) || 'Pelajar Rasio Sudut';

      const canvas = SocialEngine.renderShareCardCanvas({
        alias: playerAlias,
        title: playerTitle,
        stars: playerStars,
        rank: 4
      });

      if (canvas && canvas.toDataURL) {
        const link = document.createElement('a');
        link.download = `Mathgic_Prestasi_${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        if (typeof toast === 'function') toast('Kartu Prestasi berhasil diunduh!');
      }
    }
  }

  function renderTitlesBody() {
    const curTitle = (S.bartle && S.bartle.titles && S.bartle.titles.active) || 'Pelajar Rasio Sudut';
    const titles = (typeof SocialEngine !== 'undefined') ? SocialEngine.TITLES_CATALOG.slice(0, 4) : [];

    const cards = titles.map(t => {
      const isEquipped = curTitle === t.name;
      return `
        <div class="card" style="${RUIN_CARD}margin:0;padding:10px 12px;${isEquipped ? 'border:1.5px solid #f4d64b;background:rgba(244,214,75,0.09);' : ''}text-align:left">
          <b style="font-size:13px;color:#f5db67;font-family:var(--f-title,'Pixellari',monospace)">${t.name}</b>
          <div style="font-size:10px;color:#b9c8c5;margin:4px 0 8px">${t.req}</div>
          <div>
            ${isEquipped
              ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:bold;color:#1fd0c4">${_ic('check', 12, '#1fd0c4')} DIPAKAI</span>`
              : `<button class="wood" onclick="InfiniteProgression.setTitle('${t.name}')" style="font-size:10px;padding:3px 10px">Pakai</button>`}
          </div>
        </div>
      `;
    }).join('');
    const soc = CONFIG.socialHub;
    return `<div data-ui-el="socialHub.titlesGrid" style="display:grid;grid-template-columns:${_gridCols(soc.titlesCols || 2)};gap:${Math.max(4, Number(soc.rowGapPx != null ? soc.rowGapPx : 4) + 4)}px">${cards}</div>`;
  }

  function openTitles() {
    if (typeof getFlag === 'function' && !getFlag('titles')) {
      if (typeof toast === 'function') toast('Fitur Gelar Kehormatan nonaktif pada preset ini.');
      return;
    }
    ensureState();
    lastSocialMode = 'standalone';
    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'socialHub');
    const socStyle = _panelStyle('socialHub');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="socialHub.panel"${socStyle ? ` style="${socStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="socialHub.title" style="margin:0;display:inline-flex;align-items:center;gap:8px">${_ic('medal', 17, '#f4d64b')} Gelar Kehormatan Cendekiawan</h3>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">${renderTitlesBody()}</div>
        <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="socialHub.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;

    _pnShow(html);
  }

  function setTitle(name) {
    ensureState();
    if (!S.bartle) S.bartle = {};
    if (!S.bartle.titles) S.bartle.titles = { owned: [], active: '' };
    S.bartle.titles.active = name;
    S.bartle.title = name;

    if (typeof logEvent === 'function') {
      try {
        logEvent('title_earned', { title_id: name });
      } catch(e) {}
    }

    if (typeof toast === 'function') toast(`Gelar terpasang: ${name}!`);
    if (typeof save === 'function') save();
    if (lastSocialMode === 'hub') openSocialHub('titles');
    else openTitles();
  }

  function renderClanHallBody() {
    const feed = (typeof SocialGuild !== 'undefined') ? SocialGuild.getClanFeed() : [];
    const perPage = Math.max(1, Math.round(Number(CONFIG.socialHub.hallPostsPerPage || 2)));
    const totalPages = Math.max(1, Math.ceil(feed.length / perPage));
    activeHallPage = Math.max(0, Math.min(totalPages - 1, activeHallPage || 0));
    const slice = feed.slice(activeHallPage * perPage, (activeHallPage + 1) * perPage);
    const reopenCall = lastSocialMode === 'hub'
      ? `InfiniteProgression.openSocialHub('hall',${activeHallPage})`
      : `InfiniteProgression.openClanHall(${activeHallPage})`;
    const postsHtml = slice.map(p => `
      <div style="${RUIN_CARD}padding:4px 8px;margin-bottom:4px;text-align:left">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1px">
          <div style="display:flex;align-items:center;gap:5px;font-size:10.5px">${_ic(p.avatar || 'user', 12, '#f4d64b')} <b style="color:#f5db67">${p.author}</b> <small style="color:#8ab3ae">(${p.title})</small></div>
          <small style="color:#789592;font-size:10px;font-family:var(--f-math,'Perfect DOS VGA 437',monospace)">${p.date}</small>
        </div>
        <p style="font-size:10px;color:#e9dfc7;margin:1px 0 3px;line-height:1.25">${p.content}</p>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <small style="color:#1fd0c4;font-size:9.5px">Topik: ${p.topic || 'Refleksi'}</small>
          <button class="wood" onclick="if(typeof SocialGuild!=='undefined')SocialGuild.likePost('${p.id}');${reopenCall}" style="font-size:9.5px;padding:2px 8px;display:inline-flex;align-items:center;gap:4px">${_ic('heart', 10, '#f4d64b')} Apresiasi (${p.likes})</button>
        </div>
      </div>
    `).join('');

    const navCall = lastSocialMode === 'hub'
      ? (p) => `InfiniteProgression.openSocialHub('hall',${p})`
      : (p) => `InfiniteProgression.openClanHall(${p})`;

    return {
      body: `
        <div data-ui-el="socialHub.hallComposer" style="display:flex;gap:6px;margin-bottom:4px">
          <input type="text" id="player-reflection-input" placeholder="Tulis catatan refleksi..." style="flex:1;padding:3px 8px;font-size:10.5px;background:rgba(2,12,19,0.9);color:#f5db67;border:1px solid rgba(244,214,75,0.4);border-radius:4px" />
          <button class="wood" onclick="const inp=document.getElementById('player-reflection-input');if(inp&&typeof SocialGuild!=='undefined'){SocialGuild.postReflection(inp.value);${reopenCall}}" style="font-size:10px;padding:3px 10px">Kirim</button>
        </div>
        <div data-ui-el="socialHub.hallFeed">${postsHtml}</div>
      `,
      pager: totalPages > 1
        ? `<span class="ui-pager" data-ui-el="socialHub.pager"><button class="wood" ${activeHallPage <= 0 ? 'disabled' : ''} onclick="${navCall(activeHallPage - 1)}" style="padding:3px 8px">&lt;</button><span>${activeHallPage + 1}/${totalPages}</span><button class="wood" ${activeHallPage >= totalPages - 1 ? 'disabled' : ''} onclick="${navCall(activeHallPage + 1)}" style="padding:3px 8px">&gt;</button></span>`
        : ''
    };
  }

  function openClanHall(page) {
    ensureState();
    lastSocialMode = 'standalone';
    if (typeof page === 'number') activeHallPage = page;
    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'socialHub');
    const hallRes = renderClanHallBody();
    const socStyle = _panelStyle('socialHub');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="socialHub.panel"${socStyle ? ` style="${socStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="socialHub.title" style="margin:0;display:inline-flex;align-items:center;gap:8px">${_ic('temple', 17, '#f4d64b')} Aula Cendekiawan</h3>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">${hallRes.body}</div>
        <div class="ui-fixed-footer">${hallRes.pager}${backHtml}<button class="wood" data-ui-el="socialHub.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;
    _pnShow(html);
  }

  function openSocialHub(tab, page) {
    ensureState();
    lastSocialMode = 'hub';
    if (tab && ['titles', 'leaderboard', 'hall'].includes(tab)) activeSocialHubTab = tab;
    if (typeof page === 'number') activeHallPage = page;
    const tabs = [
      { id: 'titles', label: 'Gelar' },
      { id: 'leaderboard', label: 'Peringkat' },
      { id: 'hall', label: 'Aula Cendekiawan' }
    ];
    const tabBtns = tabs.map(t => `
      <button class="wood" onclick="InfiniteProgression.openSocialHub('${t.id}',0)" style="font-size:11px;padding:4px 11px;${activeSocialHubTab === t.id ? 'border:1.5px solid #f4d64b;color:#f4d64b;font-weight:bold;' : 'opacity:0.78;'}">${t.label}</button>
    `).join('');

    let bodyHtml = '';
    let extraFooter = '';
    if (activeSocialHubTab === 'leaderboard') {
      bodyHtml = renderLeaderboardBody();
      extraFooter = `<button class="wood" data-ui-el="socialHub.shareCardBtn" onclick="InfiniteProgression.downloadShareCard()" style="display:inline-flex;align-items:center;gap:5px">${_ic('scroll', 13, '#f4d64b')} Unduh Kartu Prestasi</button>`;
    } else if (activeSocialHubTab === 'hall') {
      const hallRes = renderClanHallBody();
      bodyHtml = hallRes.body;
      extraFooter = hallRes.pager;
    } else {
      bodyHtml = renderTitlesBody();
    }

    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'socialHub');
    const socStyle = _panelStyle('socialHub');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="socialHub.panel"${socStyle ? ` style="${socStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:6px">
          <h3 class="ui-panel-title" data-ui-el="socialHub.title" style="margin:0 0 5px;display:inline-flex;align-items:center;gap:8px">${_ic('medal', 17, '#f4d64b')} Gelar &amp; Peringkat Cendekiawan</h3>
          <div data-ui-el="socialHub.tabBar" style="display:flex;justify-content:center;gap:6px;flex-wrap:nowrap">${tabBtns}</div>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">${bodyHtml}</div>
        <div class="ui-fixed-footer">${extraFooter}${backHtml}<button class="wood" data-ui-el="socialHub.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;
    _pnShow(html);
  }

  function launchRematch(guardianId) {
    if (typeof BossRematch === 'undefined') return;
    const selectedMods = [];
    if (typeof document !== 'undefined') {
      document.querySelectorAll('.rematch-mod-chk:checked').forEach(el => {
        if (el.value) selectedMods.push(el.value);
      });
    }
    const mods = selectedMods.length ? selectedMods : ['speed_run'];
    const res = BossRematch.startRematch(guardianId, mods);
    if (!res || !res.success) {
      if (typeof toast === 'function') toast('Gagal memulai Rematch');
      return res;
    }
    if (typeof toast === 'function') toast(`Rematch ${res.rematch.guardian.name} dimulai!`);
    if (typeof startRematchDungeon === 'function') {
      startRematchDungeon(res.rematch.guardian, mods);
    } else if (typeof enter === 'function') {
      enter(res.rematch.guardian.continent);
      if (typeof cl === 'function') cl();
    }
    return res;
  }

  function openRematch() {
    ensureState();
    const guardians = (typeof BossRematch !== 'undefined') ? BossRematch.getGuardians() : [];
    const modsCfg = (typeof BossRematch !== 'undefined' && BossRematch.getModifiers) ? BossRematch.getModifiers() : {};
    const modsHtml = Object.keys(modsCfg).map(k => {
      const m = modsCfg[k];
      return `<label style="font-size:10px;display:inline-flex;align-items:center;gap:4px;background:rgba(244,214,75,0.08);color:#e9dfc7;padding:4px 8px;border-radius:4px;border:1px solid rgba(244,214,75,0.3);cursor:pointer" title="${m.desc}"><input type="checkbox" class="rematch-mod-chk" value="${m.id}" ${m.id === 'speed_run' ? 'checked' : ''}> <span>${m.name}</span></label>`;
    }).join('');
    const wins = (S.bartle && S.bartle.rematchWins) || {};
    const rm = CONFIG.rematch;
    const rmPx = Number(rm.cardPaddingX != null ? rm.cardPaddingX : 9);
    const rmPy = Number(rm.cardPaddingY != null ? rm.cardPaddingY : 6);
    const listHtml = guardians.map(g => `
      <div style="${RUIN_CARD}padding:${rmPy}px ${rmPx}px;display:flex;justify-content:space-between;align-items:center;gap:6px">
        <div style="text-align:left;min-width:0;flex:1">
          <b style="font-size:12.5px;color:#f5db67;font-family:var(--f-title,'Pixellari',monospace);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g.name}</b>
          <div style="font-size:9.5px;color:#b9c8c5;margin-top:1px">${g.title} · HP ${g.baseHp} · ${wins[g.id] || 0}x</div>
        </div>
        <button class="wood" onclick="InfiniteProgression.launchRematch('${g.id}')" style="font-size:10px;padding:3px 9px;flex-shrink:0">Tantang</button>
      </div>
    `).join('');
    const backHtml = _tagBackBtn((typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '', 'rematch');
    const rmStyle = _panelStyle('rematch');

    const html = `
      <div class="ui-fixed-panel compass-themed-panel" data-ui-el="rematch.panel"${rmStyle ? ` style="${rmStyle}"` : ''}>
        <div style="flex-shrink:0;margin-bottom:5px">
          <h3 class="ui-panel-title" data-ui-el="rematch.title" style="margin:0 0 3px;display:inline-flex;align-items:center;gap:7px">${_ic('crossedSwords', 16, '#f4d64b')} Arena Rematch Guardian</h3>
          <div data-ui-el="rematch.subtitle" style="font-size:10.5px;color:#1fd0c4">Menang Rematch: +5 M-Coin (+2 per pengubah aktif).</div>
        </div>
        <div class="ui-fixed-body" style="justify-content:flex-start">
          ${modsHtml ? `<div data-ui-el="rematch.modifiersRow" style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-bottom:7px">${modsHtml}</div>` : ''}
          <div data-ui-el="rematch.guardiansGrid" style="display:grid;grid-template-columns:${_gridCols(rm.gridCols || 2)};gap:${Number(rm.gridGapPx != null ? rm.gridGapPx : 6)}px">
            ${listHtml}
          </div>
        </div>
        <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="rematch.closeBtn" onclick="cl()">Tutup</button></div>
      </div>
    `;
    _pnShow(html);
  }

  function openSkillTree() {
    openShop('skills');
  }

  return {
    CONFIG,
    ensureState,
    getDailyQuests,
    getQuestProgress,
    recordQuestProgress,
    completeDailyQuest,
    openDailyQuests,
    openPillarAffinity,
    openPillarHub,
    addAffinityXp,
    openShop,
    buyItem,
    openArchetypes,
    setArchetype,
    onEnemyDefeated,
    openLeaderboard,
    openTitles,
    setTitle,
    downloadShareCard,
    openClanHall,
    openSocialHub,
    launchRematch,
    openRematch,
    openSkillTree
  };
})();

if (typeof window !== 'undefined') {
  window.InfiniteProgression = InfiniteProgression;
}
if (typeof globalThis !== 'undefined') {
  globalThis.InfiniteProgression = InfiniteProgression;
}
