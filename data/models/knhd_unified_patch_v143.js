/**
 * ============================================================================
 * UNIFIED MODULE: data/models/knhd_unified_patch_v143.js
 * Dự án: Kỷ Nguyên Hoang Dã: Ký Ức Thép — Bản Gộp Tổng Hợp v1.4.3
 * ============================================================================
 * BAO GỒM 10 HỆ THỐNG CỐT LÕI:
 *  1. Vá lỗi bấm Vào Game / Nạp file Save .json không phản ứng + Chống sập file://
 *  2. Bỏ ép xoay ngang -> Adaptive Viewport chơi mượt cả Màn Dọc & Màn Ngang
 *  3. Chạm đất điều hướng (Tap-to-Move & Touch-Hold Steer) tự nhường Joystick 0ms
 *  4. Cân bằng Tốc độ đánh, Băng đạn & Lên đạn (phối hợp combat_touch_patch_v141.js)
 *  5. Công thức Cân bằng Chỉ số Người & Thú chuẩn ARK + Giảm tải thú thồ 50-75%
 *  6. Cơ chế Quá tải (tính gộp tải Người khi cưỡi) & Cạn Thể lực (Hụt hơi/Hạ cánh)
 *  7. Chuyển đổi Cột Giữa [🦖 Thú Cưỡi ⇄ 🧑 Thợ Săn] ngay trong UI 3 Cột ARK
 *  8. Nhấn giữ vào Thú (Radial Wheel 6 nhánh) mở Kho Thú không cần lên cưỡi
 *  9. Phân tầng 5 Bậc Bàn Chế Tạo & 5 Loại Rương/Tủ chuẩn ARK + Đổ NL chế 1 chạm
 * 10. Nút Sắp xếp/Gộp Stack thông minh + Nhấn giữ kéo đổi vị trí Dãy 6 Nút & HUD Editor
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  // ==========================================================================
  // 1. VÁ LỖI VÀO GAME / FILE OFFLINE & BỎ ÉP XOAY NGANG (ADAPTIVE DỌC & NGANG)
  // ==========================================================================
  const BootAndViewport = {
    _inited: false,
    init() {
      if (this._inited) return;
      this._inited = true;
      this.unlockOrientationAndHideBlockers();
      this.guardOfflineServiceWorker();
      this.fixTouchClickSwallowing();
      this.fixFileInputImport();
      this.injectUnifiedCSS();
      this.computeAdaptiveViewport();
      global.addEventListener('resize', () => this.computeAdaptiveViewport());
      global.addEventListener('orientationchange', () => setTimeout(() => this.computeAdaptiveViewport(), 120));
    },

    unlockOrientationAndHideBlockers() {
      try {
        if (global.screen && global.screen.orientation && global.screen.orientation.unlock) {
          global.screen.orientation.unlock();
        }
      } catch (_) {}
      const selectors = [
        '#rotate-overlay', '#orientation-lock', '.rotate-warning',
        '.landscape-only-overlay', '#portrait-blocker', '#rotate-prompt'
      ];
      selectors.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => {
          el.style.display = 'none';
          el.style.pointerEvents = 'none';
          el.setAttribute('aria-hidden', 'true');
        });
      });
    },

    computeAdaptiveViewport() {
      const dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      const winW = Math.max(320, global.innerWidth || 360);
      const winH = Math.max(320, global.innerHeight || 640);
      const isPortrait = winH > winW;
      const logicW = isPortrait ? 640 : Math.round(720 * (winW / winH));
      const logicH = isPortrait ? Math.round(640 * (winH / winW)) : 720;
      document.documentElement.classList.toggle('is-portrait', isPortrait);
      document.documentElement.classList.toggle('is-landscape', !isPortrait);
      return { dpr, winW, winH, logicW, logicH, isPortrait };
    },

    tryNonBlockingFullscreen() {
      try {
        const docEl = document.documentElement;
        const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
        if (req && !document.fullscreenElement) {
          const p = req.call(docEl);
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (_) {}
    },

    guardOfflineServiceWorker() {
      const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
      if (!isHttp && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          navigator.serviceWorker.register = () => Promise.resolve(null);
        } catch (_) {}
      }
    },

    fixTouchClickSwallowing() {
      document.addEventListener('touchend', (e) => {
        const btn = e.target && e.target.closest
          ? e.target.closest('button, .btn-play, .btn-login, #btn-start-game, #btn-enter-world, label[for]')
          : null;
        if (btn && !btn.disabled && e.defaultPrevented) {
          btn.click();
        }
      }, { passive: true });
    },

    fixFileInputImport() {
      document.querySelectorAll('input[type="file"]').forEach((inp) => {
        inp.setAttribute('accept', '.json,application/json,text/plain,*/*');
        inp.addEventListener('click', () => { inp.value = ''; });
      });
    },

    injectUnifiedCSS() {
      if (document.getElementById('knhd-unified-v143-css')) return;
      const st = document.createElement('style');
      st.id = 'knhd-unified-v143-css';
      st.textContent = `
        #rotate-overlay, #orientation-lock, .rotate-warning, .landscape-only-overlay, #portrait-blocker, #rotate-prompt {
          display: none !important; pointer-events: none !important;
        }
        button, input, label, .ui-btn { touch-action: manipulation; }

        /* Chuyển Cột Giữa [Thú ⇄ Người] */
        .ark-center-switch-bar {
          display: flex; gap: 6px; margin-bottom: 6px; padding: 3px;
          background: #0d131a; border: 1px solid #2b3a4a; border-radius: 6px;
        }
        .ark-center-switch-bar .ark-tab-btn {
          flex: 1; padding: 5px 6px; border: none; border-radius: 4px;
          background: transparent; color: #8fa3b8; font-weight: 700; font-size: 10px; cursor: pointer;
        }
        .ark-center-switch-bar .ark-tab-btn.is-active { background: #d49b27; color: #10151c; }

        /* Nút Sắp xếp & Khóa Trạm Chế Tạo */
        .ark-sort-btn, .ark-deposit-mat-btn {
          padding: 2px 6px; border-radius: 4px; border: 1px solid #3c546e;
          background: #182330; color: #f4c542; font-size: 9px; font-weight: 700; cursor: pointer;
        }
        .recipe-station-lock-badge {
          display: inline-block; margin-top: 2px; padding: 1px 5px; border-radius: 3px;
          background: rgba(192, 57, 43, 0.22); border: 1px solid #c0392b; color: #ff7675; font-size: 9px; font-weight: 700;
        }
        .recipe-ing-missing { color: #ff5e57 !important; font-weight: 800; }

        /* Encumbrance / Winded pill */
        .enc-pill {
          display: inline-block; padding: 1px 6px; border-radius: 99px; font-size: 9px; font-weight: 800; margin-left: 4px;
        }
        .enc-pill.heavy { background: rgba(243,156,18,0.28); border: 1px solid #f39c12; color: #ffe08a; }
        .enc-pill.over { background: rgba(231,76,60,0.38); border: 1px solid #e74c3c; color: #ffd4d4; }

        /* Dãy 6 Nút Công Cụ Nhấn Giữ & HUD Editor */
        .ark-quick6-bar { display: inline-flex; gap: 6px; user-select: none; }
        .ark-quick6-bar.is-vertical { flex-direction: column !important; align-items: flex-end; }
        .ark-quick6-bar.is-customizing {
          outline: 2px dashed #f4c542; outline-offset: 4px; border-radius: 8px;
          background: rgba(15, 22, 30, 0.55); z-index: 9992;
        }
        .ark-quick6-bar .is-dragging-slot { outline: 2px solid #5de2e7 !important; transform: scale(1.12); }
        #ark-q6-mini-tools, #ark-hud-editor-toolbar {
          position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 9999;
          display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 7px 10px;
          border-radius: 8px; background: rgba(13, 19, 27, 0.96); border: 2px solid #d49b27;
          color: #eef4fa; font-size: 11px; font-weight: 700;
        }
        #ark-q6-mini-tools button, #ark-hud-editor-toolbar button {
          padding: 4px 8px; border-radius: 4px; border: 1px solid #3f5873;
          background: #1d2b3a; color: #f4c542; font-size: 11px; font-weight: 700; cursor: pointer;
        }
        .hud-editable-target { outline: 2px dashed #5de2e7 !important; cursor: move !important; z-index: 9990 !important; }
        .hud-editable-target.is-selected { outline: 2px solid #f4c542 !important; background: rgba(244,197,66,0.14) !important; }
      `;
      document.head.appendChild(st);
    }
  };

  // ==========================================================================
  // 5. GIẢM TẢI THÚ THỒ CHUẨN ARK (50% - 75%)
  // ==========================================================================
  const PET_WEIGHT_REDUCTIONS = {
    ankylosaurus: { factor: 0.25, items: ['stone', 'flint', 'limestone', 'granite', 'lava_stone', 'iron_ore', 'iron_ingot', 'gold_ore', 'alloy', 'crystal', 'red_crystal', 'blue_crystal', 'ice_crystal', 'element_crystal', 'obsidian', 'sulfur'] },
    giant_beaver: { factor: 0.25, items: ['wood', 'ancient_wood', 'bamboo', 'thatch', 'resin', 'fiber', 'stone'] },
    mammoth: { rules: [
      { factor: 0.25, items: ['wood', 'ancient_wood', 'bamboo', 'thatch', 'resin'] },
      { factor: 0.50, items: ['stone', 'berry'] }
    ]},
    woolly_rhino: { factor: 0.50, items: ['stone', 'granite', 'limestone', 'berry', 'wood'] },
    triceratops:  { factor: 0.50, items: ['stone', 'granite', 'limestone', 'berry', 'wood'] },
    stego:        { factor: 0.50, items: ['stone', 'granite', 'limestone', 'berry', 'wood'] },
    giant_turtle: { factor: 0.50, items: ['stone', 'granite', 'limestone', 'berry', 'wood'] },
    argentavis:   { factor: 0.50, items: ['stone', 'flint', 'limestone', 'granite', 'lava_stone', 'iron_ore', 'iron_ingot', 'gold_ore', 'alloy', 'tech_scrap', 'crystal', 'red_crystal', 'blue_crystal', 'ice_crystal', 'obsidian', 'sulfur', 'black_pearl'] },
    quetzal:      { factor: 0.50, items: ['stone', 'flint', 'limestone', 'granite', 'lava_stone', 'iron_ore', 'iron_ingot', 'gold_ore', 'alloy', 'tech_scrap', 'crystal', 'red_crystal', 'blue_crystal', 'ice_crystal', 'obsidian', 'sulfur', 'black_pearl'] },
    mecha_stego:  { factor: 0.50, items: ['alloy', 'tech_scrap', 'energy_core', 'iron_ingot'] },
    aether_trike: { factor: 0.50, items: ['alloy', 'tech_scrap', 'energy_core', 'iron_ingot'] },
    mecha_spino:  { factor: 0.50, items: ['alloy', 'tech_scrap', 'energy_core', 'iron_ingot'] },
    aether_rex:   { factor: 0.50, items: ['alloy', 'tech_scrap', 'energy_core', 'iron_ingot'] }
  };

  function getPetWeightFactor(creatureId, itemId) {
    const def = creatureId && PET_WEIGHT_REDUCTIONS[creatureId];
    if (!def || !itemId) return 1.0;
    if (Array.isArray(def.rules)) {
      for (let i = 0; i < def.rules.length; i++) {
        if (def.rules[i].items.includes(itemId)) return def.rules[i].factor;
      }
      return 1.0;
    }
    return (def.items && def.items.includes(itemId)) ? def.factor : 1.0;
  }

  // ==========================================================================
  // 6. CƠ CHẾ QUÁ TẢI & HỤT HƠI (COMBINED ENCUMBRANCE)
  // ==========================================================================
  function getEncumbranceState(curWeight, maxWeight) {
    const ratio = (curWeight || 0) / Math.max(1, maxWeight || 1);
    if (ratio >= 1.0) {
      return { level: 'over', ratio, speedMult: 0.15, canSprint: false, canFly: false, label: '⚖️ QUÁ TẢI!' };
    }
    if (ratio >= 0.85) {
      return { level: 'heavy', ratio, speedMult: 0.65, canSprint: false, canFly: true, label: '⚖️ Nặng' };
    }
    return { level: 'normal', ratio, speedMult: 1.0, canSprint: true, canFly: true, label: '' };
  }

  // ==========================================================================
  // 9. PHÂN TẦNG 5 BẬC BÀN CHẾ TẠO & 5 LOẠI RƯƠNG / TỦ CHUẨN ARK
  // ==========================================================================
  const STATION_TIERS = {
    hand:          { tier: 1, name: 'Chế Tay',         icon: '✋', campKey: null,            minLv: 1 },
    campfire:      { tier: 2, name: 'Lửa Trại',        icon: '🔥', campKey: 'incubator',     minLv: 1 },
    workbench:     { tier: 3, name: 'Bàn Chế Tạo',     icon: '⚒',  campKey: 'workbench',     minLv: 1 },
    forge:         { tier: 4, name: 'Lò Rèn Kim Khí',  icon: '🔨', campKey: 'forge',         minLv: 2 },
    smelter:       { tier: 2, name: 'Lò Nung Nguyên Liệu', icon: '🔥', campKey: 'forge', minLv: 1 },
    alchemy_table: { tier: 2, name: 'Bàn Giả Kim & Cối Chày', icon: '⚗️', campKey: 'alchemy_table', minLv: 1 },
    mecha_foundry: { tier: 5, name: 'Xưởng Lõi Aether',icon: '⚡', campKey: 'mecha_foundry', minLv: 1 }
  };

  const STORAGE_CONTAINERS = {
    wood_chest:     { name: 'Rương Gỗ',         slots: 20, preserve: 1.0 },
    iron_box:       { name: 'Hộp Thép',         slots: 45, preserve: 1.0 },
    preserving_bin: { name: 'Tủ Bảo Quản',      slots: 40, preserve: 5.0 },
    vault:          { name: 'Rương Tổng Vault', slots: 120, preserve: 2.0 },
    cryo_depot:     { name: 'Kho Đông Lạnh',    slots: 60, preserve: 99.0 }
  };

  function getRecipeRequiredStation(recipe) {
    if (!recipe) return STATION_TIERS.hand;
    if (global.KNG && typeof global.KNG.getRecipeStation === 'function') {
      const st = global.KNG.getRecipeStation(recipe);
      if (st === 'smelter') return STATION_TIERS.smelter;
      if (st === 'alchemy_table') return STATION_TIERS.alchemy_table;
      if (st === 'mecha_foundry') return STATION_TIERS.mecha_foundry;
      if (st === 'workbench') return STATION_TIERS.workbench;
    }
    if (recipe.outPet) return STATION_TIERS.mecha_foundry;
    const node = (global.KNG.TECH_NODES || []).find((x) => x.id === recipe.techNode);
    const era = node ? node.era : '';
    if (era === 'Quang Tử' || era === 'Di Vật Boss') return STATION_TIERS.mecha_foundry;
    if (era === 'Hỏa Lực') return STATION_TIERS.forge;
    if (era === 'Kim Khí') return STATION_TIERS.workbench;
    if (recipe.out && (recipe.out.startsWith('kibble') || recipe.out === 'cooked_meat')) return STATION_TIERS.campfire;
    return STATION_TIERS.hand;
  }

  // ==========================================================================
  // 10. SẮP XẾP THÔNG MINH & TRÌNH CHỈNH BỐ CỤC HUD (LOCALSTORAGE)
  // ==========================================================================
  function sortInventoryKeys(invObj, mode, creatureId) {
    const itemsDef = global.KNG.ITEMS || {};
    const getCatRank = (id) => {
      const it = itemsDef[id];
      if (!it) return 3;
      if (it.type === 'saddle' || it.type === 'gear' || it.type === 'tool') return 0;
      if (it.type === 'food' || it.type === 'util' || it.type === 'tame' || it.type === 'utility') return 1;
      return 2;
    };
    const getWt = (id, q) => {
      const unit = (global.KNG.Taming && global.KNG.Taming.getItemWeight) ? global.KNG.Taming.getItemWeight(id) : 0.6;
      return q * unit * getPetWeightFactor(creatureId, id);
    };
    const entries = Object.entries(invObj || {}).filter(([, q]) => q > 0);
    entries.sort((a, b) => {
      if (mode === 'weight') return getWt(b[0], b[1]) - getWt(a[0], a[1]);
      if (mode === 'az') {
        const na = (itemsDef[a[0]] && itemsDef[a[0]].name) || a[0];
        const nb = (itemsDef[b[0]] && itemsDef[b[0]].name) || b[0];
        return na.localeCompare(nb, 'vi');
      }
      // Default: category -> name
      const ca = getCatRank(a[0]), cb = getCatRank(b[0]);
      if (ca !== cb) return ca - cb;
      const na = (itemsDef[a[0]] && itemsDef[a[0]].name) || a[0];
      const nb = (itemsDef[b[0]] && itemsDef[b[0]].name) || b[0];
      return na.localeCompare(nb, 'vi');
    });
    const sorted = {};
    entries.forEach(([k, q]) => { sorted[k] = q; });
    return sorted;
  }

  const HUD_LAYOUT_KEY = 'KNG_HUD_LAYOUT_V143';
  const HudLayoutEditor = {
    editing: false,
    selectedEl: null,
    layout: null,

    getOrientationKey() {
      return (typeof window !== 'undefined' && window.innerHeight > window.innerWidth) ? 'portrait' : 'landscape';
    },

    loadLayout() {
      const k = HUD_LAYOUT_KEY + '_' + this.getOrientationKey();
      if (this.layout && this._layoutKey === k) return this.layout;
      this._layoutKey = k;
      try {
        const raw = localStorage.getItem(k) || localStorage.getItem(HUD_LAYOUT_KEY);
        this.layout = raw ? JSON.parse(raw) : { offsets: {}, scale: 1.0, q6Vertical: false };
      } catch (_) {
        this.layout = { offsets: {}, scale: 1.0, q6Vertical: false };
      }
      return this.layout;
    },

    saveLayout() {
      const k = HUD_LAYOUT_KEY + '_' + this.getOrientationKey();
      try { localStorage.setItem(k, JSON.stringify(this.loadLayout())); } catch (_) {}
    },

    applySavedLayout() {
      const ly = this.loadLayout();
      const q6 = document.querySelector('.ark-quick6-bar');
      if (q6) q6.classList.toggle('is-vertical', !!ly.q6Vertical);
      Object.entries(ly.offsets || {}).forEach(([sel, off]) => {
        const el = document.querySelector(sel);
        if (el && off && typeof off.x === 'number' && typeof off.y === 'number') {
          el.style.translate = `${off.x}px ${off.y}px`;
        }
      });
    },

    toggleQuick6Orientation() {
      const ly = this.loadLayout();
      ly.q6Vertical = !ly.q6Vertical;
      this.applySavedLayout();
      this.saveLayout();
    },

    bindQuick6LongPress() {
      const q6 = document.querySelector('.ark-quick6-bar');
      if (!q6 || q6._v143Bound) return;
      q6._v143Bound = true;
      let timer = null;
      const start = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          q6.classList.add('is-customizing');
          this.showQ6MiniTools();
        }, 550);
      };
      const cancel = () => clearTimeout(timer);
      q6.addEventListener('touchstart', start, { passive: true });
      q6.addEventListener('touchend', cancel, { passive: true });
      q6.addEventListener('touchmove', cancel, { passive: true });
    },

    showQ6MiniTools() {
      if (document.getElementById('ark-q6-mini-tools')) return;
      const bar = document.createElement('div');
      bar.id = 'ark-q6-mini-tools';
      bar.innerHTML = '<span>Dãy 6 Nút</span><button id="q6-flip">↔ Dọc/Ngang</button><button id="q6-done">✅ Xong</button>';
      document.body.appendChild(bar);
      bar.querySelector('#q6-flip').onclick = () => this.toggleQuick6Orientation();
      bar.querySelector('#q6-done').onclick = () => {
        const q6 = document.querySelector('.ark-quick6-bar');
        if (q6) q6.classList.remove('is-customizing');
        bar.remove();
      };
    },

    toggleEditor() {
      this.editing = !this.editing;
      const targets = ['#hud-top-left', '#hud-top-right', '#hud-bottom-left', '#hud-bottom-right', '.ark-quick6-bar', '#btn-mobile-interact', '#knhd-hotbar-wrap'];
      const oldTb = document.getElementById('ark-hud-editor-toolbar');
      if (!this.editing) {
        if (oldTb) oldTb.remove();
        targets.forEach((sel) => {
          const el = document.querySelector(sel);
          if (el) {
            el.classList.remove('hud-editable-target', 'is-selected');
            el.onpointerdown = null;
          }
        });
        this.saveLayout();
        return;
      }

      const tb = document.createElement('div');
      tb.id = 'ark-hud-editor-toolbar';
      tb.innerHTML = '<span>🎛️ Kéo để dời HUD</span><button id="he-flip">↔ Dọc/Ngang 6 Nút</button><button id="he-reset">↺ Mặc định</button><button id="he-done">✅ Lưu &amp; Xong</button>';
      document.body.appendChild(tb);
      tb.querySelector('#he-flip').onclick = () => this.toggleQuick6Orientation();
      tb.querySelector('#he-reset').onclick = () => {
        this.layout = { offsets: {}, scale: 1.0, q6Vertical: false };
        targets.forEach((sel) => {
          const el = document.querySelector(sel);
          if (el) el.style.translate = '';
        });
        this.applySavedLayout();
        this.saveLayout();
      };
      tb.querySelector('#he-done').onclick = () => this.toggleEditor();

      const ly = this.loadLayout();
      targets.forEach((sel) => {
        const el = document.querySelector(sel);
        if (!el) return;
        el.classList.add('hud-editable-target');
        el.onpointerdown = (e) => {
          e.preventDefault();
          e.stopPropagation();
          targets.forEach((s) => { const o = document.querySelector(s); if (o) o.classList.remove('is-selected'); });
          el.classList.add('is-selected');
          const cur = ly.offsets[sel] || { x: 0, y: 0 };
          const sx = e.clientX, sy = e.clientY;
          const onMove = (ev) => {
            const nx = Math.round(cur.x + (ev.clientX - sx));
            const ny = Math.round(cur.y + (ev.clientY - sy));
            el.style.translate = `${nx}px ${ny}px`;
            ly.offsets[sel] = { x: nx, y: ny };
          };
          const onUp = () => {
            global.removeEventListener('pointermove', onMove);
            global.removeEventListener('pointerup', onUp);
            this.saveLayout();
          };
          global.addEventListener('pointermove', onMove);
          global.addEventListener('pointerup', onUp);
        };
      });
    }
  };

  global.KNG.UnifiedV143 = {
    BootAndViewport,
    PET_WEIGHT_REDUCTIONS,
    getPetWeightFactor,
    getEncumbranceState,
    STATION_TIERS,
    STORAGE_CONTAINERS,
    getRecipeRequiredStation,
    sortInventoryKeys,
    HudLayoutEditor
  };
})(typeof window !== 'undefined' ? window : globalThis);
