/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — SELF-PATCHING HOTFIX MODULE v1.8.9 (GAMEPLAY & AI)
 * File: data/models/hotfix_v185_gameplay_ai.js
 * ============================================================================
 * Cơ chế: Module Vá Nóng Tự Động Hook (nhúng thẻ <script> vào cuối index.html
 * sau js/taming.js, js/render.js và js/game.js — không cần sửa thủ công file gốc).
 *
 * Giải quyết triệt để 2 nhóm lỗi Gameplay & AI Sinh Vật:
 *
 *  [1] TẬP TÍNH NGỦ NGHỈ SINH HỌC NGÀY/ĐÊM (BIOLOGICAL DAY/NIGHT SLEEP AI):
 *      - Phân loại tập tính sinh học cho toàn bộ loài trong data/creatures.js:
 *        + Diurnal (hoạt động ban ngày — đa số khủng long, thú thảo nguyên,
 *          thú bay): Ban ngày tỉnh táo 100%, KHÔNG tự lăn ra ngủ; chỉ tìm chỗ
 *          ngủ dài vào Ban Đêm (hoặc khi bị bắn thuốc mê đầy thanh Torpor).
 *        + Nocturnal (hoạt động ban đêm — emperor_scorp, swamp_spider, raptor,
 *          deinonychus, dilo, compy, sabertooth, cave_bear, giant_frog, sarco,
 *          tusoteuthis, electric_ray, lava_beetle, chrono_raptor, boss_arachne,
 *          boss_wendigo): Ban đêm đi săn/tuần tra tỉnh táo, chỉ ngủ nghỉ vào
 *          ban ngày khi không có mục tiêu.
 *      - Quy tắc riêng cho Thú Thuần Phục (tamed):
 *        + Khi ở lệnh Đứng Yên (stay / passive / neutral) vào ban ngày, thú
 *          thuần KHÔNG tự ngủ dài (giữ tư thế đứng thở tự nhiên, thi thoảng
 *          liếc đầu); chỉ cho phép chợp mắt nghỉ ngắn 15–20s khi vừa giao tranh
 *          xong, hoặc ngủ dài khi trời chuyển sang Ban Đêm (với loài ngủ đêm).
 *        + Tỉnh giấc tức thì (0s delay): Bất kỳ thú hoang hay thú thuần nào
 *          đang ngủ tự nhiên (không phải ngất Torpor) hễ bị đánh trúng, nghe
 *          còi chỉ huy hoặc chủ nhân/đồng minh bị tấn công sẽ bật dậy phản ứng
 *          và chiến đấu ngay lập tức.
 *
 *  [2] THÁI ĐỘ CHIẾN ĐẤU MẶC ĐỊNH KHI THUẦN HÓA = TỰ VỆ PHẢN CÔNG ('neutral'):
 *      - Hook toàn bộ điểm hoàn tất thuần hóa & nở trứng (Taming.createPetRecord,
 *        Taming.feedSleeping, Taming.createBredEgg + bộ quét pet mới gia nhập
 *        state.pets): mọi sinh vật mới thuần hóa hoặc nở trứng mặc định có
 *        combatStance = 'neutral' (Trung Lập / Tự Vệ Phản Công) thay vì passive.
 *      - Đảm bảo hành vi chuẩn 'neutral':
 *        + Khi bình yên: đứng yên hoặc đi theo chủ bình thường, không tự chạy
 *          lung tung đánh thú hiền xung quanh.
 *        + Khi có biến: hễ bản thân con thú bị tấn công, HOẶC người chơi (chủ
 *          nhân) bị kẻ địch đánh trúng, HOẶC thú đồng minh gần đó bị đánh ->
 *          lập tức tỉnh dậy (0s delay) và lao vào phản công kẻ địch cho tới khi
 *          hạ gục mục tiêu hoặc được chủ huýt còi thu về.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.HotfixV185GameplayAI && KNG.HotfixV185GameplayAI._installed) {
    return;
  }

  const VERSION = '1.8.9';

  // ==========================================================================
  // 0. PHÂN LOẠI TẬP TÍNH NGÀY / ĐÊM CHO TOÀN BỘ LOÀI TRONG data/creatures.js
  // ==========================================================================
  const NOCTURNAL_SPECIES = new Set([
    'emperor_scorp',
    'swamp_spider',
    'raptor',
    'deinonychus',
    'dilo',
    'compy',
    'sabertooth',
    'cave_bear',
    'giant_frog',
    'sarco',
    'tusoteuthis',
    'electric_ray',
    'lava_beetle',
    'chrono_raptor',
    'boss_arachne',
    'boss_wendigo'
  ]);

  const DIURNAL_SPECIES = new Set([
    'dodo',
    'pachy',
    'parasaur',
    'stego',
    'triceratops',
    'elk',
    'woolly_rhino',
    'mammoth',
    'ankylosaurus',
    'allosaurus',
    'carno',
    'spinosaurus',
    'trex',
    'coelacanth',
    'giant_beaver',
    'giant_turtle',
    'megalodon',
    'plesiosaur',
    'terror_bird',
    'pteranodon',
    'argentavis',
    'quetzal',
    'fire_drake',
    'ice_wyvern',
    'recon_drone',
    'aether_trike',
    'mecha_stego',
    'cyber_ptera',
    'mecha_megalodon',
    'mecha_spino',
    'aether_rex',
    'boss_ignis_rex',
    'boss_chronos_prime',
    'boss_leviathan'
  ]);

  // Hằng số thời gian & bán kính phản ứng AI
  const POST_COMBAT_NAP_MIN_SEC = 15;   // Nghỉ ngắn sau giao tranh tối thiểu 15s
  const POST_COMBAT_NAP_MAX_SEC = 20;   // Nghỉ ngắn sau giao tranh tối đa 20s
  const POST_COMBAT_WINDOW_SEC = 14;    // Cửa sổ nhận diện "vừa giao tranh xong"
  const TAMED_NIGHT_SLEEP_DELAY = 9.0;  // Đứng yên ổn định 9s vào ban đêm mới đi ngủ dài
  const WILD_SLEEP_CALM_BASE = 7.5;     // Thời gian yên ắng tối thiểu trước khi thú hoang ngủ
  const THREAT_MEMORY_SEC = 10.0;       // Ghi nhớ kẻ tấn công trong 10s
  const NEUTRAL_DEFEND_OWNER_R = 640;   // Bán kính thú trung lập lao ra bảo vệ chủ nhân
  const NEUTRAL_DEFEND_ALLY_R = 540;    // Bán kính thú trung lập hỗ trợ đồng minh bị đánh
  const NEUTRAL_SELF_DEFEND_R = 680;    // Bán kính tự vệ khi bản thân con thú bị đánh
  const ATTACKER_INFER_R = 260;         // Bán kính dò kẻ tấn công nếu damage đến từ charge/AoE

  const metrics = {
    version: VERSION,
    nocturnalCount: NOCTURNAL_SPECIES.size,
    diurnalCount: DIURNAL_SPECIES.size,
    daySleepBlockedTamed: 0,
    daySleepBlockedWild: 0,
    nightSleepEnteredWild: 0,
    daySleepEnteredNocturnal: 0,
    postCombatNapsStarted: 0,
    instantWakeups: 0,
    defaultNeutralApplied: 0,
    neutralRetaliations: 0,
    inferredThreatLinks: 0
  };

  function hashString(str) {
    const s = String(str || '0');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function getSpeciesId(entityOrSpec) {
    if (!entityOrSpec) return '';
    if (typeof entityOrSpec === 'string') return entityOrSpec.toLowerCase();
    return String(
      entityOrSpec.creatureId ||
      (entityOrSpec.spec && entityOrSpec.spec.id) ||
      entityOrSpec.id ||
      ''
    ).toLowerCase();
  }

  /**
   * Trả về 'nocturnal' hoặc 'diurnal' cho bất kỳ sinh vật / spec nào.
   */
  function getCircadianType(entityOrSpec) {
    const id = getSpeciesId(entityOrSpec);
    if (NOCTURNAL_SPECIES.has(id)) return 'nocturnal';
    if (DIURNAL_SPECIES.has(id)) return 'diurnal';
    if (id.indexOf('spider') !== -1 || id.indexOf('scorp') !== -1 || id.indexOf('raptor') !== -1 || id.indexOf('arachne') !== -1) {
      return 'nocturnal';
    }
    return 'diurnal';
  }

  function isNocturnal(entityOrSpec) {
    return getCircadianType(entityOrSpec) === 'nocturnal';
  }

  /**
   * Phân biệt chính xác giữa Ngất do thuốc mê (Torpor KO / EMP) và Ngủ sinh học tự nhiên.
   * KHÔNG BAO GIỜ đánh thức nhầm thú đang bị bắn thuốc mê thuần hóa!
   */
  function isTorporOrEmpKO(entity) {
    if (!entity) return false;
    if (entity.hackable || (entity.emp || 0) >= 100) return true;
    if (entity.sleeping && ((entity.torpor || 0) > 0 || (entity.wakeupSec || 0) > 0)) return true;
    return false;
  }

  function isValidHostileEntity(ent, state) {
    if (!ent || ent.dead || ent.isDummy || ent.immovable) return false;
    if (isTorporOrEmpKO(ent) || ent.sleeping || ent.hackable) return false;
    if (state && Array.isArray(state.entities) && state.entities.indexOf(ent) === -1) return false;
    return true;
  }

  function dist2D(ax, ay, bx, by) {
    return Math.hypot((bx || 0) - (ax || 0), (by || 0) - (ay || 0));
  }

  /**
   * Gắn siêu dữ liệu tập tính ngày/đêm trực tiếp vào data/creatures.js (CREATURES / CREATURE_MAP / BOSSES)
   */
  function annotateCreatureCatalog() {
    if (Array.isArray(KNG.CREATURES)) {
      for (let i = 0; i < KNG.CREATURES.length; i++) {
        const sp = KNG.CREATURES[i];
        if (sp && sp.id) {
          sp.circadian = getCircadianType(sp.id);
          sp.isNocturnal = sp.circadian === 'nocturnal';
        }
      }
    }
    if (KNG.CREATURE_MAP) {
      Object.keys(KNG.CREATURE_MAP).forEach(function (id) {
        const sp = KNG.CREATURE_MAP[id];
        if (sp) {
          sp.circadian = getCircadianType(id);
          sp.isNocturnal = sp.circadian === 'nocturnal';
        }
      });
    }
    if (KNG.BOSSES) {
      Object.keys(KNG.BOSSES).forEach(function (id) {
        const b = KNG.BOSSES[id];
        if (b) {
          b.circadian = getCircadianType(id);
          b.isNocturnal = b.circadian === 'nocturnal';
        }
      });
    }
  }

  // ==========================================================================
  // 1. ĐÁNH THỨC TỨC THÌ (0s DELAY) CHO THÚ HOANG & THÚ THUẦN
  // ==========================================================================
  function wakeEntityInstantly(actor, reason) {
    if (!actor || isTorporOrEmpKO(actor)) return false;
    const wasAsleep = !!(actor.resting || actor._bioNaturalSleep || actor.isSleeping || (actor.sleeping && !isTorporOrEmpKO(actor)));
    actor.resting = false;
    actor._bioNaturalSleep = false;
    actor._napRemainSec = 0;
    actor._bioCalmSec = 0;
    actor.stayIdleSec = 0;
    actor._sleepSpotX = undefined;
    actor._sleepSpotY = undefined;
    if (actor.isSleeping) actor.isSleeping = false;
    if (actor.sleeping && !isTorporOrEmpKO(actor)) actor.sleeping = false;
    if (wasAsleep) {
      actor.wakeUpT = 0.22;
      actor.aiScanCd = 0;
      actor.reactionDelay = 0;
      actor._lastWakeReason = reason || 'alert';
      metrics.instantWakeups++;
      return true;
    }
    return false;
  }

  // ==========================================================================
  // 2. BỘ PHÁT HIỆN TẤN CÔNG TOÀN DIỆN (BẮT CẢ CHARGE / AOE / PROJECTILE)
  // ==========================================================================
  function inferNearestAttacker(targetX, targetY, state, preferredTargetRef) {
    if (!state || !Array.isArray(state.entities)) return null;
    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (!isValidHostileEntity(e, state)) continue;
      const d = dist2D(targetX, targetY, e.x, e.y);
      if (d > ATTACKER_INFER_R * (e.scale || 1)) continue;

      const isTargetingUs = !!(
        (e.aiTarget && e.aiTarget.ref === preferredTargetRef) ||
        e.combatTarget === preferredTargetRef ||
        e.chargeState
      );
      const isActivelyAttacking = !!(e.lungeT > 0 || e.attackT > 0 || e.chargeState || e.provoked > 0);
      const isPassiveDocile = !!(e.spec && e.spec.diet === 'passive' && !(e.provoked > 0) && !isTargetingUs);
      if (isPassiveDocile) continue;

      const score = d - (isTargetingUs ? 180 : 0) - (isActivelyAttacking ? 90 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  let _lastPlayerHp = null;

  function detectAndBroadcastThreats(state) {
    if (!state || !state.player) return;
    const p = state.player;
    const nowT = typeof state.time === 'number' ? state.time : 0;

    // A. Kiểm tra người chơi vừa nhận sát thương (kể cả từ Charge / AoE không ghi lastPlayerAttacker)
    const playerLostHp = (_lastPlayerHp !== null && typeof p.hp === 'number' && p.hp < _lastPlayerHp - 0.1);
    const playerFlashed = (p.hitFlash || 0) > 0.06;
    if (playerLostHp || playerFlashed) {
      const hasFreshPlayerAttacker = !!(
        state.lastPlayerAttacker &&
        state.lastPlayerAttacker.ref &&
        (nowT - (state.lastPlayerAttacker.at || 0)) < 1.2 &&
        isValidHostileEntity(state.lastPlayerAttacker.ref, state)
      );
      if (!hasFreshPlayerAttacker) {
        const inferred = inferNearestAttacker(p.x, p.y, state, p);
        if (inferred) {
          state.lastPlayerAttacker = { ref: inferred, at: nowT };
          metrics.inferredThreatLinks++;
        }
      }
    }
    if (typeof p.hp === 'number') _lastPlayerHp = p.hp;

    // B. Kiểm tra từng thú thuần trong zone hiện tại có vừa nhận sát thương không
    const pets = state.pets || [];
    for (let i = 0; i < pets.length; i++) {
      const pt = pets[i];
      if (!pt || pt.zoneId !== state.zoneId || pt.hp <= 0) continue;
      const petLostHp = (typeof pt._v185PrevHp === 'number' && pt.hp < pt._v185PrevHp - 0.1);
      const petFlashed = (pt.hitFlash || 0) > 0.06;
      if (petLostHp || petFlashed) {
        pt.lastCombatAt = nowT;
        wakeEntityInstantly(pt, 'pet_damaged');
        const hasFreshPetAttacker = !!(
          pt.lastAttacker &&
          pt.lastAttacker.ref &&
          (nowT - (pt.lastAttacker.at || 0)) < 1.2 &&
          isValidHostileEntity(pt.lastAttacker.ref, state)
        );
        if (!hasFreshPetAttacker) {
          const inferred = inferNearestAttacker(pt.x, pt.y, state, pt);
          if (inferred) {
            pt.lastAttacker = { ref: inferred, at: nowT };
            state.lastPetAttacker = { ref: inferred, at: nowT, victimUid: pt.uid, victimX: pt.x, victimY: pt.y };
            metrics.inferredThreatLinks++;
          }
        } else if (!state.lastPetAttacker || (nowT - (state.lastPetAttacker.at || 0)) > 0.8) {
          state.lastPetAttacker = {
            ref: pt.lastAttacker.ref,
            at: nowT,
            victimUid: pt.uid,
            victimX: pt.x,
            victimY: pt.y
          };
        }
      }
      pt._v185PrevHp = pt.hp;
    }
  }

  // ==========================================================================
  // 3. QUẢN LÝ TRẠNG THÁI MẶC ĐỊNH 'neutral' & PHẢN CÔNG TỰ VỆ CHO THÚ THUẦN
  // ==========================================================================
  const _seenPetUids = new Set();

  function ensureDefaultNeutralForNewPets(state) {
    const pets = state && state.pets;
    if (!Array.isArray(pets)) return;
    for (let i = 0; i < pets.length; i++) {
      const pt = pets[i];
      if (!pt) continue;
      const uid = pt.uid || ('idx_' + i);
      if (!_seenPetUids.has(uid)) {
        _seenPetUids.add(uid);
        // Nếu pet vừa mới tạo/nở trứng/thuần hóa và chưa bị người chơi chỉnh tay sang passive -> khóa 'neutral'
        if (!pt._v185ManualStance && (!pt.combatStance || pt.combatStance === 'passive')) {
          pt.combatStance = 'neutral';
          pt.stance = 'neutral';
          pt.behavior = 'neutral';
          metrics.defaultNeutralApplied++;
        }
      }
    }
  }

  function resolveNeutralThreatForPet(pet, state, nowT) {
    const p = state.player;

    // Ưu tiên 1: Bản thân con thú bị tấn công
    if (pet.lastAttacker && pet.lastAttacker.ref && (nowT - (pet.lastAttacker.at || 0)) <= THREAT_MEMORY_SEC) {
      const ref = pet.lastAttacker.ref;
      if (isValidHostileEntity(ref, state) && dist2D(pet.x, pet.y, ref.x, ref.y) <= NEUTRAL_SELF_DEFEND_R) {
        return ref;
      }
    }

    // Ưu tiên 2: Người chơi (chủ nhân) bị kẻ địch đánh trúng
    if (state.lastPlayerAttacker && state.lastPlayerAttacker.ref && (nowT - (state.lastPlayerAttacker.at || 0)) <= THREAT_MEMORY_SEC) {
      const ref = state.lastPlayerAttacker.ref;
      if (isValidHostileEntity(ref, state)) {
        const dPet = dist2D(pet.x, pet.y, ref.x, ref.y);
        const dOwner = p ? dist2D(p.x, p.y, ref.x, ref.y) : dPet;
        if (dPet <= NEUTRAL_DEFEND_OWNER_R || dOwner <= NEUTRAL_DEFEND_OWNER_R) {
          return ref;
        }
      }
    }

    // Ưu tiên 3: Thú đồng minh trong đàn gần đó bị kẻ địch đánh trúng
    if (state.lastPetAttacker && state.lastPetAttacker.ref && (nowT - (state.lastPetAttacker.at || 0)) <= THREAT_MEMORY_SEC) {
      const ref = state.lastPetAttacker.ref;
      if (isValidHostileEntity(ref, state)) {
        const vx = typeof state.lastPetAttacker.victimX === 'number' ? state.lastPetAttacker.victimX : ref.x;
        const vy = typeof state.lastPetAttacker.victimY === 'number' ? state.lastPetAttacker.victimY : ref.y;
        const dAlly = dist2D(pet.x, pet.y, vx, vy);
        const dEnemy = dist2D(pet.x, pet.y, ref.x, ref.y);
        if (dAlly <= NEUTRAL_DEFEND_ALLY_R || dEnemy <= NEUTRAL_DEFEND_ALLY_R) {
          return ref;
        }
      }
    }

    return null;
  }

  // ==========================================================================
  // 4. VÒNG LẶP AI NGỦ NGHỈ SINH HỌC NGÀY/ĐÊM + PHẢN CÔNG TRUNG LẬP
  // ==========================================================================
  let _lastTickWallMs = 0;

  function tickBiologicalSleepAndNeutralAI(state) {
    if (!state || !state.player) return;

    const wallNow = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const dt = _lastTickWallMs > 0 ? Math.min(0.1, Math.max(0.001, (wallNow - _lastTickWallMs) / 1000)) : 0.016;
    _lastTickWallMs = wallNow;

    const nowT = typeof state.time === 'number' ? state.time : (wallNow / 1000);
    const isNight = !!state.isNight;
    const p = state.player;

    // Bước 1: Đảm bảo pet mới thuần hóa / nở trứng có stance 'neutral'
    ensureDefaultNeutralForNewPets(state);

    // Bước 2: Phát hiện sát thương mới lên chủ nhân & đàn thú (bắt cả charge/AoE)
    detectAndBroadcastThreats(state);

    // Bước 3: Điều phối Tập Tính Ngủ Sinh Học & Tự Vệ Phản Công cho THÚ THUẦN (state.pets)
    const pets = state.pets || [];
    for (let i = 0; i < pets.length; i++) {
      const pet = pets[i];
      if (!pet || pet.zoneId !== state.zoneId || pet.hp <= 0) continue;

      // Thú đang ngủ / ngất KO tuyệt đối không tự đánh hay phản công
      if (pet.sleeping || pet.isSleeping || isTorporOrEmpKO(pet)) {
        pet.aiTarget = null;
        pet.combatTarget = null;
        pet.whistleTarget = null;
        pet.chargeState = null;
        pet.windupT = 0;
        pet.castState = null;
        pet.lungeT = 0;
        pet.attackT = 0;
        pet.vx = 0;
        pet.vy = 0;
        continue;
      }
      if (pet.whistleTarget && (pet.whistleTarget.dead || pet.whistleTarget.sleeping || pet.whistleTarget.hackable)) {
        pet.whistleTarget = null;
        pet.aiTarget = null;
        pet.combatTarget = null;
      }
      if (pet.aiTarget && pet.aiTarget.ref && (pet.aiTarget.ref.dead || pet.aiTarget.ref.sleeping || pet.aiTarget.ref.hackable)) {
        pet.aiTarget = null;
        pet.combatTarget = null;
      }
      // Thú đang được cưỡi luôn tỉnh táo 100%
      if (state.mounted && state.activePet && state.activePet.uid === pet.uid) {
        wakeEntityInstantly(pet, 'mounted');
        continue;
      }

      const stance = pet.combatStance || 'neutral';
      const moveMode = pet.moveMode || 'follow';
      const nocturnal = isNocturnal(pet);

      // 3A. Xử lý hành vi chuẩn 'neutral' (Tự Vệ Phản Công)
      if (stance === 'neutral') {
        // Loại bỏ mục tiêu không hợp lệ (đã chết, bị bắn thuốc mê KO, dummy, hoặc thú hiền không hề đánh ai)
        if (pet.combatTarget) {
          const ct = pet.combatTarget;
          const isUnprovokedPassive = !!(
            ct.spec && ct.spec.diet === 'passive' &&
            !(ct.provoked > 0) &&
            (!pet.lastAttacker || pet.lastAttacker.ref !== ct) &&
            (!state.lastPlayerAttacker || state.lastPlayerAttacker.ref !== ct) &&
            (!state.lastPetAttacker || state.lastPetAttacker.ref !== ct)
          );
          if (!isValidHostileEntity(ct, state) || isUnprovokedPassive) {
            pet.combatTarget = null;
          }
        }

        const threat = resolveNeutralThreatForPet(pet, state, nowT);
        if (threat) {
          const prevTarget = pet.combatTarget;
          pet.combatTarget = threat;
          pet.target = threat;
          pet.lastCombatAt = nowT;
          pet._wasInCombat = true;
          // Tỉnh giấc tức thì (0s delay) & xóa scan cooldown để lao vào đánh ngay lập tức!
          wakeEntityInstantly(pet, 'neutral_defend');
          pet.aiScanCd = 0;
          pet.reactionDelay = 0;
          if (prevTarget !== threat) {
            metrics.neutralRetaliations++;
          }
          continue;
        }
      }

      // Nếu đang có mục tiêu chiến đấu hoặc đang di chuyển -> tỉnh táo 100%
      if ((pet.combatTarget && isValidHostileEntity(pet.combatTarget, state)) || pet.moving || moveMode !== 'stay') {
        if (pet.combatTarget && isValidHostileEntity(pet.combatTarget, state)) {
          pet._wasInCombat = true;
          pet.lastCombatAt = nowT;
        }
        wakeEntityInstantly(pet, 'active_move_or_combat');
        continue;
      }

      // 3B. Thú thuần đang Đứng Yên (moveMode === 'stay', stance passive/neutral/aggressive)
      // Kiểm tra xem có vừa kết thúc giao tranh để cho phép chợp mắt ngắn 15–20s không
      const secSinceCombat = nowT - (pet.lastCombatAt || -999);
      const justFinishedCombat = !!(pet._wasInCombat && secSinceCombat >= 2.0 && secSinceCombat <= POST_COMBAT_WINDOW_SEC);

      if (!isNight) {
        // ===== BAN NGÀY (THÚ THUẦN): KHÔNG BAO GIỜ NGỦ DÀI! =====
        if (justFinishedCombat && !(pet._napUsedForCombatAt === pet.lastCombatAt)) {
          // Cho phép 1 giấc chợp mắt ngắn đúng 15–20s sau giao tranh
          const span = POST_COMBAT_NAP_MAX_SEC - POST_COMBAT_NAP_MIN_SEC;
          const dur = POST_COMBAT_NAP_MIN_SEC + (hashString(pet.uid || pet.creatureId) % (span + 1));
          pet._napRemainSec = dur;
          pet._napUsedForCombatAt = pet.lastCombatAt;
          pet._wasInCombat = false;
          pet.resting = true;
          pet._bioNaturalSleep = true;
          metrics.postCombatNapsStarted++;
        } else if ((pet._napRemainSec || 0) > 0) {
          pet._napRemainSec = Math.max(0, pet._napRemainSec - dt);
          if (pet._napRemainSec <= 0) {
            // Hết 15–20s chợp mắt -> tự bật dậy đứng thở tự nhiên!
            wakeEntityInstantly(pet, 'post_combat_nap_done');
          } else {
            pet.resting = true;
            pet._bioNaturalSleep = true;
          }
        } else {
          // Đứng yên ban ngày bình thường -> CHẶN TUYỆT ĐỐI việc js/game.js ép resting = true sau 5s!
          if (pet.resting || pet._bioNaturalSleep) {
            metrics.daySleepBlockedTamed++;
          }
          pet.resting = false;
          pet._bioNaturalSleep = false;
          pet.stayIdleSec = Math.min(pet.stayIdleSec || 0, 2.5);
        }
      } else {
        // ===== BAN ĐÊM (THÚ THUẦN) =====
        if (nocturnal) {
          // Loài hoạt động ban đêm (Raptor, Bò Cạp, Nhện...) ban đêm tỉnh táo gác trại!
          // Chỉ cho chợp mắt 15–20s nếu vừa giao tranh xong
          if (justFinishedCombat && !(pet._napUsedForCombatAt === pet.lastCombatAt)) {
            const dur = POST_COMBAT_NAP_MIN_SEC + (hashString(pet.uid || pet.creatureId) % 6);
            pet._napRemainSec = dur;
            pet._napUsedForCombatAt = pet.lastCombatAt;
            pet._wasInCombat = false;
            pet.resting = true;
            pet._bioNaturalSleep = true;
            metrics.postCombatNapsStarted++;
          } else if ((pet._napRemainSec || 0) > 0) {
            pet._napRemainSec = Math.max(0, pet._napRemainSec - dt);
            if (pet._napRemainSec <= 0) wakeEntityInstantly(pet, 'post_combat_nap_done');
          } else {
            pet.resting = false;
            pet._bioNaturalSleep = false;
            pet.stayIdleSec = Math.min(pet.stayIdleSec || 0, 2.5);
          }
        } else {
          // Loài hoạt động ban ngày (Diurnal) -> ban đêm được phép ngủ dài khi đứng yên an toàn >= 9s
          pet._bioCalmSec = (pet._bioCalmSec || 0) + dt;
          if (pet._bioCalmSec >= TAMED_NIGHT_SLEEP_DELAY) {
            pet.resting = true;
            pet._bioNaturalSleep = true;
          } else {
            pet.resting = false;
            pet.stayIdleSec = Math.min(pet.stayIdleSec || 0, 2.5);
          }
        }
      }
    }

    // Bước 4: Điều phối Tập Tính Ngủ Sinh Học Ngày/Đêm cho THÚ HOANG (state.entities)
    const entities = state.entities || [];
    for (let j = 0; j < entities.length; j++) {
      const e = entities[j];
      if (!e || e.dead || e.isDummy || e.immovable) continue;

      // Bảo toàn 100% cơ chế bắn thuốc mê Torpor KO / Hack EMP & xóa sạch trạng thái tấn công
      if (isTorporOrEmpKO(e)) {
        e.aiTarget = null;
        e.combatTarget = null;
        e.provoked = 0;
        e.lungeT = 0;
        e.attackT = 0;
        e.chargeState = null;
        e.windupT = 0;
        e.castState = null;
        e.vx = 0;
        e.vy = 0;
        e._v185PrevHp = e.hp;
        continue;
      }

      // Kiểm tra bị đánh trúng / bị khiêu khích / có mục tiêu -> TỈNH GIẤC TỨC THÌ (0s delay)!
      const tookDamage = (typeof e._v185PrevHp === 'number' && e.hp < e._v185PrevHp - 0.1) ||
        (e.hitFlash || 0) > 0.04 ||
        (nowT - (e.lastDamagedAt || -999)) < 1.5;
      const inAlertOrCombat = !!(
        tookDamage ||
        (e.provoked || 0) > 0 ||
        (e.fleeTimer || 0) > 0 ||
        e.chargeState ||
        e.aiTarget ||
        e.combatTarget
      );

      if (inAlertOrCombat) {
        wakeEntityInstantly(e, tookDamage ? 'wild_damaged' : 'wild_combat');
        e._v185PrevHp = e.hp;
        continue;
      }

      const nocturnal = isNocturnal(e);
      const shouldSleepNow = nocturnal ? !isNight : isNight;
      const distPlayer = dist2D(e.x, e.y, p.x, p.y);
      const isBoss = !!e.isBoss;
      const isCarnivore = !!(e.spec && e.spec.diet === 'carn');

      // Nếu đang trong khung giờ hoạt động sinh học -> PHẢI TỈNH TÁO 100%
      if (!shouldSleepNow) {
        if (e.resting || e._bioNaturalSleep) {
          metrics.daySleepBlockedWild++;
          wakeEntityInstantly(e, 'circadian_active_phase');
        }
        e._bioCalmSec = 0;
        e._v185PrevHp = e.hp;
        continue;
      }

      // Nếu là thú săn mồi / boss và người chơi tiến lại quá sát -> tỉnh dậy cảnh giác ngay!
      if ((isCarnivore || isBoss) && distPlayer < (isBoss ? 260 : 165)) {
        wakeEntityInstantly(e, 'predator_proximity_alert');
        e._v185PrevHp = e.hp;
        continue;
      }

      // Đang ở khung giờ nghỉ sinh học và hoàn toàn bình yên
      if (e._bioNaturalSleep && e.resting) {
        // Giữ nguyên vị trí chỗ ngủ, không tự trôi đi khi đang ngủ tự nhiên
        if (typeof e._sleepSpotX === 'number' && typeof e._sleepSpotY === 'number') {
          e.x = e._sleepSpotX;
          e.y = e._sleepSpotY;
        }
        e.moving = false;
      } else {
        e._bioCalmSec = (e._bioCalmSec || 0) + dt;
        const neededCalm = WILD_SLEEP_CALM_BASE + (hashString(e.id || e.creatureId) % 7);
        if (e._bioCalmSec >= neededCalm) {
          e.resting = true;
          e._bioNaturalSleep = true;
          e._sleepSpotX = e.x;
          e._sleepSpotY = e.y;
          e.moving = false;
          if (nocturnal) metrics.daySleepEnteredNocturnal++;
          else metrics.nightSleepEnteredWild++;
        }
      }

      e._v185PrevHp = e.hp;
    }
  }

  // ==========================================================================
  // 5. HOOK VÀO window.KNG.Taming (THUẦN HÓA, NỞ TRỨNG & CÒI CHỈ HUY)
  // ==========================================================================
  function hookTamingModule() {
    const T = KNG.Taming;
    if (!T || T._v185GameplayHooked) return false;

    // 5A. Hook T.createPetRecord -> mặc định combatStance = 'neutral'
    if (typeof T.createPetRecord === 'function') {
      const origCreatePetRecord = T.createPetRecord;
      T.createPetRecord = function patchedCreatePetRecord(spec, lv, element, effBonus, opts) {
        const rec = origCreatePetRecord.call(this, spec, lv, element, effBonus, opts);
        if (rec) {
          rec.combatStance = 'neutral';
          rec.stance = 'neutral';
          rec.behavior = 'neutral';
          rec.resting = false;
          rec._bioNaturalSleep = false;
          rec.stayIdleSec = 0;
          rec.circadian = getCircadianType(spec || rec);
          if (rec.uid) _seenPetUids.add(rec.uid);
          metrics.defaultNeutralApplied++;
        }
        return rec;
      };
    }

    // 5B. Hook T.feedSleeping -> đảm bảo thú thuần hóa xong có thái độ 'neutral'
    if (typeof T.feedSleeping === 'function') {
      const origFeedSleeping = T.feedSleeping;
      T.feedSleeping = function patchedFeedSleeping(entity, foodId, state, api, opts) {
        const prevCount = (state && Array.isArray(state.pets)) ? state.pets.length : 0;
        const res = origFeedSleeping.call(this, entity, foodId, state, api, opts);
        if (state && Array.isArray(state.pets) && state.pets.length > prevCount) {
          for (let i = prevCount; i < state.pets.length; i++) {
            const newPet = state.pets[i];
            if (newPet) {
              newPet.combatStance = 'neutral';
              newPet.stance = 'neutral';
              newPet.behavior = 'neutral';
              newPet.resting = false;
              newPet._bioNaturalSleep = false;
              newPet.stayIdleSec = 0;
              if (newPet.uid) _seenPetUids.add(newPet.uid);
            }
          }
        }
        return res;
      };
    }

    // 5C. Hook T.createBredEgg -> gắn nhãn mặc định 'neutral' khi nở
    if (typeof T.createBredEgg === 'function') {
      const origCreateBredEgg = T.createBredEgg;
      T.createBredEgg = function patchedCreateBredEgg(petA, petB, hatchMs) {
        const egg = origCreateBredEgg.call(this, petA, petB, hatchMs);
        if (egg) {
          egg.defaultCombatStance = 'neutral';
        }
        return egg;
      };
    }

    // 5D. Hook các hàm Còi Chỉ Huy -> Đánh thức tức thì (0s delay) toàn bộ thú trong tầm nghe!
    if (typeof T.whistleAttackTarget === 'function') {
      const origWhistleAtk = T.whistleAttackTarget;
      T.whistleAttackTarget = function patchedWhistleAttackTarget(pets, zoneId, px, py, target) {
        const cnt = origWhistleAtk.call(this, pets, zoneId, px, py, target);
        (pets || []).forEach(function (pt) {
          if (pt && pt.zoneId === zoneId && pt.hp > 0 && dist2D(pt.x, pt.y, px, py) <= 650) {
            wakeEntityInstantly(pt, 'whistle_attack');
            pt._v185ManualStance = true;
          }
        });
        return cnt;
      };
    }

    if (typeof T.whistleFollowAll === 'function') {
      const origWhistleFollow = T.whistleFollowAll;
      T.whistleFollowAll = function patchedWhistleFollowAll(pets, zoneId, px, py) {
        const cnt = origWhistleFollow.call(this, pets, zoneId, px, py);
        (pets || []).forEach(function (pt) {
          if (pt && pt.zoneId === zoneId && pt.hp > 0 && dist2D(pt.x, pt.y, px, py) <= 650) {
            wakeEntityInstantly(pt, 'whistle_follow');
            // Giữ trạng thái tự vệ 'neutral' khi gọi thú thu về theo chủ (tránh mất tự vệ bất ngờ)
            pt.combatStance = 'neutral';
            pt.stance = 'neutral';
            pt.behavior = 'neutral';
            pt.combatTarget = null;
          }
        });
        return cnt;
      };
    }

    if (typeof T.whistleStopPassive === 'function') {
      const origWhistleStop = T.whistleStopPassive;
      T.whistleStopPassive = function patchedWhistleStopPassive(pets, zoneId, px, py) {
        const cnt = origWhistleStop.call(this, pets, zoneId, px, py);
        (pets || []).forEach(function (pt) {
          if (pt && pt.zoneId === zoneId && pt.hp > 0 && dist2D(pt.x, pt.y, px, py) <= 650) {
            wakeEntityInstantly(pt, 'whistle_stop');
            pt._v185ManualStance = true;
          }
        });
        return cnt;
      };
    }

    if (typeof T.setFlockBehavior === 'function') {
      const origSetFlock = T.setFlockBehavior;
      T.setFlockBehavior = function patchedSetFlockBehavior(pets, opts, px, py) {
        const res = origSetFlock.call(this, pets, opts, px, py);
        (pets || []).forEach(function (pt) {
          if (!pt) return;
          wakeEntityInstantly(pt, 'flock_command');
          if (opts && opts.combatStance) {
            pt._v185ManualStance = true;
            pt.stance = opts.combatStance;
            pt.behavior = opts.combatStance;
          }
        });
        return res;
      };
    }

    // Alias bổ sung phòng trường hợp các patch khác gọi finishTaming / tameCreature
    if (typeof T.finishTaming !== 'function') {
      T.finishTaming = function (spec, lv, element, effBonus, opts) {
        return T.createPetRecord(spec, lv, element, effBonus, opts);
      };
    }

    T._v185GameplayHooked = true;
    return true;
  }

  // ==========================================================================
  // 6. HOOK VÀO PatchPart2V144.CreatureCombatAIFixer & Render.render
  // ==========================================================================
  function hookCombatAIFixer() {
    const p2 = KNG.PatchPart2V144;
    if (!p2 || !p2.CreatureCombatAIFixer || p2.CreatureCombatAIFixer._v185Hooked) return false;

    const fixer = p2.CreatureCombatAIFixer;
    if (typeof fixer.onCreatureDamaged === 'function') {
      const origOnDamaged = fixer.onCreatureDamaged;
      fixer.onCreatureDamaged = function patchedOnCreatureDamaged(victim, attacker) {
        if (victim && !isTorporOrEmpKO(victim)) {
          wakeEntityInstantly(victim, 'combat_fixer_damaged');
        }
        return origOnDamaged.call(this, victim, attacker);
      };
    }

    fixer._v185Hooked = true;
    return true;
  }

  function hookRenderLoopTick() {
    const R = KNG.Render;
    if (!R || typeof R.render !== 'function' || R._v185GameplayTickHooked) return false;

    const origRender = R.render;
    R.render = function gameplayAIWrappedRender(ctx, state, vw, vh) {
      if (state) {
        try {
          tickBiologicalSleepAndNeutralAI(state);
        } catch (err) {
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[HotfixV185GameplayAI] Non-fatal tick error:', err);
          }
        }
      }
      return origRender.apply(this, arguments);
    };

    R._v185GameplayTickHooked = true;
    return true;
  }

  // ==========================================================================
  // 7. TỰ ĐỘNG KÍCH HOẠT HOOK & PUBLIC API (window.KNG.HotfixV185GameplayAI)
  // ==========================================================================
  function installAll() {
    annotateCreatureCatalog();
    hookTamingModule();
    hookCombatAIFixer();
    hookRenderLoopTick();
  }

  installAll();

  if (typeof root.addEventListener === 'function') {
    root.addEventListener('DOMContentLoaded', installAll, { once: true });
    root.addEventListener('load', installAll, { once: true });
  }

  KNG.HotfixV185GameplayAI = {
    _installed: true,
    version: VERSION,
    installAll: installAll,
    NOCTURNAL_SPECIES: NOCTURNAL_SPECIES,
    DIURNAL_SPECIES: DIURNAL_SPECIES,
    getCircadianType: getCircadianType,
    isNocturnal: isNocturnal,
    isTorporOrEmpKO: isTorporOrEmpKO,
    wakeEntityInstantly: wakeEntityInstantly,
    tick: tickBiologicalSleepAndNeutralAI,
    getMetrics: function () {
      return Object.assign({}, metrics, {
        trackedPets: _seenPetUids.size
      });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);


