// ============================================================================
// KỶ NGUYÊN HOANG DÃ — GÓI TIỆN ÍCH, HIỆU NĂNG & CHIỀU SÂU SINH TỒN (v2.1.0)
// File: data/models/ark_qol_perf_pack_v210.js
// Độc lập 100% (không sửa js/game.js), 0% ctx.shadowBlur, imageSmoothingEnabled = false
// ============================================================================
(function initArkQolPerfPackV210(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  if (KNG.ArkQolPerfV210 && KNG.ArkQolPerfV210._installed) {
    return;
  }

  const VERSION = '2.1.0';
  const GFX_STORAGE_KEY = 'knhd_gfx_quality_v210';
  const PINS_STORAGE_PREFIX = 'knhd_map_pins_v210_';
  const MAX_PINS = 3;
  const WORLD_EVENT_INTERVAL_MS = 12 * 60 * 1000; // 12 phút/lần

  const GFX_LABELS = {
    low: 'Thấp (Siêu Mượt)',
    med: 'Vừa',
    high: 'Cao (Đầy Đủ)'
  };

  const GFX_TO_ENGINE = {
    low: 'low',
    med: 'medium',
    high: 'high'
  };

  const DECORATIVE_VFX_SKIP = {
    'poof': true,
    'collect-burst': true,
    'wood-chips': true,
    'metal-sparks': true
  };

  const BASIC_VAULT_MATS = [
    'wood', 'stone', 'fiber', 'thatch', 'flint', 'hide',
    'iron_ore', 'iron_ingot', 'alloy', 'crystal', 'obsidian',
    'oil', 'sulfur', 'tech_scrap', 'chip', 'resin',
    'element_crystal', 'energy_core'
  ];

  const MUTATION_TRAITS = [
    { id: 'platinum', label: '✨ Bạch Kim', color: '#e6f6ff' },
    { id: 'inferno',  label: '🔥 Hỏa Ngục', color: '#ff9652' },
    { id: 'aether',   label: '⚡ Lõi Aether', color: '#6ff7ff' }
  ];

  const MUTATION_STATS = [
    { key: 'hp',     label: 'Máu' },
    { key: 'atk',    label: 'Sát Thương' },
    { key: 'weight', label: 'Cân Nặng' }
  ];

  // Trạng thái nội bộ nhẹ
  let _liveState = null;
  let _stylesInjected = false;
  let _modalObserver = null;
  let _isPatchingModal = false;
  let _petsBootstrapped = false;
  let _lastCompassUpdateMs = 0;
  let _lastMutCheckMs = 0;
  let _lastEventCheckMs = 0;
  let _nextWorldEventAt = Date.now() + WORLD_EVENT_INTERVAL_MS;
  let _vfxCounter = 0;
  let _gfxQuality = loadGfxQuality();

  // ==========================================================================
  // 1. TIỆN ÍCH CƠ BẢN
  // ==========================================================================
  function isCoarseTouch() {
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(pointer: coarse)').matches;
      }
    } catch (_) {}
    return false;
  }

  function safeGet(key) {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getItemName(id) {
    const it = KNG.ITEMS && KNG.ITEMS[id];
    return (it && it.name) ? it.name : id;
  }

  function showToast(msg, kind) {
    if (!msg) return;
    if (typeof root.toast === 'function') {
      try { root.toast(msg, kind); return; } catch (_) {}
    }
    if (typeof document === 'undefined') return;
    const box = document.getElementById('toast-container');
    if (box) {
      const el = document.createElement('div');
      el.className = 'toast ' + (kind || 'info');
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), 3200);
      return;
    }
    let host = document.getElementById('v210-toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v210-toast-host';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'v210-toast' + (kind === 'good' ? ' is-good' : kind === 'bad' ? ' is-bad' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  function pushChat(text, kind) {
    if (typeof document === 'undefined' || !text) return;
    const log = document.getElementById('chat-log');
    if (!log) return;
    const d = document.createElement('div');
    d.className = 'chat-line ' + (kind || 'sys');
    d.textContent = text;
    log.appendChild(d);
    while (log.children.length > 40) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
    const badge = document.getElementById('chat-badge');
    if (badge) badge.textContent = String(log.children.length);
  }

  function isActivelyPlaying() {
    if (!_liveState || !_liveState.player || _liveState.player.dead) return false;
    if (typeof document !== 'undefined') {
      const ts = document.getElementById('title-screen');
      if (ts && !ts.classList.contains('hidden')) return false;
      const wo = document.getElementById('v200-world-overlay');
      if (wo && !wo.classList.contains('hidden')) return false;
    }
    return true;
  }

  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = document.createElement('style');
    css.id = 'ark-qol-perf-v210-css';
    css.textContent = `
      .v210-gfx-group {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: flex-end;
      }
      .v210-gfx-btn {
        font-size: 10.5px;
        padding: 4px 7px;
      }
      .v210-pull-btn {
        background: linear-gradient(180deg, #1d6f8a, #124c61);
        border-color: #46e8ff;
        color: #ecfcff;
        font-size: 11px;
        font-weight: 700;
      }
      .v210-pull-btn:hover { filter: brightness(1.12); }
      #v210-pin-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 5px;
        margin: 6px auto 4px;
        max-width: 540px;
        font-size: 10.5px;
      }
      .v210-pin-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 6px;
        border-radius: 5px;
        background: rgba(18, 32, 50, 0.92);
        border: 1px solid rgba(255, 211, 92, 0.55);
        color: #ffe89e;
      }
      .v210-pin-del {
        border: none;
        background: transparent;
        color: #ff8c8c;
        font-weight: 900;
        cursor: pointer;
        padding: 0 2px;
        line-height: 1;
      }
      .v210-pin-act {
        font-size: 10.5px;
        padding: 3px 7px;
      }
      #v210-pin-compass {
        position: fixed;
        top: 62px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 410;
        pointer-events: none;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(10, 18, 30, 0.86);
        border: 1px solid rgba(255, 211, 92, 0.72);
        color: #ffe99c;
        font-size: 11px;
        font-weight: 800;
        white-space: nowrap;
      }
      #v210-pin-compass.hidden { display: none !important; }
      #v210-toast-host {
        position: fixed;
        top: 56px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 100003;
        display: flex;
        flex-direction: column;
        gap: 4px;
        pointer-events: none;
      }
      .v210-toast {
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 700;
        background: rgba(12, 20, 34, 0.96);
        border: 1px solid #3df4ff;
        color: #eef6ff;
        transition: opacity 0.2s ease;
      }
      .v210-toast.is-good { border-color: #5be068; color: #c7ffd0; }
      .v210-toast.is-bad { border-color: #ff6262; color: #ffd0d0; }
      .v210-toast.is-out { opacity: 0; }
    `;
    document.head.appendChild(css);
  }

  // ==========================================================================
  // 2. CHẾ ĐỘ ĐỒ HỌA (THẤP / VỪA / CAO) + TỐI ƯU HẠT & CỎ TRANG TRÍ
  // ==========================================================================
  function loadGfxQuality() {
    const saved = safeGet(GFX_STORAGE_KEY);
    if (saved === 'low' || saved === 'med' || saved === 'high') return saved;
    return isCoarseTouch() ? 'med' : 'high';
  }

  function applyGfxToState(state) {
    if (!state) return;
    if (!state.settings || typeof state.settings !== 'object') state.settings = {};
    const mapped = GFX_TO_ENGINE[_gfxQuality] || 'high';
    if (state.settings.quality !== mapped) {
      state.settings.quality = mapped;
    }
  }

  function setGfxQuality(level, notify) {
    if (level !== 'low' && level !== 'med' && level !== 'high') return;
    _gfxQuality = level;
    safeSet(GFX_STORAGE_KEY, level);
    applyGfxToState(_liveState);
    updateGfxButtonsDom();
    if (notify !== false) {
      showToast(`🖥 Đã chuyển chế độ đồ họa: ${GFX_LABELS[level]}`, 'good');
    }
  }

  function updateGfxButtonsDom() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-v210-gfx]').forEach(btn => {
      const q = btn.getAttribute('data-v210-gfx');
      btn.classList.toggle('gold', q === _gfxQuality);
    });
  }

  function shouldSkipGroundDeco(deco) {
    if (_gfxQuality === 'high' || !deco) return false;
    const h = Math.abs(Math.round((deco.x || 0) * 7 + (deco.y || 0) * 13)) | 0;
    if (_gfxQuality === 'low') return (h & 3) !== 0; // Bỏ qua 75%
    return (h & 1) === 1; // Vừa: bỏ qua 50%
  }

  function installDecoAndVfxHooks() {
    if (KNG.EnvFlora && typeof KNG.EnvFlora.drawGroundDeco === 'function' && !KNG.EnvFlora._v210DecoWrapped) {
      const origFloraDeco = KNG.EnvFlora.drawGroundDeco;
      KNG.EnvFlora.drawGroundDeco = function v210DrawGroundDeco(ctx, deco, t, zoneId) {
        if (shouldSkipGroundDeco(deco)) return false;
        return origFloraDeco.apply(this, arguments);
      };
      KNG.EnvFlora._v210DecoWrapped = true;
    }

    if (KNG.Render && typeof KNG.Render.drawGroundDeco === 'function' && !KNG.Render._v210DecoWrapped) {
      const origRenderDeco = KNG.Render.drawGroundDeco;
      KNG.Render.drawGroundDeco = function v210RenderDrawGroundDeco(ctx, deco, t, zoneId) {
        if (shouldSkipGroundDeco(deco)) return false;
        return origRenderDeco.apply(this, arguments);
      };
      KNG.Render._v210DecoWrapped = true;
    }

    if (KNG.PixelFxVFX && typeof KNG.PixelFxVFX.spawn === 'function' && !KNG.PixelFxVFX._v210VfxWrapped) {
      const origSpawn = KNG.PixelFxVFX.spawn;
      KNG.PixelFxVFX.spawn = function v210ThrottledSpawn(kind) {
        if (_gfxQuality !== 'high' && DECORATIVE_VFX_SKIP[kind]) {
          _vfxCounter++;
          if (_gfxQuality === 'low') return null;
          if (_gfxQuality === 'med' && (_vfxCounter & 1) === 1) return null;
        }
        return origSpawn.apply(this, arguments);
      };
      KNG.PixelFxVFX._v210VfxWrapped = true;
    }
  }

  function injectSettingsGfxRow(body) {
    if (!body) return;
    if (body.querySelector('#v210-gfx-row')) {
      updateGfxButtonsDom();
      return;
    }
    const anchor = body.querySelector('#sq') || body.querySelector('#sf');
    if (!anchor) return;
    const anchorRow = anchor.closest ? anchor.closest('.stat-row') : null;
    if (!anchorRow || !anchorRow.parentNode) return;

    const row = document.createElement('div');
    row.id = 'v210-gfx-row';
    row.className = 'stat-row';
    row.innerHTML = `
      <span>Chế độ đồ họa</span>
      <div class="v210-gfx-group">
        <button type="button" class="pixel-btn v210-gfx-btn ${_gfxQuality === 'low' ? 'gold' : ''}" data-v210-gfx="low">Thấp (Siêu Mượt)</button>
        <button type="button" class="pixel-btn v210-gfx-btn ${_gfxQuality === 'med' ? 'gold' : ''}" data-v210-gfx="med">Vừa</button>
        <button type="button" class="pixel-btn v210-gfx-btn ${_gfxQuality === 'high' ? 'gold' : ''}" data-v210-gfx="high">Cao (Đầy Đủ)</button>
      </div>
    `;
    anchorRow.parentNode.insertBefore(row, anchorRow.nextSibling);

    row.querySelectorAll('[data-v210-gfx]').forEach(btn => {
      btn.onclick = () => {
        setGfxQuality(btn.getAttribute('data-v210-gfx'), true);
      };
    });
  }

  // ==========================================================================
  // 3. HÚT NGUYÊN LIỆU TỪ RƯƠNG (TRONG BÀN CHẾ TẠO / LÒ RÈN TẠI DOANH TRẠI)
  // ==========================================================================
  function pullMissingMaterialsFromVault(state, recipeIdx) {
    const s = state || _liveState;
    if (!s || s.zoneId !== 'camp') {
      showToast('Chỉ dùng được khi đang ở Doanh Trại.', 'info');
      return { ok: false, movedTotal: 0 };
    }
    const vault = s.vaultStorage;
    if (!vault || typeof vault !== 'object') {
      showToast('Rương Tổng hiện đang trống.', 'info');
      return { ok: false, movedTotal: 0 };
    }
    if (!s.inv || typeof s.inv !== 'object') s.inv = {};
    if (!s.stationInv || typeof s.stationInv !== 'object') s.stationInv = {};
    if (!s.stationInv.workbench || typeof s.stationInv.workbench !== 'object') s.stationInv.workbench = {};
    const stInv = s.stationInv.workbench;

    const movedList = [];
    let movedTotal = 0;

    const moveExact = (matId, wantQty) => {
      const avail = Math.max(0, Math.floor(Number(vault[matId]) || 0));
      const take = Math.min(Math.max(0, Math.floor(wantQty)), avail);
      if (take <= 0) return 0;
      const nextVault = avail - take;
      if (nextVault <= 0) delete vault[matId];
      else vault[matId] = nextVault;
      stInv[matId] = Math.max(0, Math.floor(Number(stInv[matId]) || 0)) + take;
      movedTotal += take;
      movedList.push(`${getItemName(matId)} x${take}`);
      return take;
    };

    const recipes = Array.isArray(KNG.RECIPES) ? KNG.RECIPES : [];
    const hasValidRecipe = typeof recipeIdx === 'number' && Number.isFinite(recipeIdx) && recipeIdx >= 0 && recipes[recipeIdx];

    if (hasValidRecipe) {
      const cost = recipes[recipeIdx].cost || {};
      let missingCount = 0;
      Object.keys(cost).forEach(k => {
        const req = Math.ceil(Number(cost[k]) || 0);
        const have = Math.floor(Number(s.inv[k]) || 0) + Math.floor(Number(stInv[k]) || 0);
        const missing = Math.max(0, req - have);
        if (missing > 0) {
          missingCount++;
          moveExact(k, missing);
        }
      });
      if (missingCount === 0) {
        showToast('✅ Đã đủ nguyên liệu cho công thức này.', 'good');
        return { ok: true, movedTotal: 0 };
      }
      if (movedTotal === 0) {
        showToast('⚠️ Rương Tổng không có nguyên liệu còn thiếu.', 'info');
        return { ok: false, movedTotal: 0 };
      }
    } else {
      for (let i = 0; i < BASIC_VAULT_MATS.length; i++) {
        moveExact(BASIC_VAULT_MATS[i], 20);
      }
      if (movedTotal === 0) {
        showToast('⚠️ Không tìm thấy nguyên liệu cơ bản trong Rương Tổng.', 'info');
        return { ok: false, movedTotal: 0 };
      }
    }

    const preview = movedList.slice(0, 4).join(', ') + (movedList.length > 4 ? ` (+${movedList.length - 4} loại)` : '');
    showToast(`🧲 Đã hút ${movedTotal} nguyên liệu từ Rương: ${preview}`, 'good');
    refreshCraftModal();
    return { ok: true, movedTotal, movedList };
  }

  function refreshCraftModal() {
    if (typeof document === 'undefined') return;
    const body = document.getElementById('modal-content');
    if (!body) return;
    const activeTab = body.querySelector('.ark-pane-tab.active');
    if (activeTab && typeof activeTab.click === 'function') {
      try { activeTab.click(); } catch (_) {}
    }
  }

  function readSelectedRecipeIdx(body) {
    if (!body) return -1;
    const crBtn = body.querySelector('.ark-bp-detail [data-cr-go]');
    if (!crBtn) return -1;
    const raw = String(crBtn.getAttribute('data-cr-go') || '');
    const prefix = raw.split(':')[0];
    const idx = parseInt(prefix, 10);
    return Number.isFinite(idx) && idx >= 0 ? idx : -1;
  }

  function injectCraftPullButtons(body) {
    if (!body || !_liveState || _liveState.zoneId !== 'camp') return;
    const isCraftModal = !!(body.querySelector('#st-dep-mats') || body.querySelector('.ark-bp-detail'));
    if (!isCraftModal) return;

    const bpBtns = body.querySelector('.ark-bp-detail .bp-btns');
    if (bpBtns && !bpBtns.querySelector('#v210-pull-recipe-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v210-pull-recipe-btn';
      btn.className = 'pixel-btn v210-pull-btn';
      btn.textContent = '🧲 Hút Từ Rương';
      btn.title = 'Hút đúng phần nguyên liệu còn thiếu từ Rương Tổng vào kho trạm';
      btn.onclick = () => pullMissingMaterialsFromVault(_liveState, readSelectedRecipeIdx(body));
      bpBtns.appendChild(btn);
    }

    const depBtn = body.querySelector('#st-dep-mats');
    if (depBtn && depBtn.parentNode && !depBtn.parentNode.querySelector('#v210-pull-general-btn')) {
      const btn2 = document.createElement('button');
      btn2.type = 'button';
      btn2.id = 'v210-pull-general-btn';
      btn2.className = 'pixel-btn v210-pull-btn';
      btn2.textContent = '🧲 Hút Từ Rương';
      btn2.title = 'Hút nguyên liệu còn thiếu từ Rương Tổng vào kho trạm';
      btn2.onclick = () => {
        const idx = readSelectedRecipeIdx(body);
        pullMissingMaterialsFromVault(_liveState, idx >= 0 ? idx : -1);
      };
      depBtn.parentNode.insertBefore(btn2, depBtn.nextSibling);
    }
  }

  // ==========================================================================
  // 4. CẮM GHIM CHỈ ĐƯỜNG TRÊN BẢN ĐỒ THẾ GIỚI + LA BÀN MÉP MÀN HÌNH
  // ==========================================================================
  function getPinsStorageKey() {
    const wid = (KNG.ActiveWorld && KNG.ActiveWorld.id) ? String(KNG.ActiveWorld.id) : 'default';
    return PINS_STORAGE_PREFIX + wid;
  }

  function loadMapPins() {
    try {
      const raw = safeGet(getPinsStorageKey());
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(p => p && p.zoneId && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)))
        .slice(0, MAX_PINS);
    } catch (_) {
      return [];
    }
  }

  function saveMapPins(pins) {
    const clean = (Array.isArray(pins) ? pins : []).slice(0, MAX_PINS);
    safeSet(getPinsStorageKey(), JSON.stringify(clean));
    return clean;
  }

  function addMapPin(pin) {
    const pins = loadMapPins();
    if (pins.length >= MAX_PINS) {
      showToast(`Đã đạt tối đa ${MAX_PINS} ghim. Hãy xóa bớt ghim cũ trước khi cắm mới.`, 'info');
      return pins;
    }
    pins.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      zoneId: pin.zoneId,
      zoneName: pin.zoneName || pin.zoneId,
      x: Math.round(Number(pin.x) || 0),
      y: Math.round(Number(pin.y) || 0)
    });
    const saved = saveMapPins(pins);
    showToast(`📍 Đã cắm ghim #${saved.length} tại ${pin.zoneName || pin.zoneId}!`, 'good');
    updateCompassHud(_liveState);
    return saved;
  }

  function removeMapPin(index) {
    const pins = loadMapPins();
    if (index < 0 || index >= pins.length) return pins;
    pins.splice(index, 1);
    const saved = saveMapPins(pins);
    updateCompassHud(_liveState);
    return saved;
  }

  function clearMapPins() {
    saveMapPins([]);
    showToast('Đã xóa toàn bộ ghim trên bản đồ.', 'info');
    updateCompassHud(_liveState);
  }

  function renderPinBar(canvas, state) {
    if (typeof document === 'undefined' || !canvas || !canvas.parentNode) return;
    let bar = canvas.parentNode.querySelector('#v210-pin-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'v210-pin-bar';
      canvas.insertAdjacentElement('afterend', bar);
    }
    const pins = loadMapPins();
    const chipsHtml = pins.map((p, idx) =>
      `<span class="v210-pin-chip">📍 #${idx + 1} ${escHtml(p.zoneName)} (${Math.round(p.x)},${Math.round(p.y)}) <button type="button" class="v210-pin-del" data-v210-pindel="${idx}" title="Xóa ghim">✕</button></span>`
    ).join('');

    bar.innerHTML = `
      ${chipsHtml || '<span style="color:#9cb8d9">Chạm lên bản đồ để cắm tối đa 3 ghim đánh dấu</span>'}
      <button type="button" class="pixel-btn cyan v210-pin-act" id="v210-pin-here">📍 Ghim Vị Trí Này</button>
      ${pins.length ? '<button type="button" class="pixel-btn danger v210-pin-act" id="v210-pin-clear">✕ Xóa Ghim</button>' : ''}
    `;

    bar.querySelectorAll('[data-v210-pindel]').forEach(btn => {
      btn.onclick = () => {
        removeMapPin(parseInt(btn.getAttribute('data-v210-pindel'), 10));
        if (KNG.Render && typeof KNG.Render.renderWorldMap === 'function') {
          KNG.Render.renderWorldMap(canvas, state || _liveState);
        }
      };
    });

    const btnHere = bar.querySelector('#v210-pin-here');
    if (btnHere) {
      btnHere.onclick = () => {
        const s = state || _liveState;
        if (!s || !s.player || !s.zoneId) return;
        const z = KNG.ZONES && KNG.ZONES[s.zoneId];
        addMapPin({
          zoneId: s.zoneId,
          zoneName: (z && z.name) || s.zoneId,
          x: s.player.x,
          y: s.player.y
        });
        if (KNG.Render && typeof KNG.Render.renderWorldMap === 'function') {
          KNG.Render.renderWorldMap(canvas, s);
        }
      };
    }

    const btnClear = bar.querySelector('#v210-pin-clear');
    if (btnClear) {
      btnClear.onclick = () => {
        clearMapPins();
        if (KNG.Render && typeof KNG.Render.renderWorldMap === 'function') {
          KNG.Render.renderWorldMap(canvas, state || _liveState);
        }
      };
    }
  }

  function bindWorldMapCanvasClick(canvas, state) {
    if (!canvas || canvas._v210PinBound) return;
    canvas._v210PinBound = true;
    canvas.style.cursor = 'crosshair';
    canvas.addEventListener('click', (ev) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
      const zones = Object.values(KNG.ZONES || {}).filter(z => z && z.mapPos);
      if (!zones.length) return;

      let bestZone = zones[0];
      let bestDist = Infinity;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        const d = Math.hypot(nx - z.mapPos.x, ny - z.mapPos.y);
        if (d < bestDist) {
          bestDist = d;
          bestZone = z;
        }
      }

      const zw = bestZone.width || 5000;
      const zh = bestZone.height || 5000;
      // Ánh xạ lệch nhẹ quanh trung tâm khu vực dựa theo vị trí chạm so với tâm nút
      const offX = (nx - bestZone.mapPos.x) / 0.14;
      const offY = (ny - bestZone.mapPos.y) / 0.14;
      const rawWx = zw * (0.5 + Math.max(-0.45, Math.min(0.45, offX * 0.45)));
      const rawWy = zh * (0.5 + Math.max(-0.45, Math.min(0.45, offY * 0.45)));
      const wx = Math.max(160, Math.min(zw - 160, Math.round(rawWx)));
      const wy = Math.max(160, Math.min(zh - 160, Math.round(rawWy)));

      addMapPin({
        zoneId: bestZone.id,
        zoneName: bestZone.name || bestZone.id,
        x: wx,
        y: wy
      });
      if (KNG.Render && typeof KNG.Render.renderWorldMap === 'function') {
        KNG.Render.renderWorldMap(canvas, state || _liveState);
      }
    });
  }

  function installWorldMapHook() {
    if (!KNG.Render || typeof KNG.Render.renderWorldMap !== 'function' || KNG.Render._v210MapWrapped) {
      return;
    }
    const origMap = KNG.Render.renderWorldMap;
    KNG.Render.renderWorldMap = function v210RenderWorldMap(canvas, state) {
      const res = origMap.apply(this, arguments);
      if (!canvas) return res;
      if (state) _liveState = state;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const w = canvas.width;
        const h = canvas.height;
        const pins = loadMapPins();
        for (let i = 0; i < pins.length; i++) {
          const pin = pins[i];
          const z = KNG.ZONES && KNG.ZONES[pin.zoneId];
          if (!z || !z.mapPos) continue;
          const zw = z.width || 5000;
          const zh = z.height || 5000;
          const px = Math.round(z.mapPos.x * w + ((pin.x / zw) - 0.5) * 26);
          const py = Math.round(z.mapPos.y * h + ((pin.y / zh) - 0.5) * 22);

          // Đinh ghim pixel sắc nét (0% shadowBlur)
          ctx.fillStyle = '#090f18';
          ctx.fillRect(px - 2, py - 2, 4, 8);
          ctx.fillRect(px - 6, py - 12, 12, 11);
          ctx.fillStyle = '#ffd35c';
          ctx.fillRect(px - 5, py - 11, 10, 9);
          ctx.fillStyle = '#182436';
          ctx.font = 'bold 8px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(i + 1), px, py - 6);
        }
        ctx.restore();
      }
      bindWorldMapCanvasClick(canvas, state || _liveState);
      renderPinBar(canvas, state || _liveState);
      return res;
    };
    KNG.Render._v210MapWrapped = true;
  }

  function ensureCompassEl() {
    if (typeof document === 'undefined') return null;
    let el = document.getElementById('v210-pin-compass');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v210-pin-compass';
      el.className = 'hidden';
      document.body.appendChild(el);
    }
    return el;
  }

  function getArrow8(dx, dy) {
    const ang = Math.atan2(dy, dx);
    const dirs = ['➡', '↘', '⬇', '↙', '⬅', '↖', '⬆', '↗'];
    const idx = Math.round(ang / (Math.PI / 4));
    return dirs[((idx % 8) + 8) % 8];
  }

  function updateCompassHud(state) {
    const el = ensureCompassEl();
    if (!el) return;
    if (!state || !state.player || !isActivelyPlaying()) {
      el.classList.add('hidden');
      return;
    }
    const pins = loadMapPins();
    let bestPin = null;
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      if (p.zoneId !== state.zoneId) continue;
      const d = Math.hypot(p.x - state.player.x, p.y - state.player.y);
      if (d < bestDist) {
        bestDist = d;
        bestPin = p;
        bestIdx = i;
      }
    }
    if (!bestPin) {
      el.classList.add('hidden');
      return;
    }
    const distM = Math.max(0, Math.round(bestDist / 10));
    const arrow = distM <= 3 ? '🎯' : getArrow8(bestPin.x - state.player.x, bestPin.y - state.player.y);
    const nextTxt = `📍 Ghim #${bestIdx + 1} ${arrow} ${distM}m`;
    if (el.textContent !== nextTxt) el.textContent = nextTxt;
    el.classList.remove('hidden');
  }

  // ==========================================================================
  // 5. ĐỘT BIẾN ẤP TRỨNG & SỰ KIỆN THẾ GIỚI ĐỊNH KỲ (12 PHÚT/LẦN)
  // ==========================================================================
  function getBioMutationChancePct(state) {
    const lv = (state && state.campLevels && Number(state.campLevels.bio_hatchery)) || 1;
    const clampedLv = Math.max(1, Math.min(10, Math.floor(lv)));
    if (KNG.CampBalanceV199 && typeof KNG.CampBalanceV199.getBuildingStats === 'function') {
      try {
        const st = KNG.CampBalanceV199.getBuildingStats('bio_hatchery', clampedLv);
        if (st && typeof st.mutationChancePct === 'number') return st.mutationChancePct;
      } catch (_) {}
    }
    return Math.round((2 + ((clampedLv - 1) / 9) * 13) * 10) / 10;
  }

  function applyEggMutation(pet) {
    const trait = MUTATION_TRAITS[Math.floor(Math.random() * MUTATION_TRAITS.length)];
    const stat = MUTATION_STATS[Math.floor(Math.random() * MUTATION_STATS.length)];

    if (stat.key === 'hp') {
      const addHp = Math.max(20, Math.round((pet.maxHp || 100) * 0.08));
      pet.maxHp = (pet.maxHp || 100) + addHp;
      pet.hp = Math.min(pet.maxHp, (pet.hp || pet.maxHp) + addHp);
      if (pet._arkAdultBase && typeof pet._arkAdultBase.maxHp === 'number') {
        pet._arkAdultBase.maxHp += addHp;
      }
    } else if (stat.key === 'atk') {
      pet.atk = (pet.atk || 10) + 4;
      if (pet._arkAdultBase && typeof pet._arkAdultBase.atk === 'number') {
        pet._arkAdultBase.atk += 4;
      }
    } else {
      pet.maxWeight = (pet.maxWeight || 150) + 20;
      if (pet._arkAdultBase && typeof pet._arkAdultBase.maxWeight === 'number') {
        pet._arkAdultBase.maxWeight += 20;
      }
    }

    const tag = `[${trait.label}]`;
    const baseName = String(pet.name || 'Thú Mới Nở');
    if (baseName.indexOf(trait.label) === -1) {
      pet.name = `${tag} ${baseName}`;
    }
    pet.mutated = true;
    pet.mutationLabel = trait.label;
    pet.mutationStat = stat.label;

    const msg = `🧬 Chúc mừng! ${pet.name} nở ra có đột biến ${trait.label} (+2 điểm ${stat.label})!`;
    showToast(msg, 'good');
    pushChat(msg, 'sys');
  }

  function checkNewlyHatchedMutations(state) {
    if (KNG.ArkStatMutationV222) return;
    if (!state || !Array.isArray(state.pets)) return;
    if (!_petsBootstrapped) {
      for (let i = 0; i < state.pets.length; i++) {
        if (state.pets[i]) state.pets[i]._v210MutChecked = true;
      }
      _petsBootstrapped = true;
      return;
    }

    const chancePct = getBioMutationChancePct(state);
    for (let i = 0; i < state.pets.length; i++) {
      const pet = state.pets[i];
      if (!pet || pet._v210MutChecked) continue;
      if (!pet.hatched) {
        pet._v210MutChecked = true;
        continue;
      }
      pet._v210MutChecked = true;
      if (pet.mutationLabel) continue;
      if (pet.mutated || (Math.random() * 100 < chancePct)) {
        applyEggMutation(pet);
      }
    }
  }

  function triggerWorldEvent(state) {
    const zones = Object.values(KNG.ZONES || {}).filter(z => z && z.id !== 'camp' && !z.isCave);
    if (!zones.length) return null;
    const z = zones[Math.floor(Math.random() * zones.length)];
    const zw = z.width || 5000;
    const zh = z.height || 5000;
    const ex = Math.round(600 + Math.random() * Math.max(400, zw - 1200));
    const ey = Math.round(600 + Math.random() * Math.max(400, zh - 1200));
    const isMeteor = Math.random() < 0.5;

    let msg = '';
    if (isMeteor) {
      msg = `☄️ Mưa Thiên Thạch Aether vừa rơi xuống ${z.name} tại tọa độ (${ex}, ${ey})! Dùng Tháp Radar hoặc Trạm Dịch Chuyển để săn thưởng.`;
      if (state && state.zoneId === z.id) {
        if (!Array.isArray(state.droppedItems)) state.droppedItems = [];
        state.droppedItems.push(
          { id: 'element_crystal', qty: 1, x: ex - 18, y: ey, ttl: 180 },
          { id: 'crystal', qty: 2, x: ex + 18, y: ey + 10, ttl: 180 }
        );
      }
    } else {
      const pool = Array.isArray(z.creatures) && z.creatures.length ? z.creatures : [];
      const cid = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
      const sp = (cid && KNG.CREATURE_MAP && KNG.CREATURE_MAP[cid]) ? KNG.CREATURE_MAP[cid] : null;
      const spName = sp ? sp.name : 'Sinh Vật Quý Hiếm';
      msg = `👑 Thú Tinh Anh Di Cư: ${spName} xuất hiện tại ${z.name} tọa độ (${ex}, ${ey})! Mau lên đường săn thưởng.`;
    }

    pushChat(msg, 'sys');
    showToast(msg, 'info');
    return { type: isMeteor ? 'meteor' : 'elite_migration', zoneId: z.id, zoneName: z.name, x: ex, y: ey, msg };
  }

  // ==========================================================================
  // 6. HOOK KNG.Render.render & MutationObserver
  // ==========================================================================
  function installRenderHook() {
    if (!KNG.Render || typeof KNG.Render.render !== 'function' || KNG.Render._v210RenderWrapped) {
      return;
    }
    const origRender = KNG.Render.render;
    KNG.Render.render = function v210RenderWrapper(ctx, state, vw, vh) {
      if (state) {
        _liveState = state;
        applyGfxToState(state);

        // Giới hạn bớt hạt phụ trên mức Thấp / Vừa để mượt 60 FPS & mát máy
        if (_gfxQuality !== 'high' && Array.isArray(state.particles)) {
          const cap = _gfxQuality === 'low' ? 18 : 45;
          if (state.particles.length > cap) {
            state.particles.splice(0, state.particles.length - cap);
          }
        }
      }

      const out = origRender.apply(this, arguments);

      const now = Date.now();
      if (now - _lastCompassUpdateMs >= 120) {
        _lastCompassUpdateMs = now;
        updateCompassHud(state);
      }
      if (now - _lastMutCheckMs >= 500) {
        _lastMutCheckMs = now;
        if (state) checkNewlyHatchedMutations(state);
      }
      if (now - _lastEventCheckMs >= 5000) {
        _lastEventCheckMs = now;
        if (isActivelyPlaying() && now >= _nextWorldEventAt) {
          _nextWorldEventAt = now + WORLD_EVENT_INTERVAL_MS;
          triggerWorldEvent(state);
        }
      }
      return out;
    };
    KNG.Render._v210RenderWrapped = true;
  }

  function enhanceOpenModal() {
    if (typeof document === 'undefined' || _isPatchingModal) return;
    const ov = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-content');
    if (!ov || !body || ov.classList.contains('hidden')) return;
    _isPatchingModal = true;
    try {
      injectSettingsGfxRow(body);
      injectCraftPullButtons(body);
    } finally {
      _isPatchingModal = false;
    }
  }

  function installModalObserver() {
    if (typeof document === 'undefined' || _modalObserver) return;
    const body = document.getElementById('modal-content');
    if (!body) return;
    _modalObserver = new MutationObserver(enhanceOpenModal);
    _modalObserver.observe(body, { childList: true });
  }

  function installAll() {
    injectStyles();
    installDecoAndVfxHooks();
    installRenderHook();
    installWorldMapHook();
    installModalObserver();
    enhanceOpenModal();
  }

  function boot() {
    installAll();
    if (typeof setInterval === 'function') {
      let tries = 0;
      const iv = setInterval(() => {
        tries++;
        installAll();
        if (tries >= 6) clearInterval(iv);
      }, 400);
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

  KNG.ArkQolPerfV210 = {
    version: VERSION,
    _installed: true,
    getGfxQuality: () => _gfxQuality,
    setGfxQuality,
    pullMissingMaterialsFromVault,
    loadMapPins,
    addMapPin,
    removeMapPin,
    clearMapPins,
    triggerWorldEvent
  };
})(typeof window !== 'undefined' ? window : globalThis);
