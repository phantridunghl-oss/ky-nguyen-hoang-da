/**
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — v1.5.0 (KNHD_ARK_CORE)
 * Module: data/models/knhd_patch_ark_weight_stats.js
 * Exports: window.KNG.ArkWeightStats & window.KNHD_ARK_CORE
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  const ARK_BALANCE = {
    RIDER_BASE_BODY_WEIGHT: 0,
    DEFAULT_MAX_DOMESTIC_LEVELS: 200,
    GLOBAL_BONUS_DOMESTIC_CAP: 0,

    CREATURE_WEIGHT_REDUCTION: {
      ankylo:       { metal: 0.25, iron: 0.25, gold: 0.25, stone: 0.25, flint: 0.25, limestone: 0.25, granite: 0.25, lava_stone: 0.25, crystal: 0.25, obsidian: 0.25, sulfur: 0.25, alloy: 0.25 },
      doedicurus:   { stone: 0.15, sand: 0.25 },
      castoroides:  { wood: 0.25, thatch: 0.25, bamboo: 0.25, resin: 0.25, fiber: 0.5 },
      giant_beaver: { wood: 0.25, thatch: 0.25, bamboo: 0.25, resin: 0.25, fiber: 0.5 },
      mammoth:      { wood: 0.25, thatch: 0.25, bamboo: 0.25, resin: 0.25, stone: 0.5 },
      argentavis:   { stone: 0.5, flint: 0.5, limestone: 0.5, granite: 0.5, lava_stone: 0.5, metal: 0.5, iron: 0.5, gold: 0.5, alloy: 0.5, crystal: 0.5, obsidian: 0.5, sulfur: 0.5 },
      quetzal:      { stone: 0.5, flint: 0.5, limestone: 0.5, granite: 0.5, lava_stone: 0.5, metal: 0.5, iron: 0.5, gold: 0.5, alloy: 0.5, crystal: 0.5, obsidian: 0.5, sulfur: 0.5 },
      dunkleosteus: { metal: 0.25, iron: 0.25, oil: 0.25, stone: 0.5, crystal: 0.5, obsidian: 0.5 },
      therizino:    { wood: 0.5, fiber: 0.5 }
    },

    PER_LEVEL_GAIN_PCT: {
      hp: 0.054,
      sta: 0.10,
      oxy: 0.10,
      food: 0.10,
      weight: 0.04,
      atk: 0.022,
      spd: 0.012
    },

    ROLE_MODIFIERS: {
      flyer_scout:   { hp: 0.85, weight: 0.85, atk: 0.90, sta: 1.15, spd: 0.85 },
      flyer_hauler:  { hp: 1.05, weight: 1.45, atk: 1.00, sta: 1.10, spd: 0.85 },
      gatherer:      { hp: 1.00, weight: 1.50, atk: 1.10, sta: 1.00, spd: 1.00 },
      apex_predator: { hp: 1.15, weight: 1.00, atk: 1.20, sta: 1.00, spd: 1.00 },
      tank:          { hp: 1.40, weight: 1.25, atk: 0.85, sta: 1.00, spd: 1.00 },
      aquatic:       { hp: 1.10, weight: 1.15, atk: 1.10, sta: 1.20, spd: 1.05 }
    },

    FOOD_TABLE: {
      kibble_exceptional: { prio: 12, foodRestore: 100, diet: 'both' },
      kibble_superior:    { prio: 11, foodRestore: 80,  diet: 'both' },
      kibble:             { prio: 10, foodRestore: 75,  diet: 'both' },
      kibble_regular:     { prio: 9,  foodRestore: 65,  diet: 'both' },
      kibble_basic:       { prio: 8,  foodRestore: 50,  diet: 'both' },
      prime_meat:         { prio: 8,  foodRestore: 58,  diet: 'carnivore' },
      meat:               { prio: 6,  foodRestore: 20,  diet: 'carnivore' },
      fish:               { prio: 5,  foodRestore: 18,  diet: 'carnivore' },
      cooked_meat:        { prio: 4,  foodRestore: 44,  diet: 'carnivore' },
      berry:              { prio: 5,  foodRestore: 14,  diet: 'herbivore' },
      energy_core:        { prio: 10, foodRestore: 60,  diet: 'mecha' },
      oil:                { prio: 6,  foodRestore: 35,  diet: 'mecha' },
      tech_scrap:         { prio: 4,  foodRestore: 20,  diet: 'mecha' }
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

  function ensureArkBaseStats(creature, spec) {
    if (!creature) return;
    if (!creature.arkLevelUps) {
      creature.arkLevelUps = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };
    }
    const sp = spec || (global.KNG && global.KNG.CREATURE_MAP && global.KNG.CREATURE_MAP[creature.creatureId]) || {};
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
      const ptb = computePostTameBaseARK(sp, creature.tamedBaseLevel || 1, (creature.eff != null ? creature.eff / 100 : 0.9), creature.imprintPct || (creature.imprinted ? 100 : 0));
      creature.arkBaseStats = {
        hp: Number(ptb.hp || creature.baseMaxHp || creature.maxHp || 500),
        sta: Number(ptb.sta || creature.baseMaxSta || creature.maxSta || 150),
        oxy: Number(ptb.oxy || creature.baseMaxOxy || creature.maxOxy || 100),
        food: Number(ptb.food || creature.baseMaxFood || creature.maxFood || 100),
        weight: Number(ptb.weight || creature.baseMaxWeight || creature.maxWeight || 250),
        atk: Number(ptb.atk || creature.baseAtk || creature.atk || 35),
        // ARK Movement Speed rule: postTameBaseSpeed is ALWAYS 100% of species base speed!
        spd: Math.round(Number(sp.spd || creature.baseSpd || creature.spd || 100))
      };
    } else if (sp.spd) {
      // Lock base speed strictly to species base speed (100%) on existing saves too
      creature.arkBaseStats.spd = Math.round(Number(sp.spd));
    }
    creature.postTameBase = Object.assign({}, creature.arkBaseStats);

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
    const sp = spec || (global.KNG && global.KNG.CREATURE_MAP && global.KNG.CREATURE_MAP[creature.creatureId]) || {};
    ensureArkBaseStats(creature, sp);
    const b = creature.arkBaseStats;
    const up = creature.arkLevelUps;
    const roleKey = getCreatureRole(creature, sp);
    const rm = (roleKey && ARK_BALANCE.ROLE_MODIFIERS[roleKey]) || {};
    const g = ARK_BALANCE.PER_LEVEL_GAIN_PCT;

    const newMaxHp = Math.round(b.hp * (1 + (up.hp || 0) * g.hp * (rm.hp || 1)));
    const newMaxSta = Math.round(b.sta * (1 + (up.sta || 0) * g.sta * (rm.sta || 1)));
    const newMaxOxy = Math.round(b.oxy * (1 + (up.oxy || 0) * g.oxy));
    const newMaxFood = Math.round(b.food * (1 + (up.food || 0) * g.food));
    const newMaxWeight = Math.round(b.weight * (1 + (up.weight || 0) * g.weight * (rm.weight || 1)));
    const newAtk = Math.round(b.atk * (1 + (up.atk || 0) * g.atk * (rm.atk || 1)));
    // Movement speed ONLY increases when player manually levels `up.spd` (cap 155% / 175% / 190% by sizeTier)
    const tier = sp.sizeTier || 2;
    const spdCapMult = tier >= 3 ? 1.55 : tier === 2 ? 1.75 : 1.90;
    const rawSpdMult = 1 + (up.spd || 0) * g.spd;
    const clampedSpdMult = Math.min(spdCapMult, rawSpdMult);
    const baseSpd = Math.round(Number(sp.spd || b.spd || 100));
    const newSpd = Math.round(baseSpd * clampedSpdMult);

    creature.maxHp = newMaxHp;
    creature.hp = Math.min(newMaxHp, creature.hp !== undefined ? creature.hp : newMaxHp);
    creature.maxSta = newMaxSta;
    creature.sta = Math.min(newMaxSta, creature.sta !== undefined ? creature.sta : newMaxSta);
    creature.maxOxy = newMaxOxy;
    creature.oxy = Math.min(newMaxOxy, creature.oxy !== undefined ? creature.oxy : newMaxOxy);
    creature.maxFood = newMaxFood;
    creature.food = Math.min(newMaxFood, creature.food !== undefined ? creature.food : newMaxFood);
    creature.maxWeight = newMaxWeight;
    creature.atk = newAtk;
    creature.spd = newSpd;
    creature.spdPct = Math.round(clampedSpdMult * 100);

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
    if (T && typeof T.getInvWeight === 'function') {
      const cid = creature ? (creature.creatureId || creature.speciesId || creature.id) : null;
      return T.getInvWeight(inv, cid);
    }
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
    const baseMaxW = Math.max(1, Number((pet && pet.maxWeight) || 250));
    const wMult = (global.KNG && global.KNG.getWorldRates && Number(global.KNG.getWorldRates().weightMult)) || 1.0;
    const maxWeight = Math.max(1, Math.round(baseMaxW * Math.max(0.5, wMult)));
    return {
      petInvWeight,
      riderWeight,
      totalWeight,
      maxWeight,
      pct: Math.min(100, Math.round((totalWeight / maxWeight) * 100))
    };
  }

  // =========================================================================
  // 5. THÚ XỈU (TORPOR) & ĐỒNG HỒ ĐẾM NGƯỢC THỜI GIAN TỈNH LẠI
  // =========================================================================
  function getTorporDrainRate(creature) {
    const sp = (creature && creature.spec) || (global.KNG && global.KNG.CREATURE_MAP && creature && global.KNG.CREATURE_MAP[creature.creatureId]) || {};
    const cid = String((sp && sp.id) || (creature && creature.creatureId) || '').toLowerCase();
    const tier = Math.max(1, Math.min(4, Number(sp.sizeTier) || 2));
    const baseSleepSec = tier === 1 ? 110 : tier === 2 ? 180 : tier === 3 ? 260 : 320;
    const fastDrainMult = (cid === 'giganotosaurus' || cid === 'therizinosaurus') ? 1.6 : 1.0;
    const maxT = Math.max(50, Number(creature && creature.maxTorpor) || 100);
    const mult = (global.KNG && global.KNG.getWorldRates && Number(global.KNG.getWorldRates().torporDrain)) || 1.0;
    return Math.max(0.25, (maxT / baseSleepSec) * fastDrainMult * mult);
  }

  function getTorporWakeupSeconds(creature) {
    if (!creature) return 0;
    const torp = Math.max(0, Number(creature.torpor) || 0);
    if (torp <= 0) return 0;
    const hold = Math.max(0, Number(creature.narcoticHoldSec) || 0);
    return Math.max(0, Math.ceil(torp / getTorporDrainRate(creature)) + Math.ceil(hold));
  }

  function feedNarcoticToSleeping(creature, itemId) {
    if (!creature) return { added: 0, wakeupSec: 0 };
    const id = String(itemId || 'narcotic');
    const items = (global.KNG && global.KNG.ITEMS) || {};
    const it = items[id];
    const maxT = Math.max(1, Number(creature.maxTorpor) || 100);
    const baseFill = id === 'narcotic' ? Math.round(80 + maxT * 0.14) : ((it && Number(it.torporFill)) || 0);
    if (baseFill <= 0) return { added: 0, wakeupSec: getTorporWakeupSeconds(creature) };
    const before = Math.max(0, Number(creature.torpor) || 0);
    const after = Math.min(maxT, before + baseFill);
    creature.torpor = after;
    if (id === 'narcotic') {
      creature.narcoticHoldSec = Math.max(Number(creature.narcoticHoldSec) || 0, 4.0);
    }
    creature.wakeupSec = getTorporWakeupSeconds(creature);
    return { added: Math.round((after - before) * 10) / 10, wakeupSec: creature.wakeupSec, fillAmount: baseFill };
  }

  function tickSleepingTorpor(creature, dt) {
    if (!creature) return { woke: false, wakeupSec: 0, torpor: 0 };
    let step = Math.max(0, Number(dt) || 0);
    if ((Number(creature.narcoticHoldSec) || 0) > 0) {
      const hold = Number(creature.narcoticHoldSec);
      const used = Math.min(step, hold);
      creature.narcoticHoldSec = Math.max(0, hold - used);
      step -= used;
    }
    if (step > 0) {
      if (creature.torpor > 0) {
        creature.torpor = Math.max(0, creature.torpor - getTorporDrainRate(creature) * step);
      } else {
        creature.torpor = 0;
      }
    }
    if (creature.torpor <= 0) {
      const wasSleeping = !!creature.sleeping;
      creature.sleeping = false;
      creature.wakeupSec = 0;
      return { woke: wasSleeping, wakeupSec: 0, torpor: 0 };
    }
    creature.wakeupSec = getTorporWakeupSeconds(creature);
    return { woke: false, wakeupSec: creature.wakeupSec, torpor: creature.torpor };
  }

  // =========================================================================
  // 6. HỆ THỐNG GIẢM ĐỘ NO (FOOD DRAIN) & TỰ ĐỘNG ĂN ĐÚNG KHẨU VỊ (AUTO-EAT)
  // =========================================================================
  function getDietCategory(creature, spec) {
    const sp = spec || (creature && creature.spec) || (global.KNG && global.KNG.CREATURE_MAP && creature && global.KNG.CREATURE_MAP[creature.creatureId]) || {};
    if (global.KNG && global.KNG.getSpeciesDietGroup) return global.KNG.getSpeciesDietGroup(sp);
    if (sp.mecha || (creature && creature.mecha) || sp.diet === 'mecha') return 'mecha';
    if (sp.diet === 'herb' || sp.diet === 'passive' || sp.diet === 'herbivore') return 'herbivore';
    if (sp.diet === 'omnivore' || sp.id === 'cave_bear' || sp.id === 'dodo' || sp.id === 'giant_frog') return 'omnivore';
    return 'carnivore';
  }

  function isFoodAllowedForDiet(itemId, diet) {
    if (!itemId || itemId === 'narcotic' || itemId === 'narcoberry' || itemId === 'stimberry') return false;
    const entry = ARK_BALANCE.FOOD_TABLE[itemId];
    if (!entry) return false;
    if (diet === 'mecha') return entry.diet === 'mecha';
    if (diet === 'omnivore') return entry.diet === 'carnivore' || entry.diet === 'herbivore' || entry.diet === 'both';
    return entry.diet === diet || entry.diet === 'both';
  }

  function pickBestFoodFromInv(inv, diet) {
    if (!inv) return null;
    const d = (diet === 'herbivore' || diet === 'omnivore' || diet === 'mecha') ? diet : 'carnivore';
    const table = ARK_BALANCE.FOOD_TABLE;
    let bestId = null;
    let bestCost = Infinity;
    for (const [id, entry] of Object.entries(table)) {
      if ((Number(inv[id]) || 0) <= 0) continue;
      if (!isFoodAllowedForDiet(id, d)) continue;
      // Economy order: eat COMMON food FIRST (meat/fish/berry), save precious Kibble for LAST!
      const isKibble = id.startsWith('kibble');
      const isPrime = id === 'prime_meat' || id === 'energy_core';
      const costScore = isKibble ? (1000 + (entry.prio || 0)) : isPrime ? (500 + (entry.prio || 0)) : (entry.foodRestore || 20);
      if (costScore < bestCost) {
        bestCost = costScore;
        bestId = id;
      }
    }
    return bestId;
  }

  function tickCreatureFoodAndAutoEat(creature, dt, opts) {
    if (!creature) return { ate: false, itemId: null, foodRestored: 0 };
    const o = opts || {};
    const step = Math.max(0, Number(dt) || 0);
    const maxF = Math.max(1, Number(creature.maxFood) || 100);
    creature.maxFood = maxF;
    let curF = creature.food !== undefined ? Number(creature.food) : maxF;

    const baseDrainRate = o.sleeping ? 0.45 : o.healing ? 0.65 : o.moving ? 0.30 : 0.12;
    const hDrain = (global.KNG && global.KNG.getWorldRates && Number.isFinite(Number(global.KNG.getWorldRates().hungerDrain)))
      ? Number(global.KNG.getWorldRates().hungerDrain)
      : 1.0;
    const drainRate = baseDrainRate * hDrain;
    curF = Math.max(0, curF - drainRate * step);
    creature.food = curF;

    const inv = o.inv || creature.inv;
    const emergency = curF < maxF * 0.25;
    const needEat = curF < maxF * 0.85;
    if (!needEat || !inv || (Number(creature.eatT) || 0) > 0) {
      return { ate: false, itemId: null, foodRestored: 0 };
    }

    const diet = getDietCategory(creature, o.spec);
    const pick = pickBestFoodFromInv(inv, diet);
    if (!pick) return { ate: false, itemId: null, foodRestored: 0 };

    const entry = ARK_BALANCE.FOOD_TABLE[pick];
    const restore = (entry && entry.foodRestore) || 25;
    // Wait until deficit fits meal value unless starving emergency (< 25%)
    if (!emergency && (maxF - curF) < Math.min(restore * 0.6, maxF * 0.2)) {
      return { ate: false, itemId: null, foodRestored: 0 };
    }
    inv[pick] = (Number(inv[pick]) || 0) - 1;
    if (inv[pick] <= 0) delete inv[pick];
    creature.food = Math.min(maxF, curF + restore);
    // NO instant +5% HP burst: HP recovers smoothly via food-costing HoT/regen!
    creature.eatT = 0.55;
    return { ate: true, itemId: pick, foodRestored: restore };
  }

  function getEncumbranceStateARK(totalWeight, maxWeight) {
    const maxW = Math.max(1, Number(maxWeight) || 1);
    const ratio = Math.max(0, Number(totalWeight) || 0) / maxW;
    if (ratio >= 1.0) {
      return { level: 'immobilized', ratio, speedMult: 0, canSprint: false, canFly: false, label: 'Quá tải 100% (Đứng yên)' };
    }
    if (ratio >= 0.85) {
      return { level: 'heavy', ratio, speedMult: 0.40, canSprint: false, canFly: false, label: 'Nặng 85% (-60% tốc, cấm bay)' };
    }
    if (ratio >= 0.75) {
      return { level: 'encumbered', ratio, speedMult: 0.75, canSprint: false, canFly: true, label: 'Nặng 75% (-25% tốc)' };
    }
    return { level: 'normal', ratio, speedMult: 1.0, canSprint: true, canFly: true, label: '' };
  }

  function formatTorporTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function forceFeedPet(creature, spec, itemId) {
    if (!creature || !creature.inv) return { ate: false, blocked: false, itemId: null, foodRestored: 0 };
    const diet = getDietCategory(creature, spec);
    if (itemId && !isFoodAllowedForDiet(itemId, diet)) {
      return { ate: false, blocked: true, reason: 'wrong_diet', itemId, foodRestored: 0 };
    }
    const maxF = Math.max(1, Number(creature.maxFood) || 100);
    const curF = creature.food !== undefined ? Number(creature.food) : maxF;
    if (curF >= maxF) return { ate: false, blocked: false, itemId: null, foodRestored: 0 };
    const pick = itemId && (Number(creature.inv[itemId]) || 0) > 0 ? itemId : pickBestFoodFromInv(creature.inv, diet);
    if (!pick) return { ate: false, blocked: false, itemId: null, foodRestored: 0 };
    const entry = ARK_BALANCE.FOOD_TABLE[pick];
    const restore = (entry && entry.foodRestore) || 25;
    creature.inv[pick] = (Number(creature.inv[pick]) || 0) - 1;
    if (creature.inv[pick] <= 0) delete creature.inv[pick];
    creature.maxFood = maxF;
    creature.food = Math.min(maxF, curF + restore);
    creature.eatT = 0.55;
    return { ate: true, blocked: false, itemId: pick, foodRestored: restore };
  }

  // ===== v1.8.9: High-Level ARK PostTameBase Scaling (6 Stats ONLY — Base SPEED LOCKED 100%) =====
  function computePostTameBaseARK(spec, wildLevel, tameEff, imprintPct) {
    const sp = spec || {};
    const wl = Math.max(1, Math.floor(Number(wildLevel) || 1));
    const te = Math.max(0, Math.min(1, typeof tameEff === 'number' ? tameEff : 0.9));
    const bonusLv = Math.floor(wl * 0.5 * te);
    const totalWildPts = Math.max(0, wl - 1) + bonusLv;
    const avgPts = totalWildPts / 6;
    const roleKey = getCreatureRole(sp, sp);
    const rm = (roleKey && ARK_BALANCE.ROLE_MODIFIERS[roleKey]) || {};
    const impMult = 1 + 0.20 * Math.max(0, Math.min(100, Number(imprintPct) || 0)) / 100;
    const spHp = Math.max(40, Number(sp.hp) || 120);
    const spAtk = Math.max(5, Number(sp.atk) || 18);
    const spSpd = Math.max(60, Number(sp.spd) || 105);
    const spWt = Math.round(140 + ((sp.sizeTier || 2) * 140) + ((sp.id === 'mammoth' || sp.id === 'ankylosaurus' || sp.id === 'quetzal' || sp.id === 'argentavis') ? 220 : 0));
    const spSta = 140 + ((sp.sizeTier || 2) * 30);
    const ptsHp = avgPts * (rm.hp || 1);
    const ptsSta = avgPts * (rm.sta || 1);
    const ptsOxy = avgPts;
    const ptsFood = avgPts;
    const ptsWt = avgPts * (rm.weight || 1);
    const ptsAtk = avgPts * (rm.atk || 1);
    return {
      postTameLevel: wl + bonusLv,
      bonusLevels: bonusLv,
      hp: Math.round(spHp * (1 + ptsHp * 0.13) * impMult),
      sta: Math.round(spSta * (1 + ptsSta * 0.10)),
      oxy: Math.round(100 * (1 + ptsOxy * 0.10)),
      food: Math.round(100 * (1 + ptsFood * 0.10) * impMult),
      weight: Math.round(spWt * (1 + ptsWt * 0.05) * impMult),
      atk: Math.round(spAtk * (1 + ptsAtk * 0.05) * impMult),
      // SPEED IS STRICTLY LOCKED AT 100% SPECIES BASE SPEED (no wild or tame bonus points!)
      spd: Math.round(spSpd),
      spdPct: 100
    };
  }

  function previewStatGainARK(creature, stat, spec) {
    if (!creature || !stat) return 0;
    ensureArkBaseStats(creature);
    const b = creature.arkBaseStats || {};
    const g = ARK_BALANCE.PER_LEVEL_GAIN_PCT;
    const roleKey = getCreatureRole(creature, spec);
    const rm = (roleKey && ARK_BALANCE.ROLE_MODIFIERS[roleKey]) || {};
    if (stat === 'hp') return Math.max(1, Math.round((b.hp || 100) * g.hp * (rm.hp || 1)));
    if (stat === 'sta') return Math.max(1, Math.round((b.sta || 100) * g.sta * (rm.sta || 1)));
    if (stat === 'oxy') return Math.max(1, Math.round((b.oxy || 100) * g.oxy));
    if (stat === 'food') return Math.max(1, Math.round((b.food || 100) * g.food));
    if (stat === 'weight') return Math.max(1, Math.round((b.weight || 100) * g.weight * (rm.weight || 1)));
    if (stat === 'atk') return Math.max(1, Math.round((b.atk || 20) * g.atk * (rm.atk || 1)));
    if (stat === 'spd') return Math.round((g.spd * (rm.spd || 1)) * 1000) / 10; // % gain
    return 0;
  }

  const API = {
    ARK_BALANCE,
    computePostTameBaseARK,
    previewStatGainARK,
    getCreatureMaxDomesticCap,
    unlockCreatureDomesticCap,
    unlockMoreExpLevels: unlockCreatureDomesticCap,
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
    getMountWeightBreakdownARK,
    getEncumbranceStateARK,
    getTorporDrainRate,
    getTorporWakeupSeconds,
    formatTorporTime,
    feedNarcoticToSleeping,
    tickSleepingTorpor,
    getDietCategory,
    pickBestFoodFromInv,
    forceFeedPet,
    tickCreatureFoodAndAutoEat
  };

  global.KNG.ArkWeightStats = API;
  global.KNHD_ARK_CORE = API;
})(typeof window !== 'undefined' ? window : globalThis);




