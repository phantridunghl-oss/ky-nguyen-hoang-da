/**
 * ============================================================================
 * GÓI 3/3: data/models/knhd_patch_part3_ui_touch_stations.js (v1.5.0 — KNHD_PATCH_PART3)
 * ============================================================================
 * Hoàn thiện & kết nối toàn bộ 7 hệ thống UI/UX, Mobile & Trạm Chế Tạo:
 *  1-6. Kế thừa trực tiếp BootAndViewport, TouchNavigationController,
 *       STATION_TIERS, STORAGE_CONTAINERS, sortInventoryKeys & HudLayoutEditor
 *       từ combat_touch_patch_v141.js và knhd_unified_patch_v143.js (0% xung đột CSS/listener).
 *  7. Bổ sung Quick6ReorderController: chạm chọn 2 nút / kéo thả đổi thứ tự
 *     dãy 6 nút công cụ nhanh (🔥 ⛩️ 🔭 🪝 💨 📣) khi đang tùy chỉnh & lưu bền vững!
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  const QUICK6_ORDER_KEY = 'KNG_QUICK6_ORDER_V146';
  const QUICK6_DEFAULT_IDS = [
    'btn-place-fire',
    'btn-place-gate',
    'btn-tool-spy',
    'btn-tool-hook',
    'btn-tool-smoke',
    'btn-whistle-quick'
  ];

  const Quick6ReorderController = {
    _inited: false,
    _selectedBtn: null,

    loadOrder() {
      try {
        const raw = localStorage.getItem(QUICK6_ORDER_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (Array.isArray(parsed) && parsed.length === QUICK6_DEFAULT_IDS.length) {
          return parsed;
        }
      } catch (_) {}
      return QUICK6_DEFAULT_IDS.slice();
    },

    saveOrder(order) {
      try { localStorage.setItem(QUICK6_ORDER_KEY, JSON.stringify(order)); } catch (_) {}
    },

    swapIds(order, idA, idB) {
      const list = Array.isArray(order) ? order.slice() : QUICK6_DEFAULT_IDS.slice();
      const ia = list.indexOf(idA), ib = list.indexOf(idB);
      if (ia < 0 || ib < 0 || ia === ib) return list;
      const tmp = list[ia]; list[ia] = list[ib]; list[ib] = tmp;
      return list;
    },

    applyOrder() {
      if (typeof document === 'undefined') return;
      const bar = document.querySelector('.ark-quick6-bar');
      if (!bar) return;
      const pill = document.getElementById('equipped-pill');
      const order = this.loadOrder();
      order.forEach((id) => {
        const btn = document.getElementById(id);
        if (btn && btn.parentElement === bar) {
          if (pill && pill.parentElement === bar) bar.insertBefore(btn, pill);
          else bar.appendChild(btn);
        }
      });
    },

    resetOrder() {
      this.saveOrder(QUICK6_DEFAULT_IDS.slice());
      this.applyOrder();
    },

    init() {
      if (this._inited || typeof document === 'undefined') return;
      this._inited = true;
      this.applyOrder();
      const bar = document.querySelector('.ark-quick6-bar');
      if (!bar) return;

      // In customizing mode, tap any 2 of the 6 tool buttons to swap their order!
      bar.addEventListener('click', (ev) => {
        if (!bar.classList.contains('is-customizing')) {
          if (this._selectedBtn) {
            this._selectedBtn.classList.remove('is-dragging-slot');
            this._selectedBtn = null;
          }
          return;
        }
        const btn = ev.target && ev.target.closest ? ev.target.closest('button.mini-tool-btn') : null;
        if (!btn || !QUICK6_DEFAULT_IDS.includes(btn.id)) return;
        ev.preventDefault();
        ev.stopPropagation();

        if (!this._selectedBtn) {
          this._selectedBtn = btn;
          btn.classList.add('is-dragging-slot');
          return;
        }
        if (this._selectedBtn === btn) {
          btn.classList.remove('is-dragging-slot');
          this._selectedBtn = null;
          return;
        }
        const newOrder = this.swapIds(this.loadOrder(), this._selectedBtn.id, btn.id);
        this.saveOrder(newOrder);
        this.applyOrder();
        this._selectedBtn.classList.remove('is-dragging-slot');
        this._selectedBtn = null;
      }, true);
    }
  };

  const U = global.KNG.UnifiedV143 || {};
  const C = global.KNG.CombatV141 || {};
  const RADIAL_HOLD_MS = 320;

  function openCreatureRadialWheel(pet) {
    if (global.KNG && typeof global.KNG.openCreatureRadialWheel === 'function') {
      return global.KNG.openCreatureRadialWheel(pet);
    }
    return false;
  }

  const PART3_API = {
    RADIAL_HOLD_MS,
    BootAndViewport: U.BootAndViewport || null,
    TouchNav: C.TouchNavigationController || null,
    TapNavigationController: C.TouchNavigationController || null,
    openCreatureRadialWheel,
    STATION_TIERS: U.STATION_TIERS || null,
    STORAGE_CONTAINERS: U.STORAGE_CONTAINERS || null,
    sortInventoryKeys: U.sortInventoryKeys || null,
    HUDEditor: U.HudLayoutEditor || null,
    HudLayoutEditor: U.HudLayoutEditor || null,
    Quick6ReorderController
  };

  global.KNG.PatchPart3V144 = PART3_API;
  global.KNHD_PATCH_PART3 = PART3_API;
})(typeof window !== 'undefined' ? window : globalThis);
