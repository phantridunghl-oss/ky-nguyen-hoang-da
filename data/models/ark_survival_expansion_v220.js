// ============================================================================
// KỶ NGUYÊN HOANG DÃ: KÝ ỨC THÉP — MỞ RỘNG SINH TỒN (v2.2.0)
// File: data/models/ark_survival_expansion_v220.js
// Gồm:
//   1. 4 Công trình dã chiến HD Pixel Art 2.5D (Giường, Rương, Hàng Rào Gai, Đuốc Đứng)
//   2. Đồ Giám 64 loài sinh vật & 14 Thành Tựu / Danh Hiệu
//   3. Ánh sáng ban đêm & hang động dịu mắt (0% shadowBlur, half-res offscreen)
//   4. Thời tiết sinh tồn tương tác (Mưa dập lửa/hồi thể lực, Bão Tuyết, Khí Nóng)
//   5. Rung phản hồi Mobile (navigator.vibrate) + nút bật/tắt trong Cài Đặt
// ============================================================================
(function initArkSurvivalExpansionV220(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  if (KNG.ArkSurvivalV220 && KNG.ArkSurvivalV220._installed) return;

  const HAPTICS_KEY = 'knhd_haptics_v220';
  const META_PREFIX = 'knhd_v220_meta_';
  const MAX_LIGHT_SOURCES = 16;

  let _liveState = null;
  let _stylesInjected = false;
  let _modalObserver = null;
  let _patchingModal = false;
  let _lightCanvas = null;
  let _lightCtx = null;
  let _spriteCache = {};
  let _lastVibrateAt = 0;
  let _lastTickAt = 0;
  let _lastWeatherAt = 0;
  let _hapticsEnabled = loadHapticsPref();
  let _dossierFilter = 'all';
  let _dossierQuery = '';
  let _dossierSelectedId = null;
  let _chestTransferMult = 1;
  let _lastHudTitle = null;

  // ==========================================================================
  // 1. TIỆN ÍCH CHUNG & LƯU TRỮ
  // ==========================================================================
  function isCoarseTouch() {
    try {
      return !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
    } catch (_) {
      return false;
    }
  }

  function safeGet(key) {
    try { return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null; } catch (_) { return null; }
  }

  function safeSet(key, val) {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, val); return true; } catch (_) { return false; }
  }

  function loadHapticsPref() {
    const raw = safeGet(HAPTICS_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
    return isCoarseTouch();
  }

  function setHapticsEnabled(flag) {
    _hapticsEnabled = !!flag;
    safeSet(HAPTICS_KEY, _hapticsEnabled ? '1' : '0');
    return _hapticsEnabled;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getItemObj(id) {
    return (KNG.ITEMS && KNG.ITEMS[id]) || null;
  }

  function getItemName(id) {
    const it = getItemObj(id);
    return (it && it.name) ? it.name : id;
  }

  function getItemIcon(id) {
    const it = getItemObj(id);
    return (it && it.icon) ? it.icon : '📦';
  }

  function showToast(msg, kind) {
    if (!msg) return;
    if (typeof root.toast === 'function') {
      try { root.toast(msg, kind || 'info'); return; } catch (_) {}
    }
    const box = document.getElementById('toast-container');
    if (box) {
      const el = document.createElement('div');
      el.className = 'toast ' + (kind || 'info');
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), 3200);
    }
  }

  function getWorldId(state) {
    const aw = KNG.ActiveWorld || (KNG.WorldManagerV200 && KNG.WorldManagerV200.getActive && KNG.WorldManagerV200.getActive());
    if (aw && aw.id) return String(aw.id);
    if (state && state.worldId) return String(state.worldId);
    return 'default';
  }

  function ensureMeta(state) {
    if (!state) return { unlockedAch: {}, claimedAch: {}, equippedTitle: '' };
    if (!state.v220Meta || typeof state.v220Meta !== 'object') {
      let loaded = null;
      const raw = safeGet(META_PREFIX + getWorldId(state));
      if (raw) {
        try { loaded = JSON.parse(raw); } catch (_) {}
      }
      state.v220Meta = (loaded && typeof loaded === 'object')
        ? {
            unlockedAch: (loaded.unlockedAch && typeof loaded.unlockedAch === 'object') ? loaded.unlockedAch : {},
            claimedAch: (loaded.claimedAch && typeof loaded.claimedAch === 'object') ? loaded.claimedAch : {},
            equippedTitle: typeof loaded.equippedTitle === 'string' ? loaded.equippedTitle : ''
          }
        : { unlockedAch: {}, claimedAch: {}, equippedTitle: '' };
    } else {
      if (!state.v220Meta.unlockedAch || typeof state.v220Meta.unlockedAch !== 'object') state.v220Meta.unlockedAch = {};
      if (!state.v220Meta.claimedAch || typeof state.v220Meta.claimedAch !== 'object') state.v220Meta.claimedAch = {};
      if (typeof state.v220Meta.equippedTitle !== 'string') state.v220Meta.equippedTitle = '';
    }
    return state.v220Meta;
  }

  function saveMeta(state) {
    if (!state) return;
    const m = ensureMeta(state);
    safeSet(META_PREFIX + getWorldId(state), JSON.stringify(m));
  }

  function getState() {
    if (_liveState && _liveState.player) return _liveState;
    if (root.state && root.state.player) return root.state;
    if (KNG._state && KNG._state.player) return KNG._state;
    return _liveState;
  }

  function isInGameScreen() {
    const title = document.getElementById('title-screen');
    if (title && !title.classList.contains('hidden')) return false;
    const wo = document.getElementById('v200-world-overlay');
    if (wo && !wo.classList.contains('hidden')) return false;
    return true;
  }

  // ==========================================================================
  // 2. RUNG PHẢN HỒI MOBILE (navigator.vibrate)
  // ==========================================================================
  function vibrate(kind) {
    if (!_hapticsEnabled) return false;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false;
    const now = Date.now();
    if (now - _lastVibrateAt < 240) return false;
    _lastVibrateAt = now;
    let pattern = 18;
    if (kind === 'crit') pattern = 18;
    else if (kind === 'lava') pattern = 22;
    else if (kind === 'boss') pattern = [25, 40, 30];
    else if (kind === 'tame') pattern = [20, 35, 25];
    else if (kind === 'ach') pattern = [20, 30, 20];
    else if (Array.isArray(kind) || typeof kind === 'number') pattern = kind;
    try {
      navigator.vibrate(pattern);
      return true;
    } catch (_) {
      return false;
    }
  }

  // ==========================================================================
  // 3. CSS GIAO DIỆN GỌN ĐẸP (PC & MOBILE)
  // ==========================================================================
  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = `
      .v220-overlay {
        position: fixed; inset: 0; z-index: 9400;
        background: rgba(6, 10, 18, 0.82);
        display: flex; align-items: center; justify-content: center;
        padding: 10px; box-sizing: border-box;
        animation: knhdModalFadeIn 120ms ease-out;
      }
      .v220-panel {
        width: min(760px, 96vw); max-height: 90vh;
        display: flex; flex-direction: column; overflow: hidden;
        background: #0a0f1a; border: 1.5px solid rgba(148, 179, 214, 0.28);
        border-radius: 10px; color: #eef4ff;
        font-family: Consolas, "Segoe UI", system-ui, sans-serif;
        contain: layout style paint;
        animation: knhdModalScaleIn 120ms ease-out;
      }
      .v220-head {
        display: flex; align-items: center; justify-content: space-between;
        gap: 8px; padding: 10px 12px;
        background: linear-gradient(180deg, #131c2e 0%, #0d1422 100%);
        border-bottom: 1px solid rgba(240, 192, 96, 0.35);
      }
      .v220-head h3 { margin: 0; font-size: 14px; color: #f0c060; }
      .v220-body {
        padding: 10px 12px; overflow-y: auto; -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain; touch-action: pan-y;
        display: flex; flex-direction: column; gap: 8px;
      }
      .v220-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
        gap: 8px;
      }
      .v220-chest-cols {
        display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
      }
      @media (max-width: 620px) {
        .v220-chest-cols { grid-template-columns: 1fr; }
      }
      .v220-card {
        background: #111827; border: 1px solid rgba(148, 179, 214, 0.22);
        border-radius: 8px; padding: 8px 9px;
        display: flex; flex-direction: column; gap: 4px;
      }
      .v220-card.done { border-color: #f0c060; background: #1a2234; }
      .v220-card.sel { border-color: #38d9f5; background: #15253c; }
      .v220-card.locked { opacity: 0.72; }
      .v220-card-top {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        font-size: 12.5px; font-weight: bold; color: #fff;
        border-bottom: 1px solid rgba(148, 179, 214, 0.16);
        padding-bottom: 4px; margin-bottom: 2px;
      }
      .v220-sub { font-size: 11px; color: #a9bedd; line-height: 1.38; }
      .v220-row {
        display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
      }
      .v220-input {
        flex: 1; min-width: 140px; padding: 6px 8px;
        background: #0d1420; color: #fff; border: 1px solid rgba(148, 179, 214, 0.3);
        border-radius: 6px; font-size: 12px;
      }
      .v220-item-row {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        padding: 5px 8px; border-radius: 7px;
        background: linear-gradient(180deg, #182235 0%, #111827 100%);
        border: 1px solid rgba(148, 179, 214, 0.22); font-size: 11.5px;
      }
      .v220-panel .pixel-btn {
        min-height: 36px; touch-action: manipulation;
      }
      .v220-detail-box {
        background: #0f1828; border: 1px solid #39b8e6; border-radius: 8px;
        padding: 10px; display: flex; gap: 10px; align-items: flex-start;
      }
      .v220-detail-box canvas {
        background: #17243a; border: 1px solid #3c5478; border-radius: 6px;
        image-rendering: pixelated; flex-shrink: 0;
      }
      .v220-progress-bar {
        height: 8px; background: #0c131f; border-radius: 4px; overflow: hidden;
        border: 1px solid #30415e;
      }
      .v220-progress-fill {
        height: 100%; background: linear-gradient(90deg, #2ae8ff, #ffd966);
      }
      .v220-hero-title {
        display: inline-block; margin-left: 6px; padding: 1px 5px;
        border-radius: 4px; font-size: 9.5px; font-weight: bold;
        color: #161005; background: #ffd966; vertical-align: middle;
        letter-spacing: 0.2px;
      }
      #v220-weather-pill {
        position: fixed; top: 72px; left: 50%; transform: translateX(-50%);
        z-index: 44; pointer-events: none;
        padding: 4px 11px; border-radius: 999px;
        font-family: Consolas, "Segoe UI", sans-serif; font-size: 11px; font-weight: bold;
        color: #fff; background: rgba(12, 22, 38, 0.88);
        border: 1.5px solid #66ccff; white-space: nowrap;
      }
      #v220-weather-pill.hot { border-color: #ff7e3a; color: #ffe4cc; background: rgba(48, 16, 8, 0.88); }
      #v220-weather-pill.cold { border-color: #7ee3ff; color: #e6fbff; background: rgba(10, 28, 48, 0.88); }
      #v220-weather-pill.hidden { display: none; }
      @media (max-width: 720px) {
        #v220-weather-pill { top: 64px; font-size: 10px; max-width: 92vw; white-space: normal; text-align: center; }
      }
    `;
    const style = document.createElement('style');
    style.id = 'v220-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 4. SPRITE HD PIXEL ART 2.5D (OFFSCREEN CACHE, 0% shadowBlur)
  // ==========================================================================
  function makeCanvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext('2d');
    if (cx) cx.imageSmoothingEnabled = false;
    return { cv, cx };
  }

  function r(cx, x, y, w, h, col) {
    cx.fillStyle = col;
    cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function getDeployableSprite(id) {
    if (_spriteCache[id]) return _spriteCache[id];

    if (id === 'field_smelter') {
      const { cv, cx } = makeCanvas(58, 64);
      cx.fillStyle = 'rgba(0,0,0,0.36)';
      cx.beginPath(); cx.ellipse(29, 56, 23, 7, 0, 0, Math.PI * 2); cx.fill();
      // Đống củi/than bên trái
      r(cx, 6, 46, 10, 8, '#1a120b');
      r(cx, 7, 47, 8, 6, '#334155');
      r(cx, 8, 45, 5, 3, '#475569');
      // Ống khói đá lệch phải
      r(cx, 35, 6, 14, 24, '#14171e');
      r(cx, 37, 8, 10, 22, '#64748b');
      r(cx, 37, 8, 4, 22, '#94a3b8');
      r(cx, 33, 4, 18, 4, '#334155');
      r(cx, 34, 5, 16, 2, '#94a3b8');
      // Thân lò đá nung
      r(cx, 12, 24, 38, 32, '#14171e');
      r(cx, 14, 26, 34, 28, '#64748b');
      r(cx, 14, 26, 34, 5, '#94a3b8');
      r(cx, 14, 48, 34, 6, '#475569');
      // Họng lửa cam rực
      r(cx, 20, 34, 20, 16, '#1a0702');
      r(cx, 22, 37, 16, 12, '#c2410c');
      r(cx, 24, 40, 12, 8, '#fb923c');
      r(cx, 27, 43, 6, 5, '#fef08a');
      // Khuôn đúc trước lò
      r(cx, 24, 50, 12, 5, '#334155');
      r(cx, 26, 51, 8, 3, '#ea580c');
      _spriteCache[id] = { cv, w: 58, h: 64, ax: 29, ay: 54 };
      return _spriteCache[id];
    }

    if (id === 'field_workbench') {
      const { cv, cx } = makeCanvas(64, 52);
      cx.fillStyle = 'rgba(0,0,0,0.34)';
      cx.beginPath(); cx.ellipse(32, 44, 26, 7, 0, 0, Math.PI * 2); cx.fill();
      // Chân bàn gỗ
      r(cx, 10, 26, 7, 18, '#1a120b'); r(cx, 11, 27, 5, 16, '#6b4226');
      r(cx, 47, 26, 7, 18, '#1a120b'); r(cx, 48, 27, 5, 16, '#6b4226');
      r(cx, 17, 34, 30, 6, '#4e2f1a');
      // Mặt bàn dày
      r(cx, 6, 19, 52, 9, '#1a120b');
      r(cx, 8, 21, 48, 6, '#8d5a32');
      r(cx, 8, 21, 48, 2, '#b47b47');
      // Bản vẽ cuộn giấy trái
      r(cx, 12, 16, 13, 5, '#e7dec3'); r(cx, 14, 18, 9, 1, '#3b82f6');
      // Đe mini + búa ở giữa
      r(cx, 28, 12, 12, 9, '#334155');
      r(cx, 26, 11, 16, 3, '#cbd5e1');
      r(cx, 32, 6, 2, 5, '#7c4d2b'); r(cx, 30, 5, 6, 2, '#e2e8f0');
      // Cưa tay răng thép bên phải
      r(cx, 47, 11, 3, 12, '#cbd5e1');
      r(cx, 46, 7, 5, 5, '#92400e');
      r(cx, 47, 8, 3, 2, '#f59e0b');
      _spriteCache[id] = { cv, w: 64, h: 52, ax: 32, ay: 42 };
      return _spriteCache[id];
    }

    if (id === 'field_mortar') {
      const { cv, cx } = makeCanvas(48, 46);
      cx.fillStyle = 'rgba(0,0,0,0.34)';
      cx.beginPath(); cx.ellipse(24, 38, 19, 6, 0, 0, Math.PI * 2); cx.fill();
      // Đế gỗ thấp
      r(cx, 6, 26, 36, 12, '#1a120b');
      r(cx, 8, 28, 32, 8, '#6b4226');
      r(cx, 8, 28, 32, 2, '#8f5d35');
      // Cối đá dày
      cx.fillStyle = '#14171e';
      cx.beginPath(); cx.ellipse(20, 22, 11, 7, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#64748b';
      cx.beginPath(); cx.ellipse(20, 21, 9, 6, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#94a3b8';
      cx.beginPath(); cx.ellipse(20, 17, 9, 4, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#1e293b';
      cx.beginPath(); cx.ellipse(20, 17, 6, 2.5, 0, 0, Math.PI * 2); cx.fill();
      // Chày gỗ nghiêng
      r(cx, 20, 7, 3, 12, '#b45309');
      r(cx, 21, 7, 1, 11, '#f59e0b');
      // Lọ thuốc xanh lục bên phải
      r(cx, 32, 17, 7, 11, '#14532d');
      r(cx, 33, 19, 5, 8, '#22c55e');
      r(cx, 34, 20, 2, 5, '#bbf7d0');
      r(cx, 34, 15, 3, 2, '#e2e8f0');
      _spriteCache[id] = { cv, w: 48, h: 46, ax: 24, ay: 36 };
      return _spriteCache[id];
    }

    if (id === 'field_bed') {
      const { cv, cx } = makeCanvas(64, 48);
      // Bóng tiếp đất
      cx.fillStyle = 'rgba(0,0,0,0.36)';
      cx.beginPath(); cx.ellipse(32, 39, 27, 8, 0, 0, Math.PI * 2); cx.fill();
      // Viền khung gỗ 2.5D
      r(cx, 6, 14, 52, 26, '#1a120b');
      r(cx, 8, 16, 48, 22, '#6b4226');
      r(cx, 8, 30, 48, 8, '#4e2f1a'); // Mặt đứng trước khung giường
      // Chân giường
      r(cx, 8, 36, 6, 6, '#3a2212');
      r(cx, 50, 36, 6, 6, '#3a2212');
      // Đầu giường cao
      r(cx, 6, 6, 10, 28, '#1a120b');
      r(cx, 8, 8, 6, 24, '#7a4c2d');
      r(cx, 8, 8, 6, 3, '#9a653f');
      // Đệm vải/da ấm
      r(cx, 15, 16, 39, 14, '#d9cfc1');
      r(cx, 15, 27, 39, 3, '#b8ab9a');
      // Gối mềm
      r(cx, 16, 17, 11, 10, '#f3f6fc');
      r(cx, 17, 25, 9, 2, '#c8d3e6');
      // Chăn gấp xanh lam-nâu
      r(cx, 28, 15, 27, 15, '#1d3654');
      r(cx, 29, 16, 25, 13, '#31659e');
      r(cx, 29, 16, 25, 3, '#4c88c9');
      r(cx, 29, 16, 3, 13, '#8fb8e6'); // Nếp gấp mép chăn
      // Họa tiết da buộc
      r(cx, 35, 22, 16, 2, '#244d78');
      r(cx, 35, 25, 16, 2, '#244d78');
      _spriteCache[id] = { cv, w: 64, h: 48, ax: 32, ay: 37 };
      return _spriteCache[id];
    }

    if (id === 'field_chest') {
      const { cv, cx } = makeCanvas(54, 48);
      cx.fillStyle = 'rgba(0,0,0,0.36)';
      cx.beginPath(); cx.ellipse(27, 40, 21, 7, 0, 0, Math.PI * 2); cx.fill();
      // Viền ngoài
      r(cx, 9, 12, 36, 28, '#140f0a');
      // Nắp rương cong 2.5D
      r(cx, 11, 13, 32, 10, '#8d5a32');
      r(cx, 11, 13, 32, 3, '#b47b47');
      r(cx, 11, 22, 32, 2, '#5a361a');
      // Thân rương trước
      r(cx, 11, 24, 32, 14, '#704524');
      r(cx, 11, 33, 32, 5, '#523118');
      // Đường ghép gỗ
      r(cx, 11, 28, 32, 1, '#4c2c15');
      // Đai sắt tối
      r(cx, 15, 12, 4, 27, '#2f3847');
      r(cx, 35, 12, 4, 27, '#2f3847');
      r(cx, 16, 13, 1, 25, '#59677f');
      r(cx, 36, 13, 1, 25, '#59677f');
      // Khóa đồng vàng
      r(cx, 24, 21, 6, 8, '#1e1607');
      r(cx, 25, 22, 4, 6, '#e7b848');
      r(cx, 25, 22, 4, 2, '#ffe07c');
      r(cx, 26, 25, 2, 2, '#543b0b');
      _spriteCache[id] = { cv, w: 54, h: 48, ax: 27, ay: 38 };
      return _spriteCache[id];
    }

    if (id === 'spike_wall') {
      const { cv, cx } = makeCanvas(72, 52);
      cx.fillStyle = 'rgba(0,0,0,0.34)';
      cx.beginPath(); cx.ellipse(36, 42, 30, 8, 0, 0, Math.PI * 2); cx.fill();
      // Thanh gỗ ngang đỡ
      r(cx, 8, 28, 56, 8, '#18110a');
      r(cx, 10, 29, 52, 6, '#623d20');
      r(cx, 10, 29, 52, 2, '#875731');
      // 4 cọc gỗ nhọn chéo + mũi đá
      const spikes = [14, 27, 40, 53];
      for (let i = 0; i < spikes.length; i++) {
        const sx = spikes[i];
        const lean = i % 2 === 0 ? -2 : 2;
        cx.fillStyle = '#18110a';
        cx.beginPath();
        cx.moveTo(sx - 5, 41); cx.lineTo(sx + lean - 1, 7); cx.lineTo(sx + lean + 4, 7); cx.lineTo(sx + 6, 41);
        cx.closePath(); cx.fill();

        cx.fillStyle = '#7c4f2b';
        cx.beginPath();
        cx.moveTo(sx - 3, 40); cx.lineTo(sx + lean, 12); cx.lineTo(sx + lean + 3, 12); cx.lineTo(sx + 4, 40);
        cx.closePath(); cx.fill();

        // Mũi đá nhọn sáng
        cx.fillStyle = '#a6b1be';
        cx.beginPath();
        cx.moveTo(sx + lean - 2, 16); cx.lineTo(sx + lean + 1, 6); cx.lineTo(sx + lean + 4, 16);
        cx.closePath(); cx.fill();
        r(cx, sx + lean, 9, 1, 6, '#e5edf7');
        // Dây thừng buộc
        r(cx, sx - 3, 27, 7, 4, '#c7a46b');
        r(cx, sx - 3, 30, 7, 1, '#8c6e40');
      }
      _spriteCache[id] = { cv, w: 72, h: 52, ax: 36, ay: 40 };
      return _spriteCache[id];
    }

    if (id === 'standing_torch') {
      const { cv, cx } = makeCanvas(36, 76);
      cx.fillStyle = 'rgba(0,0,0,0.34)';
      cx.beginPath(); cx.ellipse(18, 67, 12, 5, 0, 0, Math.PI * 2); cx.fill();
      // Chân đế đá xếp
      r(cx, 8, 56, 20, 12, '#14171e');
      r(cx, 10, 58, 16, 8, '#66707f');
      r(cx, 10, 58, 16, 2, '#919db0');
      r(cx, 12, 62, 12, 4, '#4e5766');
      // Cột gỗ cao
      r(cx, 14, 24, 8, 35, '#17110a');
      r(cx, 15, 25, 6, 33, '#6c4324');
      r(cx, 16, 25, 2, 33, '#8f5d35');
      // Đai sắt
      r(cx, 14, 34, 8, 3, '#333d4e');
      r(cx, 14, 46, 8, 3, '#333d4e');
      // Chậu lửa sắt
      r(cx, 10, 18, 16, 9, '#12151c');
      r(cx, 12, 19, 12, 7, '#3c4657');
      r(cx, 12, 19, 12, 2, '#64738b');
      r(cx, 13, 17, 10, 3, '#2e221b'); // Than
      _spriteCache[id] = { cv, w: 36, h: 76, ax: 18, ay: 65 };
      return _spriteCache[id];
    }

    return null;
  }

  function drawDeployable(ctx, b, t, state) {
    if (!ctx || !b) return false;
    const sp = getDeployableSprite(b.type);
    if (!sp) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const dx = Math.round(b.x - sp.ax);
    const dy = Math.round(b.y - sp.ay);
    ctx.drawImage(sp.cv, dx, dy);

    if (b.type === 'field_chest' && b.inv && Object.values(b.inv).some(q => q > 0)) {
      const pulse = 0.55 + 0.4 * Math.sin((t || 0) * 4);
      ctx.fillStyle = `rgba(255, 224, 110, ${pulse.toFixed(2)})`;
      ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - 24), 2, 2);
    }

    if (b.type === 'field_bed' && state && state.bedSpawn && state.bedSpawn.zoneId === state.zoneId &&
        Math.hypot(state.bedSpawn.x - b.x, state.bedSpawn.y - b.y) < 12) {
      const p = 0.65 + 0.3 * Math.sin((t || 0) * 3.5);
      ctx.fillStyle = `rgba(74, 240, 176, ${p.toFixed(2)})`;
      ctx.fillRect(Math.round(b.x - 3), Math.round(b.y - 34), 6, 3);
      ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - 36), 2, 7);
    }

    if (b.type === 'field_smelter') {
      const sway = Math.sin((t || 0) * 10 + (b.x || 0) * 0.1) * 1.5;
      const fx = Math.round(b.x);
      const fy = Math.round(b.y - 12);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(fx - 4, fy - 4, 8, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(fx - 2 + sway * 0.4), fy - 2, 4, 3);
      // Khói pixel từ ống khói lệch phải
      const rise = Math.round(((t || 0) * 16) % 18);
      ctx.fillStyle = 'rgba(100, 116, 139, 0.72)';
      ctx.fillRect(Math.round(fx + 10 + sway * 0.6), Math.round(b.y - 54 - rise), 4, 3);
    }

    if (b.type === 'standing_torch' && b.lit !== false) {
      const sway = Math.sin((t || 0) * 11 + (b.x || 0) * 0.1) * 1.5;
      const fy = Math.round(b.y - 47);
      const fx = Math.round(b.x);
      // Quầng sáng ấm nhẹ (0% shadowBlur)
      const g = ctx.createRadialGradient(fx, fy - 4, 2, fx, fy - 4, 48);
      g.addColorStop(0, 'rgba(255, 196, 84, 0.24)');
      g.addColorStop(1, 'rgba(255, 140, 30, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, fy - 4, 48, 0, Math.PI * 2); ctx.fill();
      // Ngọn lửa pixel động
      ctx.fillStyle = '#ff6b1a';
      ctx.fillRect(fx - 5, fy - 6, 10, 8);
      ctx.fillRect(Math.round(fx - 3 + sway * 0.5), fy - 12, 6, 6);
      ctx.fillStyle = '#ffb830';
      ctx.fillRect(fx - 3, fy - 5, 6, 6);
      ctx.fillRect(Math.round(fx - 2 + sway), fy - 15, 4, 5);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(fx - 1, fy - 4, 3, 4);
    }
    ctx.restore();
    return true;
  }

  function wrapGhostPreview() {
    const hud = KNG.ArkHudOverhaul;
    if (!hud || typeof hud.drawGhostPreview !== 'function' || hud.drawGhostPreview._v220Wrapped) return;
    const orig = hud.drawGhostPreview;
    const labels = {
      field_smelter: '🔥 Đặt Lò Nung Dã Chiến',
      field_workbench: '⚒️ Đặt Bàn Chế Tạo Dã Chiến',
      field_mortar: '⚗️ Đặt Cối Chày Dã Chiến',
      field_bed: '🛏️ Đặt Giường Dã Chiến',
      field_chest: '📦 Đặt Rương Dã Chiến',
      spike_wall: '🪵 Đặt Hàng Rào Gai',
      standing_torch: '🔥 Đặt Đuốc Đứng'
    };
    const wrapped = function (ctx, placeId, x, y, valid, timeSec) {
      if (labels[placeId] && ctx) {
        const sp = getDeployableSprite(placeId);
        const pulse = 0.55 + 0.18 * Math.sin((timeSec || 0) * 8);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = valid ? '#4dff9b' : '#ff5e57';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        const rad = placeId === 'spike_wall' ? 34 : 24;
        ctx.beginPath();
        ctx.ellipse(x, y, rad, rad * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (sp) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sp.cv, Math.round(x - sp.ax), Math.round(y - sp.ay));
        }
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0a0f18';
        ctx.fillText(labels[placeId], x + 1, y - (sp ? sp.ay + 8 : 30) + 1);
        ctx.fillStyle = '#7dffb2';
        ctx.fillText(labels[placeId], x, y - (sp ? sp.ay + 8 : 30));
        ctx.restore();
        return;
      }
      return orig.apply(this, arguments);
    };
    wrapped._v220Wrapped = true;
    hud.drawGhostPreview = wrapped;
  }

  // ==========================================================================
  // 5. TƯƠNG TÁC RƯƠNG DÃ CHIẾN, THÁO RÀO GAI & MENU XÂY DỰNG DÃ CHIẾN
  // ==========================================================================
  function transferDictItem(src, dst, itemId, reqQty) {
    const have = Math.floor(Number(src && src[itemId]) || 0);
    if (have <= 0) return 0;
    const move = reqQty === 'all' ? have : Math.min(have, Math.max(1, Math.floor(Number(reqQty) || 1)));
    const left = have - move;
    if (left <= 0) delete src[itemId];
    else src[itemId] = left;
    dst[itemId] = (Math.floor(Number(dst[itemId]) || 0)) + move;
    return move;
  }

  function closeOverlayById(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function openFieldChestModal(buildObj, state, helpers) {
    injectStyles();
    if (!buildObj || !state) return;
    if (!buildObj.inv || typeof buildObj.inv !== 'object') buildObj.inv = {};
    if (!state.inv || typeof state.inv !== 'object') state.inv = {};
    const h = helpers || {};
    closeOverlayById('v220-chest-overlay');

    const ov = document.createElement('div');
    ov.id = 'v220-chest-overlay';
    ov.className = 'v220-overlay';

    const render = () => {
      const chestEntries = Object.entries(buildObj.inv).filter(([, q]) => q > 0).sort((a, b) => getItemName(a[0]).localeCompare(getItemName(b[0])));
      const bagEntries = Object.entries(state.inv).filter(([, q]) => q > 0).sort((a, b) => getItemName(a[0]).localeCompare(getItemName(b[0])));
      const multLbl = _chestTransferMult === 'all' ? 'Tất cả' : `x${_chestTransferMult}`;

      ov.innerHTML = `<div class="v220-panel">
        <div class="v220-head">
          <h3>📦 Rương Gỗ Dã Chiến</h3>
          <div class="v220-row">
            <button class="pixel-btn ${_chestTransferMult === 1 ? 'gold' : ''}" data-cm="1">x1</button>
            <button class="pixel-btn ${_chestTransferMult === 5 ? 'gold' : ''}" data-cm="5">x5</button>
            <button class="pixel-btn ${_chestTransferMult === 'all' ? 'gold' : ''}" data-cm="all">Tất cả</button>
            <button class="pixel-btn danger" id="v220-chest-close">✕</button>
          </div>
        </div>
        <div class="v220-body">
          <div class="v220-chest-cols">
            <div class="v220-card">
              <div class="v220-card-top"><span>📦 Trong Rương (${chestEntries.length} loại)</span><button class="pixel-btn cyan" id="v220-chest-takeall" ${chestEntries.length ? '' : 'disabled'}>Lấy hết</button></div>
              ${chestEntries.length ? chestEntries.map(([id, q]) => `
                <div class="v220-item-row">
                  <span>${getItemIcon(id)} ${escHtml(getItemName(id))} <b>x${q}</b></span>
                  <button class="pixel-btn cyan" data-take="${escHtml(id)}">Lấy ${multLbl}</button>
                </div>`).join('') : '<div class="v220-sub">Rương đang trống.</div>'}
            </div>
            <div class="v220-card">
              <div class="v220-card-top"><span>🎒 Túi Đồ (${bagEntries.length} loại)</span></div>
              ${bagEntries.length ? bagEntries.map(([id, q]) => {
                const isPin = typeof KNG.isPinnedOnHotbar === 'function' && KNG.isPinnedOnHotbar(id, 'item');
                return `
                <div class="v220-item-row">
                  <span>${getItemIcon(id)} ${escHtml(getItemName(id))}${isPin ? ' <span title="Đang gắn trên Thanh Công Cụ">📌</span>' : ''} <b>x${q}</b></span>
                  <button class="pixel-btn gold${isPin ? ' v194-btn-pinned' : ''}" data-put="${escHtml(id)}"${isPin ? ' title="📌 Đang gắn trên Thanh Công Cụ — hãy tháo trước khi chuyển!"' : ''}>Cất ${multLbl}</button>
                </div>`;
              }).join('') : '<div class="v220-sub">Túi đồ trống.</div>'}
            </div>
          </div>
          <div class="v220-row" style="justify-content:flex-end;margin-top:4px">
            <button class="pixel-btn danger" id="v220-chest-dismantle">🔨 Thu Hồi Rương (Hoàn 50% nguyên liệu)</button>
          </div>
        </div>
      </div>`;

      ov.querySelector('#v220-chest-close').onclick = () => {
        if (h.saveGame) h.saveGame(true);
        else if (KNG.saveGameNow) KNG.saveGameNow();
        ov.remove();
      };
      ov.querySelectorAll('[data-cm]').forEach(btn => {
        btn.onclick = () => {
          _chestTransferMult = btn.dataset.cm === 'all' ? 'all' : Number(btn.dataset.cm);
          render();
        };
      });
      ov.querySelectorAll('[data-put]').forEach(btn => {
        btn.onclick = () => {
          if (typeof KNG.isPinnedOnHotbar === 'function' && KNG.isPinnedOnHotbar(btn.dataset.put, 'item')) {
            showToast('📌 Vật phẩm đang gắn trên Thanh Công Cụ — hãy tháo khỏi Thanh Công Cụ trước khi chuyển!', 'bad');
            return;
          }
          const moved = transferDictItem(state.inv, buildObj.inv, btn.dataset.put, _chestTransferMult);
          if (moved > 0) {
            if (h.saveGame) h.saveGame(true);
            if (h.updateHUD) h.updateHUD();
            render();
          }
        };
      });
      ov.querySelectorAll('[data-take]').forEach(btn => {
        btn.onclick = () => {
          const moved = transferDictItem(buildObj.inv, state.inv, btn.dataset.take, _chestTransferMult);
          if (moved > 0) {
            if (h.saveGame) h.saveGame(true);
            if (h.updateHUD) h.updateHUD();
            render();
          }
        };
      });
      const takeAllBtn = ov.querySelector('#v220-chest-takeall');
      if (takeAllBtn) {
        takeAllBtn.onclick = () => {
          let total = 0;
          Object.keys(buildObj.inv).forEach(id => { total += transferDictItem(buildObj.inv, state.inv, id, 'all'); });
          if (total > 0) {
            showToast(`🎒 Đã lấy ${total} vật phẩm từ Rương Dã Chiến!`, 'good');
            if (h.saveGame) h.saveGame(true);
            if (h.updateHUD) h.updateHUD();
            render();
          }
        };
      }
      ov.querySelector('#v220-chest-dismantle').onclick = () => {
        let movedBack = 0;
        Object.keys(buildObj.inv).forEach(id => { movedBack += transferDictItem(buildObj.inv, state.inv, id, 'all'); });
        dismantleBuild(buildObj, state, h);
        if (movedBack > 0) showToast(`🎒 Đã tự động chuyển ${movedBack} vật phẩm trong rương về túi!`, 'info');
        ov.remove();
      };
    };

    ov.addEventListener('click', ev => {
      if (ev.target === ov) {
        if (h.saveGame) h.saveGame(true);
        else if (KNG.saveGameNow) KNG.saveGameNow();
        ov.remove();
      }
    });
    document.body.appendChild(ov);
    render();
  }

  function dismantleBuild(buildObj, state, helpers) {
    if (!buildObj || !state || !state.builds) return false;
    const list = state.builds[state.zoneId] || [];
    const idx = list.indexOf(buildObj);
    if (idx < 0) return false;
    list.splice(idx, 1);
    const def = (KNG.FIELD_DEPLOYABLES || []).find(d => d.id === buildObj.type);
    const refunded = [];
    if (def && def.cost) {
      Object.entries(def.cost).forEach(([k, v]) => {
        const back = Math.max(1, Math.floor(v * 0.5));
        if (helpers && helpers.addItem) helpers.addItem(k, back);
        else state.inv[k] = (state.inv[k] || 0) + back;
        refunded.push(`${back} ${getItemName(k)}`);
      });
    }
    showToast(`🔨 Đã tháo ${(def && def.name) || 'công trình'}${refunded.length ? ` (hoàn ${refunded.join(', ')})` : ''}.`, 'info');
    if (helpers && helpers.saveGame) helpers.saveGame(true);
    if (helpers && helpers.updateHUD) helpers.updateHUD();
    return true;
  }

  function openFieldDeployMenu(stateOpt) {
    injectStyles();
    const state = stateOpt || getState();
    if (!state) return;
    closeOverlayById('v220-deploy-overlay');

    const ov = document.createElement('div');
    ov.id = 'v220-deploy-overlay';
    ov.className = 'v220-overlay';
    const deps = KNG.FIELD_DEPLOYABLES || [];

    ov.innerHTML = `<div class="v220-panel">
      <div class="v220-head">
        <h3>🛠️ Xây Dựng Dã Chiến Ngoài Trời</h3>
        <button class="pixel-btn danger" id="v220-dep-close">✕</button>
      </div>
      <div class="v220-body">
        <div class="v220-sub">Đặt trực tiếp trước mặt bạn tại bất kỳ khu vực nào. Giường Dã Chiến tự động cập nhật điểm hồi sinh; Hàng Rào Gai cản đường và gây sát thương gai cho thú hoang đang tỉnh.</div>
        <div class="v220-grid">
          ${deps.map(d => {
            const costEntries = Object.entries(d.cost || {});
            const can = costEntries.every(([k, v]) => (Number(state.inv && state.inv[k]) || 0) >= v);
            const costHtml = costEntries.map(([k, v]) => {
              const have = Number(state.inv && state.inv[k]) || 0;
              return `<span data-item-tip="${escHtml(k)}" style="color:${have >= v ? '#7cffb2' : '#ff8a8a'}">${getItemIcon(k)} ${getItemName(k)} ${have}/${v}</span>`;
            }).join(' • ');
            return `<div class="v220-card ${can ? 'done' : ''}">
              <div class="v220-card-top"><span>${d.icon || '🛠️'} ${escHtml(d.name)}</span></div>
              <div class="v220-sub">${escHtml(d.desc || '')}</div>
              <div class="v220-sub">${costHtml}</div>
              <div class="v220-row" style="margin-top:4px">
                <button class="pixel-btn ${can ? 'gold' : ''}" data-dep-now="${escHtml(d.id)}" ${can ? '' : 'disabled'}>Đặt Ngay</button>
                <button class="pixel-btn ${can ? 'cyan' : ''}" data-dep-aim="${escHtml(d.id)}" ${can ? '' : 'disabled'}>Ngắm Đặt</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;

    ov.querySelector('#v220-dep-close').onclick = () => ov.remove();
    ov.querySelectorAll('[data-dep-now]').forEach(btn => {
      btn.onclick = () => {
        if (typeof KNG.deployFieldItem === 'function') KNG.deployFieldItem(btn.dataset.depNow);
        ov.remove();
      };
    });
    ov.querySelectorAll('[data-dep-aim]').forEach(btn => {
      btn.onclick = () => {
        state.ghostPlaceId = btn.dataset.depAim;
        showToast('Nhấn vào màn hình để đặt công trình!', 'info');
        ov.remove();
        const mClose = document.getElementById('modal-close');
        if (mClose) mClose.click();
      };
    });
    ov.addEventListener('click', ev => { if (ev.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }

  // ==========================================================================
  // 6. ĐỒ GIÁM 64 LOÀI (DINO DOSSIER) & 14 THÀNH TỰU / DANH HIỆU
  // ==========================================================================
  function getAllSpecies() {
    const out = [];
    const seen = new Set();
    (KNG.CREATURES || []).forEach(c => {
      if (c && c.id && !seen.has(c.id)) { seen.add(c.id); out.push(c); }
    });
    Object.values(KNG.BOSSES || {}).forEach(b => {
      if (b && b.id && !seen.has(b.id)) { seen.add(b.id); out.push(b); }
    });
    return out;
  }

  function buildZoneMap() {
    const map = {};
    Object.values(KNG.ZONES || {}).forEach(z => {
      if (!z || !Array.isArray(z.creatures)) return;
      z.creatures.forEach(cid => {
        if (!map[cid]) map[cid] = [];
        if (!map[cid].includes(z.name)) map[cid].push(z.name);
      });
    });
    Object.values(KNG.BOSSES || {}).forEach(b => {
      if (!b || !b.zoneId) return;
      const z = KNG.ZONES && KNG.ZONES[b.zoneId];
      if (z) {
        if (!map[b.id]) map[b.id] = [];
        if (!map[b.id].includes(z.name)) map[b.id].push(z.name);
      }
    });
    return map;
  }

  function inferStrengths(sp) {
    const tags = [];
    if (!sp) return 'Đa năng';
    if (sp.id && sp.id.startsWith('boss_')) tags.push('Siêu Boss Raid');
    if (sp.habitat === 'air' || sp.shape === 'bird') tags.push('Bay lượn cơ động');
    if (sp.habitat === 'water' || sp.shape === 'aqua' || sp.shape === 'kraken') tags.push('Thống trị dưới nước');
    if (sp.mecha) tags.push('Kháng độc/băng, Lõi Aether');
    const id = String(sp.id || '');
    if (/ankylo|doedicurus|rhino/.test(id)) tags.push('Khai thác đá & quặng cực tốt');
    if (/beaver|mammoth|therizino|trike|bronto|brachio/.test(id)) tags.push('Đốn gỗ & hái quả nhanh');
    if ((sp.atk || 0) >= 65 || /rex|spino|giga|carno|allo|drake|wyvern|cerberus/.test(id)) tags.push('Chiến đấu tuyến đầu mạnh');
    if ((sp.spd || 0) >= 185 || /raptor|ptera|deino|terror|griffin|unicorn/.test(id)) tags.push('Tốc độ di chuyển cao');
    if (!tags.length) tags.push('Hỗ trợ sinh tồn & đồng hành');
    return tags.join(' • ');
  }

  function getDossierCounts(state) {
    const all = getAllSpecies();
    const bMap = (state && state.bestiary) || {};
    let seenCount = 0;
    let tamedCount = 0;
    let normalTotal = 0;
    all.forEach(sp => {
      const isBoss = !!(sp.id && sp.id.startsWith('boss_'));
      if (!isBoss) normalTotal++;
      const rec = bMap[sp.id];
      if (rec && ((rec.seen || 0) > 0 || (rec.killed || 0) > 0 || (rec.tamed || 0) > 0)) seenCount++;
      if (!isBoss && rec && (rec.tamed || 0) > 0) tamedCount++;
    });
    return { seenCount, tamedCount, total: all.length, normalTotal };
  }

  function hasMutatedPet(state) {
    return (state && Array.isArray(state.pets)) && state.pets.some(pt =>
      pt && (pt.v210Mutation || /Bạch Kim|Hỏa Ngục|Lõi Aether/.test(String(pt.name || '')))
    );
  }

  const BOSS_IDS_V251 = ['boss_arachne', 'boss_wendigo', 'boss_ignis_rex', 'boss_leviathan', 'boss_chronos_prime'];
  const ACHIEVEMENTS = [
    { id: 'first_tame', icon: '🐾', name: 'Tân Thủ Thuần Thú', desc: 'Thuần hóa sinh vật đầu tiên.', title: 'Tân Thủ Thuần Thú',
      reward: { gold: 200, exp: 250, items: { kibble_basic: 3, narcotic: 4 } },
      check: (s, c) => (s.pets && s.pets.length >= 1) || c.tamedCount >= 1 },
    { id: 'tame_10', icon: '🦁', name: 'Người Chăn Thú', desc: 'Thuần hóa đủ 10 loài sinh vật khác nhau.', title: 'Người Chăn Thú',
      reward: { gold: 800, exp: 900, items: { kibble_superior: 3, tame_booster: 2 } },
      check: (s, c) => c.tamedCount >= 10 },
    { id: 'dossier_20', icon: '📖', name: 'Nhà Thám Hiểm', desc: 'Ghi nhận 20 loài trong Đồ Giám.', title: 'Nhà Thám Hiểm',
      reward: { gold: 450, exp: 500, items: { heal_potion: 5, tranq_dart: 20 } },
      check: (s, c) => c.seenCount >= 20 },
    { id: 'dossier_40', icon: '🧭', name: 'Học Giả Hoang Dã', desc: 'Ghi nhận 40 loài trong Đồ Giám.', title: 'Học Giả Hoang Dã',
      reward: { gold: 1000, exp: 1200, items: { element_crystal: 6, amber: 4 } },
      check: (s, c) => c.seenCount >= 40 },
    { id: 'dossier_60', icon: '🌿', name: 'Chúa Tể Rừng Xanh', desc: 'Ghi nhận 60 loài trong Đồ Giám.', title: 'Chúa Tể Rừng Xanh',
      reward: { gold: 1800, exp: 2200, items: { protect_charm: 2, energy_core: 2 } },
      check: (s, c) => c.seenCount >= 60 },
    { id: 'dossier_67', icon: '📚', name: 'Bách Khoa Toàn Thư', desc: 'Ghi nhận đủ 67 loài trong Đồ Giám.', title: 'Bậc Thầy Sinh Học',
      reward: { gold: 3000, exp: 3500, items: { protect_charm: 3, energy_core: 3, boss_tribute: 2 } },
      check: (s, c) => c.seenCount >= 67 },
    { id: 'zones_15', icon: '🗺️', name: 'Lữ Khách Đa Vùng', desc: 'Đặt chân tới 15/30 khu vực & hang động.', title: 'Lữ Khách',
      reward: { gold: 600, exp: 750, items: { heal_potion: 4, grappling_hook: 1 } },
      check: (s) => ((s.v220Stats && Array.isArray(s.v220Stats.visitedZones)) ? s.v220Stats.visitedZones.length : 1) >= 15 },
    { id: 'zones_30', icon: '🌐', name: 'Chinh Phục 30 Vùng', desc: 'Khám phá trọn vẹn 30 khu vực & hang động.', title: 'Nhà Chinh Phục',
      reward: { gold: 2500, exp: 3000, items: { protect_charm: 2, element_crystal: 10, energy_core: 2 } },
      check: (s) => ((s.v220Stats && Array.isArray(s.v220Stats.visitedZones)) ? s.v220Stats.visitedZones.length : 1) >= 30 },
    { id: 'smelter_25', icon: '🔥', name: 'Thợ Nung Lành Nghề', desc: 'Nung xong 25 mẻ nguyên liệu tại Lò Nung.', title: 'Thợ Nung',
      reward: { gold: 500, exp: 600, items: { iron_ingot: 12, charcoal: 15 } },
      check: (s) => ((s.v220Stats && s.v220Stats.smeltedCount) || 0) >= 25 },
    { id: 'smelter_100', icon: '⚒️', name: 'Bậc Thầy Lò Luyện', desc: 'Nung xong 100 mẻ nguyên liệu tại Lò Nung.', title: 'Đại Sư Lò Luyện',
      reward: { gold: 1600, exp: 1800, items: { alloy: 16, obsidian: 10, protect_charm: 1 } },
      check: (s) => ((s.v220Stats && s.v220Stats.smeltedCount) || 0) >= 100 },
    { id: 'shop_first', icon: '🏪', name: 'Khách Quen Thương Nhân', desc: 'Thực hiện giao dịch đầu tiên tại Cửa Hàng Vàng.', title: 'Thương Khách',
      reward: { gold: 200, exp: 200, items: { heal_potion: 3 } },
      check: (s) => ((s.v220Stats && s.v220Stats.shopTrades) || 0) >= 1 },
    { id: 'shop_25', icon: '💰', name: 'Đại Gia Ký Ức Thép', desc: 'Hoàn tất 25 lượt mua/bán tại Cửa Hàng Vàng.', title: 'Đại Thương Gia',
      reward: { gold: 1500, exp: 1400, items: { protect_charm: 2, kibble_superior: 3 } },
      check: (s) => ((s.v220Stats && s.v220Stats.shopTrades) || 0) >= 25 },
    { id: 'camp_lv5', icon: '⛺', name: 'Thủ Lĩnh Doanh Trại', desc: 'Nâng 1 công trình Doanh Trại đạt Lv.5.', title: 'Thủ Lĩnh Doanh Trại',
      reward: { gold: 700, exp: 800, items: { alloy: 8, iron_ingot: 10 } },
      check: (s) => Object.values(s.campLevels || {}).some(v => Number(v) >= 5) },
    { id: 'camp_lv10', icon: '🏰', name: 'Kiến Trúc Sư Thép', desc: 'Nâng 1 công trình Doanh Trại đạt Lv.10.', title: 'Kiến Trúc Sư Thép',
      reward: { gold: 2800, exp: 3200, items: { energy_core: 3, black_pearl: 5, protect_charm: 2 } },
      check: (s) => Object.values(s.campLevels || {}).some(v => Number(v) >= 10) },
    { id: 'mutation_egg', icon: '🧬', name: 'Bậc Thầy Lai Tạo', desc: 'Ấp nở thành công thú Đột Biến.', title: 'Bậc Thầy Lai Tạo',
      reward: { gold: 1200, exp: 1400, items: { kibble_exceptional: 3, awakening_elixir: 1 } },
      check: (s) => hasMutatedPet(s) },
    { id: 'boss_gamma_any', icon: '🟢', name: 'Khởi Đầu Săn Boss', desc: 'Hạ gục 1 Siêu Boss ở độ khó Yếu (Gamma).', title: 'Kẻ Săn Boss',
      reward: { gold: 900, exp: 1000, items: { protect_charm: 1, element_crystal: 5 } },
      check: (s) => BOSS_IDS_V251.some(id => s.bossProgress && s.bossProgress[id] && s.bossProgress[id].gamma) },
    { id: 'boss_beta_any', icon: '🟡', name: 'Chiến Binh Beta', desc: 'Hạ gục 1 Siêu Boss ở độ khó Trung Bình (Beta).', title: 'Chiến Binh Beta',
      reward: { gold: 1800, exp: 2000, items: { protect_charm: 2, energy_core: 2 } },
      check: (s) => BOSS_IDS_V251.some(id => s.bossProgress && s.bossProgress[id] && s.bossProgress[id].beta) },
    { id: 'boss_alpha_any', icon: '🔴', name: 'Chinh Phục Alpha', desc: 'Hạ gục 1 Siêu Boss ở độ khó Khó (Alpha).', title: 'Dũng Sĩ Alpha',
      reward: { gold: 3200, exp: 3500, items: { protect_charm: 3, energy_core: 4, boss_tribute: 1 } },
      check: (s) => BOSS_IDS_V251.some(id => s.bossProgress && s.bossProgress[id] && s.bossProgress[id].alpha) },
    { id: 'boss_arachne', icon: '🕷️', name: 'Thợ Săn Đầm Lầy', desc: 'Hạ gục Nữ Hoàng Độc Tơ Arachne.', title: 'Thợ Săn Đầm Lầy',
      reward: { gold: 1000, exp: 1200, items: { element_crystal: 5, protect_charm: 1 } },
      check: (s) => (s.player && Array.isArray(s.player.defeatedBosses) && s.player.defeatedBosses.includes('boss_arachne')) || ((s.bestiary && s.bestiary.boss_arachne && s.bestiary.boss_arachne.killed) || 0) > 0 },
    { id: 'boss_wendigo', icon: '❄️', name: 'Kẻ Chinh Phục Tuyết', desc: 'Hạ gục Cự Viên Băng Đỉnh Wendigo.', title: 'Kẻ Chinh Phục Tuyết',
      reward: { gold: 1300, exp: 1500, items: { element_crystal: 6, energy_core: 2 } },
      check: (s) => (s.player && Array.isArray(s.player.defeatedBosses) && s.player.defeatedBosses.includes('boss_wendigo')) || ((s.bestiary && s.bestiary.boss_wendigo && s.bestiary.boss_wendigo.killed) || 0) > 0 },
    { id: 'boss_ignis_rex', icon: '🔥', name: 'Thợ Săn Cổ Đại', desc: 'Hạ gục Hỏa Long Vương Ignis Rex.', title: 'Thợ Săn Cổ Đại',
      reward: { gold: 1600, exp: 1800, items: { obsidian: 10, energy_core: 2 } },
      check: (s) => (s.player && Array.isArray(s.player.defeatedBosses) && s.player.defeatedBosses.includes('boss_ignis_rex')) || ((s.bestiary && s.bestiary.boss_ignis_rex && s.bestiary.boss_ignis_rex.killed) || 0) > 0 },
    { id: 'boss_leviathan', icon: '🔱', name: 'Chúa Tể Đại Dương', desc: 'Hạ gục Thủy Thần Vực Thẳm Leviathan.', title: 'Chúa Tể Đại Dương',
      reward: { gold: 2000, exp: 2200, items: { black_pearl: 6, energy_core: 3 } },
      check: (s) => (s.player && Array.isArray(s.player.defeatedBosses) && s.player.defeatedBosses.includes('boss_leviathan')) || ((s.bestiary && s.bestiary.boss_leviathan && s.bestiary.boss_leviathan.killed) || 0) > 0 },
    { id: 'boss_chronos_prime', icon: '⚡', name: 'Kẻ Diệt Thần Lõi', desc: 'Hạ gục Thần Lõi Tối Thượng Chronos Prime.', title: 'Kẻ Diệt Thần Lõi',
      reward: { gold: 3000, exp: 3500, items: { element_crystal: 12, energy_core: 5, protect_charm: 2 } },
      check: (s) => (s.player && Array.isArray(s.player.defeatedBosses) && s.player.defeatedBosses.includes('boss_chronos_prime')) || ((s.bestiary && s.bestiary.boss_chronos_prime && s.bestiary.boss_chronos_prime.killed) || 0) > 0 },
    { id: 'all_5_bosses', icon: '👑', name: 'Huyền Thoại Ký Ức Thép', desc: 'Chinh phục trọn vẹn cả 5 Siêu Boss.', title: 'Huyền Thoại Ký Ức Thép',
      reward: { gold: 5000, exp: 6000, items: { protect_charm: 4, energy_core: 6, black_pearl: 8 } },
      check: (s) => BOSS_IDS_V251.every(id =>
        (s.player && Array.isArray(s.player.defeatedBosses) && s.player.defeatedBosses.includes(id)) ||
        ((s.bestiary && s.bestiary[id] && s.bestiary[id].killed) || 0) > 0
      ) },
    { id: 'boss_alpha_all', icon: '🏅', name: 'Đế Vương Tối Thượng Alpha', desc: 'Chinh phục đủ 5 Siêu Boss ở độ khó Khó (Alpha)!', title: 'Đế Vương Alpha',
      reward: { gold: 10000, exp: 12000, items: { protect_charm: 6, energy_core: 10, black_pearl: 12 } },
      check: (s) => BOSS_IDS_V251.every(id => s.bossProgress && s.bossProgress[id] && s.bossProgress[id].alpha) }
  ];

  function claimAchievementReward(ach, state) {
    if (!ach || !state || !state.player) return false;
    const meta = ensureMeta(state);
    if (!meta.unlockedAch[ach.id] || meta.claimedAch[ach.id]) return false;
    meta.claimedAch[ach.id] = Date.now();
    const rw = ach.reward || {};
    if (rw.gold) state.player.gold = (state.player.gold || 0) + rw.gold;
    if (rw.exp) {
      if (typeof KNG.grantExp === 'function') KNG.grantExp(rw.exp);
      else state.player.exp = (state.player.exp || 0) + rw.exp;
    }
    Object.entries(rw.items || {}).forEach(([k, v]) => {
      if (typeof KNG.addItem === 'function') KNG.addItem(k, v);
      else state.inv[k] = (state.inv[k] || 0) + v;
    });
    saveMeta(state);
    if (typeof KNG.saveGame === 'function') KNG.saveGame(true);
    if (typeof KNG.updateHUD === 'function') KNG.updateHUD();
    return true;
  }

  function checkAndUpdateProgress(state) {
    if (!state || !state.player) return;
    if (!state.bestiary || typeof state.bestiary !== 'object') state.bestiary = {};
    const p = state.player;
    // Ghi nhận seen cho thú hoang ở gần (< 650px) & cập nhật maxLv
    (state.entities || []).forEach(e => {
      if (!e || e.dead || !e.creatureId || e.isDummy) return;
      if (Math.hypot(e.x - p.x, e.y - p.y) < 650) {
        if (!state.bestiary[e.creatureId]) state.bestiary[e.creatureId] = { seen: 0, killed: 0, tamed: 0, elements: [], maxLv: 0 };
        const rec = state.bestiary[e.creatureId];
        if (!rec.seen) rec.seen = 1;
        if ((e.lv || 0) > (rec.maxLv || 0)) rec.maxLv = e.lv || 0;
      }
    });
    // Cập nhật maxLv từ đàn thú đã thuần
    (state.pets || []).forEach(pt => {
      if (!pt || !pt.creatureId) return;
      if (!state.bestiary[pt.creatureId]) state.bestiary[pt.creatureId] = { seen: 1, killed: 0, tamed: 1, elements: [], maxLv: 0 };
      const rec = state.bestiary[pt.creatureId];
      if (!rec.tamed) rec.tamed = 1;
      if (!rec.seen) rec.seen = 1;
      if ((pt.lv || 0) > (rec.maxLv || 0)) rec.maxLv = pt.lv || 0;
    });

    const meta = ensureMeta(state);
    const counts = getDossierCounts(state);
    let newlyUnlocked = 0;
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      const ach = ACHIEVEMENTS[i];
      if (meta.unlockedAch[ach.id]) continue;
      if (ach.check(state, counts)) {
        meta.unlockedAch[ach.id] = Date.now();
        newlyUnlocked++;
        showToast(`🏆 Mở khóa Thành Tựu: ${ach.name}! (Danh hiệu: ${ach.title})`, 'good');
        vibrate('ach');
      }
    }
    if (newlyUnlocked > 0) saveMeta(state);
    updateHeroTitleHud(state);
  }

  function updateHeroTitleHud(state) {
    if (typeof document === 'undefined' || !state) return;
    const nameEl = document.getElementById('hud-hero-name');
    if (!nameEl || !nameEl.parentElement) return;
    const meta = ensureMeta(state);
    const desired = (!state.mounted && meta.equippedTitle) ? meta.equippedTitle : '';
    let badge = document.getElementById('v220-hero-title');
    if (!desired) {
      if (badge) badge.style.display = 'none';
      _lastHudTitle = '';
      return;
    }
    if (!badge) {
      badge = document.createElement('span');
      badge.id = 'v220-hero-title';
      badge.className = 'v220-hero-title';
      nameEl.insertAdjacentElement('afterend', badge);
    }
    badge.style.display = 'inline-block';
    if (_lastHudTitle !== desired) {
      badge.textContent = desired;
      _lastHudTitle = desired;
    }
  }

  function openDossierModal(stateOpt) {
    injectStyles();
    const state = stateOpt || getState();
    if (!state) return;
    checkAndUpdateProgress(state);
    closeOverlayById('v220-dossier-overlay');

    const all = getAllSpecies();
    const zoneMap = buildZoneMap();
    const counts = getDossierCounts(state);

    const ov = document.createElement('div');
    ov.id = 'v220-dossier-overlay';
    ov.className = 'v220-overlay';

    const render = () => {
      const q = _dossierQuery.trim().toLowerCase();
      const bMap = state.bestiary || {};
      const filtered = all.filter(sp => {
        const rec = bMap[sp.id] || { seen: 0, killed: 0, tamed: 0, maxLv: 0 };
        const isBoss = !!(sp.id && sp.id.startsWith('boss_'));
        const seen = (rec.seen || rec.killed || rec.tamed) > 0;
        const tamed = (rec.tamed || 0) > 0;
        if (_dossierFilter === 'seen' && !seen) return false;
        if (_dossierFilter === 'tamed' && !tamed) return false;
        if (_dossierFilter === 'boss' && !isBoss) return false;
        if (_dossierFilter === 'unseen' && seen) return false;
        if (q && !String(sp.name || '').toLowerCase().includes(q) && !String(sp.id || '').toLowerCase().includes(q)) return false;
        return true;
      });

      const pct = counts.total ? Math.round((counts.seenCount / counts.total) * 100) : 0;
      const selSp = _dossierSelectedId ? all.find(x => x.id === _dossierSelectedId) : null;
      let detailHtml = '';
      if (selSp) {
        const rec = bMap[selSp.id] || { seen: 0, killed: 0, tamed: 0, maxLv: 0 };
        const isBoss = !!(selSp.id && selSp.id.startsWith('boss_'));
        const pref = selSp.preferredFood && getItemObj(selSp.preferredFood);
        const zones = zoneMap[selSp.id] ? zoneMap[selSp.id].join(', ') : 'Rải rác khắp thế giới';
        const habLabel = selSp.habitat === 'air' ? 'Bầu Trời' : selSp.habitat === 'water' ? 'Đại Dương' : 'Mặt Đất';
        const methodLbl = isBoss ? 'Triệu hồi tại Tế Đàn Boss' : (selSp.method === 'emp' ? 'EMP + Bộ Giải Mã' : selSp.method === 'egg' ? 'Trộm trứng & Ấp' : selSp.method === 'passive' ? 'Cho ăn trực tiếp' : 'Gây mê (Torpor) + Thức ăn');
        detailHtml = `<div class="v220-detail-box">
          <canvas id="v220-dossier-portrait" width="64" height="64"></canvas>
          <div style="flex:1;min-width:0">
            <div class="v220-card-top">
              <span>${escHtml(selSp.name)} ${isBoss ? '<span class="badge red">BOSS</span>' : ''} ${selSp.mecha ? '<span class="badge mecha">CƠ KHÍ</span>' : ''}</span>
              <span class="badge ${selSp.habitat || 'land'}">${habLabel}</span>
            </div>
            <div class="v220-sub" style="margin-top:4px">
              📍 <b>Khu vực:</b> ${escHtml(zones)}<br>
              🍖 <b>Thuần hóa / Ưa thích:</b> ${escHtml(methodLbl)}${pref ? ` • ${pref.icon} ${escHtml(pref.name)}` : ''}<br>
              💪 <b>Điểm mạnh:</b> ${escHtml(inferStrengths(selSp))}<br>
              ${(() => {
                const sk = KNG.ArkCreatureSkillsV222 && KNG.ArkCreatureSkillsV222.getSkillInfo ? KNG.ArkCreatureSkillsV222.getSkillInfo(selSp.id) : null;
                if (!sk) return '';
                const line = [];
                if (sk.skill) line.push(`${sk.skill.icon} <b>${escHtml(sk.skill.name)}</b> (CD ${sk.skill.cd}s): ${escHtml(sk.skill.desc)}`);
                if (sk.passiveText) line.push(`★ ${escHtml(sk.passiveText)}`);
                return `⚡ <b>Kỹ năng đặc biệt:</b> ${line.join(' • ')}<br>`;
              })()}
              📊 <b>Ghi nhận:</b> Gặp <b>${rec.seen || 0}</b> • Hạ <b>${rec.killed || 0}</b> • Thuần <b>${rec.tamed || 0}</b> • Cấp cao nhất: <b>${rec.maxLv ? 'Lv.' + rec.maxLv : '—'}</b>
            </div>
          </div>
        </div>`;
      }

      ov.innerHTML = `<div class="v220-panel">
        <div class="v220-head">
          <h3>📖 Đồ Giám Sinh Vật (${counts.seenCount}/${counts.total} loài)</h3>
          <div class="v220-row">
            <button class="pixel-btn gold" id="v220-dos-ach">🏆 Thành Tựu</button>
            <button class="pixel-btn danger" id="v220-dos-close">✕</button>
          </div>
        </div>
        <div class="v220-body">
          <div class="v220-sub">Đã gặp: <b>${counts.seenCount}/${counts.total}</b> (${pct}%) • Đã thuần: <b>${counts.tamedCount}/${counts.normalTotal}</b> loài thường</div>
          <div class="v220-progress-bar"><div class="v220-progress-fill" style="width:${pct}%"></div></div>
          ${detailHtml}
          <div class="v220-row">
            <input class="v220-input" id="v220-dos-search" placeholder="Tìm tên loài..." value="${escHtml(_dossierQuery)}">
            ${[['all', 'Tất cả'], ['seen', 'Đã gặp'], ['tamed', 'Đã thuần'], ['boss', 'Siêu Boss'], ['unseen', 'Chưa gặp']].map(([k, lb]) =>
              `<button class="pixel-btn ${_dossierFilter === k ? 'cyan' : ''}" data-df="${k}">${lb}</button>`
            ).join('')}
          </div>
          <div class="v220-grid">
            ${filtered.map(sp => {
              const rec = bMap[sp.id] || { seen: 0, killed: 0, tamed: 0, maxLv: 0 };
              const isBoss = !!(sp.id && sp.id.startsWith('boss_'));
              const seen = (rec.seen || rec.killed || rec.tamed) > 0;
              const tamed = (rec.tamed || 0) > 0;
              const sel = _dossierSelectedId === sp.id;
              return `<div class="v220-card ${sel ? 'sel' : (tamed ? 'done' : (!seen ? 'locked' : ''))}" data-pick="${escHtml(sp.id)}" style="cursor:pointer">
                <div class="v220-card-top">
                  <span>${seen ? escHtml(sp.name) : '??? Chưa khám phá'}</span>
                  <span>${tamed ? '✅' : (isBoss ? '👑' : (seen ? '👁️' : '🔒'))}</span>
                </div>
                <div class="v220-sub">${seen ? `HP ${sp.hp} • ATK ${sp.atk}${rec.maxLv ? ` • Cao nhất Lv.${rec.maxLv}` : ''}` : `📍 ${escHtml((zoneMap[sp.id] && zoneMap[sp.id][0]) || 'Chưa rõ')}`}</div>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;

      if (selSp && KNG.Render && typeof KNG.Render.drawPetPortrait === 'function') {
        const cv = ov.querySelector('#v220-dossier-portrait');
        if (cv) {
          try { KNG.Render.drawPetPortrait(cv, { creatureId: selSp.id, gender: 'male', element: selSp.elem || null }); } catch (_) {}
        }
      }

      ov.querySelector('#v220-dos-close').onclick = () => ov.remove();
      ov.querySelector('#v220-dos-ach').onclick = () => { ov.remove(); openAchievementsModal(state); };
      const sIn = ov.querySelector('#v220-dos-search');
      if (sIn) {
        sIn.oninput = () => { _dossierQuery = sIn.value; render(); };
        if (document.activeElement !== sIn && _dossierQuery) {
          sIn.focus();
          try { sIn.setSelectionRange(sIn.value.length, sIn.value.length); } catch (_) {}
        }
      }
      ov.querySelectorAll('[data-df]').forEach(btn => {
        btn.onclick = () => { _dossierFilter = btn.dataset.df; render(); };
      });
      ov.querySelectorAll('[data-pick]').forEach(card => {
        card.onclick = () => { _dossierSelectedId = card.dataset.pick; render(); };
      });
    };

    ov.addEventListener('click', ev => { if (ev.target === ov) ov.remove(); });
    document.body.appendChild(ov);
    render();
  }

  function openAchievementsModal(stateOpt) {
    injectStyles();
    const state = stateOpt || getState();
    if (!state) return;
    checkAndUpdateProgress(state);
    closeOverlayById('v220-ach-overlay');

    const ov = document.createElement('div');
    ov.id = 'v220-ach-overlay';
    ov.className = 'v220-overlay';

    const render = () => {
      const meta = ensureMeta(state);
      const doneCount = ACHIEVEMENTS.filter(a => !!meta.unlockedAch[a.id]).length;
      const unclaimed = ACHIEVEMENTS.filter(a => !!meta.unlockedAch[a.id] && !meta.claimedAch[a.id]);
      const pct = Math.round((doneCount / ACHIEVEMENTS.length) * 100);
      ov.innerHTML = `<div class="v220-panel">
        <div class="v220-head">
          <h3>🏆 Thành Tựu & Danh Hiệu (${doneCount}/${ACHIEVEMENTS.length})</h3>
          <div class="v220-row">
            ${unclaimed.length ? `<button class="pixel-btn gold" id="v220-ach-claim-all">🎁 Nhận Tất Cả (${unclaimed.length})</button>` : ''}
            <button class="pixel-btn cyan" id="v220-ach-dos">📖 Đồ Giám</button>
            <button class="pixel-btn danger" id="v220-ach-close">✕</button>
          </div>
        </div>
        <div class="v220-body">
          <div class="v220-sub">Danh hiệu đang đeo: <b style="color:#ffd966">${escHtml(meta.equippedTitle || 'Chưa chọn')}</b> ${meta.equippedTitle ? '<button class="pixel-btn" id="v220-unequip-title" style="padding:2px 6px;font-size:10px">Tháo</button>' : ''}</div>
          <div class="v220-progress-bar"><div class="v220-progress-fill" style="width:${pct}%"></div></div>
          <div class="v220-grid">
            ${ACHIEVEMENTS.map(a => {
              const unlocked = !!meta.unlockedAch[a.id];
              const claimed = !!meta.claimedAch[a.id];
              const equipped = unlocked && meta.equippedTitle === a.title;
              const rw = a.reward || {};
              const itemChips = Object.entries(rw.items || {}).map(([k, v]) =>
                `<span class="kng-mat-chip" data-item-tip="${escHtml(k)}">${getItemIcon(k)}×${v}</span>`
              ).join(' ');
              const rwHtml = `<div class="quest-item-chips">
                ${rw.gold ? `<span class="kng-mat-chip" style="color:#fde047">💰+${rw.gold.toLocaleString('vi-VN')}G</span>` : ''}
                ${rw.exp ? `<span class="kng-mat-chip" style="color:#67e8f9">✨+${rw.exp.toLocaleString('vi-VN')}</span>` : ''}
                ${itemChips}
              </div>`;
              return `<div class="v220-card ${unlocked ? 'done' : 'locked'}">
                <div class="v220-card-top"><span>${a.icon} ${escHtml(a.name)}</span><span>${claimed ? '🎁' : unlocked ? '✅' : '🔒'}</span></div>
                <div class="v220-sub">${escHtml(a.desc)}<br>Danh hiệu: <b>${escHtml(a.title)}</b></div>
                ${rwHtml}
                <div class="v220-row" style="margin-top:4px;flex-wrap:wrap">
                  ${unlocked && !claimed ? `<button class="pixel-btn gold" data-claim-ach="${escHtml(a.id)}">🎁 Nhận Thưởng</button>` : (claimed ? '<span class="badge green">Đã nhận quà</span>' : '')}
                  ${unlocked
                    ? `<button class="pixel-btn ${equipped ? 'green' : 'cyan'}" data-equip-title="${escHtml(a.title)}">${equipped ? 'Đang đeo' : 'Đeo danh hiệu'}</button>`
                    : '<span class="v220-sub">Chưa đạt</span>'}
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;

      ov.querySelector('#v220-ach-close').onclick = () => ov.remove();
      ov.querySelector('#v220-ach-dos').onclick = () => { ov.remove(); openDossierModal(state); };
      const cAll = ov.querySelector('#v220-ach-claim-all');
      if (cAll) {
        cAll.onclick = () => {
          let cnt = 0;
          unclaimed.forEach(a => { if (claimAchievementReward(a, state)) cnt++; });
          if (cnt > 0) showToast(`🎁 Đã nhận thưởng ${cnt} thành tựu!`, 'good');
          render();
        };
      }
      ov.querySelectorAll('[data-claim-ach]').forEach(btn => {
        btn.onclick = () => {
          const ach = ACHIEVEMENTS.find(x => x.id === btn.dataset.claimAch);
          if (ach && claimAchievementReward(ach, state)) {
            showToast(`🎁 Đã nhận thưởng thành tựu: ${ach.name}!`, 'good');
            render();
          }
        };
      });
      const uBtn = ov.querySelector('#v220-unequip-title');
      if (uBtn) {
        uBtn.onclick = () => {
          meta.equippedTitle = '';
          saveMeta(state);
          updateHeroTitleHud(state);
          render();
        };
      }
      ov.querySelectorAll('[data-equip-title]').forEach(btn => {
        btn.onclick = () => {
          meta.equippedTitle = btn.dataset.equipTitle;
          saveMeta(state);
          updateHeroTitleHud(state);
          showToast(`🏅 Đã đeo danh hiệu: ${meta.equippedTitle}`, 'good');
          render();
        };
      });
    };

    ov.addEventListener('click', ev => { if (ev.target === ov) ov.remove(); });
    document.body.appendChild(ov);
    render();
  }

  // ==========================================================================
  // 7. ÁNH SÁNG BAN ĐÊM & HANG ĐỘNG (0% ctx.shadowBlur)
  // ==========================================================================
  function ensureLightCanvas(w, h) {
    if (!_lightCanvas) {
      _lightCanvas = document.createElement('canvas');
      _lightCtx = _lightCanvas.getContext('2d');
      if (_lightCtx) _lightCtx.imageSmoothingEnabled = false;
    }
    if (_lightCanvas.width !== w || _lightCanvas.height !== h) {
      _lightCanvas.width = w;
      _lightCanvas.height = h;
      if (_lightCtx) _lightCtx.imageSmoothingEnabled = false;
    }
    return { cv: _lightCanvas, cx: _lightCtx };
  }

  function drawNightLighting(ctx, state, zone, camX, camY, vw, vh, t, q) {
    if (!ctx || !state || state.diving) return;
    const isNight = !!state.isNight;
    const isCave = !!(zone && zone.isCave);
    if (!isNight && !isCave) return;

    const hw = Math.max(1, Math.ceil(vw / 2));
    const hh = Math.max(1, Math.ceil(vh / 2));
    const { cv, cx } = ensureLightCanvas(hw, hh);
    if (!cx) return;

    cx.save();
    cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, hw, hh);
    const flareOn = (Number(state.flareTimer) || 0) > 0;
    const darkAlpha = flareOn
      ? (isCave ? 0.14 : (q === 'low' ? 0.10 : 0.16))
      : (isCave ? 0.34 : (q === 'low' ? 0.26 : 0.40));
    cx.fillStyle = isCave ? `rgba(8, 12, 26, ${darkAlpha})` : `rgba(7, 14, 34, ${darkAlpha})`;
    cx.fillRect(0, 0, hw, hh);

    const lights = [];
    const pushLight = (wx, wy, rad, power, tint) => {
      if (lights.length >= MAX_LIGHT_SOURCES) return;
      const sx = wx - camX;
      const sy = wy - camY;
      if (sx < -rad || sy < -rad || sx > vw + rad || sy > vh + rad) return;
      lights.push({ sx: sx * 0.5, sy: sy * 0.5, rad: rad * 0.5, fullX: sx, fullY: sy, fullR: rad, power, tint });
    };

    // Người chơi luôn có vùng nhìn dịu để không tối mù (mở rộng mạnh khi Pháo Sáng đang cháy!)
    if (state.player) {
      if (flareOn) {
        pushLight(state.player.x, state.player.y - 12, 390, 0.99, 'rgba(255, 224, 102, 0.18)');
      } else {
        pushLight(state.player.x, state.player.y - 12, 140, 0.62, null);
      }
    }

    // Lửa trại & Đuốc đứng
    const builds = (state.builds && state.builds[state.zoneId]) || [];
    for (let i = 0; i < builds.length && lights.length < MAX_LIGHT_SOURCES; i++) {
      const b = builds[i];
      if (b.type === 'campfire' || b.type === 'field_smelter') pushLight(b.x, b.y - 8, 220, 0.96, 'rgba(255,178,72,0.13)');
      else if (b.type === 'standing_torch' && b.lit !== false) pushLight(b.x, b.y - 44, 245, 0.98, 'rgba(255,170,64,0.13)');
    }

    // Trụ dịch chuyển & Tế đàn Boss
    const sts = (zone && zone.structures) || [];
    for (let i = 0; i < sts.length && lights.length < MAX_LIGHT_SOURCES; i++) {
      const st = sts[i];
      if (st.interact === 'waypoint') pushLight(st.x, st.y - 26, 200, 0.92, 'rgba(72,224,255,0.12)');
      else if (st.interact === 'kraken_altar') pushLight(st.x, st.y - 12, 230, 0.95, 'rgba(62,240,220,0.12)');
    }
    (KNG.SEAL_GATES || []).forEach(g => {
      if (g && g.zoneId === state.zoneId && lights.length < MAX_LIGHT_SOURCES) {
        pushLight(g.x, g.y - 12, 230, 0.95, 'rgba(130,210,255,0.12)');
      }
    });

    // Thú cơ khí Aether
    const ents = state.entities || [];
    for (let i = 0; i < ents.length && lights.length < MAX_LIGHT_SOURCES; i++) {
      const e = ents[i];
      if (!e.dead && (e.mecha || e.isBoss)) pushLight(e.x, e.y - 16, 130, 0.78, 'rgba(72,224,255,0.10)');
    }
    const pets = state.pets || [];
    for (let i = 0; i < pets.length && lights.length < MAX_LIGHT_SOURCES; i++) {
      const pt = pets[i];
      if (pt && pt.zoneId === state.zoneId && pt.hp > 0 && pt.mecha) {
        pushLight(pt.x, pt.y - 14, 125, 0.78, 'rgba(72,224,255,0.10)');
      }
    }

    // Nấm phát quang / Pha lê (trong hang hoặc ban đêm)
    const nodes = (state.nodes && state.nodes[state.zoneId]) || [];
    for (let i = 0; i < nodes.length && lights.length < MAX_LIGHT_SOURCES; i++) {
      const nd = nodes[i];
      if (nd && nd.hp > 0 && (nd.type === 'crystal' || nd.type === 'aether_crystal')) {
        pushLight(nd.x, nd.y - 10, 118, 0.72, 'rgba(110,235,255,0.10)');
      }
    }

    // Đục lỗ ánh sáng mềm
    cx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < lights.length; i++) {
      const L = lights[i];
      const g = cx.createRadialGradient(L.sx, L.sy, L.rad * 0.12, L.sx, L.sy, L.rad);
      g.addColorStop(0, `rgba(0,0,0,${L.power})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(L.sx, L.sy, L.rad, 0, Math.PI * 2);
      cx.fill();
    }
    cx.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, 0, 0, hw, hh, 0, 0, vw, vh);
    // Quầng ấm rất nhẹ cho lửa/đuốc/trụ
    if (q !== 'low') {
      for (let i = 0; i < lights.length; i++) {
        const L = lights[i];
        if (!L.tint) continue;
        const flicker = 1 + Math.sin((t || 0) * 6 + i) * 0.04;
        const rFull = L.fullR * 0.62 * flicker;
        const g = ctx.createRadialGradient(L.fullX, L.fullY, 4, L.fullX, L.fullY, rFull);
        g.addColorStop(0, L.tint);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(L.fullX, L.fullY, rFull, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ==========================================================================
  // 8. THỜI TIẾT SINH TỒN TƯƠNG TÁC & TINH ANH BAN ĐÊM
  // ==========================================================================
  function ensureWeatherPill() {
    if (typeof document === 'undefined') return null;
    let el = document.getElementById('v220-weather-pill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v220-weather-pill';
      el.className = 'hidden';
      document.body.appendChild(el);
    }
    return el;
  }

  function isProtectedFromCold(state) {
    const p = state.player;
    const eq = (p && p.equipSlots) || {};
    const armor = p && p.armorId;
    if (armor === 'fur_armor' || armor === 'quantum_armor' || eq.chest === 'fur_armor' || eq.chest === 'quantum_armor') return true;
    const builds = (state.builds && state.builds[state.zoneId]) || [];
    return builds.some(b => (b.type === 'campfire' || (b.type === 'standing_torch' && b.lit !== false)) && Math.hypot(b.x - p.x, b.y - p.y) < 165);
  }

  function isProtectedFromHeat(state) {
    if (state.weather === 'rain' || state.weather === 'storm') return true;
    const p = state.player;
    const eq = (p && p.equipSlots) || {};
    const armor = p && p.armorId;
    const ok = new Set(['quantum_armor', 'steel_armor', 'chitin_armor']);
    return ok.has(armor) || ok.has(eq.chest);
  }

  function runSurvivalWeatherTick(state) {
    const pill = ensureWeatherPill();
    const zone = KNG.ZONES && KNG.ZONES[state.zoneId];
    if (!isInGameScreen() || !state.player || (state.respawnTimer || 0) > 0 || !zone || zone.safeZone || zone.isCave) {
      if (pill) pill.classList.add('hidden');
      return;
    }

    const p = state.player;
    // Trời mưa: dập lửa nhanh hơn & hồi nhẹ Thể Lực
    if (state.weather === 'rain' || state.weather === 'storm') {
      if (p.statusEffects && p.statusEffects.burn) {
        p.statusEffects.burn.t = Math.max(0, (p.statusEffects.burn.t || 0) - 2.2);
        if (p.statusEffects.burn.t <= 0) delete p.statusEffects.burn;
      }
      if (state.mounted && state.activePet && state.activePet.statusEffects && state.activePet.statusEffects.burn) {
        state.activePet.statusEffects.burn.t = Math.max(0, (state.activePet.statusEffects.burn.t || 0) - 2.2);
        if (state.activePet.statusEffects.burn.t <= 0) delete state.activePet.statusEffects.burn;
      }
      if (typeof p.maxSta === 'number') p.sta = Math.min(p.maxSta, (p.sta || 0) + 3.5);
    }

    const harshOn = !(KNG.getWorldSettings && KNG.getWorldSettings().harshWeather === false);
    const hDrain = (KNG.getWorldRates && Number.isFinite(Number(KNG.getWorldRates().hungerDrain)))
      ? Number(KNG.getWorldRates().hungerDrain)
      : 1.0;

    // Bão tuyết ở snow_peaks
    if (harshOn && zone.id === 'snow_peaks' && !state.diving && !isProtectedFromCold(state)) {
      if (typeof p.food === 'number' && p.food > 1 && hDrain > 0) p.food = Math.max(1, p.food - 0.9 * hDrain);
      if (pill) {
        pill.className = 'cold';
        pill.textContent = '❄️ Lạnh Bão Tuyết • Mặc Giáp Lông/Aether hoặc gần Lửa/Đuốc';
      }
      return;
    }

    // Khí nóng ở volcano_ash
    if (harshOn && zone.id === 'volcano_ash' && !state.diving && !isProtectedFromHeat(state)) {
      if (typeof p.food === 'number' && p.food > 1 && hDrain > 0) p.food = Math.max(1, p.food - 0.85 * hDrain);
      if (pill) {
        pill.className = 'hot';
        pill.textContent = '🔥 Khí Nóng Núi Lửa • Mặc Giáp Aether/Thép/Bọ để giảm hao Đói';
      }
      return;
    }

    if (pill) pill.classList.add('hidden');
  }

  function boostNightElites(state) {
    if (!state.isNight) return;
    const zone = KNG.ZONES && KNG.ZONES[state.zoneId];
    if (!zone || zone.safeZone || zone.isCave) return;
    const ents = state.entities || [];
    let eliteCount = 0;
    const cands = [];
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || e.dead || e.isDummy) continue;
      if (e.isElite || e.element || e.isBoss) eliteCount++;
      else if (!e._v220NightChecked && e.hp >= e.maxHp && !e.sleeping && !e.isBaby) cands.push(e);
    }
    if (eliteCount >= 3 || !cands.length) return;
    if (Math.random() > 0.25) return;
    const pick = cands[Math.floor(Math.random() * cands.length)];
    pick._v220NightChecked = true;
    pick.isElite = true;
    pick.maxHp = Math.round((pick.maxHp || 100) * 1.45);
    pick.hp = pick.maxHp;
    pick.atk = Math.round((pick.atk || 15) * 1.25);
    pick.scale = (pick.scale || 1) * 1.12;
    if (!String(pick.name || '').startsWith('★')) pick.name = '★ ' + pick.name;
  }

  // ==========================================================================
  // 9. CHÈN NÚT GỌN VÀO CÁC MODAL (pets, menu, camp, settings)
  // ==========================================================================
  function patchOpenModal() {
    if (_patchingModal || typeof document === 'undefined') return;
    const overlay = document.getElementById('modal-overlay');
    if (!overlay || overlay.classList.contains('hidden')) return;
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-content');
    if (!titleEl || !bodyEl) return;
    const title = titleEl.textContent || '';
    const state = getState();
    if (!state) return;

    _patchingModal = true;
    try {
      // Modal Quản Lý Thú (pets) -> nút Đồ Giám (X/64) & Thành Tựu
      if (title.includes('Quản Lý Thú Thuần Hóa') && !bodyEl.querySelector('[data-v220-pets="1"]')) {
        const counts = getDossierCounts(state);
        const oldBtn = bodyEl.querySelector('#pets-go-bestiary');
        if (oldBtn) {
          oldBtn.textContent = `📖 Đồ Giám (${counts.seenCount}/${counts.total} Loài)`;
          oldBtn.setAttribute('data-v220-pets', '1');
          oldBtn.onclick = () => openDossierModal(state);
          const achBtn = document.createElement('button');
          achBtn.className = 'pixel-btn green';
          achBtn.textContent = '🏆 Thành Tựu';
          achBtn.onclick = () => openAchievementsModal(state);
          oldBtn.insertAdjacentElement('afterend', achBtn);
        }
      }

      // Modal Menu -> ô Xây Dã Chiến & Thành Tựu
      if (title.includes('Menu Tính Năng Mở Rộng') && !bodyEl.querySelector('[data-v220-menu="1"]')) {
        const grid = bodyEl.querySelector('.menu-grid');
        if (grid) {
          const b1 = document.createElement('button');
          b1.className = 'menu-tile';
          b1.setAttribute('data-v220-menu', '1');
          b1.innerHTML = '<span class="mt-ic">🛠️</span><span>Xây Dã Chiến</span>';
          b1.onclick = () => openFieldDeployMenu(state);
          const b2 = document.createElement('button');
          b2.className = 'menu-tile';
          b2.innerHTML = '<span class="mt-ic">🏆</span><span>Thành Tựu & Danh Hiệu</span>';
          b2.onclick = () => openAchievementsModal(state);
          grid.appendChild(b1);
          grid.appendChild(b2);
        }
      }

      // Modal Doanh Trại (camp) -> nút Xây Dã Chiến
      if (title.includes('Doanh Trại') && !bodyEl.querySelector('[data-v220-camp="1"]')) {
        const row = document.createElement('div');
        row.className = 'form-row';
        row.setAttribute('data-v220-camp', '1');
        row.style.marginBottom = '8px';
        row.innerHTML = '<button class="pixel-btn cyan" id="v220-camp-deploy-btn">🛠️ Mở Xây Dựng Dã Chiến (6 Công Trình)</button>';
        row.querySelector('#v220-camp-deploy-btn').onclick = () => openFieldDeployMenu(state);
        bodyEl.prepend(row);
      }

      // Modal Cài Đặt (settings) -> nút Bật/Tắt Rung Điện Thoại
      if (title.includes('Cài Đặt') && !bodyEl.querySelector('[data-v220-haptics="1"]')) {
        const box = document.createElement('div');
        box.setAttribute('data-v220-haptics', '1');
        box.style.cssText = 'margin:8px 0;padding:8px;border:1px solid #354969;border-radius:6px;background:#121b2b;display:flex;align-items:center;justify-content:space-between;gap:8px;';
        const updateBtn = () => {
          const btn = box.querySelector('#v220-haptics-toggle');
          if (!btn) return;
          btn.className = 'pixel-btn ' + (_hapticsEnabled ? 'green' : '');
          btn.textContent = _hapticsEnabled ? '📳 Rung Điện Thoại: BẬT' : '📴 Rung Điện Thoại: TẮT';
        };
        box.innerHTML = '<span style="font-size:11.5px;color:#dbe8ff">Rung phản hồi khi chí mạng, Boss gầm, thuần hóa &amp; dung nham</span><button class="pixel-btn" id="v220-haptics-toggle"></button>';
        box.querySelector('#v220-haptics-toggle').onclick = () => {
          setHapticsEnabled(!_hapticsEnabled);
          updateBtn();
          if (_hapticsEnabled) vibrate(20);
          showToast(_hapticsEnabled ? '📳 Đã bật rung phản hồi điện thoại.' : '📴 Đã tắt rung phản hồi điện thoại.', 'info');
        };
        updateBtn();
        bodyEl.prepend(box);
      }
    } finally {
      _patchingModal = false;
    }
  }

  function installObserver() {
    if (_modalObserver || typeof MutationObserver === 'undefined') return;
    const overlay = document.getElementById('modal-overlay');
    if (!overlay) return;
    _modalObserver = new MutationObserver(() => patchOpenModal());
    _modalObserver.observe(overlay, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
  }

  // ==========================================================================
  // 10. VÒNG NHỊP NHẸ (KHÔNG DÙNG requestAnimationFrame THỪA)
  // ==========================================================================
  function startPeriodicLoop() {
    setInterval(() => {
      wrapGhostPreview();
      const state = getState();
      if (!state || !state.player) return;
      _liveState = state;
      const now = Date.now();
      if (now - _lastWeatherAt >= 950) {
        _lastWeatherAt = now;
        runSurvivalWeatherTick(state);
      }
      if (now - _lastTickAt >= 1200) {
        _lastTickAt = now;
        if (isInGameScreen()) {
          checkAndUpdateProgress(state);
          boostNightElites(state);
        }
      }
    }, 500);
  }

  function init() {
    injectStyles();
    installObserver();
    wrapGhostPreview();
    startPeriodicLoop();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  // API công khai
  KNG.ArkSurvivalV220 = {
    _installed: true,
    setState: (s) => { _liveState = s; },
    drawDeployable,
    drawNightLighting,
    openFieldChestModal,
    openFieldDeployMenu,
    dismantleBuild,
    openDossierModal,
    openAchievementsModal,
    getDossierCounts,
    checkAndUpdateProgress,
    vibrate,
    setHapticsEnabled,
    isHapticsEnabled: () => _hapticsEnabled
  };
})(typeof window !== 'undefined' ? window : globalThis);
