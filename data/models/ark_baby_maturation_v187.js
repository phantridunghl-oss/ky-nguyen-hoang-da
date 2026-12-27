/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — ARK BABY & MATURATION SYSTEM v1.8.9
 * Đường dẫn lưu file: data/models/ark_baby_maturation_v187.js
 * ============================================================================
 * Module độc lập tự động hook sạch vào window.KNG, KNG.Taming, KNG.Render,
 * KNG.ModelEngine, KNG.ArkWeightStats, KNG.ArkBalance, KNG.ArkHudOverhaul
 * và vòng lặp state.pets / state.entities khi nhúng ở cuối index.html.
 *
 * Tính năng chuẩn ARK:
 * 1. 4 Giai đoạn trưởng thành liên tục (maturation: 0.0 -> 1.0):
 *    - Sơ sinh (Baby: 0% - 10%): scale 0.38 -> 0.48, đầu hơi to dễ thương,
 *      túi đồ rất thấp (15% - 25%), bắt buộc có thức ăn đúng hệ trong túi bé
 *      (hoặc chủ bấm Đút Ăn), tụt đói nhanh (2.2x).
 *    - Ấu niên (Juvenile: 10% - 50%): scale 0.48 -> 0.72, bắt đầu tự ăn ổn
 *      định trong kho & giảm tốc độ đói (1.4x).
 *    - Thiếu niên (Adolescent: 50% - 99%): scale 0.72 -> 0.99, dáng cứng cáp,
 *      tốc độ đói gần như trưởng thành (1.1x).
 *    - Trưởng thành (Adult: 100%): tự tắt isBaby = false, đạt 100% kích thước
 *      & chỉ số chiến đấu, mở khóa Yên cưỡi & Phối giống, thông báo chúc mừng.
 *    - maxHp, atk, maxWeight tăng tuyến tính mượt từ 25% -> 100% theo maturation.
 *    - Khóa tuyệt đối khi chưa trưởng thành: cấm cưỡi (canSpeciesRide = false),
 *      cấm gắn Yên, cấm Phối giống / Đẻ trứng, tự đứng sau lưng chủ / chạy trốn
 *      khi có địch (trừ khi chủ ra lệnh đặc biệt).
 * 2. Cơ chế Gắn Kết / Chăm Sóc Con Non chuẩn ARK (Cuddle / Imprinting 0% -> 100%):
 *    - Định kỳ mỗi 35-60s hiện yêu cầu chăm sóc:
 *      + 💗 Muốn được Âu yếm [E]
 *      + 👣 Muốn đi bộ theo chủ một đoạn
 *      + 🍒 Thèm ăn 1 món quả / thịt cụ thể đúng hệ
 *    - Tương tác qua phím E, Radial Wheel hoặc bảng Chi tiết thú -> tăng dần
 *      imprintPct lên tối đa 100% (+20% toàn bộ chỉ số gốc HP/ATK/Weight/Speed).
 *    - Rider Imprint Buff khi đúng chủ Imprint cưỡi lúc trưởng thành:
 *      +30% Sát thương gây ra & +30% Giảm sát thương nhận vào (tỉ lệ theo imprintPct).
 *    - Thú con hoang dã (wild isBaby): bám theo thú mẹ/bầy gần đó; khi mồ côi
 *      hoặc thu nhận bằng Viên Nang / Thức ăn vẫn trải qua đủ quá trình lớn & Imprint.
 * 3. Hiển thị trực quan & Cryopod Freeze:
 *    - Nameplate thế giới (0% shadowBlur): 🍼 [Sơ sinh 24% • Gắn kết 50%],
 *      cảnh báo đói & biểu tượng đòi chăm sóc.
 *    - Nút Chăm Sóc Con Non (💗 Âu yếm / Đút ăn) trong Radial Wheel.
 *    - Thanh tiến trình Trưởng thành (%) & Gắn kết Imprint (%) cập nhật mượt
 *      trong bảng Chi tiết thú.
 *    - Cất vào Cryopod (zoneId === null) đóng băng 100% đói, tiến trình lớn
 *      và hẹn giờ Imprint.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.ArkBabyMaturation && KNG.ArkBabyMaturation._installed) {
    return;
  }

  const VERSION = '1.8.9';

  // ==========================================================================
  // 1. HẰNG SỐ & BẢNG GIAI ĐOẠN TRƯỞNG THÀNH CHUẨN ARK
  // ==========================================================================
  const STAGES = {
    baby:       { id: 'baby',       label: 'Sơ sinh',     icon: '🍼', min: 0.00, max: 0.10, scaleMin: 0.38, scaleMax: 0.48, hungerMult: 1.75, color: '#ffb8df' },
    juvenile:   { id: 'juvenile',   label: 'Ấu niên',     icon: '🐣', min: 0.10, max: 0.50, scaleMin: 0.48, scaleMax: 0.72, hungerMult: 1.30, color: '#ffe07d' },
    adolescent: { id: 'adolescent', label: 'Thiếu niên',  icon: '🦖', min: 0.50, max: 1.00, scaleMin: 0.72, scaleMax: 0.99, hungerMult: 1.10, color: '#8ef5c2' },
    adult:      { id: 'adult',      label: 'Trưởng thành', icon: '👑', min: 1.00, max: 1.01, scaleMin: 1.00, scaleMax: 1.00, hungerMult: 1.00, color: '#7cffb2' }
  };

  const CARE_INTERVAL_MIN = 35; // giây
  const CARE_INTERVAL_MAX = 60; // giây
  const WALK_CARE_TARGET_PX = 135; // quãng đường đi bộ cùng chủ để hoàn tất Imprint
  const CARE_INTERACT_RADIUS = 128; // khoảng cách tương tác phím E chăm sóc bé
  const WILD_MOTHER_FOLLOW_R = 520; // bán kính con non hoang dã bám mẹ/bầy
  const BABY_THREAT_FLEE_R = 250; // bán kính con non tự lùi sau lưng chủ tránh địch

  const FORBIDDEN_FOODS = new Set(['narcotic', 'narcoberry', 'stimberry']);

  const DIET_FOOD_POOLS = {
    herbivore: ['berry', 'kibble_basic', 'kibble_regular', 'kibble'],
    carnivore: ['meat', 'fish', 'cooked_meat', 'prime_meat', 'kibble_basic'],
    omnivore:  ['berry', 'meat', 'fish', 'cooked_meat', 'kibble_basic'],
    mecha:     ['tech_scrap', 'oil', 'energy_core']
  };

  const DIET_CRAVE_POOLS = {
    herbivore: ['berry', 'kibble_basic'],
    carnivore: ['meat', 'cooked_meat', 'fish', 'prime_meat'],
    omnivore:  ['berry', 'meat', 'cooked_meat', 'fish'],
    mecha:     ['tech_scrap', 'oil']
  };

  let _latestState = null;
  let _lastTickNow = 0;
  let _activePetDetailRef = null;
  let _domSyncAccum = 0;
  let _stylesInjected = false;

  // ==========================================================================
  // 2. HÀM TIỆN ÍCH CỐT LÕI
  // ==========================================================================
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getSpec(petOrId) {
    if (!petOrId) return {};
    if (typeof petOrId === 'string') {
      return (KNG.CREATURE_MAP && KNG.CREATURE_MAP[petOrId]) || {};
    }
    if (petOrId.spec) return petOrId.spec;
    if (petOrId.creatureId && KNG.CREATURE_MAP && KNG.CREATURE_MAP[petOrId.creatureId]) {
      return KNG.CREATURE_MAP[petOrId.creatureId];
    }
    return petOrId;
  }

  function getDietGroup(petOrSpec) {
    const sp = getSpec(petOrSpec);
    if (typeof KNG.getSpeciesDietGroup === 'function') {
      const d = KNG.getSpeciesDietGroup(sp);
      if (d) return d;
    }
    if (sp.mecha || sp.diet === 'mecha') return 'mecha';
    if (sp.diet === 'herb' || sp.diet === 'passive' || sp.diet === 'herbivore') return 'herbivore';
    if (sp.diet === 'omni' || sp.diet === 'omnivore') return 'omnivore';
    return 'carnivore';
  }

  function getItemName(itemId) {
    const it = KNG.ITEMS && KNG.ITEMS[itemId];
    if (it && it.name) return it.name;
    const fallbacks = {
      berry: 'Quả Dại',
      meat: 'Thịt Sống',
      cooked_meat: 'Thịt Nướng',
      prime_meat: 'Thịt Thượng Hạng',
      fish: 'Cá Tươi',
      kibble_basic: 'Kibble Cơ Bản',
      kibble_regular: 'Kibble Thường',
      kibble: 'Kibble',
      tech_scrap: 'Phế Liệu Công Nghệ',
      oil: 'Dầu Khoáng',
      energy_core: 'Lõi Năng Lượng'
    };
    return fallbacks[itemId] || itemId;
  }

  function getItemIcon(itemId) {
    const it = KNG.ITEMS && KNG.ITEMS[itemId];
    if (it && it.icon) return it.icon;
    if (itemId === 'berry') return '🍒';
    if (itemId === 'fish') return '🐟';
    if (itemId === 'tech_scrap' || itemId === 'oil' || itemId === 'energy_core') return '⚙️';
    if (itemId && itemId.indexOf('kibble') === 0) return '🥣';
    return '🍖';
  }

  function getFoodRestoreValue(itemId) {
    const W = KNG.ArkWeightStats;
    if (W && W.ARK_BALANCE && W.ARK_BALANCE.FOOD_TABLE && W.ARK_BALANCE.FOOD_TABLE[itemId]) {
      return W.ARK_BALANCE.FOOD_TABLE[itemId].foodRestore || 25;
    }
    if (itemId === 'prime_meat') return 45;
    if (itemId === 'cooked_meat') return 35;
    if (itemId && itemId.indexOf('kibble') === 0) return 55;
    if (itemId === 'energy_core') return 50;
    return 25;
  }

  function getOwnerId(state) {
    const s = state || _latestState;
    if (s && s.player) {
      return s.player.accountId || s.player.username || s.player.name || 'player_local';
    }
    return 'player_local';
  }

  function isOwnerRider(pet, state) {
    const s = state || _latestState;
    if (!pet || !s || !s.mounted || !s.activePet || s.activePet.uid !== pet.uid) return false;
    if (isImmatureBaby(pet)) return false;
    const imp = getImprintPct(pet);
    if (imp <= 0) return false;
    const curOwner = getOwnerId(s);
    if (!pet.imprintOwner) return true;
    return pet.imprintOwner === curOwner || pet.imprintOwner === 'player_local';
  }

  function getMatureSecForSpec(spec) {
    const sp = getSpec(spec);
    const tier = Number(sp && sp.sizeTier) || 1;
    // Cân đối 3 - 5 - 8 phút tùy sizeTier cho trải nghiệm chăm thú tự nhiên
    const baseSec = tier >= 3 ? 480 : (tier === 2 ? 300 : 180);
    const wr = KNG.getWorldRates ? KNG.getWorldRates() : {};
    const matureRate = Math.max(0.5, Number(wr.matureSpeed || wr.breed) || 1.0);
    return Math.max(15, Math.round(baseSec / matureRate));
  }

  function getMaturationSpeedFactor(m) {
    if (m >= 1.0) return 1.0;
    if (m < 0.10) return lerp(0.48, 0.56, m / 0.10);
    if (m < 0.50) return lerp(0.56, 0.74, (m - 0.10) / 0.40);
    return lerp(0.74, 0.95, (m - 0.50) / 0.50);
  }

  function isImmatureBaby(pet) {
    if (!pet) return false;
    if (typeof pet.maturation === 'number') {
      return pet.maturation < 1.0;
    }
    return !!pet.isBaby;
  }

  function getMaturation(pet) {
    if (!pet) return 1.0;
    if (typeof pet.maturation === 'number' && !Number.isNaN(pet.maturation)) {
      return clamp(pet.maturation, 0, 1);
    }
    return pet.isBaby ? 0.0 : 1.0;
  }

  function getMaturationStage(maturation) {
    const m = clamp(Number(maturation) || 0, 0, 1);
    if (m >= 1.0) return STAGES.adult;
    if (m >= 0.50) return STAGES.adolescent;
    if (m >= 0.10) return STAGES.juvenile;
    return STAGES.baby;
  }

  function getMaturationScale(maturation) {
    const m = clamp(Number(maturation) || 0, 0, 1);
    if (m >= 1.0) return 1.0;
    if (m < 0.10) {
      return lerp(0.38, 0.48, m / 0.10);
    }
    if (m < 0.50) {
      return lerp(0.48, 0.72, (m - 0.10) / 0.40);
    }
    return lerp(0.72, 0.99, (m - 0.50) / 0.50);
  }

  function getImprintPct(pet) {
    if (!pet) return 0;
    if (typeof pet.imprintPct === 'number' && !Number.isNaN(pet.imprintPct)) {
      return clamp(Math.round(pet.imprintPct), 0, 100);
    }
    return pet.imprinted ? 100 : 0;
  }

  function getRiderImprintBuff(pet, state) {
    if (!isOwnerRider(pet, state)) {
      return { active: false, atkMult: 1.0, dmgTakenMult: 1.0, pct: 0 };
    }
    const imp = getImprintPct(pet);
    const ratio = imp / 100;
    return {
      active: ratio > 0,
      atkMult: 1 + 0.30 * ratio,
      dmgTakenMult: 1 - 0.30 * ratio,
      pct: Math.round(30 * ratio)
    };
  }

  function formatSec(sec) {
    const s = Math.max(0, Math.ceil(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m > 0) return `${m}p${String(r).padStart(2, '0')}s`;
    return `${r}s`;
  }

  function showToast(msg, kind) {
    if (!msg) return;
    if (typeof KNG.toast === 'function') {
      KNG.toast(msg, kind || 'info');
      return;
    }
    const el = document.getElementById('toast-box') || document.getElementById('toast');
    if (el) {
      const div = document.createElement('div');
      div.className = 'toast ' + (kind || 'info');
      div.textContent = msg;
      el.appendChild(div);
      setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 3200);
    }
  }

  function spawnWorldFloater(state, x, y, text, color) {
    const s = state || _latestState;
    if (!s) return;
    if (!Array.isArray(s.floaters)) s.floaters = [];
    s.floaters.push({ x, y, text, color: color || '#ffb8df', life: 1.45, maxLife: 1.45 });
  }

  function spawnWorldHearts(state, x, y, count, color) {
    const s = state || _latestState;
    if (!s) return;
    if (!Array.isArray(s.particles)) s.particles = [];
    const n = count || 5;
    for (let i = 0; i < n; i++) {
      s.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y - 14 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 26,
        vy: -28 - Math.random() * 26,
        kind: 'heart',
        color: color || '#ff77bb',
        size: 4 + Math.random() * 3,
        life: 0.9 + Math.random() * 0.4,
        maxLife: 1.3
      });
    }
  }

  function playSafeAudio(sfx) {
    if (KNG.Audio && typeof KNG.Audio.play === 'function') {
      try { KNG.Audio.play(sfx); } catch (_) {}
    }
  }

  // ==========================================================================
  // 3. QUẢN LÝ CHỈ SỐ TUYẾN TÍNH (25% -> 100%) & IMPRINT (+20% GỐC)
  // ==========================================================================
  function captureAdultBaseline(pet, spec) {
    const sp = getSpec(spec || pet);
    const curImpMult = 1 + 0.20 * (getImprintPct(pet) / 100);
    const curAwakeMult = pet.awakened ? 1.20 : 1.0;
    const rawFoodFallback = Math.max(100, Math.round((pet.adultMaxFood || pet.baseMaxFood || (pet.postTameBase && pet.postTameBase.food) || pet.maxFood || 100) / curImpMult));
    if (!pet._arkAdultBase) {
      // Nếu thú mới tạo đang ở dạng trưởng thành gốc, chụp làm baseline 100% (chưa tính imprint/awakened hiện tại)
      const rawHp = Math.max(25, Math.round((pet.adultMaxHp || pet.maxHp || sp.hp || 100) / (curImpMult * curAwakeMult)));
      const rawAtk = Math.max(4, Math.round((pet.atk || sp.atk || 12) / (curImpMult * curAwakeMult)));
      const rawWeight = Math.max(60, Math.round((pet.maxWeight || (140 + (sp.sizeTier || 2) * 140)) / curImpMult));
      const rawSpd = Math.max(50, Math.round((pet.spd || sp.spd || 100) / curImpMult));
      pet._arkAdultBase = {
        maxHp: rawHp,
        maxFood: rawFoodFallback,
        atk: rawAtk,
        maxWeight: rawWeight,
        spd: rawSpd
      };
    } else if (!pet._arkAdultBase.maxFood || pet._arkAdultBase.maxFood < 100) {
      pet._arkAdultBase.maxFood = rawFoodFallback;
    }
    return pet._arkAdultBase;
  }

  /**
   * Đồng bộ chỉ số thực tế của thú theo:
   * - maturation (trần maxHp/maxFood tuyến tính đúng theo % trưởng thành từ 5% -> 100% chuẩn ARK;
   *   atk/weight tăng mượt 25% -> 100%, riêng túi đồ Baby 0-10% chỉ 15% -> 25%)
   * - imprintPct (tăng tới +20% toàn bộ HP / Food / ATK / Weight / Speed gốc)
   * - Rider Imprint Buff (+30% ATK khi đúng chủ Imprint cưỡi lúc trưởng thành)
   */
  function syncPetStatsForMaturation(pet, spec, state) {
    if (!pet || pet.dead) return;
    const sp = getSpec(spec || pet);
    const base = captureAdultBaseline(pet, sp);
    const m = getMaturation(pet);
    const imp = getImprintPct(pet);
    const impMult = 1 + 0.20 * (imp / 100);

    // Điểm cộng thủ công (nếu đã dùng hệ thống cộng điểm ngoài ArkWeightStats)
    const matStatFactor = m >= 1.0 ? 1.0 : (0.25 + 0.75 * m);
    const weightFactor = m >= 1.0
      ? 1.0
      : (m < 0.10 ? lerp(0.15, 0.25, m / 0.10) : (0.25 + 0.75 * m));

    const awakeMult = pet.awakened ? 1.20 : 1.0;
    const adultFullHp = Math.max(20, Math.round(base.maxHp * impMult * awakeMult));
    const adultFullFood = Math.max(100, Math.round(base.maxFood * impMult));
    const matCapRatio = Math.max(0.05, Math.min(1.0, m));
    const curCapHp = m >= 1.0 ? adultFullHp : Math.max(10, Math.round(adultFullHp * matCapRatio));
    const curCapFood = m >= 1.0 ? adultFullFood : Math.max(10, Math.round(adultFullFood * matCapRatio));

    const baseAtkWithMat = Math.max(2, Math.round(base.atk * impMult * awakeMult * matStatFactor));
    const newMaxWeight = Math.max(18, Math.round(base.maxWeight * impMult * weightFactor));
    const speedFactor = getMaturationSpeedFactor(m);
    const newSpd = Math.max(38, Math.round(base.spd * impMult * speedFactor));

    // Áp dụng Rider Imprint Buff (+30% ATK khi đúng chủ Imprint cưỡi lúc trưởng thành)
    const riderBuff = getRiderImprintBuff(pet, state);
    const finalAtk = riderBuff.active ? Math.round(baseAtkWithMat * riderBuff.atkMult) : baseAtkWithMat;

    pet.adultMaxHp = adultFullHp;
    pet.adultMaxFood = adultFullFood;
    pet.maxHp = curCapHp;
    pet.maxFood = curCapFood;
    // Kẹp cứng theo trần hiện tại (KHÔNG tự bơm đầy khi trần tăng — thú ăn thêm & hồi dần chuẩn ARK)
    pet.hp = Math.min(pet.hp != null ? pet.hp : curCapHp, curCapHp);
    pet.food = Math.min(pet.food != null ? pet.food : curCapFood, curCapFood);

    pet.atk = finalAtk;
    pet._arkBaseAtkNoRider = baseAtkWithMat;
    pet._arkRiderBuffActive = riderBuff.active;
    pet.maxWeight = newMaxWeight;
    pet.spd = newSpd;
    pet.spdPct = Math.round(100 * impMult + ((pet.arkLevelUps && pet.arkLevelUps.spd) || 0) * 1.2);
    pet.imprintPct = imp;
    pet.imprinted = imp > 0;
    pet.isBaby = m < 1.0;
    pet.babyStage = getMaturationStage(m).id;
    pet.babyScale = getMaturationScale(m);
  }

  /**
   * Khởi tạo trạng thái thú con chuẩn ARK cho thú mới nở / mới sinh / mới nhận nuôi
   */
  function initBabyRecord(pet, spec, opts, state) {
    if (!pet || pet._arkMatInit) return pet;
    const sp = getSpec(spec || pet);
    const o = opts || {};

    // Legacy compatibility: thú đã nở & đã imprint ở save cũ không có maturation -> giữ trưởng thành
    if (pet.hatched && pet.imprinted && pet.maturation === undefined && !o.forceBaby && !pet.isBaby) {
      pet.maturation = 1.0;
      pet.isBaby = false;
      pet.imprintPct = pet.imprintPct != null ? pet.imprintPct : 100;
      pet.imprintOwner = pet.imprintOwner || getOwnerId(state);
      pet.babyStage = 'adult';
      pet.babyScale = 1.0;
      pet._arkMatInit = true;
      captureAdultBaseline(pet, sp);
      return pet;
    }

    const shouldBeBaby = !!(o.forceBaby || o.isBaby || pet.isBaby || pet.hatched || (typeof pet.maturation === 'number' && pet.maturation < 1.0));
    if (!shouldBeBaby) {
      pet._arkMatInit = true;
      return pet;
    }

    captureAdultBaseline(pet, sp);
    const matureSec = Math.max(60, Number(o.matureSec || pet.matureSec || getMatureSecForSpec(sp)));
    const startMat = typeof o.maturation === 'number'
      ? clamp(o.maturation, 0, 0.99)
      : (typeof pet.maturation === 'number' ? clamp(pet.maturation, 0, 1) : 0.0);

    pet.isBaby = startMat < 1.0;
    pet.hatched = true;
    pet.maturation = startMat;
    pet.matureSec = matureSec;
    pet.imprintPct = typeof pet.imprintPct === 'number' ? clamp(pet.imprintPct, 0, 100) : 0;
    pet.imprinted = pet.imprintPct > 0;
    pet.imprintOwner = pet.imprintOwner || getOwnerId(state);
    pet.careCount = pet.careCount || 0;
    pet.careRequest = pet.careRequest || null;
    pet.nextCareSec = typeof pet.nextCareSec === 'number' ? pet.nextCareSec : rollNextCareInterval(matureSec);
    pet.saddle = false; // Khóa tuyệt đối yên khi còn bé

    // Thái độ mặc định cho thú con là thụ động (tránh lao đầu đánh cảm tử)
    if (pet.isBaby && !pet._arkManualCombatOverride) {
      pet.combatStance = 'passive';
      pet.combatTarget = null;
      pet.moveMode = pet.moveMode || 'follow';
      pet.followDist = 'near';
    }

    pet._arkMatInit = true;
    syncPetStatsForMaturation(pet, sp, state);
    // Đặt máu ban đầu đầy theo trần sơ sinh (25%) và độ no 65% để người chơi sớm chăm sóc
    if (startMat < 0.05 && !o.preserveVitals) {
      pet.hp = pet.maxHp;
      const maxF = pet.maxFood || 100;
      pet.food = Math.round(maxF * 0.65);
    }
    return pet;
  }

  // ==========================================================================
  // 4. HỆ THỐNG CUDDLE / IMPRINTING (35-60s / ĐỢT)
  // ==========================================================================
  function rollNextCareInterval(matureSec) {
    if (matureSec <= 200) return Math.round(45 + Math.random() * 10);
    if (matureSec <= 340) return Math.round(60 + Math.random() * 15);
    return Math.round(80 + Math.random() * 20);
  }

  function computeImprintGainPerCare(pet) {
    const matureSec = pet.matureSec || getMatureSecForSpec(pet);
    if (matureSec <= 200) return 50;
    if (matureSec <= 340) return 34;
    return 25;
  }

  function rollCareRequest(pet, spec) {
    const sp = getSpec(spec || pet);
    const diet = getDietGroup(sp);
    const r = Math.random();
    if (r < 0.38) {
      return {
        type: 'cuddle',
        label: 'Muốn được Âu yếm',
        icon: '💗',
        createdAt: Date.now()
      };
    }
    if (r < 0.68) {
      return {
        type: 'walk',
        label: 'Muốn đi bộ cùng chủ',
        icon: '👣',
        distWalked: 0,
        targetDist: WALK_CARE_TARGET_PX,
        lastX: pet.x || 0,
        lastY: pet.y || 0,
        createdAt: Date.now()
      };
    }
    const pool = DIET_CRAVE_POOLS[diet] || DIET_CRAVE_POOLS.carnivore;
    const itemId = pool[Math.floor(Math.random() * pool.length)];
    return {
      type: 'food',
      itemId,
      label: `Thèm ăn: ${getItemName(itemId)}`,
      icon: getItemIcon(itemId),
      createdAt: Date.now()
    };
  }

  function completeImprintCare(pet, state, reasonLabel) {
    if (!pet || !isImmatureBaby(pet)) return false;
    const sp = getSpec(pet);
    const gain = computeImprintGainPerCare(pet);
    const prev = getImprintPct(pet);
    const next = clamp(prev + gain, 0, 100);
    const actualGain = next - prev;

    pet.imprintPct = next;
    pet.imprinted = next > 0;
    pet.imprintOwner = pet.imprintOwner || getOwnerId(state);
    pet.careCount = (pet.careCount || 0) + 1;
    pet.careRequest = null;
    pet.imprintHopT = 1.4;
    pet.nextCareSec = next >= 100 ? 9999 : rollNextCareInterval(pet.matureSec || getMatureSecForSpec(sp));

    syncPetStatsForMaturation(pet, sp, state);
    spawnWorldHearts(state, pet.x, pet.y, 7, '#ff6ec7');
    spawnWorldFloater(state, pet.x, pet.y - 42, `💖 Gắn kết +${actualGain}% (${next}%)!`, '#ff9de2');
    playSafeAudio('tame');

    showToast(
      `💖 ${pet.name}: ${reasonLabel || 'Hoàn tất chăm sóc'}! Gắn kết Imprint đạt ${next}% (+${Math.round(next * 0.2)}% chỉ số gốc)`,
      'good'
    );
    return true;
  }

  /**
   * Đút ăn trực tiếp cho thú con (từ túi của bé trước, sau đó từ túi người chơi)
   */
  function handFeedBaby(pet, state, preferredItemId) {
    if (!pet) return { ok: false, msg: 'Không tìm thấy thú!' };
    const s = state || _latestState;
    const sp = getSpec(pet);
    const diet = getDietGroup(sp);
    const allowed = DIET_FOOD_POOLS[diet] || DIET_FOOD_POOLS.carnivore;

    if (KNG.Taming && KNG.Taming.ensurePetInventory) {
      KNG.Taming.ensurePetInventory(pet, sp);
    }

    const pickFrom = (inv) => {
      if (!inv) return null;
      if (preferredItemId && !FORBIDDEN_FOODS.has(preferredItemId) && (inv[preferredItemId] || 0) > 0) {
        return preferredItemId;
      }
      return allowed.find(id => !FORBIDDEN_FOODS.has(id) && (inv[id] || 0) > 0) || null;
    };

    let sourceInv = null;
    let sourceLabel = '';
    let picked = pickFrom(pet.inv);
    if (picked) {
      sourceInv = pet.inv;
      sourceLabel = 'túi bé';
    } else if (s && s.inv) {
      picked = pickFrom(s.inv);
      if (picked) {
        sourceInv = s.inv;
        sourceLabel = 'túi chủ';
      }
    }

    if (!picked || !sourceInv) {
      const hintFood = getItemName(allowed[0]);
      return { ok: false, msg: `🍼 ${pet.name} cần thức ăn đúng hệ (${hintFood}) trong túi bé hoặc túi bạn!` };
    }

    const maxF = Math.max(1, pet.maxFood || 100);
    const curF = pet.food !== undefined ? pet.food : maxF;
    if (curF >= maxF - 1 && !preferredItemId) {
      return { ok: false, msg: `🍼 ${pet.name} đã no căng bụng (${Math.round(curF)}/${maxF})!` };
    }

    sourceInv[picked] -= 1;
    if (sourceInv[picked] <= 0) delete sourceInv[picked];

    const restore = getFoodRestoreValue(picked);
    pet.food = Math.min(maxF, curF + restore);
    pet.eatT = 0.65;
    pet.imprintHopT = 0.6;

    spawnWorldFloater(s, pet.x, pet.y - 34, `${getItemIcon(picked)} +${restore} No`, '#a5f59d');
    playSafeAudio('click');
    return {
      ok: true,
      itemId: picked,
      msg: `🍼 Đã đút ${getItemName(picked)} (${sourceLabel}) cho ${pet.name}!`
    };
  }

  /**
   * Hành động tổng hợp Chăm Sóc Con Non (gọi từ phím E, Radial Wheel, hoặc bảng Chi tiết thú)
   */
  function performBabyCareAction(pet, state) {
    const s = state || _latestState;
    if (!pet) return { ok: false, msg: 'Chưa chọn thú con!' };
    if (!isImmatureBaby(pet)) {
      return { ok: false, msg: `${pet.name} đã trưởng thành rồi!` };
    }
    if (pet.zoneId === null) {
      return { ok: false, msg: `❄ ${pet.name} đang đóng băng trong Cryopod — hãy thả ra trước khi chăm sóc!` };
    }

    const req = pet.careRequest;
    if (req) {
      if (req.type === 'cuddle') {
        completeImprintCare(pet, s, 'Đã âu yếm bé');
        return { ok: true, type: 'cuddle' };
      }
      if (req.type === 'food') {
        const wantId = req.itemId;
        const hasInPet = pet.inv && (pet.inv[wantId] || 0) > 0;
        const hasInPlayer = s && s.inv && (s.inv[wantId] || 0) > 0;
        if (!hasInPet && !hasInPlayer) {
          const needName = getItemName(wantId);
          showToast(`🍒 ${pet.name} đang thèm ${needName}! Hãy chuẩn bị ${needName} trong túi để đút cho bé.`, 'info');
          spawnWorldFloater(s, pet.x, pet.y - 38, `Thiếu ${needName}!`, '#ffd27d');
          return { ok: false, type: 'food_missing', itemId: wantId };
        }
        if (hasInPet) {
          pet.inv[wantId] -= 1;
          if (pet.inv[wantId] <= 0) delete pet.inv[wantId];
        } else {
          s.inv[wantId] -= 1;
          if (s.inv[wantId] <= 0) delete s.inv[wantId];
        }
        const maxF = Math.max(1, pet.maxFood || 100);
        pet.food = Math.min(maxF, (pet.food != null ? pet.food : maxF) + getFoodRestoreValue(wantId));
        pet.eatT = 0.7;
        completeImprintCare(pet, s, `Đã đút món thèm ${getItemName(wantId)}`);
        return { ok: true, type: 'food' };
      }
      if (req.type === 'walk') {
        // Bật chế độ đi theo chủ để bé đi bộ hoàn thành yêu cầu
        pet.moveMode = 'follow';
        pet.followDist = 'near';
        pet.resting = false;
        const pctW = Math.min(99, Math.round(((req.distWalked || 0) / Math.max(1, req.targetDist || WALK_CARE_TARGET_PX)) * 100));
        showToast(`👣 ${pet.name} đang muốn đi bộ cùng bạn (${pctW}%)! Hãy dắt bé đi dạo một đoạn.`, 'info');
        spawnWorldFloater(s, pet.x, pet.y - 38, `👣 Dắt bé đi bộ (${pctW}%)`, '#9ef4ff');
        return { ok: true, type: 'walk_started' };
      }
    }

    // Nếu chưa tới đợt Imprint -> ưu tiên Đút Ăn cho bé
    const fed = handFeedBaby(pet, s);
    showToast(fed.msg, fed.ok ? 'good' : 'info');
    return fed;
  }

  // ==========================================================================
  // 5. VÒNG LẶP CẬP NHẬT TOÀN BỘ THÚ CON (TAMED + WILD + CRYOPOD FREEZE)
  // ==========================================================================
  function tickTamedBaby(pet, state, dt) {
    const sp = getSpec(pet);
    if (!pet._arkMatInit) {
      initBabyRecord(pet, sp, null, state);
    }

    // 1. CRYOPOD FREEZE 100%: Đóng băng hoàn toàn đói, trưởng thành & hẹn giờ Imprint
    if (pet.zoneId === null) {
      if (pet._cryoFrozenFood === undefined) {
        pet._cryoFrozenFood = pet.food;
      } else if (pet.food !== undefined && pet.food < pet._cryoFrozenFood) {
        pet.food = pet._cryoFrozenFood;
      }
      return;
    } else if (pet._cryoFrozenFood !== undefined) {
      delete pet._cryoFrozenFood;
    }

    if (pet.hp <= 0 || pet.dead) return;

    // 2. Nếu đã trưởng thành -> chỉ duy trì Rider Imprint Buff đồng bộ khi cưỡi/xuống yên
    if (!isImmatureBaby(pet)) {
      if (pet._arkAdultBase || pet.imprintPct > 0) {
        const shouldBuff = isOwnerRider(pet, state);
        if (!!pet._arkRiderBuffActive !== shouldBuff) {
          syncPetStatsForMaturation(pet, sp, state);
        }
      }
      return;
    }

    // 3. Khóa an toàn khi còn chưa trưởng thành: tuyệt đối không cưỡi / không yên / không phối giống
    if (pet.saddle) pet.saddle = false;
    if (state.mounted && state.activePet && state.activePet.uid === pet.uid) {
      if (typeof KNG.dismountCreature === 'function') {
        KNG.dismountCreature();
      } else {
        state.mounted = false;
        state.flying = false;
      }
      showToast(`🍼 ${pet.name} còn chưa trưởng thành — không thể cưỡi!`, 'bad');
    }
    // Khóa đẻ trứng / phối giống khi chưa trưởng thành
    if (pet.unfertCd !== undefined && pet.unfertCd < 999) pet.unfertCd = 999;
    pet.breedCd = Math.max(pet.breedCd || 0, 30);

    // 4. Tiến trình lớn lên liên tục theo thời gian thực (0.0 -> 1.0)
    const wrLive = KNG.getWorldRates ? KNG.getWorldRates() : {};
    const matureRateLive = Math.max(0.5, Number(wrLive.matureSpeed || wrLive.breed) || 1.0);
    const tierLive = Number((sp && sp.sizeTier) || 1);
    const baseMatureSec = tierLive >= 3 ? 480 : (tierLive === 2 ? 300 : 180);
    const matureSec = Math.max(15, Math.round(baseMatureSec / matureRateLive));
    pet.matureSec = matureSec;
    const prevStage = getMaturationStage(pet.maturation);
    const nextMat = clamp((pet.maturation || 0) + dt / matureSec, 0, 1.0);
    pet.maturation = nextMat;
    const newStage = getMaturationStage(nextMat);

    // Thông báo khi chuyển giai đoạn (Sơ sinh -> Ấu niên -> Thiếu niên)
    if (prevStage.id !== newStage.id && newStage.id !== 'adult') {
      spawnWorldFloater(state, pet.x, pet.y - 44, `${newStage.icon} Lớn thành ${newStage.label}!`, newStage.color);
      showToast(`${newStage.icon} ${pet.name} đã bước sang giai đoạn ${newStage.label} (${Math.round(nextMat * 100)}%)!`, 'good');
      playSafeAudio('click');
    }

    // Hoàn tất 100% Trưởng thành!
    if (nextMat >= 1.0) {
      pet.maturation = 1.0;
      pet.isBaby = false;
      pet.careRequest = null;
      pet.babyStage = 'adult';
      pet.babyScale = 1.0;
      if (!pet._arkManualCombatOverride && pet.combatStance === 'passive') {
        pet.combatStance = 'neutral';
      }
      syncPetStatsForMaturation(pet, sp, state);

      spawnWorldHearts(state, pet.x, pet.y, 10, '#ffe066');
      spawnWorldFloater(state, pet.x, pet.y - 48, `👑 TRƯỞNG THÀNH 100%!`, '#7cffb2');
      playSafeAudio('hatch');
      const imp = getImprintPct(pet);
      showToast(
        `🎉 Chúc mừng! ${pet.name} đã Trưởng Thành 100% (Gắn kết ${imp}%) — mở khóa Yên cưỡi & Phối giống!`,
        'good'
      );
      return;
    }

    // Cập nhật chỉ số tuyến tính 25% -> 100% mượt theo maturation
    syncPetStatsForMaturation(pet, sp, state);

    // 5. Cập nhật hẹn giờ & yêu cầu chăm sóc Imprint (35-60s)
    if (pet.imprintHopT > 0) pet.imprintHopT = Math.max(0, pet.imprintHopT - dt);

    if (getImprintPct(pet) < 100) {
      if (!pet.careRequest) {
        pet.nextCareSec = (pet.nextCareSec !== undefined ? pet.nextCareSec : rollNextCareInterval(matureSec)) - dt;
        if (pet.nextCareSec <= 0) {
          pet.careRequest = rollCareRequest(pet, sp);
          pet.imprintHopT = 1.0;
          if (pet.zoneId === state.zoneId) {
            spawnWorldFloater(state, pet.x, pet.y - 42, `${pet.careRequest.icon} ${pet.careRequest.label}!`, '#ffb8df');
            showToast(`🍼 ${pet.name} cần chăm sóc: ${pet.careRequest.icon} ${pet.careRequest.label}!`, 'info');
          }
        }
      } else if (pet.careRequest.type === 'walk' && pet.zoneId === state.zoneId && state.player) {
        // Kiểm tra tiến độ đi bộ theo chủ
        const req = pet.careRequest;
        const distToOwner = Math.hypot((pet.x || 0) - state.player.x, (pet.y || 0) - state.player.y);
        const stepMoved = Math.hypot((pet.x || 0) - (req.lastX || pet.x || 0), (pet.y || 0) - (req.lastY || pet.y || 0));
        req.lastX = pet.x || 0;
        req.lastY = pet.y || 0;
        if (distToOwner <= 210 && stepMoved > 0.4 && stepMoved < 90) {
          req.distWalked = (req.distWalked || 0) + stepMoved;
          if (req.distWalked >= (req.targetDist || WALK_CARE_TARGET_PX)) {
            completeImprintCare(pet, state, 'Đã đi bộ cùng chủ');
          }
        }
      }
    }

    // 6. AI bảo vệ con non: đứng sau lưng chủ / tránh giao tranh cảm tử (trừ khi chủ ra lệnh đặc biệt)
    if (pet.zoneId === state.zoneId && state.player && !pet._arkManualCombatOverride) {
      if (pet.combatStance !== 'passive') {
        pet.combatStance = 'passive';
      }
      if (pet.combatTarget) {
        pet.combatTarget = null;
      }

      // Kiểm tra kẻ địch nguy hiểm gần con non -> chạy lùi về phía sau lưng chủ
      const ents = state.entities || [];
      let nearestThreat = null;
      let bestD = BABY_THREAT_FLEE_R;
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i];
        if (!e || e.dead || e.sleeping || e.isBaby) continue;
        const isHostile = e.provoked > 0 || e.combatTarget === pet || e.combatTarget === state.player || e.isElite || e.isBoss;
        if (!isHostile) continue;
        const d = Math.hypot((e.x || 0) - (pet.x || 0), (e.y || 0) - (pet.y || 0));
        if (d < bestD) {
          bestD = d;
          nearestThreat = e;
        }
      }

      if (nearestThreat) {
        const p = state.player;
        const awayAng = Math.atan2(p.y - nearestThreat.y, p.x - nearestThreat.x);
        const safeX = p.x + Math.cos(awayAng) * 58;
        const safeY = p.y + Math.sin(awayAng) * 48;
        const dx = safeX - pet.x;
        const dy = safeY - pet.y;
        const dd = Math.hypot(dx, dy);
        if (dd > 12) {
          const fleeSpd = Math.max(70, (pet.spd || 90) * 0.85) * dt;
          pet.x += (dx / dd) * Math.min(dd, fleeSpd);
          pet.y += (dy / dd) * Math.min(dd, fleeSpd);
          pet.moving = true;
          pet.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        }
      }
    }
  }

  /**
   * Hành vi cho thú con hoang dã (wild isBaby): đi lon ton bám theo thú mẹ / bầy cùng loài gần nhất
   */
  function tickWildBabies(state, dt) {
    const ents = state.entities;
    if (!Array.isArray(ents) || ents.length === 0) return;

    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || e.dead || !e.isBaby || e.sleeping || e.trapped > 0) continue;

      if (typeof e.maturation !== 'number') {
        e.maturation = 0.06 + (Math.abs(Math.sin(e.seed || i)) * 0.14);
      }
      e.babyScale = getMaturationScale(e.maturation);
      e.scale = e.babyScale;

      // Tìm thú mẹ hoặc trưởng thành cùng loài trong bán kính 520px
      let mother = null;
      let bestD = WILD_MOTHER_FOLLOW_R;
      for (let j = 0; j < ents.length; j++) {
        const o = ents[j];
        if (!o || o === e || o.dead || o.isBaby || o.creatureId !== e.creatureId) continue;
        const d = Math.hypot((o.x || 0) - (e.x || 0), (o.y || 0) - (e.y || 0));
        if (d < bestD) {
          bestD = d;
          mother = o;
        }
      }

      e._isOrphanWildBaby = !mother;

      if (mother && bestD > 56 && !(e.fleeTimer > 0)) {
        const dx = mother.x - e.x;
        const dy = mother.y - e.y;
        const spd = Math.max(48, ((e.spec && e.spec.spd) || 85) * 0.72) * dt;
        e.x += (dx / bestD) * Math.min(bestD - 44, spd);
        e.y += (dy / bestD) * Math.min(bestD - 44, spd);
        e.moving = true;
        e.faceX = dx < 0 ? -1 : 1;
        e.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      }
    }
  }

  function tickAllBabies(state) {
    if (!state) return;
    _latestState = state;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let dt = _lastTickNow > 0 ? (now - _lastTickNow) / 1000 : 0.016;
    _lastTickNow = now;
    dt = clamp(dt, 0, 0.12);

    // Tạm dừng tiến trình khi modal hệ thống đang pause game nặng (nếu có)
    if (state.paused) return;

    const pets = state.pets || [];
    for (let i = 0; i < pets.length; i++) {
      tickTamedBaby(pets[i], state, dt);
    }

    tickWildBabies(state, dt);

    // Cập nhật mượt thanh tiến trình Trưởng thành & Imprint trong bảng Chi tiết thú nếu đang mở
    _domSyncAccum += dt;
    if (_domSyncAccum >= 0.25) {
      _domSyncAccum = 0;
      syncLivePetDetailDOM();
    }
  }

  // ==========================================================================
  // 6. VẼ HIỂN THỊ TRỰC QUAN TRÊN THẾ GIỚI (0% shadowBlur)
  // ==========================================================================
  function drawPillText(ctx, x, y, text, bgColor, textColor, borderColor) {
    ctx.save();
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = Math.ceil(ctx.measureText(text).width);
    const pw = tw + 12;
    const ph = 15;
    const rx = Math.round(x - pw / 2);
    const ry = Math.round(y - ph / 2);

    ctx.fillStyle = bgColor || 'rgba(12, 16, 26, 0.84)';
    ctx.fillRect(rx, ry, pw, ph);
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, pw - 1, ph - 1);
    }
    ctx.fillStyle = '#090b10';
    ctx.fillText(text, Math.round(x) + 1, Math.round(y) + 1);
    ctx.fillStyle = textColor || '#ffffff';
    ctx.fillText(text, Math.round(x), Math.round(y));
    ctx.restore();
  }

  function renderWorldBabyOverlays(ctx, state, vw, vh) {
    if (!ctx || !state) return;
    const zoom = state.camZoom || 1.0;
    const camX = Math.round(state.camX || 0);
    const camY = Math.round(state.camY || 0);
    const halfW = (vw || ctx.canvas.width) / 2;
    const halfH = (vh || ctx.canvas.height) / 2;
    const t = state.time || (Date.now() * 0.001);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(halfW, halfH);
    if (zoom !== 1.0) ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // 1. Thú con thuần hóa trong zone hiện tại
    const pets = state.pets || [];
    for (let i = 0; i < pets.length; i++) {
      const pet = pets[i];
      if (!pet || pet.zoneId !== state.zoneId || pet.hp <= 0 || pet.dead) continue;
      if (state.mounted && state.activePet && state.activePet.uid === pet.uid) continue;
      if (!isImmatureBaby(pet)) continue;

      const sp = getSpec(pet);
      const sz = (sp.sizeTier || 2) >= 3 ? 62 : 50;
      const isFly = sp.habitat === 'air';
      const bob = isFly && !pet.resting ? Math.sin(t * 5 + pet.x * 0.02) * 6 - 24 : 0;
      const baseTopY = pet.y - sz * 0.76 + bob - 25;

      const matPct = Math.min(99, Math.floor(getMaturation(pet) * 100));
      const impPct = getImprintPct(pet);
      const st = getMaturationStage(pet.maturation);
      const badgeTxt = `${st.icon} [${st.label} ${matPct}% • Gắn kết ${impPct}%]`;

      drawPillText(ctx, pet.x, baseTopY, badgeTxt, 'rgba(18, 14, 30, 0.86)', st.color, 'rgba(255, 184, 223, 0.55)');

      let nextY = baseTopY - 17;

      // Cảnh báo đói cho thú con
      const maxF = Math.max(1, pet.maxFood || 100);
      const curF = pet.food !== undefined ? pet.food : maxF;
      if (curF < maxF * 0.35) {
        const hungryMsg = st.id === 'baby'
          ? '🍗 Đói! Đặt đồ ăn vào túi bé'
          : '🍗 Bé đang đói!';
        drawPillText(ctx, pet.x, nextY, hungryMsg, 'rgba(58, 16, 16, 0.88)', '#ff9e8a', '#ff5b5b');
        nextY -= 17;
      }

      // Biểu tượng đòi chăm sóc Cuddle / Walk / Food nổi bật
      if (pet.careRequest) {
        const pulse = Math.sin(t * 6.5) * 2.5;
        const req = pet.careRequest;
        let careTxt = '💗 Cần chăm sóc! [E]';
        if (req.type === 'cuddle') {
          careTxt = '💗 Muốn được Âu yếm [E]';
        } else if (req.type === 'walk') {
          const wp = Math.min(99, Math.round(((req.distWalked || 0) / Math.max(1, req.targetDist || WALK_CARE_TARGET_PX)) * 100));
          careTxt = `👣 Đi bộ cùng chủ (${wp}%)`;
        } else if (req.type === 'food') {
          careTxt = `${req.icon} Thèm: ${getItemName(req.itemId)} [E]`;
        }
        drawPillText(ctx, pet.x, nextY + pulse, careTxt, 'rgba(66, 14, 46, 0.92)', '#ffd6f0', '#ff6ec7');
      }
    }

    // 2. Nhãn nhận nuôi cho thú con hoang dã mồ côi
    const ents = state.entities || [];
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || e.dead || !e.isBaby || e.sleeping) continue;
      if (!e._isOrphanWildBaby) continue;
      const sz = (e.spec && e.spec.sizeTier >= 3) ? 62 : 46;
      const pulse = Math.sin(t * 5 + i) * 2;
      drawPillText(ctx, e.x, e.y - sz * 0.8 - 28 + pulse, '🍼 Mồ côi • [E] Nhận nuôi', 'rgba(18, 34, 44, 0.86)', '#9ef4ff', '#4dd8ff');
    }

    ctx.restore();
  }

  // ==========================================================================
  // 7. GIAO DIỆN CHI TIẾT THÚ (LIVE BARS) & RADIAL WHEEL
  // ==========================================================================
  function injectStylesOnce() {
    if (_stylesInjected || typeof document === 'undefined' || !document.head) return;
    _stylesInjected = true;
    const style = document.createElement('style');
    style.id = 'ark-baby-maturation-v187-css';
    style.textContent = `
      .ark-baby-panel {
        margin: 6px 0 8px 0;
        padding: 7px 8px;
        border: 1px solid rgba(255, 164, 218, 0.45);
        background: rgba(34, 18, 36, 0.72);
        border-radius: 6px;
        font-size: 11px;
      }
      .ark-baby-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 5px;
        font-weight: 700;
        color: #ffd6f0;
      }
      .ark-baby-bar-wrap {
        position: relative;
        height: 15px;
        background: rgba(10, 12, 20, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 4px;
        overflow: hidden;
        margin-bottom: 5px;
      }
      .ark-baby-bar-fill {
        height: 100%;
        transition: width 0.25s linear;
      }
      .ark-baby-bar-fill.mat { background: linear-gradient(90deg, #ff7eb9, #ffd166); }
      .ark-baby-bar-fill.imp { background: linear-gradient(90deg, #ff4d94, #ff99cc); }
      .ark-baby-bar-txt {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: 700;
        color: #fff;
        text-shadow: 1px 1px 0 #000;
        pointer-events: none;
      }
      .ark-baby-care-row {
        display: flex;
        gap: 6px;
        align-items: center;
        justify-content: space-between;
        margin-top: 4px;
      }
      .ark-baby-care-status {
        font-size: 10px;
        color: #ffe699;
        line-height: 1.3;
      }
      .ark-rider-buff-pill {
        margin: 4px 0 6px 0;
        padding: 4px 7px;
        border-radius: 5px;
        border: 1px solid rgba(255, 130, 200, 0.5);
        background: rgba(58, 18, 46, 0.72);
        color: #ffb8df;
        font-size: 10px;
        font-weight: 700;
        text-align: center;
      }
      .rad-btn.rad-care-active {
        border-color: #ff6ec7 !important;
        box-shadow: 0 0 0 2px rgba(255, 110, 199, 0.45) !important;
        background: rgba(88, 22, 62, 0.94) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function buildBabyPanelHtml(pet) {
    if (!pet) return '';
    const imp = getImprintPct(pet);
    const isBaby = isImmatureBaby(pet);

    if (!isBaby) {
      if (imp <= 0) return '';
      const bonus = Math.round(30 * (imp / 100));
      const statBonus = Math.round(20 * (imp / 100));
      return `<div class="ark-rider-buff-pill">💖 Gắn kết ${imp}% (+${statBonus}% Chỉ số gốc • Cưỡi: +${bonus}% ST / -${bonus}% ST nhận)</div>`;
    }

    const m = getMaturation(pet);
    const matPct = Math.min(99, Math.floor(m * 100));
    const st = getMaturationStage(m);
    const frozen = pet.zoneId === null;
    const req = pet.careRequest;

    let careDesc = '';
    if (frozen) {
      careDesc = '❄ Đang đóng băng trong Cryopod (100% an toàn)';
    } else if (req) {
      if (req.type === 'cuddle') careDesc = '💗 Bé muốn được Âu yếm ngay!';
      else if (req.type === 'walk') {
        const wp = Math.min(99, Math.round(((req.distWalked || 0) / Math.max(1, req.targetDist || WALK_CARE_TARGET_PX)) * 100));
        careDesc = `👣 Bé muốn đi bộ cùng chủ (${wp}%)`;
      } else if (req.type === 'food') {
        careDesc = `${req.icon} Bé thèm: <b>${getItemName(req.itemId)}</b>`;
      }
    } else if (imp >= 100) {
      careDesc = '✨ Đã đạt Gắn kết tối đa 100%!';
    } else {
      careDesc = `⏳ Đợt chăm sóc tiếp theo sau: <b>${formatSec(pet.nextCareSec || 0)}</b>`;
    }

    const btnLabel = req
      ? (req.type === 'cuddle' ? '💗 Âu yếm' : req.type === 'food' ? '🍒 Đút món thèm' : '👣 Dắt đi bộ')
      : '🍼 Đút ăn';

    return `<div class="ark-baby-panel" data-ark-baby-uid="${pet.uid}">
      <div class="ark-baby-head">
        <span>${st.icon} Giai đoạn: <b data-live-baby="stage">${st.label}</b></span>
        <span style="color:#9ef4ff">${frozen ? '❄ Cryopod' : (st.id === 'baby' ? 'Đói x2.2 • Ăn túi bé' : 'Đang lớn')}</span>
      </div>
      <div class="ark-baby-bar-wrap">
        <div class="ark-baby-bar-fill mat" data-live-fill="pet_maturation" style="width:${matPct}%"></div>
        <span class="ark-baby-bar-txt" data-live-stat="pet_maturation">🍼 Trưởng thành: ${matPct}%</span>
      </div>
      <div class="ark-baby-bar-wrap">
        <div class="ark-baby-bar-fill imp" data-live-fill="pet_imprint" style="width:${imp}%"></div>
        <span class="ark-baby-bar-txt" data-live-stat="pet_imprint">💗 Gắn kết Imprint: ${imp}%</span>
      </div>
      <div class="ark-baby-caps" style="font-size:9.5px;color:#dbeafe;margin:3px 0;line-height:1.35">
        <div data-live-baby="hp_cap">❤️ Máu: ${Math.round(pet.hp || 0)} / ${Math.round(pet.maxHp || 1)} (Trưởng thành: ${Math.round(pet.adultMaxHp || pet.maxHp || 1)} • ${Math.max(5, matPct)}%)</div>
        <div data-live-baby="food_cap">🍖 Thức ăn: ${Math.round(pet.food || 0)} / ${Math.round(pet.maxFood || 1)} (Trưởng thành: ${Math.round(pet.adultMaxFood || pet.maxFood || 1)} • ${Math.max(5, matPct)}%)</div>
      </div>
      <div class="ark-baby-care-row">
        <span class="ark-baby-care-status" data-live-baby="care">${careDesc}</span>
        <button type="button" class="pixel-btn ${req ? 'gold' : 'cyan'}" data-ark-baby-care="${pet.uid}" style="font-size:10px;padding:3px 7px;white-space:nowrap">${btnLabel}</button>
      </div>
    </div>`;
  }

  function syncLivePetDetailDOM() {
    if (typeof document === 'undefined') return;
    const panel = document.querySelector('.ark-baby-panel[data-ark-baby-uid]');
    if (!panel) return;
    const uid = panel.getAttribute('data-ark-baby-uid');
    const s = _latestState;
    const pet = (s && Array.isArray(s.pets) && s.pets.find(x => x.uid === uid)) || _activePetDetailRef;
    if (!pet) return;

    const m = getMaturation(pet);
    const matPct = m >= 1.0 ? 100 : Math.min(99, Math.floor(m * 100));
    const imp = getImprintPct(pet);
    const st = getMaturationStage(m);

    const fMat = panel.querySelector('[data-live-fill="pet_maturation"]');
    const tMat = panel.querySelector('[data-live-stat="pet_maturation"]');
    const fImp = panel.querySelector('[data-live-fill="pet_imprint"]');
    const tImp = panel.querySelector('[data-live-stat="pet_imprint"]');
    const tStg = panel.querySelector('[data-live-baby="stage"]');
    const tCare = panel.querySelector('[data-live-baby="care"]');
    const tHpCap = panel.querySelector('[data-live-baby="hp_cap"]');
    const tFdCap = panel.querySelector('[data-live-baby="food_cap"]');
    const btn = panel.querySelector('[data-ark-baby-care]');

    if (tHpCap) tHpCap.textContent = `❤️ Máu: ${Math.round(pet.hp || 0)} / ${Math.round(pet.maxHp || 1)} (Trưởng thành: ${Math.round(pet.adultMaxHp || pet.maxHp || 1)} • ${Math.max(5, matPct)}%)`;
    if (tFdCap) tFdCap.textContent = `🍖 Thức ăn: ${Math.round(pet.food || 0)} / ${Math.round(pet.maxFood || 1)} (Trưởng thành: ${Math.round(pet.adultMaxFood || pet.maxFood || 1)} • ${Math.max(5, matPct)}%)`;

    if (fMat) fMat.style.width = matPct + '%';
    if (tMat) tMat.textContent = `🍼 Trưởng thành: ${matPct}%`;
    if (fImp) fImp.style.width = imp + '%';
    if (tImp) tImp.textContent = `💗 Gắn kết Imprint: ${imp}%`;
    if (tStg) tStg.textContent = st.label;

    if (tCare) {
      if (pet.zoneId === null) {
        tCare.innerHTML = '❄ Đang đóng băng trong Cryopod (100% an toàn)';
      } else if (m >= 1.0) {
        tCare.innerHTML = '👑 Đã Trưởng Thành 100%! Mở khóa Yên & Phối giống.';
      } else if (pet.careRequest) {
        const req = pet.careRequest;
        if (req.type === 'cuddle') tCare.innerHTML = '💗 Bé muốn được Âu yếm ngay!';
        else if (req.type === 'walk') {
          const wp = Math.min(99, Math.round(((req.distWalked || 0) / Math.max(1, req.targetDist || WALK_CARE_TARGET_PX)) * 100));
          tCare.innerHTML = `👣 Bé muốn đi bộ cùng chủ (${wp}%)`;
        } else if (req.type === 'food') {
          tCare.innerHTML = `${req.icon} Bé thèm: <b>${getItemName(req.itemId)}</b>`;
        }
      } else if (imp >= 100) {
        tCare.innerHTML = '✨ Đã đạt Gắn kết tối đa 100%!';
      } else {
        tCare.innerHTML = `⏳ Đợt chăm sóc tiếp theo sau: <b>${formatSec(pet.nextCareSec || 0)}</b>`;
      }
    }

    if (btn && m < 1.0) {
      const req = pet.careRequest;
      btn.textContent = req
        ? (req.type === 'cuddle' ? '💗 Âu yếm' : req.type === 'food' ? '🍒 Đút món thèm' : '👣 Dắt đi bộ')
        : '🍼 Đút ăn';
      btn.classList.toggle('gold', !!req);
      btn.classList.toggle('cyan', !req);
    } else if (btn && m >= 1.0) {
      btn.disabled = true;
      btn.textContent = '👑 Trưởng thành';
    }
  }

  function injectRadialCareButton(pet) {
    if (typeof document === 'undefined' || !pet || !isImmatureBaby(pet)) return;
    const el = document.getElementById('radial-wheel');
    if (!el || el.classList.contains('hidden')) return;

    // Gỡ nút cũ nếu mở lại wheel
    const oldBtn = el.querySelector('[data-rad="ark_baby_care"]');
    if (oldBtn) oldBtn.remove();

    const btns = Array.from(el.querySelectorAll('.rad-btn'));
    const hasCare = !!pet.careRequest;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rad-btn' + (hasCare ? ' rad-care-active' : '');
    btn.setAttribute('data-rad', 'ark_baby_care');
    btn.title = 'Chăm sóc con non (Âu yếm / Đút ăn)';
    btn.innerHTML = `<span class="rad-ic">💗</span><span class="rad-lb">${hasCare ? 'Âu yếm!' : 'Chăm bé'}</span>`;
    btn.onclick = function (ev) {
      ev.stopPropagation();
      performBabyCareAction(pet, _latestState);
      el.classList.add('hidden');
      if (_latestState) _latestState.petWheelTarget = null;
    };

    // Chèn vào vòng tròn Radial Wheel và phân bố lại góc đều đẹp
    el.appendChild(btn);
    btns.splice(1, 0, btn);
    const r = 72;
    for (let i = 0; i < btns.length; i++) {
      const ang = -Math.PI / 2 + i * (Math.PI * 2 / btns.length);
      btns[i].style.left = Math.round(Math.cos(ang) * r) + 'px';
      btns[i].style.top = Math.round(Math.sin(ang) * r) + 'px';
    }

    // Bổ sung thông tin giai đoạn lên tiêu đề Radial Wheel
    const titleEl = el.querySelector('.rad-title');
    if (titleEl) {
      const mPct = Math.min(99, Math.floor(getMaturation(pet) * 100));
      const st = getMaturationStage(pet.maturation);
      titleEl.textContent = `${st.icon} ${pet.name} (${st.label} ${mPct}% • 💖${getImprintPct(pet)}%)`;
    }
  }

  // ==========================================================================
  // 8. CÁC ĐIỂM HOOK SẠCH VÀO HỆ THỐNG GỐC
  // ==========================================================================
  function hookCanSpeciesRide() {
    if (typeof KNG.canSpeciesRide === 'function' && !KNG.canSpeciesRide._arkBabyHooked) {
      const origCanRide = KNG.canSpeciesRide;
      const wrapped = function arkBabyCanSpeciesRide(spec, pet) {
        if (pet && isImmatureBaby(pet)) return false;
        return origCanRide.apply(this, arguments);
      };
      wrapped._arkBabyHooked = true;
      KNG.canSpeciesRide = wrapped;
    }
  }

  function hookTaming() {
    const T = KNG.Taming;
    if (!T || T._arkBabyV187Hooked) return;

    // 1. Cân đối matureSec 90s - 300s theo sizeTier
    if (typeof T.getBreedingTimers === 'function') {
      const origTimers = T.getBreedingTimers;
      T.getBreedingTimers = function patchedGetBreedingTimers(spec) {
        const res = origTimers.apply(this, arguments) || {};
        res.matureSec = getMatureSecForSpec(spec);
        return res;
      };
    }

    // 2. Khởi tạo baby nếu createPetRecord được gọi với opts.isBaby / opts.hatched
    if (typeof T.createPetRecord === 'function') {
      const origCreate = T.createPetRecord;
      T.createPetRecord = function patchedCreatePetRecord(spec, lv, element, effBonus, opts) {
        const rec = origCreate.apply(this, arguments);
        if (rec && opts && (opts.isBaby || opts.hatched || opts.wildAdopted)) {
          initBabyRecord(rec, spec, {
            forceBaby: true,
            maturation: typeof opts.maturation === 'number' ? opts.maturation : 0.0
          }, _latestState);
        }
        return rec;
      };
    }

    // 3. Cấm phối giống khi một trong hai con chưa trưởng thành
    if (typeof T.canBreedPair === 'function') {
      const origBreed = T.canBreedPair;
      T.canBreedPair = function patchedCanBreedPair(petA, petB) {
        if (isImmatureBaby(petA) || isImmatureBaby(petB)) return false;
        return origBreed.apply(this, arguments);
      };
    }

    // 4. Cấm gắn Yên khi chưa trưởng thành
    if (typeof T.equipSaddle === 'function') {
      const origEquip = T.equipSaddle;
      T.equipSaddle = function patchedEquipSaddle(pet, state) {
        if (pet && isImmatureBaby(pet)) {
          const pct = Math.min(99, Math.floor(getMaturation(pet) * 100));
          return { ok: false, msg: `🍼 ${pet.name} mới lớn ${pct}% — cần Trưởng thành 100% mới được gắn Yên cưỡi!` };
        }
        return origEquip.apply(this, arguments);
      };
    }

    // 5. Nâng cấp Taming.imprintPet thành hệ thống Cuddle/Imprint chuẩn ARK
    T.imprintPet = function patchedImprintPet(pet) {
      if (!pet) return false;
      if (isImmatureBaby(pet)) {
        const res = performBabyCareAction(pet, _latestState);
        return !!(res && res.ok);
      }
      return false;
    };

    // 6. Thu nhận thú con hoang dã do js/taming.js xử lý (mồ côi miễn phí / còn cha mẹ cho ăn từng nhịp).
    // Hệ thống lớn dần & Imprint vẫn tự kích hoạt qua patchedCreatePetRecord khi có opts.isBaby / opts.wildAdopted.

    // 7. Đồng bộ _arkAdultBase khi người chơi cộng điểm / tẩy điểm thú
    if (typeof T.allocatePetStat === 'function') {
      const origAlloc = T.allocatePetStat;
      T.allocatePetStat = function patchedAllocatePetStat(pet, stat, amount) {
        const wasBaby = isImmatureBaby(pet);
        const beforeHp = pet ? pet.maxHp : 0;
        const beforeFood = pet ? pet.maxFood : 0;
        const beforeAtk = pet ? pet.atk : 0;
        const beforeW = pet ? pet.maxWeight : 0;
        const beforeSpd = pet ? pet.spd : 0;
        const spent = origAlloc.apply(this, arguments);
        if (spent > 0 && pet && pet._arkAdultBase) {
          const m = getMaturation(pet);
          const capRatio = Math.max(0.05, Math.min(1.0, m));
          const f = m >= 1.0 ? 1.0 : (0.25 + 0.75 * m);
          const wf = m >= 1.0 ? 1.0 : (m < 0.10 ? lerp(0.15, 0.25, m / 0.10) : (0.25 + 0.75 * m));
          const impM = 1 + 0.20 * (getImprintPct(pet) / 100);
          if (stat === 'hp' && pet.maxHp > beforeHp) pet._arkAdultBase.maxHp += Math.round((pet.maxHp - beforeHp) / Math.max(0.05, capRatio * impM));
          if (stat === 'food' && pet.maxFood > beforeFood) pet._arkAdultBase.maxFood += Math.round((pet.maxFood - beforeFood) / Math.max(0.05, capRatio * impM));
          if (stat === 'atk' && pet.atk > beforeAtk) pet._arkAdultBase.atk += Math.round((pet.atk - beforeAtk) / Math.max(0.15, f * impM));
          if (stat === 'weight' && pet.maxWeight > beforeW) pet._arkAdultBase.maxWeight += Math.round((pet.maxWeight - beforeW) / Math.max(0.15, wf * impM));
          const sf = getMaturationSpeedFactor(m);
          if (stat === 'spd' && pet.spd > beforeSpd) pet._arkAdultBase.spd += Math.round((pet.spd - beforeSpd) / Math.max(0.15, sf * impM));
          if (wasBaby) syncPetStatsForMaturation(pet, null, _latestState);
        }
        return spent;
      };
    }

    if (typeof T.resetPetStats === 'function') {
      const origReset = T.resetPetStats;
      T.resetPetStats = function patchedResetPetStats(pet) {
        const res = origReset.apply(this, arguments);
        if (res && res.ok && pet) {
          delete pet._arkAdultBase;
          captureAdultBaseline(pet);
          syncPetStatsForMaturation(pet, null, _latestState);
        }
        return res;
      };
    }

    // 8. Khi chủ chủ động huýt còi tấn công mục tiêu -> đánh dấu lệnh đặc biệt cho bé
    if (typeof T.whistleAttackTarget === 'function') {
      const origWhistleAtk = T.whistleAttackTarget;
      T.whistleAttackTarget = function patchedWhistleAtk(pets, zoneId, px, py, target) {
        const cnt = origWhistleAtk.apply(this, arguments);
        (pets || []).forEach(pt => {
          if (pt && isImmatureBaby(pt) && pt.zoneId === zoneId && pt.combatTarget === target) {
            pt._arkManualCombatOverride = true;
          }
        });
        return cnt;
      };
    }

    T._arkBabyV187Hooked = true;
  }

  function hookArkWeightStats() {
    const W = KNG.ArkWeightStats;
    if (!W || W._arkBabyV187Hooked) return;

    if (typeof W.tickCreatureFoodAndAutoEat === 'function') {
      const origFoodTick = W.tickCreatureFoodAndAutoEat;
      W.tickCreatureFoodAndAutoEat = function patchedTickFood(creature, dt, opts) {
        if (!creature) return { ate: false, itemId: null, foodRestored: 0 };

        // Đóng băng 100% độ đói khi ở trong Cryopod
        if (creature.zoneId === null) {
          return { ate: false, itemId: null, foodRestored: 0 };
        }

        if (!isImmatureBaby(creature)) {
          return origFoodTick.apply(this, arguments);
        }

        const m = getMaturation(creature);
        const stage = getMaturationStage(m);
        const scaledDt = (Number(dt) || 0) * stage.hungerMult;

        // Sơ sinh (0-10%): CHỈ ăn thức ăn đặt trực tiếp trong túi của bé (pet.inv)
        if (stage.id === 'baby') {
          const babyOpts = Object.assign({}, opts || {}, { inv: creature.inv });
          return origFoodTick.call(this, creature, scaledDt, babyOpts);
        }

        // Ấu niên (10-50%) & Thiếu niên (50-99%): tự ăn ổn định trong kho của bé trước
        const res = origFoodTick.call(this, creature, scaledDt, opts);
        if (res && res.ate) return res;

        // Ấu niên trở lên: nếu túi bé trống và đang đói dưới 45% gần chủ/trại -> tự tìm thức ăn trong kho chủ (mô phỏng máng ăn)
        const s = _latestState;
        const maxF = Math.max(1, Number(creature.maxFood) || 100);
        const curF = creature.food !== undefined ? Number(creature.food) : maxF;
        if (s && s.inv && s.player && creature.zoneId === s.zoneId && curF < maxF * 0.45 && (creature.eatT || 0) <= 0) {
          const dist = Math.hypot((creature.x || 0) - s.player.x, (creature.y || 0) - s.player.y);
          if (dist <= 320 || s.zoneId === 'camp') {
            const troughRes = origFoodTick.call(this, creature, 0, Object.assign({}, opts || {}, { inv: s.inv }));
            if (troughRes && troughRes.ate) return troughRes;
          }
        }
        return res;
      };
    }

    W._arkBabyV187Hooked = true;
  }

  function hookArkBalance() {
    const B = KNG.ArkBalance;
    if (!B || B._arkBabyV187Hooked) return;

    if (typeof B.computeDamageTaken === 'function') {
      const origDmgTaken = B.computeDamageTaken;
      B.computeDamageTaken = function patchedComputeDamageTaken(rawDamage, totalArmor, opts) {
        const o = opts || {};
        // Nếu đang có cờ imprintRiderBonus từ game.js, điều chỉnh tỷ lệ giảm ST chuẩn theo imprintPct của activePet (tối đa 30%)
        if (o.imprintRiderBonus && _latestState && _latestState.mounted && _latestState.activePet) {
          const buff = getRiderImprintBuff(_latestState.activePet, _latestState);
          const cleanOpts = Object.assign({}, o, { imprintRiderBonus: false });
          const baseTaken = origDmgTaken.call(this, rawDamage, totalArmor, cleanOpts);
          return buff.active ? Math.max(1, Math.round(baseTaken * buff.dmgTakenMult)) : baseTaken;
        }
        return origDmgTaken.apply(this, arguments);
      };
    }

    B._arkBabyV187Hooked = true;
  }

  function hookModelEngine() {
    const ME = KNG.ModelEngine;
    if (!ME || ME._arkBabyV187Hooked) return;

    if (typeof ME.computeBodyTransform === 'function') {
      const origCompute = ME.computeBodyTransform;
      ME.computeBodyTransform = function patchedComputeBodyTransform(entity, opts) {
        const tf = origCompute.apply(this, arguments);
        if (!tf || !entity || !isImmatureBaby(entity)) return tf;

        const m = getMaturation(entity);
        const targetBabyScale = getMaturationScale(m);
        // creature_model_engine.js mặc định nhân 0.70 cho isBaby -> điều chỉnh tỷ lệ về đúng scale liên tục 0.38 -> 0.99
        const ratio = targetBabyScale / 0.70;

        // Sơ sinh (0-10%): đầu & thân hơi tròn mũm mĩm dễ thương (chibi nhẹ)
        const cuteWide = m < 0.10 ? 1.07 : (m < 0.50 ? 1.03 : 1.0);
        const cuteTall = m < 0.10 ? 1.04 : 1.0;

        tf.totalScale *= ratio;
        tf.drawW = Math.max(18, Math.round(tf.drawW * ratio * cuteWide));
        tf.drawH = Math.max(18, Math.round(tf.drawH * ratio * cuteTall));
        tf.isCuteForm = m < 0.50;
        if (tf.spineAnchor) {
          tf.spineAnchor.localX *= ratio;
          tf.spineAnchor.localY *= ratio;
        }
        return tf;
      };
    }

    if (typeof ME.getAnchor === 'function') {
      const origGetAnchor = ME.getAnchor;
      ME.getAnchor = function patchedGetAnchor(entity, spec, anchorName, dir) {
        const pt = origGetAnchor.apply(this, arguments);
        if (!pt || !entity || !isImmatureBaby(entity)) return pt;
        const ratio = getMaturationScale(getMaturation(entity)) / 0.70;
        const ex = entity.x || 0;
        const ey = entity.y || 0;
        return {
          x: ex + (pt.x - ex) * ratio,
          y: ey + (pt.y - ey) * ratio
        };
      };
    }

    ME._arkBabyV187Hooked = true;
  }

  function hookHudAndRadial() {
    // 1. Bảng Chi tiết thú (ArkHudOverhaul.renderArkPetLiveStatsHtml)
    const hud = KNG.ArkHudOverhaul || root.KNHD_ARK_OVERHAUL_V151;
    if (hud && typeof hud.renderArkPetLiveStatsHtml === 'function' && !hud._arkBabyV187Hooked) {
      const origStatsHtml = hud.renderArkPetLiveStatsHtml;
      hud.renderArkPetLiveStatsHtml = function patchedRenderPetStats(pet, spec, opts) {
        _activePetDetailRef = pet || null;
        const html = origStatsHtml.apply(this, arguments);
        if (!pet) return html;
        const extra = buildBabyPanelHtml(pet);
        if (!extra) return html;
        // Chèn ngay sau phần header đầu tiên của .ark-pet-live-stats
        const marker = '<div class="ark-stats-list">';
        const idx = html.indexOf(marker);
        if (idx !== -1) {
          return html.slice(0, idx) + extra + html.slice(idx);
        }
        return extra + html;
      };
      hud._arkBabyV187Hooked = true;
    }

    // 2. Radial Wheel (KNG.openRadialWheel & KNG.openCreatureRadialWheel)
    const wrapRadial = (fnName) => {
      const orig = KNG[fnName];
      if (typeof orig !== 'function' || orig._arkBabyV187Hooked) return;
      const wrapped = function patchedOpenRadialWheel(pet) {
        const res = orig.apply(this, arguments);
        if (pet && isImmatureBaby(pet)) {
          injectRadialCareButton(pet);
        }
        return res;
      };
      wrapped._arkBabyV187Hooked = true;
      KNG[fnName] = wrapped;
    };
    wrapRadial('openRadialWheel');
    wrapRadial('openCreatureRadialWheel');
  }

  function hookRenderLoop() {
    const R = KNG.Render;
    if (!R || typeof R.render !== 'function' || R._arkBabyV187Hooked) return;

    const origRender = R.render;
    R.render = function arkBabyWrappedRender(ctx, state, vw, vh) {
      if (state) {
        try {
          tickAllBabies(state);
        } catch (err) {
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[ArkBabyMaturationV187] Tick warning:', err);
          }
        }
      }

      const ret = origRender.apply(this, arguments);

      if (ctx && state) {
        try {
          renderWorldBabyOverlays(ctx, state, vw, vh);
        } catch (err) {
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[ArkBabyMaturationV187] Overlay warning:', err);
          }
        }
      }
      return ret;
    };

    R._arkBabyV187Hooked = true;
  }

  function bindGlobalInteractions() {
    if (typeof document === 'undefined' || document._arkBabyV187Bound) return;
    document._arkBabyV187Bound = true;

    // 1. Ủy quyền sự kiện click nút "Âu yếm / Đút ăn" trong bảng Chi tiết thú
    document.addEventListener('click', function (ev) {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-ark-baby-care]') : null;
      if (!btn) return;
      ev.preventDefault();
      ev.stopPropagation();
      const uid = btn.getAttribute('data-ark-baby-care');
      const s = _latestState;
      const pet = (s && Array.isArray(s.pets) && s.pets.find(x => x.uid === uid)) || _activePetDetailRef;
      if (pet) {
        performBabyCareAction(pet, s);
        syncLivePetDetailDOM();
      }
    });

    // 2. Phím [E] tương tác nhanh với thú con đang đòi chăm sóc (Cuddle / Food / Walk)
    root.addEventListener('keydown', function (ev) {
      if (!ev || ev.code !== 'KeyE' || ev.repeat) return;
      const tag = ev.target && ev.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Bỏ qua nếu đang mở modal
      const modal = document.getElementById('modal');
      if (modal && !modal.classList.contains('hidden')) return;

      const s = _latestState;
      if (!s || !s.player || !Array.isArray(s.pets)) return;

      let bestBaby = null;
      let bestDist = CARE_INTERACT_RADIUS;
      for (let i = 0; i < s.pets.length; i++) {
        const pt = s.pets[i];
        if (!pt || pt.zoneId !== s.zoneId || pt.hp <= 0 || !isImmatureBaby(pt) || !pt.careRequest) continue;
        const d = Math.hypot((pt.x || 0) - s.player.x, (pt.y || 0) - s.player.y);
        if (d < bestDist) {
          bestDist = d;
          bestBaby = pt;
        }
      }

      if (bestBaby) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        performBabyCareAction(bestBaby, s);
      }
    }, true);
  }

  // ==========================================================================
  // 9. TỰ ĐỘNG CÀI ĐẶT & PUBLIC API (window.KNG.ArkBabyMaturation)
  // ==========================================================================
  function installAll() {
    injectStylesOnce();
    hookCanSpeciesRide();
    hookTaming();
    hookArkWeightStats();
    hookArkBalance();
    hookModelEngine();
    hookHudAndRadial();
    hookRenderLoop();
    bindGlobalInteractions();
  }

  installAll();

  if (typeof root.addEventListener === 'function') {
    root.addEventListener('DOMContentLoaded', installAll, { once: true });
    root.addEventListener('load', installAll, { once: true });
  }

  KNG.ArkBabyMaturation = {
    _installed: true,
    version: VERSION,
    STAGES,
    installAll,
    isImmatureBaby,
    getMaturation,
    getMaturationStage,
    getMaturationScale,
    getImprintPct,
    getMatureSecForSpec,
    getRiderImprintBuff,
    initBabyRecord,
    syncPetStatsForMaturation,
    performBabyCareAction,
    handFeedBaby,
    tickAllBabies,
    renderWorldBabyOverlays,
    buildBabyPanelHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);
