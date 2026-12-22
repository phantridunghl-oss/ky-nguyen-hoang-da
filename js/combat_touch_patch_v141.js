/**
 * MODULE: combat_touch_patch_v141.js
 * Dự án: Kỷ Nguyên Hoang Dã: Ký Ức Thép (Patch v1.4.1)
 * Gồm:
 *  1. Bảng cân bằng vũ khí, băng đạn & cơ chế nạp đạn (Reload) theo dt
 *  2. Điều hướng chạm màn hình (Tap-to-Move & Touch-Hold Steer)
 *  3. Vá lỗi xuất / nạp file Save .json (chống BOM, validate, cross-browser)
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  // =========================================================================
  // 1. BẢNG CÂN BẰNG VŨ KHÍ, TỐC ĐỘ ĐÁNH & CƠ CHẾ ĐẠN (WEAPON BALANCE PROFILES)
  // =========================================================================
  const WEAPON_BALANCE_PROFILES = {
    // --- CẬN CHIẾN (MELEE) ---
    dagger:       { category: 'melee', attackInterval: 0.38, staminaCost: 4,  range: 55,  arcDeg: 70,  moveSpeedMult: 1.00 },
    tool_light:   { category: 'melee', attackInterval: 0.64, staminaCost: 6,  range: 68,  arcDeg: 85,  moveSpeedMult: 0.95 },
    spear:        { category: 'melee', attackInterval: 0.75, staminaCost: 7,  range: 115, arcDeg: 38,  moveSpeedMult: 0.95, armorPen: 0.15 },
    sword:        { category: 'melee', attackInterval: 0.60, staminaCost: 8,  range: 82,  arcDeg: 110, moveSpeedMult: 0.95 },
    club:         { category: 'melee', attackInterval: 0.68, staminaCost: 8,  range: 75,  arcDeg: 100, moveSpeedMult: 0.92, torporMult: 1.8 },
    heavy_2h:     { category: 'melee', attackInterval: 1.22, staminaCost: 15, range: 98,  arcDeg: 145, moveSpeedMult: 0.80, armorPen: 0.30 },

    // --- TẦM XA (RANGED) ---
    slingshot:    { category: 'ranged', magSize: 1,  maxAmmoStack: 100, fireInterval: 0.55, reloadTime: 0.40, reloadMode: 'single_auto',    spreadDeg: 3.0, ammoType: 'stone_ammo' },
    bow:          { category: 'ranged', magSize: 1,  maxAmmoStack: 60,  fireInterval: 0.75, reloadTime: 0.35, reloadMode: 'draw_charge',    minDrawTime: 0.25, fullDrawTime: 0.70, spreadDeg: 1.8, ammoType: 'arrow' },
    crossbow:     { category: 'ranged', magSize: 1,  maxAmmoStack: 50,  fireInterval: 0.30, reloadTime: 1.45, reloadMode: 'magazine',       spreadDeg: 1.0, ammoType: 'bolt', underwater: true },
    crossbow_3:   { category: 'ranged', magSize: 3,  maxAmmoStack: 60,  fireInterval: 0.28, reloadTime: 1.75, reloadMode: 'magazine',       spreadDeg: 2.2, ammoType: 'bolt', underwater: true },
    longneck:     { category: 'ranged', magSize: 1,  maxAmmoStack: 40,  fireInterval: 0.40, reloadTime: 2.20, reloadMode: 'magazine',       spreadDeg: 0.4, ammoType: 'rifle_dart' },
    pistol:       { category: 'ranged', magSize: 6,  maxAmmoStack: 60,  fireInterval: 0.28, reloadTime: 1.50, reloadMode: 'magazine',       spreadDeg: 2.5, ammoType: 'pistol_bullet' },
    shotgun_db:   { category: 'ranged', magSize: 2,  maxAmmoStack: 48,  fireInterval: 0.32, reloadTime: 1.80, reloadMode: 'magazine',       pellets: 7, spreadDeg: 14.0, ammoType: 'shotgun_shell' },
    shotgun_pump: { category: 'ranged', magSize: 6,  maxAmmoStack: 48,  fireInterval: 0.65, reloadTime: 0.45, reloadMode: 'shell_by_shell', pellets: 8, spreadDeg: 11.5, ammoType: 'shotgun_shell' },
    assault_ar:   { category: 'ranged', magSize: 30, maxAmmoStack: 120, fireInterval: 0.11, reloadTime: 2.10, reloadMode: 'magazine',       spreadDeg: 3.5, maxSpreadDeg: 7.5, ammoType: 'ar_bullet' },
    aether_rail:  { category: 'ranged', magSize: 5,  maxAmmoStack: 30,  fireInterval: 0.95, reloadTime: 2.60, reloadMode: 'magazine',       chargeDelay: 0.30, pierceCount: 4, spreadDeg: 0.0, ammoType: 'aether_cell' }
  };

  // Bộ quản lý trạng thái Vũ khí & Nạp đạn theo thời gian thực (100% dt)
  class WeaponCombatController {
    constructor() {
      this.cooldownTimer = 0;
      this.isReloading = false;
      this.reloadTimer = 0;
      this.reloadDuration = 1;
      this.currentWeaponId = null;
      this.magStateByWeaponUid = Object.create(null);
    }

    getProfile(weaponDef) {
      if (!weaponDef) return WEAPON_BALANCE_PROFILES.dagger;
      if (weaponDef.balanceClass && WEAPON_BALANCE_PROFILES[weaponDef.balanceClass]) {
        return WEAPON_BALANCE_PROFILES[weaponDef.balanceClass];
      }
      const key = String(weaponDef.id || weaponDef.subType || '').toLowerCase();
      if (key === 'fists') return WEAPON_BALANCE_PROFILES.dagger;
      if (key.includes('blowpipe') || key.includes('air_tranq')) return WEAPON_BALANCE_PROFILES.slingshot;
      if (key.includes('tranq_rifle')) return WEAPON_BALANCE_PROFILES.longneck;
      if (key.includes('harpoon')) return WEAPON_BALANCE_PROFILES.crossbow;
      if (key.includes('rail') || key.includes('ion_cannon') || key.includes('aether') || key.includes('plasma_rifle') || key.includes('plasma_gun') || key.includes('ignis_cannon')) return WEAPON_BALANCE_PROFILES.aether_rail;
      if (key.includes('emp_gun') || key.includes('acid_gun')) return WEAPON_BALANCE_PROFILES.pistol;
      if (key.includes('grenade_launcher')) return WEAPON_BALANCE_PROFILES.shotgun_db;
      if (key.includes('assault') || key.includes('smg') || key.includes('rifle')) return key.includes('sniper') ? WEAPON_BALANCE_PROFILES.longneck : WEAPON_BALANCE_PROFILES.assault_ar;
      if (key.includes('pump')) return WEAPON_BALANCE_PROFILES.shotgun_pump;
      if (key.includes('shotgun')) return WEAPON_BALANCE_PROFILES.shotgun_db;
      if (key.includes('longneck') || key.includes('sniper')) return WEAPON_BALANCE_PROFILES.longneck;
      if (key.includes('pistol') || key.includes('revolver')) return WEAPON_BALANCE_PROFILES.pistol;
      if (key.includes('repeat') || key.includes('multi_cross') || key.includes('arachne_bow')) return WEAPON_BALANCE_PROFILES.crossbow_3;
      if (key.includes('xbow') || key.includes('crossbow')) return WEAPON_BALANCE_PROFILES.crossbow;
      if (key.includes('sling')) return WEAPON_BALANCE_PROFILES.slingshot;
      if (key.includes('bow')) return WEAPON_BALANCE_PROFILES.bow;
      if (key.includes('spear') || key.includes('pike') || key.includes('lance') || key.includes('trident')) return weaponDef.mode === 'ranged' ? WEAPON_BALANCE_PROFILES.crossbow : WEAPON_BALANCE_PROFILES.spear;
      if (key.includes('hammer') || key.includes('greatsword') || key.includes('titan') || key.includes('ignis_blade') || key.includes('scythe')) return WEAPON_BALANCE_PROFILES.heavy_2h;
      if (key.includes('club') || key.includes('mace')) return WEAPON_BALANCE_PROFILES.club;
      if (key.includes('axe') || key.includes('pick') || key.includes('sickle')) return WEAPON_BALANCE_PROFILES.tool_light;
      if (key.includes('dagger') || key.includes('knife')) return WEAPON_BALANCE_PROFILES.dagger;
      if (weaponDef.mode === 'ranged' || weaponDef.mode === 'tranq' || weaponDef.mode === 'emp' || weaponDef.mode === 'harpoon' || weaponDef.mode === 'spread') {
        return WEAPON_BALANCE_PROFILES.pistol;
      }
      return WEAPON_BALANCE_PROFILES.sword;
    }

    ensureMagInitialized(weaponUid, profile) {
      if (profile.category !== 'ranged') return 0;
      if (this.magStateByWeaponUid[weaponUid] === undefined) {
        this.magStateByWeaponUid[weaponUid] = profile.magSize;
      }
      return this.magStateByWeaponUid[weaponUid];
    }

    onSwitchWeapon(newWeaponUid) {
      if (this.currentWeaponId !== newWeaponUid) {
        const hadPrev = this.currentWeaponId !== null;
        this.currentWeaponId = newWeaponUid;
        // Hủy nạp đạn dở khi đổi súng (chống exploit hủy animation nạp)
        this.isReloading = false;
        this.reloadTimer = 0;
        if (hadPrev) this.cooldownTimer = Math.max(this.cooldownTimer, 0.18);
      }
    }

    startReload(weaponUid, weaponDef, inventoryAdapter) {
      const profile = this.getProfile(weaponDef);
      if (profile.category !== 'ranged' || this.isReloading) return false;

      const curMag = this.ensureMagInitialized(weaponUid, profile);
      if (curMag >= profile.magSize) return false;

      const reserveAmmo = inventoryAdapter ? inventoryAdapter.countAmmo(profile.ammoType) : 999;
      if (reserveAmmo <= 0) return false;

      this.isReloading = true;
      this.reloadDuration = Math.max(0.15, profile.reloadTime || 1.0);
      this.reloadTimer = this.reloadDuration;
      if (inventoryAdapter && inventoryAdapter.playSfx) inventoryAdapter.playSfx('reload_start');
      return true;
    }

    tryAttack(weaponUid, weaponDef, playerStats, inventoryAdapter) {
      const profile = this.getProfile(weaponDef);
      this.onSwitchWeapon(weaponUid);

      if (this.cooldownTimer > 0) return { ok: false, reason: 'cooldown' };

      // CẬN CHIẾN
      if (profile.category === 'melee') {
        if (playerStats && playerStats.stamina < profile.staminaCost) {
          return { ok: false, reason: 'no_stamina' };
        }
        if (playerStats) playerStats.stamina -= profile.staminaCost;
        const atkSpeedBonus = (playerStats && playerStats.attackSpeedBonus) ? playerStats.attackSpeedBonus : 0;
        this.cooldownTimer = profile.attackInterval / (1 + Math.min(0.6, atkSpeedBonus));
        return { ok: true, mode: 'melee', profile };
      }

      // TẦM XA
      const curMag = this.ensureMagInitialized(weaponUid, profile);

      // Cho phép Shotgun nạp từng viên (shell_by_shell) ngắt nạp để bắn ngay khi đã có >= 1 viên
      if (this.isReloading) {
        if (profile.reloadMode === 'shell_by_shell' && curMag > 0) {
          this.isReloading = false;
          this.reloadTimer = 0;
        } else {
          return { ok: false, reason: 'reloading' };
        }
      }

      if (curMag <= 0) {
        const started = this.startReload(weaponUid, weaponDef, inventoryAdapter);
        return { ok: false, reason: started ? 'empty_mag_auto_reload' : 'no_ammo' };
      }

      // Trừ 1 viên trong băng và đặt nhịp bắn
      this.magStateByWeaponUid[weaponUid] = curMag - 1;
      this.cooldownTimer = profile.fireInterval;

      // Tự động lên đạn ngay nếu bắn viên cuối cùng
      if (this.magStateByWeaponUid[weaponUid] === 0) {
        this.startReload(weaponUid, weaponDef, inventoryAdapter);
      }

      return {
        ok: true,
        mode: 'ranged',
        profile,
        remainingMag: this.magStateByWeaponUid[weaponUid],
        magSize: profile.magSize
      };
    }

    update(dt, weaponUid, weaponDef, inventoryAdapter) {
      if (this.cooldownTimer > 0) {
        this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
      }

      if (!this.isReloading) return;

      const profile = this.getProfile(weaponDef);
      if (profile.category !== 'ranged') {
        this.isReloading = false;
        this.reloadTimer = 0;
        return;
      }

      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const curMag = this.ensureMagInitialized(weaponUid, profile);
        const reserve = inventoryAdapter ? inventoryAdapter.countAmmo(profile.ammoType) : 999;

        if (profile.reloadMode === 'shell_by_shell') {
          if (curMag < profile.magSize && reserve > 0) {
            if (inventoryAdapter && inventoryAdapter.consumeAmmo) inventoryAdapter.consumeAmmo(profile.ammoType, 1);
            this.magStateByWeaponUid[weaponUid] = curMag + 1;
            if (inventoryAdapter && inventoryAdapter.playSfx) inventoryAdapter.playSfx('shell_insert');
            const newReserve = inventoryAdapter ? inventoryAdapter.countAmmo(profile.ammoType) : 999;
            if (this.magStateByWeaponUid[weaponUid] < profile.magSize && newReserve > 0) {
              this.reloadDuration = Math.max(0.15, profile.reloadTime || 0.45);
              this.reloadTimer = this.reloadDuration;
              return;
            }
          }
          this.isReloading = false;
          this.reloadTimer = 0;
          if (inventoryAdapter && inventoryAdapter.playSfx) inventoryAdapter.playSfx('reload_done');
        } else {
          const need = Math.max(0, profile.magSize - curMag);
          const load = Math.min(need, Math.max(0, reserve));
          if (load > 0) {
            if (inventoryAdapter && inventoryAdapter.consumeAmmo) inventoryAdapter.consumeAmmo(profile.ammoType, load);
            this.magStateByWeaponUid[weaponUid] = curMag + load;
          }
          this.isReloading = false;
          this.reloadTimer = 0;
          if (inventoryAdapter && inventoryAdapter.playSfx) inventoryAdapter.playSfx('reload_done');
        }
      }
    }

    getHudState(weaponUid, weaponDef, inventoryAdapter) {
      const profile = this.getProfile(weaponDef);
      if (profile.category !== 'ranged') {
        return { isRanged: false, curMag: 0, magSize: 0, reserve: 0, isReloading: false, reloadProg: 0 };
      }
      const curMag = this.ensureMagInitialized(weaponUid, profile);
      const reserve = inventoryAdapter ? inventoryAdapter.countAmmo(profile.ammoType) : 999;
      const reloadProg = this.isReloading
        ? Math.max(0, Math.min(1, 1 - this.reloadTimer / Math.max(0.05, this.reloadDuration)))
        : 0;
      return {
        isRanged: true,
        curMag,
        magSize: profile.magSize,
        reserve,
        isReloading: this.isReloading,
        reloadTimer: Math.max(0, this.reloadTimer),
        reloadProg
      };
    }
  }

  // =========================================================================
  // 2. ĐIỀU HƯỚNG CHẠM MÀN HÌNH (TAP-TO-MOVE & TOUCH-HOLD STEER)
  // =========================================================================
  class TouchNavigationController {
    constructor() {
      this.touchId = null;
      this.holding = false;
      this.holdTime = 0;
      this.steerWorld = null;
      this.target = null; // { x, y, life }
    }

    get active() {
      return this.holding || !!this.target;
    }

    startTouch(touchId, wx, wy) {
      this.touchId = touchId;
      this.holding = true;
      this.holdTime = 0;
      this.steerWorld = { x: wx, y: wy };
      this.target = { x: wx, y: wy, life: 4.0 };
    }

    moveTouch(touchId, wx, wy) {
      if (!this.holding || this.touchId !== touchId) return false;
      this.steerWorld = { x: wx, y: wy };
      this.target = { x: wx, y: wy, life: 4.0 };
      return true;
    }

    endTouch(touchId) {
      if (this.touchId !== touchId) return false;
      this.touchId = null;
      this.holding = false;
      // Nếu giữ lâu rồi thả (Touch-Hold Steer), dừng luôn; nếu chạm nhanh (Tap-to-Move), đi tới đích
      if (this.holdTime > 0.35) {
        this.target = null;
        this.steerWorld = null;
      }
      return true;
    }

    cancel() {
      this.touchId = null;
      this.holding = false;
      this.holdTime = 0;
      this.steerWorld = null;
      this.target = null;
    }

    getMoveVector(px, py, dt) {
      if (this.holding && this.steerWorld) {
        this.holdTime += dt;
        const dx = this.steerWorld.x - px;
        const dy = this.steerWorld.y - py;
        const d = Math.hypot(dx, dy);
        if (d < 14) return { dx: 0, dy: 0, active: false };
        return { dx: dx / d, dy: dy / d, active: true };
      }
      if (this.target) {
        this.target.life -= dt;
        const dx = this.target.x - px;
        const dy = this.target.y - py;
        const d = Math.hypot(dx, dy);
        if (d <= 16 || this.target.life <= 0) {
          this.target = null;
          return { dx: 0, dy: 0, active: false };
        }
        return { dx: dx / d, dy: dy / d, active: true };
      }
      return { dx: 0, dy: 0, active: false };
    }
  }

  // =========================================================================
  // 3. VÁ LỖI XUẤT / NẠP FILE SAVE .JSON AN TOÀN ĐA TRÌNH DUYỆT & MOBILE
  // =========================================================================
  function parseAndValidateSaveJson(rawText) {
    if (typeof rawText !== 'string' || !rawText.trim()) {
      return { ok: false, error: 'File Save trống hoặc không đọc được.' };
    }
    const clean = rawText.replace(/^\uFEFF/, '').trim();
    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch (err) {
      return { ok: false, error: 'Định dạng JSON không hợp lệ: ' + (err && err.message ? err.message : 'lỗi cú pháp') };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Cấu trúc file Save không đúng (phải là Object JSON).' };
    }
    if (!parsed.player || typeof parsed.player !== 'object') {
      if (typeof parsed.lv === 'number' || parsed.name) {
        parsed = { player: parsed, inv: parsed.inv || {}, pets: parsed.pets || [] };
      } else {
        return { ok: false, error: 'File Save thiếu dữ liệu nhân vật (player).' };
      }
    }
    return { ok: true, data: parsed, normalizedJson: JSON.stringify(parsed) };
  }

  function downloadJsonFile(filename, jsonString) {
    const content = typeof jsonString === 'string' ? jsonString : JSON.stringify(jsonString || {});
    try {
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'ky-nguyen-hoang-da-save.json';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(url);
      }, 2000);
      return true;
    } catch (err) {
      try {
        if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
          global.navigator.clipboard.writeText(content);
        }
      } catch (_) {}
      return false;
    }
  }

  global.KNG.CombatV141 = {
    WEAPON_BALANCE_PROFILES,
    WeaponCombatController,
    TouchNavigationController,
    parseAndValidateSaveJson,
    downloadJsonFile
  };
})(typeof window !== 'undefined' ? window : globalThis);
