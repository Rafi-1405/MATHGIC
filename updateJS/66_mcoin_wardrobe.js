// updateJS/66_mcoin_wardrobe.js
// M-Coin Main Currency Engine, Flushed-Out Wardrobe Boutique, and 7-Day Daily Rewards

const MCoinWardrobe = (() => {
  const CONFIG = {
    ui: {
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
    ELEMENTS: null,
    monsterCoins: {
      G: 1,    // Kurcaci Siku
      F: 1,    // Siluman Radian
      C: 2,    // Penyihir Kosinus
      B: 5,    // Golem Hipotenusa
      boss: 5  // Guardian Rematch Boss
    },
    hats: [
      {
        id: 'none',
        name: 'Tanpa Topi',
        price: 0,
        rarity: 'Dasar',
        rarityColor: '#8ab3ae',
        perk: {},
        perkText: 'Standar'
      },
      {
        id: 'cap',
        name: 'Topi Miring W',
        price: 8,
        rarity: 'Umum',
        rarityColor: '#5cc8ff',
        perk: { moveSpeedMult: 0.06 },
        perkText: '+6% Gerak'
      },
      {
        id: 'fascinator',
        name: 'Fascinator Merak',
        price: 15,
        rarity: 'Langka',
        rarityColor: '#1fd0c4',
        perk: { timeBonus: 1.0 },
        perkText: '+1.0s Waktu'
      },
      {
        id: 'diver',
        name: 'Helm Selam Emas',
        price: 22,
        rarity: 'Langka',
        rarityColor: '#1fd0c4',
        perk: { damageMult: 0.90 },
        perkText: '-10% Damage'
      },
      {
        id: 'horns',
        name: 'Tanduk Gradien',
        price: 35,
        rarity: 'Epik',
        rarityColor: '#b388ff',
        perk: { ptBonusMult: 0.15 },
        perkText: '+15% Poin'
      },
      {
        id: 'halo',
        name: 'Halo Kosmik',
        price: 50,
        rarity: 'Legendaris',
        rarityColor: '#f4d64b',
        perk: { timeBonus: 1.5, ptBonusMult: 0.10 },
        perkText: '+1.5s & +10% Poin'
      }
    ],
    costumes: [
      {
        id: 'none',
        name: 'Jubah Bawaan',
        price: 0,
        rarity: 'Dasar',
        rarityColor: '#8ab3ae',
        perk: {},
        perkText: 'Standar'
      },
      {
        id: 'streetwear',
        name: 'Hoodie Streetwear',
        price: 12,
        rarity: 'Umum',
        rarityColor: '#5cc8ff',
        perk: { dashMult: 0.12 },
        perkText: '+12% Dash'
      },
      {
        id: 'peacock',
        name: 'Setelan Merak',
        price: 20,
        rarity: 'Langka',
        rarityColor: '#1fd0c4',
        perk: { treeRateBonus: 0.12 },
        perkText: '+12% Energi Pohon'
      },
      {
        id: 'diver',
        name: 'Setelan Selam',
        price: 28,
        rarity: 'Langka',
        rarityColor: '#1fd0c4',
        perk: { regenPer6Sec: 1 },
        perkText: '+1 HP / 6 dtk'
      },
      {
        id: 'devil',
        name: 'Jubah Iblis',
        price: 42,
        rarity: 'Epik',
        rarityColor: '#b388ff',
        perk: { noHintBonusMult: 0.20 },
        perkText: '+20% Poin (Tanpa Kodeks)'
      },
      {
        id: 'angel',
        name: 'Jubah Malaikat',
        price: 60,
        rarity: 'Legendaris',
        rarityColor: '#f4d64b',
        perk: { damageMult: 0.85, treeRateBonus: 0.10 },
        perkText: '-15% Dmg & +10% Pohon'
      }
    ],
    setSynergies: [
      { hat: 'cap', cos: 'streetwear', name: 'Set Pengelana Lincah', bonusMcoinOnClear: 1 },
      { hat: 'fascinator', cos: 'peacock', name: 'Set Bangsawan Merak', bonusMcoinOnClear: 1 },
      { hat: 'diver', cos: 'diver', name: 'Set Penjelajah Samudra', bonusMcoinOnClear: 1 },
      { hat: 'horns', cos: 'devil', name: 'Set Penantang Bara', bonusMcoinOnClear: 1 },
      { hat: 'halo', cos: 'angel', name: 'Set Cahaya Harmoni', bonusMcoinOnClear: 1 }
    ],
    dailyRewards: [
      { day: 1, mcoin: 3, mat: 0, label: 'Hari 1' },
      { day: 2, mcoin: 5, mat: 0, label: 'Hari 2' },
      { day: 3, mcoin: 7, mat: 0, label: 'Hari 3' },
      { day: 4, mcoin: 10, mat: 0, label: 'Hari 4' },
      { day: 5, mcoin: 12, mat: 0, label: 'Hari 5' },
      { day: 6, mcoin: 15, mat: 0, label: 'Hari 6' },
      { day: 7, mcoin: 25, mat: 3, label: 'Hari 7 (Puncak)' }
    ]
  };
  const _mkEl = (kind, ov) => (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.makeElementDefaults)
    ? UILayoutConfig.makeElementDefaults(kind, ov)
    : Object.assign({ anchor: 'center', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, zIndex: 0 }, ov || {});

  const WD_SCENES = ['hat', 'cos', 'gender_f', 'wardrobe'];
  const WD_DAILY_SCENES = ['daily', 'daily_quests'];

  CONFIG.ELEMENTS = {
    panel: _mkEl('box'),
    title: _mkEl('text', { anchor: 'top-left' }),
    tabHats: _mkEl('button', { anchor: 'top-center' }),
    tabCostumes: _mkEl('button', { anchor: 'top-center' }),
    mcoinBadge: _mkEl('badge', { anchor: 'top-right' }),
    heroCard: _mkEl('box'),
    heroPreview: _mkEl('box', { anchor: 'center-left' }),
    genderBtn: _mkEl('button', { anchor: 'bottom-right' }),
    equipSummary: _mkEl('text'),
    synergyBadge: _mkEl('badge'),
    itemsGrid: _mkEl('box'),
    backBtn: _mkEl('button', { anchor: 'bottom-left' }),
    closeBtn: _mkEl('button', { anchor: 'bottom-right' }),
    dailyStripBox: _mkEl('box'),
    dailyStripHeader: _mkEl('text', { anchor: 'top-left' }),
    dailyStripClaimBtn: _mkEl('button', { anchor: 'top-right' }),
    dailyStripCells: _mkEl('box')
  };

  if (typeof UILayoutConfig !== 'undefined') {
    if (UILayoutConfig.syncTo) UILayoutConfig.syncTo('wardrobe', CONFIG.ui);
    if (UILayoutConfig.registerModuleElements) {
      UILayoutConfig.registerModuleElements('wardrobe', CONFIG.ELEMENTS, [
        { id: 'panel', label: 'Wardrobe Panel Frame', scenes: WD_SCENES.concat(['daily']), kind: 'box' },
        { id: 'title', label: 'Lemari Arjuna Heading', scenes: WD_SCENES.concat(['daily']), kind: 'text' },
        { id: 'tabHats', label: 'Topi Category Tab', scenes: WD_SCENES, kind: 'button' },
        { id: 'tabCostumes', label: 'Busana Category Tab', scenes: WD_SCENES, kind: 'button' },
        { id: 'mcoinBadge', label: 'M-Coin Balance Badge', scenes: WD_SCENES, kind: 'badge' },
        { id: 'heroCard', label: 'Equipped Hero Banner', scenes: WD_SCENES, kind: 'box' },
        { id: 'heroPreview', label: 'Hero Portrait Box', scenes: WD_SCENES, kind: 'box' },
        { id: 'genderBtn', label: 'Gender Toggle Icon', scenes: WD_SCENES, kind: 'button' },
        { id: 'equipSummary', label: 'Equipped Stats Summary', scenes: WD_SCENES, kind: 'text' },
        { id: 'synergyBadge', label: 'Set Synergy Reward Badge', scenes: WD_SCENES, kind: 'badge' },
        { id: 'itemsGrid', label: 'Cosmetic Catalog 3-Col Grid', scenes: WD_SCENES, kind: 'box' },
        { id: 'backBtn', label: 'Footer Kembali Button', scenes: WD_SCENES, kind: 'button' },
        { id: 'closeBtn', label: 'Footer Tutup Button', scenes: WD_SCENES.concat(['daily']), kind: 'button' },
        { id: 'dailyStripBox', label: '7-Day Daily Strip Card', scenes: WD_DAILY_SCENES, kind: 'box' },
        { id: 'dailyStripHeader', label: 'Login Harian Heading', scenes: WD_DAILY_SCENES, kind: 'text' },
        { id: 'dailyStripClaimBtn', label: 'Claim Daily Reward CTA', scenes: WD_DAILY_SCENES, kind: 'button' },
        { id: 'dailyStripCells', label: '7-Day Rewards Grid', scenes: WD_DAILY_SCENES, kind: 'box' }
      ], {
        label: 'Wardrobe & Daily Strip',
        pasteFile: 'updateJS/66_mcoin_wardrobe.js',
        pasteObject: 'CONFIG.ELEMENTS',
        groupKey: 'wardrobe'
      });
    }
  }

  let activeWardrobeTab = 'hats';

  function getTodayKey() {
    if (typeof dayKey === 'function') {
      return dayKey(new Date());
    }
    if (typeof DayKey !== 'undefined' && DayKey.getDayKey) {
      return DayKey.getDayKey(new Date());
    }
    return new Date().toISOString().slice(0, 10);
  }

  function ensureState(saveObj) {
    const target = saveObj || (typeof S !== 'undefined' ? S : null);
    if (!target || typeof target !== 'object') return null;

    if (typeof target.mcoin !== 'number' || isNaN(target.mcoin)) target.mcoin = 0;
    if (typeof target.mcoinTotal !== 'number' || isNaN(target.mcoinTotal)) {
      target.mcoinTotal = Math.max(0, target.mcoin);
    }

    if (!target.wardrobe || typeof target.wardrobe !== 'object') {
      target.wardrobe = { ownedHats: ['none'], ownedCos: ['none'] };
    }
    if (!Array.isArray(target.wardrobe.ownedHats)) target.wardrobe.ownedHats = ['none'];
    if (!Array.isArray(target.wardrobe.ownedCos)) target.wardrobe.ownedCos = ['none'];
    if (!target.wardrobe.ownedHats.includes('none')) target.wardrobe.ownedHats.unshift('none');
    if (!target.wardrobe.ownedCos.includes('none')) target.wardrobe.ownedCos.unshift('none');

    if (!target.dailyReward || typeof target.dailyReward !== 'object') {
      target.dailyReward = { dayIndex: 0, lastClaimDay: '', claimedCount: 0 };
    }
    if (typeof target.dailyReward.dayIndex !== 'number') target.dailyReward.dayIndex = 0;
    if (typeof target.dailyReward.lastClaimDay !== 'string') target.dailyReward.lastClaimDay = '';
    if (typeof target.dailyReward.claimedCount !== 'number') target.dailyReward.claimedCount = 0;

    if (!target.achClaimed || typeof target.achClaimed !== 'object') {
      target.achClaimed = {};
    }

    return target;
  }

  function getBalance() {
    const s = ensureState();
    return s ? (s.mcoin || 0) : 0;
  }

  function getMonsterCoinValue(enemyType, isBoss) {
    if (isBoss) return CONFIG.monsterCoins.boss;
    return CONFIG.monsterCoins[enemyType] || 1;
  }

  function notifySystemsAfterEconomyChange(mcoinDelta) {
    if (typeof ProgressionSystem !== 'undefined') {
      if (mcoinDelta > 0 && ProgressionSystem.checkUnlocks) {
        ProgressionSystem.checkUnlocks();
      }
      if (ProgressionSystem.refreshHudBadge) {
        ProgressionSystem.refreshHudBadge();
      }
    }
    if (typeof ThetaCompanion !== 'undefined' && ThetaCompanion.onMCoinChanged && mcoinDelta > 0) {
      ThetaCompanion.onMCoinChanged(mcoinDelta);
    }
  }

  function awardMCoin(amount, reason, fxOpts) {
    const gain = Math.max(0, Math.round(Number(amount) || 0));
    if (!gain) return 0;
    const s = ensureState();
    if (!s) return 0;

    s.mcoin = (s.mcoin || 0) + gain;
    s.mcoinTotal = (s.mcoinTotal || 0) + gain;

    if (fxOpts && fxOpts.x != null && fxOpts.y != null && typeof CombatJuice !== 'undefined' && CombatJuice.spawnFloatingText) {
      CombatJuice.spawnFloatingText(fxOpts.x, fxOpts.y, `+${gain} M-Coin`, '#ffd84a', true);
    }
    if (typeof logEvent === 'function') {
      try { logEvent('mcoin_earn', { amount: gain, reason: reason || 'reward' }); } catch (_e) {}
    }
    if (typeof save === 'function') save();
    if (typeof tick === 'function') tick();
    notifySystemsAfterEconomyChange(gain);
    return gain;
  }

  function awardMonsterKill(enemyType, fxOpts) {
    const isBoss = Boolean(fxOpts && fxOpts.isBoss);
    const val = getMonsterCoinValue(enemyType, isBoss);
    if (typeof DG !== 'undefined' && DG) {
      DG.mcoinEarned = (DG.mcoinEarned || 0) + val;
    }
    return awardMCoin(val, `kill_${enemyType}`, fxOpts);
  }

  function spendMCoin(amount, reason) {
    const cost = Math.max(0, Math.round(Number(amount) || 0));
    const s = ensureState();
    if (!s) return { success: false, reason: 'Data save tidak tersedia' };
    if ((s.mcoin || 0) < cost) {
      return { success: false, reason: `M-Coin tidak cukup (Butuh ${cost} M-Coin)` };
    }
    s.mcoin -= cost;
    if (typeof logEvent === 'function') {
      try { logEvent('mcoin_spend', { amount: cost, reason: reason || 'purchase' }); } catch (_e) {}
    }
    if (typeof save === 'function') save();
    if (typeof tick === 'function') tick();
    notifySystemsAfterEconomyChange(0);
    return { success: true, remaining: s.mcoin };
  }

  function getCatalogItem(kind, id) {
    const list = kind === 'hat' ? CONFIG.hats : CONFIG.costumes;
    return list.find(x => x.id === id) || null;
  }

  function isOwned(kind, id) {
    if (!id || id === 'none') return true;
    const s = ensureState();
    if (!s || !s.wardrobe) return false;
    const arr = kind === 'hat' ? s.wardrobe.ownedHats : s.wardrobe.ownedCos;
    return arr.includes(id);
  }

  function equipCosmetic(kind, id) {
    const s = ensureState();
    const item = getCatalogItem(kind, id);
    if (!s || !item) return { success: false, reason: 'Item kostum tidak ditemukan' };
    if (!isOwned(kind, id)) {
      return { success: false, reason: `${item.name} masih terkunci! Beli dengan ${item.price} M-Coin dulu.` };
    }
    if (typeof SETTINGS !== 'undefined' && SETTINGS) {
      if (kind === 'hat') SETTINGS.heroHat = id;
      else SETTINGS.heroCos = id;
      if (typeof saveSettings === 'function') saveSettings();
    }
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
    if (typeof toast === 'function') toast(`Dipakai: ${item.name}`);
    if (typeof save === 'function') save();
    return { success: true, item };
  }

  function buyCosmetic(kind, id) {
    const s = ensureState();
    const item = getCatalogItem(kind, id);
    if (!s || !item) return { success: false, reason: 'Item tidak ditemukan' };
    if (isOwned(kind, id)) {
      return equipCosmetic(kind, id);
    }
    if ((s.mcoin || 0) < item.price) {
      const msg = `M-Coin kurang! Butuh ${item.price} M-Coin (punya ${s.mcoin || 0}).`;
      if (typeof toast === 'function') toast(msg);
      return { success: false, reason: msg };
    }
    const spent = spendMCoin(item.price, `wardrobe_${kind}_${id}`);
    if (!spent.success) return spent;

    const arr = kind === 'hat' ? s.wardrobe.ownedHats : s.wardrobe.ownedCos;
    if (!arr.includes(id)) arr.push(id);

    if (typeof SETTINGS !== 'undefined' && SETTINGS) {
      if (kind === 'hat') SETTINGS.heroHat = id;
      else SETTINGS.heroCos = id;
      if (typeof saveSettings === 'function') saveSettings();
    }
    if (typeof unlockAch === 'function') unlockAch('ach_wd1');
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('correct');
    if (typeof toast === 'function') toast(`Terbeli & Dipakai: ${item.name} (-${item.price} M-Coin)!`);
    if (typeof save === 'function') save();
    notifySystemsAfterEconomyChange(0);
    return { success: true, item, remaining: s.mcoin };
  }

  function syncEquippedWithOwnership() {
    if (typeof SETTINGS === 'undefined' || !SETTINGS) return;
    if (!isOwned('hat', SETTINGS.heroHat || 'none')) SETTINGS.heroHat = 'none';
    if (!isOwned('cos', SETTINGS.heroCos || 'none')) SETTINGS.heroCos = 'none';
    if (typeof saveSettings === 'function') saveSettings();
  }

  function unlockAllCosmetics() {
    const s = ensureState();
    if (!s) return;
    s.wardrobe.ownedHats = CONFIG.hats.map(h => h.id);
    s.wardrobe.ownedCos = CONFIG.costumes.map(c => c.id);
    if (typeof save === 'function') save();
  }

  function resetWardrobe() {
    const s = ensureState();
    if (!s) return;
    s.wardrobe = { ownedHats: ['none'], ownedCos: ['none'] };
    if (typeof SETTINGS !== 'undefined' && SETTINGS) {
      SETTINGS.heroHat = 'none';
      SETTINGS.heroCos = 'none';
      if (typeof saveSettings === 'function') saveSettings();
    }
    if (typeof save === 'function') save();
  }

  function getWardrobeModifiers() {
    const res = {
      moveSpeedMult: 0,
      timeBonus: 0,
      damageMult: 1,
      ptBonusMult: 0,
      dashMult: 0,
      treeRateBonus: 0,
      noHintBonusMult: 0,
      regenPer6Sec: 0,
      setBonusMcoin: 0,
      setName: null,
      hatId: 'none',
      cosId: 'none'
    };
    const rawHat = (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.heroHat) || 'none';
    const rawCos = (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.heroCos) || 'none';
    const hatId = isOwned('hat', rawHat) ? rawHat : 'none';
    const cosId = isOwned('cos', rawCos) ? rawCos : 'none';
    res.hatId = hatId;
    res.cosId = cosId;

    [getCatalogItem('hat', hatId), getCatalogItem('cos', cosId)].forEach(item => {
      if (!item || !item.perk) return;
      const p = item.perk;
      if (p.moveSpeedMult) res.moveSpeedMult += p.moveSpeedMult;
      if (p.timeBonus) res.timeBonus += p.timeBonus;
      if (p.damageMult) res.damageMult *= p.damageMult;
      if (p.ptBonusMult) res.ptBonusMult += p.ptBonusMult;
      if (p.dashMult) res.dashMult += p.dashMult;
      if (p.treeRateBonus) res.treeRateBonus += p.treeRateBonus;
      if (p.noHintBonusMult) res.noHintBonusMult += p.noHintBonusMult;
      if (p.regenPer6Sec) res.regenPer6Sec += p.regenPer6Sec;
    });

    const syn = CONFIG.setSynergies.find(s => s.hat === hatId && s.cos === cosId);
    if (syn) {
      res.setBonusMcoin = syn.bonusMcoinOnClear || 1;
      res.setName = syn.name;
    }
    return res;
  }

  // ------------------- 7-DAY DAILY REWARDS -------------------
  function canClaimDailyReward() {
    const s = ensureState();
    if (!s || !s.dailyReward) return false;
    return s.dailyReward.lastClaimDay !== getTodayKey();
  }

  function claimDailyReward() {
    const s = ensureState();
    if (!s) return { success: false, reason: 'Save belum siap' };
    if (!canClaimDailyReward()) {
      if (typeof toast === 'function') toast('Hadiah Harian hari ini sudah diklaim! Kembali besok.');
      return { success: false, reason: 'Sudah diklaim hari ini' };
    }
    const idx = Math.max(0, (s.dailyReward.dayIndex || 0) % CONFIG.dailyRewards.length);
    const rew = CONFIG.dailyRewards[idx];
    s.dailyReward.lastClaimDay = getTodayKey();
    s.dailyReward.dayIndex = (idx + 1) % CONFIG.dailyRewards.length;
    s.dailyReward.claimedCount = (s.dailyReward.claimedCount || 0) + 1;

    if (rew.mat > 0) s.mat = (s.mat || 0) + rew.mat;
    awardMCoin(rew.mcoin, `daily_login_day_${rew.day}`);

    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
    const bonusText = rew.mat > 0 ? ` + ${rew.mat} Serpihan` : '';
    if (typeof toast === 'function') toast(`Hadiah Login ${rew.label}: +${rew.mcoin} M-Coin${bonusText}!`);
    notifySystemsAfterEconomyChange(0);
    return { success: true, reward: rew };
  }

  function getDailyRewardStripHtml() {
    const s = ensureState();
    const canClaim = canClaimDailyReward();
    const curIdx = s && s.dailyReward ? (s.dailyReward.dayIndex || 0) % CONFIG.dailyRewards.length : 0;
    const coinIco = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG)
      ? MathgicIcons.getMCoinSVG(13) : '';
    const giftIco = (typeof ico === 'function') ? ico('gift', 16, '#f4d64b') : '';

    const cells = CONFIG.dailyRewards.map((r, i) => {
      const done = (!canClaim && i < curIdx) || (canClaim && i < curIdx) || (s && s.dailyReward.claimedCount > 0 && !canClaim && curIdx === 0);
      const isCurrent = canClaim && i === curIdx;
      const border = isCurrent ? '2px solid #ffd84a' : (done ? '1px solid #1fd0c4' : '1px solid rgba(244,214,75,0.24)');
      const bg = isCurrent ? 'rgba(244,214,75,0.18)' : (done ? 'rgba(31,208,196,0.14)' : 'rgba(255,255,255,0.03)');
      return `<div style="padding:4px 2px;background:${bg};border:${border};border-radius:4px;text-align:center">
        <div style="font-size:8.5px;font-weight:700;color:${isCurrent ? '#ffd84a' : (done ? '#1fd0c4' : '#9eb4b8')}">${done ? 'DIKLAIM' : `H-${r.day}`}</div>
        <div style="margin:1px 0;font-size:11px;font-weight:800;color:#fff2b4;display:inline-flex;align-items:center;gap:2px">${coinIco}+${r.mcoin}</div>
        ${r.mat > 0 ? `<div style="font-size:8.5px;color:#6bcb77;font-weight:700">+${r.mat} Kristal</div>` : ''}
      </div>`;
    }).join('');

    const u = CONFIG.ui || {};
    const stripCols = Math.max(1, Math.round(u.loginStripCols || 7));
    const stripGap = Math.max(2, Math.round((u.gridGapPx != null ? u.gridGapPx : 6) * 0.65));
    const curReward = CONFIG.dailyRewards[curIdx];
    return `<div data-ui-el="wardrobe.dailyStripBox" style="background:rgba(4,16,24,0.92);border:1.5px solid ${canClaim ? '#f4d64b' : 'rgba(31,208,196,0.35)'};border-radius:6px;padding:6px 9px;margin-bottom:5px;text-align:left">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
        <div data-ui-el="wardrobe.dailyStripHeader">
          <b style="color:#f4d64b;font-size:12px;display:inline-flex;align-items:center;gap:5px">${giftIco} Login Harian (Hari 7: +25M &amp; +3 Serpihan)</b>
        </div>
        ${canClaim
          ? `<button class="wood" data-ui-el="wardrobe.dailyStripClaimBtn" onclick="MCoinWardrobe.claimDailyReward();if(typeof InfiniteProgression!=='undefined')InfiniteProgression.openDailyQuests()" style="padding:3px 10px;font-size:10.5px;font-weight:700;background:linear-gradient(135deg,#f4d64b,#c89c28);color:#031119;border-color:#f4d64b">Klaim H-${curReward.day} (+${curReward.mcoin}M)</button>`
          : `<span data-ui-el="wardrobe.dailyStripClaimBtn" style="font-size:10.5px;color:#1fd0c4;font-weight:700">Diklaim Hari Ini</span>`}
      </div>
      <div data-ui-el="wardrobe.dailyStripCells" style="display:grid;grid-template-columns:repeat(${stripCols},minmax(0,1fr));gap:${stripGap}px">${cells}</div>
    </div>`;
  }

  function toggleHeroGender() {
    if (typeof SETTINGS !== 'undefined' && SETTINGS) {
      SETTINGS.heroGender = SETTINGS.heroGender === 'f' ? 'm' : 'f';
      if (typeof saveSettings === 'function') saveSettings();
    }
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
    openWardrobe(activeWardrobeTab);
  }

  // ------------------- COMPACT WARDROBE BOUTIQUE MODAL -------------------
  function openWardrobe(tab) {
    ensureState();
    if (tab && ['hats', 'costumes', 'all'].includes(tab)) {
      activeWardrobeTab = tab;
    } else if (!['hats', 'costumes', 'all'].includes(activeWardrobeTab)) {
      activeWardrobeTab = 'hats';
    }
    const bal = getBalance();
    const curGender = (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.heroGender === 'f') ? 'f' : 'm';
    const curHat = (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.heroHat) || 'none';
    const curCos = (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.heroCos) || 'none';
    const effHat = isOwned('hat', curHat) ? curHat : 'none';
    const effCos = isOwned('cos', curCos) ? curCos : 'none';
    const mods = getWardrobeModifiers();

    const coinIco = (typeof MathgicIcons !== 'undefined' && MathgicIcons.getMCoinSVG)
      ? MathgicIcons.getMCoinSVG(14) : '';
    const wIco = (typeof ico === 'function') ? ico('wardrobe', 17, '#5c2f10') : '';
    const lockIco = (typeof ico === 'function') ? ico('lock', 11, 'currentColor') : '';
    const chkIco = (typeof ico === 'function') ? ico('check', 11, '#2d633b') : '';
    const genderIco = (typeof ico === 'function')
      ? ico(curGender === 'f' ? 'genderFemale' : 'genderMale', 15, curGender === 'f' ? '#ff9eb5' : '#7ec8e3')
      : '';
    const rarityInk = (r) => r === 'LEGENDARIS' ? '#7a4f0d' : (r === 'EPIK' ? '#6b2e75' : (r === 'LANGKA' ? '#234975' : '#634328'));

    const u = CONFIG.ui || {};
    const cPad = Number(u.cardPaddingPx != null ? u.cardPaddingPx : 6);
    const cPadY = Math.max(2, cPad - 1);
    const gCols = Math.max(1, Math.round(Number(u.gridCols || 3)));
    const gGap = Number(u.gridGapPx != null ? u.gridGapPx : 6);
    const prevSz = Math.max(28, Math.round(Number(u.previewSizePx || 54)));
    const panelStyle = (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.buildPanelStyleAttr)
      ? UILayoutConfig.buildPanelStyleAttr(u) : '';

    const heroPreviewSvg = (typeof Sprites !== 'undefined' && Sprites.getSVG)
      ? Sprites.getSVG(curGender === 'f' ? 'arjuna_f' : 'arjuna_m', { hat: effHat, cos: effCos, face: 'f' }, Math.max(28, prevSz - 6))
      : '';

    const activeHatObj = getCatalogItem('hat', effHat);
    const activeCosObj = getCatalogItem('cos', effCos);
    const ownedHatsCount = CONFIG.hats.filter(h => h.id !== 'none' && isOwned('hat', h.id)).length;
    const ownedCosCount = CONFIG.costumes.filter(c => c.id !== 'none' && isOwned('cos', c.id)).length;

    const tabs = [
      { id: 'hats', label: `Topi (${ownedHatsCount}/5)`, el: 'wardrobe.tabHats' },
      { id: 'costumes', label: `Busana (${ownedCosCount}/5)`, el: 'wardrobe.tabCostumes' }
    ];
    const tabHtml = tabs.map(t => `<button class="wood" data-ui-el="${t.el}" onclick="MCoinWardrobe.openWardrobe('${t.id}')" style="display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;line-height:1.2;min-height:26px;font-size:10.5px;padding:3px 10px;min-width:90px;font-variant-numeric:tabular-nums;${activeWardrobeTab === t.id ? 'background:#234975!important;border:2px solid #152c47!important;color:#fff7de!important;font-weight:700;' : 'opacity:0.86'}">${t.label}</button>`).join('');

    const renderCosmeticCard = (kind, item) => {
      const owned = isOwned(kind, item.id);
      const equipped = (kind === 'hat' ? effHat : effCos) === item.id;
      const canBuy = bal >= item.price;
      const previewOpts = kind === 'hat' ? { hat: item.id, cos: 'none', face: 'f' } : { hat: 'none', cos: item.id, face: 'f' };
      const miniSvg = (typeof Sprites !== 'undefined' && Sprites.getSVG)
        ? Sprites.getSVG(curGender === 'f' ? 'arjuna_f' : 'arjuna_m', previewOpts, 32)
        : '';

      let actionBtn = '';
      if (equipped) {
        actionBtn = `<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#2d633b">${chkIco} Dipakai</span>`;
      } else if (owned) {
        actionBtn = `<button class="wood" onclick="MCoinWardrobe.equipCosmetic('${kind}','${item.id}');MCoinWardrobe.openWardrobe('${activeWardrobeTab}')" style="display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;line-height:1.2;min-height:22px;height:auto!important;font-size:10px;padding:2px 9px;background:#234975!important;border-color:#152c47!important;color:#fff7de!important">Pakai</button>`;
      } else {
        const disabledStyle = canBuy
          ? 'background:#2d633b!important;color:#fff7de!important;border-color:#1e4528!important;'
          : 'background:#d2bd94!important;border-color:#9e8560!important;color:#634328!important;cursor:not-allowed;box-shadow:none!important;';
        actionBtn = `<button class="wood" ${canBuy ? '' : 'disabled'} onclick="MCoinWardrobe.buyCosmetic('${kind}','${item.id}');MCoinWardrobe.openWardrobe('${activeWardrobeTab}')" style="font-size:9.5px;padding:2px 7px;display:inline-flex;align-items:center;justify-content:center;gap:3px;white-space:nowrap;line-height:1.2;min-height:22px;height:auto!important;font-variant-numeric:tabular-nums;${disabledStyle}">${lockIco} Beli ${item.price}M</button>`;
      }

      const cardStyle = (!owned && !canBuy)
        ? 'background:#e2cfb0;border:2px solid #a48a64;opacity:0.82;'
        : `background:#f6ead0;border:2px solid ${equipped ? '#2d633b' : (owned ? '#234975' : '#8b5e3c')};`;

      return `<div class="card" style="margin:0;padding:${cPadY}px ${cPad}px;${cardStyle}border-radius:0;display:flex;flex-direction:column;justify-content:space-between;text-align:left;gap:3px">
        <div style="display:flex;gap:6px;align-items:center">
          <div style="width:34px;height:34px;flex-shrink:0;display:grid;place-items:center;background:#e6d2aa;border:2px solid #8b5e3c;border-radius:0;image-rendering:pixelated">${miniSvg}</div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:3px">
              <span style="font-size:8px;font-weight:700;color:${owned ? rarityInk(item.rarity) : '#634328'};text-transform:uppercase">${item.rarity}</span>
              ${!owned ? `<span style="font-size:9px;font-weight:800;color:#7a4f0d;display:inline-flex;align-items:center;gap:2px;font-variant-numeric:tabular-nums">${coinIco}${item.price}</span>` : ''}
            </div>
            <b style="font-size:10.5px;color:#2a180c;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.name}</b>
            <div style="font-size:9.5px;color:#234975;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.perkText}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:3px;border-top:1px dashed #b99968">
          <span style="font-size:9px;color:${owned ? '#2d633b' : '#634328'};font-weight:700">${owned ? 'Dimiliki' : 'Terkunci'}</span>
          ${actionBtn}
        </div>
      </div>`;
    };

    const list = [];
    if (activeWardrobeTab === 'costumes') {
      CONFIG.costumes.forEach(c => list.push(renderCosmeticCard('cos', c)));
    } else {
      CONFIG.hats.forEach(h => list.push(renderCosmeticCard('hat', h)));
    }
    const bodyGrid = `<div data-ui-el="wardrobe.itemsGrid" style="display:grid;grid-template-columns:repeat(${gCols},minmax(0,1fr));gap:${gGap}px">${list.join('')}</div>`;
    const synergyHtml = mods.setName
      ? `<div class="wd-synergy-badge" data-ui-el="wardrobe.synergyBadge" style="display:inline-block;margin-top:2px;padding:1px 6px;border-radius:0;background:#e6f0df;border:2px solid #2d633b;font-size:9.5px;color:#2d633b;font-weight:700">Set Aktif: ${mods.setName} (+1 M-Coin/Clear)</div>`
      : '';
    const rawBackHtml = (typeof ProgressionSystem !== 'undefined' && ProgressionSystem.getBackButtonHtml)
      ? ProgressionSystem.getBackButtonHtml() : '';
    const backHtml = rawBackHtml ? rawBackHtml.replace('<button class="wood"', '<button class="wood" data-ui-el="wardrobe.backBtn"') : '';

    let html = `<div class="ui-fixed-panel" data-ui-el="wardrobe.panel"${panelStyle ? ` style="${panelStyle}"` : ''}>
      <div style="flex-shrink:0;margin-bottom:5px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:nowrap">
          <h3 class="ui-panel-title" data-ui-el="wardrobe.title" style="margin:0;display:inline-flex;align-items:center;gap:6px;font-size:15px;color:#5c2f10">${wIco} Lemari Arjuna</h3>
          <div style="display:flex;align-items:center;gap:5px">${tabHtml}</div>
          <div data-ui-el="wardrobe.mcoinBadge" style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;background:#3b2415;border:2px solid #8b5e3c;border-radius:0;font-weight:800;font-size:12px;color:#ffd84a;font-family:var(--f-math,'Perfect DOS VGA 437',monospace);font-variant-numeric:tabular-nums">${coinIco} ${bal} M-Coin</div>
        </div>
      </div>
      <div class="ui-fixed-body" style="justify-content:space-between">
        <div data-ui-el="wardrobe.heroCard" style="display:flex;gap:8px;align-items:center;background:#f6ead0;border:2px solid #8b5e3c;border-radius:0;padding:5px 8px;text-align:left">
          <div data-ui-el="wardrobe.heroPreview" style="position:relative;width:${prevSz}px;height:${prevSz}px;flex-shrink:0;display:grid;place-items:center;background:#e6d2aa;border:2px solid #5c3a21;border-radius:0;image-rendering:pixelated">
            ${heroPreviewSvg}
            <button type="button" id="wardrobe-gender-btn" data-ui-el="wardrobe.genderBtn" onclick="MCoinWardrobe.toggleHeroGender()" title="Ganti Gender Arjuna" aria-label="Ganti Gender Arjuna" style="position:absolute;bottom:1px;right:1px;width:20px;height:20px;padding:0;min-width:0;display:grid;place-items:center;border-radius:0;background:#3b2415;border:1px solid ${curGender === 'f' ? '#ff9eb5' : '#7ec8e3'};cursor:pointer">${genderIco}</button>
          </div>
          <div data-ui-el="wardrobe.equipSummary" style="flex:1;min-width:0">
            <div style="font-size:10.5px;color:#2a180c;margin-bottom:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>Topi:</b> ${activeHatObj ? activeHatObj.name : '-'} <small style="color:#234975">(${activeHatObj ? activeHatObj.perkText : ''})</small></div>
            <div style="font-size:10.5px;color:#2a180c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>Busana:</b> ${activeCosObj ? activeCosObj.name : '-'} <small style="color:#234975">(${activeCosObj ? activeCosObj.perkText : ''})</small></div>
            ${synergyHtml}
          </div>
        </div>
        ${bodyGrid}
      </div>
      <div class="ui-fixed-footer">${backHtml}<button class="wood" data-ui-el="wardrobe.closeBtn" onclick="cl()">Tutup</button></div>
    </div>`;

    if (typeof FieldWindow !== 'undefined' && FieldWindow.shouldWrap && FieldWindow.shouldWrap('wardrobe')) {
      html = FieldWindow.wrapHtml('wardrobe', html);
    }

    if (typeof pn === 'function') pn(html);
    if (typeof UILayoutConfig !== 'undefined' && UILayoutConfig.applyElements) {
      UILayoutConfig.applyElements();
    }
  }

  return {
    CONFIG,
    ensureState,
    getBalance,
    getMonsterCoinValue,
    awardMCoin,
    awardMonsterKill,
    spendMCoin,
    getCatalogItem,
    isOwned,
    buyCosmetic,
    equipCosmetic,
    syncEquippedWithOwnership,
    unlockAllCosmetics,
    resetWardrobe,
    getWardrobeModifiers,
    toggleHeroGender,
    canClaimDailyReward,
    claimDailyReward,
    getDailyRewardStripHtml,
    openWardrobe
  };
})();

if (typeof window !== 'undefined') window.MCoinWardrobe = MCoinWardrobe;
if (typeof globalThis !== 'undefined') globalThis.MCoinWardrobe = MCoinWardrobe;
if (typeof module !== 'undefined' && module.exports) module.exports = MCoinWardrobe;
