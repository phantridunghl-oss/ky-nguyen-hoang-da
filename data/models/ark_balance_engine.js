/**
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — ARK v1.8.9 Balance Engine (#C03 + #C04 Complete)
 * Đường dẫn lưu file: data/models/ark_balance_engine.js
 * Exports: window.KNG.ArkBalance & window.KNG.ArkHarvestMatrix
 *
 * Tự động hook an toàn lên window.KNG, window.KNG.ArkWeightStats, window.KNG.Taming
 * và window.KNG.PatchPart2V144.HarvestValidator:
 *  1. Đường cong EXP Lên Cấp chuẩn ARK (Người chơi Lv.1->220 & Thú thuần +75/+88 cấp cộng thêm)
 *  2. Chia sẻ EXP chuẩn ARK giữa Người cưỡi & Thú đang cưỡi (Chiến đấu / Thu thập / Chế tạo)
 *  3. Công thức Giáp & Yên Cưỡi chuẩn ARK: DamageTaken = RawDamage * (100 / (100 + TotalArmor))
 *  4. Quy tắc cộng điểm HP/STA/OXY/FOOD chỉ tăng trần max (không bơm đầy tức thì)
 *  5. (#C04) Ma Trận Sản Lượng Thu Thập Tài Nguyên chuẩn ARK:
 *     - Tay không vs Cuốc/Rìu theo bậc (Đá -> Sắt -> Aether) vs Thú chuyên dụng (có trần % Melee)
 *     - Kích thước Cây/Đá (Small 60%, Medium 100%, Large 170%, Giant 240%) & Cạo Xác 2.5D
 */
(function (global) {
  'use strict';

  const KNG = (global.KNG = global.KNG || {});

  const CONFIG = {
    VERSION: '1.8.9',
    PLAYER_MAX_LEVEL: 220,
    PET_DOMESTIC_CAP_NORMAL: 75,
    PET_DOMESTIC_CAP_ELITE: 88, // Mecha / Long Tộc (Wyvern, Drake) / Đột biến / Boss-tier
    PLAYER_XP_BASE: 6.2,
    PLAYER_XP_EXPONENT: 1.85,
    ARMOR_DIVISOR: 100,
    ACID_ARMOR_SHRED: 0.40,
    IMPRINT_RIDER_DR: 0.30, // 30% giảm sát thương khi chủ cưỡi thú đã Imprint 100%
    EXP_SHARE: {
      combat_mounted:   { rider: 0.50, pet: 1.00 },
      combat_companion: { rider: 1.00, pet: 0.65 },
      harvest_mounted:  { rider: 0.55, pet: 0.85 },
      craft_mounted:    { rider: 1.00, pet: 0.50 },
      craft_solo:       { rider: 1.00, pet: 0.00 },
      combat_solo:      { rider: 1.00, pet: 0.00 },
      harvest_solo:     { rider: 1.00, pet: 0.00 }
    },
    HARVEST: {
      MAX_MELEE_MULT: 2.60, // Trần chống lạm phát sản lượng theo % Melee của thú
      NODE_SIZE_MULT: {
        small:  0.60,
        medium: 1.00,
        large:  1.70,
        giant:  2.40
      },
      // Hệ số sản lượng & hao mòn độ bền theo bậc công cụ (Đá = 1, Sắt = 2, Aether = 3)
      TOOL_TIER_YIELD:      { 0: 0.50, 1: 1.00, 2: 2.60, 3: 4.50 },
      TOOL_TIER_DURABILITY: { 0: 0.00, 1: 2.00, 2: 1.20, 3: 0.60 },
      BARE_HAND_TREE_SELF_DMG: 2
    }
  };

  // =========================================================================
  // 1. ĐƯỜNG CONG EXP CẦN ĐỂ LÊN CẤP — NGƯỜI CHƠI (Lv.1 -> 220)
  // =========================================================================
  function getPlayerExpRequired(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    if (lv >= CONFIG.PLAYER_MAX_LEVEL) return Infinity;
    if (lv <= 15) {
      return Math.round(45 + Math.pow(lv, 1.55) * 12.5);
    }
    const midCurve = CONFIG.PLAYER_XP_BASE * Math.pow(lv, CONFIG.PLAYER_XP_EXPONENT);
    if (lv <= 50) {
      return Math.round(midCurve);
    }
    const endgameBonus = Math.pow(lv - 50, 1.65) * 28;
    return Math.round(midCurve + endgameBonus);
  }

  // =========================================================================
  // 2. ĐƯỜNG CONG EXP THÚ THUẦN (+75 -> +88 CẤP CỘNG THÊM SAU THUẦN HÓA)
  // =========================================================================
  function getPetMaxDomesticCap(pet, spec) {
    const sp = spec || (pet && KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    const isEliteTier = !!(
      (pet && (pet.mecha || pet.mutated || pet.element)) ||
      sp.mecha ||
      sp.tier === 'dragon' ||
      sp.tier === 'mecha' ||
      sp.id === 'fire_drake' ||
      sp.id === 'ice_wyvern' ||
      sp.id === 'aether_rex'
    );
    const baseCap = isEliteTier ? CONFIG.PET_DOMESTIC_CAP_ELITE : CONFIG.PET_DOMESTIC_CAP_NORMAL;
    const bonusCap = (pet && Number(pet.bonusDomesticCap)) || 0;
    return Math.max(baseCap, Math.floor(baseCap + bonusCap));
  }

  function getPetExpRequired(domesticLevel, maxCap) {
    const cap = Number(maxCap) || CONFIG.PET_DOMESTIC_CAP_NORMAL;
    const d = Math.max(0, Math.floor(Number(domesticLevel) || 0));
    if (d >= cap) return Infinity;
    const step = d + 1;
    if (step <= 10) {
      return Math.round(18 + Math.pow(step, 1.55) * 10.5);
    }
    const base = 5.4 * Math.pow(step, 1.85);
    const lateTail = step > 55 ? Math.pow(step - 55, 1.7) * 32 : 0;
    return Math.round(base + lateTail);
  }

  // =========================================================================
  // 3. CHIA SẺ EXP CHUẨN ARK (NGƯỜI CƯỠI & THÚ ĐANG CƯỠI)
  // =========================================================================
  function computeSharedExp(rawExp, sourceType, opts) {
    const base = Math.max(0, Number(rawExp) || 0);
    if (base <= 0) return { mode: 'none', riderExp: 0, petExp: 0 };
    opts = opts || {};
    const key = opts.isMounted
      ? (sourceType === 'craft' ? 'craft_mounted' : sourceType === 'harvest' ? 'harvest_mounted' : 'combat_mounted')
      : opts.hasActivePet
        ? (sourceType === 'combat' ? 'combat_companion' : sourceType === 'craft' ? 'craft_solo' : 'harvest_solo')
        : (sourceType === 'craft' ? 'craft_solo' : sourceType === 'harvest' ? 'harvest_solo' : 'combat_solo');

    const ratio = CONFIG.EXP_SHARE[key] || CONFIG.EXP_SHARE.combat_solo;
    const mult = Number(opts.expMult) || 1.0;
    return {
      mode: key,
      riderExp: Math.round(base * ratio.rider * mult),
      petExp: Math.round(base * ratio.pet * mult)
    };
  }

  function applyPlayerExp(player, amount, opts) {
    if (!player) return { leveledUp: false, levelsGained: 0, expAdded: 0 };
    opts = opts || {};
    const cap = Math.min(CONFIG.PLAYER_MAX_LEVEL, Number(opts.maxLevelCap) || CONFIG.PLAYER_MAX_LEVEL);
    const add = Math.max(0, Math.round(Number(amount) || 0));

    const curReq = getPlayerExpRequired(player.lv || 1);
    if (Number.isFinite(curReq)) player.maxExp = curReq;

    if (add > 0) {
      player.score = (player.score || 0) + add;
      player.exp = (player.exp || 0) + add;
    }

    let gained = 0;
    while ((player.lv || 1) < cap && (player.exp || 0) >= (player.maxExp || curReq)) {
      const req = getPlayerExpRequired(player.lv || 1);
      if (!Number.isFinite(req) || player.exp < req) break;
      player.exp -= req;
      player.lv = (player.lv || 1) + 1;
      player.statPts = (player.statPts || 0) + 3;
      player.techPts = (player.techPts || 0) + 1;
      const nextReq = getPlayerExpRequired(player.lv);
      player.maxExp = Number.isFinite(nextReq) ? nextReq : req;
      gained += 1;
    }
    if ((player.lv || 1) >= cap && player.exp > player.maxExp) {
      player.exp = player.maxExp;
    }
    return { leveledUp: gained > 0, levelsGained: gained, expAdded: add, lv: player.lv, maxExp: player.maxExp };
  }

  function applyPetExp(pet, amount, spec) {
    if (!pet || !amount || amount <= 0) return { leveledUp: false, levelsGained: 0, expAdded: 0 };
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    const maxCap = getPetMaxDomesticCap(pet, sp);
    const add = Math.max(0, Math.round(Number(amount) || 0));

    if (pet.domesticLevel == null) {
      const spent = pet.arkLevelUps
        ? Object.values(pet.arkLevelUps).reduce((a, v) => a + (Number(v) || 0), 0)
        : (pet.allocatedCount || 0);
      pet.domesticLevel = Math.min(maxCap, spent + (pet.pendingPts || 0));
    }
    if (pet.tamedBaseLevel == null) {
      const spent = pet.arkLevelUps
        ? Object.values(pet.arkLevelUps).reduce((a, v) => a + (Number(v) || 0), 0)
        : (pet.allocatedCount || 0);
      pet.tamedBaseLevel = Math.max(1, (pet.lv || 1) - spent);
    }

    if (pet.domesticLevel >= maxCap) {
      pet.domesticExp = 0;
      pet.domesticNextExp = Infinity;
      pet.exp = 0;
      pet.nextExp = Infinity;
      return { leveledUp: false, levelsGained: 0, expAdded: 0, maxed: true, domesticLevel: pet.domesticLevel, maxCap };
    }

    pet.domesticExp = (Number(pet.domesticExp != null ? pet.domesticExp : pet.exp) || 0) + add;
    let gained = 0;
    while (pet.domesticLevel < maxCap) {
      const req = getPetExpRequired(pet.domesticLevel, maxCap);
      if (!Number.isFinite(req) || pet.domesticExp < req) break;
      pet.domesticExp -= req;
      pet.domesticLevel += 1;
      pet.pendingPts = (Number(pet.pendingPts) || 0) + 1;
      pet.statPoints = pet.pendingPts;
      pet.unspentPoints = pet.pendingPts;
      gained += 1;
    }

    const nextReq = pet.domesticLevel >= maxCap ? Infinity : getPetExpRequired(pet.domesticLevel, maxCap);
    pet.domesticNextExp = nextReq;
    if (pet.domesticLevel >= maxCap) pet.domesticExp = 0;
    pet.exp = pet.domesticExp;
    pet.nextExp = nextReq;
    if (Number.isFinite(nextReq)) pet.maxExp = nextReq;

    return {
      leveledUp: gained > 0,
      levelsGained: gained,
      expAdded: add,
      domesticLevel: pet.domesticLevel,
      maxCap
    };
  }

  function grantBalancedExp(player, pet, rawExp, sourceType, opts) {
    opts = opts || {};
    const share = computeSharedExp(rawExp, sourceType || 'combat', {
      isMounted: !!opts.isMounted && !!pet,
      hasActivePet: !!pet && !opts.skipPet,
      expMult: opts.expMult || 1.0
    });
    const pRes = player ? applyPlayerExp(player, share.riderExp, opts) : null;
    const petRes = (pet && share.petExp > 0 && !opts.skipPet) ? applyPetExp(pet, share.petExp, opts.spec) : null;
    return { share, player: pRes, pet: petRes };
  }

  // =========================================================================
  // 4. CÔNG THỨC GIÁP & YÊN CƯỠI CHUẨN ARK
  //    DamageTaken = RawDamage * (100 / (100 + TotalArmor))
  // =========================================================================
  function getTotalPlayerArmor(player, state) {
    if (!player) return 0;
    let total = 0;

    if (typeof KNG.computePlayerArmorStats === 'function') {
      total = KNG.computePlayerArmorStats(player, state).def || 0;
    }

    if (total <= 0 && player.equippedArmorParts && typeof player.equippedArmorParts === 'object') {
      Object.values(player.equippedArmorParts).forEach(part => {
        if (part && typeof part.armor === 'number' && (part.durability == null || part.durability > 0)) {
          total += part.armor;
        }
      });
    }

    if (total <= 0 && player.armorId && Array.isArray(KNG.ARMORS)) {
      const a = KNG.ARMORS.find(x => x.id === player.armorId);
      const aBroken = a && KNG.ArkDurabilityV226 && KNG.ArkDurabilityV226.isBroken('armor', a.id, state);
      if (a && !aBroken) {
        const rarId = state && state.armorRarities ? state.armorRarities[a.id] : null;
        const rarObj = (KNG.RARITIES || []).find(r => r.id === rarId);
        const rarMult = rarObj ? rarObj.mult : 1.0;
        const enhLv = state && state.enhancements && state.enhancements['a:' + a.id]
          ? (state.enhancements['a:' + a.id].lv || 0)
          : 0;
        const enhMult = 1 + enhLv * 0.10;
        total = Math.round((a.armor != null ? a.armor : (a.def || 0)) * rarMult * enhMult);
      }
    }

    if (total <= 0 && typeof player.def === 'number') {
      total = Math.max(0, player.def);
    }
    const fortResist = Math.min(18, Math.floor((player.fortitude || 0) * 0.4));
    return Math.max(0, total + fortResist);
  }

  function getTotalCreatureArmor(creature, opts) {
    if (!creature) return 0;
    opts = opts || {};
    let total = 0;

    if (creature.spec && typeof creature.spec.armor === 'number') {
      total += creature.spec.armor;
    } else if (typeof creature.armor === 'number') {
      total += creature.armor;
    }

    if (creature.saddle) {
      const saddleId = typeof creature.saddle === 'string'
        ? creature.saddle
        : (creature.habitat === 'air' ? 'saddle_air' : creature.habitat === 'water' ? 'saddle_water' : 'saddle_land');
      const sItem = KNG.ITEMS && KNG.ITEMS[saddleId];
      const baseSaddleArmor = (sItem && typeof sItem.armor === 'number') ? sItem.armor : 25;
      const saddleEnh = Number(opts.saddleEnhLv || creature.saddleLv || 0);
      total += Math.round(baseSaddleArmor * (1 + saddleEnh * 0.12));
    }

    if (typeof creature.def === 'number' && creature.def > 0) {
      total += creature.def;
    }
    return Math.max(0, total);
  }

  function computeDamageTaken(rawDamage, totalArmor, opts) {
    const raw = Math.max(0, Number(rawDamage) || 0);
    if (raw <= 0) return 0;
    opts = opts || {};

    let effArmor = Math.max(0, Number(totalArmor) || 0);
    if (opts.armorPierce) effArmor *= 0.5;
    if (opts.acidShred || (opts.statusEffects && opts.statusEffects.acid)) {
      effArmor *= (1 - CONFIG.ACID_ARMOR_SHRED);
    }

    let taken = raw * (CONFIG.ARMOR_DIVISOR / (CONFIG.ARMOR_DIVISOR + effArmor));
    if (opts.imprintRiderBonus) {
      taken *= (1 - CONFIG.IMPRINT_RIDER_DR);
    }
    return Math.max(1, Math.round(taken));
  }

  function computeArmorDurabilityLoss(rawDamage, totalArmor) {
    const raw = Math.max(0, Number(rawDamage) || 0);
    const arm = Math.max(0, Number(totalArmor) || 0);
    if (raw <= 0 || arm <= 0) return 0;
    const absorbed = Math.max(0, raw - computeDamageTaken(raw, arm));
    return Math.max(1, Math.round(absorbed * 0.25));
  }

  // =========================================================================
  // 5. QUY TẮC CỘNG ĐIỂM CHỈ SỐ (CHỈ TĂNG TRẦN MAX, KHÔNG BƠM ĐẦY TỨC THÌ!)
  // =========================================================================
  function allocatePlayerStatARK(player, stat, amount) {
    if (!player || !stat) return 0;
    const valid = ['hp', 'sta', 'oxy', 'food', 'weight', 'atk', 'tame', 'spd', 'fort'];
    if (!valid.includes(stat)) return 0;
    const avail = Math.max(0, Math.floor(Number(player.statPts) || 0));
    if (avail <= 0) return 0;

    const want = amount === 'max' ? avail : Math.min(avail, Math.max(1, Math.floor(Number(amount) || 1)));
    const growth = KNG.getHeroStatGrowth
      ? KNG.getHeroStatGrowth(player.heroId)
      : { hp: 10, sta: 10, oxy: 20, food: 10, weight: 10, atk: 5, tame: 4, spd: 1.5, fort: 2 };

    if (!player.stats) player.stats = {};
    player.stats[stat] = (player.stats[stat] || 0) + want;
    player.statPts = avail - want;

    const delta = (Number(growth[stat]) || 10) * want;

    if (stat === 'hp') {
      player.maxHp = Math.round((player.maxHp || 100) + delta);
      if (player.hp != null) player.hp = Math.min(player.hp, player.maxHp);
    } else if (stat === 'sta') {
      player.maxSta = Math.round((player.maxSta || 100) + delta);
      if (player.sta != null) player.sta = Math.min(player.sta, player.maxSta);
    } else if (stat === 'oxy') {
      player.maxOxy = Math.round((player.maxOxy || 100) + delta);
      if (player.oxy != null) player.oxy = Math.min(player.oxy, player.maxOxy);
    } else if (stat === 'food') {
      player.maxFood = Math.round((player.maxFood || 100) + delta);
      if (player.food != null) player.food = Math.min(player.food, player.maxFood);
    } else if (stat === 'weight') {
      player.maxWeight = Math.round((player.maxWeight || 100) + delta);
    } else if (stat === 'atk') {
      player.atk = Math.round((player.atk || 10) + delta);
    } else if (stat === 'fort') {
      player.fort = Math.round((player.fort || 0) + delta);
    }
    return want;
  }

  function allocatePetStatStrict(pet, stat, amount, spec) {
    if (!pet || !stat) return 0;
    const valid = ['hp', 'sta', 'oxy', 'food', 'weight', 'atk', 'spd'];
    if (!valid.includes(stat)) return 0;

    const avail = (Number(pet.pendingPts) || 0) + (Number(pet.statPts) || 0);
    if (avail <= 0) return 0;
    const want = amount === 'max' ? avail : Math.min(avail, Math.max(1, Math.floor(Number(amount) || 1)));

    const prevHp = pet.hp;
    const prevSta = pet.sta;
    const prevOxy = pet.oxy;
    const prevFood = pet.food;

    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    const tg = (sp && sp.tamedGrowth) || { hp: 0.056, atk: 0.025, sta: 0.10, weight: 0.042, food: 0.10, oxy: 0.10 };
    if (!pet.arkLevelUps) pet.arkLevelUps = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };
    if (!pet.stats) pet.stats = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0, def: 0 };
    if (!pet.arkBaseStats) {
      pet.arkBaseStats = {
        hp: Number(pet.baseMaxHp || pet.maxHp || sp.hp || 100),
        sta: Number(pet.baseMaxSta || pet.maxSta || sp.sta || 150),
        oxy: Number(pet.baseMaxOxy || pet.maxOxy || sp.oxy || 150),
        food: Number(pet.baseMaxFood || pet.maxFood || sp.food || 1000),
        weight: Number(pet.baseMaxWeight || pet.maxWeight || sp.weight || 200),
        atk: Number(pet.baseAtk || pet.atk || sp.atk || 20),
        spd: Math.round(Number(sp.spd || pet.baseSpd || pet.spd || 100))
      };
    }

    let spent = 0;
    for (let i = 0; i < want; i++) {
      if ((pet.pendingPts || 0) > 0) {
        pet.pendingPts -= 1;
      } else if ((pet.statPts || 0) > 0) {
        pet.statPts -= 1;
      } else break;
      pet.arkLevelUps[stat] = (pet.arkLevelUps[stat] || 0) + 1;
      pet.stats[stat] = (pet.stats[stat] || 0) + 1;
      spent += 1;
    }

    const b = pet.arkBaseStats;
    const up = pet.arkLevelUps;
    pet.maxHp = Math.round(b.hp * (1 + (up.hp || 0) * tg.hp));
    pet.maxSta = Math.round(b.sta * (1 + (up.sta || 0) * tg.sta));
    pet.maxOxy = Math.round(b.oxy * (1 + (up.oxy || 0) * tg.oxy));
    pet.maxFood = Math.round(b.food * (1 + (up.food || 0) * tg.food));
    pet.maxWeight = Math.round(b.weight * (1 + (up.weight || 0) * tg.weight));
    pet.atk = Math.round(b.atk * (1 + (up.atk || 0) * tg.atk));

    const tier = sp.sizeTier || 2;
    const spdCap = tier >= 3 ? 1.55 : tier === 2 ? 1.75 : 1.90;
    const spdMult = Math.min(spdCap, 1 + (up.spd || 0) * 0.012);
    pet.spd = Math.round(b.spd * spdMult);
    pet.spdPct = Math.round(spdMult * 100);

    if (prevHp != null) pet.hp = Math.min(prevHp, pet.maxHp);
    if (prevSta != null) pet.sta = Math.min(prevSta, pet.maxSta);
    if (prevOxy != null) pet.oxy = Math.min(prevOxy, pet.maxOxy);
    if (prevFood != null) pet.food = Math.min(prevFood, pet.maxFood);

    const totalSpent = Object.values(up).reduce((a, v) => a + (Number(v) || 0), 0);
    pet.spentStatPoints = totalSpent;
    pet.allocatedCount = totalSpent;
    pet.statPoints = pet.pendingPts || 0;
    pet.unspentPoints = pet.pendingPts || 0;
    if (pet.tamedBaseLevel == null) pet.tamedBaseLevel = Math.max(1, (pet.lv || 1) - totalSpent);
    pet.level = pet.tamedBaseLevel + totalSpent;
    pet.lv = pet.level;
    return spent;
  }

  // =========================================================================
  // 6. (#C04) MA TRẬN SẢN LƯỢNG THU THẬP TÀI NGUYÊN CHUẨN ARK v1.8.9
  //    - Tay không vs Cuốc/Rìu (Đá -> Sắt -> Aether) vs Thú chuyên dụng
  //    - Theo Kích thước Cây/Đá (small 60%, medium 100%, large 170%, giant 240%)
  //    - Cạo Xác Thú 2.5D (Cuốc ưu tiên Thịt/Cá, Rìu ưu tiên Da/Chitin/Mecha, Thú ăn cỏ = 0%)
  // =========================================================================
  const NODE_KIND_MAP = {
    // Bụi cây / Quả dại
    bush: 'bush', berry_bush: 'bush', fern: 'bush', herb: 'bush',
    // Cây gỗ
    tree: 'tree', pine: 'tree', oak: 'tree', autumn: 'tree', sakura: 'tree',
    willow: 'tree', bamboo: 'tree', palm: 'tree', dead_tree: 'tree', moss_log: 'tree',
    big_green: 'tree', big_snow: 'tree', ancient_tree: 'tree',
    // Đá thường
    rock: 'stone', stone: 'stone', stone_rock: 'stone', vine_rock: 'stone', limestone: 'stone',
    // Quặng Sắt / Lưu huỳnh / Vàng
    metal_node: 'iron', iron: 'iron', iron_ore: 'iron', metal_ore: 'iron', sulfur: 'iron', gold_ore: 'iron',
    // Pha lê & Hắc Diện Thạch
    crystal: 'crystal', crystal_node: 'crystal', blue_crystal: 'crystal', red_crystal: 'crystal', ice_crystal: 'crystal',
    obsidian: 'obsidian', obsidian_node: 'obsidian', lava_stone: 'obsidian',
    // Mạch Lõi Aether / Tàn tích Thép (Bắt buộc từ Cuốc Sắt trở lên!)
    aether: 'aether', aether_vein: 'aether', alloy: 'aether', ruin_scrap: 'aether', tech_node: 'aether',
    // Xác thú 2.5D
    corpse: 'corpse', carcass: 'corpse'
  };

  // Định nghĩa thú chuyên dụng (hệ số nền vượt trội công cụ tay)
  const PET_HARVEST_SPECIALISTS = {
    ankylosaurus: { roles: ['stone', 'iron', 'crystal', 'obsidian', 'aether'], mult: 3.8 },
    mecha_stego:  { roles: ['stone', 'iron', 'crystal', 'obsidian', 'aether'], mult: 4.2 },
    giant_turtle: { roles: ['stone'], mult: 3.2 },
    lava_beetle:  { roles: ['stone', 'obsidian'], mult: 3.1 },
    mammoth:      { roles: ['tree', 'bush'], mult: 4.0 },
    giant_beaver: { roles: ['tree', 'bush'], mult: 3.6 },
    woolly_rhino: { roles: ['tree', 'bush'], mult: 3.2 },
    elk:          { roles: ['tree', 'bush'], mult: 2.8 },
    stego:        { roles: ['bush'], mult: 3.8 },
    triceratops:  { roles: ['bush'], mult: 3.4 },
    parasaur:     { roles: ['bush'], mult: 2.6 },
    aether_trike: { roles: ['bush', 'tree'], mult: 3.6 },
    cave_bear:    { roles: ['bush', 'tree', 'corpse'], mult: 3.2 }
  };

  function classifyNodeKind(rawKind) {
    const k = String(rawKind || 'tree').toLowerCase().trim();
    return NODE_KIND_MAP[k] || 'tree';
  }

  function resolveNodeSizeMult(nodeSize) {
    if (typeof nodeSize === 'number' && nodeSize > 0) {
      return Math.max(0.5, Math.min(2.5, nodeSize));
    }
    const key = String(nodeSize || 'medium').toLowerCase();
    return CONFIG.HARVEST.NODE_SIZE_MULT[key] || 1.0;
  }

  function classifyTool(weapon) {
    if (!weapon || weapon.id === 'fists') {
      return { kind: 'hand', tier: 0, id: 'fists' };
    }
    const id = String(weapon.id || '').toLowerCase();
    const tier = Number(weapon.toolTier) ||
      (/aether|plasma|quantum|drill|boss_/.test(id) ? 3 : /iron|steel/.test(id) ? 2 : /stone|bone/.test(id) ? 1 : 0);

    if (weapon.harvest === 'stone' || id.includes('pick') || id.includes('drill')) {
      return { kind: 'pick', tier: Math.max(1, tier), id };
    }
    if (weapon.harvest === 'wood' || id.includes('axe') || id.includes('hatchet')) {
      return { kind: 'hatchet', tier: Math.max(1, tier), id };
    }
    if (id.includes('plasma_sword') || id.includes('aether_')) {
      return { kind: 'pick', tier: 3, id };
    }
    if (weapon.mode === 'melee') {
      return { kind: 'melee_other', tier: Math.max(1, tier), id };
    }
    return { kind: 'ranged_invalid', tier: 0, id };
  }

  function getPetMeleeHarvestMult(pet, spec) {
    if (!pet) return 1.0;
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    const baseAtk = Math.max(1, Number(sp.atk || pet.baseAtk || 20));
    const curAtk = Math.max(baseAtk, Number(pet.atk || baseAtk));
    const meleeRatio = curAtk / baseAtk;
    // Tăng nhẹ theo % Melee (mỗi +100% Melee tăng +45% sản lượng) và chặn trần 2.6x
    const scaled = 1 + (meleeRatio - 1) * 0.45;
    return Math.min(CONFIG.HARVEST.MAX_MELEE_MULT, Math.max(1.0, Math.round(scaled * 100) / 100));
  }

  /**
   * Tính toán kết quả thu thập tài nguyên chuẩn ARK v1.8.9
   * @param {Object} params
   *   - nodeKind: 'bush' | 'tree' | 'stone' | 'iron' | 'crystal' | 'obsidian' | 'aether' | 'corpse' (hoặc propKind như 'pine', 'metal_node'...)
   *   - nodeSize: 'small' | 'medium' | 'large' | 'giant' (hoặc scale số)
   *   - weapon: object vũ khí từ KNG.WEAPONS (hoặc null = tay không)
   *   - pet: object thú thuần đang cưỡi (hoặc null nếu người tự đánh)
   *   - mountSpec: spec sinh vật từ KNG.CREATURE_MAP (optional)
   *   - corpseSpec: spec sinh vật của xác thú khi nodeKind === 'corpse' (optional)
   * @returns {Object} { ok, blocked, reason, items, exp, selfDamage, durabilityLoss, multiplier }
   */
  function computeHarvestResult(params) {
    params = params || {};
    const kind = classifyNodeKind(params.nodeKind || params.propKind);
    const sizeMult = resolveNodeSizeMult(params.nodeSize);
    const pet = params.pet || null;
    const mountSpec = params.mountSpec || (pet && KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || null;

    // -----------------------------------------------------------------------
    // A. THU THẬP BẰNG THÚ THUẦN (MOUNTED HARVEST)
    // -----------------------------------------------------------------------
    if (mountSpec) {
      const cid = mountSpec.id;
      const dietGroup = KNG.getSpeciesDietGroup ? KNG.getSpeciesDietGroup(mountSpec) : (mountSpec.mecha ? 'mecha' : (mountSpec.diet === 'herb' || mountSpec.diet === 'passive') ? 'herbivore' : 'carnivore');

      // A1. Cạo xác thú 2.5D bằng thú thuần
      if (kind === 'corpse') {
        if (dietGroup === 'herbivore') {
          return { ok: false, blocked: true, reason: `${mountSpec.name} là thú ăn cỏ — khóa 0% cạo xác!`, items: {}, exp: 0, selfDamage: 0, durabilityLoss: 0, multiplier: 0 };
        }
        const meleeMult = getPetMeleeHarvestMult(pet, mountSpec);
        const tierBonus = (mountSpec.sizeTier || 2) >= 3 ? 2.8 : (mountSpec.sizeTier || 2) === 2 ? 2.2 : 1.5;
        const mult = tierBonus * meleeMult * sizeMult;
        const cSpec = params.corpseSpec || {};
        const items = buildCorpseDrops(cSpec, 'pet_carn', mult);
        return {
          ok: true, blocked: false, reason: '',
          items, exp: Math.round(14 * sizeMult), selfDamage: 0, durabilityLoss: 0,
          multiplier: Math.round(mult * 100) / 100
        };
      }

      // A2. Thu thập tài nguyên thiên nhiên (Cây / Bụi / Đá / Quặng / Aether)
      const specialist = PET_HARVEST_SPECIALISTS[cid];
      const canHitNode = specialist
        ? specialist.roles.includes(kind)
        : (kind === 'bush' && (dietGroup === 'herbivore' || dietGroup === 'omnivore'));

      if (!canHitNode) {
        return {
          ok: false, blocked: true,
          reason: `${mountSpec.name} không phải thú chuyên khai thác loại tài nguyên này (0%)!`,
          items: {}, exp: 0, selfDamage: 0, durabilityLoss: 0, multiplier: 0
        };
      }

      const baseSpecMult = specialist ? specialist.mult : 2.0;
      const meleeMult = getPetMeleeHarvestMult(pet, mountSpec);
      const totalMult = baseSpecMult * meleeMult * sizeMult;
      const items = buildNodeDrops(kind, 'pet', 3, totalMult, params.propKind);
      const baseExp = kind === 'aether' ? 28 : (kind === 'obsidian' || kind === 'crystal' || kind === 'iron') ? 18 : kind === 'bush' ? 8 : 12;

      return {
        ok: true, blocked: false, reason: '',
        items, exp: Math.round(baseExp * sizeMult), selfDamage: 0, durabilityLoss: 0,
        multiplier: Math.round(totalMult * 100) / 100
      };
    }

    // -----------------------------------------------------------------------
    // B. THU THẬP BẰNG TAY KHÔNG HOẶC CÔNG CỤ CẦM TAY (PLAYER HARVEST)
    // -----------------------------------------------------------------------
    const tool = classifyTool(params.weapon);

    // B1. Cạo xác thú 2.5D bằng công cụ người chơi
    if (kind === 'corpse') {
      if (tool.kind === 'ranged_invalid') {
        return { ok: false, blocked: true, reason: 'Cần dùng Cuốc, Rìu hoặc vũ khí cận chiến để cạo xác!', items: {}, exp: 0, selfDamage: 0, durabilityLoss: 0, multiplier: 0 };
      }
      const tierMult = CONFIG.HARVEST.TOOL_TIER_YIELD[tool.tier] || 0.6;
      const mult = tierMult * sizeMult;
      const mode = tool.kind === 'pick' ? 'pick' : tool.kind === 'hatchet' ? 'hatchet' : 'hand';
      const items = buildCorpseDrops(params.corpseSpec || {}, mode, mult);
      return {
        ok: true, blocked: false, reason: '',
        items, exp: Math.round(10 * sizeMult), selfDamage: 0,
        durabilityLoss: CONFIG.HARVEST.TOOL_TIER_DURABILITY[tool.tier] || 0,
        multiplier: Math.round(mult * 100) / 100
      };
    }

    // B2. Tay không (fists / hand)
    if (tool.kind === 'hand') {
      if (kind === 'bush') {
        const items = {
          berry: Math.max(1, Math.round(2.5 * sizeMult)),
          fiber: Math.max(1, Math.round(2.0 * sizeMult))
        };
        return { ok: true, blocked: false, reason: '', items, exp: Math.max(2, Math.round(5 * sizeMult)), selfDamage: 0, durabilityLoss: 0, multiplier: sizeMult };
      }
      if (kind === 'tree') {
        const items = {
          thatch: Math.max(1, Math.round(2 * sizeMult)),
          wood: 1
        };
        return {
          ok: true, blocked: false, reason: 'Đấm cây bằng tay không gây xước nhẹ!',
          items, exp: Math.max(2, Math.round(4 * sizeMult)),
          selfDamage: CONFIG.HARVEST.BARE_HAND_TREE_SELF_DMG,
          durabilityLoss: 0, multiplier: 0.5 * sizeMult
        };
      }
      // Đá / Quặng / Tinh Thể / Obsidian / Mạch Aether = 0 tài nguyên khi đấm tay không!
      return {
        ok: false, blocked: true,
        reason: 'Tay không không thể khai thác Đá, Quặng hay Mạch Aether (0%) — hãy dùng Cuốc hoặc Rìu!',
        items: {}, exp: 0, selfDamage: 1, durabilityLoss: 0, multiplier: 0
      };
    }

    if (tool.kind === 'ranged_invalid') {
      return { ok: false, blocked: true, reason: 'Vũ khí tầm xa không thể khai thác tài nguyên!', items: {}, exp: 0, selfDamage: 0, durabilityLoss: 0, multiplier: 0 };
    }

    // B3. Kiểm tra yêu cầu bậc công cụ tối thiểu
    // Mạch Lõi Aether bắt buộc từ Cuốc Sắt (tier >= 2) trở lên!
    if (kind === 'aether' && tool.tier < 2) {
      return {
        ok: false, blocked: true,
        reason: 'Mạch Lõi Aether quá cứng — bắt buộc dùng từ Cuốc Sắt hoặc Khoan Aether trở lên!',
        items: {}, exp: 0, selfDamage: 0, durabilityLoss: 2, multiplier: 0
      };
    }
    // Quặng Sắt / Tinh thể / Obsidian yêu cầu tối thiểu Cuốc Đá (tier >= 1), ưu tiên Cuốc
    if ((kind === 'iron' || kind === 'crystal' || kind === 'obsidian') && tool.tier < 1) {
      return {
        ok: false, blocked: true,
        reason: 'Cần tối thiểu Cuốc Đá để khai thác quặng và tinh thể!',
        items: {}, exp: 0, selfDamage: 0, durabilityLoss: 1, multiplier: 0
      };
    }

    const tierMult = CONFIG.HARVEST.TOOL_TIER_YIELD[tool.tier] || 1.0;
    const durLoss = CONFIG.HARVEST.TOOL_TIER_DURABILITY[tool.tier] || 1.5;
    const totalMult = tierMult * sizeMult;
    const items = buildNodeDrops(kind, tool.kind, tool.tier, totalMult, params.propKind);
    const baseExp = kind === 'aether' ? 24 : (kind === 'obsidian' || kind === 'crystal' || kind === 'iron') ? 14 : kind === 'bush' ? 6 : 9;

    return {
      ok: true, blocked: false, reason: '',
      items, exp: Math.max(3, Math.round(baseExp * sizeMult)),
      selfDamage: 0, durabilityLoss: durLoss,
      multiplier: Math.round(totalMult * 100) / 100
    };
  }

  function buildNodeDrops(kind, toolKind, toolTier, mult, rawProp) {
    const out = {};
    const add = (id, qty) => {
      const q = Math.round(qty);
      if (q > 0) out[id] = (out[id] || 0) + q;
    };
    const prop = String(rawProp || '').toLowerCase();

    if (kind === 'bush') {
      add('berry', 3.2 * mult);
      add('fiber', 2.8 * mult);
      if (mult >= 1.5) add('seed', 1 * Math.min(3, mult * 0.5));
      return out;
    }

    if (kind === 'tree') {
      const woodId = (prop === 'bamboo') ? 'bamboo' : (prop === 'big_green' || prop === 'big_snow' || prop === 'ancient_tree') ? 'ancient_wood' : 'wood';
      if (toolKind === 'pick') {
        // Cuốc chặt cây: nhiều Rơm (75%), ít Gỗ (25%)
        add('thatch', 4.2 * mult);
        add(woodId, 1.4 * mult);
      } else {
        // Rìu hoặc Thú chuyên gỗ: nhiều Gỗ (75%), ít Rơm (25%)
        add(woodId, 4.2 * mult);
        add('thatch', 1.4 * mult);
      }
      if (prop === 'pine' || prop === 'big_green' || mult >= 2.5) add('resin', Math.max(1, 0.5 * mult));
      return out;
    }

    if (kind === 'stone') {
      if (toolKind === 'pick') {
        // Cuốc đập đá: nhiều Đá Lửa (Flint 70%), ít Đá (30%)
        add('flint', 3.6 * mult);
        add('stone', 1.6 * mult);
      } else {
        // Rìu hoặc Thú chuyên đá: nhiều Đá (Stone 75%), ít Đá Lửa (25%)
        add('stone', 4.0 * mult);
        add('flint', 1.4 * mult);
      }
      return out;
    }

    if (kind === 'iron') {
      const oreId = prop === 'sulfur' ? 'sulfur' : prop === 'gold_ore' ? 'gold_ore' : 'iron_ore';
      const pickBias = (toolKind === 'pick' || toolKind === 'pet') ? 1.0 : 0.45;
      add(oreId, Math.max(1, 2.2 * mult * pickBias));
      add('stone', Math.max(1, 1.2 * mult * (toolKind === 'hatchet' ? 1.3 : 0.6)));
      return out;
    }

    if (kind === 'crystal') {
      const crysId = (prop === 'blue_crystal' || prop === 'red_crystal' || prop === 'ice_crystal') ? prop : 'crystal';
      const pickBias = (toolKind === 'pick' || toolKind === 'pet') ? 1.0 : 0.40;
      add(crysId, Math.max(1, 2.0 * mult * pickBias));
      add('stone', Math.max(1, 0.9 * mult));
      return out;
    }

    if (kind === 'obsidian') {
      const obsId = prop === 'lava_stone' ? 'lava_stone' : 'obsidian';
      const pickBias = (toolKind === 'pick' || toolKind === 'pet') ? 1.0 : 0.40;
      add(obsId, Math.max(1, 1.8 * mult * pickBias));
      add('flint', Math.max(1, 0.8 * mult));
      return out;
    }

    if (kind === 'aether') {
      const pickBias = (toolKind === 'pick' || toolKind === 'pet') ? 1.0 : 0.55;
      add('alloy', Math.max(1, 1.8 * mult * pickBias));
      add('element_crystal', Math.max(1, 1.2 * mult * pickBias));
      if (toolTier >= 3 || toolKind === 'pet') add('energy_core', Math.max(1, Math.floor(0.45 * mult)));
      return out;
    }

    return out;
  }

  function buildCorpseDrops(corpseSpec, mode, mult) {
    const out = {};
    const add = (id, qty) => {
      const q = Math.round(qty);
      if (q > 0) out[id] = (out[id] || 0) + q;
    };
    const isMecha = !!(corpseSpec && corpseSpec.mecha);
    const isAquatic = !!(corpseSpec && corpseSpec.habitat === 'water');
    const isApex = !!(corpseSpec && ((corpseSpec.sizeTier || 1) >= 3 || corpseSpec.tier === 'apex' || corpseSpec.tier === 'dragon'));
    const hasChitin = !!(corpseSpec && corpseSpec.drops && (corpseSpec.drops.chitin || corpseSpec.drops.shell));

    if (isMecha) {
      // Xác Thú Cơ Khí: Rìu ưu tiên Linh kiện/Hợp kim; Cuốc ưu tiên Dầu/Chip
      if (mode === 'hatchet') {
        add('tech_scrap', Math.max(1, 3.2 * mult));
        add('alloy', Math.max(1, 2.0 * mult));
        add('oil', Math.max(1, 0.8 * mult));
      } else {
        add('oil', Math.max(1, 2.2 * mult));
        add('chip', Math.max(1, 1.6 * mult));
        add('tech_scrap', Math.max(1, 1.8 * mult));
      }
      return out;
    }

    const meatId = isAquatic ? 'fish' : 'meat';
    const hideId = hasChitin ? 'chitin' : 'hide';

    if (mode === 'pick') {
      // Cuốc cạo xác: ưu tiên Thịt / Prime Meat / Cá (75%), ít Da/Chitin (25%)
      add(meatId, Math.max(1, 3.4 * mult));
      if (isApex) add('prime_meat', Math.max(1, 1.4 * mult));
      add(hideId, Math.max(1, 1.1 * mult));
    } else if (mode === 'hatchet') {
      // Rìu cạo xác: ưu tiên Da / Chitin / Xương (75%), ít Thịt (25%)
      add(hideId, Math.max(1, 3.6 * mult));
      if (isApex) add('bone', Math.max(1, 1.5 * mult));
      add(meatId, Math.max(1, 1.1 * mult));
    } else if (mode === 'pet_carn') {
      // Thú ăn thịt cạo xác: sản lượng thịt & prime cao, vẫn lấy đủ da
      add(meatId, Math.max(1, 3.8 * mult));
      if (isApex) add('prime_meat', Math.max(1, 1.8 * mult));
      add(hideId, Math.max(1, 2.2 * mult));
    } else {
      add(meatId, Math.max(1, 1.5 * mult));
      add(hideId, Math.max(1, 1.0 * mult));
    }
    return out;
  }

  // =========================================================================
  // 7. TỰ ĐỘNG HOOK AN TOÀN LÊN window.KNG.ArkWeightStats, Taming & PatchPart2
  // =========================================================================
  function installHooks() {
    const W = KNG.ArkWeightStats;
    if (W && !W._arkV180Hooked) {
      W._arkV180Hooked = true;
      W.getCreatureMaxDomesticCap = function (creature) {
        return getPetMaxDomesticCap(creature);
      };
      W.getDomesticExpRequired = function (domesticLvl, maxCap) {
        return getPetExpRequired(domesticLvl, maxCap);
      };
      W.grantCreatureDomesticExpARK = function (creature, amount) {
        return applyPetExp(creature, amount);
      };
      W.allocateCreatureStatARK = function (creature, stat, amount, spec) {
        return allocatePetStatStrict(creature, stat, amount, spec);
      };
      W.getTorporDrainRate = function (creature) {
        const sp = (creature && (creature.spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[creature.creatureId]))) || null;
        const lv = Number((creature && (creature.lv ?? creature.level)) || 1);
        if (sp && KNG.getCreatureTorporDrain) {
          return KNG.getCreatureTorporDrain(sp, lv);
        }
        return Math.max(1.2, 2.0 + lv * 0.015);
      };
    }

    const T = KNG.Taming;
    if (T && !T._arkV180Hooked) {
      T._arkV180Hooked = true;
      T.grantPetExp = function (pet, amount, toastFn) {
        if (!pet || !amount || amount <= 0) return;
        const res = applyPetExp(pet, amount);
        if (res.leveledUp && typeof toastFn === 'function') {
          toastFn(`⬆️ ${pet.name} +${res.levelsGained} điểm chờ! (Cấp cày +${res.domesticLevel}/${res.maxCap})`, 'good');
        }
      };
      T.allocatePetStat = function (pet, stat, amount) {
        return allocatePetStatStrict(pet, stat, amount);
      };
    }

    // Hook an toàn lên PatchPart2V144.HarvestValidator (nếu đã tải)
    const P2 = KNG.PatchPart2V144;
    if (P2 && P2.HarvestValidator && !P2.HarvestValidator._arkV180Hooked) {
      P2.HarvestValidator._arkV180Hooked = true;
      P2.HarvestValidator.checkCanHarvest = function (propKind, weapon, mountSpec) {
        const res = computeHarvestResult({ propKind, weapon, mountSpec, nodeSize: 'medium' });
        return {
          ok: res.ok,
          allowed: res.ok,
          reason: res.reason || '',
          selfDamage: res.selfDamage || 0
        };
      };
    }
  }

  const ArkHarvestMatrix = {
    VERSION: CONFIG.VERSION,
    NODE_SIZE_MULT: CONFIG.HARVEST.NODE_SIZE_MULT,
    PET_HARVEST_SPECIALISTS,
    classifyNodeKind,
    resolveNodeSizeMult,
    classifyTool,
    getPetMeleeHarvestMult,
    computeHarvestResult
  };

  const ArkBalance = {
    VERSION: CONFIG.VERSION,
    CONFIG,
    getPlayerExpRequired,
    getPetMaxDomesticCap,
    getPetExpRequired,
    computeSharedExp,
    applyPlayerExp,
    applyPetExp,
    grantBalancedExp,
    getTotalPlayerArmor,
    getTotalCreatureArmor,
    computeDamageTaken,
    computeArmorDurabilityLoss,
    allocatePlayerStatARK,
    allocatePetStatStrict,
    computeHarvestResult,
    HarvestMatrix: ArkHarvestMatrix,
    installHooks
  };

  KNG.ArkHarvestMatrix = ArkHarvestMatrix;
  KNG.ArkBalance = ArkBalance;
  installHooks();
})(typeof window !== 'undefined' ? window : globalThis);



