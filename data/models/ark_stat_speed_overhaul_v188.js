/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — ARK STAT, LEVEL & SPEED OVERHAUL v1.8.9
 * File: data/models/ark_stat_speed_overhaul_v188.js
 * Load order: Nhúng ở cuối index.html (sau expansion_mythic_sauropods_v188.js,
 *             js/taming.js, knhd_patch_ark_weight_stats.js, ark_balance_engine.js
 *             và js/game.js). Tự động hook/override sạch không cần sửa file gốc.
 *
 * Bao gồm 3 trụ cột chuẩn ARK: Survival Evolved:
 *  1. Hệ thống Cấp Độ Mở Rộng:
 *     - Người chơi: BASE_MAX_LEVEL = 300, ABSOLUTE_MAX_LEVEL = 500 (+40 Lv / Siêu Boss)
 *     - Thú thuần: MAX_DOMESTIC_LEVELS = 300 (+300 cấp cày cho cả thú cũ trong Save)
 *     - Thú hoang: Mọi loài (#01 -> #64) ở bất kỳ vùng nào đều có thể roll tới
 *       wildMaxLevel (mặc định 500, tùy chỉnh 500 / 600 / 800 / 1000 / 1500 trong
 *       ⚙ Cài Đặt & 👑 GM Panel) với bước cấp chuẩn ARK & Zone Difficulty Bias.
 *  2. Hệ thống Chỉ Số Chuẩn 100% ARK:
 *     - Hoang dã (7 chỉ số, Wasted/Speed = 0% tăng tốc hoang dã):
 *       HP +18%/pt, Melee +5%/pt, Sta/Food/Oxy +10%/pt, Weight +2.5%/pt, Torpor +6%/Lv
 *     - Hậu thuần hóa: BonusLevels = floor(L * 0.5 * min(0.999, TE)) (Lv.500 -> Lv.749),
 *       PostTameStat = (WildStat + Ta) * (1 + TE * Tm) + Imprint +20%.
 *     - Cộng điểm thú thuần (+1 -> +300 Lv):
 *       HP +5.4%/pt, Melee +1.7%/pt, Sta/Food/Oxy +8%/pt, Weight +4%/pt, Speed +1.0%/pt
 *       (cộng chỉ tăng trần max, không bơm đầy tức thì; đồng bộ xem trước & +X/300).
 *  3. Cân Bằng 64 Loài + 5 Ngũ Đại Siêu Boss & Hạ Tốc Độ Đầm Chậm Như ARK:
 *     - Người đi bộ ~150 px/s, Sprint ~225 px/s (trần cộng Speed 155%).
 *     - 64 loài phân tầng sức mạnh & tốc độ thực tế theo nhóm sinh thái.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.ArkOverhaulV188 && KNG.ArkOverhaulV188._installed) {
    return;
  }

  // ============================================================================
  // 1. HẰNG SỐ CẤU HÌNH CHUẨN ARK v1.8.9
  // ============================================================================
  const CONFIG = {
    VERSION: '1.8.9',

    // Cấp độ người chơi
    BASE_MAX_LEVEL: 300,
    BOSS_ASCENSION_BONUS: 40, // 5 Siêu Boss * 40 = +200 -> Tổng 500 Lv
    ABSOLUTE_MAX_LEVEL: 500,
    BOSS_IDS: [
      'boss_arachne',
      'boss_wendigo',
      'boss_ignis_rex',
      'boss_leviathan',
      'boss_chronos_prime'
    ],

    // Cấp độ thú thuần
    MAX_DOMESTIC_LEVELS: 300,

    // Cấp độ thú hoang
    DEFAULT_WILD_MAX_LEVEL: 500,
    WILD_LEVEL_PRESETS: [150, 300, 450, 500, 600, 800, 1000, 1500],
    ELITE_OVERCAP_MULT: 1.20, // Tinh Anh / Biến dị Nguyên tố vượt trần nhẹ +20%

    // Tốc độ chuẩn người chơi (px/s)
    PLAYER_BASE_WALK_SPEED: 150,
    PLAYER_SPRINT_MULT: 1.50,
    PLAYER_MAX_SPEED_PCT: 155,

    // Hệ số tăng chỉ số hoang dã mỗi điểm WildPoint (Iw)
    WILD_INC_PER_PT: {
      hp: 0.18,
      sta: 0.10,
      oxy: 0.10,
      food: 0.10,
      weight: 0.025,
      atk: 0.05,
      spd: 0.0 // Wasted/Speed = 0% tăng tốc hoang dã chuẩn ARK
    },

    // Hệ số hậu thuần hóa (Ta additive & Tm multiplicative theo TE)
    TAME_ADDITIVE: {
      hp: 0.05,     // +5% base HP cộng thêm
      sta: 0.05,
      oxy: 0.0,
      food: 0.10,
      weight: 0.04,
      atk: 0.07,    // +7% base ATK cộng thêm
      spd: 0.0
    },
    TAME_MULT_BY_TE: {
      hp: 0.08,
      sta: 0.05,
      oxy: 0.0,
      food: 0.12,
      weight: 0.06,
      atk: 0.176,
      spd: 0.0
    },
    IMPRINT_BONUS_MAX: 0.20, // +20% ở 100% Imprint

    // Hệ số cộng điểm thú thuần (+1 -> +300 Lv) nhân trên nền PostTameStat (Id)
    DOMESTIC_INC_PER_PT: {
      hp: 0.054,
      sta: 0.08,
      oxy: 0.08,
      food: 0.08,
      weight: 0.04,
      atk: 0.017,
      spd: 0.010
    },

    // Trần Speed khi người chơi tự cộng cho thú thuần theo sizeTier
    PET_SPEED_CAP_BY_TIER: {
      1: 1.65,
      2: 1.55,
      3: 1.45,
      4: 1.38
    }
  };

  let _liveState = null;

  // ============================================================================
  // 2. HÀM CẤP ĐỘ NGƯỜI CHƠI (Lv.300 -> Lv.500) & ĐƯỜNG CONG EXP MƯỢT
  // ============================================================================
  function getDynamicWildMaxLevel(stateRef) {
    const aw = KNG.ActiveWorld;
    if (aw && aw.settings && Number(aw.settings.wildMaxLevel) > 0) {
      return Math.max(100, Math.min(2000, Math.round(Number(aw.settings.wildMaxLevel))));
    }
    const st = stateRef || _liveState;
    const raw = (st && st.settings && Number(st.settings.wildMaxLevel)) || Number(KNG.MAX_WILD_LEVEL) || CONFIG.DEFAULT_WILD_MAX_LEVEL;
    return Math.max(100, Math.min(2000, Math.round(raw)));
  }

  function setDynamicWildMaxLevel(newCap, stateRef) {
    const val = Math.max(100, Math.min(2000, Math.round(Number(newCap) || CONFIG.DEFAULT_WILD_MAX_LEVEL)));
    KNG.MAX_WILD_LEVEL = val;
    const st = stateRef || _liveState;
    if (st) {
      st.settings = st.settings || {};
      st.settings.wildMaxLevel = val;
    }
    syncZoneLevelRanges(val);
    return val;
  }

  function getPlayerMaxLevelV188(playerOrState) {
    let player = null;
    if (playerOrState && playerOrState.player) player = playerOrState.player;
    else if (playerOrState && (playerOrState.defeatedBosses || playerOrState.lv !== undefined)) player = playerOrState;
    else if (_liveState && _liveState.player) player = _liveState.player;

    if (!player) return CONFIG.BASE_MAX_LEVEL;
    const def = Array.isArray(player.defeatedBosses) ? player.defeatedBosses : [];
    const seen = new Set();
    for (let i = 0; i < def.length; i++) {
      if (CONFIG.BOSS_IDS.indexOf(def[i]) !== -1) seen.add(def[i]);
    }
    return Math.min(CONFIG.ABSOLUTE_MAX_LEVEL, CONFIG.BASE_MAX_LEVEL + seen.size * CONFIG.BOSS_ASCENSION_BONUS);
  }

  // Đường cong EXP mượt từ Lv.1 -> Lv.500 (đồng bộ v2.3.6)
  function getPlayerExpRequiredV188(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    if (lv >= CONFIG.ABSOLUTE_MAX_LEVEL) return Infinity;
    if (typeof KNG.getPlayerExpRequired === 'function') return KNG.getPlayerExpRequired(lv);
    if (lv <= 300) {
      return Math.round(88 + 26 * lv + 6.25 * lv * lv + 0.0155 * lv * lv * lv);
    }
    const b300 = 88 + 26 * 300 + 6.25 * 300 * 300 + 0.0155 * 300 * 300 * 300;
    const d = lv - 300;
    return Math.round(b300 + d * 5500 + d * d * 18);
  }

  // Đường cong EXP thú thuần từ +0 -> +300 cấp cày (đồng bộ v2.3.6)
  function getPetDomesticExpRequiredV188(domesticLvl, maxCap) {
    const cap = Math.max(1, Math.floor(Number(maxCap) || CONFIG.MAX_DOMESTIC_LEVELS));
    const d = Math.max(0, Math.floor(Number(domesticLvl) || 0));
    if (d >= cap) return Infinity;
    if (typeof KNG.getPetExpRequired === 'function') return KNG.getPetExpRequired(d, cap);
    const s = d + 1;
    if (s <= 250) {
      return Math.round(70 + 20 * s + 4.8 * s * s + 0.011 * s * s * s);
    }
    const b250 = 70 + 20 * 250 + 4.8 * 250 * 250 + 0.011 * 250 * 250 * 250;
    const x = s - 250;
    return Math.round(b250 + x * 4200 + x * x * 14);
  }

  // ============================================================================
  // 3. PHÂN PHỐI CẤP ĐỘ THÚ HOANG THEO ĐỘ NGUY HIỂM VÙNG (ZONE DIFFICULTY BIAS)
  // ============================================================================
  // Mọi loài ở bất kỳ vùng nào đều có thể roll từ step (Lv.5) -> wildMaxLevel (Lv.500+)
  const ZONE_DIFFICULTY_PROFILE = {
    // Vùng đầu & thảo nguyên: ưu tiên cấp thấp-trung cho tân thủ, nhưng luôn có ~5%-7% tổng xác suất ra hiếm Lv.400-500!
    camp:             { tier: 'early',   power: 5.50, rareHighChance: 0.025, highMinRatio: 0.80 },
    forest:           { tier: 'early',   power: 5.20, rareHighChance: 0.028, highMinRatio: 0.80 },
    fresh_valley:     { tier: 'early',   power: 4.80, rareHighChance: 0.032, highMinRatio: 0.80 },
    beach:            { tier: 'early',   power: 5.20, rareHighChance: 0.028, highMinRatio: 0.80 },

    // Vùng trung cấp: phân phối cân bằng, gặp Lv.320-500 thường xuyên hơn
    swamp:            { tier: 'mid',     power: 1.35, rareHighChance: 0.14, highMinRatio: 0.72 },
    redwood_steppe:   { tier: 'mid',     power: 1.25, rareHighChance: 0.16, highMinRatio: 0.74 },
    rocky_mountains:  { tier: 'mid',     power: 1.15, rareHighChance: 0.18, highMinRatio: 0.76 },
    tropical_islands: { tier: 'mid',     power: 1.28, rareHighChance: 0.15, highMinRatio: 0.74 },

    // Vùng cuối (Endgame): nghiêng mạnh về Lv.300 -> Lv.500
    snow_peaks:       { tier: 'endgame', power: 0.72, rareHighChance: 0.34, highMinRatio: 0.65 },
    volcano_ash:      { tier: 'endgame', power: 0.65, rareHighChance: 0.40, highMinRatio: 0.68 },
    deep_ocean:       { tier: 'endgame', power: 0.68, rareHighChance: 0.38, highMinRatio: 0.66 },
    sky_islands:      { tier: 'endgame', power: 0.64, rareHighChance: 0.42, highMinRatio: 0.68 },
    steel_ruins:      { tier: 'endgame', power: 0.60, rareHighChance: 0.46, highMinRatio: 0.70 },

    // 6 Hang Động: mật độ quái cấp cao cực dày
    cave_moss:        { tier: 'cave',    power: 0.75, rareHighChance: 0.32, highMinRatio: 0.65 },
    cave_poison:      { tier: 'cave',    power: 0.68, rareHighChance: 0.38, highMinRatio: 0.68 },
    cave_mountain:    { tier: 'cave',    power: 0.65, rareHighChance: 0.40, highMinRatio: 0.68 },
    cave_coral:       { tier: 'cave',    power: 0.66, rareHighChance: 0.38, highMinRatio: 0.68 },
    cave_ice:         { tier: 'cave',    power: 0.60, rareHighChance: 0.44, highMinRatio: 0.72 },
    cave_core:        { tier: 'cave',    power: 0.54, rareHighChance: 0.50, highMinRatio: 0.74 }
  };

  function getWildLevelStep(wildMaxLevel) {
    return Math.max(1, Math.round((Number(wildMaxLevel) || CONFIG.DEFAULT_WILD_MAX_LEVEL) / 100));
  }

  function snapToArkStep(rawLv, step, minLv, maxLv) {
    const s = Math.max(1, step);
    const snapped = Math.round(rawLv / s) * s;
    return Math.max(minLv, Math.min(maxLv, snapped));
  }

  function rollWildLevelForZone(zone, spec, opts) {
    if (typeof zone === 'string') {
      if (spec && typeof spec === 'object' && !opts && (spec.wildMaxLevel || spec.isElite !== undefined || spec.element !== undefined || spec.state)) {
        opts = spec;
        spec = null;
      }
      zone = (KNG.ZONES && KNG.ZONES[zone]) || { id: zone };
    }
    opts = opts || {};
    const maxWild = Number(opts.wildMaxLevel) > 0
      ? Math.max(100, Math.min(2000, Math.round(Number(opts.wildMaxLevel))))
      : getDynamicWildMaxLevel(opts.state);
    const step = getWildLevelStep(maxWild);
    const minWild = step; // VD: maxWild = 500 -> step = 5 -> 5, 10, 15 ... 495, 500
    const zid = (zone && zone.id) || opts.zoneId || 'forest';
    const prof = ZONE_DIFFICULTY_PROFILE[zid] || (zone && zone.isCave
      ? { tier: 'cave', power: 0.65, rareHighChance: 0.40, highMinRatio: 0.68 }
      : { tier: 'mid', power: 1.25, rareHighChance: 0.16, highMinRatio: 0.74 });

    const isSpecial = !!(opts.isElite || opts.element);
    let lv;

    if (isSpecial) {
      // Tinh Anh / Biến dị Nguyên tố: có thể đạt đỉnh hoặc vượt trần +20% (Tek/Alpha style)
      const overMax = snapToArkStep(Math.round(maxWild * CONFIG.ELITE_OVERCAP_MULT), step, maxWild, Math.round(maxWild * CONFIG.ELITE_OVERCAP_MULT));
      const lowSpecial = Math.round(maxWild * (prof.tier === 'early' ? 0.55 : prof.tier === 'mid' ? 0.72 : 0.85));
      const raw = lowSpecial + Math.random() * (overMax - lowSpecial);
      lv = snapToArkStep(raw, step, lowSpecial, overMax);
    } else if (Math.random() < prof.rareHighChance) {
      // Cuộn trúng cá thể hiếm cấp siêu cao (Lv.400 -> đúng Max Lv.500 ở mọi vùng, kể cả vùng đầu!)
      const hiMin = Math.max(minWild, Math.round(maxWild * prof.highMinRatio));
      // 18% trong nhóm hiếm đạt chạm đỉnh chính xác maxWild
      const raw = Math.random() < 0.18 ? maxWild : (hiMin + Math.random() * (maxWild - hiMin));
      lv = snapToArkStep(raw, step, hiMin, maxWild);
    } else {
      // Phân phối lũy thừa nghiêng theo độ nguy hiểm vùng
      const u = Math.pow(Math.random(), prof.power);
      const raw = minWild + u * (maxWild - minWild);
      lv = snapToArkStep(raw, step, minWild, maxWild);
    }

    return lv;
  }

  function syncZoneLevelRanges(maxWildOverride) {
    if (!KNG.ZONES) return;
    const maxWild = maxWildOverride || getDynamicWildMaxLevel();
    Object.keys(KNG.ZONES).forEach(zid => {
      const z = KNG.ZONES[zid];
      if (!z || z.safeZone) return;
      if (z._origWildLvMin === undefined) z._origWildLvMin = Number(z.wildLvMin) || 5;
      if (z._origWildLvMax === undefined) z._origWildLvMax = Number(z.wildLvMax) || 80;
      const origMin = z._origWildLvMin;
      const origMax = z._origWildLvMax;
      if (origMax >= 180 && maxWild > 500) {
        const mult = maxWild / 500;
        z.wildLvMin = origMin;
        z.wildLvMax = Math.round(origMax * mult);
      } else {
        z.wildLvMin = Math.min(origMin, Math.max(1, maxWild));
        z.wildLvMax = Math.min(origMax, maxWild);
      }
    });
  }

  // ============================================================================
  // 4. CÔNG THỨC 7 CHỈ SỐ HOANG DÃ, HẬU THUẦN HÓA (TE/IMPRINT) & CỘNG ĐIỂM (+300)
  // ============================================================================
  const WILD_STAT_KEYS = ['hp', 'sta', 'oxy', 'food', 'weight', 'atk', 'spd'];

  function distributeWildPoints7Stats(wildLevel, deterministic) {
    const L = Math.max(1, Math.floor(Number(wildLevel) || 1));
    const totalPts = Math.max(0, L - 1);
    const pts = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };
    if (totalPts <= 0) return pts;

    if (deterministic) {
      const avg = totalPts / 7;
      WILD_STAT_KEYS.forEach(k => { pts[k] = avg; });
      return pts;
    }

    // Phân bổ ngẫu nhiên đa thức đều vào 7 chỉ số chuẩn ARK (cả điểm Wasted/Speed)
    // Dùng thuật toán phân vùng nhanh O(7) chuẩn xác về kỳ vọng & phương sai cho L lên tới 1500+
    let remaining = totalPts;
    for (let i = 0; i < WILD_STAT_KEYS.length - 1; i++) {
      const slotsLeft = WILD_STAT_KEYS.length - i;
      const mean = remaining / slotsLeft;
      const std = Math.sqrt(Math.max(1, remaining * (1 / slotsLeft) * (1 - 1 / slotsLeft)));
      // Box-Muller xấp xỉ nhị thức chuẩn xác
      const u1 = Math.max(1e-6, Math.random());
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const val = Math.max(0, Math.min(remaining, Math.round(mean + z * std)));
      pts[WILD_STAT_KEYS[i]] = val;
      remaining -= val;
    }
    pts[WILD_STAT_KEYS[WILD_STAT_KEYS.length - 1]] = remaining;
    return pts;
  }

  function getSpeciesBaseValues(spec) {
    const sp = spec || {};
    const tier = sp.sizeTier || 2;
    return {
      hp: Math.max(30, Number(sp.hp) || 120),
      atk: Math.max(0, Number(sp.atk) || 15),
      spd: Math.max(55, Number(sp.spd) || 100),
      weight: Math.max(40, Number(sp.weight) || (140 + tier * 140)),
      sta: Math.max(80, Number(sp.sta) || (140 + tier * 35)),
      food: Math.max(300, Number(sp.food) || (800 + tier * 450)),
      oxy: Math.max(100, Number(sp.oxy) || (sp.habitat === 'water' ? 999 : 150))
    };
  }

  function computeWildStatsARKv188(spec, level, opts) {
    opts = opts || {};
    const sp = spec || {};
    const L = Math.max(1, Math.floor(Number(level || sp.lv) || 1));
    const isBoss = !!(sp.isBoss || (sp.id && sp.id.startsWith('boss_')));

    if (isBoss) {
      return {
        hp: sp.hp,
        atk: sp.atk,
        spd: sp.spd,
        armor: sp.armor || 50,
        weight: 5000,
        sta: 2500,
        food: 10000,
        oxy: 999,
        maxTorpor: 0,
        maxEmp: 0,
        wildPoints: { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 }
      };
    }

    const base = getSpeciesBaseValues(sp);
    const wp = opts.wildPoints || distributeWildPoints7Stats(L, !!opts.deterministic);
    const Iw = CONFIG.WILD_INC_PER_PT;

    const elemMult = opts.element ? 1.35 : 1.0;
    const eliteMult = opts.isElite ? 2.25 : 1.0;
    const babyMult = opts.isBaby ? 0.65 : 1.0;
    const lowAtkCurve = L <= 25 ? (0.68 + 0.008 * L) : (L <= 80 ? (0.88 + ((L - 25) / 55) * 0.12) : 1.0);
    const lowHpCurve = L <= 25 ? (0.78 + 0.004 * L) : (L <= 80 ? (0.88 + ((L - 25) / 55) * 0.12) : 1.0);

    const tierLvScale = ({ 1: 0.85, 2: 1.00, 3: 1.12, 4: 1.22 })[Math.max(1, Math.min(4, sp.sizeTier || 2))] || 1.0;
    const hp = Math.max(30, Math.round(base.hp * (1 + wp.hp * Iw.hp * tierLvScale) * elemMult * eliteMult * babyMult * lowHpCurve));
    const atk = Math.round(base.atk * (1 + wp.atk * Iw.atk * tierLvScale) * elemMult * (opts.isElite ? 1.75 : 1.0) * babyMult * lowAtkCurve);
    const sta = Math.round(base.sta * (1 + wp.sta * Iw.sta));
    const oxy = base.oxy >= 999 ? 999 : Math.round(base.oxy * (1 + wp.oxy * Iw.oxy));
    const food = Math.round(base.food * (1 + wp.food * Iw.food));
    const weight = Math.round(base.weight * (1 + wp.weight * Iw.weight));
    // Tốc độ hoang dã khóa cứng 100% base speed (Wasted/Speed = 0%)
    const spd = Math.round(base.spd);

    const maxTorpor = (sp.torporImmune || sp.mecha)
      ? 0
      : (typeof KNG.getCreatureMaxTorpor === 'function'
        ? KNG.getCreatureMaxTorpor(sp, L)
        : Math.min((sp.sizeTier || 2) <= 1 ? 650 : (sp.sizeTier || 2) === 2 ? 1900 : (sp.sizeTier || 2) === 3 ? 4200 : 5800,
            Math.round((Number(sp.baseTorpor) || 100) * (1 + (L - 1) * 0.028))));
    const maxEmp = (!sp.mecha || sp.empImmune)
      ? 0
      : Math.round((Number(sp.baseEmp) || 180) * (1 + (L - 1) * 0.045));

    return {
      hp, atk, spd, weight, sta, food, oxy, maxTorpor, maxEmp, wildPoints: wp
    };
  }

  function computePostTameBonusLevels(wildLevel, tameEff) {
    const L = Math.max(1, Math.floor(Number(wildLevel) || 1));
    const te = Math.max(0, Math.min(1, typeof tameEff === 'number' ? tameEff : 0.9));
    // ARK chính thức: 100% TE hiệu dụng = 0.999 -> Lv.500 nhận +249 Lv -> Lv.749 (+300 Lv = Lv.1049)
    const effTe = te >= 1 ? 0.999 : te;
    return Math.floor(L * 0.5 * effTe);
  }

  function computePostTameBaseARKv188(spec, wildLevel, tameEff, imprintPct, wildPointsOpt) {
    const sp = spec || {};
    const L = Math.max(1, Math.floor(Number(wildLevel) || 1));
    const te = Math.max(0, Math.min(1, typeof tameEff === 'number' ? tameEff : 0.95));
    const bonusLv = computePostTameBonusLevels(L, te);
    const postTameLevel = L + bonusLv;

    const base = getSpeciesBaseValues(sp);
    const Iw = CONFIG.WILD_INC_PER_PT;
    const Ta = CONFIG.TAME_ADDITIVE;
    const Tm = CONFIG.TAME_MULT_BY_TE;

    // Điểm hoang dã gốc + điểm thưởng hậu thuần hóa phân bổ vào 7 chỉ số
    const basePts = wildPointsOpt ? Object.assign({}, wildPointsOpt) : distributeWildPoints7Stats(L, true);
    const bonusPts = distributeWildPoints7Stats(bonusLv + 1, true);
    const totalPts = {};
    WILD_STAT_KEYS.forEach(k => {
      totalPts[k] = (Number(basePts[k]) || 0) + (Number(bonusPts[k]) || 0);
    });

    const impFrac = Math.max(0, Math.min(100, Number(imprintPct) || 0)) / 100;
    const impMult = 1 + CONFIG.IMPRINT_BONUS_MAX * impFrac;

    const tierLvScale = ({ 1: 0.85, 2: 1.00, 3: 1.12, 4: 1.22 })[Math.max(1, Math.min(4, sp.sizeTier || 2))] || 1.0;
    const calcStat = (k, applyImprint) => {
      const bVal = base[k];
      if (k === 'oxy' && bVal >= 999) return 999;
      if (k === 'spd') return Math.round(bVal); // Tốc độ nền hậu thuần hóa luôn 100% loài
      const tScale = (k === 'hp' || k === 'atk') ? tierLvScale : 1.0;
      const wildVal = bVal * (1 + totalPts[k] * Iw[k] * tScale);
      const addBonus = bVal * (Ta[k] || 0);
      const postVal = (wildVal + addBonus) * (1 + te * (Tm[k] || 0));
      return Math.max(1, Math.round(postVal * (applyImprint ? impMult : 1.0)));
    };

    return {
      wildLevel: L,
      bonusLevels: bonusLv,
      postTameLevel,
      hp: calcStat('hp', true),
      sta: calcStat('sta', false),
      oxy: calcStat('oxy', false),
      food: calcStat('food', true),
      weight: calcStat('weight', true),
      atk: calcStat('atk', true),
      spd: Math.round(base.spd),
      spdPct: 100,
      wildPoints: totalPts
    };
  }

  function getPetSpeedCapMult(spec) {
    const tier = Math.max(1, Math.min(4, Number((spec && spec.sizeTier) || 2)));
    return CONFIG.PET_SPEED_CAP_BY_TIER[tier] || 1.55;
  }

  function ensurePetArkV188(pet, spec) {
    if (!pet) return;
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    if (!pet.arkLevelUps) {
      pet.arkLevelUps = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };
    }
    if (!pet.stats) {
      pet.stats = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0, def: 0 };
    }

    // Tự động nâng trần cấp cày lên +300 cho cả thú cũ trong Save
    pet.maxDomesticLevelCap = Math.max(CONFIG.MAX_DOMESTIC_LEVELS, Number(pet.maxDomesticLevelCap) || 0);
    pet.maxCap = Math.max(CONFIG.MAX_DOMESTIC_LEVELS, pet.maxDomesticLevelCap + (Number(pet.bonusDomesticCap) || 0));

    const spentPts = Object.values(pet.arkLevelUps).reduce((a, v) => a + (Number(v) || 0), 0);
    const unspent = Math.max(0, Math.floor(Number(pet.pendingPts != null ? pet.pendingPts : (pet.statPoints != null ? pet.statPoints : 0))));

    if (pet.tamedBaseLevel == null) {
      const curLv = Math.max(1, Math.floor(Number(pet.lv || pet.level || 1)));
      pet.tamedBaseLevel = Math.max(1, curLv - spentPts);
    }
    if (pet.domesticLevel == null) {
      pet.domesticLevel = Math.min(pet.maxCap, spentPts + unspent);
    }
    if (pet.domesticExp == null) {
      pet.domesticExp = Math.max(0, Number(pet.exp || 0));
    }
    pet.domesticNextExp = getPetDomesticExpRequiredV188(pet.domesticLevel, pet.maxCap);

    if (!pet.arkBaseStats) {
      const base = getSpeciesBaseValues(sp);
      pet.arkBaseStats = {
        hp: Number(pet.baseMaxHp || pet.maxHp || base.hp),
        sta: Number(pet.baseMaxSta || pet.maxSta || base.sta),
        oxy: Number(pet.baseMaxOxy || pet.maxOxy || base.oxy),
        food: Number(pet.baseMaxFood || pet.maxFood || base.food),
        weight: Number(pet.baseMaxWeight || pet.maxWeight || base.weight),
        atk: Number(pet.baseAtk || pet.atk || base.atk),
        spd: Math.round(base.spd)
      };
    } else if (sp.spd) {
      pet.arkBaseStats.spd = Math.round(Number(sp.spd));
    }
    pet.postTameBase = Object.assign({}, pet.arkBaseStats);

    pet.spentStatPoints = spentPts;
    pet.allocatedCount = spentPts;
    pet.pendingPts = unspent;
    pet.statPoints = unspent;
    pet.unspentPoints = unspent;
    pet.level = pet.tamedBaseLevel + spentPts;
    pet.lv = pet.level;
    pet.exp = pet.domesticExp;
    pet.nextExp = pet.domesticNextExp;
    pet.maxExp = Number.isFinite(pet.domesticNextExp) ? pet.domesticNextExp : (pet.maxExp || 9999999);
    pet._arkV188CapMigrated = true;
  }

  function recalculatePetStatsV188(pet, spec) {
    if (!pet) return;
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    ensurePetArkV188(pet, sp);

    const b = pet.arkBaseStats;
    const up = pet.arkLevelUps;
    const Id = CONFIG.DOMESTIC_INC_PER_PT;

    const newMaxHp = Math.max(30, Math.round(b.hp * (1 + (up.hp || 0) * Id.hp)));
    const newMaxSta = Math.max(60, Math.round(b.sta * (1 + (up.sta || 0) * Id.sta)));
    const newMaxOxy = b.oxy >= 999 ? 999 : Math.max(100, Math.round(b.oxy * (1 + (up.oxy || 0) * Id.oxy)));
    const newMaxFood = Math.max(100, Math.round(b.food * (1 + (up.food || 0) * Id.food)));
    const newMaxWeight = Math.max(50, Math.round(b.weight * (1 + (up.weight || 0) * Id.weight)));
    const newAtk = Math.max(1, Math.round(b.atk * (1 + (up.atk || 0) * Id.atk)));

    const spdCapMult = getPetSpeedCapMult(sp);
    const spdMult = Math.min(spdCapMult, 1 + (up.spd || 0) * Id.spd);
    const baseSpd = Math.round(Number(sp.spd || b.spd || 100));
    const newSpd = Math.round(baseSpd * spdMult);

    // QUAN TRỌNG CHUẨN ARK: Cộng điểm chỉ nâng trần max, KHÔNG bơm đầy HP/STA/OXY/FOOD tức thì!
    pet.maxHp = newMaxHp;
    pet.hp = pet.hp !== undefined ? Math.min(pet.hp, newMaxHp) : newMaxHp;
    pet.maxSta = newMaxSta;
    pet.sta = pet.sta !== undefined ? Math.min(pet.sta, newMaxSta) : newMaxSta;
    pet.maxOxy = newMaxOxy;
    pet.oxy = pet.oxy !== undefined ? Math.min(pet.oxy, newMaxOxy) : newMaxOxy;
    pet.maxFood = newMaxFood;
    pet.food = pet.food !== undefined ? Math.min(pet.food, newMaxFood) : newMaxFood;
    pet.maxWeight = newMaxWeight;
    pet.atk = newAtk;
    pet.spd = newSpd;
    pet.spdPct = Math.round(spdMult * 100);

    const spentPts = Object.values(up).reduce((a, v) => a + (Number(v) || 0), 0);
    pet.spentStatPoints = spentPts;
    pet.allocatedCount = spentPts;
    pet.level = pet.tamedBaseLevel + spentPts;
    pet.lv = pet.level;
  }

  function previewPetStatGainV188(pet, stat, spec) {
    if (!pet || !stat) return 0;
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    ensurePetArkV188(pet, sp);
    const b = pet.arkBaseStats || {};
    const Id = CONFIG.DOMESTIC_INC_PER_PT;
    if (stat === 'hp') return Math.max(1, Math.round((b.hp || 100) * Id.hp));
    if (stat === 'sta') return Math.max(1, Math.round((b.sta || 100) * Id.sta));
    if (stat === 'oxy') return b.oxy >= 999 ? 0 : Math.max(1, Math.round((b.oxy || 100) * Id.oxy));
    if (stat === 'food') return Math.max(1, Math.round((b.food || 100) * Id.food));
    if (stat === 'weight') return Math.max(1, Math.round((b.weight || 100) * Id.weight));
    if (stat === 'atk') return Math.max(1, Math.round((b.atk || 20) * Id.atk));
    if (stat === 'spd') {
      const cap = getPetSpeedCapMult(sp);
      const curMult = 1 + ((pet.arkLevelUps && pet.arkLevelUps.spd) || 0) * Id.spd;
      if (curMult >= cap) return 0;
      return Math.round(Id.spd * 1000) / 10; // +1.0%
    }
    return 0;
  }

  function allocatePetStatV188(pet, stat, amount, spec) {
    if (!pet || !stat) return 0;
    const valid = ['hp', 'sta', 'oxy', 'food', 'weight', 'atk', 'spd'];
    if (valid.indexOf(stat) === -1) return 0;
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    ensurePetArkV188(pet, sp);

    const avail = (Number(pet.pendingPts) || 0) + (Number(pet.statPts) || 0);
    if (avail <= 0) return 0;
    const want = amount === 'max' ? avail : Math.min(avail, Math.max(1, Math.floor(Number(amount) || 1)));

    const prevHp = pet.hp;
    const prevSta = pet.sta;
    const prevOxy = pet.oxy;
    const prevFood = pet.food;

    let spent = 0;
    for (let i = 0; i < want; i++) {
      if (stat === 'spd') {
        const cap = getPetSpeedCapMult(sp);
        if (1 + (pet.arkLevelUps.spd || 0) * CONFIG.DOMESTIC_INC_PER_PT.spd >= cap) break;
      }
      if ((pet.pendingPts || 0) > 0) pet.pendingPts -= 1;
      else if ((pet.statPts || 0) > 0) pet.statPts -= 1;
      else break;

      pet.arkLevelUps[stat] = (pet.arkLevelUps[stat] || 0) + 1;
      pet.stats[stat] = (pet.stats[stat] || 0) + 1;
      spent += 1;
    }

    pet.statPoints = pet.pendingPts;
    pet.unspentPoints = pet.pendingPts;
    recalculatePetStatsV188(pet, sp);

    // Giữ nguyên giá trị hiện tại, tuyệt đối không bơm đầy tức thì
    if (prevHp !== undefined) pet.hp = Math.min(prevHp, pet.maxHp);
    if (prevSta !== undefined) pet.sta = Math.min(prevSta, pet.maxSta);
    if (prevOxy !== undefined) pet.oxy = Math.min(prevOxy, pet.maxOxy);
    if (prevFood !== undefined) pet.food = Math.min(prevFood, pet.maxFood);

    return spent;
  }

  function grantPetDomesticExpV188(pet, amount, spec) {
    if (!pet || !amount || amount <= 0) return { leveledUp: false, levelsGained: 0, maxCap: CONFIG.MAX_DOMESTIC_LEVELS };
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    ensurePetArkV188(pet, sp);
    const maxCap = pet.maxCap || CONFIG.MAX_DOMESTIC_LEVELS;

    if (pet.domesticLevel >= maxCap) {
      pet.domesticExp = 0;
      pet.domesticNextExp = Infinity;
      pet.exp = 0;
      pet.nextExp = Infinity;
      return { leveledUp: false, levelsGained: 0, maxed: true, domesticLevel: pet.domesticLevel, maxCap };
    }

    pet.domesticExp += Number(amount);
    let gained = 0;
    while (pet.domesticLevel < maxCap) {
      const req = getPetDomesticExpRequiredV188(pet.domesticLevel, maxCap);
      if (!Number.isFinite(req) || pet.domesticExp < req) break;
      pet.domesticExp -= req;
      pet.domesticLevel += 1;
      pet.pendingPts = (Number(pet.pendingPts) || 0) + 1;
      pet.statPoints = pet.pendingPts;
      pet.unspentPoints = pet.pendingPts;
      gained += 1;
    }

    pet.domesticNextExp = pet.domesticLevel >= maxCap ? Infinity : getPetDomesticExpRequiredV188(pet.domesticLevel, maxCap);
    if (pet.domesticLevel >= maxCap) pet.domesticExp = 0;
    pet.exp = pet.domesticExp;
    pet.nextExp = pet.domesticNextExp;
    if (Number.isFinite(pet.domesticNextExp)) pet.maxExp = pet.domesticNextExp;
    pet.level = pet.tamedBaseLevel + pet.spentStatPoints;
    pet.lv = pet.level;

    return {
      leveledUp: gained > 0,
      levelsGained: gained,
      domesticLevel: pet.domesticLevel,
      maxCap,
      statPoints: pet.pendingPts
    };
  }

  // ============================================================================
  // 5. CÂN BẰNG 64 LOÀI & 5 NGŨ ĐẠI SIÊU BOSS + BẢNG TỐC ĐỘ ĐẦM CHẬM NHƯ ARK
  // ============================================================================
  // Tốc độ tương đối với người đi bộ ~150 px/s:
  // - Cự thú nặng: walk 0.50–0.70 (75–105 px/s), sprint 0.96–1.24 (144–186 px/s)
  // - Bá chủ:      walk 0.92–1.06 (138–159 px/s), sprint 1.56–1.76 (234–264 px/s)
  // - Lanh lợi:    walk 1.15–1.30 (172–195 px/s), sprint 1.90–2.14 (285–321 px/s)
  // - Thú bay:     cruise flyMult 1.40–1.78 (210–267 px/s), sprint *1.25 (~265–355 px/s)
  // - Thú bơi:     waterMult 1.56–1.92 (234–288 px/s, sprint *1.25 ~290–315 px/s)
  const BALANCED_SPECIES_TABLE = {
    // --- HỆ CẠN (21 gốc) ---
    dodo:            { hp: 75,   atk: 5,   spd: 68,  walkMult: 0.45, sprintMult: 0.68 },
    compy:           { hp: 85,   atk: 10,   spd: 125, walkMult: 0.83, sprintMult: 1.26 },
    dilo:            { hp: 135,  atk: 14,  spd: 118, walkMult: 0.79, sprintMult: 1.20 },
    raptor:          { hp: 200,  atk: 22,  spd: 152, walkMult: 1.01, sprintMult: 1.54 },
    deinonychus:     { hp: 240,  atk: 27,  spd: 158, walkMult: 1.05, sprintMult: 1.60 },
    sabertooth:      { hp: 430,  atk: 38,  spd: 146, walkMult: 0.97, sprintMult: 1.47 },
    pachy:           { hp: 180,  atk: 16,  spd: 115, walkMult: 0.77, sprintMult: 1.17 },
    parasaur:        { hp: 360,  atk: 24,  spd: 122, walkMult: 0.81, sprintMult: 1.23 },
    stego:           { hp: 670,  atk: 36,  spd: 85,  walkMult: 0.57, sprintMult: 0.87 },
    triceratops:     { hp: 580,  atk: 38,  spd: 98, walkMult: 0.65, sprintMult: 0.99 },
    emperor_scorp:   { hp: 450,  atk: 34,  spd: 112, walkMult: 0.75, sprintMult: 1.14 },
    elk:             { hp: 375,  atk: 26,  spd: 145, walkMult: 0.97, sprintMult: 1.47 },
    cave_bear:       { hp: 600,  atk: 46,  spd: 118, walkMult: 0.79, sprintMult: 1.20 },
    woolly_rhino:    { hp: 620,  atk: 44,  spd: 112, walkMult: 0.75, sprintMult: 1.14 },
    mammoth:         { hp: 1450,  atk: 76,  spd: 86,  walkMult: 0.57, sprintMult: 0.87 },
    lava_beetle:     { hp: 265,  atk: 24,  spd: 92,  walkMult: 0.61, sprintMult: 0.93 },
    ankylosaurus:    { hp: 740,  atk: 40,  spd: 82,  walkMult: 0.55, sprintMult: 0.84 },
    allosaurus:      { hp: 1150,  atk: 72,  spd: 116, walkMult: 0.77, sprintMult: 1.17 },
    carno:           { hp: 530,  atk: 44,  spd: 125, walkMult: 0.83, sprintMult: 1.26 },
    spinosaurus:     { hp: 1550,  atk: 86,  spd: 114, walkMult: 0.76, sprintMult: 1.16, waterMult: 1.65 },
    trex:            { hp: 1850, atk: 102,  spd: 110, walkMult: 0.73, sprintMult: 1.11 },

    // --- HỆ NƯỚC (10 gốc) ---
    coelacanth:      { hp: 60,   atk: 4,   spd: 82,  walkMult: 0.55, sprintMult: 0.84, waterMult: 1.25 },
    giant_frog:      { hp: 195,  atk: 18,  spd: 122, walkMult: 0.81, sprintMult: 1.23, waterMult: 1.52 },
    swamp_spider:    { hp: 230,  atk: 24,  spd: 118, walkMult: 0.79, sprintMult: 1.20 },
    giant_beaver:    { hp: 235,  atk: 19,  spd: 108, walkMult: 0.72, sprintMult: 1.09, waterMult: 1.48 },
    sarco:           { hp: 550,  atk: 44,  spd: 115, walkMult: 0.77, sprintMult: 1.17, waterMult: 1.65 },
    giant_turtle:    { hp: 710,  atk: 28,  spd: 72,  walkMult: 0.48, sprintMult: 0.73, waterMult: 1.38 },
    electric_ray:    { hp: 440,  atk: 38,  spd: 122, walkMult: 0.81, sprintMult: 1.23, waterMult: 1.65 },
    megalodon:       { hp: 1200,  atk: 74,  spd: 114, walkMult: 0.76, sprintMult: 1.16, waterMult: 1.65 },
    plesiosaur:      { hp: 1300,  atk: 74,  spd: 112, walkMult: 0.75, sprintMult: 1.14, waterMult: 1.65 },
    tusoteuthis:     { hp: 1980, atk: 98,  spd: 112, walkMult: 0.75, sprintMult: 1.14, waterMult: 1.62 },

    // --- HỆ BAY (7 gốc) ---
    terror_bird:     { hp: 215,  atk: 23,  spd: 148, walkMult: 0.99, sprintMult: 1.50, flyMult: 1.40 },
    pteranodon:      { hp: 380,  atk: 27,  spd: 148, walkMult: 0.99, sprintMult: 1.50, flyMult: 1.55 },
    argentavis:      { hp: 500,  atk: 36,  spd: 136, walkMult: 0.91, sprintMult: 1.38, flyMult: 1.42 },
    quetzal:         { hp: 1500, atk: 66,  spd: 114, walkMult: 0.76, sprintMult: 1.16, flyMult: 1.18 },
    fire_drake:      { hp: 2020, atk: 106,  spd: 148, walkMult: 0.99, sprintMult: 1.50, flyMult: 1.55 },
    ice_wyvern:      { hp: 2100, atk: 108,  spd: 150, walkMult: 1.00, sprintMult: 1.52, flyMult: 1.55 },
    recon_drone:     { hp: 280,  atk: 28,  spd: 146, walkMult: 0.97, sprintMult: 1.47, flyMult: 1.55 },

    // --- HỆ CƠ KHÍ (7 gốc) ---
    chrono_raptor:   { hp: 560,  atk: 50,  spd: 158, walkMult: 1.05, sprintMult: 1.60 },
    aether_trike:    { hp: 1500, atk: 78,  spd: 102, walkMult: 0.68, sprintMult: 1.03 },
    mecha_stego:     { hp: 1350, atk: 72,  spd: 88,  walkMult: 0.59, sprintMult: 0.90 },
    cyber_ptera:     { hp: 590,  atk: 48,  spd: 154, walkMult: 1.03, sprintMult: 1.57, flyMult: 1.55 },
    mecha_megalodon: { hp: 1520, atk: 86,  spd: 116, walkMult: 0.77, sprintMult: 1.17, waterMult: 1.65 },
    mecha_spino:     { hp: 1780, atk: 96,  spd: 116, walkMult: 0.77, sprintMult: 1.17, waterMult: 1.65 },
    aether_rex:      { hp: 2350, atk: 118, spd: 116, walkMult: 0.77, sprintMult: 1.17 },

    // --- 14 LOÀI MỞ RỘNG (#51 -> #64) ---
    brontosaurus:    { hp: 3400, atk: 116,  spd: 74,  walkMult: 0.49, sprintMult: 0.74 },
    brachiosaurus:   { hp: 4500, atk: 124,  spd: 68,  walkMult: 0.45, sprintMult: 0.68 },
    diplodocus:      { hp: 1650, atk: 66,  spd: 96, walkMult: 0.64, sprintMult: 0.97 },
    therizinosaurus: { hp: 1450, atk: 92,  spd: 114, walkMult: 0.76, sprintMult: 1.16 },
    doedicurus:      { hp: 760,  atk: 36,  spd: 84,  walkMult: 0.56, sprintMult: 0.85 },
    giganotosaurus:  { hp: 4200, atk: 172, spd: 112, walkMult: 0.75, sprintMult: 1.14 },
    griffin:         { hp: 1400, atk: 78,  spd: 154, walkMult: 1.03, sprintMult: 1.57, flyMult: 1.55 },
    phoenix:         { hp: 1680, atk: 88,  spd: 156, walkMult: 1.04, sprintMult: 1.58, flyMult: 1.55 },
    unicorn:         { hp: 1250,  atk: 68,  spd: 158, walkMult: 1.05, sprintMult: 1.60 },
    kirin:           { hp: 1720, atk: 94,  spd: 160, walkMult: 1.07, sprintMult: 1.63 },
    roc:             { hp: 2000, atk: 98,  spd: 146, walkMult: 0.97, sprintMult: 1.47, flyMult: 1.52 },
    cerberus:        { hp: 2080, atk: 108,  spd: 132, walkMult: 0.88, sprintMult: 1.34 },
    rock_drake:      { hp: 1950, atk: 96,  spd: 156, walkMult: 1.04, sprintMult: 1.58 },
    mosasaurus:      { hp: 3100, atk: 136, spd: 116, walkMult: 0.77, sprintMult: 1.17, waterMult: 1.65 },

    // --- 3 LOÀI MỚI (#65 -> #67) ---
    crystal_drake:   { hp: 2050, atk: 104,  spd: 154, walkMult: 1.03, sprintMult: 1.57 },
    magma_wyvern:    { hp: 2220, atk: 116, spd: 152, walkMult: 1.01, sprintMult: 1.54, flyMult: 1.55 },
    glacier_wyvern:  { hp: 2280, atk: 112,  spd: 148, walkMult: 0.99, sprintMult: 1.50, flyMult: 1.55 }
  };

  // Nâng sức mạnh 5 Ngũ Đại Siêu Boss tương xứng với hệ cấp độ Player Lv.500 & Thú Lv.749-1049
  const BALANCED_BOSSES_TABLE = {
    boss_arachne:       { hp: 165000, atk: 540,  spd: 146, armor: 55,  lv: 250, exp: 38000,  xpReward: 38000 },
    boss_wendigo:       { hp: 260000, atk: 720,  spd: 148, armor: 70,  lv: 320, exp: 58000,  xpReward: 58000 },
    boss_ignis_rex:     { hp: 390000, atk: 920,  spd: 152, armor: 85,  lv: 380, exp: 85000,  xpReward: 85000 },
    boss_leviathan:     { hp: 520000, atk: 1120, spd: 144, armor: 95,  lv: 440, exp: 115000, xpReward: 115000 },
    boss_chronos_prime: { hp: 780000, atk: 1450, spd: 158, armor: 120, lv: 500, exp: 185000, xpReward: 185000 }
  };

  function applySpeciesAndBossRebalance() {
    const applyOne = (c) => {
      if (!c || !c.id) return;
      const bal = BALANCED_SPECIES_TABLE[c.id];
      if (!bal) return;
      c.hp = bal.hp;
      c.atk = bal.atk;
      c.spd = bal.spd;
      c.walkMult = bal.walkMult;
      c.sprintMult = bal.sprintMult;
      c.flyMult = bal.flyMult != null ? bal.flyMult : (c.habitat === 'air' ? 1.56 : 1.0);
      c.waterMult = bal.waterMult != null ? bal.waterMult : (c.habitat === 'water' ? 1.65 : 0.82);
    };
    if (Array.isArray(KNG.CREATURES)) {
      KNG.CREATURES.forEach(applyOne);
    }
    if (KNG.CREATURE_MAP) {
      Object.values(KNG.CREATURE_MAP).forEach(applyOne);
    }
    if (KNG.BOSSES) {
      Object.keys(BALANCED_BOSSES_TABLE).forEach(bid => {
        const b = KNG.BOSSES[bid];
        if (b) Object.assign(b, BALANCED_BOSSES_TABLE[bid]);
      });
    }
  }

  // ============================================================================
  // 6. ĐỒNG BỘ RUNTIME TRÊN LIVE STATE (THÚ HOANG, THÚ THUẦN, NGƯỜI CHƠI)
  // ============================================================================
  function calibratePlayerSpeed(state) {
    const p = state && state.player;
    if (!p) return;
    // Chuẩn hóa tốc độ người chơi về ~150 px/s walk, trần cộng Speed 155%
    const hero = (KNG.HEROES || []).find(h => h.id === p.heroId) || { baseBonus: { spd: 0 } };
    const eq = p.equipSlots || {};
    const chestObj = (KNG.ARMORS || []).find(a => a.id === (eq.chest || p.armorId));
    const spdPts = (p.stats && p.stats.spd) || 0;
    const spdPct = Math.min(CONFIG.PLAYER_MAX_SPEED_PCT, 100 + spdPts * 1.5);
    const heroSpdAdd = ((hero && hero.baseBonus && hero.baseBonus.spd) || 0) * 3.5;
    const armorSpdAdd = (typeof KNG.computePlayerArmorStats === 'function')
      ? Math.round((KNG.computePlayerArmorStats(p, state).spd || 0) * 0.65)
      : ((chestObj && chestObj.spd) ? Math.round(chestObj.spd * 0.65) : 0);
    const targetWalk = Math.round((CONFIG.PLAYER_BASE_WALK_SPEED + heroSpdAdd + armorSpdAdd) * (spdPct / 100));
    if (p.spd !== targetWalk) {
      p.spd = targetWalk;
    }
  }

  function normalizeWildEntities(state) {
    if (!state || !Array.isArray(state.entities)) return;
    const zone = (KNG.ZONES && KNG.ZONES[state.zoneId]) || null;
    for (let i = 0; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (!e || e.dead || e.isBoss || e._arkV188Scaled) continue;
      const sp = e.spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[e.creatureId]);
      if (!sp) continue;

      const lv = rollWildLevelForZone(zone, sp, {
        state,
        zoneId: state.zoneId,
        isElite: e.isElite,
        element: e.element
      });
      const stats = computeWildStatsARKv188(sp, lv, {
        isElite: e.isElite,
        element: e.element,
        isBaby: e.isBaby
      });

      const hpRatio = e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 1;
      e.lv = lv;
      e.maxHp = stats.hp;
      e.hp = Math.max(1, Math.round(stats.hp * hpRatio));
      e.atk = stats.atk;
      e.spd = stats.spd;
      e.maxTorpor = stats.maxTorpor;
      e.maxEmp = stats.maxEmp;
      e.wildPoints = stats.wildPoints;
      e._arkV188Scaled = true;
    }
  }

  function migrateAndSyncTamedPets(state) {
    if (!state || !Array.isArray(state.pets)) return;
    for (let i = 0; i < state.pets.length; i++) {
      const pet = state.pets[i];
      if (!pet) continue;
      if (!pet._arkV188CapMigrated || (pet.maxCap || 0) < CONFIG.MAX_DOMESTIC_LEVELS) {
        recalculatePetStatsV188(pet);
      }
    }
  }

  function syncPlayerAscensionCap(state) {
    if (!state || !state.player) return;
    const p = state.player;
    const maxCap = getPlayerMaxLevelV188(p);
    KNG.MAX_PLAYER_LEVEL = CONFIG.ABSOLUTE_MAX_LEVEL;
    const req = getPlayerExpRequiredV188(p.lv || 1);
    if (Number.isFinite(req) && p.maxExp !== req) {
      p.maxExp = req;
    }
    // Hỗ trợ tự lên cấp tiếp nếu người chơi đã tích EXP vượt ngưỡng Lv.200/300 cũ
    while ((p.lv || 1) < maxCap && (p.exp || 0) >= (p.maxExp || Infinity)) {
      const need = getPlayerExpRequiredV188(p.lv || 1);
      if (!Number.isFinite(need) || p.exp < need) break;
      p.exp -= need;
      p.lv = (p.lv || 1) + 1;
      p.statPts = (p.statPts || 0) + 3;
      p.techPts = (p.techPts || 0) + 1;
      const nextReq = getPlayerExpRequiredV188(p.lv);
      p.maxExp = Number.isFinite(nextReq) ? nextReq : need;
    }
  }

  function tickOverhaulRuntime(state) {
    if (!state) return;
    _liveState = state;
    if (state.settings && typeof state.settings.wildMaxLevel === 'number') {
      if (KNG.MAX_WILD_LEVEL !== state.settings.wildMaxLevel) {
        setDynamicWildMaxLevel(state.settings.wildMaxLevel, state);
      }
    }
    calibratePlayerSpeed(state);
    normalizeWildEntities(state);
    migrateAndSyncTamedPets(state);
    syncPlayerAscensionCap(state);
  }

  // ============================================================================
  // 7. MỞ RỘNG GIAO DIỆN ⚙ CÀI ĐẶT, 👑 GM PANEL & CHỈ SỐ LIVE (NON-INVASIVE DOM)
  // ============================================================================
  function injectModalEnhancements() {
    if (typeof document === 'undefined') return;
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    if (!titleEl || !bodyEl) return;
    const titleTxt = titleEl.textContent || '';

    // 7.1 Nút chọn Trần Cấp Thú Hoang trong ⚙ Cài Đặt
    if (titleTxt.indexOf('Cài Đặt') !== -1 && !bodyEl.querySelector('#v188-wild-cap-row')) {
      const curCap = getDynamicWildMaxLevel();
      const row = document.createElement('div');
      row.id = 'v188-wild-cap-row';
      row.className = 'stat-row';
      row.style.marginTop = '6px';
      row.innerHTML =
        `<span>🦖 Trần Cấp Thú Hoang (ARK Wild Cap: <b>Lv.${curCap}</b>)</span>` +
        `<div style="display:flex;gap:4px;flex-wrap:wrap">` +
        CONFIG.WILD_LEVEL_PRESETS.map(v =>
          `<button class="pixel-btn ${curCap === v ? 'gold' : ''}" data-v188-wcap="${v}">Lv.${v}</button>`
        ).join('') +
        `</div>`;
      bodyEl.appendChild(row);
      row.querySelectorAll('[data-v188-wcap]').forEach(btn => {
        btn.addEventListener('click', function () {
          const v = Number(btn.getAttribute('data-v188-wcap')) || 500;
          setDynamicWildMaxLevel(v, _liveState);
          row.querySelector('b').textContent = 'Lv.' + v;
          row.querySelectorAll('[data-v188-wcap]').forEach(b => {
            b.classList.toggle('gold', Number(b.getAttribute('data-v188-wcap')) === v);
          });
        });
      });
    }

    // 7.2 Bảng mở rộng trong 👑 GM Panel
    if (titleTxt.indexOf('GM') !== -1 && !bodyEl.querySelector('#v188-gm-overhaul-box')) {
      const curCap = getDynamicWildMaxLevel();
      const box = document.createElement('div');
      box.id = 'v188-gm-overhaul-box';
      box.className = 'card active';
      box.style.marginTop = '8px';
      box.innerHTML =
        `<div class="card-title">⚡ ARK Overhaul v1.8.9 (Lv.500 / Pet +300 / Wild Cap)</div>` +
        `<div class="stat-row"><span>Trần Thú Hoang: <b id="v188-gm-wcap-lbl">Lv.${curCap}</b></span>` +
        `<div style="display:flex;gap:4px;flex-wrap:wrap">` +
        CONFIG.WILD_LEVEL_PRESETS.map(v =>
          `<button class="pixel-btn ${curCap === v ? 'gold' : ''}" data-v188-gm-wcap="${v}">${v}</button>`
        ).join('') +
        `</div></div>` +
        `<div class="form-row" style="margin-top:6px;gap:6px;flex-wrap:wrap">` +
        `<button class="pixel-btn gold" id="v188-gm-p500">⬆ Người chơi Lv.500</button>` +
        `<button class="pixel-btn cyan" id="v188-gm-pet50">🐾 Thú đang gọi +50 điểm</button>` +
        `<button class="pixel-btn green" id="v188-gm-reroll">🔄 Reroll cấp thú hoang khu này</button>` +
        `</div>`;
      bodyEl.appendChild(box);

      box.querySelectorAll('[data-v188-gm-wcap]').forEach(btn => {
        btn.addEventListener('click', function () {
          const v = Number(btn.getAttribute('data-v188-gm-wcap')) || 500;
          setDynamicWildMaxLevel(v, _liveState);
          const lbl = box.querySelector('#v188-gm-wcap-lbl');
          if (lbl) lbl.textContent = 'Lv.' + v;
          box.querySelectorAll('[data-v188-gm-wcap]').forEach(b => {
            b.classList.toggle('gold', Number(b.getAttribute('data-v188-gm-wcap')) === v);
          });
        });
      });

      const btnP500 = box.querySelector('#v188-gm-p500');
      if (btnP500) {
        btnP500.addEventListener('click', function () {
          if (!_liveState || !_liveState.player) return;
          const p = _liveState.player;
          p.defeatedBosses = CONFIG.BOSS_IDS.slice();
          const addLv = Math.max(0, CONFIG.ABSOLUTE_MAX_LEVEL - (p.lv || 1));
          p.lv = CONFIG.ABSOLUTE_MAX_LEVEL;
          p.statPts = (p.statPts || 0) + addLv * 3;
          p.techPts = (p.techPts || 0) + addLv;
          p.exp = 0;
          p.maxExp = getPlayerExpRequiredV188(CONFIG.ABSOLUTE_MAX_LEVEL - 1);
        });
      }

      const btnPet50 = box.querySelector('#v188-gm-pet50');
      if (btnPet50) {
        btnPet50.addEventListener('click', function () {
          if (!_liveState || !_liveState.activePet) return;
          const pet = _liveState.activePet;
          ensurePetArkV188(pet);
          const rem = Math.max(0, (pet.maxCap || CONFIG.MAX_DOMESTIC_LEVELS) - (pet.domesticLevel || 0));
          const add = Math.min(50, rem);
          pet.domesticLevel = (pet.domesticLevel || 0) + add;
          pet.pendingPts = (pet.pendingPts || 0) + add;
          pet.statPoints = pet.pendingPts;
          pet.unspentPoints = pet.pendingPts;
        });
      }

      const btnReroll = box.querySelector('#v188-gm-reroll');
      if (btnReroll) {
        btnReroll.addEventListener('click', function () {
          if (!_liveState || !Array.isArray(_liveState.entities)) return;
          _liveState.entities.forEach(e => {
            if (e && !e.dead && !e.isBoss) e._arkV188Scaled = false;
          });
          normalizeWildEntities(_liveState);
        });
      }
    }

    // 7.3 Đồng bộ hiển thị "Cấp cày: +X/300" trên bảng Chỉ Số Live của thú thuần
    if (_liveState && _liveState.activePet) {
      const pet = _liveState.activePet;
      ensurePetArkV188(pet);
      const html = bodyEl.innerHTML;
      if (/Cấp cày:\s*\+\d+\/(?:75|88|200)\b/.test(html)) {
        bodyEl.innerHTML = html.replace(
          /Cấp cày:\s*\+(\d+)\/(?:75|88|200)\b/g,
          `Cấp cày: +$1/${pet.maxCap || CONFIG.MAX_DOMESTIC_LEVELS}`
        );
      }
    }
  }

  let _modalObserverInstalled = false;
  function installModalObserver() {
    if (_modalObserverInstalled || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const bodyEl = document.getElementById('modal-body');
    if (!bodyEl) return;
    const obs = new MutationObserver(function () {
      try {
        injectModalEnhancements();
      } catch (e) {
        // Bỏ qua lỗi giao diện không nghiêm trọng
      }
    });
    obs.observe(bodyEl, { childList: true, subtree: false });
    _modalObserverInstalled = true;
  }

  // ============================================================================
  // 8. HOOK & OVERRIDE TOÀN BỘ MODULE HIỆN CÓ (CREATURES, TAMING, WEIGHT, BALANCE, RENDER)
  // ============================================================================
  function hookAllSystems() {
    // 8.1 Cập nhật hằng số & hàm cấp độ toàn cục
    KNG.BASE_MAX_PLAYER_LEVEL = CONFIG.BASE_MAX_LEVEL;
    KNG.MAX_PLAYER_LEVEL = CONFIG.ABSOLUTE_MAX_LEVEL;
    KNG.MAX_WILD_LEVEL = (_liveState && _liveState.settings && Number(_liveState.settings.wildMaxLevel)) || CONFIG.DEFAULT_WILD_MAX_LEVEL;
    KNG.getPlayerMaxLevel = getPlayerMaxLevelV188;

    // 8.2 Bỏ kẹp wildLvMax thấp ở KNG.ZONES
    syncZoneLevelRanges(KNG.MAX_WILD_LEVEL);

    // 8.3 Cân bằng lại Base HP / ATK / SPD 64 loài & 5 Siêu Boss
    applySpeciesAndBossRebalance();

    // 8.4 Override KNG.getCreatureWildStats (7 chỉ số chuẩn ARK, Wasted/Speed = 0%)
    KNG.getCreatureWildStats = computeWildStatsARKv188;

    // 8.5 Override KNG.getSpeciesSpeeds (tốc độ đầm chậm hợp lý cho cả 64 loài)
    const origSpeeds = KNG.getSpeciesSpeeds;
    if (!KNG._v188SpeedsHooked) {
      KNG.getSpeciesSpeeds = function (spec) {
        if (spec && BALANCED_SPECIES_TABLE[spec.id]) {
          const b = BALANCED_SPECIES_TABLE[spec.id];
          return {
            walkMult: b.walkMult,
            sprintMult: b.sprintMult,
            waterMult: b.waterMult || (spec.habitat === 'water' ? 1.65 : 0.82),
            flyMult: b.flyMult || (spec.habitat === 'air' ? 1.56 : 1.0)
          };
        }
        if (typeof origSpeeds === 'function') {
          const s = origSpeeds.call(this, spec);
          return {
            walkMult: Math.min(1.45, (s.walkMult || 1.0) * 0.85),
            sprintMult: Math.min(2.30, (s.sprintMult || 1.45) * 0.88),
            waterMult: Math.min(2.00, s.waterMult || 1.55),
            flyMult: Math.min(2.00, s.flyMult || 1.55)
          };
        }
        return { walkMult: 0.90, sprintMult: 1.45, waterMult: 0.82, flyMult: 1.50 };
      };
      KNG._v188SpeedsHooked = true;
    }

    // 8.6 Override KNG.ArkWeightStats (knhd_patch_ark_weight_stats.js)
    const W = KNG.ArkWeightStats;
    if (W && !W._v188Hooked) {
      if (W.ARK_BALANCE) {
        W.ARK_BALANCE.DEFAULT_MAX_DOMESTIC_LEVELS = CONFIG.MAX_DOMESTIC_LEVELS;
        W.ARK_BALANCE.PER_LEVEL_GAIN_PCT = Object.assign({}, CONFIG.DOMESTIC_INC_PER_PT);
      }
      W.getCreatureMaxDomesticCap = function (creature) {
        const baseCap = Math.max(CONFIG.MAX_DOMESTIC_LEVELS, Number(creature && creature.maxDomesticLevelCap) || CONFIG.MAX_DOMESTIC_LEVELS);
        const extraInd = Number(creature && creature.bonusDomesticCap) || 0;
        const extraGlob = Number(W.ARK_BALANCE && W.ARK_BALANCE.GLOBAL_BONUS_DOMESTIC_CAP) || 0;
        return Math.max(CONFIG.MAX_DOMESTIC_LEVELS, Math.floor(baseCap + extraInd + extraGlob));
      };
      W.getDomesticExpRequired = getPetDomesticExpRequiredV188;
      W.computePostTameBaseARK = computePostTameBaseARKv188;
      W.ensureArkBaseStats = ensurePetArkV188;
      W.recalculateCreatureStatsARK = recalculatePetStatsV188;
      W.previewStatGainARK = previewPetStatGainV188;
      W.allocateCreatureStatARK = allocatePetStatV188;
      W.grantCreatureDomesticExpARK = grantPetDomesticExpV188;
      W.initNewlyTamedCreatureARK = function (creature, postTameLevel) {
        if (!creature) return;
        const baseLvl = Math.max(1, Math.floor(Number(postTameLevel || creature.lv || creature.level || 1)));
        creature.tamedBaseLevel = baseLvl;
        creature.maxDomesticLevelCap = CONFIG.MAX_DOMESTIC_LEVELS;
        creature.maxCap = CONFIG.MAX_DOMESTIC_LEVELS;
        creature.domesticLevel = 0;
        creature.domesticExp = 0;
        creature.domesticNextExp = getPetDomesticExpRequiredV188(0, CONFIG.MAX_DOMESTIC_LEVELS);
        creature.pendingPts = 0;
        creature.statPoints = 0;
        creature.unspentPoints = 0;
        creature.spentStatPoints = 0;
        creature.allocatedCount = 0;
        creature.arkLevelUps = { hp: 0, sta: 0, oxy: 0, food: 0, weight: 0, atk: 0, spd: 0 };
        const sp = (KNG.CREATURE_MAP && KNG.CREATURE_MAP[creature.creatureId]) || {};
        const base = getSpeciesBaseValues(sp);
        creature.arkBaseStats = {
          hp: Number(creature.maxHp || creature.hp || base.hp),
          sta: Number(creature.maxSta || creature.sta || base.sta),
          oxy: Number(creature.maxOxy || creature.oxy || base.oxy),
          food: Number(creature.maxFood || creature.food || base.food),
          weight: Number(creature.maxWeight || base.weight),
          atk: Number(creature.atk || base.atk),
          spd: Math.round(base.spd)
        };
        recalculatePetStatsV188(creature, sp);
      };
      W._v188Hooked = true;
    }

    // 8.7 Override KNG.ArkBalance (ark_balance_engine.js)
    const B = KNG.ArkBalance;
    if (B && !B._v188Hooked) {
      if (B.CONFIG) {
        B.CONFIG.VERSION = CONFIG.VERSION;
        B.CONFIG.PLAYER_MAX_LEVEL = CONFIG.ABSOLUTE_MAX_LEVEL;
        B.CONFIG.PET_DOMESTIC_CAP_NORMAL = CONFIG.MAX_DOMESTIC_LEVELS;
        B.CONFIG.PET_DOMESTIC_CAP_ELITE = CONFIG.MAX_DOMESTIC_LEVELS;
      }
      B.getPlayerExpRequired = getPlayerExpRequiredV188;
      B.getPetMaxDomesticCap = function (pet) {
        const bonus = (pet && Number(pet.bonusDomesticCap)) || 0;
        return Math.max(CONFIG.MAX_DOMESTIC_LEVELS, Math.floor(CONFIG.MAX_DOMESTIC_LEVELS + bonus));
      };
      B.getPetExpRequired = getPetDomesticExpRequiredV188;
      B.applyPlayerExp = function (player, amount, opts) {
        if (!player) return { leveledUp: false, levelsGained: 0, expAdded: 0 };
        opts = opts || {};
        const dynCap = getPlayerMaxLevelV188(player);
        const cap = Math.min(CONFIG.ABSOLUTE_MAX_LEVEL, Number(opts.maxLevelCap) || dynCap);
        const add = Math.max(0, Math.round(Number(amount) || 0));
        const curReq = getPlayerExpRequiredV188(player.lv || 1);
        if (Number.isFinite(curReq)) player.maxExp = curReq;
        if (add > 0) {
          player.score = (player.score || 0) + add;
          player.exp = (player.exp || 0) + add;
        }
        let gained = 0;
        while ((player.lv || 1) < cap && (player.exp || 0) >= (player.maxExp || curReq)) {
          const req = getPlayerExpRequiredV188(player.lv || 1);
          if (!Number.isFinite(req) || player.exp < req) break;
          player.exp -= req;
          player.lv = (player.lv || 1) + 1;
          player.statPts = (player.statPts || 0) + 3;
          player.techPts = (player.techPts || 0) + 1;
          const nextReq = getPlayerExpRequiredV188(player.lv);
          player.maxExp = Number.isFinite(nextReq) ? nextReq : req;
          gained += 1;
        }
        if ((player.lv || 1) >= cap && player.exp > player.maxExp) {
          player.exp = player.maxExp;
        }
        return { leveledUp: gained > 0, levelsGained: gained, expAdded: add, lv: player.lv, maxExp: player.maxExp };
      };
      B.applyPetExp = function (pet, amount, spec) {
        const res = grantPetDomesticExpV188(pet, amount, spec);
        return Object.assign({ expAdded: Math.max(0, Math.round(Number(amount) || 0)) }, res);
      };
      B.allocatePetStatStrict = allocatePetStatV188;
      B._v188Hooked = true;
    }

    // 8.8 Override KNG.Taming (js/taming.js): bỏ kẹp bonusLv <= 60, dùng công thức TE chuẩn ARK & +300 cấp cày
    const T = KNG.Taming;
    if (T && !T._v188Hooked) {
      T.grantPetExp = function (pet, amount, toastFn) {
        if (!pet) return;
        const res = grantPetDomesticExpV188(pet, amount);
        if (res.leveledUp && toastFn) {
          toastFn(`⬆️ ${pet.name} +${res.levelsGained} điểm chờ! (Cấp cày +${res.domesticLevel}/${res.maxCap})`, 'good');
        }
      };
      T.allocatePetStat = function (pet, stat, amount) {
        return allocatePetStatV188(pet, stat, amount);
      };

      const origCreatePet = T.createPetRecord;
      if (typeof origCreatePet === 'function') {
        T.createPetRecord = function (spec, lv, element, effBonus, opts) {
          const rec = origCreatePet.call(this, spec, lv, element, effBonus, opts);
          if (rec) {
            rec.maxDomesticLevelCap = CONFIG.MAX_DOMESTIC_LEVELS;
            rec.maxCap = CONFIG.MAX_DOMESTIC_LEVELS;
            ensurePetArkV188(rec, spec);
          }
          return rec;
        };
      }

      const origFeed = T.feedSleeping;
      if (typeof origFeed === 'function') {
        T.feedSleeping = function (entity, foodId, state, api, opts) {
          // Chặn hoàn tất cũ để tính BonusLevels không bị kẹp 60 cấp (Lv.500 -> Lv.749)
          const it = KNG.ITEMS && KNG.ITEMS[foodId];
          const fromTameInv = !!(opts && opts.fromTameInv);
          if (!it || !state || (!fromTameInv && (!state.inv || (state.inv[foodId] || 0) <= 0)) || foodId === 'narcotic') {
            return origFeed.call(this, entity, foodId, state, api, opts);
          }
          const wrappedApi = Object.assign({}, api, {
            addTamedPet: function (spec, _oldLv, element, reason, effFrac, hatched, extraOpts) {
              const te = typeof effFrac === 'number' ? effFrac : ((entity.tameEff || 100) / 100);
              const bonusLv = computePostTameBonusLevels(entity.lv || 1, te);
              const finalPostLv = (entity.lv || 1) + bonusLv;
              const mergedOpts = Object.assign({}, extraOpts, { wildPoints: entity.wildPoints });
              return api.addTamedPet(spec, finalPostLv, element, reason, te, hatched, mergedOpts);
            }
          });
          return origFeed.call(this, entity, foodId, state, wrappedApi, opts);
        };
      }

      T._v188Hooked = true;
    }

    // 8.9 Hook KNG.Render.render để đồng bộ live state mỗi khung hình
    const R = KNG.Render;
    if (R && typeof R.render === 'function' && !R._v188OverhaulHooked) {
      const origRender = R.render;
      R.render = function arkOverhaulWrappedRender(ctx, state, vw, vh) {
        if (state) {
          try {
            tickOverhaulRuntime(state);
          } catch (e) {
            // Không làm gián đoạn vòng lặp khung hình
          }
        }
        return origRender.apply(this, arguments);
      };
      R._v188OverhaulHooked = true;
    }

    installModalObserver();
  }

  // ============================================================================
  // 9. KÍCH HOẠT TỰ ĐỘNG & XUẤT API CÔNG KHAI
  // ============================================================================
  hookAllSystems();

  if (typeof root.addEventListener === 'function') {
    root.addEventListener('DOMContentLoaded', hookAllSystems);
    root.addEventListener('load', hookAllSystems);
  }

  KNG.ArkOverhaulV188 = {
    _installed: true,
    version: CONFIG.VERSION,
    CONFIG,
    ZONE_DIFFICULTY_PROFILE,
    BALANCED_SPECIES_TABLE,
    BALANCED_BOSSES_TABLE,
    getDynamicWildMaxLevel,
    setDynamicWildMaxLevel,
    getWildLevelStep,
    rollWildLevelForZone,
    getPlayerMaxLevel: getPlayerMaxLevelV188,
    getPlayerExpRequired: getPlayerExpRequiredV188,
    getPetDomesticExpRequired: getPetDomesticExpRequiredV188,
    distributeWildPoints7Stats,
    computeWildStatsARK: computeWildStatsARKv188,
    computePostTameBonusLevels,
    computePostTameBaseARK: computePostTameBaseARKv188,
    ensurePetArk: ensurePetArkV188,
    recalculatePetStats: recalculatePetStatsV188,
    previewPetStatGain: previewPetStatGainV188,
    allocatePetStat: allocatePetStatV188,
    grantPetDomesticExp: grantPetDomesticExpV188,
    tick: tickOverhaulRuntime,
    reinstall: hookAllSystems
  };
})(typeof window !== 'undefined' ? window : globalThis);
