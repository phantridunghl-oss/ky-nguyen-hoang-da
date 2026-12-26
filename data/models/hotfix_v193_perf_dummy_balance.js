/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — HOTFIX v1.9.3: PERF, DUMMY LOCK & ARK STAT/EXP BALANCE
 * ============================================================================
 * Module độc lập (đặt nạp SAU CÙNG trong index.html, sau hotfix_v190_all_in_one_ark_fix.js).
 * KHÔNG sửa trực tiếp js/game.js, KHÔNG bọc thêm KNG.Render.render().
 *
 * 4 trụ cột chính:
 *  1. Khóa cứng Bù nhìn Tập Luyện tại Trại Thợ Săn (0% bị đẩy / trôi mỗi frame).
 *  2. Giảm giật khung hình (Frame Stutter):
 *     - Chặn hotfix_v189 chạy trùng getOrScanDorsalProfile / purgeStaleModelCaches
 *       khi hotfix_v190 đã hoạt động (giữ 1 cache yên cưỡi duy nhất).
 *     - Khóa tuyệt đối ctx.shadowBlur = 0 trên cả 2D & OffscreenCanvas prototype.
 *     - Giảm tần suất kiểm tra DOM nặng: chỉ chạy theo chu kỳ 150ms khi modal đang mở.
 *  3. Cân bằng chỉ số khi cộng điểm chuẩn ARK:
 *     - Thú thuần (KNG.ArkOverhaulV188.CONFIG.DOMESTIC_INC_PER_PT) chuẩn hóa cho trần +300 cấp.
 *     - Người chơi: chuẩn ARK 1 điểm/cấp cho các cấp mới tăng, cân bằng hiệu lực điểm cộng
 *       ở giai đoạn Lv.300–500 (tránh phình quá đà), khóa cứng trần Speed 155%.
 *  4. Cân bằng EXP đánh quái & EXP cần lên cấp:
 *     - Làm mượt đường cong getPlayerExpRequired từ Lv.1 -> Lv.300 -> Lv.500 (không nhảy bậc gắt 100–300).
 *     - Đồng bộ thưởng EXP khi hạ quái tỉ lệ đều theo cả ent.lv lẫn sizeTier; Boss giữ mức thưởng lớn.
 * ============================================================================
 */
(function initHotfixV193PerfDummyBalance(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  const VERSION = '1.9.3';

  if (KNG.HotfixV193 && KNG.HotfixV193._installed) return;

  // ==========================================================================
  // 0. CẤU HÌNH TRUNG TÂM & TRẠNG THÁI RUNTIME
  // ==========================================================================
  const CONFIG = {
    VERSION: VERSION,
    DEFAULT_DUMMY_POS: { x: 1200, y: 1290 },

    // Chu kỳ kiểm tra DOM nặng khi modal đang mở (ms)
    MODAL_DOM_INTERVAL_MS: 150,

    // Hệ số cộng điểm thú thuần chuẩn ARK cân bằng cho trần +300 cấp (Id)
    DOMESTIC_INC_PER_PT: {
      hp: 0.054,
      sta: 0.065,
      oxy: 0.080,
      food: 0.065,
      weight: 0.045,
      atk: 0.035,
      spd: 0.015
    },

    // Chuẩn ARK Người chơi
    PLAYER_STAT_PTS_PER_LEVEL: 1,
    PLAYER_MAX_SPEED_PCT: 155,
    PLAYER_BASE_WALK_SPEED: 150,
    PLAYER_ABSOLUTE_MAX_LEVEL: 500,

    // Hệ số thưởng EXP theo sizeTier (1: nhỏ, 2: trung, 3: lớn/apex, 4: khổng lồ/titan)
    SIZE_TIER_EXP_MULT: {
      1: 1.00,
      2: 1.28,
      3: 1.68,
      4: 2.25
    },
    SIZE_TIER_BASE_FLOOR: {
      1: 18,
      2: 64,
      3: 175,
      4: 340
    }
  };

  let _liveState = null;
  let _lastModalDomCheckMs = 0;
  let _firstEntitiesSynced = false;

  // Cache nhẹ tham chiếu DOM để tránh gọi getElementById lặp lại khi modal đóng
  const _domCache = {
    modal: null,
    title: null,
    body: null
  };

  const metrics = {
    dummyPins: 0,
    v189PurgeBlocked: 0,
    shadowBlurBlocked: 0,
    modalSyncTicks: 0,
    playerStatAdjusts: 0,
    mobExpBonusGrants: 0
  };

  function nowMs() {
    return (typeof performance !== 'undefined' && typeof performance.now === 'function')
      ? performance.now()
      : Date.now();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function getModalRoot() {
    if (typeof document === 'undefined') return null;
    if (_domCache.modal && _domCache.modal.isConnected) return _domCache.modal;
    _domCache.modal = document.getElementById('modal') || document.getElementById('modal-overlay') || null;
    return _domCache.modal;
  }

  function isModalOpenFast() {
    const modal = getModalRoot();
    if (!modal) return false;
    if (modal.classList.contains('hidden')) return false;
    if (modal.style && modal.style.display === 'none') return false;
    return true;
  }

  // ==========================================================================
  // 1. KHÓA CỨNG BÙ NHÌN TẬP LUYỆN TẠI CAMP (0% BỊ ĐẨY / TRÔI)
  // ==========================================================================
  function lockCampTrainingDummies(state) {
    if (!state || state.zoneId !== 'camp' || !Array.isArray(state.entities)) return;
    const rawPos = state.dummyPos;
    const dpX = (rawPos && typeof rawPos.x === 'number' && Number.isFinite(rawPos.x))
      ? rawPos.x
      : CONFIG.DEFAULT_DUMMY_POS.x;
    const dpY = (rawPos && typeof rawPos.y === 'number' && Number.isFinite(rawPos.y))
      ? rawPos.y
      : CONFIG.DEFAULT_DUMMY_POS.y;

    const ents = state.entities;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || e.dead) continue;
      if (e.isDummy || e.immovable) {
        e.x = dpX;
        e.y = dpY;
        e.vx = 0;
        e.vy = 0;
        if (e.knockbackX) e.knockbackX = 0;
        if (e.knockbackY) e.knockbackY = 0;
        if (e.lungeT) e.lungeT = 0;
        metrics.dummyPins++;
      }
    }
  }

  // ==========================================================================
  // 2. GIẢM GIẬT KHUNG HÌNH (FRAME STUTTER)
  //    2A. Chặn hotfix_v189 chạy trùng getOrScanDorsalProfile / purgeStaleModelCaches
  //    2B. Khóa 0% ctx.shadowBlur trên mọi 2D context (không bọc KNG.Render.render)
  //    2C. Chu kỳ kiểm tra DOM modal tối đa 150ms và chỉ khi modal đang mở
  // ==========================================================================
  function deduplicateV189WithV190() {
    const hasV190 = !!(KNG.HotfixV190 && KNG.HotfixV190._installed);
    if (!hasV190) return;

    // 2A-1: Chặn purgeStaleModelCaches của v189 xóa toàn bộ sheet cache của ModelEngine
    //       khi v190 đã nắm quyền cache yên cưỡi duy nhất (_backPixelCache).
    const ME = KNG.ModelEngine;
    if (ME && typeof ME.clearCache === 'function' && !ME._v193ClearCacheGuarded) {
      const origClearCache = ME.clearCache;
      ME._v193OrigClearCache = origClearCache;
      ME.clearCache = function v193GuardedClearCache(force) {
        if (force === true) {
          return origClearCache.call(this);
        }
        // Ngăn v189 purgeStaleModelCaches() xóa sạch cache khi sự kiện load/script kích hoạt
        metrics.v189PurgeBlocked++;
        return false;
      };
      ME._v193ClearCacheGuarded = true;
    }

    // 2A-2: Vô hiệu hóa các điểm gọi quét/xóa trùng lặp công khai của HotfixV189
    //       khi v190 đang hoạt động (chỉ giữ 1 cache duy nhất từ v190).
    const V189 = KNG.HotfixV189;
    if (V189 && !V189._v193Deduped) {
      V189.clearDorsalCache = function v193NoopClearDorsalCache() {
        metrics.v189PurgeBlocked++;
      };
      V189.inspectDorsal = function v193DelegatedInspectDorsal(speciesId) {
        return {
          delegatedTo: 'HotfixV190',
          speciesId: speciesId || null,
          skippedDuplicateScan: true
        };
      };
      V189.installAll = function v193NoopInstallAll() {
        metrics.v189PurgeBlocked++;
      };
      V189.syncModels = function v193DelegatedSyncModels() {
        if (KNG.HotfixV190 && typeof KNG.HotfixV190.normalizeAllCreatureModels === 'function') {
          return KNG.HotfixV190.normalizeAllCreatureModels();
        }
      };
      V189._v193Deduped = true;
    }
  }

  function installZeroShadowBlurGuard() {
    const protos = [];
    if (typeof CanvasRenderingContext2D !== 'undefined' && CanvasRenderingContext2D.prototype) {
      protos.push(CanvasRenderingContext2D.prototype);
    }
    if (typeof OffscreenCanvasRenderingContext2D !== 'undefined' && OffscreenCanvasRenderingContext2D.prototype) {
      protos.push(OffscreenCanvasRenderingContext2D.prototype);
    }

    for (let i = 0; i < protos.length; i++) {
      const proto = protos[i];
      if (proto._v193ZeroShadowBlur) continue;
      try {
        const desc = Object.getOwnPropertyDescriptor(proto, 'shadowBlur');
        if (!desc || desc.configurable !== false) {
          Object.defineProperty(proto, 'shadowBlur', {
            configurable: true,
            enumerable: true,
            get: function () { return 0; },
            set: function (val) {
              if (val && Number(val) > 0) metrics.shadowBlurBlocked++;
            }
          });
          proto._v193ZeroShadowBlur = true;
        }
      } catch (_err) {
        // Bỏ qua nếu môi trường khóa prototype
      }
    }

    // Dọn sạch shadowBlur còn sót trực tiếp trên canvas chính (nếu đã khởi tạo)
    if (typeof document !== 'undefined') {
      try {
        const canvas = document.getElementById('game-canvas');
        if (canvas && typeof canvas.getContext === 'function') {
          const ctx = canvas.getContext('2d');
          if (ctx && ctx.shadowBlur) ctx.shadowBlur = 0;
        }
      } catch (_err) {}
    }
  }

  // ==========================================================================
  // 3. CÂN BẰNG CHỈ SỐ CHUẨN ARK (THÚ THUẦN +300 CẤP & NGƯỜI CHƠI Lv.1–500)
  // ==========================================================================
  function computePetMaxTorpor(pet, spec) {
    if (!pet) return 100;
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};
    if (pet.mecha || sp.mecha || sp.torporImmune) {
      return 0;
    }
    const sizeTier = Math.max(1, Number(sp.sizeTier) || 2);
    const lv = Math.max(1, Number(pet.lv || pet.level) || 1);
    return Math.round((120 + sizeTier * 90) * (1 + Math.max(0, lv - 1) * 0.05));
  }

  function syncPetTorporAndMinAtk(pet, spec) {
    if (!pet) return;
    const sp = spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || {};

    // Đảm bảo tối thiểu +2 ST mỗi điểm cộng vào ATK (tránh thú ATK nền thấp chỉ được +1 ST/điểm)
    const atkPts = (pet.arkLevelUps && Number(pet.arkLevelUps.atk)) || 0;
    const baseAtk = (pet.arkBaseStats && Number(pet.arkBaseStats.atk)) || 0;
    if (atkPts > 0 && baseAtk > 0) {
      const minAtk = Math.round(baseAtk) + atkPts * 2;
      if ((Number(pet.atk) || 0) < minAtk) {
        pet.atk = minAtk;
      }
    }

    // Đồng bộ maxTorpor chuẩn theo kích thước & cấp độ (cơ khí / torporImmune = 0)
    const targetMaxTorpor = computePetMaxTorpor(pet, sp);
    pet.maxTorpor = targetMaxTorpor;
    if (targetMaxTorpor <= 0) {
      pet.torpor = 0;
    } else if (pet.torpor == null || !Number.isFinite(Number(pet.torpor))) {
      pet.torpor = 0;
    } else {
      pet.torpor = clamp(Number(pet.torpor), 0, targetMaxTorpor);
    }
  }

  function patchDomesticPetStatCoefficients() {
    const inc = CONFIG.DOMESTIC_INC_PER_PT;

    // 3A. Cập nhật trực tiếp (in-place) bảng DOMESTIC_INC_PER_PT của KNG.ArkOverhaulV188
    //     để mọi hàm recalculatePetStats / previewPetStatGain / allocatePetStat dùng ngay.
    const V188 = KNG.ArkOverhaulV188;
    if (V188 && V188.CONFIG && V188.CONFIG.DOMESTIC_INC_PER_PT) {
      Object.assign(V188.CONFIG.DOMESTIC_INC_PER_PT, inc);
      V188.CONFIG.PLAYER_MAX_SPEED_PCT = CONFIG.PLAYER_MAX_SPEED_PCT;
    }

    // 3A-2. Bọc nhẹ recalculatePetStats để mọi thú mới thuần hoặc mới lên cấp đều tự cập nhật maxTorpor & sàn +2 ST/điểm
    if (V188 && typeof V188.recalculatePetStats === 'function' && !V188.recalculatePetStats._v204TorporWrapped) {
      const origRecalc = V188.recalculatePetStats;
      const wrappedRecalc = function v204RecalculatePetStats(pet, spec) {
        const res = origRecalc.apply(this, arguments);
        syncPetTorporAndMinAtk(pet, spec);
        return res;
      };
      wrappedRecalc._v204TorporWrapped = true;
      wrappedRecalc._orig = origRecalc;
      V188.recalculatePetStats = wrappedRecalc;
    }

    // 3A-3. Đồng bộ previewPetStatGain cho chỉ số ATK tối thiểu +2 ST/điểm
    if (V188 && typeof V188.previewPetStatGain === 'function' && !V188.previewPetStatGain._v204AtkFloorWrapped) {
      const origPreview = V188.previewPetStatGain;
      const wrappedPreview = function v204PreviewPetStatGain(pet, stat, spec) {
        const gain = origPreview.apply(this, arguments);
        if (stat === 'atk' && typeof gain === 'number' && Number.isFinite(gain)) {
          return Math.max(2, gain);
        }
        return gain;
      };
      wrappedPreview._v204AtkFloorWrapped = true;
      wrappedPreview._orig = origPreview;
      V188.previewPetStatGain = wrappedPreview;
    }

    // 3B. Đồng bộ luôn KNG.ArkWeightStats.ARK_BALANCE.PER_LEVEL_GAIN_PCT
    const W = KNG.ArkWeightStats;
    if (W && W.ARK_BALANCE && W.ARK_BALANCE.PER_LEVEL_GAIN_PCT) {
      Object.assign(W.ARK_BALANCE.PER_LEVEL_GAIN_PCT, inc);
    }
  }

  function rebalanceExistingPetsOnce(state) {
    if (!state || !Array.isArray(state.pets)) return;
    const V188 = KNG.ArkOverhaulV188;
    if (!V188 || typeof V188.recalculatePetStats !== 'function') return;

    for (let i = 0; i < state.pets.length; i++) {
      const pet = state.pets[i];
      if (!pet || pet._v204PetRebalanced) continue;
      const hpRatio = pet.maxHp > 0 ? clamp((pet.hp != null ? pet.hp : pet.maxHp) / pet.maxHp, 0, 1) : 1;
      const staRatio = pet.maxSta > 0 ? clamp((pet.sta != null ? pet.sta : pet.maxSta) / pet.maxSta, 0, 1) : 1;
      try {
        V188.recalculatePetStats(pet);
        syncPetTorporAndMinAtk(pet);
        if (pet.maxHp > 0) pet.hp = Math.min(pet.maxHp, Math.max(pet.hp > 0 ? 1 : 0, Math.round(pet.maxHp * hpRatio)));
        if (pet.maxSta > 0) pet.sta = Math.min(pet.maxSta, Math.round(pet.maxSta * staRatio));
      } catch (_err) {}
      pet._v204PetRebalanced = true;
    }
  }

  /**
   * Tính điểm hiệu lực mềm (soft diminishing returns) cho người chơi để Lv.300–500
   * không bị phình chỉ số quá đà khi dồn nhiều điểm vào một cột.
   *  - 0..80 điểm đầu: 100% hiệu lực
   *  - 81..180 điểm:   75% hiệu lực
   *  - 181+ điểm:      50% hiệu lực
   */
  function effectivePlayerStatPts(rawPts) {
    const pts = Math.max(0, Number(rawPts) || 0);
    if (pts <= 80) return pts;
    if (pts <= 180) return 80 + (pts - 80) * 0.75;
    return 155 + (pts - 180) * 0.50;
  }

  function getActiveSaddleEnhLv(state) {
    if (!state || !state.player || !state.enhancements) return 0;
    const pet = state.activePet;
    if (!state.mounted || !pet || !pet.saddleId) return 0;
    const enh = state.enhancements['s:' + pet.saddleId] || state.enhancements[pet.saddleId];
    return enh && typeof enh.lv === 'number' ? enh.lv : 0;
  }

  function getPlayerArmorBonuses(state) {
    const p = state && state.player;
    if (!p) return { hp: 0, spd: 0 };
    const armors = Array.isArray(KNG.ARMORS) ? KNG.ARMORS : [];
    const rarities = Array.isArray(KNG.RARITIES) ? KNG.RARITIES : [];
    const eq = p.equipSlots || {};
    const slotKeys = ['head', 'chest', 'legs', 'hands', 'feet'];
    let eqArmorHp = 0;
    let hasAny = false;

    for (let i = 0; i < slotKeys.length; i++) {
      const aid = eq[slotKeys[i]];
      if (!aid) continue;
      const a = armors.find(function (x) { return x && x.id === aid; });
      if (!a) continue;
      hasAny = true;
      const rarId = state.armorRarities && state.armorRarities[aid];
      const rarObj = rarities.find(function (r) { return r && r.id === rarId; });
      const rarMult = rarObj && rarObj.mult ? rarObj.mult : 1;
      const enhLv = (state.enhancements && state.enhancements['a:' + aid] && state.enhancements['a:' + aid].lv) || 0;
      const enhMult = 1 + enhLv * 0.10;
      eqArmorHp += Math.round((a.hp || 0) * rarMult * enhMult);
    }

    const chestId = eq.chest || p.armorId;
    const chestObj = chestId ? armors.find(function (x) { return x && x.id === chestId; }) : null;
    if (!hasAny && chestObj) {
      const rarId = state.armorRarities && state.armorRarities[chestObj.id];
      const rarObj = rarities.find(function (r) { return r && r.id === rarId; });
      const rarMult = rarObj && rarObj.mult ? rarObj.mult : 1;
      const enhLv = (state.enhancements && state.enhancements['a:' + chestObj.id] && state.enhancements['a:' + chestObj.id].lv) || 0;
      const enhMult = 1 + enhLv * 0.10;
      eqArmorHp = Math.round((chestObj.hp || 0) * rarMult * enhMult);
    }

    return {
      hp: eqArmorHp,
      spd: (chestObj && chestObj.spd) ? Math.round(chestObj.spd * 0.65) : 0
    };
  }

  /**
   * Đồng bộ chỉ số Người chơi chuẩn ARK:
   *  - Bảo đảm mỗi cấp mới tăng chỉ cộng đúng 1 Điểm Tiềm Năng (chặn mọi nhánh +3 cũ).
   *  - Cân bằng hiệu lực mỗi điểm cộng (HP/STA/ATK) bằng soft-cap cho Lv.300–500.
   *  - Khóa cứng trần Speed ở 155% (PLAYER_MAX_SPEED_PCT).
   */
  function syncPlayerStatsAndLevelPoints(state) {
    const p = state && state.player;
    if (!p) return;

    // 3C-1: Khóa property maxExp vào đường cong mượt v193 để v188 không ghi đè trong Render.render
    bindSmoothPlayerMaxExpProperty(p);

    // 3C-2: Theo dõi cấp hiện tại để chuẩn hóa mọi lần lên cấp về đúng 1 điểm/cấp
    const curLv = Math.max(1, Math.floor(Number(p.lv) || 1));
    if (p._v193TrackedLv == null) {
      p._v193TrackedLv = curLv;
      p._v193TrackedStatPts = Math.max(0, Math.floor(Number(p.statPts) || 0));
    } else if (curLv > p._v193TrackedLv) {
      const dLv = curLv - p._v193TrackedLv;
      const ptsDelta = (Number(p.statPts) || 0) - (p._v193TrackedStatPts || 0);
      // Nếu nhánh cũ (game.js fallback hoặc v188) đã cộng 3 điểm/cấp, rút về đúng 1 điểm/cấp
      const expectedLegacy = dLv * 3;
      const targetGain = dLv * CONFIG.PLAYER_STAT_PTS_PER_LEVEL;
      if (ptsDelta >= expectedLegacy && ptsDelta <= expectedLegacy + 1) {
        p.statPts = Math.max(0, (p.statPts || 0) - (expectedLegacy - targetGain));
        metrics.playerStatAdjusts++;
      }
      p._v193TrackedLv = curLv;
      p._v193TrackedStatPts = Math.max(0, Math.floor(Number(p.statPts) || 0));
    } else {
      p._v193TrackedLv = curLv;
      p._v193TrackedStatPts = Math.max(0, Math.floor(Number(p.statPts) || 0));
    }

    // 3C-3: Xử lý tự lên cấp ngay tại nhịp update bằng đường cong mượt v193 (+1 điểm/cấp)
    const maxCap = getPlayerMaxLevelV193(p);
    if (curLv < maxCap) {
      const reqNow = getPlayerExpRequiredV193(curLv);
      if (Number.isFinite(reqNow) && (p.exp || 0) >= reqNow) {
        applyPlayerExpV193(p, 0, { maxLevelCap: maxCap });
      }
    }

    // 3C-4: Cân bằng chỉ số khi cộng điểm + khóa trần Speed 155%
    const st = p.stats || {};
    const hero = (Array.isArray(KNG.HEROES) ? KNG.HEROES : []).find(function (h) { return h && h.id === p.heroId; }) || { baseBonus: { hp: 0, sta: 0, atk: 0, spd: 0 } };
    const hb = hero.baseBonus || { hp: 0, sta: 0, atk: 0, spd: 0 };
    const arm = getPlayerArmorBonuses(state);
    const sadLv = getActiveSaddleEnhLv(state);

    // Điểm hiệu lực chuẩn ARK (1 điểm = +10 HP, +10 STA, +4% ATK, +1.5% SPD; giảm dần nhẹ khi dồn >80 điểm)
    const effHpPts = effectivePlayerStatPts(st.hp || 0);
    const effStaPts = effectivePlayerStatPts(st.sta || 0);
    const effAtkPts = effectivePlayerStatPts(st.atk || 0);

    const targetMaxHp = Math.round(100 + (hb.hp || 0) + effHpPts * 10 + arm.hp + sadLv * 18);
    const targetMaxSta = Math.round(100 + (hb.sta || 0) + effStaPts * 10);
    const targetMaxOxy = Math.round(100 + (st.oxy || 0) * 20);
    const targetMaxFood = Math.round(100 + (st.food || 0) * 10);

    // ATK: bảo toàn tỷ lệ bonus Bestiary (nếu có) nhưng chặn phình tuyến tính quá đà ở Lv.300–500
    const atkPct = 100 + effAtkPts * 4.0;
    const baseAtk = (10 + (hb.atk || 0)) * (atkPct / 100);
    const targetAtk = Math.max(10, Math.round(baseAtk));

    // Speed: khóa cứng trần 155%
    const spdPct = Math.min(CONFIG.PLAYER_MAX_SPEED_PCT, 100 + (st.spd || 0) * 1.5);
    const heroSpdAdd = (hb.spd || 0) * 3.5;
    const targetSpd = Math.round((CONFIG.PLAYER_BASE_WALK_SPEED + heroSpdAdd + arm.spd) * (spdPct / 100));

    // Chỉ áp khi lệch đáng kể để tránh làm nhiễu buff tạm thời hoặc bestiary nhỏ
    if (p.maxHp > targetMaxHp + 2 && (st.hp || 0) > 0) {
      p.maxHp = targetMaxHp;
      if (p.hp > p.maxHp) p.hp = p.maxHp;
    }
    if (p.maxSta > targetMaxSta + 2 && (st.sta || 0) > 0 && (st.sta || 0) > 40) {
      // Giữ phần thưởng Bestiary STA nhỏ, chỉ nén phần phình do điểm cộng lớn
      const bbMargin = 60;
      if (p.maxSta > targetMaxSta + bbMargin) {
        p.maxSta = targetMaxSta + bbMargin;
        if (p.sta > p.maxSta) p.sta = p.maxSta;
      }
    }
    if (p.maxOxy !== targetMaxOxy && (st.oxy || 0) > 0) {
      p.maxOxy = targetMaxOxy;
      if (p.oxy > p.maxOxy) p.oxy = p.maxOxy;
    }
    if (p.maxFood !== targetMaxFood && (st.food || 0) > 0) {
      p.maxFood = targetMaxFood;
      if (p.food > p.maxFood) p.food = p.maxFood;
    }
    // Chặn ATK phình quá 1.35x chuẩn (để vẫn giữ chỗ cho Bestiary bonus ~1.25x)
    const atkCeiling = Math.round(targetAtk * 1.35);
    if (p.atk > atkCeiling && (st.atk || 0) > 0) {
      p.atk = atkCeiling;
    }
    if (p.spd !== targetSpd) {
      p.spd = targetSpd;
    }
  }

  // ==========================================================================
  // 4. CÂN BẰNG EXP ĐÁNH QUÁI & ĐƯỜNG CONG EXP CẦN LÊN CẤP
  // ==========================================================================
  function getPlayerMaxLevelV193(playerOrState) {
    const V188 = KNG.ArkOverhaulV188;
    if (V188 && typeof V188.getPlayerMaxLevel === 'function') {
      return V188.getPlayerMaxLevel(playerOrState);
    }
    return CONFIG.PLAYER_ABSOLUTE_MAX_LEVEL;
  }

  /**
   * Đường cong EXP mượt liên tục (C1-smooth) từ Lv.1 -> Lv.300 -> Lv.500:
   *  - Không nhảy bậc đột ngột tại Lv.20->21 hay giai đoạn Lv.100–300.
   *  - Mọi cấp 1..499 đều <= ngưỡng cũ của v188 để không bao giờ xung đột với v188.
   *    Tham chiếu:
   *      Lv.1   =     55 | Lv.20  =  1,118 | Lv.50  =  4,240
   *      Lv.100 = 11,949 | Lv.150 = 21,996 | Lv.200 = 33,893
   *      Lv.250 = 47,424 | Lv.300 = 62,442 | Lv.400 = 123,772 | Lv.499 = 214,352
   */
  function getPlayerExpRequiredV193(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    if (lv >= CONFIG.PLAYER_ABSOLUTE_MAX_LEVEL) return Infinity;
    if (typeof KNG.getPlayerExpRequired === 'function') {
      return KNG.getPlayerExpRequired(lv);
    }
    if (lv <= 300) {
      return Math.round(88 + 26 * lv + 6.25 * lv * lv + 0.0155 * lv * lv * lv);
    }
    const b300 = 88 + 26 * 300 + 6.25 * 300 * 300 + 0.0155 * 300 * 300 * 300;
    const d = lv - 300;
    return Math.round(b300 + d * 5500 + d * d * 18);
  }

  function bindSmoothPlayerMaxExpProperty(player) {
    if (!player || player._v193MaxExpBound) return;
    try {
      const desc = Object.getOwnPropertyDescriptor(player, 'maxExp');
      if (!desc || desc.configurable !== false) {
        Object.defineProperty(player, 'maxExp', {
          configurable: true,
          enumerable: true,
          get: function () {
            const lv = Math.max(1, Math.floor(Number(this.lv) || 1));
            if (lv >= CONFIG.PLAYER_ABSOLUTE_MAX_LEVEL) {
              return getPlayerExpRequiredV193(CONFIG.PLAYER_ABSOLUTE_MAX_LEVEL - 1);
            }
            return getPlayerExpRequiredV193(lv);
          },
          set: function (_val) {
            // Khóa theo đường cong mượt v193, ngăn v188 ghi đè trong Render.render
          }
        });
        player._v193MaxExpBound = true;
      }
    } catch (_err) {}
  }

  function applyPlayerExpV193(player, amount, opts) {
    if (!player) return { leveledUp: false, levelsGained: 0, expAdded: 0 };
    opts = opts || {};
    bindSmoothPlayerMaxExpProperty(player);

    const dynCap = getPlayerMaxLevelV193(player);
    const cap = Math.min(CONFIG.PLAYER_ABSOLUTE_MAX_LEVEL, Number(opts.maxLevelCap) || dynCap);
    const add = Math.max(0, Math.round(Number(amount) || 0));

    if (add > 0) {
      player.score = (player.score || 0) + add;
      player.exp = (player.exp || 0) + add;
    }

    let gained = 0;
    while ((player.lv || 1) < cap) {
      const req = getPlayerExpRequiredV193(player.lv || 1);
      if (!Number.isFinite(req) || (player.exp || 0) < req) break;
      player.exp -= req;
      player.lv = (player.lv || 1) + 1;
      // Chuẩn ARK: +1 Điểm Tiềm Năng mỗi cấp mới tăng
      player.statPts = (player.statPts || 0) + CONFIG.PLAYER_STAT_PTS_PER_LEVEL;
      player.techPts = (player.techPts || 0) + 1;
      gained += 1;
    }

    const capReq = getPlayerExpRequiredV193(Math.min(player.lv || 1, CONFIG.PLAYER_ABSOLUTE_MAX_LEVEL - 1));
    if ((player.lv || 1) >= cap && (player.exp || 0) > capReq) {
      player.exp = capReq;
    }

    // Cập nhật mốc theo dõi ngay để syncPlayerStatsAndLevelPoints không trừ nhầm
    player._v193TrackedLv = Math.max(1, Math.floor(Number(player.lv) || 1));
    player._v193TrackedStatPts = Math.max(0, Math.floor(Number(player.statPts) || 0));

    return {
      leveledUp: gained > 0,
      levelsGained: gained,
      expAdded: add,
      lv: player.lv,
      maxExp: player.maxExp
    };
  }

  function patchExpCurveSystems() {
    const B = KNG.ArkBalance;
    if (B) {
      B.getPlayerExpRequired = getPlayerExpRequiredV193;
      B.applyPlayerExp = applyPlayerExpV193;
    }

    const V188 = KNG.ArkOverhaulV188;
    if (V188) {
      V188.getPlayerExpRequired = getPlayerExpRequiredV193;
    }
  }

  /**
   * Chuẩn hóa EXP nền của toàn bộ loài quái thường theo sizeTier (1..4),
   * đồng thời bảo toàn nguyên vẹn mức thưởng lớn của Boss.
   */
  function normalizeCreatureBaseExpBySizeTier() {
    const list = Array.isArray(KNG.CREATURES) ? KNG.CREATURES : [];
    const seen = new Set();

    function applyOne(sp) {
      if (!sp || !sp.id || sp.id === 'dummy' || sp.isBoss || sp._v193ExpNormalized) return;
      if (seen.has(sp)) return;
      seen.add(sp);

      const tier = clamp(Math.round(Number(sp.sizeTier) || 2), 1, 4);
      const origExp = Math.max(10, Number(sp.exp != null ? sp.exp : sp.xpReward) || 24);
      sp._v193OrigExp = origExp;

      const mult = CONFIG.SIZE_TIER_EXP_MULT[tier] || 1.28;
      const floorVal = CONFIG.SIZE_TIER_BASE_FLOOR[tier] || 64;
      const balancedBase = Math.max(floorVal, Math.round(origExp * mult));

      sp.exp = balancedBase;
      sp.xpReward = balancedBase;
      sp._v193ExpNormalized = true;
    }

    for (let i = 0; i < list.length; i++) {
      applyOne(list[i]);
    }
    if (KNG.CREATURE_MAP && typeof KNG.CREATURE_MAP === 'object') {
      const keys = Object.keys(KNG.CREATURE_MAP);
      for (let i = 0; i < keys.length; i++) {
        applyOne(KNG.CREATURE_MAP[keys[i]]);
      }
    }
  }

  /**
   * Tính thưởng EXP cân bằng khi hạ quái tỉ lệ đều theo cả ent.lv lẫn sizeTier:
   *  - Quái thường: baseExp * (1 + lv * 0.085 + lv^1.18 * 0.022) * sizeScale * eliteMult
   *  - Boss: giữ mức thưởng lớn vốn có và cộng nhẹ theo cấp vượt 200.
   */
  function computeBalancedMobKillExp(ent) {
    if (!ent || ent.isDummy) return 0;
    const sp = ent.spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[ent.creatureId]) || {};
    const lv = Math.max(1, Math.floor(Number(ent.lv) || 1));

    if (ent.isBoss) {
      const bossBase = Math.max(25000, Number(sp.exp != null ? sp.exp : sp.xpReward) || 45000);
      const lvBonus = 1 + Math.max(0, lv - 200) * 0.0018;
      return Math.round(bossBase * lvBonus);
    }

    const tier = clamp(Math.round(Number(sp.sizeTier) || 2), 1, 4);
    const baseExp = Math.max(
      CONFIG.SIZE_TIER_BASE_FLOOR[tier] || 64,
      Number(sp.exp != null ? sp.exp : sp.xpReward) || 40
    );
    const tierLvFactor = 1 + (tier - 1) * 0.14;
    const lvMult = 1 + lv * 0.085 + Math.pow(lv, 1.18) * 0.022;
    const eliteMult = ent.isElite ? 1.60 : 1.0;

    return Math.round(baseExp * lvMult * tierLvFactor * eliteMult);
  }

  /**
   * Đồng bộ phần bù thưởng EXP cho quái vừa bị hạ gục (không sửa js/game.js):
   *  - js/game.js đã cộng legacyExp = ent.isBoss ? sp.exp : round(sp.exp * (1 + lv * 0.06)).
   *  - Nếu computeBalancedMobKillExp(ent) > legacyExp, cộng chính xác phần chênh lệch
   *    cho người chơi và các thú tham gia gây sát thương (damageContributors).
   */
  function syncDeadMobKillExp(state) {
    if (!state || !Array.isArray(state.entities)) return;
    const ents = state.entities;

    // Lần quét đầu tiên sau khi nạp save: đánh dấu các xác đã chết sẵn để không cộng bù nhầm
    if (!_firstEntitiesSynced) {
      for (let i = 0; i < ents.length; i++) {
        if (ents[i] && ents[i].dead) ents[i]._v193ExpSynced = true;
      }
      _firstEntitiesSynced = true;
      return;
    }

    for (let i = 0; i < ents.length; i++) {
      const ent = ents[i];
      if (!ent || !ent.dead || ent._v193ExpSynced || ent.isDummy) continue;
      ent._v193ExpSynced = true;
      if (ent._v236KillXpGranted) continue;

      const sp = ent.spec || {};
      const lv = Math.max(1, Math.floor(Number(ent.lv) || 1));
      const baseSpecExp = Number(sp.exp) || 0;
      const legacyExp = ent.isBoss ? baseSpecExp : Math.round(baseSpecExp * (1 + lv * 0.06));
      const targetExp = computeBalancedMobKillExp(ent);
      const deltaExp = targetExp - legacyExp;

      if (deltaExp > 0 && state.player) {
        applyPlayerExpV193(state.player, deltaExp, { maxLevelCap: getPlayerMaxLevelV193(state.player) });

        // Đồng bộ phần EXP bù 70% cho thú tham gia đánh
        const contribs = ent.damageContributors;
        if (contribs && Array.isArray(state.pets) && KNG.Taming && typeof KNG.Taming.grantPetExp === 'function') {
          const petBonus = Math.round(deltaExp * 0.7);
          if (petBonus > 0) {
            for (let j = 0; j < state.pets.length; j++) {
              const pet = state.pets[j];
              if (pet && contribs[pet.uid]) {
                try {
                  KNG.Taming.grantPetExp(pet, petBonus);
                } catch (_err) {}
              }
            }
          }
        }
        metrics.mobExpBonusGrants++;
      }
    }
  }

  // ==========================================================================
  // 5. KIỂM TRA DOM MODAL THEO CHU KỲ 150MS (CHỈ CHẠY KHI MODAL ĐANG MỞ)
  // ==========================================================================
  function tickModalDomThrottled(state) {
    if (typeof document === 'undefined' || !isModalOpenFast()) return;
    const now = nowMs();
    if (now - _lastModalDomCheckMs < CONFIG.MODAL_DOM_INTERVAL_MS) return;
    _lastModalDomCheckMs = now;
    metrics.modalSyncTicks++;

    if (!_domCache.title || !_domCache.title.isConnected) {
      _domCache.title = document.getElementById('modal-title');
    }
    if (!_domCache.body || !_domCache.body.isConnected) {
      _domCache.body = document.getElementById('modal-body');
    }

    const titleEl = _domCache.title;
    const bodyEl = _domCache.body;
    if (!titleEl || !bodyEl) return;

    const titleTxt = titleEl.textContent || '';
    // Đồng bộ nhãn bảng Chỉ Số [C] cho chuẩn Speed trần 155% & 1 điểm/cấp
    if (titleTxt.indexOf('Chỉ Số') !== -1 || titleTxt.indexOf('Nhân Vật') !== -1) {
      const p = state && state.player;
      if (!p) return;

      const spdBtn = bodyEl.querySelector('button[data-st="spd"]');
      if (spdBtn) {
        const spdPts = (p.stats && p.stats.spd) || 0;
        const spdPct = Math.min(CONFIG.PLAYER_MAX_SPEED_PCT, Math.round(100 + spdPts * 1.5));
        const atCap = spdPct >= CONFIG.PLAYER_MAX_SPEED_PCT;
        if (atCap && !spdBtn.disabled) {
          spdBtn.disabled = true;
          spdBtn.textContent = 'MAX 155%';
        }
        const row = spdBtn.closest('.stat-row');
        if (row) {
          const small = row.querySelector('small');
          const wantDesc = '+1.5% SPD (Trần 155%)';
          if (small && small.textContent !== wantDesc) {
            small.textContent = wantDesc;
          }
        }
      }

      if (!bodyEl.querySelector('#v193-ark-balance-note')) {
        const note = document.createElement('div');
        note.id = 'v193-ark-balance-note';
        note.style.cssText = 'margin-top:6px;font-size:11px;opacity:0.82;color:#a8e6cf;';
        note.textContent = '⚖️ Chuẩn ARK v1.9.3: +1 điểm/cấp • Trần Tốc Độ 155% • Điểm cộng cân bằng Lv.300–500.';
        bodyEl.appendChild(note);
      }
    }
  }

  // ==========================================================================
  // 6. HOOK DUY NHẤT VÀO VÒNG LẶP CẬP NHẬT (`KNG.PixelFxVFX.update`)
  //    (KHÔNG bọc thêm `KNG.Render.render()`)
  // ==========================================================================
  function hookPixelFxUpdateLoop() {
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    if (!pfx || typeof pfx.update !== 'function' || pfx._v193Hooked) return;

    const origUpdate = pfx.update;
    pfx.update = function v193MainUpdate(dt, state) {
      if (state) {
        _liveState = state;
        // 1. Khóa cứng Bù nhìn Tập Luyện tại Trại trước & sau update
        lockCampTrainingDummies(state);
        // 2. Đồng bộ EXP quái vừa bị hạ gục theo lv & sizeTier
        syncDeadMobKillExp(state);
        // 3. Cân bằng thú thuần (1 lần) & chỉ số/điểm cấp người chơi
        rebalanceExistingPetsOnce(state);
        syncPlayerStatsAndLevelPoints(state);
        // 4. Kiểm tra DOM modal theo chu kỳ 150ms (chỉ khi modal đang mở)
        tickModalDomThrottled(state);
      }

      const res = origUpdate.call(this, dt, state);

      if (state) {
        // Ghim lại lần cuối sau mọi cập nhật nội bộ để bảo đảm 0% trôi
        lockCampTrainingDummies(state);
      }
      return res;
    };

    pfx._v193Hooked = true;
  }

  // ==========================================================================
  // 7. KHỞI TẠO & XUẤT API CÔNG KHAI (`window.KNG.HotfixV193`)
  // ==========================================================================
  function installAll() {
    installZeroShadowBlurGuard();
    deduplicateV189WithV190();
    patchDomesticPetStatCoefficients();
    patchExpCurveSystems();
    normalizeCreatureBaseExpBySizeTier();
    hookPixelFxUpdateLoop();
  }

  installAll();

  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installAll, { once: true });
    }
  }
  if (typeof root.addEventListener === 'function') {
    root.addEventListener('load', installAll, { once: true });
  }

  KNG.HotfixV193 = {
    _installed: true,
    version: VERSION,
    CONFIG: CONFIG,
    installAll: installAll,
    lockCampTrainingDummies: lockCampTrainingDummies,
    getPlayerExpRequired: getPlayerExpRequiredV193,
    applyPlayerExp: applyPlayerExpV193,
    computeBalancedMobKillExp: computeBalancedMobKillExp,
    effectivePlayerStatPts: effectivePlayerStatPts,
    getMetrics: function () {
      return Object.assign({}, metrics);
    }
  };
  root.HotfixV193 = KNG.HotfixV193;
})(typeof window !== 'undefined' ? window : globalThis);