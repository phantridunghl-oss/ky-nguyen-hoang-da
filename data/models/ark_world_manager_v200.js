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

  const DEFAULT_RATES = {
    // Tab 1 — Tiến Độ & Tài Nguyên
    exp: 1.0,
    harvest: 1.0,
    resourceRespawn: 1.0,
    smeltSpeed: 1.0,
    craftSpeed: 1.0,
    lootQuality: 1.0,
    // Tab 2 — Chiến Đấu & Sinh Tồn
    playerDmg: 1.0,
    tamedDmg: 1.0,
    wildDmg: 1.0,
    hungerDrain: 1.0,
    staminaDrain: 1.0,
    weightMult: 1.0,
    durabilityDrain: 1.0,
    // Tab 3 — Thuần Hóa & Sinh Sản
    tame: 1.0,
    hatchSpeed: 1.0,
    matureSpeed: 1.0,
    matingSpeed: 1.0,
    mutationRate: 1.0,
    torporDrain: 1.0,
    // Tab 4 — Thế Giới & Quy Tắc
    dinoCount: 1.0,
    daySpeed: 1.0,
    spoilTime: 1.0
  };
  const DEFAULT_SETTINGS = {
    wildMaxLevel: 500,
    keepInvOnDeath: true,
    harshWeather: true,
    worldEvents: true,
    instantRespawn: false,
    wildFleeOnTorpor: true
  };
  const RATE_DEFS = [
    // Tab 1
    { tab: 'prog', key: 'exp',             label: '📈 Hệ số EXP',                min: 0.2,  max: 10.0, step: 0.1 },
    { tab: 'prog', key: 'harvest',         label: '🪓 Hệ số Thu Hoạch',          min: 0.2,  max: 10.0, step: 0.1 },
    { tab: 'prog', key: 'resourceRespawn', label: '🌱 Tốc độ Hồi Tài Nguyên',    min: 0.2,  max: 5.0,  step: 0.1 },
    { tab: 'prog', key: 'smeltSpeed',      label: '🔥 Tốc độ Nung Lò & Nấu Ăn',  min: 0.5,  max: 10.0, step: 0.1 },
    { tab: 'prog', key: 'craftSpeed',      label: '⚒️ Tốc độ Chế Tạo',           min: 0.5,  max: 10.0, step: 0.1 },
    { tab: 'prog', key: 'lootQuality',     label: '💎 Chất lượng / Rơi Đồ Hiếm', min: 0.5,  max: 5.0,  step: 0.1 },
    // Tab 2
    { tab: 'combat', key: 'playerDmg',       label: '⚔️ Sát thương Người Chơi',    min: 0.2, max: 5.0,  step: 0.05 },
    { tab: 'combat', key: 'tamedDmg',        label: '🐾 Sát thương Thú Đã Thuần',  min: 0.2, max: 5.0,  step: 0.05 },
    { tab: 'combat', key: 'wildDmg',         label: '🦖 Sát thương Quái Hoang Dã', min: 0.2, max: 5.0,  step: 0.05 },
    { tab: 'combat', key: 'hungerDrain',     label: '🍖 Tốc độ Tụt Đói',           min: 0.0, max: 3.0,  step: 0.05, zeroLabel: '0.0x (Tắt)' },
    { tab: 'combat', key: 'staminaDrain',    label: '⚡ Tốc độ Tụt Thể Lực',       min: 0.0, max: 3.0,  step: 0.05, zeroLabel: '0.0x (Tắt)' },
    { tab: 'combat', key: 'weightMult',      label: '⚖️ Hệ số Tải Trọng Mang Vác', min: 0.5, max: 10.0, step: 0.1 },
    { tab: 'combat', key: 'durabilityDrain', label: '🛡️ Độ Hao Mòn Trang Bị',      min: 0.0, max: 3.0,  step: 0.05, zeroLabel: '0.0x (Tắt)' },
    // Tab 3
    { tab: 'tame', key: 'tame',         label: '🍖 Tốc độ Thuần Hóa',        min: 0.5, max: 15.0, step: 0.1 },
    { tab: 'tame', key: 'hatchSpeed',   label: '🥚 Tốc độ Ấp Trứng',         min: 0.5, max: 20.0, step: 0.1 },
    { tab: 'tame', key: 'matureSpeed',  label: '🐣 Tốc độ Lớn Thú Non',      min: 0.5, max: 20.0, step: 0.1 },
    { tab: 'tame', key: 'matingSpeed',  label: '💕 Tốc độ Hồi Phối Giống',   min: 0.5, max: 10.0, step: 0.1 },
    { tab: 'tame', key: 'mutationRate', label: '🧬 Tỉ lệ Đột Biến Chỉ Số',   min: 0.5, max: 5.0,  step: 0.1 },
    { tab: 'tame', key: 'torporDrain',  label: '💫 Tốc độ Hồi Choáng Quái',  min: 0.3, max: 3.0,  step: 0.05 },
    // Tab 4
    { tab: 'world', key: 'dinoCount', label: '🦕 Mật độ Sinh Vật Hoang Dã',   min: 0.4,  max: 2.5,  step: 0.1 },
    { tab: 'world', key: 'daySpeed',  label: '☀️ Tốc độ Chu Kỳ Ngày / Đêm',   min: 0.25, max: 4.0,  step: 0.05 },
    { tab: 'world', key: 'spoilTime', label: '🧊 Thời gian Bảo Quản Thức Ăn', min: 0.5,  max: 10.0, step: 0.1 }
  ];
  const PROP_TABS = [
    { id: 'prog',   label: '⛏ Tiến Độ & TN' },
    { id: 'combat', label: '⚔ Chiến Đấu & ST' },
    { id: 'tame',   label: '🥚 Thuần & Sinh Sản' },
    { id: 'world',  label: '🌍 Thế Giới & Luật' }
  ];
  const PRESETS = {
    relaxed: {
      id: 'relaxed', label: 'Thư Giãn',
      rates: {
        exp: 2.0, harvest: 2.0, resourceRespawn: 2.0, smeltSpeed: 2.5, craftSpeed: 2.5, lootQuality: 1.5,
        playerDmg: 1.3, tamedDmg: 1.3, wildDmg: 0.7, hungerDrain: 0.6, staminaDrain: 0.6, weightMult: 2.0, durabilityDrain: 0.5,
        tame: 3.0, hatchSpeed: 3.0, matureSpeed: 3.0, matingSpeed: 2.5, mutationRate: 1.5, torporDrain: 0.75,
        dinoCount: 1.0, daySpeed: 1.0, spoilTime: 2.0
      },
      settings: { wildMaxLevel: 300, keepInvOnDeath: true, harshWeather: false, worldEvents: true, instantRespawn: true, wildFleeOnTorpor: true }
    },
    standard: {
      id: 'standard', label: 'Chuẩn',
      rates: Object.assign({}, DEFAULT_RATES),
      settings: Object.assign({}, DEFAULT_SETTINGS)
    },
    challenge: {
      id: 'challenge', label: 'Thử Thách',
      rates: {
        exp: 0.8, harvest: 0.8, resourceRespawn: 0.8, smeltSpeed: 0.85, craftSpeed: 0.9, lootQuality: 1.2,
        playerDmg: 0.85, tamedDmg: 0.85, wildDmg: 1.5, hungerDrain: 1.35, staminaDrain: 1.3, weightMult: 0.85, durabilityDrain: 1.35,
        tame: 0.8, hatchSpeed: 1.0, matureSpeed: 1.0, matingSpeed: 0.85, mutationRate: 1.0, torporDrain: 1.3,
        dinoCount: 1.25, daySpeed: 1.0, spoilTime: 0.75
      },
      settings: { wildMaxLevel: 500, keepInvOnDeath: false, harshWeather: true, worldEvents: true, instantRespawn: false, wildFleeOnTorpor: true }
    },
    custom: {
      id: 'custom', label: 'Tùy Chỉnh',
      rates: Object.assign({}, DEFAULT_RATES),
      settings: Object.assign({}, DEFAULT_SETTINGS)
    }
  };
  // Tương thích ngược tên preset cũ
  const PRESET_ALIASES = { normal: 'standard', casual: 'relaxed', hardcore: 'challenge' };
  const ALLOWED_WILD_CAPS = [150, 300, 450, 500, 750, 1000];
  const HERO_ICONS = { hunter: '🏹', beastmaster: '🐾', engineer: '⚙️', vanguard: '🛡️' };
  const HERO_ROLES = {
    hunter: 'Cung thủ / Bắn tỉa linh hoạt',
    beastmaster: 'Thuần hóa / Dẫn đàn thú',
    engineer: 'Cơ khí / Vũ khí & Trụ bắn',
    vanguard: 'Cận chiến / Chống chịu cao'
  };

  function clampNum(v, lo, hi, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.round(Math.max(lo, Math.min(hi, n)) * 100) / 100;
  }

  function normalizeRates(raw, presetId) {
    const pr = getPresetDef(presetId);
    const src = (raw && typeof raw === 'object') ? raw : {};
    const out = {};
    const legacyBreed = Number.isFinite(Number(src.breed)) ? Number(src.breed) : undefined;
    const legacyDrain = Number.isFinite(Number(src.drain)) ? Number(src.drain) : undefined;
    const legacyPlayerDmg = Number.isFinite(Number(src.playerDmg)) ? Number(src.playerDmg) : undefined;
    RATE_DEFS.forEach(d => {
      let v = src[d.key];
      if (v === undefined || v === null || !Number.isFinite(Number(v))) {
        if (d.key === 'tamedDmg' && legacyPlayerDmg !== undefined) v = legacyPlayerDmg;
        else if ((d.key === 'hungerDrain' || d.key === 'staminaDrain') && legacyDrain !== undefined) v = legacyDrain;
        else if ((d.key === 'hatchSpeed' || d.key === 'matureSpeed' || d.key === 'matingSpeed') && legacyBreed !== undefined) v = legacyBreed;
        else v = pr.rates[d.key] !== undefined ? pr.rates[d.key] : DEFAULT_RATES[d.key];
      }
      out[d.key] = clampNum(v, d.min, d.max, pr.rates[d.key] !== undefined ? pr.rates[d.key] : DEFAULT_RATES[d.key]);
    });
    // Alias tương thích ngược cho code cũ
    out.breed = out.hatchSpeed;
    out.drain = out.hungerDrain;
    return out;
  }

  function normalizeSettings(raw, presetId, fallbackRespawnDelay) {
    const pr = getPresetDef(presetId);
    const src = (raw && typeof raw === 'object') ? raw : {};
    const rawCap = Number(src.wildMaxLevel);
    const wildMaxLevel = ALLOWED_WILD_CAPS.indexOf(rawCap) !== -1 ? rawCap : pr.settings.wildMaxLevel;
    return {
      wildMaxLevel,
      keepInvOnDeath: typeof src.keepInvOnDeath === 'boolean' ? src.keepInvOnDeath : pr.settings.keepInvOnDeath,
      harshWeather: typeof src.harshWeather === 'boolean' ? src.harshWeather : pr.settings.harshWeather,
      worldEvents: typeof src.worldEvents === 'boolean' ? src.worldEvents : pr.settings.worldEvents,
      instantRespawn: typeof src.instantRespawn === 'boolean' ? src.instantRespawn : (fallbackRespawnDelay === 0 ? true : pr.settings.instantRespawn),
      wildFleeOnTorpor: typeof src.wildFleeOnTorpor === 'boolean' ? src.wildFleeOnTorpor : (pr.settings.wildFleeOnTorpor !== undefined ? pr.settings.wildFleeOnTorpor : true)
    };
  }

  function normalizeWorldConfig(w) {
    if (!w || typeof w !== 'object') return w;
    const rawPre = PRESET_ALIASES[w.preset] || w.preset || 'standard';
    const presetId = PRESETS[rawPre] ? rawPre : 'standard';
    const rDelay = normalizeRespawnDelay(w.respawnDelaySec, w.mode === 'single' ? 0 : 5);
    return Object.assign({}, w, {
      preset: presetId,
      rates: normalizeRates(w.rates, presetId),
      settings: normalizeSettings(w.settings, presetId, w.mode === 'single' ? (w.settings && w.settings.instantRespawn ? 0 : 5) : rDelay),
      worldAdmins: Array.isArray(w.worldAdmins) ? w.worldAdmins.filter(x => typeof x === 'string' && x.trim()).slice(0, 30) : [],
      respawnDelaySec: rDelay
    });
  }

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
    const key = PRESET_ALIASES[presetId] || presetId || 'standard';
    return PRESETS[key] || PRESETS.standard;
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
            .map(w => normalizeWorldConfig(w));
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
        list.unshift(normalizeWorldConfig({
          id: 'legacy_main',
          name: 'Thế Giới Chính (Dữ liệu cũ)',
          mode: 'single',
          saveKey: legacyKey,
          roomCode: '',
          preset: 'standard',
          rates: Object.assign({}, DEFAULT_RATES),
          settings: Object.assign({}, DEFAULT_SETTINGS),
          worldAdmins: [],
          respawnDelaySec: 0,
          createdAt: meta.savedAt || Date.now(),
          lastPlayedAt: meta.savedAt || Date.now()
        }));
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

  function createSingleWorld(username, name, presetId, customConfig) {
    const clean = cleanUsername(username);
    const list = loadWorlds(clean);
    const preset = getPresetDef(presetId);
    const id = genWorldId();
    const cfg = customConfig || {};
    const finalPreset = PRESETS[cfg.preset] ? cfg.preset : preset.id;
    const world = normalizeWorldConfig({
      id,
      name: String(name || '').trim() || `Thế Giới Đơn #${list.filter(w => w.mode === 'single').length + 1}`,
      mode: 'single',
      saveKey: `kng_save_${clean}__sp_${id}`,
      roomCode: '',
      preset: finalPreset,
      rates: cfg.rates ? cfg.rates : Object.assign({}, preset.rates),
      settings: cfg.settings ? cfg.settings : Object.assign({}, preset.settings),
      worldAdmins: [],
      respawnDelaySec: (cfg.settings && cfg.settings.instantRespawn) ? 0 : 0,
      createdAt: Date.now(),
      lastPlayedAt: 0
    });
    list.unshift(world);
    saveWorlds(clean, list);
    return world;
  }

  function normalizeRespawnDelay(val, fallback) {
    const n = Number(val);
    if (n === 0 || n === 5 || n === 10) return n;
    return fallback;
  }

  function createMultiHostWorld(username, name, roomCodeInput, presetId, respawnDelaySec, customConfig) {
    const clean = cleanUsername(username);
    const list = loadWorlds(clean);
    const preset = getPresetDef(presetId);
    const id = genWorldId();
    const code = cleanRoomCode(roomCodeInput);
    const finalCode = code.length === 6 ? code : genRoomCode();
    const cfg = customConfig || {};
    const finalPreset = PRESETS[cfg.preset] ? cfg.preset : preset.id;
    const rDelay = (cfg.settings && cfg.settings.instantRespawn) ? 0 : normalizeRespawnDelay(respawnDelaySec, 5);
    const world = normalizeWorldConfig({
      id,
      name: String(name || '').trim() || `Phòng Co-op ${finalCode}`,
      mode: 'multi_host',
      saveKey: `kng_save_${clean}__mp_${id}`,
      roomCode: finalCode,
      preset: finalPreset,
      rates: cfg.rates ? cfg.rates : Object.assign({}, preset.rates),
      settings: cfg.settings ? cfg.settings : Object.assign({}, preset.settings),
      worldAdmins: [],
      respawnDelaySec: rDelay,
      createdAt: Date.now(),
      lastPlayedAt: 0
    });
    list.unshift(world);
    saveWorlds(clean, list);
    return world;
  }

  function updateWorldConfig(username, worldId, patch) {
    const clean = cleanUsername(username);
    const list = loadWorlds(clean);
    const idx = list.findIndex(x => x.id === worldId);
    if (idx < 0) return null;
    const cur = list[idx];
    const nextPreset = (patch.preset && PRESETS[patch.preset]) ? patch.preset : (cur.preset || 'standard');
    const updated = normalizeWorldConfig(Object.assign({}, cur, {
      preset: nextPreset,
      rates: patch.rates || cur.rates,
      settings: patch.settings || cur.settings,
      respawnDelaySec: (patch.settings && patch.settings.instantRespawn) ? 0 : (cur.respawnDelaySec || (cur.mode === 'single' ? 0 : 5))
    }));
    list[idx] = updated;
    saveWorlds(clean, list);
    if (KNG.ActiveWorld && KNG.ActiveWorld.id === worldId) {
      KNG.ActiveWorld.preset = updated.preset;
      KNG.ActiveWorld.rates = Object.assign({}, updated.rates);
      KNG.ActiveWorld.settings = Object.assign({}, updated.settings);
      KNG.ActiveWorld.respawnDelaySec = updated.respawnDelaySec;
    }
    return updated;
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
    const copy = normalizeWorldConfig({
      id: newId,
      name: `${src.name} (Bản sao)`.slice(0, 52),
      mode: 'single',
      saveKey: newSaveKey,
      roomCode: '',
      preset: src.preset || 'standard',
      rates: Object.assign({}, DEFAULT_RATES, src.rates || {}),
      settings: Object.assign({}, DEFAULT_SETTINGS, src.settings || {}),
      worldAdmins: sanitizeAdminList(src.worldAdmins),
      respawnDelaySec: normalizeRespawnDelay(src.respawnDelaySec, 0),
      createdAt: Date.now(),
      lastPlayedAt: Date.now()
    });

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
        preset: world.preset || 'standard',
        rates: normalizeRates(world.rates, world.preset),
        settings: normalizeSettings(world.settings, world.preset, world.respawnDelaySec),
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
    const settingsSrc = (meta.settings && typeof meta.settings === 'object') ? meta.settings : preset.settings;
    const world = normalizeWorldConfig({
      id: newId,
      name: `${baseName} (Khôi Phục)`.slice(0, 52),
      mode: isHost ? 'multi_host' : 'single',
      saveKey: newSaveKey,
      roomCode: isHost ? genRoomCode() : '',
      preset: preset.id,
      rates: normalizeRates(ratesSrc, preset.id),
      settings: normalizeSettings(settingsSrc, preset.id, isHost ? 5 : 0),
      worldAdmins: sanitizeAdminList(meta.worldAdmins),
      respawnDelaySec: normalizeRespawnDelay(meta.respawnDelaySec, isHost ? 5 : 0),
      createdAt: Date.now(),
      lastPlayedAt: Number(meta.lastPlayedAt) || 0
    });

    const list = loadWorlds(clean);
    list.unshift(world);
    saveWorlds(clean, list);
    return { ok: true, world };
  }

  function launchWorld(account, world, opts) {
    if (!account || !world) return;
    opts = opts || {};
    const clean = cleanUsername(account.username);
    const list = loadWorlds(clean);
    const item = list.find(w => w.id === world.id);
    const target = normalizeWorldConfig(item || world);
    // Nếu thế giới chưa có save nhân vật và chưa chọn tướng -> mở giao diện Chọn 1 trong 4 Tướng!
    if (!opts.skipHeroPicker && !opts.starterHeroId) {
      const meta = readWorldSaveMeta(target.saveKey);
      if (!meta.hasData) {
        openHeroPickerModal(account, target, (chosenHeroId) => {
          launchWorld(account, target, { skipHeroPicker: true, starterHeroId: chosenHeroId });
        });
        return;
      }
    }
    if (item) {
      item.lastPlayedAt = Date.now();
      if (opts.starterHeroId) item.starterHeroId = opts.starterHeroId;
      saveWorlds(clean, list);
    }
    const payload = Object.assign({}, normalizeWorldConfig(item || target), {
      starterHeroId: opts.starterHeroId || target.starterHeroId || null,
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
      .v200-props-wrap {
        margin-top: 8px;
        border: 1px solid rgba(90, 140, 195, 0.35);
        border-radius: 7px;
        background: rgba(9, 15, 26, 0.72);
        padding: 8px 10px;
      }
      .v200-props-wrap summary {
        cursor: pointer;
        font-size: 12px;
        font-weight: 800;
        color: #8eeeff;
        user-select: none;
        list-style: none;
      }
      .v200-preset-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin: 8px 0;
      }
      .v200-preset-btn {
        flex: 1 1 88px;
        min-height: 34px;
        padding: 5px 8px;
        border-radius: 6px;
        border: 1px solid #3c5d82;
        background: rgba(18, 30, 48, 0.9);
        color: #c9def5;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        touch-action: manipulation;
      }
      .v200-preset-btn.active {
        border-color: #3df4ff;
        background: rgba(24, 92, 126, 0.85);
        color: #fff;
      }
      .v200-prop-tabs {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 5px;
        margin: 8px 0;
      }
      .v200-prop-tab {
        min-height: 34px;
        padding: 5px 6px;
        border-radius: 6px;
        border: 1px solid #38587b;
        background: rgba(15, 25, 42, 0.92);
        color: #b7d2ee;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        touch-action: manipulation;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .v200-prop-tab.active {
        border-color: #ffd35c;
        background: linear-gradient(180deg, rgba(66, 56, 24, 0.95), rgba(40, 34, 14, 0.95));
        color: #fff3c4;
      }
      .v200-prop-pane { display: none; }
      .v200-prop-pane.active { display: block; }
      .v200-sliders-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px 14px;
        margin-top: 6px;
      }
      @media (max-width: 520px) and (orientation: portrait) {
        .v200-sliders-grid { grid-template-columns: 1fr; }
        .v200-prop-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .v200-reset-btn {
        min-height: 34px;
        padding: 5px 10px;
        font-size: 11px;
        font-weight: 800;
        border-radius: 6px;
        border: 1px solid #f59e0b;
        background: rgba(120, 53, 15, 0.72);
        color: #fde68a;
        cursor: pointer;
        touch-action: manipulation;
      }
      .v200-slider-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: 11.5px;
        color: #cfe3f8;
      }
      .v200-slider-item label {
        display: flex;
        justify-content: space-between;
        font-weight: 700;
      }
      .v200-slider-item input[type=range] {
        width: 100%;
        accent-color: #3df4ff;
        height: 22px;
        cursor: pointer;
      }
      .v200-toggles-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
        gap: 6px;
        margin-top: 8px;
      }
      .v200-toggle {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 6px 8px;
        border-radius: 6px;
        border: 1px solid rgba(86, 130, 178, 0.35);
        background: rgba(15, 25, 42, 0.8);
        font-size: 11.5px;
        font-weight: 700;
        color: #d9ebff;
        cursor: pointer;
        user-select: none;
        touch-action: manipulation;
      }
      .v200-toggle input { width: 16px; height: 16px; accent-color: #5be068; }
      .v200-cap-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
        font-size: 11.5px;
        font-weight: 700;
        color: #ffd978;
      }
      .v200-submodal {
        position: fixed;
        inset: 0;
        z-index: 98000;
        background: rgba(5, 9, 16, 0.88);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
      }
      .v200-submodal-card {
        width: 100%;
        max-width: 720px;
        max-height: 92vh;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        background: linear-gradient(180deg, #131e30, #0c1422);
        border: 2px solid #3df4ff;
        border-radius: 10px;
        padding: 14px;
        color: #eef6ff;
      }
      .v200-hero-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 10px;
        margin: 12px 0;
      }
      .v200-hero-card {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 10px;
        border-radius: 8px;
        border: 2px solid #35547a;
        background: rgba(16, 26, 44, 0.94);
        cursor: pointer;
        text-align: center;
        touch-action: manipulation;
        transition: transform 0.1s ease, border-color 0.1s ease;
      }
      .v200-hero-card.selected {
        border-color: #ffd35c;
        background: linear-gradient(180deg, rgba(40, 56, 86, 0.96), rgba(22, 34, 54, 0.98));
        transform: translateY(-2px);
      }
      .v200-hero-ico { font-size: 32px; line-height: 1.1; }
      .v200-hero-name { font-size: 13px; font-weight: 800; color: #fff; }
      .v200-hero-role { font-size: 10.5px; color: #8beeff; font-weight: 700; }
      .v200-hero-stats { font-size: 10.5px; color: #cde0f5; line-height: 1.45; background: rgba(8,14,24,0.65); border-radius: 5px; padding: 5px; }
      .v200-hero-skill { font-size: 10.5px; color: #ffd978; line-height: 1.35; }
      @media (max-width: 600px) {
        .v200-shell { max-height: 96vh; }
        .v200-list { grid-template-columns: 1fr; }
        .v200-head { padding: 10px; }
        .v200-body { padding: 10px; }
        .v200-hero-grid { grid-template-columns: repeat(2, 1fr); gap: 7px; }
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

  function fmtRateVal(val, def) {
    const n = Number(val);
    if (def && def.zeroLabel && n <= 0.001) return def.zeroLabel;
    return `${n.toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1')}x`;
  }

  function buildWorldPropsFormHtml(prefix, cfg, openByDefault) {
    const presetId = (cfg && PRESETS[cfg.preset]) ? cfg.preset : 'standard';
    const r = normalizeRates(cfg && cfg.rates, presetId);
    const s = normalizeSettings(cfg && cfg.settings, presetId);
    const sliderRow = (d) => `
      <div class="v200-slider-item">
        <label><span>${d.label}</span><b id="${prefix}-val-${d.key}" style="color:#7ef2ff">${fmtRateVal(r[d.key], d)}</b></label>
        <input type="range" id="${prefix}-r-${d.key}" min="${d.min}" max="${d.max}" step="${d.step}" value="${r[d.key]}">
      </div>`;
    const paneHtml = (tabId) => {
      const items = RATE_DEFS.filter(d => d.tab === tabId).map(sliderRow).join('');
      if (tabId !== 'world') {
        return `<div class="v200-prop-pane ${tabId === 'prog' ? 'active' : ''}" data-prop-pane="${prefix}:${tabId}">
          <div class="v200-sliders-grid">${items}</div>
        </div>`;
      }
      return `<div class="v200-prop-pane" data-prop-pane="${prefix}:world">
        <div class="v200-sliders-grid">${items}</div>
        <div class="v200-cap-row">
          <span>👑 Trần cấp quái hoang dã:</span>
          <select id="${prefix}-s-wildMaxLevel" class="v200-select" style="flex:0 0 130px;min-width:110px">
            ${ALLOWED_WILD_CAPS.map(c => `<option value="${c}" ${s.wildMaxLevel === c ? 'selected' : ''}>Lv.${c}</option>`).join('')}
          </select>
        </div>
        <div class="v200-toggles-grid">
          <label class="v200-toggle"><input type="checkbox" id="${prefix}-s-keepInvOnDeath" ${s.keepInvOnDeath ? 'checked' : ''}> 🎒 Giữ đồ khi chết</label>
          <label class="v200-toggle"><input type="checkbox" id="${prefix}-s-harshWeather" ${s.harshWeather ? 'checked' : ''}> ⛈ Thời tiết khắc nghiệt</label>
          <label class="v200-toggle"><input type="checkbox" id="${prefix}-s-worldEvents" ${s.worldEvents ? 'checked' : ''}> 🌕 Sự kiện Thế Giới</label>
          <label class="v200-toggle"><input type="checkbox" id="${prefix}-s-instantRespawn" ${s.instantRespawn ? 'checked' : ''}> ⚡ Hồi sinh tức thì</label>
          <label class="v200-toggle"><input type="checkbox" id="${prefix}-s-wildFleeOnTorpor" ${s.wildFleeOnTorpor ? 'checked' : ''}> 💫 Thú bỏ chạy khi sắp xỉu</label>
        </div>
      </div>`;
    };
    return `
      <details class="v200-props-wrap" ${openByDefault ? 'open' : ''}>
        <summary>⚙ Thuộc Tính Thế Giới (${escHtml(getPresetDef(presetId).label)}) — nhấn để mở/thu gọn</summary>
        <div class="v200-preset-row" data-pre-wrap="${prefix}">
          ${['relaxed', 'standard', 'challenge', 'custom'].map(pid =>
            `<button type="button" class="v200-preset-btn ${presetId === pid ? 'active' : ''}" data-pre-id="${pid}">${PRESETS[pid].label}</button>`
          ).join('')}
          <button type="button" class="v200-reset-btn" id="${prefix}-reset-defaults">↺ Đặt lại mặc định</button>
        </div>
        <div class="v200-prop-tabs" data-ptabs="${prefix}">
          ${PROP_TABS.map((t, ti) =>
            `<button type="button" class="v200-prop-tab ${ti === 0 ? 'active' : ''}" data-ptab="${t.id}">${t.label}</button>`
          ).join('')}
        </div>
        ${PROP_TABS.map(t => paneHtml(t.id)).join('')}
      </details>`;
  }

  function readWorldPropsForm(container, prefix) {
    const num = (id, fb) => {
      const el = container.querySelector(`#${prefix}-r-${id}`);
      return el ? Number(el.value) : fb;
    };
    const chk = (id, fb) => {
      const el = container.querySelector(`#${prefix}-s-${id}`);
      return el ? !!el.checked : fb;
    };
    const activePre = container.querySelector(`[data-pre-wrap="${prefix}"] .v200-preset-btn.active`);
    const capEl = container.querySelector(`#${prefix}-s-wildMaxLevel`);
    const presetId = activePre ? activePre.dataset.preId : 'standard';
    const rawRates = {};
    RATE_DEFS.forEach(d => { rawRates[d.key] = num(d.key, DEFAULT_RATES[d.key]); });
    return {
      preset: presetId,
      rates: normalizeRates(rawRates, presetId),
      settings: normalizeSettings({
        wildMaxLevel: capEl ? Number(capEl.value) : 500,
        keepInvOnDeath: chk('keepInvOnDeath', true),
        harshWeather: chk('harshWeather', true),
        worldEvents: chk('worldEvents', true),
        instantRespawn: chk('instantRespawn', false),
        wildFleeOnTorpor: chk('wildFleeOnTorpor', true)
      }, presetId)
    };
  }

  function bindWorldPropsForm(container, prefix) {
    const wrap = container.querySelector(`[data-pre-wrap="${prefix}"]`);
    if (!wrap) return;
    const sumEl = wrap.closest('details') && wrap.closest('details').querySelector('summary');
    const setActivePreset = (pid) => {
      wrap.querySelectorAll('.v200-preset-btn').forEach(b => b.classList.toggle('active', b.dataset.preId === pid));
      if (sumEl) sumEl.textContent = `⚙ Thuộc Tính Thế Giới (${getPresetDef(pid).label}) — nhấn để mở/thu gọn`;
    };
    const applyPresetValues = (pid) => {
      const pr = PRESETS[pid];
      if (!pr || pid === 'custom') return;
      RATE_DEFS.forEach(d => {
        const val = pr.rates[d.key] !== undefined ? pr.rates[d.key] : DEFAULT_RATES[d.key];
        const el = container.querySelector(`#${prefix}-r-${d.key}`);
        const lbl = container.querySelector(`#${prefix}-val-${d.key}`);
        if (el) el.value = val;
        if (lbl) lbl.textContent = fmtRateVal(val, d);
      });
      const capEl = container.querySelector(`#${prefix}-s-wildMaxLevel`);
      if (capEl) capEl.value = pr.settings.wildMaxLevel;
      ['keepInvOnDeath', 'harshWeather', 'worldEvents', 'instantRespawn', 'wildFleeOnTorpor'].forEach(k => {
        const el = container.querySelector(`#${prefix}-s-${k}`);
        if (el) el.checked = !!pr.settings[k];
      });
    };
    wrap.querySelectorAll('.v200-preset-btn').forEach(btn => {
      btn.onclick = () => {
        const pid = btn.dataset.preId;
        setActivePreset(pid);
        applyPresetValues(pid);
      };
    });
    const resetBtn = container.querySelector(`#${prefix}-reset-defaults`);
    if (resetBtn) {
      resetBtn.onclick = () => {
        setActivePreset('standard');
        applyPresetValues('standard');
        showMiniToast('↺ Đã đặt lại toàn bộ Thuộc Tính Thế Giới về mặc định (Chuẩn)!', 'info');
      };
    }
    const tabsWrap = container.querySelector(`[data-ptabs="${prefix}"]`);
    if (tabsWrap) {
      tabsWrap.querySelectorAll('[data-ptab]').forEach(btn => {
        btn.onclick = () => {
          const tid = btn.dataset.ptab;
          tabsWrap.querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('active', b.dataset.ptab === tid));
          container.querySelectorAll(`[data-prop-pane^="${prefix}:"]`).forEach(p => {
            p.classList.toggle('active', p.dataset.propPane === `${prefix}:${tid}`);
          });
        };
      });
    }
    RATE_DEFS.forEach(d => {
      const el = container.querySelector(`#${prefix}-r-${d.key}`);
      const lbl = container.querySelector(`#${prefix}-val-${d.key}`);
      if (el) {
        el.oninput = () => {
          if (lbl) lbl.textContent = fmtRateVal(el.value, d);
          setActivePreset('custom');
        };
      }
    });
    ['wildMaxLevel', 'keepInvOnDeath', 'harshWeather', 'worldEvents', 'instantRespawn', 'wildFleeOnTorpor'].forEach(k => {
      const el = container.querySelector(`#${prefix}-s-${k}`);
      if (el) el.onchange = () => setActivePreset('custom');
    });
  }

  function openWorldPropsEditorModal(account, world) {
    if (typeof document === 'undefined' || !world) return;
    injectStyles();
    const old = document.getElementById('v200-props-modal');
    if (old) old.remove();
    const acc = account || _currentAccount || (KNG.ActiveWorld ? { username: KNG.ActiveWorld.username || 'guest' } : { username: 'guest' });
    const modal = document.createElement('div');
    modal.id = 'v200-props-modal';
    modal.className = 'v200-submodal';
    modal.innerHTML = `
      <div class="v200-submodal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <h3 style="margin:0;color:#ffd978;font-size:15px">⚙ Thuộc Tính Thế Giới: ${escHtml(world.name)}</h3>
          <button type="button" class="v200-btn danger" id="v200-pm-close">✕</button>
        </div>
        ${buildWorldPropsFormHtml('v200edit', world, true)}
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
          <button type="button" class="v200-btn" id="v200-pm-cancel">Hủy</button>
          <button type="button" class="v200-btn play" id="v200-pm-save">💾 Lưu Thuộc Tính</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    bindWorldPropsForm(modal, 'v200edit');
    const close = () => modal.remove();
    modal.querySelector('#v200-pm-close').onclick = close;
    modal.querySelector('#v200-pm-cancel').onclick = close;
    modal.querySelector('#v200-pm-save').onclick = () => {
      const cfg = readWorldPropsForm(modal, 'v200edit');
      const updated = updateWorldConfig(acc.username, world.id, cfg);
      if (updated && KNG.ActiveWorld && KNG.ActiveWorld.id === world.id) {
        if (KNG.ActiveWorld.mode === 'multi_host' && KNG.MP && typeof KNG.MP.sendWorldRulesSync === 'function') {
          KNG.MP.sendWorldRulesSync({ respawnDelaySec: updated.respawnDelaySec, rates: updated.rates, settings: updated.settings });
        }
        if (typeof KNG.onWorldConfigUpdated === 'function') {
          try { KNG.onWorldConfigUpdated(updated); } catch (_) {}
        }
      }
      showMiniToast(`✅ Đã lưu thuộc tính thế giới "${world.name}" (${getPresetDef(cfg.preset).label})!`, 'good');
      close();
      const wo = document.getElementById('v200-world-overlay');
      if (wo && !wo.classList.contains('hidden')) {
        renderWorldOverlay(acc);
      }
    };
  }

  function openHeroPickerModal(account, world, onChosen) {
    if (typeof document === 'undefined') { if (onChosen) onChosen('hunter'); return; }
    injectStyles();
    const heroes = Array.isArray(KNG.HEROES) && KNG.HEROES.length ? KNG.HEROES : [
      { id: 'hunter', name: 'Thợ Săn Rừng Sâu', desc: 'Cung thủ linh hoạt', baseBonus: { hp: 20, sta: 30, atk: 5, spd: 8 }, skill: { name: 'Mũi Tên Xuyên Phá', desc: 'Bắn mạnh' } },
      { id: 'beastmaster', name: 'Bậc Thầy Thuần Thú', desc: 'Dẫn đàn thú', baseBonus: { hp: 35, sta: 25, atk: 3, spd: 4 }, skill: { name: 'Hiệu Lệnh Bầy Đàn', desc: 'Cường hóa thú' } },
      { id: 'engineer', name: 'Kỹ Sư Cơ Khí', desc: 'Chế tạo & trụ bắn', baseBonus: { hp: 25, sta: 20, atk: 4, spd: 3 }, skill: { name: 'Ụ Súng Tự Động', desc: 'Đặt trụ bắn' } },
      { id: 'vanguard', name: 'Chiến Binh Thiết Giáp', desc: 'Tiên phong chống chịu', baseBonus: { hp: 70, sta: 20, atk: 6, spd: 0 }, skill: { name: 'Xung Kích Khiên Thép', desc: 'Chắn sát thương' } }
    ];
    let selectedId = heroes[0].id;
    const old = document.getElementById('v200-hero-modal');
    if (old) old.remove();
    const modal = document.createElement('div');
    modal.id = 'v200-hero-modal';
    modal.className = 'v200-submodal';
    const renderCards = () => heroes.map(h => {
      const bb = h.baseBonus || {};
      const ico = HERO_ICONS[h.id] || '🧙';
      const role = HERO_ROLES[h.id] || h.desc || '';
      const skName = (h.skill && h.skill.name) || 'Kỹ năng riêng';
      const skDesc = (h.skill && h.skill.desc) || '';
      return `
        <div class="v200-hero-card ${selectedId === h.id ? 'selected' : ''}" data-hid="${escHtml(h.id)}">
          <div class="v200-hero-ico">${ico}</div>
          <div class="v200-hero-name">${escHtml(h.name)}</div>
          <div class="v200-hero-role">${escHtml(role)}</div>
          <div class="v200-hero-stats">
            ❤️ HP: <b>${100 + (bb.hp || 0)}</b> • ⚡ TL: <b>${100 + (bb.sta || 0)}</b><br>
            ⚔️ ATK: <b>${10 + (bb.atk || 0)}</b> • 👟 Tốc: <b>${150 + Math.round((bb.spd || 0) * 3.5)}</b>
          </div>
          <div class="v200-hero-skill"><b>✨ ${escHtml(skName)}</b>${skDesc ? '<br>' + escHtml(skDesc) : ''}</div>
        </div>`;
    }).join('');
    modal.innerHTML = `
      <div class="v200-submodal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h3 style="margin:0;color:#7ef2ff;font-size:15.5px">⚔️ CHỌN 1 TRONG 4 TƯỚNG KHỞI ĐẦU</h3>
          <button type="button" class="v200-btn danger" id="v200-hp-close">✕</button>
        </div>
        <div style="font-size:11.5px;color:#b8d0ea;margin-top:4px">Thế giới: <b style="color:#ffd978">${escHtml(world.name)}</b> • Bạn vẫn có thể mở khóa &amp; đổi tướng sau tại Đài Chuyển Chức ở Doanh Trại.</div>
        <div class="v200-hero-grid" id="v200-hero-grid">${renderCards()}</div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
          <button type="button" class="v200-btn" id="v200-hp-cancel">Quay Lại</button>
          <button type="button" class="v200-btn play" style="min-height:42px;padding:8px 18px;font-size:13px" id="v200-hp-confirm">🚀 Chọn &amp; Bắt Đầu</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    const bindCards = () => {
      modal.querySelectorAll('.v200-hero-card').forEach(card => {
        card.onclick = () => {
          selectedId = card.dataset.hid;
          modal.querySelectorAll('.v200-hero-card').forEach(c => c.classList.toggle('selected', c.dataset.hid === selectedId));
        };
      });
    };
    bindCards();
    const close = () => modal.remove();
    modal.querySelector('#v200-hp-close').onclick = close;
    modal.querySelector('#v200-hp-cancel').onclick = close;
    modal.querySelector('#v200-hp-confirm').onclick = () => {
      close();
      if (onChosen) onChosen(selectedId);
    };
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

    const summarizeRates = (w) => {
      const r = normalizeRates(w.rates, w.preset);
      const s = normalizeSettings(w.settings, w.preset);
      return `EXP ${r.exp}x • Thu ${r.harvest}x • Thuần ${r.tame}x • Ấp ${r.breed}x • Trần Lv.${s.wildMaxLevel}${s.keepInvOnDeath ? '' : ' • Rơi đồ'}`;
    };

    const renderSingleCard = (w) => {
      const m = readWorldSaveMeta(w.saveKey);
      const pr = getPresetDef(w.preset);
      const metaText = m.hasData
        ? `Lv.${m.lv} • 🐾 ${m.petCount} thú • Lưu: ${formatRelativeTime(m.savedAt || w.lastPlayedAt)}`
        : `Thế giới mới • Sẽ chọn 1 trong 4 tướng khi vào`;
      return `<div class="v200-card" data-wid="${escHtml(w.id)}">
        <div class="v200-card-top">
          <div class="v200-card-name">🏕️ ${escHtml(w.name)}</div>
          <div class="v200-badges"><span class="v200-badge">${escHtml(pr.label)}</span></div>
        </div>
        <div class="v200-meta">${escHtml(metaText)}<br><span style="color:#8ecae6">${escHtml(summarizeRates(w))}</span></div>
        <div class="v200-actions">
          <button type="button" class="v200-btn play" data-wact="play" data-wid="${escHtml(w.id)}">▶ Vào Chơi</button>
          <button type="button" class="v200-btn gold" data-wact="props" data-wid="${escHtml(w.id)}">⚙ Thuộc tính</button>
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
        : `Phòng mới • Sẽ chọn 1 trong 4 tướng khi vào`;
      return `<div class="v200-card" data-wid="${escHtml(w.id)}">
        <div class="v200-card-top">
          <div class="v200-card-name">🌐 ${escHtml(w.name)}</div>
          <div class="v200-badges">
            <span class="v200-badge ${isHost ? 'host' : 'join'}">${isHost ? 'CHỦ PHÒNG' : 'THAM GIA'}</span>
            <span class="v200-badge code">${escHtml(w.roomCode)}</span>
            <span class="v200-badge">${escHtml(pr.label)}</span>
          </div>
        </div>
        <div class="v200-meta">${escHtml(metaText)}${isHost ? `<br><span style="color:#8ecae6">${escHtml(summarizeRates(w))}</span>` : ''}</div>
        <div class="v200-actions">
          <button type="button" class="v200-btn play" data-wact="play" data-wid="${escHtml(w.id)}">${isHost ? '🚀 Mở Phòng' : '🔗 Vào Phòng'}</button>
          <button type="button" class="v200-btn gold" data-wact="copy" data-code="${escHtml(w.roomCode)}">📋 Copy Mã</button>
          ${isHost ? `<button type="button" class="v200-btn gold" data-wact="props" data-wid="${escHtml(w.id)}">⚙ Thuộc tính</button>` : ''}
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
          <button type="button" id="v200-sp-create" class="v200-btn play" style="min-height:38px">+ Tạo &amp; Vào Chơi</button>
        </div>
        ${buildWorldPropsFormHtml('v200sp', { preset: 'standard' }, false)}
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
          <select id="v200-mp-respawn" class="v200-select" title="Thời gian chờ hồi sinh">
            <option value="0">Chờ hồi sinh: Tức thì (0s)</option>
            <option value="5" selected>Chờ hồi sinh: 5 giây</option>
            <option value="10">Chờ hồi sinh: 10 giây</option>
          </select>
          <button type="button" id="v200-mp-host" class="v200-btn play" style="min-height:38px">🚀 Mở Phòng &amp; Vào Game</button>
        </div>
        ${buildWorldPropsFormHtml('v200mp', { preset: 'standard' }, false)}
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

    // Gắn sự kiện bộ thuộc tính thế giới trong form tạo mới
    bindWorldPropsForm(ov, 'v200sp');
    bindWorldPropsForm(ov, 'v200mp');

    // Tạo thế giới Chơi Đơn mới
    const btnSpCreate = ov.querySelector('#v200-sp-create');
    if (btnSpCreate) {
      btnSpCreate.onclick = () => {
        const nameEl = ov.querySelector('#v200-sp-name');
        const cfg = readWorldPropsForm(ov, 'v200sp');
        const w = createSingleWorld(account.username, nameEl ? nameEl.value : '', cfg.preset, cfg);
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
        const rspEl = ov.querySelector('#v200-mp-respawn');
        const rawCode = cleanRoomCode(codeEl ? codeEl.value : '');
        if (codeEl && codeEl.value.trim() && rawCode.length !== 6) {
          showMiniToast('Mã phòng phải gồm đúng 6 ký tự chữ/số (hoặc để trống tự sinh)!', 'bad');
          return;
        }
        const cfg = readWorldPropsForm(ov, 'v200mp');
        const respawnDelaySec = cfg.settings.instantRespawn ? 0 : (rspEl ? Number(rspEl.value) : 5);
        const w = createMultiHostWorld(account.username, nameEl ? nameEl.value : '', rawCode, cfg.preset, respawnDelaySec, cfg);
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
        } else if (act === 'props') {
          openWorldPropsEditorModal(account, target);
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
      badge.title = 'Nhấn để mở Thuộc Tính Thế Giới';
      badge.onclick = () => openWorldPropsEditorModal({ username: aw.username || 'guest' }, aw);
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
      wrap.style.cssText = 'margin-top:10px;padding-top:8px;border-top:1px solid rgba(90,130,175,0.35);display:flex;flex-wrap:wrap;gap:8px;justify-content:center;';
      const aw = KNG.ActiveWorld;
      const canEditProps = !aw || aw.mode === 'single' || aw.mode === 'multi_host' || (KNG.ArkWorldAdminV211 && typeof KNG.ArkWorldAdminV211.isWorldOwner === 'function' && KNG.ArkWorldAdminV211.isWorldOwner());
      if (canEditProps && aw) {
        const propsBtn = document.createElement('button');
        propsBtn.type = 'button';
        propsBtn.id = 'v200-in-game-props-btn';
        propsBtn.className = 'pixel-btn gold';
        propsBtn.textContent = '⚙ Thuộc Tính Thế Giới';
        propsBtn.onclick = () => openWorldPropsEditorModal({ username: aw.username || 'guest' }, aw);
        wrap.appendChild(propsBtn);
      }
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
    updateWorldConfig,
    openWorldPropsEditorModal,
    openHeroPickerModal,
    normalizeWorldConfig,
    DEFAULT_RATES,
    DEFAULT_SETTINGS,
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