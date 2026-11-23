// updateJS/63_economy_progression.js
// Expanded Economy, Relic Equipment, and Trigonometric Skill Tree Engine
// Adheres to Global Code Architecture: Centralized CONFIG, Zero Magic Numbers, Dynamic Modularity.

const EconomyProgression = (() => {
  const CONFIG = {
    SELL_VALUE_RATIO: 0.60,
    MAX_INVENTORY_CAPACITY: 24,
    SKILL_TIER_COSTS: [30, 65, 120],
    SKILL_MCOIN_COSTS: [8, 16, 28],
    RESPEC_COST: 40,
    RESPEC_MCOIN_COST: 15,
    BASE_GRACE_DAYS: 2,
    BASE_SHRINE_RATE: 0.35,
    COMPANION_SHRINE_RATE: 0.50,
    LEGACY_ITEM_ALIASES: {
      relic_potion: 'rel_time_potion',
      relic_shield: 'rel_angle_charm',
      relic_heart: 'rel_heal_crystal',
      relic_cloak: 'rel_astral_robe'
    },
    SLOT_LABELS: {
      consumable: 'Konsumsi',
      head: 'Kepala',
      body: 'Tubuh',
      accessory: 'Aksesori'
    },
    RELIC_CATALOG: [
      { id: 'rel_time_potion', name: 'Ramuan Waktu', slot: 'consumable', price: 15, sell: 9, mcoinPrice: 5, mcoinSell: 3, tier: 1, desc: '+5s jeda perhitungan di dungeon' },
      { id: 'rel_angle_charm', name: 'Jimat Sudut', slot: 'accessory', price: 25, sell: 15, mcoinPrice: 10, mcoinSell: 6, tier: 1, desc: 'Menghalau 1 serangan salah hitung' },
      { id: 'rel_heal_crystal', name: 'Kristal Pemulih', slot: 'accessory', price: 20, sell: 12, mcoinPrice: 8, mcoinSell: 5, tier: 1, desc: 'Pulihkan 30 HP saat HP < 25%' },
      { id: 'rel_astral_robe', name: 'Jubah Astral', slot: 'body', price: 50, sell: 30, mcoinPrice: 18, mcoinSell: 10, tier: 1, desc: '+20% kecepatan gerak di dungeon' },
      { id: 'rel_trig_compass', name: 'Kompas Trigonometri', slot: 'accessory', price: 40, sell: 24, mcoinPrice: 15, mcoinSell: 9, tier: 2, desc: 'Tingkatkan peluang kuil rahasia hingga 50%' },
      { id: 'rel_pyth_bow', name: 'Busur Pythagoras', slot: 'head', price: 60, sell: 36, mcoinPrice: 22, mcoinSell: 13, tier: 2, desc: '+25% bonus poin pada soal segitiga siku-siku' },
      { id: 'rel_radian_ring', name: 'Cincin Radian', slot: 'accessory', price: 45, sell: 27, mcoinPrice: 16, mcoinSell: 9, tier: 2, desc: '+30% Serpihan dari konversi radian' },
      { id: 'rel_cos_lens', name: 'Kacamata Kosinus', slot: 'head', price: 55, sell: 33, mcoinPrice: 20, mcoinSell: 12, tier: 2, desc: 'Tampilkan petunjuk sisi segitiga' },
      { id: 'rel_eudoxus_crown', name: 'Mahkota Eudoxus', slot: 'head', price: 90, sell: 54, mcoinPrice: 36, mcoinSell: 21, tier: 3, desc: 'Kebal terhadap jebakan pertama tiap lantai' },
      { id: 'rel_icarus_wing', name: 'Sayap Icarus', slot: 'body', price: 85, sell: 51, mcoinPrice: 32, mcoinSell: 19, tier: 3, desc: 'Jarak dash bertambah 50%' },
      { id: 'rel_khwarizmi_codex', name: 'Kodeks Al-Khwarizmi', slot: 'accessory', price: 100, sell: 60, mcoinPrice: 40, mcoinSell: 24, tier: 3, desc: '+1 Grace Day otomatis pada runtutan harian' },
      { id: 'rel_yggdrasil_leaf', name: 'Daun Yggdrasil', slot: 'body', price: 110, sell: 66, mcoinPrice: 45, mcoinSell: 27, tier: 3, desc: 'Regenerasi 1 HP tiap 4 detik saat menjelajah' }
    ],
    SKILL_TREE_BRANCHES: {
      sinus: {
        id: 'sinus',
        name: 'Cabang Sinus (Presisi & Waktu)',
        nodes: [
          { id: 'sin_1', name: 'Langkah Tangkas', tier: 1, desc: '+1.5 detik waktu berpikir' },
          { id: 'sin_2', name: 'Busur Pembidik', tier: 2, desc: '+15% poin untuk jawaban tanpa Bisikan Kodeks' },
          { id: 'sin_3', name: 'Cahaya Sinusoidal', tier: 3, desc: 'Serangan benar memicu ledakan area' }
        ]
      },
      cosinus: {
        id: 'cosinus',
        name: 'Cabang Cosinus (Ketahanan & Perisai)',
        nodes: [
          { id: 'cos_1', name: 'Dinding Siku', tier: 1, desc: 'Kurangi kerusakan monster sebesar 15%' },
          { id: 'cos_2', name: 'Benteng Proyeksi', tier: 2, desc: 'Koreksi otomatis 1 kesalahan per dungeon' },
          { id: 'cos_3', name: 'Aegis Sudut Apit', tier: 3, desc: 'Peluang 30% menangkis serangan musuh' }
        ]
      },
      tangen: {
        id: 'tangen',
        name: 'Cabang Tangen (Kemakmuran & Hadiah)',
        nodes: [
          { id: 'tan_1', name: 'Penimbun Kemiringan', tier: 1, desc: '+20% Serpihan dari peti harta' },
          { id: 'tan_2', name: 'Gradien Berkah', tier: 2, desc: '+25% hadiah misi harian' },
          { id: 'tan_3', name: 'Puncak Pencerahan', tier: 3, desc: 'Dua kali lipat Serpihan saat mengalahkan Boss' }
        ]
      }
    }
  };

  function resolveItemId(id) {
    return CONFIG.LEGACY_ITEM_ALIASES[id] || id;
  }

  function findCatalogItem(id) {
    const canon = resolveItemId(id);
    return CONFIG.RELIC_CATALOG.find(r => r.id === canon) || null;
  }

  function pushOwnedEntry(b, item, count) {
    const qty = Math.max(1, Number(count) || 1);
    if (item.slot === 'consumable') {
      const existing = b.owned.find(o => o.id === item.id);
      if (existing) {
        existing.qty = (existing.qty || 1) + qty;
        return existing;
      }
      if (b.owned.length >= CONFIG.MAX_INVENTORY_CAPACITY) return null;
      const stack = { uid: `${item.id}_${Date.now()}_${Math.floor(Math.random() * 1000)}`, id: item.id, name: item.name, slot: item.slot, sellValue: item.sell, qty };
      b.owned.push(stack);
      return stack;
    }
    let last = null;
    for (let i = 0; i < qty; i++) {
      if (b.owned.length >= CONFIG.MAX_INVENTORY_CAPACITY) break;
      last = { uid: `${item.id}_${Date.now()}_${b.owned.length}_${i}`, id: item.id, name: item.name, slot: item.slot, sellValue: item.sell };
      b.owned.push(last);
    }
    return last;
  }

  function migrateLegacyInventory(b) {
    if (!b) return;
    if (!Array.isArray(b.owned)) b.owned = [];
    if (b.inventory !== undefined) {
      if (Array.isArray(b.inventory)) {
        b.inventory.forEach(entry => {
          if (!entry || !entry.id) return;
          const cat = findCatalogItem(entry.id);
          const canonId = cat ? cat.id : resolveItemId(entry.id);
          if (b.owned.some(o => o.uid === entry.uid)) return;
          if (cat && cat.slot === 'consumable') {
            pushOwnedEntry(b, cat, entry.qty || 1);
          } else {
            b.owned.push(Object.assign({}, entry, { id: canonId }));
          }
        });
      } else if (b.inventory && typeof b.inventory === 'object') {
        Object.keys(b.inventory).forEach(rawId => {
          const qty = Number(b.inventory[rawId]) || 0;
          if (qty <= 0) return;
          const cat = findCatalogItem(rawId);
          if (cat) pushOwnedEntry(b, cat, qty);
        });
      }
      delete b.inventory;
    }
  }

  /**
   * Migrates any legacy save object to the unified Bartle economy schema.
   */
  function migrateSave(saveObj) {
    if (!saveObj || typeof saveObj !== 'object') return saveObj;
    if (!saveObj.bartle || typeof saveObj.bartle !== 'object') saveObj.bartle = {};
    const b = saveObj.bartle;
    migrateLegacyInventory(b);
    if (!b.equipment) b.equipment = { head: null, body: null, accessory: null };
    if (!b.skills) b.skills = { sinus: 0, cosinus: 0, tangen: 0 };
    if (b.freeRespecs === undefined) b.freeRespecs = 1;
    return saveObj;
  }

  /**
   * Ensures the persistent economy state exists in save object S.
   */
  function ensureEconomyState() {
    if (typeof S === 'undefined' || !S) return null;
    migrateSave(S);
    return S.bartle;
  }

  function getOwnedCount(rawId, includeEquipped = false) {
    const b = ensureEconomyState();
    if (!b) return 0;
    const canon = resolveItemId(rawId);
    let total = b.owned.reduce((acc, o) => acc + (o.id === canon ? (o.qty || 1) : 0), 0);
    if (includeEquipped && b.equipment) {
      ['head', 'body', 'accessory'].forEach(slot => {
        if (b.equipment[slot] && b.equipment[slot].id === canon) total++;
      });
    }
    return total;
  }

  function consumeConsumable(rawId) {
    const b = ensureEconomyState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };
    const canon = resolveItemId(rawId);
    const idx = b.owned.findIndex(o => o.id === canon && o.slot === 'consumable');
    if (idx === -1) return { success: false, reason: 'Item habis' };
    const item = b.owned[idx];
    const curQty = item.qty || 1;
    if (curQty > 1) {
      item.qty = curQty - 1;
    } else {
      b.owned.splice(idx, 1);
    }
    if (typeof save === 'function') save();
    return { success: true, item, remaining: Math.max(0, curQty - 1) };
  }

  function getCombatModifiers() {
    if (typeof S === 'undefined' || !S || !S.bartle) {
      return {
        extraThinkTime: 0, noHintBonusMult: 0, splashOnCorrect: false,
        damageMult: 1, cosAutoFix: false, blockChance: 0,
        chestBonusMult: 1, questRewardMult: 1, bossShardMult: 1,
        angleShield: false, healCrystal: false, moveSpeedMult: 1,
        shrineRate: CONFIG.BASE_SHRINE_RATE, pythBonus: 1, radianShardBonus: false,
        showSideHints: false, trapImmuneOnce: false, dashMult: 1,
        extraGraceDay: 0, regenPer4Sec: false, timePotions: 0
      };
    }
    const b = ensureEconomyState();
    const eq = b.equipment || {};
    const sk = b.skills || {};
    const equippedIds = new Set(
      ['head', 'body', 'accessory'].map(s => eq[s] && resolveItemId(eq[s].id)).filter(Boolean)
    );
    return {
      extraThinkTime: (sk.sinus || 0) >= 1 ? 1.5 : 0,
      noHintBonusMult: (sk.sinus || 0) >= 2 ? 0.15 : 0,
      splashOnCorrect: (sk.sinus || 0) >= 3,
      damageMult: (sk.cosinus || 0) >= 1 ? 0.85 : 1,
      cosAutoFix: (sk.cosinus || 0) >= 2,
      blockChance: (sk.cosinus || 0) >= 3 ? 0.30 : 0,
      chestBonusMult: (sk.tangen || 0) >= 1 ? 1.20 : 1,
      questRewardMult: (sk.tangen || 0) >= 2 ? 1.25 : 1,
      bossShardMult: (sk.tangen || 0) >= 3 ? 2 : 1,
      angleShield: equippedIds.has('rel_angle_charm'),
      healCrystal: equippedIds.has('rel_heal_crystal'),
      moveSpeedMult: equippedIds.has('rel_astral_robe') ? 1.20 : 1,
      shrineRate: equippedIds.has('rel_trig_compass') ? CONFIG.COMPANION_SHRINE_RATE : CONFIG.BASE_SHRINE_RATE,
      pythBonus: equippedIds.has('rel_pyth_bow') ? 1.25 : 1,
      radianShardBonus: equippedIds.has('rel_radian_ring'),
      showSideHints: equippedIds.has('rel_cos_lens'),
      trapImmuneOnce: equippedIds.has('rel_eudoxus_crown'),
      dashMult: equippedIds.has('rel_icarus_wing') ? 1.50 : 1,
      extraGraceDay: equippedIds.has('rel_khwarizmi_codex') ? 1 : 0,
      regenPer4Sec: equippedIds.has('rel_yggdrasil_leaf'),
      timePotions: getOwnedCount('rel_time_potion', false)
    };
  }

  /**
   * Purchases a relic from the shop using M-Coin (when opts.currency === 'mcoin') or Serpihan.
   * @param {string} relicId
   * @param {object} opts
   */
  function buyRelic(relicId, opts) {
    const relic = findCatalogItem(relicId);
    if (!relic) return { success: false, reason: 'Relik tidak ditemukan' };
    const b = ensureEconomyState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };

    const useMCoin = Boolean(opts && opts.currency === 'mcoin');
    const cost = useMCoin ? (relic.mcoinPrice || Math.max(4, Math.ceil(relic.price / 3))) : relic.price;
    const bal = useMCoin ? (S.mcoin || 0) : (S.mat || 0);
    if (bal < cost) {
      return { success: false, reason: useMCoin ? `M-Coin tidak mencukupi (Butuh ${cost})` : 'Serpihan tidak mencukupi' };
    }
    const existingConsumable = relic.slot === 'consumable' && b.owned.find(o => o.id === relic.id);
    if (!existingConsumable && b.owned.length >= CONFIG.MAX_INVENTORY_CAPACITY) {
      return { success: false, reason: 'Tas ransel penuh' };
    }

    if (useMCoin) {
      if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.spendMCoin) {
        const sp = MCoinWardrobe.spendMCoin(cost, `relic_${relic.id}`);
        if (!sp.success) return sp;
      } else {
        S.mcoin = (S.mcoin || 0) - cost;
      }
    } else {
      S.mat -= cost;
    }
    const entry = pushOwnedEntry(b, relic, 1);

    if (typeof logEvent === 'function') {
      try {
        logEvent('relic_purchase', { relic_id: relic.id, price: cost, currency: useMCoin ? 'mcoin' : 'mat' });
      } catch (e) {}
    }

    if (typeof save === 'function') save();
    return { success: true, relic, entry, remainingShards: S.mat, remainingMCoin: S.mcoin || 0 };
  }

  /**
   * Sells an item from the owned inventory for M-Coin or Serpihan.
   * @param {string} itemUid
   * @param {object} opts
   */
  function sellItem(itemUid, opts) {
    const b = ensureEconomyState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };

    const idx = b.owned.findIndex(item => item.uid === itemUid);
    if (idx === -1) return { success: false, reason: 'Item tidak ditemukan di tas' };

    const item = b.owned[idx];
    const catItem = findCatalogItem(item.id);
    const useMCoin = Boolean(opts && opts.currency === 'mcoin');
    const sellGain = useMCoin
      ? (catItem ? (catItem.mcoinSell || Math.max(2, Math.floor((catItem.mcoinPrice || 6) * CONFIG.SELL_VALUE_RATIO))) : 3)
      : (item.sellValue || Math.floor((catItem?.price || 10) * CONFIG.SELL_VALUE_RATIO));

    if (item.slot === 'consumable' && (item.qty || 1) > 1) {
      item.qty -= 1;
    } else {
      b.owned.splice(idx, 1);
    }
    if (useMCoin) {
      if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.awardMCoin) {
        MCoinWardrobe.awardMCoin(sellGain, `sell_${item.id}`);
      } else {
        S.mcoin = (S.mcoin || 0) + sellGain;
        S.mcoinTotal = (S.mcoinTotal || 0) + sellGain;
      }
    } else {
      S.mat = (S.mat || 0) + sellGain;
    }

    if (typeof logEvent === 'function') {
      try {
        logEvent('item_sold', { item_id: item.id, gain: sellGain, currency: useMCoin ? 'mcoin' : 'mat' });
      } catch (e) {}
    }

    if (typeof save === 'function') save();
    return { success: true, item, sellGain, remainingShards: S.mat, remainingMCoin: S.mcoin || 0 };
  }

  /**
   * Equips a relic from the owned bag into an active equipment slot.
   * @param {string} itemUid
   */
  function equipItem(itemUid) {
    const b = ensureEconomyState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };

    const item = b.owned.find(i => i.uid === itemUid);
    if (!item) return { success: false, reason: 'Item tidak ditemukan' };
    if (!['head', 'body', 'accessory'].includes(item.slot)) {
      return { success: false, reason: 'Item ini bukan peralatan yang dapat dipakai' };
    }

    // Unequip current item in that slot if present
    const curEquipped = b.equipment[item.slot];
    if (curEquipped) {
      b.owned.push(curEquipped);
    }

    // Remove from owned bag and place into equipment slot
    b.owned = b.owned.filter(i => i.uid !== itemUid);
    b.equipment[item.slot] = item;

    if (typeof save === 'function') save();
    return { success: true, slot: item.slot, equipped: item };
  }

  /**
   * Unequips an item from a slot back into owned bag.
   * @param {string} slot - 'head', 'body', or 'accessory'
   */
  function unequipItem(slot) {
    const b = ensureEconomyState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };
    if (!b.equipment[slot]) return { success: false, reason: 'Slot kosong' };
    if (b.owned.length >= CONFIG.MAX_INVENTORY_CAPACITY) {
      return { success: false, reason: 'Tas penuh, tidak dapat melepas perlengkapan' };
    }

    const item = b.equipment[slot];
    b.equipment[slot] = null;
    b.owned.push(item);

    if (typeof save === 'function') save();
    return { success: true, slot, unequipped: item };
  }

  /**
   * Unlocks the next tier in a skill tree branch.
   * @param {string} branchName - 'sinus', 'cosinus', or 'tangen'
   * @param {object} opts
   */
  function upgradeSkill(branchName, opts) {
    const b = ensureEconomyState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };
    const curLevel = b.skills[branchName] || 0;
    if (curLevel >= 3) return { success: false, reason: 'Keahlian telah mencapai tingkat maksimum' };

    const useMCoin = Boolean(opts && opts.currency === 'mcoin');
    const cost = useMCoin ? CONFIG.SKILL_MCOIN_COSTS[curLevel] : CONFIG.SKILL_TIER_COSTS[curLevel];
    const bal = useMCoin ? (S.mcoin || 0) : (S.mat || 0);
    if (bal < cost) {
      return { success: false, reason: `${useMCoin ? 'M-Coin' : 'Serpihan'} tidak mencukupi (Butuh ${cost})` };
    }

    if (useMCoin) {
      if (typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.spendMCoin) {
        const sp = MCoinWardrobe.spendMCoin(cost, `skill_${branchName}`);
        if (!sp.success) return sp;
      } else {
        S.mcoin = (S.mcoin || 0) - cost;
      }
    } else {
      S.mat -= cost;
    }
    b.skills[branchName] = curLevel + 1;

    if (typeof logEvent === 'function') {
      try {
        logEvent('skill_upgrade', { branch: branchName, new_level: b.skills[branchName], cost, currency: useMCoin ? 'mcoin' : 'mat' });
      } catch (e) {}
    }

    if (typeof save === 'function') save();
    return { success: true, branch: branchName, level: b.skills[branchName], cost };
  }

  /**
   * Resets all unlocked skill nodes and refunds invested currency.
   */
  function respecSkills(opts) {
    const b = ensureEconomyState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };

    const useMCoin = Boolean(opts && opts.currency === 'mcoin');
    const table = useMCoin ? CONFIG.SKILL_MCOIN_COSTS : CONFIG.SKILL_TIER_COSTS;
    const respecCost = useMCoin ? CONFIG.RESPEC_MCOIN_COST : CONFIG.RESPEC_COST;

    let totalInvested = 0;
    Object.keys(b.skills).forEach(branch => {
      const lvl = b.skills[branch] || 0;
      for (let i = 0; i < lvl; i++) {
        totalInvested += table[i];
      }
    });

    const isFree = (b.freeRespecs || 0) > 0;
    const bal = useMCoin ? (S.mcoin || 0) : (S.mat || 0);
    if (!isFree && bal < respecCost) {
      return { success: false, reason: `${useMCoin ? 'M-Coin' : 'Serpihan'} tidak cukup untuk reset keahlian` };
    }

    if (!isFree) {
      if (useMCoin) S.mcoin -= respecCost;
      else S.mat -= respecCost;
    } else {
      b.freeRespecs = Math.max(0, (b.freeRespecs || 1) - 1);
    }

    const refund = Math.floor(totalInvested * CONFIG.SELL_VALUE_RATIO);
    if (useMCoin) {
      if (refund > 0 && typeof MCoinWardrobe !== 'undefined' && MCoinWardrobe.awardMCoin) {
        MCoinWardrobe.awardMCoin(refund, 'respec_refund');
      } else {
        S.mcoin = (S.mcoin || 0) + refund;
      }
    } else {
      S.mat = (S.mat || 0) + refund;
    }

    b.skills = { sinus: 0, cosinus: 0, tangen: 0 };

    if (typeof save === 'function') save();
    return { success: true, refund, remainingShards: S.mat, remainingMCoin: S.mcoin || 0, freeRespecUsed: isFree };
  }

  return {
    CONFIG,
    resolveItemId,
    migrateSave,
    ensureEconomyState,
    getOwned: () => (ensureEconomyState() ? S.bartle.owned : []),
    getOwnedCount,
    consumeConsumable,
    getCombatModifiers,
    buyRelic,
    sellItem,
    equipItem,
    unequipItem,
    upgradeSkill,
    respecSkills,
    getCatalog: () => CONFIG.RELIC_CATALOG,
    getSkillTree: () => CONFIG.SKILL_TREE_BRANCHES
  };
})();

if (typeof window !== 'undefined') {
  window.EconomyProgression = EconomyProgression;
}
if (typeof globalThis !== 'undefined') {
  globalThis.EconomyProgression = EconomyProgression;
}
if (typeof global !== 'undefined') {
  global.EconomyProgression = EconomyProgression;
}
