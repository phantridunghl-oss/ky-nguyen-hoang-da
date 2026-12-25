// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HỆ THỐNG QUẢN LÝ THẾ GIỚI CHƠI ĐƠN & MULTIPLAYER (v2.0.0)
// File: data/models/ark_world_manager_v200.js
// Nạp NGAY TRƯỚC js/game.js trong index.html (KHÔNG cần sửa js/game.js)
// ============================================================================
(function (root) {
  'use strict';

  const KNG = root.KNG = root.KNG || {};
  const VERSION = '2.0.0';
  const LAUNCH_SESSION_KEY = 'kng_launch_world_v200';
  const WORLD_LIST_PREFIX = 'kng_worlds_v200_';

  const PRESETS = {
    normal:   { id: 'normal',   label: 'Chuẩn 1x',       rates: { exp: 1.0, harvest: 1.0, tame: 1.0 } },
    casual:   { id: 'casual',   label: 'Thư Giãn 2x',    rates: { exp: 2.0, harvest: 2.0, tame: 2.0 } },
    hardcore: { id: 'hardcore', label: 'Hardcore 0.8x',  rates: { exp: 0.8, harvest: 0.8, tame: 0.8 } }
  };

  let _origGetSaveKey = null;
  let _origGetSavedSession = null;
  let _deferAutoSession = false;
  let _activeTab = 'single'; // 'single' | 'multi'
  let _currentAccount = null;
  let _stylesInjected = false;
  let _settingsObserver = null;
  let _mpAutoTriggered = false;

  // ==========================================================================
  // 1. TIỆN ÍCH CƠ BẢN & CHUẨN HÓA DỮ LIỆU
  // ==========================================================================
  function cleanUsername(username) {
    return String(username || 'guest').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'guest';
  }

  function cleanRoomCode(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  function genRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function genWorldId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function sanitizeFilenameSlug(name) {
    const raw = String(name || 'the_gioi')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
    return raw || 'the_gioi';
  }

  function formatBackupDate(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatRelativeTime(ts) {
    const n = Number(ts) || 0;
    if (!n) return 'Chưa chơi';
    const diffSec = Math.max(0, Math.floor((Date.now() - n) / 1000));
    if (diffSec < 60) return 'Vừa xong';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
    const d = new Date(n);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  function getPresetDef(presetId) {
    return PRESETS[presetId] || PRESETS.normal;
  }

  function safeStorageGet(store, key) {
    try { return store ? store.getItem(key) : null; } catch (_) { return null; }
  }

  function safeStorageSet(store, key, val) {
    try { if (store) store.setItem(key, val); return true; } catch (_) { return false; }
  }

  function safeStorageRemove(store, key) {
    try { if (store) store.removeItem(key); } catch (_) {}
  }

  function showMiniToast(msg, kind) {
    if (typeof root.toast === 'function') {
      try { root.toast(msg, kind); return; } catch (_) {}
    }
    if (typeof document === 'undefined') return;
    let host = document.getElementById('v200-toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v200-toast-host';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'v200-toast' + (kind === 'good' ? ' is-good' : kind === 'bad' ? ' is-bad' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  function copyToClipboard(text, label) {
    const val = String(text || '');
    if (!val) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val)
        .then(() => showMiniToast(`📋 Đã sao chép ${label || 'mã phòng'}: ${val}`, 'good'))
        .catch(() => fallbackCopy(val, label));
    } else {
      fallbackCopy(val, label);
    }
  }

  function fallbackCopy(val, label) {
    if (typeof document === 'undefined') return;
    const ta = document.createElement('textarea');
    ta.value = val;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showMiniToast(`📋 Đã sao chép ${label || 'mã phòng'}: ${val}`, 'good'); } catch (_) {}
    ta.remove();
  }

  // ==========================================================================
  // 2. LƯU TRỮ NHIỀU THẾ GIỚI ĐỘC LẬP + BẢO TOÀN DỮ LIỆU CŨ (ZERO DATA LOSS)
  // ==========================================================================
  function getWorldListKey(username) {
    return WORLD_LIST_PREFIX + cleanUsername(username);
  }

  function readWorldSaveMeta(saveKey) {
    const ls = typeof localStorage !== 'undefined' ? localStorage : null;
    if (!ls || !saveKey) return { hasData: false, lv: 1, petCount: 0, savedAt: 0, heroName: '' };
    const raw = safeStorageGet(ls, saveKey) || safeStorageGet(ls, saveKey + '_bak');
    if (!raw) return { hasData: false, lv: 1, petCount: 0, savedAt: 0, heroName: '' };
    try {
      const sv = JSON.parse(raw);
      if (!sv || typeof sv !== 'object') return { hasData: false, lv: 1, petCount: 0, savedAt: 0, heroName: '' };
      return {
        hasData: true,
        lv: (sv.player && Number(sv.player.lv)) || 1,
        heroName: (sv.player && sv.player.name) || '',
        petCount: Array.isArray(sv.pets) ? sv.pets.length : 0,
        savedAt: Number(sv.savedAt) || 0,
        zoneId: sv.zoneId || 'camp'
      };
    } catch (_) {
      return { hasData: false, lv: 1, petCount: 0, savedAt: 0, heroName: '' };
    }
  }

  function loadWorlds(username) {
    const clean = cleanUsername(username);
    const listKey = getWorldListKey(clean);
    const ls = typeof localStorage !== 'undefined' ? localStorage : null;
    let list = [];
    let dirty = false;

    try {
      const raw = safeStorageGet(ls, listKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          list = parsed
            .filter(w => w && w.id && w.saveKey)
            .map(w => Object.assign({}, w, {
              worldAdmins: Array.isArray(w.worldAdmins) ? w.worldAdmins.filter(x => typeof x === 'string' && x.trim()).slice(0, 30) : [],
              respawnDelaySec: normalizeRespawnDelay(w.respawnDelaySec, w.mode === 'single' ? 0 : 5)
            }));
        }
      }
    } catch (_) {
      list = [];
    }

    // Tự động bảo toàn dữ liệu cũ (Zero Data Loss) ở kng_save_<cleanUser> hoặc _bak
    const legacyKey = 'kng_save_' + clean;
    const hasLegacyEntry = list.some(w => w.saveKey === legacyKey);
    if (!hasLegacyEntry && ls) {
      const hasLegacyRaw = !!(safeStorageGet(ls, legacyKey) || safeStorageGet(ls, legacyKey + '_bak'));
      if (hasLegacyRaw) {
        const meta = readWorldSaveMeta(legacyKey);
        list.unshift({
          id: 'legacy_main',
          name: 'Thế Giới Chính (Dữ liệu cũ)',
          mode: 'single',
          saveKey: legacyKey,
          roomCode: '',
          preset: 'normal',
          rates: { exp: 1, harvest: 1, tame: 1 },
          worldAdmins: [],
          respawnDelaySec: 0,
          createdAt: meta.savedAt || Date.now(),
          lastPlayedAt: meta.savedAt || Date.now()
        });
        dirty = true;
      }
    }

    if (dirty) saveWorlds(clean, list);
    return list;
  }

  function saveWorlds(username, list) {
    const ls = typeof localStorage !== 'undefined' ? localStorage : null;
    safeStorageSet(ls, getWorldListKey(username), JSON.stringify(Array.isArray(list) ? list : []));
  }

  function createSingleWorld(username, name, presetId) {
    const clean = cleanUsername(username);
    const list = loadWorlds(clean);
    const preset = getPresetDef(presetId);
    const id = genWorldId();
    const world = {
      id,
      name: String(name || '').trim() || `Thế Giới Đơn #${list.filter(w => w.mode === 'single').length + 1}`,
      mode: 'single',
      saveKey: `kng_save_${clean}__sp_${id}`,
      roomCode: '',
      preset: preset.id,
      rates: Object.assign({}, preset.rates),
      worldAdmins: [],
      respawnDelaySec: 0,
      createdAt: Date.now(),
      lastPlayedAt: 0
    };
    list.unshift(world);
    saveWorlds(clean, list);
    return world;
  }

  function normalizeRespawnDelay(val, fallback) {
    const n = Number(val);
    if (n === 0 || n === 5 || n === 10) return n;
    return fallback;
  }

  function createMultiHostWorld(username, name, roomCodeInput, presetId, respawnDelaySec) {
    const clean = cleanUsername(username);
    const list = loadWorlds(clean);
    const preset = getPresetDef(presetId);
    const id = genWorldId();
    const code = cleanRoomCode(roomCodeInput);
    const finalCode = code.length === 6 ? code : genRoomCode();
    const world = {
      id,
      name: String(name || '').trim() || `Phòng Co-op ${finalCode}`,
      mode: 'multi_host',
      saveKey: `kng_save_${clean}__mp_${id}`,
      roomCode: finalCode,
      preset: preset.id,
      rates: Object.assign({}, preset.rates),
      worldAdmins: [],
      respawnDelaySec: normalizeRespawnDelay(respawnDelaySec, 5),
      createdAt: Date.now(),
      lastPlayedAt: 0
    };
    list.unshift(world);
    saveWorlds(clean, list);
    return world;
  }

  function upsertMultiJoinWorld(username, roomCodeInput, customName) {
    const clean = cleanUsername(username);
    const code = cleanRoomCode(roomCodeInput);
    if (code.length !== 6) return null;
    const list = loadWorlds(clean);
    const saveKey = `kng_save_${clean}__mp_join_${code}`;
    let existing = list.find(w => w.mode === 'multi_join' && w.roomCode === code);
    if (existing) {
      if (customName && String(customName).trim()) existing.name = String(customName).trim();
      saveWorlds(clean, list);
      return existing;
    }
    const world = {
      id: 'join_' + code.toLowerCase(),
      name: String(customName || '').trim() || `Phòng Bạn Bè [${code}]`,
      mode: 'multi_join',
      saveKey,
      roomCode: code,
      preset: 'normal',
      rates: { exp: 1, harvest: 1, tame: 1 },
      createdAt: Date.now(),
      lastPlayedAt: 0
    };
    list.unshift(world);
    saveWorlds(clean, list);
    return world;
  }

  function renameWorld(username, worldId, newName) {
    const trimmed = String(newName || '').trim();
    if (!trimmed) return false;
    const list = loadWorlds(username);
    const w = list.find(x => x.id === worldId);
    if (!w) return false;
    w.name = trimmed.slice(0, 48);
    saveWorlds(username, list);
    return true;
  }

  function sanitizeAdminList(arr) {
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const name = String(arr[i] || '').trim().slice(0, 32);
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(name);
      if (out.length >= 30) break;
    }
    return out;
  }

  function getWorldAdmins(username, worldId) {
    const list = loadWorlds(username);
    const w = list.find(x => x.id === worldId);
    return w ? sanitizeAdminList(w.worldAdmins) : [];
  }

  function setWorldAdmins(username, worldId, admins) {
    const clean = cleanUsername(username);
    const cleanedAdmins = sanitizeAdminList(admins);
    const list = loadWorlds(clean);
    const w = list.find(x => x.id === worldId);
    if (w) {
      w.worldAdmins = cleanedAdmins;
      saveWorlds(clean, list);
    }
    if (KNG.ActiveWorld && KNG.ActiveWorld.id === worldId) {
      KNG.ActiveWorld.worldAdmins = cleanedAdmins.slice();
    }
    return cleanedAdmins;
  }

  function getWorldRespawnDelay(username, worldId) {
    const list = loadWorlds(username);
    const w = list.find(x => x.id === worldId);
    if (!w) return 0;
    return normalizeRespawnDelay(w.respawnDelaySec, w.mode === 'single' ? 0 : 5);
  }

  function setWorldRespawnDelay(username, worldId, sec) {
    const clean = cleanUsername(username);
    const val = normalizeRespawnDelay(sec, 5);
    const list = loadWorlds(clean);
    const w = list.find(x => x.id === worldId);
    if (w) {
      w.respawnDelaySec = val;
      saveWorlds(clean, list);
    }
    if (KNG.ActiveWorld && KNG.ActiveWorld.id === worldId) {
      KNG.ActiveWorld.respawnDelaySec = val;
    }
    return val;
  }

  function cloneSingleWorld(username, worldId) {
    const clean = cleanUsername(username);
    const ls = typeof localStorage !== 'undefined' ? localStorage : null;
    const list = loadWorlds(clean);
    const src = list.find(x => x.id === worldId);
    if (!src) return null;

    const newId = genWorldId();
    const newSaveKey = `kng_save_${clean}__sp_${newId}`;
    const copy = {
      id: newId,
      name: `${src.name} (Bản sao)`.slice(0, 52),
      mode: 'single',
      saveKey: newSaveKey,
      roomCode: '',
      preset: src.preset || 'normal',
      rates: Object.assign({ exp: 1, harvest: 1, tame: 1 }, src.rates || {}),
      createdAt: Date.now(),
      lastPlayedAt: Date.now()
    };

    if (ls) {
      const raw = safeStorageGet(ls, src.saveKey);
      const rawBak = safeStorageGet(ls, src.saveKey + '_bak');
      if (raw) safeStorageSet(ls, newSaveKey, raw);
      if (rawBak) safeStorageSet(ls, newSaveKey + '_bak', rawBak);
    }

    list.unshift(copy);
    saveWorlds(clean, list);
    return copy;
  }

  function deleteWorld(username, worldId) {
    const clean = cleanUsername(username);
    const ls = typeof localStorage !== 'undefined' ? localStorage : null;
    const list = loadWorlds(clean);
    const idx = list.findIndex(x => x.id === worldId);
    if (idx < 0) return false;
    const target = list[idx];
    list.splice(idx, 1);
    saveWorlds(clean, list);
    if (ls && target.saveKey) {
      safeStorageRemove(ls, target.saveKey);
      safeStorageRemove(ls, target.saveKey + '_bak');
    }
    return true;
  }

  function exportWorldBackup(username, worldId) {
    const clean = cleanUsername(username);
    const list = loadWorlds(clean);
    const world = list.find(x => x.id === worldId);
    if (!world) {
      showMiniToast('Không tìm thấy thế giới để sao lưu.', 'bad');
      return { ok: false, msg: 'Không tìm thấy thế giới.' };
    }
    const ls = typeof localStorage !== 'undefined' ? localStorage : null;
    const raw = safeStorageGet(ls, world.saveKey) || safeStorageGet(ls, world.saveKey + '_bak');
    let saveData = null;
    if (raw) {
      try {
        saveData = JSON.parse(raw);
      } catch (_) {
        saveData = null;
      }
    }
    const payload = {
      schema: 'knhd_world_backup_v1',
      exportedAt: new Date().toISOString(),
      worldMeta: {
        name: world.name,
        mode: world.mode,
        roomCode: world.roomCode || '',
        preset: world.preset || 'normal',
        rates: Object.assign({ exp: 1, harvest: 1, tame: 1 }, world.rates || {}),
        worldAdmins: sanitizeAdminList(world.worldAdmins),
        respawnDelaySec: normalizeRespawnDelay(world.respawnDelaySec, world.mode === 'single' ? 0 : 5),
        createdAt: world.createdAt || Date.now(),
        lastPlayedAt: world.lastPlayedAt || 0
      },
      saveData
    };
    const jsonText = JSON.stringify(payload, null, 2);
    const fileName = `knhd_${sanitizeFilenameSlug(world.name)}_${formatBackupDate()}.json`;
    if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 200);
    }
    showMiniToast(`💾 Đã xuất bản sao lưu thế giới "${world.name}"!`, 'good');
    return { ok: true, fileName, payload };
  }

  function importWorldBackup(username, jsonText) {
    const clean = cleanUsername(username);
    let parsed = null;
    try {
      parsed = JSON.parse(String(jsonText || ''));
    } catch (_) {
      return { ok: false, msg: 'File không phải định dạng dữ liệu hợp lệ.' };
    }
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schema !== 'knhd_world_backup_v1' ||
      !parsed.worldMeta ||
      typeof parsed.worldMeta !== 'object' ||
      !('saveData' in parsed)
    ) {
      return { ok: false, msg: 'File sao lưu không đúng cấu trúc thế giới của trò chơi.' };
    }

    const ls = typeof localStorage !== 'undefined' ? localStorage : null;
    const meta = parsed.worldMeta;
    const preset = getPresetDef(meta.preset);
    const newId = genWorldId();
    const isHost = meta.mode === 'multi_host';
    const newSaveKey = isHost ? `kng_save_${clean}__mp_${newId}` : `kng_save_${clean}__sp_${newId}`;
    const baseName = String(meta.name || 'Thế Giới Khôi Phục').trim() || 'Thế Giới Khôi Phục';

    if (parsed.saveData != null) {
      const serialized = typeof parsed.saveData === 'string'
        ? parsed.saveData
        : JSON.stringify(parsed.saveData);
      const wroteMain = safeStorageSet(ls, newSaveKey, serialized);
      if (!wroteMain) {
        return { ok: false, msg: 'Không thể lưu dữ liệu vào bộ nhớ máy (có thể bộ nhớ đã đầy).' };
      }
      safeStorageSet(ls, newSaveKey + '_bak', serialized);
    }

    const ratesSrc = (meta.rates && typeof meta.rates === 'object') ? meta.rates : preset.rates;
    const world = {
      id: newId,
      name: `${baseName} (Khôi Phục)`.slice(0, 52),
      mode: isHost ? 'multi_host' : 'single',
      saveKey: newSaveKey,
      roomCode: isHost ? genRoomCode() : '',
      preset: preset.id,
      rates: {
        exp: Number(ratesSrc.exp) > 0 ? Number(ratesSrc.exp) : preset.rates.exp,
        harvest: Number(ratesSrc.harvest) > 0 ? Number(ratesSrc.harvest) : preset.rates.harvest,
        tame: Number(ratesSrc.tame) > 0 ? Number(ratesSrc.tame) : preset.rates.tame
      },
      worldAdmins: sanitizeAdminList(meta.worldAdmins),
      respawnDelaySec: normalizeRespawnDelay(meta.respawnDelaySec, isHost ? 5 : 0),
      createdAt: Date.now(),
      lastPlayedAt: Number(meta.lastPlayedAt) || 0
    };

    const list = loadWorlds(clean);
    list.unshift(world);
    saveWorlds(clean, list);
    return { ok: true, world };
  }

  function launchWorld(account, world) {
    if (!account || !world) return;
    const clean = cleanUsername(account.username);
    const list = loadWorlds(clean);
    const item = list.find(w => w.id === world.id);
    if (item) {
      item.lastPlayedAt = Date.now();
      saveWorlds(clean, list);
    }
    const payload = Object.assign({}, item || world, {
      username: account.username,
      cleanUser: clean,
      launchedAt: Date.now()
    });
    KNG.ActiveWorld = payload;
    const ss = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
    safeStorageSet(ss, LAUNCH_SESSION_KEY, JSON.stringify(payload));
    if (typeof location !== 'undefined' && typeof location.reload === 'function') {
      location.reload();
    }
  }

  // ==========================================================================
  // 3. HOOK KNG.Auth & KNG.MP TRƯỚC KHI js/game.js CHẠY
  // ==========================================================================
  function readAndConsumeLaunchTicket() {
    const ss = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
    const raw = safeStorageGet(ss, LAUNCH_SESSION_KEY);
    if (!raw) return null;
    safeStorageRemove(ss, LAUNCH_SESSION_KEY);
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.saveKey && parsed.mode) return parsed;
    } catch (_) {}
    return null;
  }

  function installEarlyAuthAndMpHooks() {
    const Auth = KNG.Auth;
    if (Auth && !Auth._v200WorldHooked) {
      Auth._v200WorldHooked = true;
      _origGetSaveKey = Auth.getSaveKey.bind(Auth);
      _origGetSavedSession = Auth.getSavedSession.bind(Auth);

      const ticket = readAndConsumeLaunchTicket();
      const realSession = _origGetSavedSession();

      if (ticket && realSession && cleanUsername(realSession.username) === cleanUsername(ticket.username)) {
        // Người chơi vừa bấm "Vào Thế Giới" -> kích hoạt đúng SAVE_KEY và cho js/game.js tự vào game sạch sẽ!
        KNG.ActiveWorld = ticket;
        _deferAutoSession = false;
      } else {
        // Mở game bình thường -> tạm trì hoãn auto-login của js/game.js:9193-9195 để hiện màn hình chọn thế giới
        KNG.ActiveWorld = null;
        _deferAutoSession = !!realSession;
      }

      Auth.getSaveKey = function (username) {
        if (KNG.ActiveWorld && KNG.ActiveWorld.saveKey) {
          return KNG.ActiveWorld.saveKey;
        }
        return _origGetSaveKey(username);
      };

      const wrappedGetSession = function () {
        if (_deferAutoSession) return null;
        return _origGetSavedSession();
      };
      Auth.getSavedSession = wrappedGetSession;
      Auth.getSession = wrappedGetSession;
    }

    // Tách biệt hoàn toàn mạng giữa Chơi Đơn và Chơi Nhiều Người
    const MP = KNG.MP;
    if (MP && !MP._v200WorldHooked) {
      MP._v200WorldHooked = true;
      const origAutoConnect = MP.autoConnectTribe;
      const origInitWatchers = MP.initNetworkWatchers;

      MP.autoConnectTribe = function (state, onChat, onToast) {
        if (KNG.ActiveWorld && KNG.ActiveWorld.mode === 'single') {
          // Chơi Đơn: 100% Offline, không kết nối PeerJS
          return;
        }
        if (KNG.ActiveWorld && (KNG.ActiveWorld.mode === 'multi_host' || KNG.ActiveWorld.mode === 'multi_join')) {
          // Đã có luồng tự động mở phòng / tham gia riêng của v200
          return;
        }
        return origAutoConnect.apply(this, arguments);
      };

      if (typeof origInitWatchers === 'function') {
        MP.initNetworkWatchers = function (state, onNetChange, onToast) {
          const res = origInitWatchers.apply(this, arguments);
          const aw = KNG.ActiveWorld;
          if (aw && !_mpAutoTriggered && state) {
            _mpAutoTriggered = true;
            if (aw.mode === 'single') {
              MP.status = 'offline';
            } else if (aw.mode === 'multi_host') {
              setTimeout(() => {
                try {
                  const code = cleanRoomCode(aw.roomCode) || genRoomCode();
                  if (!state.tribe || typeof state.tribe !== 'object') {
                    state.tribe = {
                      id: 'tribe_' + code.toLowerCase(),
                      name: aw.name || ('Phòng ' + code),
                      tag: code.slice(0, 4),
                      inviteCode: code,
                      isFounder: true,
                      founderName: (state.player && state.player.name) || 'Chủ Phòng',
                      members: [(state.player && state.player.name) || 'Chủ Phòng']
                    };
                  } else {
                    state.tribe.inviteCode = code;
                    state.tribe.isFounder = true;
                  }
                  if (typeof MP.hostTribe === 'function') {
                    MP.hostTribe(state, null, onToast || showMiniToast);
                  }
                  (onToast || showMiniToast)(`🚀 Đã mở phòng Co-op • Mã phòng: ${code} (gửi bạn bè để tham gia!)`, 'good');
                } catch (e) {
                  console.warn('[v200 hostTribe]', e);
                }
              }, 1200);
            } else if (aw.mode === 'multi_join') {
              setTimeout(() => {
                try {
                  const code = cleanRoomCode(aw.roomCode);
                  if (code.length === 6 && typeof MP.joinTribeByCode === 'function') {
                    MP.joinTribeByCode(code, state, null, onToast || showMiniToast);
                  }
                } catch (e) {
                  console.warn('[v200 joinTribeByCode]', e);
                }
              }, 1200);
            }
          }
          return res;
        };
      }
    }
  }

  // Chạy hook NGAY LẬP TỨC khi script được nạp trước js/game.js
  installEarlyAuthAndMpHooks();

  // ==========================================================================
  // 4. GIAO DIỆN MÀN HÌNH CHỌN THẾ GIỚI (#v200-world-overlay)
  // ==========================================================================
  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = document.createElement('style');
    css.id = 'ark-world-manager-v200-css';
    css.textContent = `
      #v200-world-overlay {
        position: fixed;
        inset: 0;
        z-index: 95000;
        background: radial-gradient(circle at 50% 15%, rgba(20, 36, 58, 0.96), rgba(8, 13, 22, 0.99));
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
        color: #e7f1ff;
        font-family: inherit;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      #v200-world-overlay.hidden { display: none !important; }
      .v200-shell {
        width: 100%;
        max-width: 860px;
        max-height: 94vh;
        display: flex;
        flex-direction: column;
        background: linear-gradient(180deg, rgba(16, 25, 40, 0.98), rgba(10, 16, 28, 0.99));
        border: 2px solid #3c658f;
        border-radius: 10px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(120, 215, 255, 0.22);
        overflow: hidden;
      }
      .v200-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 12px 14px;
        background: rgba(11, 19, 32, 0.95);
        border-bottom: 1px solid rgba(76, 128, 180, 0.42);
      }
      .v200-title-wrap h2 {
        margin: 0;
        font-size: 16px;
        color: #7ef2ff;
        letter-spacing: 0.4px;
      }
      .v200-acc-sub {
        font-size: 11px;
        color: #9cb8d9;
        margin-top: 2px;
      }
      .v200-tabs {
        display: flex;
        gap: 6px;
        padding: 8px 14px;
        background: rgba(13, 22, 36, 0.9);
        border-bottom: 1px solid rgba(70, 114, 162, 0.35);
      }
      .v200-tab {
        flex: 1;
        padding: 8px 10px;
        border: 1.5px solid #355274;
        border-radius: 6px;
        background: rgba(18, 30, 48, 0.85);
        color: #b8d2ef;
        font-weight: 800;
        font-size: 12.5px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .v200-tab.active {
        border-color: #3df4ff;
        background: linear-gradient(180deg, rgba(28, 72, 108, 0.95), rgba(18, 44, 72, 0.95));
        color: #ffffff;
        box-shadow: 0 0 12px rgba(61, 244, 255, 0.28);
      }
      .v200-body {
        flex: 1;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        padding: 12px 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .v200-panel {
        background: rgba(13, 22, 36, 0.78);
        border: 1px solid rgba(75, 118, 168, 0.42);
        border-radius: 8px;
        padding: 10px 12px;
      }
      .v200-panel-title {
        font-size: 12.5px;
        font-weight: 800;
        color: #ffd978;
        margin: 0 0 8px;
      }
      .v200-form-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .v200-input, .v200-select {
        flex: 1 1 150px;
        min-width: 120px;
        padding: 7px 9px;
        border-radius: 6px;
        border: 1px solid #3f6289;
        background: rgba(8, 14, 24, 0.92);
        color: #eef6ff;
        font-size: 12.5px;
        outline: none;
      }
      .v200-input:focus, .v200-select:focus {
        border-color: #3df4ff;
      }
      .v200-code-inp {
        flex: 0 1 130px;
        text-transform: uppercase;
        font-family: Consolas, monospace;
        font-weight: 800;
        letter-spacing: 1.5px;
        text-align: center;
      }
      .v200-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 10px;
      }
      .v200-card {
        background: linear-gradient(180deg, rgba(20, 32, 52, 0.92), rgba(13, 22, 36, 0.96));
        border: 1.5px solid #36567a;
        border-radius: 8px;
        padding: 10px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .v200-card-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 6px;
      }
      .v200-card-name {
        font-size: 13.5px;
        font-weight: 800;
        color: #ffffff;
        word-break: break-word;
      }
      .v200-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .v200-badge {
        font-size: 10px;
        font-weight: 800;
        padding: 2px 6px;
        border-radius: 4px;
        background: rgba(45, 76, 114, 0.65);
        color: #cde8ff;
        border: 1px solid rgba(110, 175, 240, 0.35);
      }
      .v200-badge.host { background: rgba(30, 96, 62, 0.72); color: #9effc1; border-color: rgba(91, 224, 104, 0.5); }
      .v200-badge.join { background: rgba(24, 74, 112, 0.75); color: #8cf2ff; border-color: rgba(61, 244, 255, 0.5); }
      .v200-badge.code { font-family: Consolas, monospace; letter-spacing: 1px; color: #ffe48a; border-color: rgba(255, 211, 92, 0.55); }
      .v200-meta {
        font-size: 11px;
        color: #9cb6d4;
        line-height: 1.4;
      }
      .v200-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 4px;
      }
      .v200-btn {
        padding: 6px 9px;
        border-radius: 5px;
        border: 1px solid #486b92;
        background: rgba(26, 42, 66, 0.92);
        color: #eaf4ff;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .v200-btn:hover { filter: brightness(1.12); }
      .v200-btn.play { background: linear-gradient(180deg, #279c56, #1b733e); border-color: #5be068; color: #fff; }
      .v200-btn.cyan { background: linear-gradient(180deg, #1b7d9e, #125670); border-color: #3df4ff; color: #fff; }
      .v200-btn.gold { background: linear-gradient(180deg, #b5831d, #825b0f); border-color: #ffd35c; color: #fff; }
      .v200-btn.danger { background: linear-gradient(180deg, #9c2b2b, #6e1c1c); border-color: #ff6b6b; color: #fff; }
      .v200-empty {
        text-align: center;
        color: #93acc9;
        font-size: 12px;
        padding: 14px 8px;
      }
      #v200-world-hud-badge {
        position: fixed;
        bottom: 6px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 420;
        padding: 3px 9px;
        border-radius: 999px;
        background: rgba(10, 18, 30, 0.84);
        border: 1px solid rgba(61, 244, 255, 0.45);
        color: #d9f6ff;
        font-size: 10.5px;
        font-weight: 700;
        cursor: pointer;
        user-select: none;
        white-space: nowrap;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
      }
      #v200-world-hud-badge.is-multi {
        border-color: rgba(91, 224, 104, 0.65);
        color: #c2ffd6;
      }
      #v200-toast-host {
        position: fixed;
        top: 56px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 100002;
        display: flex;
        flex-direction: column;
        gap: 5px;
        pointer-events: none;
      }
      .v200-toast {
        padding: 7px 13px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 700;
        background: rgba(12, 20, 34, 0.96);
        border: 1px solid #3df4ff;
        color: #eef6ff;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);
        transition: opacity 0.2s ease;
      }
      .v200-toast.is-good { border-color: #5be068; color: #c7ffd0; }
      .v200-toast.is-bad { border-color: #ff6262; color: #ffd0d0; }
      .v200-toast.is-out { opacity: 0; }
      @media (max-width: 600px) {
        .v200-shell { max-height: 96vh; }
        .v200-list { grid-template-columns: 1fr; }
        .v200-head { padding: 10px; }
        .v200-body { padding: 10px; }
      }
    `;
    document.head.appendChild(css);
  }

  function ensureOverlayEl() {
    if (typeof document === 'undefined') return null;
    injectStyles();
    let ov = document.getElementById('v200-world-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v200-world-overlay';
      ov.className = 'hidden';
      document.body.appendChild(ov);
    }
    return ov;
  }

  function renderWorldOverlay(account) {
    const ov = ensureOverlayEl();
    if (!ov || !account) return;
    _currentAccount = account;

    const clean = cleanUsername(account.username);
    const worlds = loadWorlds(clean);
    const singleWorlds = worlds.filter(w => w.mode === 'single');
    const multiWorlds = worlds.filter(w => w.mode === 'multi_host' || w.mode === 'multi_join');
    const dispName = account.isGuest ? 'Khách (Offline)' : (account.isAdmin ? `[GM] ${account.username}` : account.username);

    const renderSingleCard = (w) => {
      const m = readWorldSaveMeta(w.saveKey);
      const pr = getPresetDef(w.preset);
      const metaText = m.hasData
        ? `Lv.${m.lv} • 🐾 ${m.petCount} thú • Lưu: ${formatRelativeTime(m.savedAt || w.lastPlayedAt)}`
        : `Thế giới mới • Chưa tạo nhân vật`;
      return `<div class="v200-card" data-wid="${escHtml(w.id)}">
        <div class="v200-card-top">
          <div class="v200-card-name">🏕️ ${escHtml(w.name)}</div>
          <div class="v200-badges"><span class="v200-badge">${escHtml(pr.label)}</span></div>
        </div>
        <div class="v200-meta">${escHtml(metaText)}</div>
        <div class="v200-actions">
          <button type="button" class="v200-btn play" data-wact="play" data-wid="${escHtml(w.id)}">▶ Vào Chơi</button>
          <button type="button" class="v200-btn" data-wact="rename" data-wid="${escHtml(w.id)}">✏️ Đổi Tên</button>
          <button type="button" class="v200-btn cyan" data-wact="backup" data-wid="${escHtml(w.id)}">💾 Sao Lưu</button>
          <button type="button" class="v200-btn cyan" data-wact="clone" data-wid="${escHtml(w.id)}">📋 Nhân Bản</button>
          <button type="button" class="v200-btn danger" data-wact="delete" data-wid="${escHtml(w.id)}">🗑️ Xóa</button>
        </div>
      </div>`;
    };

    const renderMultiCard = (w) => {
      const m = readWorldSaveMeta(w.saveKey);
      const pr = getPresetDef(w.preset);
      const isHost = w.mode === 'multi_host';
      const metaText = m.hasData
        ? `Lv.${m.lv} • 🐾 ${m.petCount} thú • Lưu: ${formatRelativeTime(m.savedAt || w.lastPlayedAt)}`
        : `Phòng mới • Sẵn sàng kết nối P2P`;
      return `<div class="v200-card" data-wid="${escHtml(w.id)}">
        <div class="v200-card-top">
          <div class="v200-card-name">🌐 ${escHtml(w.name)}</div>
          <div class="v200-badges">
            <span class="v200-badge ${isHost ? 'host' : 'join'}">${isHost ? 'HOST' : 'JOIN'}</span>
            <span class="v200-badge code">${escHtml(w.roomCode)}</span>
            <span class="v200-badge">${escHtml(pr.label)}</span>
          </div>
        </div>
        <div class="v200-meta">${escHtml(metaText)}</div>
        <div class="v200-actions">
          <button type="button" class="v200-btn play" data-wact="play" data-wid="${escHtml(w.id)}">${isHost ? '🚀 Mở Phòng' : '🔗 Vào Phòng'}</button>
          <button type="button" class="v200-btn gold" data-wact="copy" data-code="${escHtml(w.roomCode)}">📋 Copy Mã</button>
          ${isHost ? `<button type="button" class="v200-btn cyan" data-wact="backup" data-wid="${escHtml(w.id)}">💾 Sao Lưu</button>` : ''}
          <button type="button" class="v200-btn" data-wact="rename" data-wid="${escHtml(w.id)}">✏️ Đổi Tên</button>
          <button type="button" class="v200-btn danger" data-wact="delete" data-wid="${escHtml(w.id)}">🗑️ Xóa</button>
        </div>
      </div>`;
    };

    const singleTabHtml = `
      <div class="v200-panel">
        <div class="v200-panel-title">+ Tạo Thế Giới Đơn Mới (Offline 100%)</div>
        <div class="v200-form-row">
          <input id="v200-sp-name" class="v200-input" type="text" maxlength="44" placeholder="Nhập tên thế giới (VD: Đảo Rồng Sinh Tồn)...">
          <select id="v200-sp-preset" class="v200-select">
            <option value="normal">Chuẩn 1x (EXP/Thu thập/Thuần hóa 1x)</option>
            <option value="casual">Thư Giãn 2x (EXP/Thu thập/Thuần hóa 2x)</option>
            <option value="hardcore">Hardcore 0.8x (Thử thách sinh tồn)</option>
          </select>
          <button type="button" id="v200-sp-create" class="v200-btn play">+ Tạo &amp; Vào Chơi</button>
        </div>
      </div>
      <div class="v200-panel">
        <div class="v200-panel-title">Danh Sách Thế Giới Chơi Đơn (${singleWorlds.length})</div>
        ${singleWorlds.length
          ? `<div class="v200-list">${singleWorlds.map(renderSingleCard).join('')}</div>`
          : `<div class="v200-empty">Chưa có thế giới chơi đơn nào. Hãy tạo thế giới đầu tiên ở trên!</div>`}
      </div>
    `;

    const defaultCode = genRoomCode();
    const multiTabHtml = `
      <div class="v200-panel">
        <div class="v200-panel-title">🚀 Tạo Phòng / Thế Giới Mới (Host Co-op P2P)</div>
        <div class="v200-form-row">
          <input id="v200-mp-name" class="v200-input" type="text" maxlength="44" placeholder="Tên thế giới Multiplayer...">
          <input id="v200-mp-code" class="v200-input v200-code-inp" type="text" maxlength="6" value="${defaultCode}" placeholder="MÃ 6 KÝ TỰ">
          <button type="button" id="v200-mp-gencode" class="v200-btn" title="Tạo mã ngẫu nhiên">🎲</button>
          <select id="v200-mp-preset" class="v200-select">
            <option value="normal">Chuẩn 1x</option>
            <option value="casual">Thư Giãn 2x</option>
            <option value="hardcore">Hardcore 0.8x</option>
          </select>
          <select id="v200-mp-respawn" class="v200-select" title="Thời gian chờ hồi sinh">
            <option value="0">Chờ hồi sinh: Tức thì (0s)</option>
            <option value="5" selected>Chờ hồi sinh: 5 giây</option>
            <option value="10">Chờ hồi sinh: 10 giây</option>
          </select>
          <button type="button" id="v200-mp-host" class="v200-btn play">🚀 Mở Phòng &amp; Vào Game</button>
        </div>
      </div>
      <div class="v200-panel">
        <div class="v200-panel-title">🔗 Tham Gia Thế Giới Bạn Bè (Join)</div>
        <div class="v200-form-row">
          <input id="v200-mp-join-code" class="v200-input v200-code-inp" type="text" maxlength="6" placeholder="MÃ PHÒNG">
          <input id="v200-mp-join-name" class="v200-input" type="text" maxlength="40" placeholder="Tên gợi nhớ (tuỳ chọn)...">
          <button type="button" id="v200-mp-join" class="v200-btn cyan">🔗 Tham Gia Ngay</button>
        </div>
      </div>
      <div class="v200-panel">
        <div class="v200-panel-title">Danh Sách Phòng / Thế Giới Multiplayer (${multiWorlds.length})</div>
        ${multiWorlds.length
          ? `<div class="v200-list">${multiWorlds.map(renderMultiCard).join('')}</div>`
          : `<div class="v200-empty">Chưa có phòng Multiplayer nào. Tạo phòng mới hoặc nhập mã 6 ký tự từ bạn bè!</div>`}
      </div>
    `;

    ov.innerHTML = `
      <div class="v200-shell">
        <div class="v200-head">
          <div class="v200-title-wrap">
            <h2>🌍 QUẢN LÝ THẾ GIỚI — KỶ NGUYÊN HOANG DÃ</h2>
            <div class="v200-acc-sub">Tài khoản: <b>${escHtml(dispName)}</b> • Mỗi thế giới có kho đồ, thú và doanh trại độc lập</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <button type="button" id="v200-restore-btn" class="v200-btn gold">📂 Khôi Phục Từ File (.json)</button>
            <input type="file" id="v200-restore-input" accept=".json,application/json" style="display:none">
            <button type="button" id="v200-logout-btn" class="v200-btn danger">🚪 Đăng Xuất / Đổi Tài Khoản</button>
          </div>
        </div>
        <div class="v200-tabs">
          <button type="button" class="v200-tab ${_activeTab === 'single' ? 'active' : ''}" data-v200-tab="single">🏕️ CHƠI ĐƠN (Offline)</button>
          <button type="button" class="v200-tab ${_activeTab === 'multi' ? 'active' : ''}" data-v200-tab="multi">🌐 CHƠI NHIỀU NGƯỜI (Co-op / P2P)</button>
        </div>
        <div class="v200-body">
          ${_activeTab === 'single' ? singleTabHtml : multiTabHtml}
        </div>
      </div>
    `;

    ov.classList.remove('hidden');
    const titleScreen = document.getElementById('title-screen');
    if (titleScreen) titleScreen.classList.add('hidden');

    // Gắn sự kiện Tab
    ov.querySelectorAll('[data-v200-tab]').forEach(btn => {
      btn.onclick = () => {
        _activeTab = btn.dataset.v200Tab;
        renderWorldOverlay(account);
      };
    });

    // Khôi phục thế giới từ file sao lưu (.json)
    const btnRestore = ov.querySelector('#v200-restore-btn');
    const inpRestore = ov.querySelector('#v200-restore-input');
    if (btnRestore && inpRestore) {
      btnRestore.onclick = () => {
        inpRestore.value = '';
        inpRestore.click();
      };
      inpRestore.onchange = () => {
        const file = inpRestore.files && inpRestore.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const res = importWorldBackup(account.username, reader.result);
          if (!res.ok) {
            showMiniToast(`⚠️ ${res.msg || 'Không thể khôi phục thế giới.'}`, 'bad');
            return;
          }
          if (res.world.mode === 'multi_host') _activeTab = 'multi';
          else _activeTab = 'single';
          showMiniToast(`✅ Đã khôi phục thành công thế giới mới "${res.world.name}"!`, 'good');
          renderWorldOverlay(account);
        };
        reader.onerror = () => {
          showMiniToast('⚠️ Lỗi đọc file sao lưu.', 'bad');
        };
        reader.readAsText(file);
      };
    }

    // Đăng xuất / Đổi tài khoản
    const btnLogout = ov.querySelector('#v200-logout-btn');
    if (btnLogout) {
      btnLogout.onclick = () => {
        if (KNG.Auth && typeof KNG.Auth.logout === 'function') KNG.Auth.logout();
        KNG.ActiveWorld = null;
        _deferAutoSession = false;
        safeStorageRemove(typeof sessionStorage !== 'undefined' ? sessionStorage : null, LAUNCH_SESSION_KEY);
        ov.classList.add('hidden');
        if (titleScreen) titleScreen.classList.remove('hidden');
        showMiniToast('Đã đăng xuất. Hãy chọn hoặc đăng nhập tài khoản khác.', 'info');
      };
    }

    // Tạo thế giới Chơi Đơn mới
    const btnSpCreate = ov.querySelector('#v200-sp-create');
    if (btnSpCreate) {
      btnSpCreate.onclick = () => {
        const nameEl = ov.querySelector('#v200-sp-name');
        const preEl = ov.querySelector('#v200-sp-preset');
        const w = createSingleWorld(account.username, nameEl ? nameEl.value : '', preEl ? preEl.value : 'normal');
        launchWorld(account, w);
      };
    }

    // Sinh mã phòng ngẫu nhiên
    const btnGen = ov.querySelector('#v200-mp-gencode');
    if (btnGen) {
      btnGen.onclick = () => {
        const codeEl = ov.querySelector('#v200-mp-code');
        if (codeEl) codeEl.value = genRoomCode();
      };
    }

    // Mở phòng Host mới
    const btnMpHost = ov.querySelector('#v200-mp-host');
    if (btnMpHost) {
      btnMpHost.onclick = () => {
        const nameEl = ov.querySelector('#v200-mp-name');
        const codeEl = ov.querySelector('#v200-mp-code');
        const preEl = ov.querySelector('#v200-mp-preset');
        const rspEl = ov.querySelector('#v200-mp-respawn');
        const rawCode = cleanRoomCode(codeEl ? codeEl.value : '');
        if (codeEl && codeEl.value.trim() && rawCode.length !== 6) {
          showMiniToast('Mã phòng phải gồm đúng 6 ký tự chữ/số (hoặc để trống tự sinh)!', 'bad');
          return;
        }
        const respawnDelaySec = rspEl ? Number(rspEl.value) : 5;
        const w = createMultiHostWorld(account.username, nameEl ? nameEl.value : '', rawCode, preEl ? preEl.value : 'normal', respawnDelaySec);
        launchWorld(account, w);
      };
    }

    // Tham gia phòng Bạn Bè (Join)
    const btnMpJoin = ov.querySelector('#v200-mp-join');
    if (btnMpJoin) {
      btnMpJoin.onclick = () => {
        const codeEl = ov.querySelector('#v200-mp-join-code');
        const nameEl = ov.querySelector('#v200-mp-join-name');
        const code = cleanRoomCode(codeEl ? codeEl.value : '');
        if (code.length !== 6) {
          showMiniToast('Vui lòng nhập đúng Mã Phòng 6 ký tự!', 'bad');
          return;
        }
        const w = upsertMultiJoinWorld(account.username, code, nameEl ? nameEl.value : '');
        if (w) launchWorld(account, w);
      };
    }

    // Các nút trên từng thẻ thế giới
    ov.querySelectorAll('[data-wact]').forEach(btn => {
      btn.onclick = () => {
        const act = btn.dataset.wact;
        const wid = btn.dataset.wid;
        if (act === 'copy') {
          copyToClipboard(btn.dataset.code || '', 'mã phòng');
          return;
        }
        const curList = loadWorlds(account.username);
        const target = curList.find(x => x.id === wid);
        if (!target) return;

        if (act === 'play') {
          launchWorld(account, target);
        } else if (act === 'backup') {
          exportWorldBackup(account.username, wid);
        } else if (act === 'rename') {
          const next = typeof prompt === 'function' ? prompt('Nhập tên mới cho thế giới:', target.name) : null;
          if (next && next.trim()) {
            renameWorld(account.username, wid, next);
            renderWorldOverlay(account);
          }
        } else if (act === 'clone') {
          const cloned = cloneSingleWorld(account.username, wid);
          if (cloned) {
            showMiniToast(`📋 Đã nhân bản thành "${cloned.name}"!`, 'good');
            renderWorldOverlay(account);
          }
        } else if (act === 'delete') {
          const warn = target.id === 'legacy_main'
            ? `⚠️ CẢNH BÁO: "${target.name}" chứa dữ liệu lưu cũ của tài khoản!\nBạn chắc chắn muốn xóa vĩnh viễn thế giới này?`
            : `Bạn chắc chắn muốn xóa thế giới "${target.name}"? Dữ liệu lưu của thế giới này sẽ bị xóa vĩnh viễn.`;
          if (typeof confirm === 'function' && !confirm(warn)) return;
          deleteWorld(account.username, wid);
          showMiniToast(`🗑️ Đã xóa "${target.name}".`, 'info');
          renderWorldOverlay(account);
        }
      };
    });
  }

  // ==========================================================================
  // 5. CHẶN LUỒNG ĐĂNG NHẬP TRÊN #title-screen (CAPTURE PHASE, KHÔNG SỬA game.js)
  // ==========================================================================
  function bindTitleScreenInterceptors() {
    if (typeof document === 'undefined' || !KNG.Auth) return;
    const Auth = KNG.Auth;
    const authMsg = document.getElementById('auth-msg');
    const setMsg = (m) => { if (authMsg) authMsg.textContent = m || ''; };

    const handleLoginFlow = (ev) => {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const uEl = document.getElementById('login-user');
      const pEl = document.getElementById('login-pass');
      const rEl = document.getElementById('login-remember');
      const r = Auth.login(uEl ? uEl.value : '', pEl ? pEl.value : '');
      setMsg(r.msg);
      if (r.ok) {
        if (Auth.saveCredential) Auth.saveCredential(r.account.username, pEl ? pEl.value : '', !!(rEl && rEl.checked));
        renderWorldOverlay(r.account);
      }
    };

    const loginForm = document.getElementById('auth-panel-login');
    if (loginForm && !loginForm._v200Bound) {
      loginForm._v200Bound = true;
      loginForm.addEventListener('submit', handleLoginFlow, true);
    }
    const btnLogin = document.getElementById('btn-do-login');
    if (btnLogin && !btnLogin._v200Bound) {
      btnLogin._v200Bound = true;
      btnLogin.addEventListener('click', handleLoginFlow, true);
    }

    const btnReg = document.getElementById('btn-do-register');
    if (btnReg && !btnReg._v200Bound) {
      btnReg._v200Bound = true;
      btnReg.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const ru = (document.getElementById('reg-user') || {}).value || '';
        const rp = (document.getElementById('reg-pass') || {}).value || '';
        const re = (document.getElementById('reg-email') || {}).value || '';
        const r = Auth.register(ru, rp, re);
        setMsg(r.msg);
        if (r.ok) {
          if (Auth.saveCredential) Auth.saveCredential(r.account.username, rp, true);
          if (typeof alert === 'function') {
            alert(`ĐĂNG KÝ THÀNH CÔNG!\n\nHãy lưu lại MÃ KHÔI PHỤC 6 SỐ của bạn:\n👉 ${r.pin}\n(Dùng cùng Email để đặt lại mật khẩu khi Offline)`);
          }
          renderWorldOverlay(r.account);
        }
      }, true);
    }

    const btnGuest = document.getElementById('btn-start-guest');
    if (btnGuest && !btnGuest._v200Bound) {
      btnGuest._v200Bound = true;
      btnGuest.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const r = Auth.loginGuest();
        if (r && r.ok) renderWorldOverlay(r.account);
      }, true);
    }

    // Chặn click trên chip tài khoản đã lưu (#saved-creds-wrap)
    const credsWrap = document.getElementById('saved-creds-wrap');
    if (credsWrap && !credsWrap._v200Bound) {
      credsWrap._v200Bound = true;
      credsWrap.addEventListener('click', (ev) => {
        if (ev.target && ev.target.dataset && ev.target.dataset.credDel) return;
        const chip = ev.target && ev.target.closest ? ev.target.closest('[data-cred-u]') : null;
        if (!chip) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const list = Auth.getSavedCredentials ? Auth.getSavedCredentials() : [];
        const entry = list.find(x => x.username === chip.dataset.credU);
        if (!entry) return;
        const r = Auth.login(entry.username, entry.password);
        setMsg(r.msg);
        if (r.ok) {
          if (Auth.saveCredential) Auth.saveCredential(entry.username, entry.password, true);
          renderWorldOverlay(r.account);
        }
      }, true);
    }
  }

  // ==========================================================================
  // 6. BADGE HUD & NÚT "🌍 LƯU & ĐỔI THẾ GIỚI" TRONG CÀI ĐẶT
  // ==========================================================================
  function renderHudWorldBadge() {
    if (typeof document === 'undefined' || !KNG.ActiveWorld) return;
    injectStyles();
    let badge = document.getElementById('v200-world-hud-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'v200-world-hud-badge';
      document.body.appendChild(badge);
    }
    const aw = KNG.ActiveWorld;
    if (aw.mode === 'single') {
      badge.className = '';
      badge.textContent = `🏕️ Chơi Đơn • ${aw.name}`;
      badge.title = 'Đang ở chế độ Chơi Đơn (Offline 100%)';
      badge.onclick = null;
    } else {
      badge.className = 'is-multi';
      badge.textContent = `🌐 Phòng: ${aw.roomCode} (${aw.mode === 'multi_host' ? 'HOST' : 'JOIN'})`;
      badge.title = 'Nhấn để sao chép Mã Phòng gửi bạn bè';
      badge.onclick = () => copyToClipboard(aw.roomCode, 'mã phòng');
    }
  }

  function installSettingsSwitchButtonObserver() {
    if (typeof document === 'undefined' || _settingsObserver) return;
    const body = document.getElementById('modal-content');
    if (!body) return;

    const injectSwitchBtn = () => {
      const ov = document.getElementById('modal-overlay');
      if (!ov || ov.classList.contains('hidden')) return;
      const titleEl = document.getElementById('modal-title');
      const isSettings = !!(body.querySelector('.settings-tabs') || (titleEl && titleEl.textContent.indexOf('Cài Đặt') !== -1));
      if (!isSettings || body.querySelector('#v200-switch-world-btn')) return;

      const wrap = document.createElement('div');
      wrap.style.cssText = 'margin-top:10px;padding-top:8px;border-top:1px solid rgba(90,130,175,0.35);display:flex;justify-content:center;';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v200-switch-world-btn';
      btn.className = 'pixel-btn cyan';
      btn.textContent = '🌍 Lưu & Đổi Thế Giới (Về Menu Thế Giới)';
      btn.onclick = () => {
        // Kích hoạt lưu an toàn qua pagehide/beforeunload rồi xóa launch ticket để mở lại Menu Thế Giới
        const ss = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
        safeStorageRemove(ss, LAUNCH_SESSION_KEY);
        try { window.dispatchEvent(new Event('beforeunload')); } catch (_) {}
        if (typeof location !== 'undefined' && typeof location.reload === 'function') {
          location.reload();
        }
      };
      wrap.appendChild(btn);
      body.appendChild(wrap);
    };

    _settingsObserver = new MutationObserver(injectSwitchBtn);
    _settingsObserver.observe(body, { childList: true });
  }

  // ==========================================================================
  // 7. KHỞI ĐỘNG SAU KHI DOM SẴN SÀNG
  // ==========================================================================
  function onDomReady() {
    injectStyles();
    bindTitleScreenInterceptors();
    installSettingsSwitchButtonObserver();

    if (KNG.ActiveWorld) {
      renderHudWorldBadge();
      return;
    }

    // Nếu đã có phiên đăng nhập trước đó -> hiện ngay màn hình chọn thế giới #v200-world-overlay
    if (_deferAutoSession && _origGetSavedSession) {
      const realAcc = _origGetSavedSession();
      if (realAcc && realAcc.username) {
        renderWorldOverlay(realAcc);
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
    } else {
      onDomReady();
    }
  }

  // Xuất API công khai
  KNG.WorldManagerV200 = {
    version: VERSION,
    _installed: true,
    PRESETS,
    loadWorlds,
    saveWorlds,
    readWorldSaveMeta,
    createSingleWorld,
    createMultiHostWorld,
    upsertMultiJoinWorld,
    renameWorld,
    getWorldAdmins,
    setWorldAdmins,
    getWorldRespawnDelay,
    setWorldRespawnDelay,
    cloneSingleWorld,
    deleteWorld,
    exportWorldBackup,
    importWorldBackup,
    launchWorld,
    openWorldMenu: (acc) => renderWorldOverlay(acc || _currentAccount || (_origGetSavedSession && _origGetSavedSession()))
  };
})(typeof window !== 'undefined' ? window : globalThis);