/**
 * ============================================================================
 * KỶ NGUYÊN HOANG DÃ — HOTFIX v1.8.9: CHUẨN HÓA PHÍM TẮT & CHIÊU THỨC CHUẨN ARK
 * Đường dẫn lưu file: data/models/hotfix_v187_keybind_skill_remap.js
 * ============================================================================
 * Module độc lập tự động hook sạch ở cuối index.html (sau js/game.js và
 * data/models/skill_aim_vfx_sync.js). Không sinh listener trùng lặp, 0% trùng phím!
 *
 * Sơ đồ điều khiển chuẩn ARK (PC & Mobile):
 * 1. KHI ĐI BỘ (Unmounted):
 *    - Chuột Trái / #btn-attack      : Đánh thường / Bắn súng / Khai thác công cụ
 *    - Phím Q / #btn-skill-q         : Kỹ năng chủ động của Vị Tướng (hỗ trợ Hold-to-Aim)
 *    - Phím R / #btn-reload          : CHỈ Nạp đạn vũ khí tầm xa (không gọi nhầm Lên cưỡi)
 *    - Phím E / #btn-interact        : Bấm nhanh = Tương tác / Lên cưỡi; Giữ >=300ms = Radial Wheel
 *    - Phím Space / #btn-dash        : Lướt né (Dash); Phím Z (hoặc giữ #btn-dash 0.3s Mobile) = Ngồi lén
 *    - Phím C / #btn-dive            : CHỈ Lặn sâu / Ngoi lên (khóa trên đất khô, không mở bảng Chỉ Số)
 *    - Phím B                        : Mở bảng Chỉ Số nhân vật (stats)
 *    - Phím X / Shift+X              : Đổi loại đạn (X) / Bom khói (Shift+X)
 *    - Phím I                        : Mở Túi đồ (Balo)
 *
 * 2. KHI ĐANG CƯỠI THÚ (Mounted — Tách bạch 100%):
 *    - Đòn 1 (Cắn / Vuốt trước)      : Chuột Trái / #btn-attack
 *    - Đòn 2 (Quật đuôi / Húc / Dậm) : Chuột Phải / #btn-mount-atk2 (gỡ bỏ trùng trên Q & ẩn #btn-skill-q)
 *    - Đòn 3 (Chiêu Đặc Biệt / Gầm)  : Phím Q hoặc Chuột Giữa / #btn-mount-skill (hỗ trợ Hold-to-Aim 360°)
 *    - Đòn 4 (Chiêu Sinh Học riêng)  : Phím R bấm trực tiếp (không cần Shift+R) / #btn-mount-skill-2
 *    - Bay / Hạ cánh thú bay         : Phím F hoặc Space bấm 1 lần là Bay/Đáp ngay (không mở nhầm pet_detail)
 *    - Mở Kho & Chỉ số thú cưỡi      : Phím I hoặc Shift+F (chuẩn ARK)
 *    - Quắp thú nhỏ                  : Phím G / #btn-grab
 *    - Xuống yên                     : Phím E / #btn-interact
 * ============================================================================
 */
(function (global) {
  'use strict';

  const root = global || (typeof window !== 'undefined' ? window : globalThis);
  const KNG = (root.KNG = root.KNG || {});

  if (KNG.HotfixV187KeybindRemap && KNG.HotfixV187KeybindRemap._installed) {
    return;
  }

  const VERSION = '1.8.9';
  const KEYBIND_STORAGE_KEY = 'KNG_KEYBINDS';

  // Bảng phím mặc định chuẩn hóa v1.8.9 (0% trùng lặp)
  const REMAP_DEFAULTS = {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    sprint: 'ShiftLeft',
    sit: 'KeyZ',
    dash: 'Space',
    fly: 'Space',
    dive: 'KeyC',
    interact: 'KeyE',
    skillQ: 'KeyQ',       // Đi bộ: Chiêu Tướng | Cưỡi: Đòn 3 (Chiêu Đặc Biệt)
    mountSkill: 'KeyR',   // Đi bộ: Nạp đạn | Cưỡi: Đòn 4 (Chiêu Sinh Học)
    grab: 'KeyG',
    stats: 'KeyB',        // Mở bảng Chỉ Số nhân vật (tách khỏi phím C)
    ammo: 'KeyX',         // Đổi đạn (tách khỏi phím B)
    spyglass: 'KeyN',
    bag: 'KeyI',          // Đi bộ: Balo | Cưỡi: Kho & Chỉ số thú cưỡi
    tech: 'KeyT',
    tribe: 'KeyL',
    map: 'KeyM'
  };

  let _liveState = null;
  let _bypassDepth = 0;
  let _lastSyncMs = 0;
  let _listenersBound = false;
  let _modalObserver = null;
  let _stylesInjected = false;

  // ==========================================================================
  // 1. HÀM TIỆN ÍCH ĐỌC KEYBIND, TRẠNG THÁI & GỌI HÀNH ĐỘNG GỐC AN TOÀN
  // ==========================================================================
  function getRawStoredKeybinds() {
    try {
      const raw = typeof localStorage !== 'undefined' && localStorage.getItem(KEYBIND_STORAGE_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
  }

  function getStoredKeybinds() {
    const parsed = getRawStoredKeybinds();
    const merged = Object.assign({}, REMAP_DEFAULTS, parsed);
    // Di cư an toàn người chơi cũ có ammo === 'KeyB' trùng với stats === 'KeyB'
    if (parsed.ammo === 'KeyB' && !parsed.stats) {
      merged.ammo = 'KeyX';
    }
    return merged;
  }

  function getBind(action) {
    const kb = getStoredKeybinds();
    return kb[action] || REMAP_DEFAULTS[action];
  }

  function fmtKey(code) {
    return String(code || '')
      .replace(/^Key/, '')
      .replace(/^Digit/, '')
      .replace('ShiftLeft', 'Shift')
      .replace('ShiftRight', 'Shift')
      .replace('Space', 'Space')
      .replace('Arrow', '↑');
  }

  function isModalOpen() {
    if (typeof document === 'undefined') return false;
    const modal = document.getElementById('modal');
    return !!(modal && !modal.classList.contains('hidden'));
  }

  function isTextInputTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
  }

  function isListeningForKeybind() {
    if (typeof document === 'undefined') return false;
    return !!document.querySelector('.keybind-btn.listening');
  }

  function showToast(msg, kind) {
    if (!msg) return;
    if (typeof KNG.toast === 'function') {
      KNG.toast(msg, kind || 'info');
      return;
    }
    const box = typeof document !== 'undefined' && (document.getElementById('toast-box') || document.getElementById('toast'));
    if (box) {
      const div = document.createElement('div');
      div.className = 'toast ' + (kind || 'info');
      div.textContent = msg;
      box.appendChild(div);
      setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 2600);
    }
  }

  function isMountedFlyer(st) {
    return !!(st && st.mounted && st.activePet && st.activePet.habitat === 'air');
  }

  function canPlayerDiveNow(st) {
    if (!st || !st.player) return false;
    if (st.diving) return true;
    const z = KNG.ZONES && KNG.ZONES[st.zoneId];
    if (!z || !z.canDive || z.isLava || z.isSky || z.isCave) return false;
    const inDeep = typeof KNG.canDiveAt === 'function'
      ? KNG.canDiveAt(z, st.player.x, st.player.y)
      : !!(st.terrain && (st.terrain.isDeepWater ? st.terrain.isDeepWater(st.player.x, st.player.y) : st.terrain.isWater(st.player.x, st.player.y)));
    if (!inDeep) return false;
    if (!st.mounted) return true;
    if (!st.activePet) return false;
    const sp = KNG.CREATURE_MAP && KNG.CREATURE_MAP[st.activePet.creatureId];
    if (typeof KNG.isPureAquaticSpecies === 'function' && KNG.isPureAquaticSpecies(sp)) return true;
    if (typeof KNG.isAmphibiousSpecies === 'function' && KNG.isAmphibiousSpecies(sp)) return true;
    return !!(sp && sp.habitat === 'water');
  }

  function isHoldingRangedWeapon(st) {
    if (!st || !st.player || !Array.isArray(KNG.WEAPONS)) return false;
    const w = KNG.WEAPONS.find(x => x.id === st.player.weaponId);
    return !!(w && w.mode && w.mode !== 'melee');
  }

  function hasDistinctBioSkill(st) {
    if (!st || !st.mounted || !st.activePet || !KNG.CREATURE_MAP) return false;
    const sp = KNG.CREATURE_MAP[st.activePet.creatureId];
    if (!sp) return false;
    const prim = typeof KNG.getCreatureSpecial === 'function' ? KNG.getCreatureSpecial(sp, st.activePet.element) : null;
    const bio = typeof KNG.getCreatureBioSkill === 'function' ? KNG.getCreatureBioSkill(sp) : null;
    return !!(bio && (!prim || bio.id !== prim.id));
  }

  /**
   * Gửi KeyboardEvent nội bộ vượt qua capture-phase của module này và SkillAim
   * để kích hoạt đúng hàm đóng gói trong js/game.js mà không tạo listener trùng.
   */
  function dispatchBypassKey(code, opts) {
    const o = opts || {};
    const sa = KNG.SkillAim;
    const prevSaDisp = sa && sa.aimState ? sa.aimState._dispatching : undefined;
    _bypassDepth += 1;
    if (sa && sa.aimState) sa.aimState._dispatching = true;
    try {
      const ev = new KeyboardEvent(o.type || 'keydown', {
        code,
        key: o.key || code.replace(/^Key/, '').toLowerCase(),
        shiftKey: !!o.shiftKey,
        ctrlKey: !!o.ctrlKey,
        altKey: !!o.altKey,
        bubbles: true,
        cancelable: true
      });
      root.dispatchEvent(ev);
    } finally {
      if (sa && sa.aimState && prevSaDisp !== undefined) sa.aimState._dispatching = prevSaDisp;
      _bypassDepth = Math.max(0, _bypassDepth - 1);
    }
  }

  // Các hành động chuẩn hóa gọn gàng (1 nguồn gọi duy nhất)
  function triggerMountSpecialNow(angle) {
    const st = _liveState;
    if (!st || !st.mounted || !st.activePet) return false;
    if (typeof angle === 'number' && !Number.isNaN(angle) && st.player) {
      st.player.aimAngle = angle;
    }
    // Trong game.js: KeyR (không Shift) khi mounted gọi triggerMountSpecial(state.player.aimAngle)
    dispatchBypassKey(getBind('mountSkill') || 'KeyR', { shiftKey: false });
    return true;
  }

  function triggerMountBioSkillNow(angle) {
    const st = _liveState;
    if (!st || !st.mounted || !st.activePet) return false;
    if (!hasDistinctBioSkill(st)) {
      showToast('🐾 Loài này không có Chiêu Sinh Học thứ 2 — dùng [Q] cho Chiêu Đặc Biệt!', 'info');
      return false;
    }
    if (typeof angle === 'number' && !Number.isNaN(angle) && st.player) {
      st.player.aimAngle = angle;
    }
    // Trong game.js: Shift+KeyR khi mounted gọi triggerMountBioSkill(state.player.aimAngle)
    dispatchBypassKey(getBind('mountSkill') || 'KeyR', { shiftKey: true });
    return true;
  }

  function triggerFlyToggleNow() {
    const st = _liveState;
    if (!st || !st.mounted || !st.activePet) return false;
    const bFly = typeof document !== 'undefined' && document.getElementById('btn-fly');
    if (bFly && typeof bFly.click === 'function') {
      bFly.click();
      return true;
    }
    // Fallback: Shift+KeyF trong game.js luôn gọi toggleFly() trực tiếp
    dispatchBypassKey(getBind('fly') || 'KeyF', { shiftKey: true });
    return true;
  }

  function triggerMountPetDetailNow() {
    const st = _liveState;
    if (!st || !st.mounted || !st.activePet) return false;
    // Tạm bảo toàn cờ flying khi gọi nhánh openModal('pet_detail', state.activePet) trong game.js
    const wasFlying = !!st.flying;
    st.flying = false;
    try {
      dispatchBypassKey(getBind('fly') || 'KeyF', { shiftKey: false });
    } finally {
      st.flying = wasFlying;
    }
    return true;
  }

  function triggerPlayerStatsModalNow() {
    const heroBtn = typeof document !== 'undefined' && document.getElementById('btn-open-hero');
    if (heroBtn && typeof heroBtn.click === 'function') {
      heroBtn.click();
      return true;
    }
    return false;
  }

  function triggerReloadOnlyNow() {
    const st = _liveState;
    if (!st || st.mounted) return false;
    if (!isHoldingRangedWeapon(st)) {
      showToast('🔫 [R] chỉ dùng để nạp đạn vũ khí tầm xa (dùng [E] để lên cưỡi thú)!', 'info');
      return false;
    }
    const bRel = typeof document !== 'undefined' && document.getElementById('btn-reload');
    if (bRel && typeof bRel.click === 'function') {
      bRel.click();
      return true;
    }
    dispatchBypassKey(getBind('mountSkill') || 'KeyR', { shiftKey: false });
    return true;
  }

  function triggerCycleAmmoNow() {
    // Trong game.js mặc định ammo là KeyB (hoặc giá trị đã lưu trong KNG_KEYBINDS.ammo)
    const raw = getRawStoredKeybinds();
    const gameAmmoCode = raw.ammo || 'KeyB';
    dispatchBypassKey(gameAmmoCode, { shiftKey: false });
    return true;
  }

  function triggerDiveOnlyNow() {
    const st = _liveState;
    if (!canPlayerDiveNow(st)) {
      showToast('🤿 [C] chỉ dùng để Lặn / Ngoi lên tại vùng nước sâu (mở Chỉ Số bằng phím [B])!', 'info');
      return false;
    }
    const bDive = typeof document !== 'undefined' && document.getElementById('btn-dive');
    if (bDive && typeof bDive.click === 'function') {
      bDive.click();
      return true;
    }
    dispatchBypassKey(getBind('dive') || 'KeyC', { shiftKey: false });
    return true;
  }

  // ==========================================================================
  // 2. HOOK TÍCH HỢP HOLD-TO-AIM VỚI `KNG.SkillAim` (skill_aim_vfx_sync.js)
  // ==========================================================================
  function hookSkillAim() {
    const SA = KNG.SkillAim;
    if (!SA || SA._v187RemapHooked) return;

    // 1. Điều hướng commit của Hold-to-Aim theo sơ đồ v1.8.9:
    //    - slot 'skillQ' khi đang cưỡi -> Đòn 3 (triggerMountSpecial) thay vì Đòn 2 bị trùng!
    //    - slot 'skillQ' khi đi bộ     -> giữ nguyên Chiêu Q của Tướng!
    //    - slot 'skillC' (phím R khi cưỡi) -> Đòn 4 (triggerMountBioSkill) trực tiếp!
    const prevCommit = SA.onSkillCommit;
    SA.onSkillCommit = function v187OnSkillCommit(payload) {
      const p = payload || {};
      const st = p.state || _liveState;

      if (p.slot === 'skillQ' && st && st.mounted && st.activePet) {
        triggerMountSpecialNow(p.angle);
        return true;
      }

      if (p.slot === 'skillC' && st && st.mounted && st.activePet) {
        triggerMountBioSkillNow(p.angle);
        return true;
      }

      if (typeof prevCommit === 'function') {
        return prevCommit.apply(this, arguments);
      }
      return false;
    };

    // 2. Nếu có beginAim: khi đang cưỡi mà nhấn giữ R cho loài không có chiêu sinh học thứ 2 -> báo rõ ngay
    if (typeof SA.beginAim === 'function') {
      const origBeginAim = SA.beginAim;
      SA.beginAim = function v187BeginAim(slot, source, opts) {
        const st = _liveState;
        if (st && st.mounted && st.activePet && source === 'key') {
          if (slot === 'skillC' && !hasDistinctBioSkill(st)) {
            showToast('🐾 Loài này không có Chiêu Sinh Học thứ 2 — dùng [Q] cho Chiêu Đặc Biệt!', 'info');
            return false;
          }
        }
        return origBeginAim.apply(this, arguments);
      };
    }

    SA._v187RemapHooked = true;
  }

  // ==========================================================================
  // 3. BỘ ĐỊNH TUYẾN PHÍM & CHUỘT (CAPTURE-PHASE, 0% TRÙNG LẶP)
  // ==========================================================================
  function bindGlobalInputRemap() {
    if (_listenersBound || typeof root.addEventListener !== 'function') return;
    _listenersBound = true;

    // --- KEYDOWN (Capture Phase: chạy trước game.js) ---
    root.addEventListener('keydown', function onRemapKeyDown(e) {
      if (_bypassDepth > 0 || !e) return;
      if (isTextInputTarget(e.target) || isListeningForKeybind()) return;

      const st = _liveState;
      const modalOpen = isModalOpen();
      const code = e.code;

      const kSkillQ = getBind('skillQ');
      const kMountR = getBind('mountSkill');
      const kFly = getBind('fly');
      const kDash = getBind('dash');
      const kDive = getBind('dive');
      const kBag = getBind('bag');
      const kStats = getBind('stats');
      const kAmmo = getBind('ammo');

      // 1. PHÍM C (Lặn/Nổi): CHỈ dùng lặn nước, KHÓA hoàn toàn việc tự mở bảng Chỉ Số ở đất khô!
      if (code === kDive && !modalOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) triggerDiveOnlyNow();
        return;
      }

      // 2. PHÍM B: Mở bảng Chỉ Số nhân vật (stats) — không trùng C hay đổi đạn
      if (code === kStats && !modalOpen && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) triggerPlayerStatsModalNow();
        return;
      }

      // 3. PHÍM X: Đổi đạn (Shift+X = Bom khói)
      if (code === kAmmo && !modalOpen && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          if (e.shiftKey) {
            dispatchBypassKey('KeyX', { shiftKey: false });
          } else {
            triggerCycleAmmoNow();
          }
        }
        return;
      }

      // 4. PHÍM R:
      //    - Đi bộ: CHỈ Nạp đạn tầm xa (tuyệt đối không gọi nhầm toggleMount)
      //    - Cưỡi thú: Đòn 4 Chiêu Sinh Học trực tiếp (1 phím R, không cần Shift+R)
      if (code === kMountR && !modalOpen) {
        if (st && st.mounted && st.activePet) {
          if (KNG.HotfixV190 && KNG.HotfixV190._installed) return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          if (st && st.mounted && st.activePet) {
            triggerMountBioSkillNow(st.player ? st.player.aimAngle : undefined);
          } else {
            triggerReloadOnlyNow();
          }
        }
        return;
      }

      // 5. PHÍM Q khi đang cưỡi (trường hợp không có SkillAim hoặc SkillAim tắt):
      //    Gọi Đòn 3 (triggerMountSpecial), KHÔNG gọi nhầm Đòn 2 (triggerMountSecondaryAttack)!
      if (code === kSkillQ && !modalOpen && st && st.mounted && st.activePet) {
        const sa = KNG.SkillAim;
        if (!sa || !sa._installed) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) triggerMountSpecialNow(st.player ? st.player.aimAngle : undefined);
          return;
        }
      }

      // 6. PHÍM F:
      //    - Shift + F khi cưỡi thú: Mở nhanh Kho & Chỉ số thú cưỡi (pet_detail)
      //    - F đơn khi cưỡi thú bay: Cất cánh / Hạ cánh NGAY LẬP TỨC (không mở nhầm pet_detail!)
      if (code === kFly) {
        if (KNG.HotfixV190 && KNG.HotfixV190._installed) return;
        if (modalOpen) return; // Cho phép game.js đóng modal pet_detail nếu đang mở
        if (st && st.mounted && st.activePet) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) {
            if (e.shiftKey) {
              triggerMountPetDetailNow();
            } else if (isMountedFlyer(st)) {
              triggerFlyToggleNow();
            } else {
              showToast('🦅 Chỉ thú bay mới cất cánh được (nhấn [I] hoặc [Shift+F] để mở Kho Thú)!', 'info');
            }
          }
          return;
        }
      }

      // 7. PHÍM SPACE khi đang cưỡi thú bay: Bấm 1 lần là Cất cánh / Hạ cánh ngay!
      if (code === kDash && !modalOpen && isMountedFlyer(st)) {
        if (KNG.HotfixV190 && KNG.HotfixV190._installed) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) triggerFlyToggleNow();
        return;
      }

      // 8. PHÍM I khi đang cưỡi thú: Mở nhanh Kho & Chỉ số thú đang cưỡi chuẩn ARK!
      if (code === kBag && !modalOpen && st && st.mounted && st.activePet) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) triggerMountPetDetailNow();
        return;
      }
    }, true);

    // --- KEYUP (Chặn finishQAim của game.js khi đang cưỡi thú để Q không bắn nhầm Đòn 2) ---
    root.addEventListener('keyup', function onRemapKeyUp(e) {
      if (_bypassDepth > 0 || !e) return;
      const st = _liveState;
      if (e.code === getBind('skillQ') && st && st.mounted && st.activePet) {
        const sa = KNG.SkillAim;
        if (!sa || !sa._installed) {
          e.stopImmediatePropagation();
        }
      }
    }, true);

    // --- MOUSEDOWN: Chuột Giữa (button === 1) khi đang cưỡi -> Đòn 3 (Chiêu Đặc Biệt Thú) ---
    root.addEventListener('mousedown', function onRemapMouseDown(e) {
      if (_bypassDepth > 0 || !e || e.button !== 1) return;
      if (isModalOpen()) return;
      const st = _liveState;
      if (!st || !st.mounted || !st.activePet) return;
      const canvas = typeof document !== 'undefined' && (document.getElementById('game-canvas') || document.querySelector('canvas'));
      if (canvas && e.target !== canvas) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      triggerMountSpecialNow(st.player ? st.player.aimAngle : undefined);
    }, true);
  }

  // ==========================================================================
  // 4. ĐỒNG BỘ NHÃN [PHÍM] TRÊN HUD & ẨN NÚT TRÙNG LẶP MOBILE / PC
  // ==========================================================================
  function injectRemapStylesOnce() {
    if (_stylesInjected || typeof document === 'undefined' || !document.head) return;
    _stylesInjected = true;
    const style = document.createElement('style');
    style.id = 'hotfix-v187-keybind-remap-css';
    style.textContent = `
      .v187-kb-card {
        margin-top: 8px;
        padding: 8px 10px;
        border: 1px solid rgba(126, 242, 255, 0.35);
        border-radius: 6px;
        background: rgba(12, 22, 34, 0.78);
        font-size: 11px;
        line-height: 1.5;
        color: #dceeff;
      }
      .v187-kb-card h5 {
        margin: 0 0 4px 0;
        font-size: 11px;
        color: #ffe066;
        letter-spacing: 0.3px;
      }
      .v187-kb-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
        gap: 4px 10px;
      }
      .v187-kb-tag {
        display: inline-block;
        padding: 0 5px;
        border-radius: 3px;
        background: rgba(255, 224, 102, 0.16);
        border: 1px solid rgba(255, 224, 102, 0.45);
        color: #ffe680;
        font-family: Consolas, monospace;
        font-weight: 700;
        font-size: 10px;
      }
      .v187-key-pill {
        position: absolute;
        top: -4px;
        right: -4px;
        padding: 1px 4px;
        border-radius: 4px;
        background: rgba(10, 14, 22, 0.88);
        border: 1px solid rgba(255, 224, 102, 0.6);
        color: #ffe680;
        font-family: Consolas, monospace;
        font-size: 9px;
        font-weight: 700;
        pointer-events: none;
        line-height: 1.1;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureKeyPill(btn, text) {
    if (!btn) return;
    let pill = btn.querySelector('.v187-key-pill');
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'v187-key-pill';
      btn.appendChild(pill);
    }
    if (pill.textContent !== text) pill.textContent = text;
  }

  function syncHudButtonLabels(st) {
    if (typeof document === 'undefined' || !st) return;

    const kQ = fmtKey(getBind('skillQ'));
    const kR = fmtKey(getBind('mountSkill'));
    const kE = fmtKey(getBind('interact'));
    const kF = fmtKey(getBind('fly'));
    const kC = fmtKey(getBind('dive'));
    const kG = fmtKey(getBind('grab'));
    const kB = fmtKey(getBind('stats'));
    const kDash = fmtKey(getBind('dash'));
    const mounted = !!(st.mounted && st.activePet);

    // 1. Nút Chỉ Số Avatar: đổi nhãn từ (C) sang (B)
    const heroBtn = document.getElementById('btn-open-hero');
    if (heroBtn) {
      heroBtn.title = `Chỉ số (${kB}) / Đổi tướng tại Doanh Trại`;
    }

    // 2. Nút #btn-skill-q:
    //    - Đi bộ: hiện bình thường (Kỹ năng Tướng [Q])
    //    - Cưỡi thú: ẨN để không bị trùng 2 nút Đòn 2 với #btn-mount-atk2!
    const qBtn = document.getElementById('btn-skill-q');
    if (qBtn) {
      if (mounted) {
        qBtn.classList.add('hidden');
      } else {
        qBtn.classList.remove('hidden');
        const qKy = qBtn.querySelector('.arc-key');
        if (qKy && qKy.textContent !== kQ) qKy.textContent = kQ;
        qBtn.title = `Kỹ năng Tướng (${kQ} • Giữ để ngắm)`;
      }
    }

    // 3. Nút Đòn 2 (#btn-mount-atk2): Chuột Phải / Đòn Phụ
    const bAtk2 = document.getElementById('btn-mount-atk2');
    if (bAtk2 && mounted) {
      bAtk2.title = 'Đòn Phụ Thú Cưỡi — Quật Đuôi / Dậm / Húc (Chuột Phải)';
      ensureKeyPill(bAtk2, 'RMB');
    }

    // 4. Nút Đòn 3 (#btn-mount-skill): Phím Q / Chuột Giữa
    const bMS = document.getElementById('btn-mount-skill');
    if (bMS && mounted) {
      bMS.title = `Chiêu Đặc Biệt Thú (${kQ} / Chuột Giữa • Giữ để ngắm 360°)`;
      ensureKeyPill(bMS, kQ);
    }

    // 5. Nút Đòn 4 (#btn-mount-skill-2): Phím R trực tiếp (không cần Shift+R)
    const bMS2 = document.getElementById('btn-mount-skill-2');
    if (bMS2 && mounted) {
      bMS2.title = `Chiêu Sinh Học Thú (${kR})`;
      ensureKeyPill(bMS2, kR);
    }

    // 6. Nút Nạp đạn (#btn-reload): CHỈ đi bộ
    const bRel = document.getElementById('btn-reload');
    if (bRel) {
      bRel.title = `Nạp đạn vũ khí tầm xa (${kR})`;
      const rKy = bRel.querySelector('.arc-key');
      if (rKy && rKy.textContent !== kR) rKy.textContent = kR;
    }

    // 7. Nút Tương tác / Xuống yên (#btn-interact)
    const bInt = document.getElementById('btn-interact');
    if (bInt) {
      bInt.title = mounted
        ? `Xuống yên (${kE}) • Giữ 0.3s: Vòng tròn Radial Wheel`
        : `Tương tác / Lên cưỡi (${kE}) • Giữ 0.3s: Vòng tròn Radial Wheel`;
    }

    // 8. Nút Bay (#btn-fly), Quắp (#btn-grab), Lặn (#btn-dive), Lướt (#btn-dash)
    const bFly = document.getElementById('btn-fly');
    if (bFly) bFly.title = `Cất cánh / Hạ cánh (${kF} / ${kDash})`;

    const bGrab = document.getElementById('btn-grab');
    if (bGrab) bGrab.title = `Quắp / Thả thú nhỏ (${kG})`;

    const bDive = document.getElementById('btn-dive');
    if (bDive) bDive.title = `Lặn sâu / Ngoi lên (${kC} — Chỉ dùng dưới nước)`;

    const bDash = document.getElementById('btn-dash');
    if (bDash) {
      bDash.title = isMountedFlyer(st)
        ? `Cất cánh / Hạ cánh (${kDash} / ${kF})`
        : `Chạm: Lướt né (${kDash}) • Phím Z / Giữ 0.3s: Ngồi lén lút`;
    }
  }

  // ==========================================================================
  // 5. ĐỒNG BỘ BẢNG `⚙ CÀI ĐẶT -> 🎮 ĐIỀU KHIỂN` (0% LISTENER TRÙNG LẶP)
  // ==========================================================================
  function syncSettingsControlsModal() {
    if (typeof document === 'undefined') return;
    const body = document.getElementById('modal-body');
    if (!body) return;

    const grid = body.querySelector('.keybind-grid');
    if (!grid || grid.getAttribute('data-v187-synced') === '1') return;
    grid.setAttribute('data-v187-synced', '1');

    // Cập nhật chính xác nhãn từng dòng trong bảng Đổi Phím PC
    const labelOverrides = {
      dive: 'Lặn sâu / Ngoi lên (chỉ dưới nước)',
      skillQ: 'Chiêu Tướng (Đi bộ) / Chiêu Đặc Biệt (Cưỡi)',
      mountSkill: 'Nạp đạn (Đi bộ) / Chiêu Sinh Học (Cưỡi)',
      fly: 'Bay / Hạ cánh (F / Space)',
      bag: 'Balo (Đi bộ) / Kho Thú Cưỡi (Cưỡi)',
      interact: 'Tương tác / Cưỡi / Giữ: Radial',
      ammo: 'Đổi đạn (X) • Bom khói (Shift+X)',
      dash: 'Lướt né (Space) / Bay khi cưỡi thú bay'
    };

    const rows = grid.querySelectorAll('.keybind-row');
    for (let i = 0; i < rows.length; i++) {
      const btn = rows[i].querySelector('[data-kb]');
      const span = rows[i].querySelector('span');
      if (!btn || !span) continue;
      const keyName = btn.getAttribute('data-kb');
      if (labelOverrides[keyName]) {
        span.textContent = labelOverrides[keyName];
      }
      if (keyName === 'ammo' && btn.textContent === 'B') {
        btn.textContent = fmtKey(getBind('ammo'));
      }
    }

    // Chèn bảng tóm tắt sơ đồ chuẩn ARK v1.8.9 ngay dưới keybind-grid (chỉ chèn 1 lần)
    if (!body.querySelector('.v187-kb-card')) {
      const kQ = fmtKey(getBind('skillQ'));
      const kR = fmtKey(getBind('mountSkill'));
      const kE = fmtKey(getBind('interact'));
      const kF = fmtKey(getBind('fly'));
      const kC = fmtKey(getBind('dive'));
      const kG = fmtKey(getBind('grab'));
      const kB = fmtKey(getBind('stats'));
      const kI = fmtKey(getBind('bag'));
      const kX = fmtKey(getBind('ammo'));

      const card = document.createElement('div');
      card.className = 'v187-kb-card';
      card.innerHTML = `
        <h5>🎮 Sơ Đồ Chuẩn ARK v1.8.9 (0% Trùng Phím — PC &amp; Mobile)</h5>
        <div class="v187-kb-grid">
          <div><b>Đi bộ:</b> <span class="v187-kb-tag">LMB</span> Đánh • <span class="v187-kb-tag">${kQ}</span> Chiêu Tướng • <span class="v187-kb-tag">${kR}</span> Nạp Đạn</div>
          <div><b>Sinh tồn:</b> <span class="v187-kb-tag">${kC}</span> Chỉ Lặn/Nổi • <span class="v187-kb-tag">${kB}</span> Chỉ Số • <span class="v187-kb-tag">${kX}</span> Đổi Đạn</div>
          <div><b>Cưỡi thú:</b> <span class="v187-kb-tag">LMB</span> Đòn 1 • <span class="v187-kb-tag">RMB</span> Đòn 2 • <span class="v187-kb-tag">${kQ}/MMB</span> Đòn 3 • <span class="v187-kb-tag">${kR}</span> Đòn 4</div>
          <div><b>Thú bay &amp; Kho:</b> <span class="v187-kb-tag">${kF}/Space</span> Bay/Đáp • <span class="v187-kb-tag">${kG}</span> Quắp • <span class="v187-kb-tag">${kI}/Shift+${kF}</span> Kho Thú • <span class="v187-kb-tag">${kE}</span> Xuống yên</div>
        </div>
      `;
      grid.parentNode.insertBefore(card, grid.nextSibling);
    }
  }

  function observeSettingsModalOnce() {
    if (_modalObserver || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    const body = document.getElementById('modal-body');
    if (!body) return;
    _modalObserver = new MutationObserver(() => {
      syncSettingsControlsModal();
    });
    _modalObserver.observe(body, { childList: true });
    syncSettingsControlsModal();
  }

  // ==========================================================================
  // 6. HOOK VÀO KNG.Render.render ĐỂ LẤY LIVE STATE & ĐỒNG BỘ HUD NHẸ
  // ==========================================================================
  function hookRenderSync() {
    const R = KNG.Render;
    if (!R || typeof R.render !== 'function' || R._v187KeybindHooked) return;

    const origRender = R.render;
    R.render = function v187KeybindWrappedRender(ctx, state, vw, vh) {
      if (state) {
        _liveState = state;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - _lastSyncMs >= 160) {
          _lastSyncMs = now;
          try {
            syncHudButtonLabels(state);
          } catch (_) {}
        }
      }
      return origRender.apply(this, arguments);
    };
    R._v187KeybindHooked = true;
  }

  // ==========================================================================
  // 7. TỰ ĐỘNG CÀI ĐẶT & PUBLIC API (window.KNG.HotfixV187KeybindRemap)
  // ==========================================================================
  function installAll() {
    injectRemapStylesOnce();
    hookSkillAim();
    bindGlobalInputRemap();
    hookRenderSync();
    observeSettingsModalOnce();
  }

  installAll();

  if (typeof root.addEventListener === 'function') {
    root.addEventListener('DOMContentLoaded', installAll, { once: true });
    root.addEventListener('load', installAll, { once: true });
  }

  KNG.HotfixV187KeybindRemap = {
    _installed: true,
    version: VERSION,
    DEFAULTS: REMAP_DEFAULTS,
    installAll,
    getBind,
    syncHudButtonLabels,
    syncSettingsControlsModal,
    triggerMountSpecialNow,
    triggerMountBioSkillNow,
    triggerFlyToggleNow,
    triggerMountPetDetailNow,
    triggerPlayerStatsModalNow,
    triggerReloadOnlyNow,
    triggerCycleAmmoNow,
    triggerDiveOnlyNow
  };
})(typeof window !== 'undefined' ? window : globalThis);