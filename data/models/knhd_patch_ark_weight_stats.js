/**
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — PATCH v1.4.7 (ARK SEPARATE 200+ DOMESTIC LEVEL & WEIGHT SYSTEM)
 * Module: data/models/knhd_patch_ark_weight_stats.js
 * Nội dung:
 *  1. Tách biệt rạch ròi Cấp Thuần Hóa Gốc (tamedBaseLevel) và Cấp Cày EXP (domesticLevel).
 *  2. Trần Cấp Cày EXP mặc định tối đa +200 Lv, thiết kế sẵn hàm mở khóa trần cao hơn trong tương lai.
 *  3. Tính 100% khối lượng người chơi (túi đồ + trang bị) đè lên Thú khi cưỡi + hiển thị đầy đủ trên UI.
 *  4. Cộng điểm chỉ số nhân % theo Post-Tame Base Stat (cho phép cộng cả SPD cho Thú Bay).
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  const ARK_BALANCE = {
    RIDER_BASE_BODY_WEIGHT: 0,
    DEFAULT_MAX_DOMESTIC_LEVELS: 200,
    GLOBAL_BONUS_DOMESTIC_CAP: 0,

    CREATURE_WEIGHT_REDUCTION: {
      ankylo:       { metal: 0.15, iron: 0.15, flint: 0.25, crystal: 0.25, stone: 0.5 },
      doedicurus:   { stone: 0.15, sand: 0.25 },
      castoroides:  { wood: 0.2, thatch: 0.5, fiber: 0.5 },
      giant_beaver: { wood: 0.2, thatch: 0.5, fiber: 0.5 },
      mammoth:      { wood: 0.25, thatch: 0.5 },
      argentavis:   { metal: 0.5, iron: 0.5, obsidian: 0.5, crystal: 0.5, stone: 0.5, polymer: 0.5, alloy: 0.5 },
      quetzal:      { metal: 0.5, iron: 0.5, obsidian: 0.5, crystal: 0.5, stone: 0.5, alloy: 0.5 },
      dunkleosteus: { metal: 0.25, iron: 0.25, oil: 0.25, stone: 0.5, crystal: 0.5, obsidian: 0.5 },
      therizino:    { wood: 0.5, fiber: 0.5 }
    },

    PER_LEVEL_GAIN_PCT: {
      hp: 0.054,
      sta: 0.10,
      oxy: 0.10,
      food: 0.10,
      weight: 0.04,
      atk: 0.017,
      spd: 0.015
    },

    ROLE_MODIFIERS: {
      flyer_scout:   { hp: 0.85, weight: 0.85, atk: 0.90, sta: 1.15, spd: 0.85 },
      flyer_hauler:  { hp: 1.05, weight: 1.45, atk: 1.00, sta: 1.10, spd: 0.85 },
      gatherer:      { hp: 1.00, weight: 1.50, atk: 1.10, sta: 1.00, spd: 1.00 },
      apex_predator: { hp: 1.15, weight: 1.00, atk: 1.20, sta: 1.00, spd: 1.00 },
      tank:          { hp: 1.40, weight: 1.25, atk: 0.85, sta: 1.00, spd: 1.00 },
      aquatic:       { hp: 1.10, weight: 1.15, atk: 1.10, sta: 1.20, spd: 1.05 }
    }
  };

  function getCreatureMaxDomesticCap(creature) {
    const baseCap = (creature && Number(creature.maxDomesticLevelCap)) || ARK_BALANCE.DEFAULT_MAX_DOMESTIC_LEVELS;
    const extraIndividual = (creature && Number(creature.bonusDomesticCap)) || 0;
    const extraGlobal = Number(ARK_BALANCE.GLOBAL_BONUS_DOMESTIC_CAP) || 0;
    return Math.max(1, Math.floor(baseCap + extraIndividual + extraGlobal));
  }

  function unlockCreatureDomesticCap(creature, newOrAddedCap, isAdditive = true) {
    if (!creature) return 0;
    const current = getCreatureMaxDomesticCap(creature);
    if (isAdditive) {
      creature.bonusDomesticCap = (Number(creature.bonusDomesticCap) || 0) + Math.max(0, Math.floor(newOrAddedCap));
    } else {
      creature.maxDomesticLevelCap = Math.max(current, Math.floor(newOrAddedCap));
    }
    ensureArkBaseStats(creature);
    return getCreatureMaxDomesticCap(creature);
  }

  function getDomesticExpRequired(domesticLvl, maxCap = ARK_BALANCE.DEFAULT_MAX_DOMESTIC_LEVELS) {
    const d = Math.max(0, Math.floor(Number(domesticLvl) || 0));
    if (d >= maxCap) return Infinity;
    const lateScale = d > 100 ? Math.pow((d - 100) / 25, 2) * 180 : 0;
    return Math.round(15 + Math.pow(d, 2.05) * 9 + d * 18 + lateScale);
  }

  function getCreatureRole(creature, spec) {
    const id = String((creature && (creature.creatureId || creature.speciesId)) || (spec && spec.id) || '').toLowerCase();
    if (/pteranodon|cyber_ptera|recon_drone/.test(id)) return 'flyer_scout';
    if (/argentavis|quetzal|fire_drake|ice_wyvern/.test(id)) return 'flyer_hauler';
    if (/ankylo|beaver|castor|mammoth|woolly_rhino/.test(id)) return 'gatherer';
    if (/trex|spino|allosaurus|carno|aether_rex|mecha_spino/.test(id)) return 'apex_predator';
    if (/triceratops|stego|giant_turtle|aether_trike/.test(id)) return 'tank';
    if (/megalodon|plesio|tusoteuthis|sarco|electric_ray/.test(id)) return 'aquatic';
    return null;
  }

  function ensureArkBaseStats(creature) {
    if (!creature) return;
    if (!creature.arkLevelUps) {
      creature.arkLevelUps = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };
    }
    const maxCap = getCreatureMaxDomesticCap(creature);
    const spentPts = Object.values(creature.arkLevelUps).reduce((a, b) => a + (Number(b) || 0), 0);
    const unspent = Number(creature.pendingPts ?? creature.statPoints ?? creature.unspentPoints ?? 0);

    if (creature.tamedBaseLevel == null) {
      const curLv = Number(creature.lv ?? creature.level ?? 1);
      creature.tamedBaseLevel = Math.max(1, curLv - spentPts - unspent);
    }
    if (creature.domesticLevel == null) {
      creature.domesticLevel = Math.min(maxCap, spentPts + unspent);
    }
    if (creature.domesticExp == null) {
      creature.domesticExp = Number(creature.exp || 0);
    }
    creature.domesticNextExp = getDomesticExpRequired(creature.domesticLevel, maxCap);

    if (!creature.arkBaseStats) {
      creature.arkBaseStats = {
        hp: Number(creature.baseMaxHp || creature.baseHp || creature.maxHp || 500),
        sta: Number(creature.baseMaxSta || creature.baseSta || creature.maxSta || 150),
        oxy: Number(creature.baseMaxOxy || creature.baseOxy || creature.maxOxy || 100),
        food: Number(creature.baseMaxFood || creature.baseFood || creature.maxFood || 100),
        weight: Number(creature.baseMaxWeight || creature.baseWeight || creature.maxWeight || 250),
        atk: Number(creature.baseAtk || creature.atk || creature.damage || 35),
        spd: Number(creature.baseSpd || creature.spd || creature.speed || 100)
      };
    }

    creature.spentStatPoints = spentPts;
    creature.allocatedCount = spentPts;
    creature.statPoints = unspent;
    creature.unspentPoints = unspent;
    creature.pendingPts = unspent;
    creature.level = creature.tamedBaseLevel + spentPts;
    creature.lv = creature.level;
    creature.exp = creature.domesticExp;
    creature.nextExp = creature.domesticNextExp;
    creature.maxExp = Number.isFinite(creature.domesticNextExp) ? creature.domesticNextExp : creature.maxExp || 999999;
  }

  function recalculateCreatureStatsARK(creature, spec) {
    if (!creature) return;
    ensureArkBaseStats(creature);
    const b = creature.arkBaseStats;
    const up = creature.arkLevelUps;
    const roleKey = getCreatureRole(creature, spec);
    const rm = (roleKey && ARK_BALANCE.ROLE_MODIFIERS[roleKey]) || {};
    const g = ARK_BALANCE.PER_LEVEL_GAIN_PCT;

    const oldMaxHp = creature.maxHp || b.hp;
    const oldMaxSta = creature.maxSta || b.sta;
    const newMaxHp = Math.round(b.hp * (1 + (up.hp || 0) * g.hp * (rm.hp || 1)));
    const newMaxSta = Math.round(b.sta * (1 + (up.sta || 0) * g.sta * (rm.sta || 1)));
    const newMaxOxy = Math.round(b.oxy * (1 + (up.oxy || 0) * g.oxy));
    const newMaxFood = Math.round(b.food * (1 + (up.food || 0) * g.food));
    const newMaxWeight = Math.round(b.weight * (1 + (up.weight || 0) * g.weight * (rm.weight || 1)));
    const newAtk = Math.round(b.atk * (1 + (up.atk || 0) * g.atk * (rm.atk || 1)));
    const newSpd = Math.min(540, Math.round(b.spd * (1 + (up.spd || 0) * g.spd * (rm.spd || 1))));

    creature.maxHp = newMaxHp;
    if (newMaxHp > oldMaxHp) creature.hp = Math.min(newMaxHp, (creature.hp || 0) + (newMaxHp - oldMaxHp));
    else creature.hp = Math.min(newMaxHp, creature.hp || newMaxHp);

    creature.maxSta = newMaxSta;
    if (newMaxSta > oldMaxSta) creature.sta = Math.min(newMaxSta, (creature.sta || 0) + (newMaxSta - oldMaxSta));
    else creature.sta = Math.min(newMaxSta, creature.sta || newMaxSta);

    creature.maxOxy = newMaxOxy;
    creature.oxy = Math.min(newMaxOxy, creature.oxy !== undefined ? creature.oxy : newMaxOxy);
    creature.maxFood = newMaxFood;
    creature.food = Math.min(newMaxFood, creature.food !== undefined ? creature.food : newMaxFood);
    creature.maxWeight = newMaxWeight;
    creature.atk = newAtk;
    creature.spd = newSpd;

    const spentPts = Object.values(up).reduce((a, v) => a + (Number(v) || 0), 0);
    creature.spentStatPoints = spentPts;
    creature.allocatedCount = spentPts;
    creature.level = creature.tamedBaseLevel + spentPts;
    creature.lv = creature.level;
  }

  function initNewlyTamedCreatureARK(creature, postTameLevel) {
    if (!creature) return;
    const baseLvl = Math.max(1, Math.floor(Number(postTameLevel || creature.lv || creature.level || 1)));
    const maxCap = getCreatureMaxDomesticCap(creature);

    creature.tamedBaseLevel = baseLvl;
    creature.domesticLevel = 0;
    creature.domesticExp = 0;
    creature.domesticNextExp = getDomesticExpRequired(0, maxCap);
    creature.statPoints = 0;
    creature.unspentPoints = 0;
    creature.pendingPts = 0;
    creature.spentStatPoints = 0;
    creature.allocatedCount = 0;
    creature.arkLevelUps = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };

    creature.arkBaseStats = {
      hp: Number(creature.maxHp || creature.hp || 500),
      sta: Number(creature.maxSta || creature.sta || 150),
      oxy: Number(creature.maxOxy || creature.oxy || 100),
      food: Number(creature.maxFood || creature.food || 100),
      weight: Number(creature.maxWeight || 250),
      atk: Number(creature.atk || creature.damage || 35),
      spd: Number(creature.spd || creature.speed || 100)
    };
    recalculateCreatureStatsARK(creature);
  }

  function grantCreatureDomesticExpARK(creature, amount) {
    if (!creature || !amount || amount <= 0) return { leveledUp: false, levelsGained: 0 };
    ensureArkBaseStats(creature);
    const maxCap = getCreatureMaxDomesticCap(creature);

    if (creature.domesticLevel >= maxCap) {
      creature.domesticExp = 0;
      creature.domesticNextExp = Infinity;
      creature.exp = 0;
      creature.nextExp = Infinity;
      return { leveledUp: false, levelsGained: 0, maxed: true, maxCap };
    }

    creature.domesticExp += Number(amount);
    let gained = 0;
    while (
      creature.domesticLevel < maxCap &&
      creature.domesticExp >= getDomesticExpRequired(creature.domesticLevel, maxCap)
    ) {
      const req = getDomesticExpRequired(creature.domesticLevel, maxCap);
      creature.domesticExp -= req;
      creature.domesticLevel += 1;
      creature.pendingPts = Number(creature.pendingPts || 0) + 1;
      creature.statPoints = creature.pendingPts;
      creature.unspentPoints = creature.pendingPts;
      gained += 1;
    }

    creature.domesticNextExp = creature.domesticLevel >= maxCap ? Infinity : getDomesticExpRequired(creature.domesticLevel, maxCap);
    if (creature.domesticLevel >= maxCap) creature.domesticExp = 0;
    creature.exp = creature.domesticExp;
    creature.nextExp = creature.domesticNextExp;
    if (Number.isFinite(creature.domesticNextExp)) creature.maxExp = creature.domesticNextExp;
    creature.level = creature.tamedBaseLevel + creature.spentStatPoints;
    creature.lv = creature.level;

    return {
      leveledUp: gained > 0,
      levelsGained: gained,
      domesticLevel: creature.domesticLevel,
      maxCap,
      statPoints: creature.pendingPts
    };
  }

  function allocateCreatureStatARK(creature, stat, amount, spec) {
    if (!creature) return 0;
    ensureArkBaseStats(creature);
    const valid = ['hp', 'sta', 'oxy', 'food', 'weight', 'atk', 'spd'];
    if (!valid.includes(stat)) return 0;
    const avail = (creature.pendingPts || 0) + (creature.statPts || 0);
    if (avail <= 0) return 0;
    const want = amount === 'max' ? avail : Math.max(1, Number(amount) || 1);
    let spent = 0;
    if (!creature.stats) creature.stats = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0, def: 0 };

    for (let i = 0; i < want; i++) {
      if ((creature.pendingPts || 0) > 0) creature.pendingPts -= 1;
      else if ((creature.statPts || 0) > 0) creature.statPts -= 1;
      else break;
      creature.arkLevelUps[stat] = (creature.arkLevelUps[stat] || 0) + 1;
      creature.stats[stat] = (creature.stats[stat] || 0) + 1;
      spent += 1;
    }
    creature.statPoints = creature.pendingPts;
    creature.unspentPoints = creature.pendingPts;
    recalculateCreatureStatsARK(creature, spec);
    return spent;
  }

  function resetCreatureStatsARK(creature, spec) {
    if (!creature) return { ok: false, refunded: 0 };
    ensureArkBaseStats(creature);
    const total = Object.values(creature.arkLevelUps).reduce((a, b) => a + (Number(b) || 0), 0);
    if (total <= 0) return { ok: false, msg: 'Thú chưa cộng điểm nào!', refunded: 0 };
    creature.arkLevelUps = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };
    creature.stats = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0, def: 0 };
    creature.pendingPts = (creature.pendingPts || 0) + total;
    creature.statPoints = creature.pendingPts;
    creature.unspentPoints = creature.pendingPts;
    recalculateCreatureStatsARK(creature, spec);
    return { ok: true, refunded: total };
  }

  function getItemEffectiveWeight(item, creature) {
    if (!item) return 0;
    const unitW = Number(item.weight ?? item.w ?? 0);
    const qty = Number(item.count ?? item.qty ?? item.amount ?? 1);
    let totalW = unitW * qty;

    if (creature) {
      const speciesKey = String(creature.speciesId || creature.creatureId || creature.id || creature.name || '').toLowerCase();
      const itemKey = String(item.id || item.type || item.category || item.name || '').toLowerCase();

      for (const [sp, rules] of Object.entries(ARK_BALANCE.CREATURE_WEIGHT_REDUCTION)) {
        if (speciesKey.includes(sp)) {
          for (const [mat, mult] of Object.entries(rules)) {
            if (itemKey.includes(mat)) {
              totalW *= mult;
              break;
            }
          }
          break;
        }
      }
    }
    return totalW;
  }

  function getPlayerEquippedWeight(player) {
    if (!player) return 0;
    let eq = 0;
    if (player.weaponId && player.weaponId !== 'fists') eq += 4.5;
    if (player.armorId) eq += 8.0;
    return eq;
  }

  function getInvWeightWithRules(inv, creature) {
    const T = global.KNG && global.KNG.Taming;
    let total = 0;
    Object.entries(inv || {}).forEach(([id, q]) => {
      if (q <= 0) return;
      const unitW = (T && T.getItemWeight) ? T.getItemWeight(id) : 0.6;
      total += getItemEffectiveWeight({ id, weight: unitW, qty: q }, creature);
    });
    return Math.round(total * 10) / 10;
  }

  function getPlayerTotalWeightARK(player, inv) {
    const invW = getInvWeightWithRules(inv, null);
    const eqW = getPlayerEquippedWeight(player);
    return Math.round((ARK_BALANCE.RIDER_BASE_BODY_WEIGHT + invW + eqW) * 10) / 10;
  }

  function getMountWeightBreakdownARK(pet, player, playerInv, isMounted) {
    const petInvWeight = pet ? getInvWeightWithRules(pet.inv, pet) : 0;
    const riderWeight = isMounted ? getPlayerTotalWeightARK(player, playerInv) : 0;
    const totalWeight = Math.round((petInvWeight + riderWeight) * 10) / 10;
    const maxWeight = Math.max(1, Number((pet && pet.maxWeight) || 250));
    return {
      petInvWeight,
      riderWeight,
      totalWeight,
      maxWeight,
      pct: Math.min(100, Math.round((totalWeight / maxWeight) * 100))
    };
  }

  global.KNG.ArkWeightStats = {
    ARK_BALANCE,
    getCreatureMaxDomesticCap,
    unlockCreatureDomesticCap,
    getDomesticExpRequired,
    getCreatureRole,
    ensureArkBaseStats,
    recalculateCreatureStatsARK,
    initNewlyTamedCreatureARK,
    grantCreatureDomesticExpARK,
    allocateCreatureStatARK,
    resetCreatureStatsARK,
    getItemEffectiveWeight,
    getPlayerEquippedWeight,
    getPlayerTotalWeightARK,
    getMountWeightBreakdownARK
  };
})(typeof window !== 'undefined' ? window : globalThis);
