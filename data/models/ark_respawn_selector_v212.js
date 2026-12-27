// ============================================================================
// KỶ NGUYÊN HOANG DÃ — CHỌN ĐỊA ĐIỂM HỒI SINH & THỜI GIAN CHỜ (v2.1.2)
// File: data/models/ark_respawn_selector_v212.js
// Hỗ trợ: Chơi Đơn = 0s, Online = 0s / 5s / 10s do Chủ Thế Giới quyết định
// ============================================================================
(function initArkRespawnSelectorV212(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  if (KNG.ArkRespawnV212 && KNG.ArkRespawnV212._installed) {
    return;
  }

  const VERSION = '2.1.2';
  const ALLOWED_DELAYS = [0, 5, 10];

  let _active = false;
  let _ctx = null;
  let _options = [];
  let _selectedIdx = 0;
  let _countdown = 0;
  let _remoteRespawnDelaySec = 5;
  let _stylesInjected = false;
  let _modalObserver = null;
  let _isPatchingModal = false;
  let _origOverlayHtml = null;

  // ==========================================================================
  // 1. TIỆN ÍCH CƠ BẢN & QUY TẮC THẾ GIỚI
  // ==========================================================================
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeDelay(val, fallback) {
    const n = Number(val);
    return ALLOWED_DELAYS.indexOf(n) !== -1 ? n : fallback;
  }

  function isWorldOwner() {
    if (KNG.ArkWorldAdminV211 && typeof KNG.ArkWorldAdminV211.isWorldOwner === 'function') {
      return KNG.ArkWorldAdminV211.isWorldOwner();
    }
    const aw = KNG.ActiveWorld;
    if (!aw) return true;
    return aw.mode === 'single' || aw.mode === 'multi_host';
  }

  function isMultiHost() {
    return !!(KNG.ActiveWorld && KNG.ActiveWorld.mode === 'multi_host');
  }

  function getActiveUsername() {
    const aw = KNG.ActiveWorld;
    if (aw && aw.username) return aw.username;
    if (KNG.Auth && KNG.Auth.current && KNG.Auth.current.username) return KNG.Auth.current.username;
    return 'guest';
  }

  function getRespawnDelaySec() {
    if (KNG.getWorldSettings && KNG.getWorldSettings().instantRespawn === true) return 0;
    const aw = KNG.ActiveWorld;
    if (!aw) return 0;
    if (aw.settings && aw.settings.instantRespawn === true) return 0;
    if (aw.mode === 'single' || (aw.mode !== 'multi_host' && aw.mode !== 'multi_join')) return 0;
    if (aw.mode === 'multi_host') {
      if (KNG.WorldManagerV200 && typeof KNG.WorldManagerV200.getWorldRespawnDelay === 'function') {
        return normalizeDelay(KNG.WorldManagerV200.getWorldRespawnDelay(getActiveUsername(), aw.id), 5);
      }
      return normalizeDelay(aw.respawnDelaySec, 5);
    }
    return normalizeDelay(_remoteRespawnDelaySec, 5);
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

  function showToast(msg, kind) {
    if (!msg) return;
    if (_ctx && typeof _ctx.toast === 'function') {
      try { _ctx.toast(msg, kind); return; } catch (_) {}
    }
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
    }
  }

  function setRespawnDelaySec(sec) {
    const aw = KNG.ActiveWorld;
    if (!isWorldOwner()) {
      pushChat('⛔ Chỉ Chủ Thế Giới mới được thay đổi thời gian chờ hồi sinh!', 'sys');
      return false;
    }
    if (ALLOWED_DELAYS.indexOf(Number(sec)) === -1) {
      pushChat('ℹ️ Chỉ hỗ trợ các mức: /respawn 0, /respawn 5 hoặc /respawn 10.', 'sys');
      return false;
    }
    const val = Number(sec);
    if (aw && aw.id && KNG.WorldManagerV200 && typeof KNG.WorldManagerV200.setWorldRespawnDelay === 'function') {
      KNG.WorldManagerV200.setWorldRespawnDelay(getActiveUsername(), aw.id, val);
    } else if (aw) {
      aw.respawnDelaySec = val;
    }
    if (isMultiHost() && KNG.MP && typeof KNG.MP.sendWorldRulesSync === 'function') {
      KNG.MP.sendWorldRulesSync({ respawnDelaySec: val });
    }
    const msg = val === 0
      ? '⚡ Luật Thế Giới: Hồi sinh Tức thì (0s).'
      : `⏳ Luật Thế Giới: Thời gian chờ hồi sinh là ${val} giây.`;
    pushChat(msg, 'sys');
    showToast(msg, 'good');
    updateSettingsRulesButtons();
    return true;
  }

  function handleRespawnCommand(arg) {
    const s = String(arg || '').trim();
    if (!s) {
      pushChat(`ℹ️ Thời gian chờ hồi sinh hiện tại: ${getRespawnDelaySec()}s. Chủ Thế Giới dùng: /respawn 0 | 5 | 10.`, 'sys');
      return true;
    }
    const n = Number(s);
    if (!Number.isFinite(n) || ALLOWED_DELAYS.indexOf(n) === -1) {
      pushChat('ℹ️ Vui lòng chọn đúng mức thời gian: /respawn 0, /respawn 5 hoặc /respawn 10.', 'sys');
      return true;
    }
    setRespawnDelaySec(n);
    return true;
  }

  // ==========================================================================
  // 2. ĐỒNG BỘ PEERJS (world_rules_sync)
  // ==========================================================================
  function installMultiplayerRulesHooks() {
    const prevPeerConnected = KNG.onWorldAdminPeerConnected;
    if (!prevPeerConnected || !prevPeerConnected._v212Chained) {
      const chained = function v212PeerConnected(conn, state) {
        if (typeof prevPeerConnected === 'function') {
          try { prevPeerConnected(conn, state); } catch (_) {}
        }
        if (isMultiHost() && KNG.MP && typeof KNG.MP.sendWorldRulesSync === 'function') {
          KNG.MP.sendWorldRulesSync({ respawnDelaySec: getRespawnDelaySec() }, conn);
        }
      };
      chained._v212Chained = true;
      KNG.onWorldAdminPeerConnected = chained;
    }

    KNG.onWorldRulesSync = function v212WorldRulesSync(payload) {
      if (!payload || typeof payload !== 'object') return;
      if (payload.respawnDelaySec !== undefined) {
        _remoteRespawnDelaySec = normalizeDelay(payload.respawnDelaySec, 5);
        pushChat(`⚙️ Chủ Phòng đã đặt thời gian chờ hồi sinh: ${_remoteRespawnDelaySec === 0 ? 'Tức thì (0s)' : _remoteRespawnDelaySec + ' giây'}.`, 'sys');
      }
      if (KNG.ActiveWorld && (payload.rates || payload.settings)) {
        if (payload.rates && typeof payload.rates === 'object') KNG.ActiveWorld.rates = Object.assign({}, payload.rates);
        if (payload.settings && typeof payload.settings === 'object') KNG.ActiveWorld.settings = Object.assign({}, payload.settings);
        if (typeof KNG.onWorldConfigUpdated === 'function') {
          try { KNG.onWorldConfigUpdated(KNG.ActiveWorld); } catch (_) {}
        }
        pushChat('⚙️ Chủ Phòng đã cập nhật Thuộc Tính Thế Giới.', 'sys');
      }
    };
  }

  // ==========================================================================
  // 3. TÌM ĐIỂM HẠ CÁNH AN TOÀN & DANH SÁCH ĐỊA ĐIỂM HỒI SINH
  // ==========================================================================
  function resolveSafePoint(zone, tx, ty, collidesAtFn, baseR) {
    if (!zone) return { x: Math.round(tx || 1100), y: Math.round(ty || 1080) };
    const zw = zone.width || 5000;
    const zh = zone.height || 5000;
    const clampPt = (x, y) => ({
      x: Math.max(160, Math.min(zw - 160, Math.round(x))),
      y: Math.max(160, Math.min(zh - 160, Math.round(y)))
    });

    const checker = (x, y) => {
      if (typeof collidesAtFn !== 'function') return false;
      try {
        const res = collidesAtFn(zone, x, y, { radius: 16 });
        return !!(res && res.hit);
      } catch (_) {
        return false;
      }
    };

    const p1 = KNG.PatchPart1 || KNG.Part1;
    if (p1 && p1.TeleportSafeLanding && typeof p1.TeleportSafeLanding.findSafeLandingPoint === 'function') {
      try {
        const lp = p1.TeleportSafeLanding.findSafeLandingPoint(zone, tx, ty, baseR || 42, checker);
        if (lp && Number.isFinite(lp.x) && Number.isFinite(lp.y)) return clampPt(lp.x, lp.y);
      } catch (_) {}
    }

    const base = clampPt(tx, ty);
    if (!checker(base.x, base.y)) return base;
    for (let r = 60; r <= 320; r += 45) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const cand = clampPt(base.x + Math.cos(ang) * r, base.y + Math.sin(ang) * r);
        if (!checker(cand.x, cand.y)) return cand;
      }
    }
    return base;
  }

  function buildRespawnOptions(state, collidesAtFn) {
    const opts = [];
    const zones = KNG.ZONES || {};

    // 1. Doanh Trại Thợ Săn (luôn có sẵn)
    const campZone = zones.camp;
    const campSpawnX = (campZone && campZone.spawnX) || 1400;
    const campSpawnY = (campZone && campZone.spawnY) || 1465;
    opts.push({
      id: 'camp_home',
      icon: '⛺',
      label: 'Doanh Trại Thợ Săn',
      sub: `Điểm an toàn trung tâm (${campSpawnX}, ${campSpawnY})`,
      zoneId: 'camp',
      x: campSpawnX,
      y: campSpawnY,
      radius: 20
    });

    // 2. Giường Hồi Sinh đã đặt (nếu có)
    const bedSpawn = (state && state.bedSpawn && state.bedSpawn.zoneId) ? state.bedSpawn : null;
    const bedSpawnX = bedSpawn ? (Number(bedSpawn.x) || ((zones[bedSpawn.zoneId] && zones[bedSpawn.zoneId].spawnX) || 1100)) : 0;
    const bedSpawnY = bedSpawn ? (Number(bedSpawn.y) || ((zones[bedSpawn.zoneId] && zones[bedSpawn.zoneId].spawnY) || 1080)) : 0;
    if (bedSpawn) {
      const bz = zones[bedSpawn.zoneId];
      opts.push({
        id: 'bed_spawn',
        icon: '🛏️',
        label: 'Giường Hồi Sinh',
        sub: `${(bz && bz.name) || bedSpawn.zoneId} (${Math.round(bedSpawnX)}, ${Math.round(bedSpawnY)})`,
        zoneId: bedSpawn.zoneId,
        x: bedSpawnX,
        y: bedSpawnY,
        radius: 24
      });
    }

    // 2b. Quét toàn bộ Giường Dã Chiến đã đặt ở mọi khu vực (tránh trùng tọa độ với state.bedSpawn)
    const buildsMap = (state && state.builds && typeof state.builds === 'object') ? state.builds : {};
    const seenBeds = [];
    Object.keys(buildsMap).forEach(zid => {
      const list = Array.isArray(buildsMap[zid]) ? buildsMap[zid] : [];
      const bz = zones[zid];
      const zName = (bz && bz.name) || zid;
      list.forEach((b, idx) => {
        if (!b || b.type !== 'field_bed') return;
        const bx = Number(b.x) || ((bz && bz.spawnX) || 1100);
        const by = Number(b.y) || ((bz && bz.spawnY) || 1080);
        if (bedSpawn && bedSpawn.zoneId === zid && Math.hypot(bx - bedSpawnX, by - bedSpawnY) < 28) return;
        if (seenBeds.some(sb => sb.zoneId === zid && Math.hypot(bx - sb.x, by - sb.y) < 24)) return;
        seenBeds.push({ zoneId: zid, x: bx, y: by });
        opts.push({
          id: `field_bed_${zid}_${idx}`,
          icon: '🛏️',
          label: `Giường Dã Chiến — ${zName}`,
          sub: `${zName} (${Math.round(bx)}, ${Math.round(by)})`,
          zoneId: zid,
          x: bx,
          y: by,
          radius: 24
        });
      });
    });

    // 3. Các Trụ Tín Hiệu đã kích hoạt
    const wpMap = (state && state.activatedWaypoints) || {};
    Object.values(zones).forEach(z => {
      if (!z || z.id === 'camp') return;
      const wpSt = (z.structures || []).find(s => s && s.type === 'waypoint');
      if (wpSt && wpMap[wpSt.wpId]) {
        opts.push({
          id: 'wp_' + z.id,
          icon: '🗼',
          label: `Trụ Tín Hiệu — ${z.name}`,
          sub: 'Đã kích hoạt • Hạ cánh an toàn chống kẹt',
          zoneId: z.id,
          x: wpSt.x,
          y: wpSt.y + 104,
          radius: wpSt.r || 42
        });
      }
    });

    // 4. Rìa An Toàn Khu Hiện Tại (nếu không ở Doanh Trại)
    if (state && state.zoneId && state.zoneId !== 'camp' && state.player) {
      const cz = zones[state.zoneId];
      if (cz) {
        const edgeX = state.player.x < (cz.width || 5000) / 2 ? Math.max(220, state.player.x - 180) : Math.min((cz.width || 5000) - 220, state.player.x + 180);
        const edgeY = Math.max(220, Math.min((cz.height || 5000) - 220, state.player.y + 120));
        const safeEdge = resolveSafePoint(cz, edgeX, edgeY, collidesAtFn, 28);
        opts.push({
          id: 'cur_zone_edge',
          icon: '📍',
          label: `Rìa An Toàn — ${cz.name}`,
          sub: `Gần khu vực vừa ngã (${safeEdge.x}, ${safeEdge.y})`,
          zoneId: cz.id,
          x: safeEdge.x,
          y: safeEdge.y,
          radius: 24
        });
      }
    }

    return opts;
  }

  // ==========================================================================
  // 4. GIAO DIỆN CHỌN ĐIỂM HỒI SINH (#respawn-overlay)
  // ==========================================================================
  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = document.createElement('style');
    css.id = 'ark-respawn-selector-v212-css';
    css.textContent = `
      .v212-respawn-card {
        width: min(94vw, 500px);
        max-height: 88vh;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 14px;
        text-align: center;
      }
      .v212-respawn-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 46vh;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 2px;
        text-align: left;
      }
      .v212-respawn-opt {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 7px;
        border: 1.5px solid #35547a;
        background: rgba(16, 26, 44, 0.92);
        color: #eaf3ff;
        cursor: pointer;
        text-align: left;
        width: 100%;
      }
      .v212-respawn-opt.selected {
        border-color: #ffd35c;
        background: linear-gradient(180deg, rgba(44, 68, 98, 0.95), rgba(24, 42, 68, 0.95));
      }
      .v212-respawn-opt-icon {
        font-size: 20px;
        line-height: 1;
        flex-shrink: 0;
      }
      .v212-respawn-opt-title {
        font-size: 13px;
        font-weight: 800;
        color: #ffffff;
      }
      .v212-respawn-opt-sub {
        font-size: 10.5px;
        color: #a3c0e0;
        margin-top: 2px;
      }
      .v212-rules-group {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: flex-end;
      }
      .v212-rules-btn {
        font-size: 10.5px;
        padding: 4px 7px;
      }
    `;
    document.head.appendChild(css);
  }

  function updateConfirmButton() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('v212-respawn-go');
    if (!btn) return;
    const rem = Math.ceil(Math.max(0, _countdown));
    if (rem > 0) {
      btn.disabled = true;
      btn.classList.remove('gold');
      btn.textContent = `⏳ Chờ hồi sinh (${rem}s)...`;
    } else {
      btn.disabled = false;
      btn.classList.add('gold');
      btn.textContent = '⚡ Hồi Sinh Tại Đây';
    }
  }

  function renderSelectorUi() {
    if (typeof document === 'undefined') return;
    injectStyles();
    const ov = document.getElementById('respawn-overlay');
    if (!ov) return;
    if (_origOverlayHtml === null) {
      _origOverlayHtml = ov.innerHTML;
    }

    const optsHtml = _options.map((opt, idx) => `
      <button type="button" class="v212-respawn-opt ${idx === _selectedIdx ? 'selected' : ''}" data-v212-ropt="${idx}">
        <span class="v212-respawn-opt-icon">${opt.icon}</span>
        <span>
          <div class="v212-respawn-opt-title">${escHtml(opt.label)}</div>
          <div class="v212-respawn-opt-sub">${escHtml(opt.sub)}</div>
        </span>
      </button>
    `).join('');

    const keepInv = !(KNG.getWorldSettings && KNG.getWorldSettings().keepInvOnDeath === false);
    const keepNote = keepInv
      ? 'Chọn địa điểm hồi sinh — giữ nguyên 100% túi đồ &amp; trang bị!'
      : 'Chọn địa điểm hồi sinh — túi đồ đã rơi tại nơi ngã xuống (có cột sáng đánh dấu)!';
    ov.innerHTML = `
      <div class="respawn-card pixel-box v212-respawn-card">
        <div style="font-size:28px;line-height:1">💫</div>
        <h2 class="pixel-text" style="color:var(--red);margin:0;font-size:16px">BẠN ĐÃ GỤC NGÃ</h2>
        <p class="card-sub" style="margin:0">${keepNote}</p>
        <div class="v212-respawn-list">${optsHtml}</div>
        <button type="button" id="v212-respawn-go" class="pixel-btn big${_countdown <= 0 ? ' gold' : ''}"${_countdown > 0 ? ' disabled' : ''} style="width:100%">⚡ Hồi Sinh Tại Đây</button>
      </div>
    `;

    ov.querySelectorAll('[data-v212-ropt]').forEach(btn => {
      btn.onclick = () => {
        _selectedIdx = parseInt(btn.getAttribute('data-v212-ropt'), 10) || 0;
        ov.querySelectorAll('[data-v212-ropt]').forEach((el, i) => {
          el.classList.toggle('selected', i === _selectedIdx);
        });
      };
    });

    const goBtn = ov.querySelector('#v212-respawn-go');
    if (goBtn) {
      goBtn.onclick = confirmRespawn;
    }

    ov.classList.remove('hidden');
    updateConfirmButton();
  }

  function openDeathSelector(ctx) {
    if (!ctx || !ctx.state) return;
    _ctx = ctx;
    _active = true;
    _countdown = getRespawnDelaySec();
    _options = buildRespawnOptions(ctx.state, ctx.collidesAt);
    _selectedIdx = 0;

    // Giữ trạng thái bất tử tạm thời (quái không đánh tiếp vào người đang chọn điểm hồi sinh)
    ctx.state.respawnTimer = 999;

    renderSelectorUi();

    const pName = (ctx.state.player && ctx.state.player.name) || 'Thợ Săn';
    const delayNote = _countdown > 0 ? `chờ ${_countdown}s rồi chọn điểm hồi sinh` : 'chọn địa điểm hồi sinh ngay';
    const logFn = typeof ctx.logChat === 'function' ? ctx.logChat : pushChat;
    logFn(`[Sinh tồn] ${pName} gục ngã — ${delayNote} (giữ nguyên 100% đồ).`, 'sys');
  }

  function confirmRespawn() {
    if (!_active || !_ctx || !_ctx.state) return;
    if (_countdown > 0) return;

    const ctx = _ctx;
    const state = ctx.state;
    const campFallback = (KNG.ZONES && KNG.ZONES.camp) || { spawnX: 1400, spawnY: 1465 };
    const opt = _options[_selectedIdx] || _options[0] || { zoneId: 'camp', x: campFallback.spawnX || 1400, y: campFallback.spawnY || 1465, label: 'Doanh Trại Thợ Săn', radius: 20 };

    _active = false;
    state.respawnTimer = 0;

    const ov = typeof document !== 'undefined' ? document.getElementById('respawn-overlay') : null;
    if (ov) ov.classList.add('hidden');

    if (typeof ctx.cleansePlayerStatuses === 'function') {
      ctx.cleansePlayerStatuses({ refill: true, shield: 3.0 });
    }
    if (state.player) {
      state.player.hp = state.player.maxHp || state.player.hp || 100;
      state.player.sta = state.player.maxSta || state.player.sta || 100;
      state.player.food = Math.max(75, Number(state.player.food) || 75);
      state.player.respawnShield = Math.max(state.player.respawnShield || 0, 3.0);
    }

    state.tpPassThroughTimer = 1.6;
    const targetZone = (KNG.ZONES && KNG.ZONES[opt.zoneId]) || null;
    const safePt = resolveSafePoint(targetZone, opt.x, opt.y, ctx.collidesAt, opt.radius);
    if (typeof ctx.enterZone === 'function') {
      ctx.enterZone(opt.zoneId, safePt.x, safePt.y, { isRespawn: true });
    }

    showToast(`⚡ Đã hồi sinh tại ${opt.label}! Miễn nhiễm sát thương 3s.`, 'good');
  }

  function tick(dt, state) {
    if (!_active) return;
    if (state) state.respawnTimer = 999; // Chặn đếm ngược tự động, giữ bất tử khi chọn điểm
    if (_countdown > 0) {
      _countdown = Math.max(0, _countdown - Math.max(0, Number(dt) || 0));
      updateConfirmButton();
    }
  }

  // ==========================================================================
  // 5. MỤC "LUẬT THẾ GIỚI" TRONG CÀI ĐẶT (CHỈ HIỆN VỚI CHỦ THẾ GIỚI ONLINE)
  // ==========================================================================
  function updateSettingsRulesButtons() {
    if (typeof document === 'undefined') return;
    const cur = getRespawnDelaySec();
    document.querySelectorAll('[data-v212-rdelay]').forEach(btn => {
      const v = Number(btn.getAttribute('data-v212-rdelay'));
      btn.classList.toggle('gold', v === cur);
    });
  }

  function injectSettingsWorldRules() {
    if (typeof document === 'undefined' || _isPatchingModal) return;
    const ov = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-content');
    if (!ov || !body || ov.classList.contains('hidden')) return;
    if (!isMultiHost() || !isWorldOwner()) return;

    const isSettings = !!body.querySelector('.settings-tabs');
    if (!isSettings) return;
    if (body.querySelector('#v212-rules-row')) {
      updateSettingsRulesButtons();
      return;
    }

    const anchor = body.querySelector('#v200-switch-world-btn');
    const host = (anchor && anchor.parentNode) ? anchor.parentNode.parentNode : body;
    if (!host) return;

    _isPatchingModal = true;
    try {
      const cur = getRespawnDelaySec();
      const row = document.createElement('div');
      row.id = 'v212-rules-row';
      row.className = 'stat-row';
      row.style.marginTop = '8px';
      row.innerHTML = `
        <span>Luật Thế Giới — Chờ hồi sinh</span>
        <div class="v212-rules-group">
          <button type="button" class="pixel-btn v212-rules-btn ${cur === 0 ? 'gold' : ''}" data-v212-rdelay="0">Tức thì (0s)</button>
          <button type="button" class="pixel-btn v212-rules-btn ${cur === 5 ? 'gold' : ''}" data-v212-rdelay="5">5 giây</button>
          <button type="button" class="pixel-btn v212-rules-btn ${cur === 10 ? 'gold' : ''}" data-v212-rdelay="10">10 giây</button>
        </div>
      `;
      if (anchor && anchor.parentNode) {
        host.insertBefore(row, anchor.parentNode);
      } else {
        host.appendChild(row);
      }
      row.querySelectorAll('[data-v212-rdelay]').forEach(btn => {
        btn.onclick = () => {
          setRespawnDelaySec(Number(btn.getAttribute('data-v212-rdelay')));
        };
      });
    } finally {
      _isPatchingModal = false;
    }
  }

  function installModalObserver() {
    if (typeof document === 'undefined' || _modalObserver) return;
    const body = document.getElementById('modal-content');
    if (!body) return;
    _modalObserver = new MutationObserver(injectSettingsWorldRules);
    _modalObserver.observe(body, { childList: true });
  }

  function installAll() {
    injectStyles();
    installMultiplayerRulesHooks();
    installModalObserver();
    injectSettingsWorldRules();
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

  KNG.ArkRespawnV212 = {
    version: VERSION,
    _installed: true,
    isActive: () => _active,
    getRespawnDelaySec,
    setRespawnDelaySec,
    handleRespawnCommand,
    openDeathSelector,
    tick,
    confirmRespawn
  };
})(typeof window !== 'undefined' ? window : globalThis);
