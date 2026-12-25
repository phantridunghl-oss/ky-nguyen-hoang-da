/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — HOTFIX ALL-IN-ONE v1.9.0 (ARK STANDARD)
 * Đường dẫn lưu file: data/models/hotfix_v190_all_in_one_ark_fix.js
 * Thứ tự nạp: Đặt ở CUỐI CÙNG trong index.html (ngay trước thẻ </body>)
 * ============================================================================
 * Khắc phục triệt để 6 lỗi thực tế (100% độc lập, không sửa trực tiếp game.js):
 *  1. Sửa triệt để kẹt tia ngắm xanh & khóa chiêu (SkillAim + hotfix_v187 + game.js):
 *     - Vô hiệu hóa sạch vòng ngắm treo của `SkillAim` (vá alias `SkillAim.aimState = SkillAim.state`
 *       và khóa cờ `_dispatching` trên listener ngắm treo trong khi vẫn giữ nguyên 100%
 *       VFX Anchor Sync của `PixelFxVFX`).
 *     - Fail-safe Auto-Release & Safety Reset: tự động xóa sạch mọi cờ ngắm kẹt nếu không còn
 *       phím/chuột/touch nào đang giữ, giữ quá 4.5s, bấm chuột trái, nhấn Esc, nhả phím `keyup`
 *       trên `window`, mất tiêu điểm (`blur`) hoặc mở modal.
 *     - Bảo đảm tung mượt 100% chiêu Tướng (`Q`) + chiêu Thú (`Chuột trái / Chuột phải / Q / R`).
 *  2. Sửa lỗi Thú không cộng cân nặng Người khi đang cưỡi (Chuẩn ARK):
 *     - Vá `ArkHudOverhaul.renderArkPetLiveStatsHtml` & đồng bộ live 120ms chỉ số `pet_weight`
 *       ở Cột Phải bảng CHỈ SỐ của thú: khi đang cưỡi đúng con thú đó (`state.mounted &&
 *       state.activePet && state.activePet.uid === pet.uid`), hiển thị chính xác Tổng Cân
 *       theo `ArkWeightStats.getMountWeightBreakdownARK` (`Túi thú + Túi & Trang bị Người cưỡi`),
 *       bật cảnh báo đỏ quá tải ngay khi vượt `maxWeight`.
 *  3. Cầu nối chuẩn hóa 100% 14 Model Thú Mới & chống xác tàng hình (`isCorpse`):
 *     - Tự động nạp dự phòng 14 file model mới (nếu thẻ `<script src="data/models/=1.8.9">`
 *       trong `index.html` bị lỗi đường dẫn) và chuẩn hóa đầy đủ cấu trúc vào `ModelEngine`.
 *     - Chuẩn hóa chữ ký `drawFrame(ctx, dir, frameName, pal, spec)`, ánh xạ `'ko_down' -> 'sleep'`
 *       và tự động fallback xoay xác 90° nằm ngang nếu model thiếu frame xác (chấm dứt cảnh
 *       `rock_drake` chết chỉ còn bóng đen!).
 *  4. Ép chặt Yên Cưỡi hạ xuống ôm khít sống lưng (`Velociraptor` & mọi loài):
 *     - Can thiệp trực tiếp vào cả `ModelEngine.computeBodyTransform` LẪN `ModelEngine.drawLockedSaddle`.
 *     - Quét pixel mặt lưng đục thực tế trên sprite (cả sprite sheet lẫn model `drawLive`) và hạ
 *       trực tiếp `tf.saddle.y` (kéo theo `riderY`) chìm sâu +3px..+4.5px vào phần thân đục.
 *  5. Giảm tốc độ mất máu & choáng khi đói thấp xuống hợp lý như ARK:
 *     - Người chơi khi `food <= 0`: chỉ mất ~`0.2% MaxHP + 0.4` mỗi giây (thay vì `1.2% MaxHP + 1.5`/s)
 *       và giảm mạnh tốc độ tăng choáng đói (`0.35/s` thay vì `1.8/s`).
 *     - Thú thuần khi `food <= 0`: chỉ rút ~`0.08% MaxHP` mỗi giây (chậm hơn 10 lần hiện tại).
 *  6. Chuẩn hóa tương tác Người <-> Thú y hệt ARK PC & Mobile:
 *     - Đứng gần thú thuần: `E` = Lên cưỡi ngay (hoặc mở Kho nếu loài nhỏ không cưỡi được);
 *       `F` = Mở trực tiếp Kho & Bảng Chỉ Số thú gần/đang nhìn nhất; Giữ `E` (`>=300ms`) = Radial Wheel.
 *     - Đang ngồi cưỡi thú: `F` = Mở thẳng Kho & Chỉ số thú đang cưỡi; `Space` (PC) hoặc nút
 *       `🪽 Bay` (Mobile) = Cất cánh / Hạ cánh thú bay; `E` = Xuống yên.
 *     - Thú thuần đứng nghỉ có phản ứng tự nhiên quay đầu liếc nhìn chủ khi chủ lại gần.
 * ============================================================================
 */
(function (root) {
  'use strict';

  const VERSION = '1.9.0-all-in-one';
  const KNG = (root.KNG = root.KNG || {});
  const KEYBIND_STORAGE_KEY = 'KNG_KEYBINDS';

  if (KNG.HotfixV190 && KNG.HotfixV190._installed) return;

  // ==========================================================================
  // 0. TRẠNG THÁI DÙNG CHUNG & HÀM TIỆN ÍCH AN TOÀN
  // ==========================================================================
  let _liveState = null;
  let _lastInspectedPet = null;
  let _internalDispatchDepth = 0;
  let _stylesInjected = false;
  let _listenersBound = false;

  const _heldKeys = new Set();
  const _heldMouseButtons = new Set();
  const _activePointers = new Set();

  const AIM_FAILSAFE_MAX_MS = 4500;
  const AIM_RELEASE_GRACE_MS = 140;
  const PET_INTERACT_RANGE = 155;
  const PET_GLANCE_RANGE = 165;

  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now)
      ? performance.now()
      : Date.now();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function round1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function fmtWeight(v) {
    const r = round1(v);
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  }

  function isModalOpen() {
    if (typeof document === 'undefined') return false;
    const modal = document.getElementById('modal') || document.getElementById('modal-overlay');
    return !!(modal && !modal.classList.contains('hidden'));
  }

  function closeModalSafe() {
    if (typeof document === 'undefined') return false;
    const closeBtn = document.getElementById('modal-close') ||
      document.querySelector('#modal .modal-close, #modal-overlay .modal-close');
    if (closeBtn) {
      closeBtn.click();
      return true;
    }
    return false;
  }

  function isTextInputTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
  }

  function isListeningForKeybind() {
    if (typeof document === 'undefined') return false;
    const body = document.getElementById('modal-body');
    if (!body) return false;
    return !!body.querySelector('.kb-listening, [data-kb-listening="1"]');
  }

  function getActiveSpec(pet) {
    if (!pet) return null;
    return pet.spec || (KNG.CREATURE_MAP && KNG.CREATURE_MAP[pet.creatureId]) || null;
  }

  function isMountedFlyer(st) {
    if (!st || !st.mounted || !st.activePet) return false;
    const pet = st.activePet;
    const sp = getActiveSpec(pet);
    return !!(
      (sp && (sp.habitat === 'air' || sp.canFly || sp.flyer)) ||
      pet.habitat === 'air' ||
      pet.canFly
    );
  }

  function canRidePet(pet) {
    if (!pet) return false;
    const sp = getActiveSpec(pet) || {};
    if (typeof KNG.canSpeciesRide === 'function') {
      try { return !!KNG.canSpeciesRide(sp, pet); } catch (_) {}
    }
    if (sp.rideable === false || sp.shoulderPet || sp.sizeTier === 0) return false;
    return true;
  }

  function hasDistinctBioSkill(st) {
    if (!st || !st.mounted || !st.activePet) return false;
    const sp = getActiveSpec(st.activePet);
    if (!sp) return false;
    return !!(
      sp.bioSkill ||
      sp.secondarySkill ||
      (typeof KNG.getCreatureBioSkill === 'function' && KNG.getCreatureBioSkill(sp, st.activePet))
    );
  }

  function getBindCode(action, fallback) {
    if (action === 'fly') return 'Space';
    const v187 = KNG.HotfixV187KeybindRemap || KNG.HotfixV187;
    if (v187 && typeof v187.getBind === 'function') {
      try {
        const b = v187.getBind(action);
        if (b) return b;
      } catch (_) {}
    }
    return fallback;
  }

  /**
   * Di cư phím Bay trong localStorage sang 'Space' (chuẩn ARK PC) để hotfix_v187
   * không còn chặn mất phím F dùng cho mở Kho & Chỉ Số Thú!
   */
  function migrateArkFlyKeybindToSpace() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(KEYBIND_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) || {}) : {};
      if (!parsed.fly || parsed.fly === 'KeyF') {
        parsed.fly = 'Space';
        localStorage.setItem(KEYBIND_STORAGE_KEY, JSON.stringify(parsed));
      }
    } catch (_) {}
  }

  function injectV190Styles() {
    if (_stylesInjected || typeof document === 'undefined' || !document.head) return;
    _stylesInjected = true;
    const style = document.createElement('style');
    style.id = 'hotfix-v190-ark-fix-css';
    style.textContent = `
      .ark-stat-row.v190-overweight {
        border-color: rgba(255, 77, 90, 0.9) !important;
        box-shadow: inset 0 0 0 1px rgba(255, 77, 90, 0.5);
        background: rgba(120, 14, 24, 0.28) !important;
      }
      .ark-stat-row.v190-overweight .st-val,
      .ark-stat-row.v190-overweight .st-lbl {
        color: #ff5b69 !important;
        font-weight: 700 !important;
      }
      .ark-stat-row.v190-overweight .ark-stat-fill {
        background: linear-gradient(90deg, #b81d2a, #ff4d5a) !important;
      }
      .ark-stat-row.v190-heavy-warn .st-val {
        color: #ffb84d !important;
      }
      .ark-stat-row.v190-heavy-warn .ark-stat-fill {
        background: linear-gradient(90deg, #c97a16, #ffb84d) !important;
      }
      .v190-rider-tag {
        display: inline-block;
        margin-left: 4px;
        padding: 0 4px;
        border-radius: 3px;
        font-size: 9px;
        line-height: 1.3;
        background: rgba(255, 198, 92, 0.18);
        color: #ffd479;
        border: 1px solid rgba(255, 198, 92, 0.42);
        vertical-align: middle;
      }
      .ark-stat-row.v190-overweight .v190-rider-tag {
        background: rgba(255, 77, 90, 0.28);
        color: #ffb3b9;
        border-color: rgba(255, 77, 90, 0.72);
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 1. SỬA TRIỆT ĐỂ KẸT TIA NGẮM XANH & CHIÊU THỨC KHÔNG DÙNG ĐƯỢC
  //    (SkillAim + hotfix_v187 + game.js)
  // ==========================================================================
  function getSkillAimState() {
    const SA = KNG.SkillAim || root.SkillAim;
    if (!SA) return null;
    // Vá lỗi thiếu alias: hotfix_v187 kiểm tra `SA.aimState`, trong khi skill_aim_vfx_sync xuất `SA.state`
    if (SA.state && !SA.aimState) {
      SA.aimState = SA.state;
    } else if (SA.aimState && !SA.state) {
      SA.state = SA.aimState;
    }
    return SA.state || SA.aimState || null;
  }

  function hideCancelZoneUI() {
    if (typeof document === 'undefined') return;
    const cz = document.getElementById('skill-aim-cancel-zone') ||
      document.querySelector('.skill-aim-cancel-zone');
    if (cz) {
      cz.classList.remove('active', 'hover', 'visible');
      cz.style.display = 'none';
    }
  }

  /**
   * Vô hiệu hóa vòng ngắm bị treo của SkillAim & xóa sạch mọi cờ ngắm kẹt
   * (trong khi vẫn giữ 100% tính năng đồng bộ gốc bắn VFX của PixelFxVFX).
   */
  function forceResetAllAim() {
    const aState = getSkillAimState();
    let cleared = false;

    if (aState) {
      if (aState.active || aState.isHolding || aState.keyCode || aState.touchId !== null) {
        cleared = true;
      }
      aState.active = false;
      aState.isHolding = false;
      aState.inCancelZone = false;
      aState.slot = null;
      aState.source = null;
      aState.keyCode = null;
      aState.touchId = null;
      aState.lockedEntity = null;
      aState.dragDist = 0;
      aState.startAt = 0;
      // Giữ _dispatching = true để các listener ngắm cũ xung đột trong skill_aim_vfx_sync.js
      // không bao giờ cướp phím Q/R/Chuột phải làm kẹt tia ngắm xanh nữa!
      aState._dispatching = true;
    }

    if (_liveState) {
      if (_liveState.qAiming) {
        _liveState.qAiming = null;
        cleared = true;
      }
      if (_liveState.mountSkillAim) {
        _liveState.mountSkillAim = null;
        cleared = true;
      }
    }

    if (cleared) hideCancelZoneUI();
    return cleared;
  }

  /**
   * Gửi KeyboardEvent tổng hợp thẳng xuống game.js với bảo vệ chống đệ quy
   * và giữ `SkillAim.state._dispatching = true`.
   */
  function safeDispatchGameKey(code, opts) {
    const o = opts || {};
    const aState = getSkillAimState();
    _internalDispatchDepth += 1;
    if (aState) aState._dispatching = true;
    try {
      const ev = new KeyboardEvent(o.type || 'keydown', {
        code: code,
        key: o.key || code,
        shiftKey: !!o.shiftKey,
        ctrlKey: !!o.ctrlKey,
        altKey: !!o.altKey,
        bubbles: true,
        cancelable: true
      });
      root.dispatchEvent(ev);
    } finally {
      if (aState) aState._dispatching = true;
      _internalDispatchDepth = Math.max(0, _internalDispatchDepth - 1);
    }
  }

  function fireHeroSkillQ(angle, tx, ty) {
    const st = _liveState;
    if (!st || !st.player) return false;
    const p = st.player;
    const ang = (typeof angle === 'number' && !Number.isNaN(angle)) ? angle : (p.aimAngle || 0);
    p.aimAngle = ang;
    p.faceX = Math.cos(ang) >= 0 ? 1 : -1;
    const destX = (typeof tx === 'number' && !Number.isNaN(tx))
      ? tx
      : (st.mouseWorld ? st.mouseWorld.x : p.x + Math.cos(ang) * 160);
    const destY = (typeof ty === 'number' && !Number.isNaN(ty))
      ? ty
      : (st.mouseWorld ? st.mouseWorld.y : p.y + Math.sin(ang) * 160);

    const aState = getSkillAimState();
    _internalDispatchDepth += 1;
    if (aState) aState._dispatching = true;
    try {
      st.qAiming = { active: true, angle: ang, x: destX, y: destY, startAt: nowMs() - 320, held: true };
      safeDispatchGameKey(getBindCode('skillQ', 'KeyQ'), { type: 'keyup', key: 'q' });
    } finally {
      st.qAiming = null;
      if (aState) aState._dispatching = true;
      _internalDispatchDepth = Math.max(0, _internalDispatchDepth - 1);
    }
    return true;
  }

  function fireMountAtk2RightClick(angle) {
    const st = _liveState;
    if (!st || !st.mounted || !st.activePet) return false;
    if (typeof angle === 'number' && !Number.isNaN(angle) && st.player) {
      st.player.aimAngle = angle;
      st.player.faceX = Math.cos(angle) >= 0 ? 1 : -1;
    }
    const aState = getSkillAimState();
    _internalDispatchDepth += 1;
    if (aState) aState._dispatching = true;
    try {
      const btn = typeof document !== 'undefined' ? document.getElementById('btn-mount-atk2') : null;
      if (btn) {
        btn.click();
        return true;
      }
      if (st.player) {
        st.qAiming = { active: true, angle: st.player.aimAngle || 0, x: st.player.x, y: st.player.y, startAt: nowMs() - 240, held: false };
      }
      safeDispatchGameKey('KeyQ', { type: 'keyup', key: 'q' });
      st.qAiming = null;
    } finally {
      if (aState) aState._dispatching = true;
      _internalDispatchDepth = Math.max(0, _internalDispatchDepth - 1);
    }
    return true;
  }

  function fireMountSpecialQ(angle) {
    const st = _liveState;
    if (!st || !st.mounted || !st.activePet) return false;
    if (typeof angle === 'number' && !Number.isNaN(angle) && st.player) {
      st.player.aimAngle = angle;
      st.player.faceX = Math.cos(angle) >= 0 ? 1 : -1;
    }
    // Trong game.js: KeyR (không Shift) khi mounted gọi triggerMountSpecial(state.player.aimAngle)
    safeDispatchGameKey(getBindCode('mountSkill', 'KeyR'), { type: 'keydown', key: 'r', shiftKey: false });
    return true;
  }

  function fireMountBioSkillR(angle) {
    const st = _liveState;
    if (!st || !st.mounted || !st.activePet) return false;
    if (!hasDistinctBioSkill(st)) {
      return fireMountSpecialQ(angle);
    }
    if (typeof angle === 'number' && !Number.isNaN(angle) && st.player) {
      st.player.aimAngle = angle;
      st.player.faceX = Math.cos(angle) >= 0 ? 1 : -1;
    }
    // Trong game.js: Shift+KeyR khi mounted gọi triggerMountBioSkill(state.player.aimAngle)
    safeDispatchGameKey(getBindCode('mountSkill', 'KeyR'), { type: 'keydown', key: 'r', shiftKey: true });
    return true;
  }

  function tickAimFailsafe() {
    const aState = getSkillAimState();
    const now = nowMs();

    // 1. Luôn khóa _dispatching = true trên SkillAim cũ và tự xả ngay nếu active bật lại bất ngờ
    if (aState) {
      aState._dispatching = true;
      if (aState.active) {
        const elapsed = aState.startAt > 0 ? (now - aState.startAt) : 0;
        const noInputHeld = (_heldKeys.size === 0 && _heldMouseButtons.size === 0 && _activePointers.size === 0);
        if (isModalOpen() || elapsed > AIM_FAILSAFE_MAX_MS || (elapsed > AIM_RELEASE_GRACE_MS && noInputHeld)) {
          forceResetAllAim();
        } else {
          // Vô hiệu hóa vòng ngắm bị treo ngay lập tức
          forceResetAllAim();
        }
      }
    }

    // 2. Fail-safe cho cờ ngắm nội bộ `qAiming` và `mountSkillAim` của game.js
    if (_liveState) {
      const qa = _liveState.qAiming;
      if (qa && qa.active) {
        const qAge = qa.startAt ? (now - qa.startAt) : 0;
        const kQ = getBindCode('skillQ', 'KeyQ');
        if (isModalOpen() || qAge > AIM_FAILSAFE_MAX_MS || (qAge > 220 && !_heldKeys.has(kQ) && _activePointers.size === 0)) {
          _liveState.qAiming = null;
        }
      }
      const ma = _liveState.mountSkillAim;
      if (ma && ma.active) {
        const mAge = ma.startAt ? (now - ma.startAt) : 0;
        if (isModalOpen() || mAge > AIM_FAILSAFE_MAX_MS || (mAge > 220 && _heldMouseButtons.size === 0 && _activePointers.size === 0)) {
          _liveState.mountSkillAim = null;
        }
      }
    }
  }

  function patchSkillAimEngine() {
    const SA = KNG.SkillAim || root.SkillAim;
    if (!SA || SA._v190Patched) return;

    // Xóa sạch cờ ngắm & khóa listener treo của SkillAim ngay lập tức
    forceResetAllAim();

    SA.beginAim = function v190DisabledBeginAim() {
      forceResetAllAim();
      return false;
    };

    SA.drawAimTelegraph = function v190NoStuckTelegraph() {
      forceResetAllAim();
    };

    SA.onSkillCommit = function v190OnSkillCommit(payload) {
      const p = payload || {};
      const st = p.state || _liveState;
      forceResetAllAim();
      if (!st || !st.player) return true;
      if (st.mounted && st.activePet) {
        if (p.slot === 'atk2' || p.source === 'mouse') return fireMountAtk2RightClick(p.angle);
        if (p.slot === 'skillQ') return fireMountSpecialQ(p.angle);
        if (p.slot === 'skillC') return fireMountBioSkillR(p.angle);
      } else if (p.slot === 'skillQ') {
        return fireHeroSkillQ(p.angle, p.x, p.y);
      }
      return false;
    };

    // Nối trực tiếp các nút kỹ năng Mobile để bấm phát ăn ngay (0 bị blockLegacy của SkillAim nuốt!)
    if (typeof document !== 'undefined') {
      const mobileButtons = [
        {
          id: 'btn-skill-q',
          run: function () {
            if (!_liveState || !_liveState.player) return;
            forceResetAllAim();
            if (_liveState.mounted && _liveState.activePet) fireMountSpecialQ(_liveState.player.aimAngle);
            else fireHeroSkillQ(_liveState.player.aimAngle);
          }
        },
        {
          id: 'btn-mount-atk2',
          run: function () {
            if (!_liveState || !_liveState.mounted || !_liveState.activePet) return;
            forceResetAllAim();
            fireMountAtk2RightClick(_liveState.player ? _liveState.player.aimAngle : undefined);
          }
        },
        {
          id: 'btn-mount-skill',
          run: function () {
            if (!_liveState || !_liveState.mounted || !_liveState.activePet) return;
            forceResetAllAim();
            fireMountSpecialQ(_liveState.player ? _liveState.player.aimAngle : undefined);
          }
        },
        {
          id: 'btn-mount-skill-2',
          run: function () {
            if (!_liveState || !_liveState.mounted || !_liveState.activePet) return;
            forceResetAllAim();
            fireMountBioSkillR(_liveState.player ? _liveState.player.aimAngle : undefined);
          }
        }
      ];

      for (let i = 0; i < mobileButtons.length; i++) {
        const entry = mobileButtons[i];
        const el = document.getElementById(entry.id);
        if (!el || el._v190DirectBound) continue;
        el._v190DirectBound = true;
        el.addEventListener('pointerup', function (ev) {
          if (_internalDispatchDepth > 0 || isModalOpen()) return;
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          // Chỉ kích hoạt cho nút bị SkillAim chặn trước đó (tránh double-fire trên btn-mount-atk2 click)
          if (entry.id === 'btn-mount-atk2') return;
          ev.preventDefault();
          entry.run();
        }, false);
      }
    }

    SA._v190Patched = true;
  }

  // ==========================================================================
  // 2. SỬA LỖI THÚ KHÔNG CỘNG CÂN NẶNG NGƯỜI KHI ĐANG CƯỠI (CHUẨN ARK)
  // ==========================================================================
  function computeArkPetWeightInfo(pet, st) {
    if (!pet) {
      return {
        petInvWeight: 0,
        riderWeight: 0,
        totalWeight: 0,
        maxWeight: 200,
        pct: 0,
        isRidingThis: false,
        overloaded: false,
        heavyWarn: false
      };
    }

    const live = st || _liveState;
    const isRidingThis = !!(live && live.mounted && live.activePet && live.activePet.uid === pet.uid);
    const W = KNG.ArkWeightStats;

    if (W && typeof W.getMountWeightBreakdownARK === 'function' && live && live.player) {
      const bd = W.getMountWeightBreakdownARK(pet, live.player, live.inv, isRidingThis);
      const maxW = Math.max(1, round1(bd.maxWeight || pet.maxWeight || 200));
      const totW = round1(bd.totalWeight || 0);
      const petW = round1(bd.petInvWeight || 0);
      const ridW = round1(bd.riderWeight || 0);
      const rawPct = (totW / maxW) * 100;
      return {
        petInvWeight: petW,
        riderWeight: ridW,
        totalWeight: totW,
        maxWeight: maxW,
        pct: Math.min(100, Math.round(rawPct)),
        rawPct: rawPct,
        isRidingThis: isRidingThis,
        overloaded: totW > maxW + 0.01,
        heavyWarn: totW >= maxW * 0.85 && totW <= maxW + 0.01
      };
    }

    // Fallback chuẩn ARK nếu ArkWeightStats chưa nạp
    const T = KNG.Taming;
    const petInvW = (T && typeof T.getInvWeight === 'function')
      ? Number(T.getInvWeight(pet.inv, pet.creatureId) || 0)
      : 0;
    let riderW = 0;
    if (isRidingThis && live && live.player) {
      const pInvW = (T && typeof T.getInvWeight === 'function') ? Number(T.getInvWeight(live.inv) || 0) : 0;
      const eqW = (W && typeof W.getPlayerEquippedWeight === 'function') ? Number(W.getPlayerEquippedWeight(live.player) || 0) : 0;
      riderW = pInvW + eqW;
    }
    const maxW = Math.max(1, round1(pet.maxWeight || 200));
    const totW = round1(petInvW + riderW);
    const rawPct = (totW / maxW) * 100;
    return {
      petInvWeight: round1(petInvW),
      riderWeight: round1(riderW),
      totalWeight: totW,
      maxWeight: maxW,
      pct: Math.min(100, Math.round(rawPct)),
      rawPct: rawPct,
      isRidingThis: isRidingThis,
      overloaded: totW > maxW + 0.01,
      heavyWarn: totW >= maxW * 0.85 && totW <= maxW + 0.01
    };
  }

  function patchArkPetWeightDisplay() {
    const HUD = KNG.ArkHudOverhaul;
    if (!HUD || typeof HUD.renderArkPetLiveStatsHtml !== 'function' || HUD._v190WeightPatched) return;

    const origRenderPetStats = HUD.renderArkPetLiveStatsHtml;
    HUD.renderArkPetLiveStatsHtml = function v190RenderArkPetLiveStatsHtml(pet, spec, opts) {
      if (pet) _lastInspectedPet = pet;
      const html = origRenderPetStats.apply(this, arguments);
      if (!pet || typeof html !== 'string') return html;

      const info = computeArkPetWeightInfo(pet, _liveState);
      const valText = `${fmtWeight(info.totalWeight)}/${fmtWeight(info.maxWeight)} kg`;
      const riderTag = info.isRidingThis
        ? `<span class="v190-rider-tag" title="Túi thú: ${fmtWeight(info.petInvWeight)} kg + Người cưỡi: ${fmtWeight(info.riderWeight)} kg">+Người ${fmtWeight(info.riderWeight)}kg</span>`
        : '';
      const rowExtraCls = info.overloaded ? ' v190-overweight' : (info.heavyWarn ? ' v190-heavy-warn' : '');

      // Cập nhật chính xác dòng pet_weight (fill width, text tổng cân & cảnh báo đỏ quá tải)
      return html.replace(
        /(<div class="ark-stat-row has-live-bar)(">\s*<div class="ark-stat-fill weight" data-live-fill="pet_weight" style="width:)\d+(%">\s*<\/div>\s*<span class="st-lbl">[^<]*<\/span>\s*<span class="st-val" data-live-stat="pet_weight">)[^<]*(<\/span>)/,
        `$1${rowExtraCls}$2${info.pct}$3${valText}${riderTag}$4`
      );
    };

    HUD._v190WeightPatched = true;
  }

  function syncPetWeightLiveDom() {
    if (typeof document === 'undefined' || !isModalOpen()) return;
    const body = document.getElementById('modal-body');
    if (!body) return;
    const valEl = body.querySelector('[data-live-stat="pet_weight"]');
    if (!valEl) return;

    const pet = _lastInspectedPet || (_liveState && _liveState.activePet);
    if (!pet) return;

    const info = computeArkPetWeightInfo(pet, _liveState);
    const valText = `${fmtWeight(info.totalWeight)}/${fmtWeight(info.maxWeight)} kg`;
    const targetHtml = info.isRidingThis
      ? `${valText}<span class="v190-rider-tag" title="Túi thú: ${fmtWeight(info.petInvWeight)} kg + Người cưỡi: ${fmtWeight(info.riderWeight)} kg">+Người ${fmtWeight(info.riderWeight)}kg</span>`
      : valText;

    if (valEl.innerHTML !== targetHtml) {
      valEl.innerHTML = targetHtml;
    }

    const fillEl = body.querySelector('[data-live-fill="pet_weight"]');
    if (fillEl) {
      const wStr = `${info.pct}%`;
      if (fillEl.style.width !== wStr) fillEl.style.width = wStr;
    }

    const rowEl = valEl.closest('.ark-stat-row');
    if (rowEl) {
      rowEl.classList.toggle('v190-overweight', info.overloaded);
      rowEl.classList.toggle('v190-heavy-warn', info.heavyWarn);
      rowEl.title = info.isRidingThis
        ? `Tổng cân: ${fmtWeight(info.totalWeight)}/${fmtWeight(info.maxWeight)} kg (Túi thú ${fmtWeight(info.petInvWeight)} kg + Người cưỡi ${fmtWeight(info.riderWeight)} kg)`
        : `Túi thú: ${fmtWeight(info.totalWeight)}/${fmtWeight(info.maxWeight)} kg`;
    }
  }

  // ==========================================================================
  // 3. CẦU NỐI CHUẨN HÓA 14 MODEL THÚ MỚI & CHỐNG XÁC TÀNG HÌNH (`isCorpse`)
  // ==========================================================================
  const NEW_14_SPECIES = [
    'brachiosaurus',
    'brontosaurus',
    'cerberus',
    'diplodocus',
    'doedicurus',
    'giganotosaurus',
    'griffin',
    'kirin',
    'mosasaurus',
    'phoenix',
    'roc',
    'rock_drake',
    'therizinosaurus',
    'unicorn'
  ];

  // 10 model mới sử dụng chữ ký drawFrame(ctx, dir, pose, pal, spec) với pose 'sleep' thay vì 'ko_down'
  const LEGACY_POSE_NEW_MODELS = new Set([
    'cerberus',
    'doedicurus',
    'giganotosaurus',
    'griffin',
    'kirin',
    'mosasaurus',
    'phoenix',
    'roc',
    'rock_drake',
    'unicorn'
  ]);

  const STANDARD_FRAMES = ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'];
  const _scriptLoadAttempted = new Set();

  function hasOpaquePixels(ctx, w, h) {
    try {
      const data = ctx.getImageData(0, 0, w, h).data;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] > 40) return true;
      }
    } catch (_) {
      return true;
    }
    return false;
  }

  function drawRotatedCorpseFallback(origDrawFrame, ctx, dir, pal, pxOrSpec, helpers, fw, fh) {
    ctx.clearRect(0, 0, fw, fh);
    ctx.save();
    const cx = fw * 0.5;
    const cy = fh * 0.64;
    ctx.translate(cx, cy);
    const rot = (dir === 'left' || dir === 'up') ? (-Math.PI * 0.48) : (Math.PI * 0.48);
    ctx.rotate(rot);
    ctx.scale(1.0, 0.86);
    ctx.translate(-cx, -fh * 0.54);
    try {
      origDrawFrame.call(this, ctx, (dir === 'up' || dir === 'down') ? 'right' : dir, 'idle_a', pal, pxOrSpec, helpers);
    } catch (_) {}
    ctx.restore();
  }

  function normalizeModelDef(model, idHint) {
    if (!model || typeof model !== 'object') return model;
    const id = String(model.id || idHint || '').trim();
    if (!id) return model;
    model.id = id;

    model.frameW = Number(model.frameW || model.cellW || 76);
    model.frameH = Number(model.frameH || model.cellH || 56);
    model.displayW = Number(model.displayW || model.frameW);
    model.displayH = Number(model.displayH || model.frameH);

    if (!Array.isArray(model.frames) || model.frames.length === 0) {
      model.frames = STANDARD_FRAMES.slice();
    } else if (!model.frames.includes('ko_down')) {
      model.frames = model.frames.concat(['ko_down']);
    }

    const defaultSpineY = -Math.round(model.displayH * 0.44);
    const fallbackAnchors = {
      right: { x: 0, y: defaultSpineY },
      left: { x: 0, y: defaultSpineY },
      down: { x: 0, y: defaultSpineY },
      up: { x: 0, y: defaultSpineY }
    };
    if (!model.spineAnchor && model.saddleAnchor) model.spineAnchor = model.saddleAnchor;
    if (!model.saddleAnchor && model.spineAnchor) model.saddleAnchor = model.spineAnchor;
    if (!model.spineAnchor) {
      model.spineAnchor = fallbackAnchors;
      model.saddleAnchor = fallbackAnchors;
    }

    if (typeof model.drawFrame === 'function' && !model._v190Normalized) {
      const origDrawFrame = model.drawFrame;
      const isLegacyNew = LEGACY_POSE_NEW_MODELS.has(id);
      const fw = model.frameW;
      const fh = model.frameH;

      model.drawFrame = function v190NormalizedDrawFrame(ctx, dir, frameName, pal, pxOrSpec, helpers) {
        const specObj = (KNG.CREATURE_MAP && KNG.CREATURE_MAP[id]) ||
          (pxOrSpec && typeof pxOrSpec === 'object' ? pxOrSpec : {});
        const safeDir = dir || 'right';
        const isKoFrame = (frameName === 'ko_down' || frameName === 'corpse' || frameName === 'sleep');

        if (isLegacyNew) {
          const mappedPose = isKoFrame ? 'sleep' : (frameName || 'idle_a');
          try {
            origDrawFrame.call(this, ctx, safeDir, mappedPose, pal || {}, specObj);
          } catch (_) {
            try { origDrawFrame.call(this, ctx, safeDir, 'idle_a', pal || {}, specObj); } catch (__) {}
          }
          if (isKoFrame && ctx && !hasOpaquePixels(ctx, fw, fh)) {
            drawRotatedCorpseFallback.call(this, origDrawFrame, ctx, safeDir, pal || {}, specObj, helpers, fw, fh);
          }
          return;
        }

        try {
          origDrawFrame.call(this, ctx, safeDir, frameName || 'idle_a', pal || {}, pxOrSpec, helpers);
        } catch (_) {
          try { origDrawFrame.call(this, ctx, safeDir, 'idle_a', pal || {}, pxOrSpec, helpers); } catch (__) {}
        }

        if (isKoFrame && ctx && !hasOpaquePixels(ctx, fw, fh)) {
          drawRotatedCorpseFallback.call(this, origDrawFrame, ctx, safeDir, pal || {}, pxOrSpec, helpers, fw, fh);
        }
      };

      model._v190Normalized = true;
    }

    root.CUSTOM_CREATURE_MODELS = root.CUSTOM_CREATURE_MODELS || {};
    root.CUSTOM_CREATURE_MODELS[id] = model;
    return model;
  }

  function normalizeAllCreatureModels() {
    const reg = (root.CUSTOM_CREATURE_MODELS = root.CUSTOM_CREATURE_MODELS || {});
    const keys = Object.keys(reg);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (reg[k]) normalizeModelDef(reg[k], k);
    }
  }

  /**
   * Tự động nạp dự phòng 14 file model mới (và 2 file overhaul bị hỏng thẻ
   * `<script src="data/models/=1.8.9">` trong index.html) để không bao giờ hiện hình hộp cũ!
   */
  function autoLoadMissingNewModelScripts() {
    if (typeof document === 'undefined' || !document.body) return;
    const reg = (root.CUSTOM_CREATURE_MODELS = root.CUSTOM_CREATURE_MODELS || {});

    const toLoad = [];
    for (let i = 0; i < NEW_14_SPECIES.length; i++) {
      const id = NEW_14_SPECIES[i];
      if (!reg[id]) {
        toLoad.push({ key: id, src: `data/models/model_${id}.js?v=1.9.0` });
      }
    }

    if (!KNG.ArkBabyMaturation && !_scriptLoadAttempted.has('ark_baby_maturation_v187.js')) {
      toLoad.push({ key: 'ark_baby_maturation_v187.js', src: 'data/models/ark_baby_maturation_v187.js?v=1.9.0' });
    }
    if (!KNG.ArkStatSpeedOverhaul && !_scriptLoadAttempted.has('ark_stat_speed_overhaul_v188.js')) {
      toLoad.push({ key: 'ark_stat_speed_overhaul_v188.js', src: 'data/models/ark_stat_speed_overhaul_v188.js?v=1.9.0' });
    }

    for (let i = 0; i < toLoad.length; i++) {
      const item = toLoad[i];
      if (_scriptLoadAttempted.has(item.key)) continue;
      _scriptLoadAttempted.add(item.key);

      const s = document.createElement('script');
      s.src = item.src;
      s.async = false;
      s.onload = function () {
        normalizeAllCreatureModels();
        _backPixelCache.clear();
        if (KNG.ModelEngine && typeof KNG.ModelEngine.clearCache === 'function') {
          try { KNG.ModelEngine.clearCache(); } catch (_) {}
        }
      };
      document.body.appendChild(s);
    }
  }

  function patchModelEngineRegistryAndCorpse() {
    const ME = KNG.ModelEngine;
    if (!ME || ME._v190RegistryPatched) return;

    normalizeAllCreatureModels();

    const origHasModel = ME.hasModel;
    const origGetModel = ME.getModel;
    const origRender = ME.render;

    if (typeof origGetModel === 'function') {
      ME.getModel = function v190GetModel(id) {
        let m = origGetModel.call(this, id);
        if (!m && id) {
          const cleanId = String(id).toLowerCase().trim();
          const reg = root.CUSTOM_CREATURE_MODELS || {};
          m = reg[id] || reg[cleanId] || null;
        }
        if (m && !m._v190Normalized) {
          normalizeModelDef(m, id);
        }
        return m;
      };
    }

    if (typeof origHasModel === 'function') {
      ME.hasModel = function v190HasModel(id) {
        if (origHasModel.call(this, id)) return true;
        if (!id) return false;
        const reg = root.CUSTOM_CREATURE_MODELS || {};
        const cleanId = String(id).toLowerCase().trim();
        return !!(reg[id] || reg[cleanId]);
      };
    }

    if (typeof origRender === 'function') {
      ME.render = function v190Render(ctx, entity, opts) {
        const o = opts || {};
        const sp = o.spec || (entity && entity.spec) || (entity && KNG.CREATURE_MAP && KNG.CREATURE_MAP[entity.creatureId]);
        const mid = sp && sp.id;
        if (mid) {
          const m = ME.getModel ? ME.getModel(mid) : (root.CUSTOM_CREATURE_MODELS && root.CUSTOM_CREATURE_MODELS[mid]);
          if (m && !m._v190Normalized) normalizeModelDef(m, mid);
        }
        return origRender.call(this, ctx, entity, o);
      };
    }

    const R = KNG.Render;
    if (R && typeof R.tryDrawCustomCreature === 'function' && !R._v190CustomHooked) {
      const origTryDraw = R.tryDrawCustomCreature;
      const v190TryDrawCustomCreature = function v190TryDrawCustomCreature(ctx, entity, opts) {
        const o = opts || {};
        const sp = o.spec || (entity && entity.spec) || (entity && KNG.CREATURE_MAP && KNG.CREATURE_MAP[entity.creatureId]);
        if (sp && sp.id && root.CUSTOM_CREATURE_MODELS && root.CUSTOM_CREATURE_MODELS[sp.id]) {
          normalizeModelDef(root.CUSTOM_CREATURE_MODELS[sp.id], sp.id);
        }
        return origTryDraw.call(this, ctx, entity, o);
      };
      v190TryDrawCustomCreature._isV189TryDraw = true;
      R.tryDrawCustomCreature = v190TryDrawCustomCreature;
      R._v190CustomHooked = true;
    }

    ME._v190RegistryPatched = true;
  }

  // ==========================================================================
  // 4. ÉP CHẶT YÊN CƯỠI HẠ XUỐNG ÔM KHÍT SỐNG LƯNG (`Velociraptor` & MỌI LOÀI)
  // ==========================================================================
  const _backPixelCache = new Map();
  let _scanCanvas = null;
  let _scanCtx = null;

  // Độ chìm tối ưu (+px vào phần thân đục) cho từng nhóm giải phẫu
  const SPECIES_SADDLE_SINK_EXTRA = {
    raptor: 4.5,
    chrono_raptor: 4.5,
    deinonychus: 4.0,
    terror_bird: 4.0,
    dilo: 3.5,
    parasaur: 3.5,
    carno: 3.5,
    allosaurus: 3.5,
    trex: 3.5,
    aether_rex: 3.5,
    giganotosaurus: 4.0,
    spinosaurus: 4.0,
    mecha_spino: 4.0,
    rock_drake: 3.5,
    sabertooth: 3.5,
    cerberus: 3.5,
    kirin: 3.5,
    unicorn: 3.5,
    griffin: 3.5,
    roc: 3.5,
    phoenix: 3.5,
    argentavis: 3.5,
    pteranodon: 3.5,
    cyber_ptera: 3.5,
    quetzal: 3.5
  };

  function getScanBuffer(w, h) {
    if (typeof document === 'undefined') return null;
    if (!_scanCanvas) {
      _scanCanvas = document.createElement('canvas');
      _scanCtx = _scanCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (_scanCanvas.width !== w || _scanCanvas.height !== h) {
      _scanCanvas.width = w;
      _scanCanvas.height = h;
    }
    _scanCtx.imageSmoothingEnabled = false;
    return { canvas: _scanCanvas, ctx: _scanCtx };
  }

  /**
   * Quét hàng pixel đục cao nhất thực tế trên sống lưng sprite (cache theo `mid::dir`, 0 GC/frame).
   */
  function getActualBackRowRatio(tf) {
    if (!tf || !tf.model) return null;
    const mid = tf.mid || tf.model.id || 'unknown';
    const dir = tf.dir || 'right';
    const cacheKey = `${mid}::${dir}`;
    if (_backPixelCache.has(cacheKey)) {
      return _backPixelCache.get(cacheKey);
    }

    const sheetEntry = tf.sheetEntry;
    const fw = (sheetEntry && sheetEntry.fw) || tf.model.frameW || 64;
    const fh = (sheetEntry && sheetEntry.fh) || tf.model.frameH || 64;

    const isRoc = mid === 'roc';
    const spineMap = tf.model.spineAnchor || tf.model.saddleAnchor;
    const rawSp = (spineMap && (spineMap[dir] || spineMap.right)) || { x: 0, y: -24 };
    const dispW = Math.max(1, tf.model.displayW || fw);
    const normX = isRoc
      ? ((dir === 'up' || dir === 'down') ? 0.5 : clamp(0.5 + (rawSp.x / dispW) * 0.25, 0.45, 0.55))
      : ((dir === 'up' || dir === 'down') ? 0.5 : clamp(0.5 + (rawSp.x / dispW), 0.25, 0.75));
    const centerCol = isRoc
      ? clamp(Math.round(normX * fw), Math.floor(fw * 0.42), Math.ceil(fw * 0.58))
      : clamp(Math.round(normX * fw), 2, fw - 3);
    const colHalfSpan = isRoc ? 2 : 3;
    const rocMinBackRow = isRoc ? Math.floor(fh * 0.30) : 0;

    // Nguồn 1: `topRowByDir` đã quét sẵn từ sheetEntry (với `roc`, chỉ dùng khi không có sheet để quét sâu bỏ sải cánh cao)
    if (!isRoc && (dir === 'left' || dir === 'right') && sheetEntry && sheetEntry.topRowByDir && sheetEntry.topRowByDir[dir]) {
      const arr = sheetEntry.topRowByDir[dir];
      const samples = [];
      for (let dx = -colHalfSpan; dx <= colHalfSpan; dx++) {
        const c = clamp(centerCol + dx, 0, fw - 1);
        if (arr[c] >= 0 && arr[c] < fh - 2) samples.push(arr[c]);
      }
      if (samples.length > 0) {
        samples.sort((a, b) => a - b);
        const medRow = samples[Math.floor(samples.length * 0.5)];
        const bottomY = (sheetEntry.dirBounds && sheetEntry.dirBounds[dir])
          ? sheetEntry.dirBounds[dir].bottomY
          : (fh - 1);
        const res = { backRowRatio: medRow / fh, bottomRowRatio: bottomY / fh };
        _backPixelCache.set(cacheKey, res);
        return res;
      }
    }

    // Nguồn 2: Quét trực tiếp pixel thực tế từ sheetEntry.sheet (frame idle_a)
    if (sheetEntry && sheetEntry.sheet) {
      const buf = getScanBuffer(fw, fh);
      if (buf) {
        const rowIdx = (sheetEntry.dirIndex && sheetEntry.dirIndex[dir] !== undefined) ? sheetEntry.dirIndex[dir] : 3;
        const idleIdx = Array.isArray(sheetEntry.frames) ? Math.max(0, sheetEntry.frames.indexOf('idle_a')) : 0;
        buf.ctx.clearRect(0, 0, fw, fh);
        try {
          buf.ctx.drawImage(sheetEntry.sheet, idleIdx * fw, rowIdx * fh, fw, fh, 0, 0, fw, fh);
          const idata = buf.ctx.getImageData(0, 0, fw, fh).data;
          const samples = [];
          let maxBottom = -1;
          for (let dx = -colHalfSpan; dx <= colHalfSpan; dx++) {
            const x = clamp(centerCol + dx, 0, fw - 1);
            let colTop = -1;
            for (let y = rocMinBackRow; y < fh; y++) {
              const a = idata[(y * fw + x) * 4 + 3];
              if (a > 80) {
                if (colTop < 0) colTop = y;
                if (y > maxBottom) maxBottom = y;
              }
            }
            if (colTop >= 0) samples.push(colTop);
          }
          if (samples.length > 0) {
            samples.sort((a, b) => a - b);
            const medRow = samples[Math.floor(samples.length * 0.5)];
            const backRatio = isRoc ? clamp(medRow / fh, 0.34, 0.60) : (medRow / fh);
            const res = {
              backRowRatio: backRatio,
              bottomRowRatio: (maxBottom >= 0 ? maxBottom : (fh - 1)) / fh
            };
            _backPixelCache.set(cacheKey, res);
            return res;
          }
        } catch (_) {}
      }
    }

    // Fallback cho `roc` nếu không quét được trực tiếp sheet: khóa vùng thân giữa trong topRowByDir
    if (isRoc && (dir === 'left' || dir === 'right') && sheetEntry && sheetEntry.topRowByDir && sheetEntry.topRowByDir[dir]) {
      const arr = sheetEntry.topRowByDir[dir];
      const samples = [];
      for (let dx = -colHalfSpan; dx <= colHalfSpan; dx++) {
        const c = clamp(centerCol + dx, 0, fw - 1);
        if (arr[c] >= rocMinBackRow && arr[c] < fh - 2) samples.push(arr[c]);
      }
      if (samples.length > 0) {
        samples.sort((a, b) => a - b);
        const medRow = samples[Math.floor(samples.length * 0.5)];
        const bottomY = (sheetEntry.dirBounds && sheetEntry.dirBounds[dir])
          ? sheetEntry.dirBounds[dir].bottomY
          : (fh - 1);
        const res = { backRowRatio: clamp(medRow / fh, 0.34, 0.60), bottomRowRatio: bottomY / fh };
        _backPixelCache.set(cacheKey, res);
        return res;
      }
    }

    _backPixelCache.set(cacheKey, null);
    return null;
  }

  /**
   * Hạ trực tiếp `tf.saddle.y` & `tf.spineAnchor.y` ôm khít mặt lưng thực tế (+3px..+4.5px chìm vào thân đục).
   * Vì `js/render.js` lấy `riderY = lockedMountTf.saddle.y - 6`, người cưỡi tự động hạ xuống khít yên 100%!
   */
  function snapSaddleToActualBack(tf) {
    if (!tf || !tf.saddle || tf._v190SaddleSnapped) return tf;
    const origSaddleX = tf.saddle.x;
    const origSaddleY = tf.saddle.y;
    const dir = tf.dir || 'right';
    const ts = (typeof tf.totalScale === 'number' && Number.isFinite(tf.totalScale) && tf.totalScale > 0) ? tf.totalScale : 1;
    const ay = (typeof tf.aspectY === 'number' && Number.isFinite(tf.aspectY) && tf.aspectY > 0) ? tf.aspectY : 1;
    const hasExplicitDrawH = tf.drawH !== undefined && tf.drawH !== null;
    const drawH = hasExplicitDrawH ? tf.drawH : (((tf.model && tf.model.displayH) || 56) * ts * ay);

    // Chặn NaN / Infinity trên drawH, pivotX, anchorY, saddle.x, saddle.y -> giữ nguyên tọa độ gốc
    if (
      !Number.isFinite(drawH) || drawH <= 0 ||
      !Number.isFinite(tf.pivotX) ||
      !Number.isFinite(tf.anchorY) ||
      !Number.isFinite(origSaddleX) ||
      !Number.isFinite(origSaddleY)
    ) {
      tf._v190SaddleSnapped = true;
      return tf;
    }

    const yOff = (typeof tf.yOff === 'number' && Number.isFinite(tf.yOff)) ? tf.yOff : ((tf.inWater ? 6 : 4) * ts);
    const footCorr = (typeof tf.footCorr === 'number' && Number.isFinite(tf.footCorr)) ? tf.footCorr : 0;
    const mid = tf.mid || (tf.model && tf.model.id) || '';

    const scan = getActualBackRowRatio(tf);
    const sinkPx = (SPECIES_SADDLE_SINK_EXTRA[mid] !== undefined ? SPECIES_SADDLE_SINK_EXTRA[mid] : 3.0) * ts * ay;

    let newLocalSpineY = null;

    if (scan && typeof scan.backRowRatio === 'number' && Number.isFinite(scan.backRowRatio)) {
      const isHighSailOrSpines = (
        mid === 'mecha_spino' ||
        mid === 'spinosaurus' ||
        mid === 'stego' ||
        mid === 'mecha_stego'
      );
      if (dir === 'left' || dir === 'right') {
        // Nhóm có buồm/gai lưng cao: chặn backRowRatio >= 0.48 để yên ngồi sát sống lưng ngay dưới gốc buồm
        const effBackRowRatio = isHighSailOrSpines
          ? Math.max(scan.backRowRatio, 0.48)
          : scan.backRowRatio;
        newLocalSpineY = (-drawH + yOff) + (effBackRowRatio * drawH) + sinkPx + footCorr;
      } else if (dir === 'up') {
        const midRatio = scan.backRowRatio + (scan.bottomRowRatio - scan.backRowRatio) * 0.42;
        newLocalSpineY = (-drawH + yOff) + (midRatio * drawH) + (2.0 * ts * ay) + footCorr;
      } else {
        const frontRatio = scan.backRowRatio + (scan.bottomRowRatio - scan.backRowRatio) * 0.34;
        newLocalSpineY = (-drawH + yOff) + (frontRatio * drawH) + (2.5 * ts * ay) + footCorr;
      }
    } else if (tf.spineAnchor && typeof tf.spineAnchor.localY === 'number' && Number.isFinite(tf.spineAnchor.localY)) {
      // Fallback: gỡ phần nâng thừa -12px của hotfix_v185 và ép xuống ôm sát lưng
      newLocalSpineY = tf.spineAnchor.localY + (9.5 + (SPECIES_SADDLE_SINK_EXTRA[mid] ? 1.5 : 0)) * ts * ay + footCorr;
    }

    if (newLocalSpineY !== null && Number.isFinite(newLocalSpineY)) {
      let localSpineX = (tf.spineAnchor && typeof tf.spineAnchor.localX === 'number' && Number.isFinite(tf.spineAnchor.localX))
        ? tf.spineAnchor.localX
        : 0;
      if (mid === 'roc') {
        localSpineX = clamp(localSpineX, -3 * ts, 3 * ts);
      }
      const sx = (typeof tf.scaleX === 'number' && Number.isFinite(tf.scaleX)) ? tf.scaleX : 1;
      const sy = (typeof tf.scaleY === 'number' && Number.isFinite(tf.scaleY)) ? tf.scaleY : 1;
      const rot = (typeof tf.rot === 'number' && Number.isFinite(tf.rot)) ? tf.rot : 0;
      const sScaledX = localSpineX * sx;
      const sScaledY = newLocalSpineY * sy;
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);
      const spineX = tf.pivotX + (sScaledX * cs - sScaledY * sn);
      const spineY = tf.anchorY + (sScaledX * sn + sScaledY * cs);

      if (Number.isFinite(spineX) && Number.isFinite(spineY)) {
        tf.spineAnchor = {
          x: spineX,
          y: spineY,
          rot: rot,
          localX: localSpineX,
          localY: newLocalSpineY
        };
        tf.saddle.x = spineX;
        tf.saddle.y = spineY;
        tf.saddle.spineAnchor = tf.spineAnchor;
      } else {
        tf.saddle.x = origSaddleX;
        tf.saddle.y = origSaddleY;
      }
    }

    tf._v190SaddleSnapped = true;
    return tf;
  }

  function patchModelEngineSaddleSnap() {
    const ME = KNG.ModelEngine;
    if (!ME || ME._v190SaddlePatched) return;

    const origCompute = ME.computeBodyTransform;
    const origDrawSaddle = ME.drawLockedSaddle;

    if (typeof origCompute === 'function') {
      const v190ComputeBodyTransform = function v190ComputeBodyTransform(entity, opts) {
        const tf = origCompute.call(this, entity, opts);
        if (!tf) return tf;
        return snapSaddleToActualBack(tf);
      };
      v190ComputeBodyTransform._isV189Snap = true;
      ME.computeBodyTransform = v190ComputeBodyTransform;
    }

    if (typeof origDrawSaddle === 'function') {
      ME.drawLockedSaddle = function v190DrawLockedSaddle(ctx, tf, spec) {
        if (!ctx || !tf || !tf.saddle) return;
        if (!tf._v190SaddleSnapped) {
          snapSaddleToActualBack(tf);
        }
        return origDrawSaddle.call(this, ctx, tf, spec);
      };
    }

    ME._v190SaddlePatched = true;
  }

  // ==========================================================================
  // 5. GIẢM TỐC ĐỘ MẤT MÁU & CHOÁNG KHI ĐÓI THẤP XUỐNG HỢP LÝ NHƯ ARK
  //    - Người chơi khi food === 0: ~0.2% MaxHP + 0.4/s (cũ: 1.2% MaxHP + 1.5/s)
  //      & choáng đói tăng nhẹ 0.35/s (cũ: 1.8/s)
  //    - Thú thuần khi food === 0: ~0.08% MaxHP/s (chậm hơn 10 lần hiện tại)
  // ==========================================================================
  let _prevStarveTickDt = 0;
  let _prevPlayerStarving = false;
  let _prevPlayerHpBeforeStarve = 0;
  const _prevStarvingPetUids = new Map();

  function applyGentleArkStarvationRefund(dt, st) {
    if (!st || !st.player || st.gmGodMode) {
      _prevPlayerStarving = false;
      _prevStarvingPetUids.clear();
      _prevStarveTickDt = 0;
      return;
    }

    const p = st.player;
    const prevDt = clamp(_prevStarveTickDt, 0, 0.25);

    // 1. Hoàn trả phần rút máu & tăng choáng đói dư thừa của frame trước cho Người chơi
    if (prevDt > 0 && _prevPlayerStarving && (p.food || 0) <= 0 && p.hp > 0) {
      const maxHp = Math.max(1, Number(p.maxHp) || 100);
      const excessHpDrain = ((0.012 - 0.002) * maxHp + (1.5 - 0.4)) * prevDt;
      const targetCap = _prevPlayerHpBeforeStarve > 0
        ? Math.min(maxHp, _prevPlayerHpBeforeStarve - (0.002 * maxHp + 0.4) * prevDt)
        : maxHp;
      p.hp = Math.min(Math.max(p.hp, targetCap), p.hp + excessHpDrain, maxHp);

      const excessTorpor = (1.8 - 0.35) * prevDt;
      if (p.torpor > 0) {
        p.torpor = Math.max(0, p.torpor - excessTorpor);
      }
    }

    // 2. Hoàn trả phần rút máu đói dư thừa của frame trước cho Thú thuần đã thả ngoài
    const pets = st.pets;
    if (prevDt > 0 && Array.isArray(pets)) {
      for (let i = 0; i < pets.length; i++) {
        const pet = pets[i];
        if (!pet || pet.dead || pet.hp <= 0 || pet.zoneId === null) continue;
        if (_prevStarvingPetUids.has(pet.uid) && (pet.food === undefined ? 1 : pet.food) <= 0) {
          const pMax = Math.max(1, Number(pet.maxHp) || 100);
          const excessPetDrain = (0.008 - 0.0008) * pMax * prevDt;
          const prevHp = _prevStarvingPetUids.get(pet.uid);
          const capHp = prevHp > 0 ? Math.min(pMax, prevHp - (0.0008 * pMax * prevDt)) : pMax;
          pet.hp = Math.min(Math.max(pet.hp, capHp), pet.hp + excessPetDrain, pMax);
        }
      }
    }

    // 3. Ghi nhận trạng thái frame hiện tại cho vòng lặp kế tiếp
    _prevStarveTickDt = clamp(Number(dt) || 0, 0, 0.25);
    _prevPlayerStarving = ((p.food || 0) <= 0 && p.hp > 0);
    _prevPlayerHpBeforeStarve = p.hp;

    _prevStarvingPetUids.clear();
    if (Array.isArray(pets)) {
      for (let i = 0; i < pets.length; i++) {
        const pet = pets[i];
        if (pet && !pet.dead && pet.hp > 0 && pet.zoneId !== null && (pet.food === undefined ? 1 : pet.food) <= 0) {
          _prevStarvingPetUids.set(pet.uid, pet.hp);
        }
      }
    }
  }

  // ==========================================================================
  // 6. CHUẨN HÓA TƯƠNG TÁC NGƯỜI <-> THÚ Y HỆT ARK PC & MOBILE
  //    + Phản ứng thú cưng liếc nhìn chủ tự nhiên khi chủ lại gần
  // ==========================================================================
  function findBestNearbyTamedPet(st, maxDist) {
    if (!st || !st.player || !Array.isArray(st.pets)) return null;
    const p = st.player;
    const limit = maxDist || PET_INTERACT_RANGE;
    const aimCos = Math.cos(p.aimAngle || 0);
    const aimSin = Math.sin(p.aimAngle || 0);

    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < st.pets.length; i++) {
      const pet = st.pets[i];
      if (!pet || pet.dead || pet.hp <= 0) continue;
      if (pet.zoneId !== st.zoneId) continue;
      if (st.mounted && st.activePet && st.activePet.uid === pet.uid) continue;

      const dx = pet.x - p.x;
      const dy = pet.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > limit) continue;

      const dot = dist > 1 ? ((dx / dist) * aimCos + (dy / dist) * aimSin) : 1;
      const lookBonus = dot > 0.25 ? (1 - dot * 0.38) : 1.15;
      const score = dist * lookBonus;
      if (score < bestScore) {
        bestScore = score;
        best = pet;
      }
    }
    return best;
  }

  function invokePetActionSilently(pet, radAction) {
    if (!pet || typeof KNG.openRadialWheel !== 'function' || typeof document === 'undefined') return false;
    const wheel = document.getElementById('radial-wheel');
    if (!wheel) return false;

    const prevVis = wheel.style.visibility;
    wheel.style.visibility = 'hidden';
    try {
      KNG.openRadialWheel(pet);
      const btn = wheel.querySelector(`[data-rad="${radAction}"]`);
      if (btn) {
        btn.click();
        return true;
      }
      const closeBtn = wheel.querySelector('[data-rad="close"]');
      if (closeBtn) closeBtn.click();
    } catch (_) {
    } finally {
      wheel.style.visibility = prevVis;
    }
    return false;
  }

  function openPetInventoryDirect(pet) {
    if (!pet) return false;
    _lastInspectedPet = pet;
    return invokePetActionSilently(pet, 'inv');
  }

  function mountOrOpenPetDirect(pet) {
    if (!pet) return false;
    if (canRidePet(pet)) {
      if (invokePetActionSilently(pet, 'mount')) return true;
    }
    return openPetInventoryDirect(pet);
  }

  function triggerFlyToggleNow() {
    if (typeof document !== 'undefined') {
      const bFly = document.getElementById('btn-fly');
      if (bFly) {
        bFly.click();
        return true;
      }
    }
    safeDispatchGameKey('KeyF', { type: 'keydown', key: 'f', shiftKey: true });
    return true;
  }

  function updateTamedPetsOwnerGlance(st) {
    if (!st || !st.player || !Array.isArray(st.pets)) return;
    const p = st.player;
    const now = st.time || (nowMs() * 0.001);

    for (let i = 0; i < st.pets.length; i++) {
      const pet = st.pets[i];
      if (!pet || pet.dead || pet.hp <= 0 || pet.zoneId !== st.zoneId) continue;
      if (st.mounted && st.activePet && st.activePet.uid === pet.uid) continue;
      if (pet.sleeping || pet.moving || pet.attackT > 0 || pet.lungeT > 0) continue;

      const dx = p.x - pet.x;
      const dy = p.y - pet.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= PET_GLANCE_RANGE && dist > 14) {
        if (!pet._v190GlanceCd || now >= pet._v190GlanceCd) {
          pet._v190GlanceCd = now + 0.35;
          const absX = Math.abs(dx);
          const absY = Math.abs(dy);
          if (absX >= absY * 0.85) {
            pet.dir = dx >= 0 ? 'right' : 'left';
            pet.faceX = dx >= 0 ? 1 : -1;
          } else {
            pet.dir = dy >= 0 ? 'down' : 'up';
          }
          pet._lookingAtOwner = true;
          pet.glanceYaw = clamp(dx / Math.max(40, dist), -1, 1);
          pet.glancePitch = clamp(dy / Math.max(40, dist), -1, 1);
        }
      } else if (pet._lookingAtOwner) {
        pet._lookingAtOwner = false;
        pet.glanceYaw = 0;
        pet.glancePitch = 0;
      }
    }
  }

  function syncMobileFlyButtonUI(st) {
    if (typeof document === 'undefined' || !st) return;
    const bFly = document.getElementById('btn-fly');
    if (!bFly) return;
    const canFly = isMountedFlyer(st);
    bFly.classList.toggle('hidden', !canFly);
    if (canFly) {
      bFly.classList.toggle('active', !!st.flying);
      const wantTxt = st.flying ? '🪽 Đáp' : '🪽 Bay';
      if (bFly.dataset.v190Txt !== wantTxt) {
        bFly.dataset.v190Txt = wantTxt;
        bFly.textContent = wantTxt;
      }
    }
  }

  // ==========================================================================
  // 7. BỘ LẮNG NGHE PHÍM / CHUỘT / TOUCH TỔNG HỢP (CAPTURE-PHASE)
  // ==========================================================================
  let _eHoldTimer = null;
  let _eHoldFired = false;
  let _eHoldActive = false;
  let _eHoldTarget = null;

  function clearEHoldState() {
    if (_eHoldTimer) {
      clearTimeout(_eHoldTimer);
      _eHoldTimer = null;
    }
    _eHoldActive = false;
    _eHoldFired = false;
    _eHoldTarget = null;
  }

  function bindAllV190InputListeners() {
    if (_listenersBound || typeof root.addEventListener !== 'function') return;
    _listenersBound = true;

    // --- KEYDOWN ---
    root.addEventListener('keydown', function onV190KeyDown(e) {
      if (!e) return;
      _heldKeys.add(e.code);

      if (_internalDispatchDepth > 0) return;
      if (isTextInputTarget(e.target) || isListeningForKeybind()) return;

      const st = _liveState;
      const code = e.code;

      if (code === 'Escape') {
        forceResetAllAim();
        clearEHoldState();
        return;
      }

      // 1. PHÍM F (Chuẩn ARK PC):
      //    - Đang mở pet_detail -> đóng modal
      //    - Đang cưỡi thú -> Mở thẳng Kho & Chỉ số thú đang cưỡi!
      //    - Đứng gần thú thuần -> Mở thẳng Kho & Chỉ số thú gần/đang nhìn nhất!
      if (code === 'KeyF' && !e.ctrlKey && !e.altKey) {
        if (isModalOpen()) {
          const body = document.getElementById('modal-body');
          if (body && (body.querySelector('[data-live-stat="pet_weight"]') || body.querySelector('[data-prt]'))) {
            e.preventDefault();
            e.stopImmediatePropagation();
            closeModalSafe();
          }
          return;
        }
        if (st && st.player) {
          if (st.mounted && st.activePet) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!e.repeat) {
              forceResetAllAim();
              openPetInventoryDirect(st.activePet);
            }
            return;
          }
          const nearPet = findBestNearbyTamedPet(st, PET_INTERACT_RANGE);
          if (nearPet) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!e.repeat) {
              forceResetAllAim();
              openPetInventoryDirect(nearPet);
            }
            return;
          }
        }
      }

      // 2. PHÍM SPACE khi đang cưỡi thú bay -> Cất cánh / Hạ cánh chuẩn ARK PC!
      if (code === getBindCode('fly', 'Space') && !isModalOpen() && isMountedFlyer(st)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          forceResetAllAim();
          triggerFlyToggleNow();
        }
        return;
      }

      // 3. PHÍM E (Bấm nhanh = Lên cưỡi / mở Kho thú nhỏ; Giữ >=300ms = Radial Wheel)
      if (code === getBindCode('interact', 'KeyE') && !isModalOpen() && st && st.player) {
        const mountedPet = (st.mounted && st.activePet) ? st.activePet : null;
        const nearPet = mountedPet || findBestNearbyTamedPet(st, PET_INTERACT_RANGE);
        if (nearPet) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat && !_eHoldActive) {
            _eHoldActive = true;
            _eHoldFired = false;
            _eHoldTarget = nearPet;
            _eHoldTimer = setTimeout(function () {
              if (!_eHoldActive) return;
              _eHoldFired = true;
              forceResetAllAim();
              if (typeof KNG.openRadialWheel === 'function') {
                KNG.openRadialWheel(_eHoldTarget);
              }
            }, 300);
          }
          return;
        }
      }

      // 4. PHÍM Q:
      //    - Đang cưỡi thú -> Đòn 3 (Chiêu Đặc Biệt / Gầm) mượt 100%, không kẹt tia ngắm xanh!
      //    - Đi bộ -> Chiêu Tướng Q tung mượt trực tiếp theo hướng chuột/nhìn!
      if (code === getBindCode('skillQ', 'KeyQ') && !isModalOpen() && st && st.player) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          forceResetAllAim();
          if (st.mounted && st.activePet) {
            fireMountSpecialQ(st.player.aimAngle);
          } else {
            fireHeroSkillQ(st.player.aimAngle);
          }
        }
        return;
      }

      // 5. PHÍM R khi đang cưỡi thú -> Đòn 4 (Chiêu Sinh Học) mượt 100%
      if (code === getBindCode('mountSkill', 'KeyR') && !isModalOpen() && st && st.mounted && st.activePet) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          forceResetAllAim();
          fireMountBioSkillR(st.player ? st.player.aimAngle : undefined);
        }
        return;
      }
    }, true);

    // --- KEYUP (Xả phím giữ, hoàn tất E tap & xóa sạch cờ ngắm kẹt) ---
    root.addEventListener('keyup', function onV190KeyUp(e) {
      if (!e) return;
      _heldKeys.delete(e.code);

      if (_internalDispatchDepth > 0) return;

      if (e.code === getBindCode('interact', 'KeyE') && _eHoldActive) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const wasHold = _eHoldFired;
        const targetPet = _eHoldTarget;
        clearEHoldState();
        if (!wasHold && targetPet && _liveState) {
          forceResetAllAim();
          if (_liveState.mounted && _liveState.activePet) {
            invokePetActionSilently(_liveState.activePet, 'mount');
          } else {
            mountOrOpenPetDirect(targetPet);
          }
        }
        return;
      }

      // Luôn xả sạch cờ ngắm kẹt trên window keyup cho Q / R
      if (e.code === getBindCode('skillQ', 'KeyQ') || e.code === getBindCode('mountSkill', 'KeyR')) {
        forceResetAllAim();
      }
    }, true);

    // --- MOUSEDOWN ---
    root.addEventListener('mousedown', function onV190MouseDown(e) {
      if (!e) return;
      _heldMouseButtons.add(e.button);
      if (_internalDispatchDepth > 0 || isModalOpen()) return;

      // Chuột trái -> luôn đảm bảo không còn tia ngắm kẹt chặn đòn đánh thường
      if (e.button === 0) {
        forceResetAllAim();
      }

      // Chuột phải khi đang cưỡi thú trên canvas -> Tung Đòn 2 ngay lập tức!
      if (e.button === 2 && _liveState && _liveState.mounted && _liveState.activePet) {
        const canvas = typeof document !== 'undefined' && (document.getElementById('game-canvas') || document.querySelector('canvas'));
        if (!canvas || e.target === canvas) {
          e.preventDefault();
          e.stopImmediatePropagation();
          forceResetAllAim();
          fireMountAtk2RightClick(_liveState.player ? _liveState.player.aimAngle : undefined);
        }
      }
    }, true);

    // --- MOUSEUP ---
    root.addEventListener('mouseup', function onV190MouseUp(e) {
      if (!e) return;
      _heldMouseButtons.delete(e.button);
      if (_internalDispatchDepth > 0) return;
      if (e.button === 2 || e.button === 0) {
        forceResetAllAim();
      }
    }, true);

    // --- POINTER TRACKING (Mobile / Touch fail-safe) ---
    root.addEventListener('pointerdown', function onV190PtrDown(e) {
      if (e && e.pointerId !== undefined) _activePointers.add(e.pointerId);
    }, true);

    root.addEventListener('pointerup', function onV190PtrUp(e) {
      if (e && e.pointerId !== undefined) _activePointers.delete(e.pointerId);
      forceResetAllAim();
    }, true);

    root.addEventListener('pointercancel', function onV190PtrCancel(e) {
      if (e && e.pointerId !== undefined) _activePointers.delete(e.pointerId);
      forceResetAllAim();
    }, true);

    // --- BLUR / VISIBILITYCHANGE ---
    root.addEventListener('blur', function onV190Blur() {
      _heldKeys.clear();
      _heldMouseButtons.clear();
      _activePointers.clear();
      clearEHoldState();
      forceResetAllAim();
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function onV190VisChange() {
        if (document.hidden) {
          _heldKeys.clear();
          _heldMouseButtons.clear();
          _activePointers.clear();
          clearEHoldState();
          forceResetAllAim();
        }
      });
    }
  }

  // ==========================================================================
  // 8. HOOK VÀO VÒNG LẶP CẬP NHẬT (`PixelFxVFX.update`) & VẼ (`Render.render`)
  // ==========================================================================
  let _liveSyncAccum = 0;

  function hookGameLoopAndRender() {
    const pfx = KNG.PixelFxVFX || root.PixelFxVFX;
    if (pfx && typeof pfx.update === 'function' && !pfx._v190Hooked) {
      const origUpdate = pfx.update;
      pfx.update = function v190SyncedUpdate(dt, state) {
        if (state) {
          _liveState = state;
          tickAimFailsafe();
          applyGentleArkStarvationRefund(dt, state);
          updateTamedPetsOwnerGlance(state);
          syncMobileFlyButtonUI(state);

          _liveSyncAccum += (Number(dt) || 0.016);
          if (_liveSyncAccum >= 0.12) {
            _liveSyncAccum = 0;
            syncPetWeightLiveDom();
          }
        }
        return origUpdate.call(this, dt, state);
      };
      pfx._v190Hooked = true;
    }

    const R = KNG.Render;
    if (R && typeof R.render === 'function' && !R._v190RenderHooked) {
      const origRender = R.render;
      R.render = function v190RenderWrap(ctx, state, vw, vh) {
        if (state) _liveState = state;
        tickAimFailsafe();
        return origRender.call(this, ctx, state, vw, vh);
      };
      R._v190RenderHooked = true;
    }
  }

  // ==========================================================================
  // 9. KHỞI TẠO & CÀI ĐẶT TOÀN BỘ HOTFIX v1.9.0
  // ==========================================================================
  function installAllFixes() {
    migrateArkFlyKeybindToSpace();
    injectV190Styles();
    patchSkillAimEngine();
    patchArkPetWeightDisplay();
    normalizeAllCreatureModels();
    patchModelEngineRegistryAndCorpse();
    patchModelEngineSaddleSnap();
    autoLoadMissingNewModelScripts();
    hookGameLoopAndRender();
    bindAllV190InputListeners();
  }

  installAllFixes();

  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installAllFixes, { once: true });
    }
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('load', installAllFixes, { once: true });
    }
  }

  KNG.HotfixV190 = {
    version: VERSION,
    _installed: true,
    installAllFixes: installAllFixes,
    forceResetAllAim: forceResetAllAim,
    computeArkPetWeightInfo: computeArkPetWeightInfo,
    normalizeAllCreatureModels: normalizeAllCreatureModels,
    snapSaddleToActualBack: snapSaddleToActualBack,
    findBestNearbyTamedPet: findBestNearbyTamedPet,
    openPetInventoryDirect: openPetInventoryDirect,
    mountOrOpenPetDirect: mountOrOpenPetDirect,
    clearBackPixelCache: function () { _backPixelCache.clear(); }
  };
  root.HotfixV190 = KNG.HotfixV190;
})(typeof window !== 'undefined' ? window : globalThis);