// ============================================================================
// KỶ NGUYÊN HOANG DÃ — PHÂN QUYỀN ADMIN THEO CHỦ THẾ GIỚI & LỆNH CHAT (v2.1.1)
// File: data/models/ark_world_admin_v211.js
// Độc lập 100% (không sửa js/game.js), mặc định TẮT quyền Admin khi vào thế giới
// ============================================================================
(function initArkWorldAdminV211(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  if (KNG.ArkWorldAdminV211 && KNG.ArkWorldAdminV211._installed) {
    return;
  }

  const VERSION = '2.1.1';
  let _liveState = null;
  let _initializedDefaultOff = false;
  let _remoteOwnerName = 'Chủ Phòng';
  let _remoteAdmins = [];
  let _lastSendStamp = 0;

  // ==========================================================================
  // 1. TIỆN ÍCH CƠ BẢN & CẬP NHẬT GIAO DIỆN QUYỀN ADMIN
  // ==========================================================================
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

  function closeAdminModalIfOpen() {
    if (typeof document === 'undefined') return;
    const ov = document.getElementById('modal-overlay');
    const titleEl = document.getElementById('modal-title');
    if (!ov || ov.classList.contains('hidden') || !titleEl) return;
    const txt = String(titleEl.textContent || '');
    if (txt.indexOf('Quản Trị') !== -1 || txt.indexOf('GM') !== -1 || txt.indexOf('Admin') !== -1) {
      const closeBtn = document.getElementById('modal-close');
      if (closeBtn && typeof closeBtn.click === 'function') {
        closeBtn.click();
      } else {
        ov.classList.add('hidden');
      }
    }
  }

  function setAdminUiVisible(enabled) {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('btn-gm-hud');
    const badge = document.getElementById('hud-gm-badge');
    if (btn) btn.classList.toggle('hidden', !enabled);
    if (badge) badge.classList.toggle('hidden', !enabled);
  }

  function applyAdminState(state, enabled) {
    const s = state || _liveState;
    const flag = !!enabled;
    if (s) {
      s.isAdmin = flag;
      s.isGM = flag;
      if (s.player) s.player.isAdmin = flag;
    }
    setAdminUiVisible(flag);
  }

  // ==========================================================================
  // 2. QUY TẮC PHÂN QUYỀN THEO THẾ GIỚI
  // ==========================================================================
  function isWorldOwner() {
    const aw = KNG.ActiveWorld;
    if (!aw) return true;
    return aw.mode === 'single' || aw.mode === 'multi_host';
  }

  function getActiveUsername() {
    const aw = KNG.ActiveWorld;
    if (aw && aw.username) return aw.username;
    if (KNG.Auth && KNG.Auth.current && KNG.Auth.current.username) return KNG.Auth.current.username;
    return 'guest';
  }

  function getOwnerName() {
    if (isWorldOwner()) {
      if (_liveState && _liveState.player && _liveState.player.name) return _liveState.player.name;
      return getActiveUsername();
    }
    return _remoteOwnerName || 'Chủ Phòng';
  }

  function getWorldAdmins() {
    if (isWorldOwner()) {
      const aw = KNG.ActiveWorld;
      if (aw && aw.id && KNG.WorldManagerV200 && typeof KNG.WorldManagerV200.getWorldAdmins === 'function') {
        return KNG.WorldManagerV200.getWorldAdmins(getActiveUsername(), aw.id);
      }
      return (aw && Array.isArray(aw.worldAdmins)) ? aw.worldAdmins.slice() : [];
    }
    return _remoteAdmins.slice();
  }

  function saveWorldAdmins(nextList) {
    const aw = KNG.ActiveWorld;
    if (aw && aw.id && KNG.WorldManagerV200 && typeof KNG.WorldManagerV200.setWorldAdmins === 'function') {
      return KNG.WorldManagerV200.setWorldAdmins(getActiveUsername(), aw.id, nextList);
    }
    if (aw) aw.worldAdmins = nextList.slice();
    return nextList.slice();
  }

  function canUseAdmin(state) {
    if (isWorldOwner()) return true;
    const s = state || _liveState;
    const myName = String((s && s.player && s.player.name) || '').trim().toLowerCase();
    if (!myName) return false;
    const admins = getWorldAdmins();
    return admins.some(n => String(n || '').trim().toLowerCase() === myName);
  }

  function broadcastAdminSync() {
    if (!isWorldOwner()) return;
    if (KNG.MP && typeof KNG.MP.sendWorldAdminSync === 'function') {
      KNG.MP.sendWorldAdminSync(getOwnerName(), getWorldAdmins());
    }
  }

  // ==========================================================================
  // 3. HOOK ĐỒNG BỘ PEERJS
  // ==========================================================================
  function installMultiplayerSyncHooks() {
    const prevPeerConn = KNG.onWorldAdminPeerConnected;
    KNG.onWorldAdminPeerConnected = function v211PeerConnected(conn, state) {
      if (state) _liveState = state;
      if (isWorldOwner() && KNG.MP && typeof KNG.MP.sendWorldAdminSync === 'function') {
        KNG.MP.sendWorldAdminSync(getOwnerName(), getWorldAdmins(), conn);
      }
      if (typeof prevPeerConn === 'function' && prevPeerConn !== v211PeerConnected) {
        try { prevPeerConn(conn, state); } catch (_) {}
      }
    };

    KNG.onWorldAdminSync = function v211AdminSync(payload, state) {
      if (state) _liveState = state;
      if (!payload || typeof payload !== 'object') return;
      _remoteOwnerName = String(payload.ownerName || 'Chủ Phòng').trim().slice(0, 32) || 'Chủ Phòng';
      _remoteAdmins = Array.isArray(payload.admins)
        ? payload.admins.map(x => String(x || '').trim().slice(0, 32)).filter(Boolean)
        : [];

      const s = state || _liveState;
      if (!isWorldOwner() && s && s.isAdmin && !canUseAdmin(s)) {
        applyAdminState(s, false);
        closeAdminModalIfOpen();
        const msg = '🔒 Quyền Quản Trị của bạn đã bị Chủ Thế Giới thu hồi.';
        pushChat(msg, 'sys');
        showToast(msg, 'bad');
      }
    };
  }

  // ==========================================================================
  // 4. XỬ LÝ LỆNH CHAT (/admin, /op, /deop, /admins, /help, /respawn)
  // ==========================================================================
  function handleCommand(rawInput) {
    const cleaned = String(rawInput || '').trim();
    if (!cleaned.startsWith('/')) return false;

    const parts = cleaned.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg1 = (parts[1] || '').toLowerCase();
    const targetRest = parts.slice(1).join(' ').trim();
    const targetAfterSub = parts.slice(2).join(' ').trim();

    if (cmd === '/help' || cmd === '/lenh') {
      pushChat('📖 Lệnh hỗ trợ: /admin (bật/tắt) • /admin off • /admins (xem danh sách) • /op <tên> (cấp quyền) • /deop <tên> (thu hồi) • /respawn 0|5|10 (luật hồi sinh) • /thuoctinh (chỉnh Thuộc Tính Thế Giới).', 'sys');
      return true;
    }

    if (cmd === '/thuoctinh' || cmd === '/worldprops') {
      if (!isWorldOwner()) {
        pushChat('⛔ Chỉ Chủ Thế Giới mới có thể chỉnh Thuộc Tính Thế Giới!', 'sys');
        return true;
      }
      const aw = KNG.ActiveWorld;
      if (aw && KNG.WorldManagerV200 && typeof KNG.WorldManagerV200.openWorldPropsEditorModal === 'function') {
        KNG.WorldManagerV200.openWorldPropsEditorModal({ username: getActiveUsername() }, aw);
      } else {
        pushChat('ℹ️ Trình chỉnh Thuộc Tính Thế Giới chưa sẵn sàng.', 'sys');
      }
      return true;
    }

    if (cmd === '/admins' || (cmd === '/admin' && arg1 === 'list')) {
      const admins = getWorldAdmins();
      const listTxt = admins.length ? admins.join(', ') : '(chưa có ai)';
      pushChat(`👑 Chủ Thế Giới: ${getOwnerName()} • Quản Trị được cấp quyền: ${listTxt}.`, 'sys');
      return true;
    }

    if (cmd === '/op' || (cmd === '/admin' && arg1 === 'cap')) {
      if (!isWorldOwner()) {
        pushChat('⛔ Chỉ Chủ Thế Giới mới có thể cấp quyền Quản Trị cho người chơi khác!', 'sys');
        return true;
      }
      const targetName = cmd === '/op' ? targetRest : targetAfterSub;
      if (!targetName) {
        pushChat('ℹ️ Cách dùng: /op <tên người chơi>', 'sys');
        return true;
      }
      const cur = getWorldAdmins();
      if (!cur.some(x => x.toLowerCase() === targetName.toLowerCase())) {
        cur.push(targetName);
        saveWorldAdmins(cur);
      }
      broadcastAdminSync();
      const msg = `👑 Chủ Thế Giới đã cấp quyền Quản Trị cho ${targetName}.`;
      pushChat(msg, 'sys');
      showToast(msg, 'good');
      return true;
    }

    if (cmd === '/deop' || (cmd === '/admin' && arg1 === 'thuhoi')) {
      if (!isWorldOwner()) {
        pushChat('⛔ Chỉ Chủ Thế Giới mới có thể thu hồi quyền Quản Trị!', 'sys');
        return true;
      }
      const targetName = cmd === '/deop' ? targetRest : targetAfterSub;
      if (!targetName) {
        pushChat('ℹ️ Cách dùng: /deop <tên người chơi>', 'sys');
        return true;
      }
      const cur = getWorldAdmins();
      const next = cur.filter(x => x.toLowerCase() !== targetName.toLowerCase());
      saveWorldAdmins(next);
      broadcastAdminSync();
      const msg = `🔒 Chủ Thế Giới đã thu hồi quyền Quản Trị của ${targetName}.`;
      pushChat(msg, 'sys');
      showToast(msg, 'info');
      return true;
    }

    if (cmd === '/respawn') {
      if (KNG.ArkRespawnV212 && typeof KNG.ArkRespawnV212.handleRespawnCommand === 'function') {
        KNG.ArkRespawnV212.handleRespawnCommand(arg1);
      } else {
        pushChat('ℹ️ Tính năng chỉnh thời gian hồi sinh hiện chưa sẵn sàng.', 'sys');
      }
      return true;
    }

    if (cmd === '/admin' || cmd === '/gm') {
      const s = _liveState;
      if (!canUseAdmin(s)) {
        pushChat('⛔ Chỉ Chủ Thế Giới hoặc người được Chủ Thế Giới cấp quyền mới dùng được /admin!', 'sys');
        return true;
      }
      let nextState;
      if (arg1 === 'on') nextState = true;
      else if (arg1 === 'off') nextState = false;
      else nextState = !(s && s.isAdmin);

      applyAdminState(s, nextState);
      if (nextState) {
        pushChat('👑 Đã bật quyền Quản Trị (gõ /admin off để tắt).', 'sys');
        showToast('👑 Đã bật quyền Quản Trị!', 'good');
        const btn = document.getElementById('btn-gm-hud');
        if (btn && typeof btn.click === 'function') {
          setTimeout(() => { try { btn.click(); } catch (_) {} }, 60);
        }
      } else {
        closeAdminModalIfOpen();
        pushChat('🛡️ Đã tắt quyền Quản Trị — quay lại chế độ sinh tồn.', 'sys');
        showToast('🛡️ Đã tắt quyền Quản Trị.', 'info');
      }
      return true;
    }

    pushChat(`ℹ️ Không rõ lệnh "${cmd}". Gõ /help để xem danh sách lệnh hỗ trợ.`, 'sys');
    return true;
  }

  function tryInterceptChat(ev) {
    if (typeof document === 'undefined') return;
    const inp = document.getElementById('chat-input');
    if (!inp) return;
    const txt = String(inp.value || '').trim();
    if (!txt.startsWith('/')) return;

    const now = Date.now();
    if (now - _lastSendStamp < 120) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      return;
    }
    _lastSendStamp = now;

    ev.preventDefault();
    ev.stopImmediatePropagation();
    inp.value = '';
    handleCommand(txt);
  }

  function bindChatInterceptors() {
    if (typeof document === 'undefined') return;
    const btnSend = document.getElementById('btn-chat-send');
    if (btnSend && !btnSend._v211Bound) {
      btnSend._v211Bound = true;
      btnSend.addEventListener('click', tryInterceptChat, true);
      btnSend.addEventListener('touchend', tryInterceptChat, { capture: true, passive: false });
    }
    const inp = document.getElementById('chat-input');
    if (inp && !inp._v211Bound) {
      inp._v211Bound = true;
      inp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.code === 'Enter') {
          tryInterceptChat(ev);
        }
      }, true);
    }
  }

  // ==========================================================================
  // 5. HOOK KNG.Render.render ĐỂ MẶC ĐỊNH TẮT ADMIN KHI VÀO THẾ GIỚI
  // ==========================================================================
  function installRenderStateHook() {
    if (!KNG.Render || typeof KNG.Render.render !== 'function' || KNG.Render._v211AdminWrapped) {
      return;
    }
    const origRender = KNG.Render.render;
    KNG.Render.render = function v211RenderWrapper(ctx, state, vw, vh) {
      if (state) {
        _liveState = state;
        if (!_initializedDefaultOff) {
          _initializedDefaultOff = true;
          applyAdminState(state, false);
        }
      }
      return origRender.apply(this, arguments);
    };
    KNG.Render._v211AdminWrapped = true;
  }

  function installAll() {
    installMultiplayerSyncHooks();
    bindChatInterceptors();
    installRenderStateHook();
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

  KNG.ArkWorldAdminV211 = {
    version: VERSION,
    _installed: true,
    isWorldOwner,
    canEditWorldConfig: isWorldOwner,
    getOwnerName,
    getWorldAdmins,
    canUseAdmin,
    handleCommand,
    applyAdminState
  };
})(typeof window !== 'undefined' ? window : globalThis);
