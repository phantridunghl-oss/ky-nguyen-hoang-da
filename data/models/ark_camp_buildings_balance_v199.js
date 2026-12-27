// ============================================================================
// KỶ NGUYÊN HOANG DÃ — CÂN BẰNG TOÀN DIỆN 9 CÔNG TRÌNH DOANH TRẠI (Lv.1 → Lv.10)
// File: data/models/ark_camp_buildings_balance_v199.js
// Phiên bản: v1.9.9 (Độc lập 100%, không sửa js/game.js, không sửa KNG.Render.render)
// ============================================================================
(function (root) {
  'use strict';

  const KNG = root.KNG = root.KNG || {};
  const VERSION = '1.9.9';

  const BUILDING_IDS = [
    'tent',
    'workbench',
    'forge',
    'alchemy_table',
    'vault',
    'incubator',
    'bio_hatchery',
    'cryo_depot',
    'mecha_foundry',
    'beacon_tower'
  ];

  // Đặc sản nguyên liệu dự phòng theo bậc công trình (v2.5.0 đồng bộ với v194)
  const FALLBACK_SPECIALTY = {
    tent:          { early: 'hide',     mid: 'crystal',     late: 'element_crystal' },
    forge:         { early: 'flint',    mid: 'lava_stone',  late: 'obsidian' },
    workbench:     { early: 'fiber',    mid: 'charcoal',    late: 'chip' },
    alchemy_table: { early: 'berry',    mid: 'venom',       late: 'element_crystal' },
    incubator:     { early: 'thatch',   mid: 'resin',       late: 'amber' },
    vault:         { early: 'stone',    mid: 'limestone',   late: 'obsidian' },
    bio_hatchery:  { early: 'berry',    mid: 'resin',       late: 'black_pearl' },
    cryo_depot:    { early: 'hide',     mid: 'ice_crystal', late: 'energy_core' },
    mecha_foundry: { early: 'iron_ore', mid: 'tech_scrap',  late: 'energy_core' },
    beacon_tower:  { early: 'flint',    mid: 'granite',     late: 'element_crystal' }
  };

  // Trạng thái runtime nội bộ (không tạo vòng lặp rAF riêng)
  let _liveState = null;
  let _modalObserver = null;
  let _isPatchingModal = false;
  let _stylesInjected = false;
  let _wasInCamp = false;
  let _cryoTickAcc = 0;
  let _lastPlayerExp = null;
  let _mechaRepairReadyAt = 0;
  let _beaconTpReadyAt = 0;

  // ==========================================================================
  // 1. TIỆN ÍCH CƠ BẢN & AN TOÀN DỮ LIỆU
  // ==========================================================================
  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function round1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function round2(v) {
    return Math.round((Number(v) || 0) * 100) / 100;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getBuildingLevel(state, id) {
    if (!state || !state.campLevels || typeof state.campLevels !== 'object') return 1;
    const raw = state.campLevels[id];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1;
    return clamp(Math.floor(raw), 1, 10);
  }

  function ensureCampLevels(state) {
    if (!state) return null;
    if (!state.campLevels || typeof state.campLevels !== 'object') {
      state.campLevels = {};
    }
    for (let i = 0; i < BUILDING_IDS.length; i++) {
      const k = BUILDING_IDS[i];
      if (typeof state.campLevels[k] !== 'number' || !Number.isFinite(state.campLevels[k]) || state.campLevels[k] < 1) {
        state.campLevels[k] = 1;
      }
    }
    return state.campLevels;
  }

  function isGMState(state) {
    return !!(state && (state.isGM || state.isAdmin));
  }

  function showToast(msg, kind) {
    if (KNG.ArkInventoryUXv194 && typeof KNG.ArkInventoryUXv194.showToast === 'function') {
      KNG.ArkInventoryUXv194.showToast(msg, kind);
      return;
    }
    if (typeof root.toast === 'function') {
      try { root.toast(msg, kind); return; } catch (_) {}
    }
    if (typeof document === 'undefined') return;
    let host = document.getElementById('v199-toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v199-toast-host';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'v199-toast' + (kind === 'good' ? ' is-good' : kind === 'bad' ? ' is-bad' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 220);
    }, 2200);
  }

  function getItemMeta(itemId) {
    const map = KNG.ITEMS || {};
    return map[itemId] || { icon: '📦', name: itemId };
  }

  // ==========================================================================
  // 2. HÀM THUẦN TÍNH CHỈ SỐ 9 CÔNG TRÌNH (Lv.1 → Lv.10)
  // ==========================================================================
  function getBuildingStats(id, level) {
    const lv = clamp(Math.floor(Number(level) || 1), 1, 10);
    const t = (lv - 1) / 9; // 0 ở Lv.1 -> 1 ở Lv.10

    switch (id) {
      case 'tent': {
        const healPerSec = round1(5 + lv * 2.5);
        const wellRestedExpPct = Math.round(5 + t * 15);
        const wellRestedDurationSec = Math.round(120 + t * 240);
        return {
          id, lv,
          healPerSec,
          wellRestedExpPct,
          wellRestedMult: round2(1 + wellRestedExpPct / 100),
          wellRestedDurationSec,
          summary: `Hồi ${healPerSec} HP/STA/s (Chủ & Thú tại trại) • Nghỉ Ngơi +${wellRestedExpPct}% EXP (${wellRestedDurationSec}s)`
        };
      }

      case 'workbench': {
        const craftSpeedBonusPct = lv * 15;
        const craftSpeedMult = round2(1 + craftSpeedBonusPct / 100);
        const materialRefundPct = Math.min(20, lv * 2);
        return {
          id, lv,
          craftSpeedBonusPct,
          craftSpeedMult,
          materialRefundPct,
          summary: `Tốc độ chế +${craftSpeedBonusPct}% • Hoàn trả NL ${materialRefundPct}%`
        };
      }

      case 'forge': {
        const smeltSpeedBonusPct = (lv - 1) * 15;
        const enhanceBonusPct = lv * 2;
        const rareQualityBonusPct = lv * 3;
        return {
          id, lv,
          smeltSpeedBonusPct,
          enhanceBonusPct,
          rareQualityBonusPct,
          summary: `Tốc độ nung +${smeltSpeedBonusPct}% • Cường hóa +10..+15: +${enhanceBonusPct}% • Phẩm chất hiếm +${rareQualityBonusPct}%`
        };
      }

      case 'alchemy_table': {
        const craftSpeedBonusPct = lv * 15;
        const potionBonusPct = lv * 2;
        return {
          id, lv,
          craftSpeedBonusPct,
          potionBonusPct,
          summary: `Tốc độ pha thuốc/Kibble +${craftSpeedBonusPct}% • Hiệu lực giả kim +${potionBonusPct}%`
        };
      }

      case 'vault': {
        const capacity = 200 * lv;
        const preserveMult = round1(1 + lv * 0.9);
        return {
          id, lv,
          capacity,
          preserveMult,
          summary: `Sức chứa ${capacity.toLocaleString('vi-VN')} vật phẩm • Bảo quản x${preserveMult} lâu hỏng`
        };
      }

      case 'incubator': {
        const eggSlots = Math.min(5, 1 + Math.floor(lv / 2.2));
        const hatchTimeSec = Math.max(4, Math.round(18 - t * 14));
        return {
          id, lv,
          eggSlots,
          hatchTimeSec,
          summary: `Ấp đồng thời ${eggSlots} trứng • Thời gian ấp ${hatchTimeSec}s`
        };
      }

      case 'bio_hatchery': {
        const maturationSpeedBonusPct = lv * 12;
        const maturationMult = round2(1 + maturationSpeedBonusPct / 100);
        const imprintBonusPct = Math.round(15 + t * 20);
        const mutationChancePct = round1(2 + t * 13);
        return {
          id, lv,
          maturationSpeedBonusPct,
          maturationMult,
          imprintBonusPct,
          mutationChancePct,
          summary: `Trưởng thành +${maturationSpeedBonusPct}% • Imprint +${imprintBonusPct}% • Đột biến ${mutationChancePct}%`
        };
      }

      case 'cryo_depot': {
        const petCapacity = 10 + lv * 5;
        const passiveExpPerMin = 15 * lv;
        const passiveExpPer10s = round1(passiveExpPerMin / 6);
        const passiveHealPctPer10s = round1(4 + lv * 1.0);
        const cryopodDiscountPct = Math.min(40, Math.round(t * 40));
        const factor = 1 - cryopodDiscountPct / 100;
        const cryopodCost = {
          alloy: Math.max(1, Math.round(6 * factor)),
          ice_crystal: Math.max(1, Math.round(6 * factor)),
          crystal: Math.max(1, Math.round(4 * factor)),
          energy_core: 1
        };
        return {
          id, lv,
          petCapacity,
          passiveExpPerMin,
          passiveExpPer10s,
          passiveHealPctPer10s,
          cryopodDiscountPct,
          cryopodCost,
          summary: `Chứa ${petCapacity} thú • +${passiveExpPerMin} EXP/phút & hồi HP • Giảm giá Cryopod -${cryopodDiscountPct}%`
        };
      }

      case 'mecha_foundry': {
        const repairPct = Math.min(100, round1(40 + (lv - 1) * 6.7));
        const repairCooldownSec = Math.max(10, 48 - lv * 4);
        const mechaPassiveBuffPct = lv * 2;
        return {
          id, lv,
          repairPct,
          repairCooldownSec,
          mechaPassiveBuffPct,
          summary: `Sửa ${repairPct}% HP/STA (CD ${repairCooldownSec}s) • Mecha xuất chiến +${mechaPassiveBuffPct}% Giáp & Sát thương`
        };
      }

      case 'beacon_tower': {
        const radarMaxTargets = Math.min(15, 2 + lv);
        const radarMinLv = lv >= 8 ? 150 : (lv >= 5 ? 200 : 280);
        const teleportCooldownSec = Math.max(0, round1(30 - (lv - 1) * 3.4));
        return {
          id, lv,
          radarMaxTargets,
          radarMinLv,
          teleportCooldownSec,
          summary: `Radar ${radarMaxTargets} mục tiêu (Lv.${radarMinLv}+) • Dịch chuyển CD ${teleportCooldownSec}s`
        };
      }

      default:
        return { id, lv, summary: `Cấp ${lv}/10` };
    }
  }

  // ==========================================================================
  // 3. CHI PHÍ NÂNG CẤP ĐỒNG BỘ (KNG.WorldBalance + FALLBACK THEO BẬC)
  // ==========================================================================
  function getFallbackUpgradeCost(buildingId, targetLv) {
    const lv = clamp(Math.round(Number(targetLv) || 2), 2, 10);
    const sp = FALLBACK_SPECIALTY[buildingId] || { early: 'fiber', mid: 'crystal', late: 'element_crystal' };
    const cost = {};
    const add = (k, n) => {
      if (!k || n <= 0) return;
      cost[k] = (cost[k] || 0) + Math.round(n);
    };

    if (lv === 2) {
      add('wood', 25); add('stone', 20); add('fiber', 18); add(sp.early, 8);
    } else if (lv === 3) {
      add('wood', 40); add('stone', 35); add('hide', 18); add('iron_ingot', 10); add(sp.early, 14);
    } else if (lv === 4) {
      add('iron_ingot', 20); add('charcoal', 18); add('crystal', 12); add('wood', 35); add(sp.mid, 12);
    } else if (lv === 5) {
      add('iron_ingot', 28); add('alloy', 10); add('lava_stone', 14); add('charcoal', 22); if (buildingId === 'vault') add('cement', 6); add(sp.mid, 16);
    } else if (lv === 6) {
      add('iron_ingot', 36); add('alloy', 16); add('crystal', 18); add('oil', 15); add(sp.mid, 20);
    } else if (lv === 7) {
      add('alloy', 26); add('obsidian', 16); add('chip', 8); add('element_crystal', 10); add(sp.late, 14);
    } else if (lv === 8) {
      add('alloy', 38); add('obsidian', 24); add('chip', 14); add('energy_core', 4); add(sp.late, 20);
    } else if (lv === 9) {
      add('alloy', 52); add('obsidian', 32); add('energy_core', 7); add('element_crystal', 22); add('boss_tribute', 2); add(sp.late, 25);
    } else {
      add('alloy', 70); add('obsidian', 42); add('energy_core', 10); add('element_crystal', 35); add('black_pearl', 12); add('boss_tribute', 3); add(sp.late, 32);
    }
    return cost;
  }

  function getUpgradeCost(buildingId, targetLv) {
    const lv = clamp(Math.round(Number(targetLv) || 2), 2, 10);
    if (KNG.WorldBalance && typeof KNG.WorldBalance.getCampUpgradeCost === 'function') {
      try {
        const res = KNG.WorldBalance.getCampUpgradeCost(buildingId, lv);
        if (res && typeof res === 'object' && Object.keys(res).length > 0) return res;
      } catch (_) {}
    }
    if (typeof KNG.getCampUpgradeCost === 'function') {
      try {
        const res = KNG.getCampUpgradeCost(buildingId, lv);
        if (res && typeof res === 'object' && Object.keys(res).length > 0) return res;
      } catch (_) {}
    }
    return getFallbackUpgradeCost(buildingId, lv);
  }

  // ==========================================================================
  // 4. ĐỒNG BỘ MÔ TẢ & METADATA TRÊN KNG.CAMP_BUILDINGS
  // ==========================================================================
  const UPDATED_DESCS = {
    tent: 'Hồi HP/STA cho chủ & toàn bộ thú tại Doanh Trại (7.5→30/s) + buff Nghỉ Ngơi (+5%→+20% EXP khi ra trận).',
    workbench: 'Tăng tốc chế tạo thủ công (+15%/cấp) & hoàn trả nguyên liệu thừa (2%→20%).',
    forge: 'Tăng tốc nung quặng/hợp kim (+15%/cấp), thưởng tỉ lệ cường hóa +10..+15 (+2%/cấp) & phẩm chất hiếm (+3%/cấp).',
    alchemy_table: 'Tăng tốc pha thuốc, thuốc mê & Kibble (+15%/cấp) và hiệu lực giả kim (+2%/cấp).',
    vault: 'Mở rộng sức chứa thực tế (200→2.000 vật phẩm) & bảo quản đồ ăn/trứng lâu hỏng tới 10x.',
    incubator: 'Ấp đồng thời 1→5 trứng & rút ngắn thời gian ấp (18s→4s).',
    bio_hatchery: 'Tăng tốc trưởng thành thú non (+12%/cấp), thưởng Imprint (+15%→+35%) & đột biến chỉ số (2%→15%).',
    cryo_depot: 'Chứa 15→60 thú; thú trong Cryo tự hồi HP & nhận 15→150 EXP/phút; giảm giá chế Cryopod tới -40%.',
    mecha_foundry: 'Sửa Thú Cơ Khí 40%→100% HP/STA (CD 44s→10s) & buff thụ động +2%/cấp Giáp & Sát thương khi xuất chiến.',
    beacon_tower: 'Radar quét 3→12 mục tiêu (ngưỡng Lv.280→150, kèm khoảng cách m) & dịch chuyển CD 30s→0s.'
  };

  function syncCampBuildingsMeta() {
    if (!Array.isArray(KNG.CAMP_BUILDINGS)) return 0;
    let patched = 0;
    for (let i = 0; i < KNG.CAMP_BUILDINGS.length; i++) {
      const b = KNG.CAMP_BUILDINGS[i];
      if (!b || !b.id) continue;
      if (UPDATED_DESCS[b.id]) b.desc = UPDATED_DESCS[b.id];
      b.maxLv = 10;
      b.getStats = function (lv) { return getBuildingStats(b.id, lv); };
      b.upgradeCosts = b.upgradeCosts || {};
      for (let lv = 2; lv <= 10; lv++) {
        b.upgradeCosts[lv] = getUpgradeCost(b.id, lv);
      }
      patched++;
    }
    return patched;
  }

  // ==========================================================================
  // 5. HIỆU ỨNG THỤ ĐỘNG NHẸ TRONG GAME TICK (KHÔNG TẠO rAF RIÊNG)
  // ==========================================================================
  function applyMechaPassiveBuffs(state) {
    if (!state || !Array.isArray(state.pets) || state.pets.length === 0) return;
    const lv = getBuildingLevel(state, 'mecha_foundry');
    const st = getBuildingStats('mecha_foundry', lv);
    const mult = 1 + st.mechaPassiveBuffPct / 100;

    for (let i = 0; i < state.pets.length; i++) {
      const pt = state.pets[i];
      if (!pt || !pt.mecha) continue;
      const deployed = !!pt.zoneId;
      if (deployed) {
        if (pt._v199MechaBuffLv !== lv) {
          // Ghi nhớ chỉ số gốc trước khi cộng buff (tránh cộng dồn lặp lại)
          if (typeof pt._v199MechaBaseAtk !== 'number' && typeof pt.atk === 'number') {
            pt._v199MechaBaseAtk = pt.atk;
          }
          if (typeof pt._v199MechaBaseDef !== 'number' && typeof pt.def === 'number') {
            pt._v199MechaBaseDef = pt.def;
          }
          if (typeof pt._v199MechaBaseArmor !== 'number' && typeof pt.armor === 'number') {
            pt._v199MechaBaseArmor = pt.armor;
          }
          if (typeof pt._v199MechaBaseAtk === 'number') pt.atk = Math.round(pt._v199MechaBaseAtk * mult);
          if (typeof pt._v199MechaBaseDef === 'number') pt.def = Math.round(pt._v199MechaBaseDef * mult);
          if (typeof pt._v199MechaBaseArmor === 'number') pt.armor = Math.round(pt._v199MechaBaseArmor * mult);
          pt._v199MechaBuffLv = lv;
          pt.mechaFoundryBuffPct = st.mechaPassiveBuffPct;
        }
      } else if (pt._v199MechaBuffLv) {
        if (typeof pt._v199MechaBaseAtk === 'number') pt.atk = pt._v199MechaBaseAtk;
        if (typeof pt._v199MechaBaseDef === 'number') pt.def = pt._v199MechaBaseDef;
        if (typeof pt._v199MechaBaseArmor === 'number') pt.armor = pt._v199MechaBaseArmor;
        pt._v199MechaBuffLv = 0;
        pt.mechaFoundryBuffPct = 0;
      }
    }
  }

  function stepCampPassives(dt, state) {
    if (!state || !state.player) return;
    const safeDt = clamp(dt, 0, 0.5);
    if (safeDt <= 0) return;

    const p = state.player;
    const inCamp = state.zoneId === 'camp';

    // 1. Lều Chỉ Huy (tent): hồi HP/STA cho người chơi & toàn bộ thú tại Doanh Trại + cấp buff wellRested khi rời trại
    const tentLv = getBuildingLevel(state, 'tent');
    const tentStats = getBuildingStats('tent', tentLv);
    if (inCamp) {
      const healMult = (p.statusEffects && p.statusEffects.poison) ? 0.7 : 1.0;
      // Bù thêm phần chênh lệch so với công thức cũ (4 + lv*2) để tổng đạt đúng (5 + lv*2.5)/s
      const extraHpRate = Math.max(0, tentStats.healPerSec - (4 + tentLv * 2));
      const extraStaRate = Math.max(0, tentStats.healPerSec - (6 + tentLv * 2));
      if (typeof p.hp === 'number' && typeof p.maxHp === 'number' && extraHpRate > 0) {
        p.hp = Math.min(p.maxHp, p.hp + extraHpRate * healMult * safeDt);
      }
      if (typeof p.sta === 'number' && typeof p.maxSta === 'number' && extraStaRate > 0) {
        p.sta = Math.min(p.maxSta, p.sta + extraStaRate * safeDt);
      }
      // Hồi HP/STA cho toàn bộ thú đang ở Doanh Trại
      if (Array.isArray(state.pets)) {
        for (let i = 0; i < state.pets.length; i++) {
          const pt = state.pets[i];
          if (!pt || pt.dead || pt.zoneId !== 'camp') continue;
          if (typeof pt.hp === 'number' && typeof pt.maxHp === 'number' && pt.hp < pt.maxHp) {
            pt.hp = Math.min(pt.maxHp, pt.hp + tentStats.healPerSec * safeDt);
          }
          const maxSta = typeof pt.maxSta === 'number' ? pt.maxSta : 200;
          if (typeof pt.sta === 'number' && pt.sta < maxSta) {
            pt.sta = Math.min(maxSta, pt.sta + tentStats.healPerSec * safeDt);
          }
        }
      }
    } else if (_wasInCamp) {
      // Vừa rời Doanh Trại -> cấp buff Nghỉ Ngơi (wellRested)
      const expiresAt = Date.now() + tentStats.wellRestedDurationSec * 1000;
      p.wellRested = {
        bonusPct: tentStats.wellRestedExpPct,
        mult: tentStats.wellRestedMult,
        durationSec: tentStats.wellRestedDurationSec,
        expiresAt,
        tentLv
      };
      showToast(`⛺ Nghỉ Ngơi Khỏe Khoắn: +${tentStats.wellRestedExpPct}% EXP trong ${tentStats.wellRestedDurationSec}s!`, 'good');
    }
    _wasInCamp = inCamp;

    // Áp dụng thưởng EXP từ buff wellRested khi người chơi nhận EXP mới
    if (typeof p.exp === 'number') {
      if (p.wellRested && Date.now() < p.wellRested.expiresAt) {
        if (_lastPlayerExp !== null && p.exp > _lastPlayerExp) {
          const gained = p.exp - _lastPlayerExp;
          const bonus = Math.floor(gained * (p.wellRested.bonusPct / 100));
          if (bonus > 0) p.exp += bonus;
        }
      } else if (p.wellRested && Date.now() >= p.wellRested.expiresAt) {
        p.wellRested = null;
      }
      _lastPlayerExp = p.exp;
    }

    // 2. Kho Đông Lạnh Cryo (cryo_depot): mỗi 10s hồi HP & cộng EXP thụ động cho thú trong Cryo (!pt.zoneId)
    _cryoTickAcc += safeDt;
    if (_cryoTickAcc >= 10) {
      const steps = Math.floor(_cryoTickAcc / 10);
      _cryoTickAcc -= steps * 10;
      if (Array.isArray(state.pets) && state.pets.length > 0) {
        const cryoLv = getBuildingLevel(state, 'cryo_depot');
        const cryoStats = getBuildingStats('cryo_depot', cryoLv);
        const expAdd = cryoStats.passiveExpPer10s * steps;
        const healRatio = (cryoStats.passiveHealPctPer10s / 100) * steps;

        for (let i = 0; i < state.pets.length; i++) {
          const pt = state.pets[i];
          if (!pt || pt.dead || pt.zoneId) continue; // Chỉ thú đang trong Cryo (!pt.zoneId)
          if (typeof pt.maxHp === 'number' && pt.maxHp > 0) {
            pt.hp = Math.min(pt.maxHp, (pt.hp || 0) + Math.max(5, pt.maxHp * healRatio));
          }
          const maxSta = typeof pt.maxSta === 'number' ? pt.maxSta : 200;
          pt.sta = Math.min(maxSta, (pt.sta || 0) + Math.max(10, maxSta * healRatio));
          if (typeof pt.exp === 'number') {
            pt.exp = round1(pt.exp + expAdd);
          } else {
            pt.exp = expAdd;
          }
        }
      }
    }

    // 3. Xưởng Lõi Cơ Khí (mecha_foundry): buff thụ động +2%/cấp Giáp & Sát thương cho Thú Cơ Khí xuất chiến
    applyMechaPassiveBuffs(state);
  }

  function hookStateSniffers() {
    // Bắt (dt, state) qua KNG.PixelFxVFX.update (chạy cùng nhịp step() của game, 0 rAF riêng)
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    if (pfx && typeof pfx.update === 'function' && !pfx._v199CampHooked) {
      const origUpdate = pfx.update;
      pfx.update = function v199CampTick(dt, state) {
        if (state) {
          _liveState = state;
          try { stepCampPassives(dt, state); } catch (_) {}
        }
        return origUpdate.apply(this, arguments);
      };
      pfx._v199CampHooked = true;
    }

    // Fallback bắt state qua ArkHudOverhaul nếu mở modal trước khi VFX tick
    const HUD = KNG.ArkHudOverhaul;
    if (HUD && typeof HUD.renderArkLeftPane === 'function' && !HUD._v199CampHooked) {
      const origLeft = HUD.renderArkLeftPane;
      HUD.renderArkLeftPane = function v199SniffLeft(opts) {
        if (opts && opts.state) _liveState = opts.state;
        return origLeft.apply(this, arguments);
      };
      HUD._v199CampHooked = true;
    }
  }

  // ==========================================================================
  // 6. HIỂN THỊ & ĐỒNG BỘ TRONG MODAL CÔNG TRÌNH (MutationObserver NHẸ)
  // ==========================================================================
  function getMechaRepairRemainingSec(state) {
    if (isGMState(state)) return 0;
    const rem = (_mechaRepairReadyAt - Date.now()) / 1000;
    return rem > 0 ? Math.ceil(rem) : 0;
  }

  function getBeaconTeleportRemainingSec(state) {
    if (isGMState(state)) return 0;
    const rem = (_beaconTpReadyAt - Date.now()) / 1000;
    return rem > 0 ? Math.ceil(rem) : 0;
  }

  function getWellRestedStatus(state) {
    const wr = state && state.player && state.player.wellRested;
    if (!wr || Date.now() >= wr.expiresAt) return null;
    return {
      bonusPct: wr.bonusPct,
      mult: wr.mult,
      remainingSec: Math.max(0, Math.ceil((wr.expiresAt - Date.now()) / 1000))
    };
  }

  function formatBuildingComparison(id, lv) {
    const curLv = clamp(Math.floor(Number(lv) || 1), 1, 10);
    const cur = getBuildingStats(id, curLv);
    if (curLv >= 10) {
      return `<div class="v199-stat-box is-max"><div class="v199-stat-cur"><b>Lv.10 (Tối đa):</b> ${escHtml(cur.summary)}</div></div>`;
    }
    const nxt = getBuildingStats(id, curLv + 1);
    return `<div class="v199-stat-box">
      <div class="v199-stat-cur"><b>Hiện tại (Lv.${curLv}):</b> ${escHtml(cur.summary)}</div>
      <div class="v199-stat-nxt"><b>Lên Lv.${curLv + 1}:</b> ${escHtml(nxt.summary)}</div>
    </div>`;
  }

  // --- 6A. Modal Nâng Cấp Doanh Trại (`camp`) ---
  function enhanceCampModal(body, titleEl, state) {
    const inv = (state && state.inv) || {};
    const buildings = Array.isArray(KNG.CAMP_BUILDINGS) ? KNG.CAMP_BUILDINGS : [];
    const cards = body.querySelectorAll('.grid-cards .card');
    if (!cards.length || !buildings.length) return;

    cards.forEach((card, idx) => {
      const btn = card.querySelector('[data-upcb]');
      const id = (btn && btn.dataset.upcb) || (buildings[idx] && buildings[idx].id);
      if (!id) return;
      const cb = buildings.find(b => b.id === id) || buildings[idx];
      if (!cb) return;

      const lv = getBuildingLevel(state, id);
      const maxLv = cb.maxLv || 10;
      const maxed = lv >= maxLv;

      // Chèn bảng so sánh chỉ số Hiện tại -> Cấp tiếp theo
      const subEl = card.querySelector('.card-sub');
      if (subEl && !card.querySelector('.v199-stat-box')) {
        subEl.insertAdjacentHTML('afterend', formatBuildingComparison(id, lv));
      }

      if (maxed || !btn) return;

      const cost = getUpgradeCost(id, lv + 1);
      const entries = Object.entries(cost).filter(([, v]) => v > 0);
      const canAfford = entries.every(([k, v]) => (inv[k] || 0) >= v);
      const costHtml = entries.map(([k, v]) => {
        const meta = getItemMeta(k);
        const have = inv[k] || 0;
        const ok = have >= v;
        const icHtml = (typeof KNG.getItemIconHTML === 'function' && KNG.getItemIconHTML(k, { px: 14 })) || (meta.icon || '📦');
        return `<span class="v199-cost-pill ${ok ? 'is-ok' : 'is-lack'}" data-item-tip="${escHtml(k)}" title="${escHtml(meta.name)} — chạm để xem nguồn kiếm">${icHtml}${v}<small>(${have})</small></span>`;
      }).join(' ');

      // Thay dòng chi phí cũ ngay trước nút nâng cấp
      const prevEl = btn.previousElementSibling;
      if (prevEl && prevEl.tagName === 'DIV' && !prevEl.classList.contains('v199-stat-box') && !prevEl.classList.contains('card-sub')) {
        prevEl.className = 'v199-cost-row';
        prevEl.innerHTML = costHtml;
      } else {
        const row = document.createElement('div');
        row.className = 'v199-cost-row';
        row.innerHTML = costHtml;
        btn.parentNode.insertBefore(row, btn);
      }

      btn.disabled = !canAfford;
      btn.classList.toggle('gold', canAfford);
      btn.textContent = `Nâng lên Lv.${lv + 1}`;

      // Ghi đè handler nâng cấp dùng đúng chi phí KNG.WorldBalance.getCampUpgradeCost
      btn.onclick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!state) return;
        const curLv = getBuildingLevel(state, id);
        if (curLv >= maxLv) return;
        const reqCost = getUpgradeCost(id, curLv + 1);
        const reqEntries = Object.entries(reqCost).filter(([, v]) => v > 0);
        const hasAll = reqEntries.every(([k, v]) => (state.inv[k] || 0) >= v);
        if (!hasAll) {
          showToast('Thiếu nguyên liệu nâng cấp công trình!', 'bad');
          return;
        }
        reqEntries.forEach(([k, v]) => { state.inv[k] = Math.max(0, (state.inv[k] || 0) - v); });
        ensureCampLevels(state);
        state.campLevels[id] = curLv + 1;
        applyMechaPassiveBuffs(state);
        showToast(`🎉 Đã nâng ${cb.name} lên Lv.${curLv + 1}!`, 'good');
        if (typeof root.saveGame === 'function') {
          try { root.saveGame(true); } catch (_) {}
        }
        // Cập nhật lại trực tiếp DOM modal camp ngay lập tức (không phụ thuộc biến nội bộ game.js)
        const badge = card.querySelector('.badge.gold');
        if (badge) badge.textContent = `Lv.${curLv + 1}/${maxLv}`;
        const oldBox = card.querySelector('.v199-stat-box');
        if (oldBox) oldBox.outerHTML = formatBuildingComparison(id, curLv + 1);
        if (curLv + 1 >= maxLv) {
          card.classList.add('active');
          const cRow = card.querySelector('.v199-cost-row');
          if (cRow) cRow.remove();
          btn.outerHTML = '<span class="badge green">TỐI ĐA</span>';
        } else {
          // Làm mới toàn bộ chi phí/trạng thái đủ nguyên liệu của các thẻ
          enhanceCampModal(body, titleEl, state);
        }
      };
    });
  }

  // --- 6B. Modal Xưởng Lõi Cơ Khí (`mecha_foundry`) ---
  function enhanceMechaFoundryModal(body, titleEl, state) {
    const lv = getBuildingLevel(state, 'mecha_foundry');
    const st = getBuildingStats('mecha_foundry', lv);
    const mechaPets = (state && Array.isArray(state.pets)) ? state.pets.filter(pt => pt && pt.mecha) : [];
    const gm = isGMState(state);
    const remCd = getMechaRepairRemainingSec(state);

    const pEl = body.querySelector('p');
    if (pEl) {
      pEl.innerHTML =
        `Hiệu suất sửa Thú Cơ Khí: <b style="color:var(--cyan)">+${st.repairPct}% HP/STA</b> ` +
        `• Hồi chiêu: <b>${gm ? '0s (GM)' : st.repairCooldownSec + 's'}</b> ` +
        `• Buff xuất chiến: <b style="color:var(--green)">+${st.mechaPassiveBuffPct}% Giáp &amp; Sát thương</b>`;
    }

    const repairBtn = body.querySelector('#mf-repair');
    if (repairBtn) {
      const updateBtnLabel = () => {
        const left = getMechaRepairRemainingSec(state);
        if (left > 0) {
          repairBtn.disabled = true;
          repairBtn.textContent = `⏳ Sửa Chữa (${left}s) • ${mechaPets.length} Mecha`;
        } else {
          repairBtn.disabled = false;
          repairBtn.textContent = `🔧 Sửa +${st.repairPct}% HP/STA (${mechaPets.length} Thú Cơ Khí)`;
        }
      };
      updateBtnLabel();

      repairBtn.onclick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const left = getMechaRepairRemainingSec(state);
        if (left > 0) {
          showToast(`⏳ Xưởng Lõi đang nạp năng lượng, chờ ${left}s!`, 'bad');
          updateBtnLabel();
          return;
        }
        if (!mechaPets.length) {
          showToast('Chưa có Thú Cơ Khí nào để sửa chữa.', 'info');
          return;
        }
        const ratio = st.repairPct / 100;
        mechaPets.forEach(pt => {
          const maxHp = typeof pt.maxHp === 'number' ? pt.maxHp : 100;
          const maxSta = typeof pt.maxSta === 'number' ? pt.maxSta : 200;
          pt.hp = Math.min(maxHp, Math.round((pt.hp || 0) + maxHp * ratio));
          pt.sta = Math.min(maxSta, Math.round((pt.sta || 0) + maxSta * ratio));
        });
        if (!gm) {
          _mechaRepairReadyAt = Date.now() + st.repairCooldownSec * 1000;
        }
        showToast(`⚡ Đã hồi +${st.repairPct}% HP/STA cho ${mechaPets.length} Thú Cơ Khí!`, 'good');
        updateBtnLabel();
      };
    }
  }

  // --- 6C. Modal Tháp Radar & Dịch Chuyển (`beacon_tower`) ---
  function enhanceBeaconTowerModal(body, titleEl, state) {
    if (body.dataset.v199BeaconDone === '1' && body.querySelector('.v199-radar-list')) return;
    if (!body.querySelector('.v199-radar-list')) delete body.dataset.v199BeaconDone;
    const lv = getBuildingLevel(state, 'beacon_tower');
    const st = getBuildingStats('beacon_tower', lv);
    const gm = isGMState(state);
    const remCd = getBeaconTeleportRemainingSec(state);
    const player = (state && state.player) || { x: 0, y: 0 };

    // Quét lại danh sách radar theo ngưỡng radarMinLv (280 / 200 / 150) & giới hạn radarMaxTargets (3..12)
    const entities = (state && Array.isArray(state.entities)) ? state.entities : [];
    const rares = entities
      .filter(e => e && !e.dead && ((e.lv || 0) >= st.radarMinLv || e.element || e.isElite || e.isBoss))
      .map(e => ({
        e,
        dist: Math.hypot((e.x || 0) - (player.x || 0), (e.y || 0) - (player.y || 0))
      }))
      .sort((a, b) => a.dist - b.dist);

    const shown = rares.slice(0, st.radarMaxTargets);
    const h4s = body.querySelectorAll('h4');
    if (h4s.length >= 1) {
      h4s[0].innerHTML = `📡 Radar Lv.${lv} — Quét tối đa <b>${st.radarMaxTargets}</b> mục tiêu (Ngưỡng <b>Lv.${st.radarMinLv}+</b> • Tìm thấy ${rares.length})`;
      // Xóa các dòng radar cũ giữa h4[0] và h4[1]
      const stopNode = h4s[1] || null;
      let cur = h4s[0].nextSibling;
      while (cur && cur !== stopNode) {
        const nxt = cur.nextSibling;
        cur.remove();
        cur = nxt;
      }
      const radarWrap = document.createElement('div');
      radarWrap.className = 'v199-radar-list';
      radarWrap.innerHTML = shown.length
        ? shown.map(({ e, dist }) => {
            const distM = Math.max(1, Math.round(dist / 10));
            const icon = e.isBoss ? '👑' : (e.isElite ? '★' : '⚡');
            return `<div class="stat-row"><span>${icon} [Lv.${e.lv || 1}] ${escHtml(e.name || e.creatureId || 'Sinh vật')}</span><small><b>${distM}m</b> • (${Math.round(e.x || 0)}, ${Math.round(e.y || 0)})</small></div>`;
          }).join('')
        : `<small>Không phát hiện thú Lv.${st.radarMinLv}+ / Tinh Anh / Nguyên Tố trong khu vực này.</small>`;
      if (stopNode) body.insertBefore(radarWrap, stopNode);
      else h4s[0].insertAdjacentElement('afterend', radarWrap);
    }

    if (h4s.length >= 2) {
      const cdLabel = gm
        ? '0s (GM)'
        : (st.teleportCooldownSec <= 0 ? '0s (Tức thì)' : (remCd > 0 ? `Chờ ${remCd}s / ${st.teleportCooldownSec}s` : `Sẵn sàng (CD ${st.teleportCooldownSec}s)`));
      h4s[1].innerHTML = `🌀 Dịch Chuyển 2 Chiều — <span class="v199-cd-pill ${remCd > 0 ? 'is-wait' : 'is-ready'}">${cdLabel}</span>`;
    }

    // Áp dụng cooldown dịch chuyển an toàn (capture listener chặn trước onclick của game.js nếu đang CD)
    try {
      body.querySelectorAll('[data-wptp]').forEach(btn => {
        if (btn.disabled || btn._v199TpBound) return;
        btn._v199TpBound = true;
        btn.addEventListener('click', (ev) => {
          try {
            const left = getBeaconTeleportRemainingSec(state);
            if (left > 0) {
              ev.preventDefault();
              ev.stopImmediatePropagation();
              showToast(`⏳ Tháp Dịch Chuyển đang hồi năng lượng, chờ ${left}s!`, 'bad');
              return;
            }
            if (!gm && st.teleportCooldownSec > 0) {
              _beaconTpReadyAt = Date.now() + st.teleportCooldownSec * 1000;
            }
          } catch (_) {}
        }, true);
      });
    } catch (_) {}
    body.dataset.v199BeaconDone = '1';
  }

  // --- 6D. Modal Kho Đông Lạnh Cryo (`cryo_depot`) ---
  function enhanceCryoDepotModal(body, titleEl, state) {
    const lv = getBuildingLevel(state, 'cryo_depot');
    const st = getBuildingStats('cryo_depot', lv);
    const inv = (state && state.inv) || {};
    const petCount = (state && Array.isArray(state.pets)) ? state.pets.length : 0;

    const pEl = body.querySelector('p');
    if (pEl) {
      pEl.innerHTML =
        `Sức chứa: <b>${petCount}/${st.petCapacity}</b> thú • ` +
        `Thú trong Cryo tự hồi HP &amp; nhận <b style="color:var(--green)">+${st.passiveExpPerMin} EXP/phút</b> • ` +
        `Giảm giá chế Cryopod: <b style="color:var(--cyan)">-${st.cryopodDiscountPct}%</b>`;
    }

    const buyBtn = body.querySelector('#cryo-buy');
    if (buyBtn) {
      const c = st.cryopodCost;
      buyBtn.innerHTML = `❄️ Chế 1 Cryopod (<span data-item-tip="alloy">${c.alloy} Hợp Kim</span> + <span data-item-tip="ice_crystal">${c.ice_crystal} TT Băng</span> + <span data-item-tip="crystal">${c.crystal} Pha Lê</span> + <span data-item-tip="energy_core">${c.energy_core} Lõi NL</span>)${st.cryopodDiscountPct > 0 ? ` [-${st.cryopodDiscountPct}%]` : ''}`;
      buyBtn.onclick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!state || !state.inv) return;
        const ok = (inv.alloy || 0) >= c.alloy && (inv.ice_crystal || 0) >= c.ice_crystal && (inv.crystal || 0) >= c.crystal && (inv.energy_core || 0) >= c.energy_core;
        if (!ok) {
          showToast(`Thiếu nguyên liệu (${c.alloy} Hợp Kim, ${c.ice_crystal} Tinh Thể Băng, ${c.crystal} Pha Lê, ${c.energy_core} Lõi NL)!`, 'bad');
          return;
        }
        state.inv.alloy -= c.alloy; if (state.inv.alloy <= 0) delete state.inv.alloy;
        state.inv.ice_crystal -= c.ice_crystal; if (state.inv.ice_crystal <= 0) delete state.inv.ice_crystal;
        state.inv.crystal -= c.crystal; if (state.inv.crystal <= 0) delete state.inv.crystal;
        state.inv.energy_core -= c.energy_core; if (state.inv.energy_core <= 0) delete state.inv.energy_core;
        state.inv.cryopod = (state.inv.cryopod || 0) + 1;
        if (KNG.saveGameNow) KNG.saveGameNow();
        showToast(`❄️ Đã chế 1 Cryopod (Giảm giá -${st.cryopodDiscountPct}%)! Hiện có: ${state.inv.cryopod}`, 'good');
        if (titleEl) {
          titleEl.textContent = `❄️ Kho Đông Lạnh Cryo [Lv.${lv}/10] — Cryopod: ${state.inv.cryopod}`;
        }
      };
    }
  }

  // --- 6E. Modal Lò Ấp Sinh Học (`bio_hatchery`) ---
  function enhanceBioHatcheryModal(body, titleEl, state) {
    const lv = getBuildingLevel(state, 'bio_hatchery');
    const st = getBuildingStats('bio_hatchery', lv);
    const incLv = getBuildingLevel(state, 'incubator');
    const incSt = getBuildingStats('incubator', incLv);

    const pEl = body.querySelector('p');
    if (pEl) {
      pEl.innerHTML =
        `Trưởng thành thú non: <b style="color:var(--green)">+${st.maturationSpeedBonusPct}%</b> • ` +
        `Thưởng Imprint: <b style="color:var(--cyan)">+${st.imprintBonusPct}%</b> • ` +
        `Đột biến chỉ số: <b style="color:var(--gold)">${st.mutationChancePct}%</b> • ` +
        `Lồng ấp Lv.${incLv}: <b>${incSt.eggSlots} trứng / ${incSt.hatchTimeSec}s</b>`;
    }
  }

  // --- 6F. Modal Rương Tổng (`vault`) ---
  function enhanceVaultModal(body, titleEl, state) {
    const lv = getBuildingLevel(state, 'vault');
    const st = getBuildingStats('vault', lv);
    const storage = (state && state.vaultStorage) || {};
    const used = Object.values(storage).reduce((a, b) => a + (Number(b) || 0), 0);

    if (titleEl) {
      titleEl.textContent = `🧰 Rương Tổng Doanh Trại [Lv.${lv}/10] (${used}/${st.capacity.toLocaleString('vi-VN')} vật phẩm • Bảo quản x${st.preserveMult})`;
    }

    const targetCol = body.querySelector('[data-drop-zone="target"]');
    if (targetCol && !targetCol.querySelector('.v199-vault-preserve')) {
      const badge = document.createElement('div');
      badge.className = 'v199-vault-preserve';
      badge.innerHTML = `🧊 Bảo quản đồ ăn &amp; trứng: <b>x${st.preserveMult}</b> lâu hỏng hơn • Sức chứa: <b>${used}/${st.capacity.toLocaleString('vi-VN')}</b>`;
      const head = targetCol.querySelector('.ark-col-head');
      if (head) head.insertAdjacentElement('afterend', badge);
      else targetCol.prepend(badge);
    }
  }

  function enhanceCurrentModal() {
    if (_isPatchingModal || typeof document === 'undefined') return;
    const ov = document.getElementById('modal-overlay');
    if (!ov || ov.classList.contains('hidden')) return;
    const body = document.getElementById('modal-content');
    const titleEl = document.getElementById('modal-title');
    if (!body) return;

    const state = _liveState;
    _isPatchingModal = true;
    try {
      if (body.querySelector('[data-upcb]') || (titleEl && titleEl.textContent.indexOf('Nâng Cấp Công Trình Doanh Trại') !== -1)) {
        enhanceCampModal(body, titleEl, state);
      } else if (body.querySelector('#mf-repair')) {
        enhanceMechaFoundryModal(body, titleEl, state);
      } else if (body.querySelector('[data-wptp]')) {
        enhanceBeaconTowerModal(body, titleEl, state);
      } else if (body.querySelector('#cryo-buy')) {
        enhanceCryoDepotModal(body, titleEl, state);
      } else if (body.querySelector('#bh-up')) {
        enhanceBioHatcheryModal(body, titleEl, state);
      } else if (body.querySelector('#go-up-vault')) {
        enhanceVaultModal(body, titleEl, state);
      }
    } finally {
      if (_modalObserver) _modalObserver.takeRecords();
      _isPatchingModal = false;
    }
  }

  function installModalObserver() {
    if (typeof document === 'undefined' || _modalObserver) return;
    const body = document.getElementById('modal-content');
    if (!body) return;
    _modalObserver = new MutationObserver(() => {
      if (_isPatchingModal) return;
      enhanceCurrentModal();
    });
    _modalObserver.observe(body, { childList: true });
  }

  // ==========================================================================
  // 7. CSS BỔ TRỢ NHẸ CHO THẺ SO SÁNH CHỈ SỐ & COOLDOWN
  // ==========================================================================
  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = document.createElement('style');
    css.id = 'ark-camp-balance-v199-css';
    css.textContent = `
      .v199-stat-box {
        margin: 5px 0 6px;
        padding: 5px 7px;
        border-radius: 5px;
        background: rgba(12, 22, 38, 0.72);
        border: 1px solid rgba(72, 128, 178, 0.38);
        font-size: 10.5px;
        line-height: 1.38;
      }
      .v199-stat-box.is-max {
        border-color: rgba(91, 224, 104, 0.55);
      }
      .v199-stat-cur { color: #d3e5fa; }
      .v199-stat-nxt { color: #7ef7b2; margin-top: 2px; }
      .v199-cost-row {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin: 4px 0 6px;
        font-size: 10px;
      }
      .v199-cost-pill {
        padding: 1px 5px;
        border-radius: 4px;
        background: rgba(18, 30, 48, 0.85);
        border: 1px solid rgba(110, 150, 195, 0.35);
      }
      .v199-cost-pill.is-ok { color: #9cf7b4; border-color: rgba(91, 224, 104, 0.45); }
      .v199-cost-pill.is-lack { color: #ff9c9c; border-color: rgba(255, 105, 105, 0.48); }
      .v199-vault-preserve {
        margin: 4px 0 6px;
        padding: 4px 7px;
        border-radius: 5px;
        background: rgba(16, 42, 66, 0.75);
        border: 1px solid rgba(61, 244, 255, 0.42);
        color: #bdf4ff;
        font-size: 10.5px;
      }
      .v199-cd-pill {
        font-size: 10.5px;
        padding: 1px 6px;
        border-radius: 4px;
        font-weight: 700;
      }
      .v199-cd-pill.is-ready { background: rgba(28, 92, 54, 0.7); color: #9dffbd; }
      .v199-cd-pill.is-wait { background: rgba(102, 42, 34, 0.75); color: #ffc0b8; }
      #v199-toast-host {
        position: fixed;
        top: 60px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 100001;
        display: flex;
        flex-direction: column;
        gap: 4px;
        pointer-events: none;
      }
      .v199-toast {
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 700;
        background: rgba(12, 20, 34, 0.95);
        border: 1px solid #3df4ff;
        color: #eef6ff;
        transition: opacity 0.2s ease;
      }
      .v199-toast.is-good { border-color: #5be068; color: #c7ffd0; }
      .v199-toast.is-bad { border-color: #ff6262; color: #ffd0d0; }
      .v199-toast.is-out { opacity: 0; }
    `;
    document.head.appendChild(css);
  }

  // ==========================================================================
  // 8. KHỞI TẠO AN TOÀN & XUẤT API KNG.CampBalanceV199
  // ==========================================================================
  function installAll() {
    syncCampBuildingsMeta();
    injectStyles();
    hookStateSniffers();
    installModalObserver();
  }

  function boot() {
    installAll();
    if (typeof setInterval === 'function') {
      let tries = 0;
      const iv = setInterval(() => {
        tries++;
        installAll();
        if (tries >= 8) clearInterval(iv);
      }, 350);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  } else {
    installAll();
  }

  KNG.CampBalanceV199 = {
    version: VERSION,
    _installed: true,
    BUILDING_IDS: BUILDING_IDS.slice(),
    getBuildingLevel,
    getBuildingStats,
    getUpgradeCost,
    formatBuildingComparison,
    getMechaRepairRemainingSec,
    getBeaconTeleportRemainingSec,
    getWellRestedStatus,
    syncCampBuildingsMeta,
    enhanceCurrentModal
  };
})(typeof window !== 'undefined' ? window : globalThis);