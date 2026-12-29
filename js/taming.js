window.KNG = window.KNG || {};

(function() {
  const T = {};

  T.MOVE_MODES = [
    { id: 'follow', label: 'Đi theo', icon: '🐾' },
    { id: 'stay', label: 'Đứng yên', icon: '⚓' },
    { id: 'wander', label: 'Đi dạo', icon: '👣' }
  ];
  T.FOLLOW_DISTS = [
    { id: 'near', label: 'Gần', px: 54 },
    { id: 'med', label: 'Vừa', px: 96 },
    { id: 'far', label: 'Xa', px: 155 }
  ];
  T.COMBAT_STANCES = [
    { id: 'passive', label: 'Thụ động', icon: '🛡️' },
    { id: 'neutral', label: 'Phòng vệ', icon: '⚖️' },
    { id: 'attack_target', label: 'Đánh theo chủ', icon: '🎯' },
    { id: 'aggressive', label: 'Chủ động tấn công', icon: '⚔️' }
  ];

  T.getBehaviorIcons = function(pet) {
    if (!pet) return '';
    const mm = T.MOVE_MODES.find(x => x.id === (pet.moveMode || 'follow')) || T.MOVE_MODES[0];
    const cs = T.COMBAT_STANCES.find(x => x.id === (pet.combatStance || 'neutral')) || T.COMBAT_STANCES[1];
    return `${mm.icon}${cs.icon}`;
  };

  T.setFlockBehavior = function(pets, opts, px, py) {
    (pets || []).forEach(pet => {
      if (opts.moveMode) {
        pet.moveMode = opts.moveMode;
        if (opts.moveMode === 'stay' || opts.moveMode === 'wander') {
          pet.anchorX = pet.x || px; pet.anchorY = pet.y || py;
        }
      }
      if (opts.followDist) pet.followDist = opts.followDist;
      if (opts.combatStance) pet.combatStance = opts.combatStance;
    });
  };

  // ARK Group Whistles (650px command radius)
  T.whistleAttackTarget = function(pets, zoneId, px, py, target) {
    if (!target) return 0;
    let cnt = 0;
    (pets || []).forEach(pt => {
      if (pt.zoneId !== zoneId || pt.hp <= 0) return;
      if (Math.hypot((pt.x || 0) - px, (pt.y || 0) - py) <= 650) {
        pt.combatTarget = target; pt.combatStance = 'attack_target'; pt.resting = false; cnt++;
      }
    });
    return cnt;
  };
  T.whistleFollowAll = function(pets, zoneId, px, py) {
    let cnt = 0;
    (pets || []).forEach(pt => {
      if (pt.zoneId !== zoneId || pt.hp <= 0) return;
      if (Math.hypot((pt.x || 0) - px, (pt.y || 0) - py) <= 650) {
        pt.moveMode = 'follow'; pt.combatTarget = null; pt.resting = false; cnt++;
      }
    });
    return cnt;
  };
  T.whistleStopPassive = function(pets, zoneId, px, py) {
    let cnt = 0;
    (pets || []).forEach(pt => {
      if (pt.zoneId !== zoneId || pt.hp <= 0) return;
      if (Math.hypot((pt.x || 0) - px, (pt.y || 0) - py) <= 650) {
        pt.moveMode = 'stay'; pt.combatTarget = null; pt.combatStance = 'passive';
        pt.anchorX = pt.x; pt.anchorY = pt.y; cnt++;
      }
    });
    return cnt;
  };

  T.canTame = function(playerLv, spec) {
    const req = spec.requiredLevel || spec.tameLv || 1;
    if (playerLv < req) {
      return { ok: false, reason: `Cần đạt Lv.${req} để thuần hóa ${spec.name}! (Hiện tại Lv.${playerLv})` };
    }
    return { ok: true };
  };

  T.createPetRecord = function(spec, lv, element, effBonus, opts) {
    opts = opts || {};
    const eff = effBonus !== undefined ? effBonus : 1.0;
    const W = window.KNG.ArkWeightStats;
    const tierScale = ({ 1: 0.85, 2: 1.00, 3: 1.12, 4: 1.22 })[Math.max(1, Math.min(4, spec.sizeTier || 2))] || 1.0;
    const ptb = (W && W.computePostTameBaseARK)
      ? W.computePostTameBaseARK(spec, lv || 1, eff, 0)
      : { hp: Math.round(spec.hp * (1 + ((lv || 1) - 1) * 0.045 * tierScale)), sta: 140 + (spec.sizeTier || 2) * 30, oxy: 100, food: 100, weight: 140 + (spec.sizeTier || 2) * 140, atk: Math.round(spec.atk * (1 + ((lv || 1) - 1) * 0.045 * tierScale)), spd: spec.spd };
    const elemMult = element ? 1.25 : 1.0;
    const useV222Mut = !!window.KNG.ArkStatMutationV222;
    const mutMult = (!useV222Mut && opts.mutated) ? 1.08 : 1.0;
    const inh = opts.inheritedStats || null;
    const maxHp = inh && inh.hp
      ? Math.round(inh.hp * (useV222Mut ? 1.0 : (opts.mutated ? 1.08 : 0.96 + Math.random() * 0.08)))
      : Math.round(ptb.hp * elemMult * mutMult);
    const atk = inh && inh.atk
      ? Math.round(inh.atk * (useV222Mut ? 1.0 : (opts.mutated ? 1.08 : 0.96 + Math.random() * 0.08)))
      : Math.round(ptb.atk * elemMult * mutMult);
    // Movement speed strictly locked at 100% species base speed (never scaled by wild/tame level!)
    const spd = inh && inh.spd ? Math.round(inh.spd) : Math.round(Number(spec.spd) || 100);
    const maxSta = inh && inh.sta ? Math.round(inh.sta) : Math.round(ptb.sta * mutMult);
    const maxOxy = Math.round(ptb.oxy);
    const maxFood = Math.round(ptb.food * mutMult);
    const maxWeight = inh && inh.weight ? Math.round(inh.weight) : Math.round(ptb.weight * mutMult);
    const gender = opts.gender || (window.KNG.rollGender ? window.KNG.rollGender(spec) : 'male');
    const rec = {
      uid: 'pet_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      creatureId: spec.id,
      name: (element ? window.KNG.ELEMENTS[element].name + ' ' : '') + spec.name,
      habitat: spec.habitat, mecha: !!spec.mecha, element: element || null, gender,
      lv: lv || 1, exp: 0, maxExp: (window.KNG.getPetExpRequired ? window.KNG.getPetExpRequired(0, 300) : Math.round(70 + 20 + 4.8 + 0.011)),
      statPts: 0, pendingPts: 0, stats: { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0, def: 0 },
      hp: maxHp, maxHp, atk, spd, spdPct: 100, sta: maxSta, maxSta, oxy: maxOxy, maxOxy, food: maxFood, maxFood,
      baseLv: lv || 1, tamedBaseLevel: lv || 1, baseMaxHp: maxHp, baseAtk: atk, baseSpd: spd, baseMaxSta: maxSta, baseMaxOxy: maxOxy, baseMaxFood: maxFood, baseMaxWeight: maxWeight, baseDef: 0, allocatedCount: 0,
      postTameBase: { hp: maxHp, sta: maxSta, oxy: maxOxy, food: maxFood, weight: maxWeight, atk, spd, spdPct: 100 },
      arkBaseStats: { hp: maxHp, sta: maxSta, oxy: maxOxy, food: maxFood, weight: maxWeight, atk, spd },
      saddle: false, hatched: false, imprinted: false, mutated: !!opts.mutated, eff: Math.round(eff * 100),
      // Tamed Behavior, Zone Persistence & Stances
      zoneId: (opts && opts.zoneId !== undefined) ? opts.zoneId : 'camp',
      moveMode: 'follow', followDist: 'med', combatStance: 'neutral',
      anchorX: 0, anchorY: 0, gatherCd: 4, breedCd: 20, atkCd: 0,
      specialCd: 0, specialMaxCd: 1, chargeT: 0,
      combatTarget: null, lastAttacker: null, aiScanCd: 0, stuckFarSec: 0, hitFlash: 0, lungeT: 0, lungeAng: 0,
      stayIdleSec: 0, resting: false, dir: 'right',
      x: 0, y: 0,
      inv: {},
      maxWeight
    };
    if (W && W.initNewlyTamedCreatureARK) {
      W.initNewlyTamedCreatureARK(rec, rec.lv);
      rec.arkBaseStats = Object.assign({}, rec.postTameBase);
      rec.spd = spd; rec.spdPct = 100;
    }
    if (window.KNG.ArkStatMutationV222) {
      if (opts.inheritedMutations) {
        rec.mutations = JSON.parse(JSON.stringify(opts.inheritedMutations));
      }
      window.KNG.ArkStatMutationV222.ensureMutations(rec);
    }
    return rec;
  };

  // ===== Separate ARK Pet Inventory, Weight & Auto-Eat =====
  const HEAVY_ITEMS = new Set(['stone', 'iron_ore', 'obsidian', 'lava_stone', 'alloy', 'sulfur', 'limestone', 'gold_ore']);
  const MED_ITEMS = new Set(['wood', 'bamboo', 'crystal', 'blue_crystal', 'red_crystal', 'tech_scrap', 'energy_core', 'amber', 'ancient_horn']);
  const LIGHT_ITEMS = new Set(['meat', 'cooked_meat', 'prime_meat', 'fish', 'berry', 'fiber', 'thatch', 'hide', 'fur', 'chitin', 'feather', 'flint', 'pearl', 'black_pearl', 'venom', 'shell', 'bone']);

  T.getItemWeight = function(itemId) {
    if (window.KNG.ITEMS && window.KNG.ITEMS[itemId] && typeof window.KNG.ITEMS[itemId].weight === 'number') {
      return window.KNG.ITEMS[itemId].weight;
    }
    if (HEAVY_ITEMS.has(itemId)) return 1.5;
    if (MED_ITEMS.has(itemId)) return 1.0;
    if (LIGHT_ITEMS.has(itemId)) return 0.4;
    return 0.6;
  };

  const CORE_HAULER_REDUCTIONS = {
    ankylosaurus: { factor: 0.25, items: new Set(['stone', 'flint', 'limestone', 'granite', 'lava_stone', 'iron_ore', 'iron_ingot', 'gold_ore', 'alloy', 'crystal', 'red_crystal', 'blue_crystal', 'ice_crystal', 'element_crystal', 'obsidian', 'sulfur']) },
    giant_beaver: { factor: 0.25, items: new Set(['wood', 'ancient_wood', 'bamboo', 'thatch', 'resin', 'fiber', 'stone']) },
    mammoth: { rules: [
      { factor: 0.25, items: new Set(['wood', 'ancient_wood', 'bamboo', 'thatch', 'resin']) },
      { factor: 0.50, items: new Set(['stone', 'berry']) }
    ]},
    argentavis: { factor: 0.50, items: new Set(['stone', 'flint', 'limestone', 'granite', 'lava_stone', 'iron_ore', 'iron_ingot', 'gold_ore', 'alloy', 'tech_scrap', 'crystal', 'red_crystal', 'blue_crystal', 'ice_crystal', 'obsidian', 'sulfur', 'black_pearl']) },
    quetzal: { factor: 0.50, items: new Set(['stone', 'flint', 'limestone', 'granite', 'lava_stone', 'iron_ore', 'iron_ingot', 'gold_ore', 'alloy', 'tech_scrap', 'crystal', 'red_crystal', 'blue_crystal', 'ice_crystal', 'obsidian', 'sulfur', 'black_pearl']) }
  };

  T.getWeightReductionFactor = function(creatureId, itemId) {
    let f = 1.0;
    const core = creatureId && CORE_HAULER_REDUCTIONS[creatureId];
    if (core && itemId) {
      if (Array.isArray(core.rules)) {
        for (let i = 0; i < core.rules.length; i++) {
          if (core.rules[i].items.has(itemId)) { f = Math.min(f, core.rules[i].factor); break; }
        }
      } else if (core.items && core.items.has(itemId)) {
        f = Math.min(f, core.factor);
      }
    }
    const U = window.KNG.UnifiedV143;
    if (creatureId && U && U.getPetWeightFactor) f = Math.min(f, U.getPetWeightFactor(creatureId, itemId));
    if (creatureId && window.KNG.getCreatureHarvestProfile && window.KNG.CREATURE_MAP) {
      const prof = window.KNG.getCreatureHarvestProfile(window.KNG.CREATURE_MAP[creatureId]);
      if (prof && prof.weightReduction && typeof prof.weightReduction[itemId] === 'number') {
        f = Math.min(f, prof.weightReduction[itemId]);
      }
    }
    return f;
  };

  T.getInvWeight = function(inv, creatureId) {
    let total = 0;
    Object.entries(inv || {}).forEach(([id, q]) => {
      if (q > 0) {
        total += q * T.getItemWeight(id) * T.getWeightReductionFactor(creatureId, id);
      }
    });
    return Math.round(total * 10) / 10;
  };

  T.getPlayerMaxWeight = function(player) {
    const wPts = (player && player.stats && player.stats.weight) || 0;
    const lv = (player && player.lv) || 1;
    const perPt = lv >= 100 ? 12 : 10;
    const wMult = (window.KNG.getWorldRates && Number(window.KNG.getWorldRates().weightMult)) || 1.0;
    return Math.max(10, Math.round((100 + wPts * perPt) * Math.max(0.5, wMult)));
  };

  T.ensurePetInventory = function(pet, spec) {
    if (!pet) return;
    if (!pet.inv || typeof pet.inv !== 'object' || Array.isArray(pet.inv)) pet.inv = {};
    if (!pet.maxWeight || pet.maxWeight < 50) {
      const sp = spec || (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet.creatureId]) || {};
      const haulBonus = (sp.id === 'mammoth' || sp.id === 'ankylosaurus' || sp.id === 'quetzal' || sp.id === 'argentavis') ? 220 : 0;
      pet.maxWeight = Math.round(140 + (sp.sizeTier || 2) * 140 + haulBonus);
    }
  };

  T.addItemToPet = function(pet, spec, itemId, qty) {
    T.ensurePetInventory(pet, spec);
    const req = Math.max(0, Math.floor(qty || 1));
    if (req <= 0) return { added: 0, full: false };
    const unitW = T.getItemWeight(itemId) * T.getWeightReductionFactor(pet.creatureId, itemId);
    const curW = T.getInvWeight(pet.inv, pet.creatureId);
    const effMaxW = window.KNG.getEffectivePetMaxWeight ? window.KNG.getEffectivePetMaxWeight(pet) : (pet.maxWeight || 250);
    const rem = Math.max(0, effMaxW - curW);
    const canFit = unitW > 0 ? Math.floor((rem + 0.001) / unitW) : req;
    const added = Math.min(req, Math.max(0, canFit));
    if (added > 0) pet.inv[itemId] = (pet.inv[itemId] || 0) + added;
    return { added, full: added < req };
  };

  T.transferItem = function(fromInv, toInv, itemId, qty, targetMaxWeight, targetCreatureId) {
    if (!fromInv || !toInv) return { moved: 0, full: false };
    const avail = Math.max(0, Math.floor(fromInv[itemId] || 0));
    const want = qty === 'all' ? avail : Math.min(avail, Math.max(0, Math.floor(qty || 1)));
    if (want <= 0) return { moved: 0, full: false };
    let moved = want;
    if (targetMaxWeight !== undefined && targetMaxWeight !== null) {
      const unitW = T.getItemWeight(itemId) * T.getWeightReductionFactor(targetCreatureId, itemId);
      const curW = T.getInvWeight(toInv, targetCreatureId);
      const rem = Math.max(0, targetMaxWeight - curW);
      const canFit = unitW > 0 ? Math.floor((rem + 0.001) / unitW) : want;
      moved = Math.min(want, Math.max(0, canFit));
    }
    if (moved > 0) {
      fromInv[itemId] -= moved;
      if (fromInv[itemId] <= 0) delete fromInv[itemId];
      toInv[itemId] = (toInv[itemId] || 0) + moved;
    }
    return { moved, full: moved < want };
  };

  T.petAutoEatFromInv = function(pet, spec) {
    if (!pet) return false;
    T.ensurePetInventory(pet, spec);
    const maxF = pet.maxFood || 100;
    const curF = pet.food !== undefined ? pet.food : maxF;
    const injured = pet.hp < pet.maxHp;
    if (!(curF < maxF * 0.75 || (injured && curF < maxF * 0.85))) return false;
    const sp = spec || (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet.creatureId]) || {};
    const dGroup = window.KNG.getSpeciesDietGroup ? window.KNG.getSpeciesDietGroup(sp) : (sp.mecha ? 'mecha' : (sp.diet === 'herb' || sp.diet === 'passive') ? 'herbivore' : 'carnivore');
    // Strictly never auto-eat narcotics/narcoberries/stimberry! Common food FIRST, Kibble LAST!
    const foods = dGroup === 'mecha'
      ? ['tech_scrap', 'oil', 'energy_core']
      : dGroup === 'herbivore'
        ? ['berry', 'kibble_basic', 'kibble_regular', 'kibble', 'kibble_superior', 'kibble_exceptional']
        : dGroup === 'omnivore'
          ? ['berry', 'meat', 'fish', 'cooked_meat', 'prime_meat', 'kibble_basic', 'kibble_regular', 'kibble', 'kibble_superior', 'kibble_exceptional']
          : ['meat', 'fish', 'cooked_meat', 'prime_meat', 'kibble_basic', 'kibble_regular', 'kibble', 'kibble_superior', 'kibble_exceptional'];
    const pick = foods.find(id => id !== 'narcotic' && id !== 'narcoberry' && id !== 'stimberry' && (pet.inv[id] || 0) > 0);
    if (!pick) return false;
    pet.inv[pick] -= 1;
    if (pet.inv[pick] <= 0) delete pet.inv[pick];
    pet.maxFood = maxF;
    pet.food = Math.min(maxF, curF + 25);
    pet.eatT = 0.55;
    return true;
  };

  T.canBreedPair = function(petA, petB) {
    if (!petA || !petB || petA === petB || petA.creatureId !== petB.creatureId) return false;
    const gA = petA.gender || 'male', gB = petB.gender || 'female';
    if (gA === 'none' || gB === 'none') return false;
    if (gA === 'hermaphrodite' && gB === 'hermaphrodite') return true;
    return (gA === 'male' && gB === 'female') || (gA === 'female' && gB === 'male');
  };

  T.createBredEgg = function(petA, petB, hatchMs) {
    const baseLv = Math.round(((petA.lv || 1) + (petB.lv || 1)) / 2);
    if (window.KNG.ArkStatMutationV222 && window.KNG.ArkStatMutationV222.buildBredEggInheritance) {
      const sp = (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[petA.creatureId]) || {};
      const res = window.KNG.ArkStatMutationV222.buildBredEggInheritance(petA, petB, sp);
      return {
        creatureId: petA.creatureId,
        eggLevel: baseLv,
        mutated: false,
        inheritedStats: res.inheritedStats,
        inheritedMutations: res.inheritedMutations,
        element: petA.element || petB.element || null,
        endsAt: Date.now() + (hatchMs || 12000)
      };
    }
    const mutated = Math.random() < 0.12;
    const eggLevel = baseLv + (mutated ? 2 : 0);
    const inheritedStats = {
      hp: Math.max(petA.maxHp || 50, petB.maxHp || 50),
      atk: Math.max(petA.atk || 5, petB.atk || 5),
      spd: Math.max(petA.spd || 80, petB.spd || 80)
    };
    return {
      creatureId: petA.creatureId,
      eggLevel,
      mutated,
      inheritedStats,
      element: petA.element || petB.element || null,
      endsAt: Date.now() + (hatchMs || 12000)
    };
  };

  T.hasMateBoost = function(actor, pool) {
    if (!actor || (actor.gender !== 'male' && actor.gender !== 'female')) return false;
    const opp = actor.gender === 'male' ? 'female' : 'male';
    for (let i = 0; i < (pool || []).length; i++) {
      const o = pool[i];
      if (!o || o === actor || o.dead || o.creatureId !== actor.creatureId || o.gender !== opp) continue;
      if (Math.hypot((o.x || 0) - (actor.x || 0), (o.y || 0) - (actor.y || 0)) <= 300) return true;
    }
    return false;
  };

  // Stat-Driven Pet Level Up: Separate tamedBaseLevel vs domesticLevel (200+ cap!)
  T.grantPetExp = function(pet, amount, toastFn) {
    if (!pet) return;
    if (window.KNG.ArkWeightStats && window.KNG.ArkWeightStats.grantCreatureDomesticExpARK) {
      const res = window.KNG.ArkWeightStats.grantCreatureDomesticExpARK(pet, amount);
      if (res.leveledUp && toastFn) toastFn(`⬆️ ${pet.name} +${res.levelsGained} điểm chờ! (Cấp cày +${res.domesticLevel}/${res.maxCap})`, 'good');
      return;
    }
    pet.exp += amount;
    let gained = 0;
    while (pet.exp >= pet.maxExp && (pet.lv + (pet.pendingPts || 0)) < 450) {
      pet.exp -= pet.maxExp;
      pet.pendingPts = (pet.pendingPts || 0) + 1;
      pet.maxExp = window.KNG.getPetExpRequired
        ? window.KNG.getPetExpRequired(Math.max(0, (pet.lv + pet.pendingPts) - (pet.baseLv || 1)), 300)
        : Math.round(70 + 20 * (pet.lv + pet.pendingPts) + 4.8 * Math.pow(pet.lv + pet.pendingPts, 2));
      gained += 1;
    }
    if (gained > 0 && toastFn) toastFn(`⬆️ ${pet.name} đầy EXP (+${gained} điểm chờ — nhấn E cộng chỉ số để tăng cấp)!`, 'good');
  };

  T.allocatePetStat = function(pet, stat, amount) {
    if (!pet) return 0;
    if (window.KNG.ArkWeightStats && window.KNG.ArkWeightStats.allocateCreatureStatARK) {
      const sp = (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet.creatureId]) || null;
      return window.KNG.ArkWeightStats.allocateCreatureStatARK(pet, stat, amount, sp);
    }
    const avail = (pet.pendingPts || 0) + (pet.statPts || 0);
    if (avail <= 0) return 0;
    const want = amount === 'max' ? avail : Math.max(1, Number(amount) || 1);
    let spent = 0;
    if (!pet.stats) pet.stats = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0, def: 0 };
    for (let i = 0; i < want; i++) {
      if ((pet.pendingPts || 0) > 0) {
        pet.pendingPts -= 1;
        pet.lv = (pet.lv || 1) + 1;
      } else if ((pet.statPts || 0) > 0) {
        pet.statPts -= 1;
      } else break;
      pet.stats[stat] = (pet.stats[stat] || 0) + 1;
      pet.allocatedCount = (pet.allocatedCount || 0) + 1;
      if (stat === 'hp') { pet.maxHp = (pet.maxHp || 100) + 35; pet.hp = (pet.hp || 100) + 35; }
      else if (stat === 'sta') { pet.maxSta = (pet.maxSta || 180) + 25; pet.sta = (pet.sta || 180) + 25; }
      else if (stat === 'oxy') { pet.maxOxy = (pet.maxOxy || 100) + 30; pet.oxy = (pet.oxy || 100) + 30; }
      else if (stat === 'food') { pet.maxFood = (pet.maxFood || 100) + 30; pet.food = (pet.food || 100) + 30; }
      else if (stat === 'weight') { pet.maxWeight = (pet.maxWeight || 300) + 40; }
      else if (stat === 'atk') { pet.atk = Math.max((pet.atk || 10) + 4, Math.round((pet.atk || 10) * 1.06)); }
      else if (stat === 'spd') { pet.spd = Math.min(480, Math.round((pet.spd || 80) + Math.max(4, (pet.spd || 80) * 0.03))); }
      else if (stat === 'def') { pet.def = (pet.def || 0) + 3; }
      spent += 1;
    }
    return spent;
  };

  T.resetPetStats = function(pet) {
    if (window.KNG.ArkWeightStats && window.KNG.ArkWeightStats.resetCreatureStatsARK) {
      const sp = (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet && pet.creatureId]) || null;
      return window.KNG.ArkWeightStats.resetCreatureStatsARK(pet, sp);
    }
    if (!pet || !pet.stats) return { ok: false, msg: 'Thú chưa cộng điểm nào!' };
    const st = pet.stats;
    const total = (st.hp || 0) + (st.sta || 0) + (st.oxy || 0) + (st.food || 0) + (st.weight || 0) + (st.atk || 0) + (st.spd || 0) + (st.def || 0);
    if (total <= 0) return { ok: false, msg: 'Thú chưa cộng điểm nào!' };
    // Preserve Taming Bonus & Imprint 20%! Restore exact post-tame/imprint base stats
    pet.maxHp = pet.baseMaxHp !== undefined ? pet.baseMaxHp : Math.max(30, (pet.maxHp || 100) - (st.hp || 0) * 35);
    pet.maxSta = pet.baseMaxSta !== undefined ? pet.baseMaxSta : Math.max(60, (pet.maxSta || 180) - (st.sta || 0) * 25);
    pet.maxOxy = pet.baseMaxOxy !== undefined ? pet.baseMaxOxy : Math.max(100, (pet.maxOxy || 100) - (st.oxy || 0) * 30);
    pet.maxFood = pet.baseMaxFood !== undefined ? pet.baseMaxFood : Math.max(100, (pet.maxFood || 100) - (st.food || 0) * 30);
    const sp = (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet.creatureId]) || {};
    const haulBonus = (sp.id === 'mammoth' || sp.id === 'ankylosaurus' || sp.id === 'quetzal' || sp.id === 'argentavis') ? 220 : 0;
    const defMaxW = Math.round(140 + (sp.sizeTier || 2) * 140 + haulBonus);
    pet.maxWeight = pet.baseMaxWeight !== undefined ? pet.baseMaxWeight : Math.max(defMaxW, (pet.maxWeight || defMaxW) - (st.weight || 0) * 40);
    pet.atk = pet.baseAtk !== undefined ? pet.baseAtk : Math.max(1, (pet.atk || 10) - (st.atk || 0) * 4);
    pet.spd = pet.baseSpd !== undefined ? pet.baseSpd : Math.max(40, (pet.spd || 80) - (st.spd || 0) * 4);
    pet.def = pet.baseDef !== undefined ? pet.baseDef : Math.max(0, (pet.def || 0) - (st.def || 0) * 3);
    pet.hp = pet.maxHp;
    pet.sta = pet.maxSta;
    pet.oxy = pet.maxOxy;
    pet.food = Math.min(pet.food || pet.maxFood, pet.maxFood);
    pet.lv = Math.max(1, (pet.baseLv !== undefined ? pet.baseLv : ((pet.lv || 1) - total)));
    pet.pendingPts = (pet.pendingPts || 0) + total;
    pet.stats = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0, def: 0 };
    pet.allocatedCount = 0;
    return { ok: true, refunded: total };
  };

  T.imprintPet = function(pet) {
    if (!pet || pet.imprinted) return false;
    pet.imprinted = true;
    pet.maxHp = Math.round(pet.maxHp * 1.2); pet.hp = pet.maxHp;
    pet.atk = Math.round(pet.atk * 1.2); pet.spd = Math.round(pet.spd * 1.12);
    if (pet.baseMaxHp !== undefined) pet.baseMaxHp = Math.round(pet.baseMaxHp * 1.2);
    if (pet.baseAtk !== undefined) pet.baseAtk = Math.round(pet.baseAtk * 1.2);
    if (pet.baseSpd !== undefined) pet.baseSpd = Math.round(pet.baseSpd * 1.12);
    return true;
  };

  T.equipSaddle = function(pet, state) {
    if (!pet) return { ok: false, msg: 'Chưa chọn thú!' };
    const sp = window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet.creatureId];
    if (window.KNG.canSpeciesRide && !window.KNG.canSpeciesRide(sp, pet)) {
      return { ok: false, msg: 'Loài này quá nhỏ để cưỡi!' };
    }
    if (pet.saddle) return { ok: false, msg: 'Thú đã có yên cưỡi!' };
    const need = pet.habitat === 'air' ? 'saddle_air' : pet.habitat === 'water' ? 'saddle_water' : 'saddle_land';
    if ((state.inv.saddle_quantum || 0) > 0) {
      state.inv.saddle_quantum -= 1; pet.saddle = true;
      return { ok: true, msg: `Đã gắn Yên Quang Tử cho ${pet.name}!` };
    }
    if ((state.inv[need] || 0) <= 0) return { ok: false, msg: `Cần ${window.KNG.ITEMS[need].name} (hoặc Yên Quang Tử)!` };
    state.inv[need] -= 1; pet.saddle = true;
    return { ok: true, msg: `Đã gắn ${window.KNG.ITEMS[need].name} cho ${pet.name}!` };
  };

  const LIVE_BIRTH_IDS = new Set(['sabertooth', 'cave_bear', 'woolly_rhino', 'mammoth', 'elk', 'giant_beaver']);
  T.isEggLayer = function(spec) {
    if (!spec || spec.mecha || (spec.id && spec.id.startsWith('boss_'))) return false;
    return !LIVE_BIRTH_IDS.has(spec.id);
  };
  T.getEggItemId = function(spec) {
    if (!spec) return 'egg_small';
    if (spec.id === 'fire_drake' || spec.id === 'ice_wyvern' || spec.id === 'quetzal') return 'egg_special';
    const t = spec.sizeTier || 1;
    return t >= 3 ? 'egg_large' : t === 2 ? 'egg_med' : 'egg_small';
  };
  T.getBreedingTimers = function(spec) {
    const t = (spec && spec.sizeTier) || 1;
    const isDodo = spec && spec.id === 'dodo';
    const wr = window.KNG.getWorldRates ? window.KNG.getWorldRates() : {};
    const hatchRate = Math.max(0.5, Number(wr.hatchSpeed || wr.breed) || 1.0);
    const matureRate = Math.max(0.5, Number(wr.matureSpeed || wr.breed) || 1.0);
    const mateRate = Math.max(0.5, Number(wr.matingSpeed || wr.breed) || 1.0);
    const rawInc = t >= 3 ? 210 : t === 2 ? 120 : 60;
    const rawMat = t >= 3 ? 480 : t === 2 ? 300 : 180;
    const rawMate = t >= 3 ? 45 : t === 2 ? 28 : 18;
    const rawCd = t >= 3 ? 480 : t === 2 ? 270 : 150;
    const rawUnfert = isDodo ? (110 + Math.random() * 30) : (t >= 3 ? (360 + Math.random() * 120) : t === 2 ? (270 + Math.random() * 90) : (180 + Math.random() * 60));
    return {
      matingSec: Math.max(4, Math.round(rawMate / mateRate)),
      cooldownSec: Math.max(15, Math.round(rawCd / mateRate)),
      incubateSec: Math.max(5, Math.round(rawInc / hatchRate)),
      matureSec: Math.max(15, Math.round(rawMat / matureRate)),
      unfertInterval: Math.max(30, rawUnfert / mateRate)
    };
  };

  const BOLA_SPECIES = new Set([
    'dodo', 'compy', 'dilo', 'raptor', 'deinonychus', 'pachy', 'parasaur',
    'terror_bird', 'pteranodon', 'sabertooth', 'giant_frog', 'swamp_spider',
    'giant_beaver', 'elk', 'chrono_raptor'
  ]);
  const NET_MED_SPECIES = new Set([
    'triceratops', 'stego', 'ankylosaurus', 'carno', 'allosaurus', 'sarco',
    'cave_bear', 'woolly_rhino', 'argentavis', 'griffin', 'rock_drake',
    'unicorn', 'therizinosaurus', 'mecha_stego', 'aether_trike', 'cyber_ptera',
    'megalodon', 'plesiosaur', 'cerberus'
  ]);
  const NET_LARGE_SPECIES = new Set([
    'trex', 'spinosaurus', 'mammoth', 'quetzal', 'fire_drake', 'ice_wyvern',
    'phoenix', 'giganotosaurus', 'mosasaurus', 'tusoteuthis', 'mecha_spino',
    'aether_rex', 'mecha_megalodon'
  ]);

  window.KNG.getSnareRequirement = function(spec) {
    if (!spec) return { tier: 1, id: 'bola', label: 'Bola', icon: '🪢' };
    if (spec.isBoss || (spec.id && spec.id.indexOf('boss_') === 0)) {
      return { tier: 99, id: 'immune', label: 'Boss miễn nhiễm', icon: '🛡️' };
    }
    const id = spec.id || spec.creatureId || '';
    if (BOLA_SPECIES.has(id)) return { tier: 1, id: 'bola', label: 'Bola', icon: '🪢' };
    if (NET_MED_SPECIES.has(id)) return { tier: 2, id: 'net_medium', label: 'Lưới Vừa', icon: '🕸️' };
    if (NET_LARGE_SPECIES.has(id)) return { tier: 3, id: 'net_large', label: 'Lưới Lớn', icon: '🥅' };
    const st = spec.sizeTier || 2;
    if (st <= 1) return { tier: 1, id: 'bola', label: 'Bola', icon: '🪢' };
    if (st === 2) return { tier: 2, id: 'net_medium', label: 'Lưới Vừa', icon: '🕸️' };
    return { tier: 3, id: 'net_large', label: 'Lưới Lớn', icon: '🥅' };
  };

  T.getSpeciesTamingFoods = function(spec) {
    const items = window.KNG.ITEMS || {};
    if (!spec) return [];
    const id = spec.id || spec.creatureId || '';
    let rawList = [];
    if (id === 'unicorn') {
      rawList = [
        { id: 'kibble_exceptional', mult: 8.0, effKeep: 1.0 },
        { id: 'kibble_superior', mult: 4.5, effKeep: 0.98 },
        { id: 'berry', mult: 1.0, effKeep: 0.78 }
      ];
    } else if (id === 'tusoteuthis' || id === 'mosasaurus') {
      rawList = [
        { id: 'kibble_exceptional', mult: 7.5, effKeep: 1.0 },
        { id: 'black_pearl', mult: 5.5, effKeep: 0.99 },
        { id: 'prime_meat', mult: 2.6, effKeep: 0.94 },
        { id: 'meat', mult: 1.0, effKeep: 0.78 }
      ];
    } else if (id === 'fire_drake' || id === 'ice_wyvern' || id === 'phoenix' || id === 'cerberus') {
      rawList = [
        { id: 'kibble_exceptional', mult: 7.5, effKeep: 1.0 },
        { id: 'element_crystal', mult: 4.5, effKeep: 0.97 },
        { id: 'prime_meat', mult: 2.8, effKeep: 0.95 },
        { id: 'meat', mult: 1.0, effKeep: 0.78 }
      ];
    } else if (id === 'cave_bear' || id === 'giant_beaver' || id === 'therizinosaurus') {
      rawList = [
        { id: 'kibble_exceptional', mult: 7.5, effKeep: 1.0 },
        { id: 'kibble_superior', mult: 5.4, effKeep: 0.99 },
        { id: 'kibble', mult: 5.2, effKeep: 0.99 },
        { id: 'kibble_regular', mult: 3.6, effKeep: 0.97 },
        { id: 'kibble_basic', mult: 2.6, effKeep: 0.95 },
        { id: 'prime_meat', mult: 2.8, effKeep: 0.94 },
        { id: 'cooked_prime', mult: 3.0, effKeep: 0.95 },
        { id: 'berry', mult: 1.3, effKeep: 0.85 },
        { id: 'meat', mult: 1.0, effKeep: 0.78 }
      ];
    } else if (spec.diet === 'herb' || spec.diet === 'passive') {
      rawList = [
        { id: 'kibble_exceptional', mult: 7.5, effKeep: 1.0 },
        { id: 'kibble_superior', mult: 5.2, effKeep: 0.99 },
        { id: 'kibble', mult: 5.2, effKeep: 0.99 },
        { id: 'kibble_regular', mult: 3.6, effKeep: 0.97 },
        { id: 'kibble_basic', mult: 2.6, effKeep: 0.95 },
        { id: 'honey', mult: 2.0, effKeep: 0.92 },
        { id: 'rare_flower', mult: 2.0, effKeep: 0.92 },
        { id: 'berry', mult: 1.0, effKeep: 0.78 }
      ];
    } else {
      rawList = [
        { id: 'kibble_exceptional', mult: 7.5, effKeep: 1.0 },
        { id: 'kibble_superior', mult: 5.5, effKeep: 0.99 },
        { id: 'kibble', mult: 5.5, effKeep: 0.99 },
        { id: 'kibble_regular', mult: 3.6, effKeep: 0.97 },
        { id: 'cooked_prime', mult: 3.2, effKeep: 0.96 },
        { id: 'prime_meat', mult: 2.8, effKeep: 0.95 },
        { id: 'cooked_meat', mult: 1.35, effKeep: 0.86 },
        { id: 'meat', mult: 1.0, effKeep: 0.78 }
      ];
    }
    return rawList.filter(x => !!items[x.id]).sort((a, b) => b.mult - a.mult);
  };

  T.getBestTamingFood = function(spec) {
    const list = T.getSpeciesTamingFoods(spec);
    return list.length ? list[0] : null;
  };

  T.tickSleepingTameInv = function(entity, dt, state, api) {
    if (!entity || !entity.sleeping || !entity.tameInv) return;
    entity._tameEatCd = (entity._tameEatCd === undefined ? 1.2 : entity._tameEatCd) - dt;
    if (entity._tameEatCd > 0) return;
    entity._tameEatCd = 2.0;
    const foods = T.getSpeciesTamingFoods(entity.spec);
    const best = foods.find(f => (entity.tameInv[f.id] || 0) > 0);
    if (!best) return;
    entity.tameInv[best.id] -= 1;
    if (entity.tameInv[best.id] <= 0) delete entity.tameInv[best.id];
    T.feedSleeping(entity, best.id, state, api, { fromTameInv: true, multObj: best });
  };

  T.feedSleeping = function(entity, foodId, state, api, opts) {
    opts = opts || {};
    const resolvedId = (foodId === 'raw_meat' && window.KNG.ITEMS.meat) ? 'meat' : foodId;
    const it = window.KNG.ITEMS[resolvedId];
    if (!it) return;
    if (!opts.fromTameInv && resolvedId !== 'narcotic') {
      const nowMs = Date.now();
      if (entity._manualFeedAt && (nowMs - entity._manualFeedAt) < 900) {
        return;
      }
      entity._manualFeedAt = nowMs;
    }
    if (!opts.fromTameInv) {
      if ((state.inv[resolvedId] || 0) <= 0) return;
      state.inv[resolvedId] -= 1;
    }
    if (resolvedId === 'narcotic') {
      const arkWS = window.KNG && window.KNG.ArkWeightStats;
      if (arkWS && arkWS.feedNarcoticToSleeping) {
        const res = arkWS.feedNarcoticToSleeping(entity, resolvedId);
        const fmt = arkWS.formatTorporTime ? arkWS.formatTorporTime(res.wakeupSec) : `${res.wakeupSec}s`;
        api.toast(`🧪 Đã bơm Thuốc Gây Mê (+${res.added || it.torporFill} Torpor • Tỉnh sau ${fmt})!`, 'info');
      } else {
        const mT = entity.maxTorpor || 100;
        entity.torpor = Math.min(mT, (entity.torpor || 0) + it.torporFill);
        api.toast(`🧪 Đã bơm Thuốc Gây Mê (+${it.torporFill} Torpor)!`, 'info');
      }
      return;
    }
    const foodList = T.getSpeciesTamingFoods(entity.spec);
    const matched = opts.multObj || foodList.find(f => f.id === resolvedId);
    const tierMult = matched ? matched.mult : (it.kibbleTier ? 3.5 : 0.75);
    const effKeep = matched ? matched.effKeep : (it.effKeep || 0.70);
    const auraBonus = state.tameAuraTimer > 0 ? 1.25 : 1.0;
    const boostBonus = state.tameBoostTimer > 0 ? 2.0 : 1.0;
    const statBonus = 1 + (state.player.stats.tame || 0) * 0.04;
    const baseGain = matched ? 17.5 : 8.5;
    const tier = Math.max(1, Math.min(4, Number((entity.spec && entity.spec.sizeTier) || 2)));
    const tierDiv = tier <= 1 ? 1.0 : tier === 2 ? 2.35 : tier === 3 ? 3.9 : 4.5;
    const lvScale = Math.min(2.2, 1 + (Math.max(1, Number(entity.lv) || 1)) / 140);
    const effMult = tierMult <= 3.5 ? tierMult : (3.5 + (tierMult - 3.5) * 0.45);
    const worldTameRate = Math.max(0.25, (window.KNG.getWorldRates && Number(window.KNG.getWorldRates().tame)) || 1.0);
    const breedingEvMult = (state.worldEvent && state.worldEvent.type === 'breeding_season' && state.worldEvent.endsAt > (state.time || 0)) ? 1.6 : 1.0;
    const rawProg = (baseGain * effMult * auraBonus * boostBonus * statBonus * worldTameRate * breedingEvMult) / (tierDiv * lvScale);
    const progAdd = Math.max(1.2, Math.round(rawProg * 10) / 10);
    if (effKeep < 0.96) {
      const effLoss = Math.max(1, Math.round((1 - effKeep) * 26 * Math.min(1.5, progAdd / 16)));
      entity.tameEff = Math.max(25, (entity.tameEff || 100) - effLoss);
    }
    entity.tameProg = Math.min(100, Math.round(((entity.tameProg || 0) + progAdd) * 10) / 10);
    entity.eatT = 0.65;
    const lbl = matched ? `${tierMult}x` : 'Không hợp';
    const progTxt = progAdd >= 10 ? Math.round(progAdd) : progAdd.toFixed(1);
    api.floater(entity.x, entity.y - 28, `+${progTxt}% (${lbl})`, tierMult >= 4.5 ? '#ffe066' : '#8cff9d');
    if (entity.tameProg >= 100) {
      entity.dead = true; api.closeModal();
      const effPct = (entity.tameEff || 100);
      const bonusLv = Math.round(entity.lv * 0.5 * (effPct / 100));
      api.addTamedPet(entity.spec, entity.lv + Math.min(60, bonusLv), entity.element, `Thuần hóa (${effPct}% HQ)`, effPct / 100, false, { gender: entity.gender });
    }
  };

  T.hasLivingBabyParent = function(entity, state) {
    if (!entity || !state || !Array.isArray(state.entities)) return false;
    const ex = entity.x || 0, ey = entity.y || 0;
    for (let i = 0; i < state.entities.length; i++) {
      const o = state.entities[i];
      if (!o || o.dead || o === entity || o.isBaby) continue;
      if (Math.hypot((o.x || 0) - ex, (o.y || 0) - ey) > 550) continue;
      if ((entity.parentId && o.id === entity.parentId) || o.creatureId === entity.creatureId) {
        return true;
      }
    }
    return false;
  };

  const TAME_METHOD_SETS = {
    passive: new Set(['dodo', 'elk', 'giant_beaver', 'giant_turtle', 'giant_frog', 'unicorn', 'parasaur', 'coelacanth']),
    egg_steal: new Set(['fire_drake', 'ice_wyvern', 'crystal_drake', 'magma_wyvern', 'glacier_wyvern', 'deinonychus', 'phoenix']),
    combat_respect: new Set(['griffin', 'kirin', 'cerberus', 'roc'])
  };

  T.TAME_METHOD_SETS = TAME_METHOD_SETS;
  T.getTameMethod = function(spec) {
    if (!spec) return { id: 'knockout', icon: '💤', label: 'Bắn Xỉu Cho Ăn', hint: 'Bắn gây mê làm xỉu rồi bấm E mở túi cho ăn Kibble / Thịt / Quả' };
    const id = String(spec.id || spec.creatureId || '').toLowerCase();
    if (spec.isBoss || id.startsWith('boss_')) {
      return { id: 'boss', icon: '👹', label: 'Siêu Boss', hint: 'Không thể thuần hóa — hạ để nhận Cổ Vật & công thức Boss' };
    }
    if (spec.mecha) {
      return { id: 'mecha_hack', icon: '⚡', label: 'EMP & Giải Mã', hint: 'Dùng đạn EMP làm tê liệt rồi bấm E giải mã bằng Bộ Giải Mã' };
    }
    if (TAME_METHOD_SETS.passive.has(id)) {
      return { id: 'passive', icon: '🧺', label: 'Cho Ăn Hòa Bình', hint: 'Lại gần bấm E cho ăn hòa bình — không cần bắn xỉu' };
    }
    if (TAME_METHOD_SETS.egg_steal.has(id)) {
      return { id: 'egg_steal', icon: '🥚', label: 'Cướp Trứng Ấp Nở', hint: 'Tìm Ổ Trứng hoang dã để nhặt về ấp tại Lò Ấp (cẩn thận rồng gần đó truy đuổi)' };
    }
    if (TAME_METHOD_SETS.combat_respect.has(id)) {
      return { id: 'combat_respect', icon: '⚔️', label: 'Đánh Khuất Phục', hint: 'Kéo máu xuống ≤30% để khuất phục (25s) rồi lại gần bấm E cho ăn / dùng Viên Nang' };
    }
    return { id: 'knockout', icon: '💤', label: 'Bắn Xỉu Cho Ăn', hint: 'Bắn gây mê làm xỉu rồi bấm E mở túi cho ăn Kibble / Thịt / Quả' };
  };

  T.pickBestOwnedTamingFood = function(spec, state) {
    const inv = (state && state.inv) || {};
    const foods = T.getSpeciesTamingFoods(spec).slice().sort((a, b) => (Number(b.mult) || 0) - (Number(a.mult) || 0));
    for (let i = 0; i < foods.length; i++) {
      if ((inv[foods[i].id] || 0) > 0) return foods[i];
    }
    return null;
  };

  T.interactWild = function(entity, state, api) {
    if (entity.isElite) { api.toast('★ Quái Tinh Anh quá hung dữ — không thể thuần hóa!', 'bad'); return true; }
    const spec = entity.spec;
    const chk = T.canTame(state.player.lv, spec);
    if (!chk.ok) { api.toast(chk.reason, 'bad'); return true; }
    if (entity.submitting) {
      const owned = T.pickBestOwnedTamingFood(spec, state);
      const hasCap = !!(state.inv && state.inv.capsule > 0);
      if (!owned && !hasCap) {
        const best = T.getBestTamingFood ? T.getBestTamingFood(spec) : null;
        const bIt = best && window.KNG.ITEMS[best.id];
        api.toast(`👑 ${spec.name} đang phục tùng! Cần ${bIt ? bIt.icon + ' ' + bIt.name : 'thức ăn ưa thích'} hoặc Viên Nang Thu Thú!`, 'info');
        return true;
      }
      if (owned) {
        state.inv[owned.id] -= 1;
        if (state.inv[owned.id] <= 0) delete state.inv[owned.id];
        const it = window.KNG.ITEMS[owned.id] || { name: owned.id };
        const isTop = !!(it.kibbleTier || owned.mult >= 3.0 || owned.id === spec.preferredFood);
        const gain = isTop ? 100 : 50;
        entity.tameProg = Math.min(100, (Number(entity.tameProg) || 0) + gain);
        entity.tameEff = Math.min(100, (Number(entity.tameEff) || 90) + (isTop ? 10 : 0));
        entity.submitTimer = Math.max(Number(entity.submitTimer) || 0, 10);
        entity.eatT = 0.65;
        if (api.floater) api.floater(entity.x, entity.y - 42, `👑 +${gain}% Phục Tùng`, '#fde047');
        if (entity.tameProg >= 100) {
          entity.dead = true;
          entity.submitting = false;
          const effPct = Math.round(entity.tameEff || 100);
          const bonusLv = Math.round(entity.lv * 0.5 * (effPct / 100));
          api.addTamedPet(spec, entity.lv + Math.min(60, bonusLv), entity.element, `Khuất phục ⚔️ (${effPct}% HQ)`, effPct / 100, false, { gender: entity.gender });
        } else {
          api.toast(`👑 Đã cho ${spec.name} ăn ${it.name} (${Math.round(entity.tameProg)}/100%)!`, 'good');
        }
        return true;
      }
      // Fallback: dùng Viên Nang Thu Thú
      state.inv.capsule -= 1;
      if (state.inv.capsule <= 0) delete state.inv.capsule;
      entity.tameProg = Math.min(100, (Number(entity.tameProg) || 0) + 55);
      entity.tameEff = Math.min(100, (Number(entity.tameEff) || 85) + 15);
      entity.submitTimer = Math.max(Number(entity.submitTimer) || 0, 10);
      if (api.floater) api.floater(entity.x, entity.y - 42, `🔮 +55% Phục Tùng`, '#c084fc');
      if (entity.tameProg >= 100) {
        entity.dead = true;
        entity.submitting = false;
        const effPct = Math.round(entity.tameEff || 100);
        const bonusLv = Math.round(entity.lv * 0.5 * (effPct / 100));
        api.addTamedPet(spec, entity.lv + Math.min(60, bonusLv), entity.element, `Khuất phục ⚔️ (${effPct}% HQ)`, effPct / 100, false, { gender: entity.gender });
      } else {
        api.toast(`🔮 Viên Nang Thu Thú: ${spec.name} đạt ${Math.round(entity.tameProg)}/100%!`, 'good');
      }
      return true;
    }
    if (entity.isBaby) {
      if (!T.hasLivingBabyParent(entity, state)) {
        entity.dead = true;
        api.addTamedPet(spec, entity.lv, entity.element, 'Nhận nuôi con non', 1.0, false, {
          gender: entity.gender,
          isBaby: true,
          wildAdopted: true,
          maturation: typeof entity.maturation === 'number' ? Math.max(0, Math.min(0.25, entity.maturation)) : 0
        });
        api.toast(`🍼 Đã nhận nuôi con non ${spec.name} (mồ côi — không tốn thức ăn)!`, 'good');
        return true;
      }
      const nowMs = Date.now();
      if (entity._babyFeedAt && nowMs - entity._babyFeedAt < 1200) {
        return true;
      }
      const foods = T.getSpeciesTamingFoods(spec);
      const ownedFood = foods.find(f => (state.inv && state.inv[f.id] || 0) > 0);
      if (!ownedFood) {
        const bestFood = foods[0];
        const bestName = (bestFood && window.KNG.ITEMS && window.KNG.ITEMS[bestFood.id] && window.KNG.ITEMS[bestFood.id].name)
          || (window.KNG.ITEMS && window.KNG.ITEMS[spec.preferredFood] && window.KNG.ITEMS[spec.preferredFood].name)
          || 'thức ăn phù hợp';
        api.toast(`🍼 Tiêu diệt cha/mẹ con non để nhận nuôi miễn phí, hoặc mang ${bestName} để cho ăn thuần hóa!`, 'info');
        return true;
      }
      entity._babyFeedAt = nowMs;
      state.inv[ownedFood.id] -= 1;
      if (state.inv[ownedFood.id] <= 0) delete state.inv[ownedFood.id];
      const mult = Number(ownedFood.mult) || 1.0;
      let gain = 25;
      if (mult >= 7.0) gain = 100;
      else if (mult >= 5.0) gain = 90;
      else if (mult >= 4.0) gain = 85;
      else if (mult >= 2.6) gain = Math.round(50 + Math.min(1, (mult - 2.6) / 1.2) * 15);
      else if (mult >= 1.3) gain = 36;
      else gain = 22 + Math.floor(Math.random() * 7);
      if (state.tameBoostTimer > 0) gain = Math.round(gain * 1.4);
      const babyTameRate = Math.max(0.25, (window.KNG.getWorldRates && Number(window.KNG.getWorldRates().tame)) || 1.0);
      const breedingEvMultB = (state.worldEvent && state.worldEvent.type === 'breeding_season' && state.worldEvent.endsAt > (state.time || 0)) ? 1.6 : 1.0;
      gain = Math.max(1, Math.round(gain * babyTameRate * breedingEvMultB));
      entity.tameProg = Math.min(100, (Number(entity.tameProg) || 0) + gain);
      if (api.floater) api.floater(entity.x, entity.y - 34, `🍖 +${gain}% Thuần hóa`, '#7cff9b');
      if (entity.tameProg >= 100) {
        entity.dead = true;
        api.addTamedPet(spec, entity.lv, entity.element, 'Cho ăn con non', 1.0, false, {
          gender: entity.gender,
          isBaby: true,
          wildAdopted: true,
          maturation: typeof entity.maturation === 'number' ? Math.max(0, Math.min(0.25, entity.maturation)) : 0
        });
        api.toast(`🍼 Đã thuần hóa thành công con non ${spec.name}!`, 'good');
      } else {
        const fName = (window.KNG.ITEMS && window.KNG.ITEMS[ownedFood.id] && window.KNG.ITEMS[ownedFood.id].name) || ownedFood.id;
        api.toast(`🍖 Đã cho ${spec.name} con ăn ${fName} (${Math.round(entity.tameProg)}/100%)!`, 'good');
      }
      return true;
    }
    if (entity.sleeping) { api.openDinoInv(entity); return true; }
    if (entity.hackable && entity.mecha) {
      if ((state.inv.hacker_tool || 0) <= 0) { api.toast('Cần Bộ Giải Mã Thú Cơ Khí để hack!', 'bad'); return true; }
      state.inv.hacker_tool -= 1;
      if (state.inv.hacker_tool <= 0) delete state.inv.hacker_tool;
      entity.dead = true;
      api.addTamedPet(spec, entity.lv, entity.element, 'Giải mã EMP', 1.0, false, { gender: entity.gender }); return true;
    }
    const tm = T.getTameMethod(spec);
    if (tm.id === 'passive' && !(entity.provoked > 0)) {
      if ((Number(entity.passiveFeedCd) || 0) > 0) {
        api.toast(`⏳ Chờ ${Math.ceil(entity.passiveFeedCd)}s để cho ${spec.name} ăn tiếp!`, 'info');
        return true;
      }
      const owned = T.pickBestOwnedTamingFood(spec, state);
      if (!owned) {
        const best = T.getBestTamingFood ? T.getBestTamingFood(spec) : null;
        const bIt = best && window.KNG.ITEMS[best.id];
        api.toast(`🧺 Mang theo ${bIt ? bIt.icon + ' ' + bIt.name : 'thức ăn phù hợp / Kibble'} để cho ${spec.name} ăn hòa bình!`, 'info');
        return true;
      }
      state.inv[owned.id] -= 1;
      if (state.inv[owned.id] <= 0) delete state.inv[owned.id];
      const it = window.KNG.ITEMS[owned.id] || { name: owned.id };
      const tier = Math.max(1, Math.min(4, Number(spec.sizeTier) || 1));
      const baseP = tier <= 1 ? 26 : tier === 2 ? 20 : 18;
      const multBonus = it.kibbleTier ? 1.85 : (owned.mult >= 3.0 ? 1.65 : (owned.mult >= 1.5 ? 1.25 : 1.0));
      const boostBonus = state.tameBoostTimer > 0 ? 2.0 : 1.0;
      const worldTameRate = Math.max(0.25, (window.KNG.getWorldRates && Number(window.KNG.getWorldRates().tame)) || 1.0);
      const breedEv = (state.worldEvent && state.worldEvent.type === 'breeding_season' && state.worldEvent.endsAt > (state.time || 0)) ? 1.6 : 1.0;
      const gain = Math.max(15, Math.min(100, Math.round(baseP * multBonus * boostBonus * worldTameRate * breedEv)));
      entity.tameProg = Math.min(100, (Number(entity.tameProg) || 0) + gain);
      if ((owned.effKeep || 0.9) < 0.95) entity.tameEff = Math.max(40, (entity.tameEff || 100) - 5);
      entity.passiveFeedCd = 6.0;
      entity.eatT = 0.65;
      if (api.floater) api.floater(entity.x, entity.y - 36, `❤️ +${gain}% Hòa Bình`, '#ff77bb');
      if (entity.tameProg >= 100) {
        entity.dead = true;
        const effPct = Math.round(entity.tameEff || 100);
        const bonusLv = Math.round(entity.lv * 0.5 * (effPct / 100));
        api.addTamedPet(spec, entity.lv + Math.min(60, bonusLv), entity.element, `Hòa bình 🧺 (${effPct}% HQ)`, effPct / 100, false, { gender: entity.gender });
      } else {
        api.toast(`🧺 Đã cho ${spec.name} ăn ${it.name} (${Math.round(entity.tameProg)}/100%) — chờ 6s!`, 'good');
      }
      return true;
    }
    return false;
  };

  window.KNG.Taming = T;
})();
