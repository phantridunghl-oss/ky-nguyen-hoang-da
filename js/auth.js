window.KNG = window.KNG || {};

// Optional Firebase Auth config — fill in apiKey to enable real password-reset emails via REST API
window.KNG.FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: ''
};

(function() {
  const ACCOUNTS_KEY = 'kng_accounts_v1';
  const SESSION_KEY = 'KNG_ACTIVE_SESSION';
  const LEGACY_SESSION_KEY = 'kng_active_session_v1';
  const CREDS_KEY = 'KNG_SAVED_CREDENTIALS';
  const CRED_XOR = 'KNG2026';
  const ADMIN_USER = 'gm_tridung';
  // Thay chuỗi dưới bằng mã SHA-256 hex (64 ký tự chữ thường) của mật khẩu GM bạn tự tạo trên máy:
  // PowerShell: node -e "const c=require('crypto');console.log(c.createHash('sha256').update('MAT_KHAU_MOI').digest('hex'))"
  const ADMIN_PASS_HASH = 'a36aef5a11c4073fbe60314fc9df530a9d5f986533594d1f5190742ff9e0e408';

  function encodeCred(str) {
    const s = String(str || '');
    let out = '';
    for (let i = 0; i < s.length; i++) out += String.fromCharCode(s.charCodeAt(i) ^ CRED_XOR.charCodeAt(i % CRED_XOR.length));
    try { return btoa(unescape(encodeURIComponent(out))); } catch (e) { return ''; }
  }
  function decodeCred(b64) {
    if (!b64) return '';
    try {
      const s = decodeURIComponent(escape(atob(b64)));
      let out = '';
      for (let i = 0; i < s.length; i++) out += String.fromCharCode(s.charCodeAt(i) ^ CRED_XOR.charCodeAt(i % CRED_XOR.length));
      return out;
    } catch (e) { return ''; }
  }

  function enforceRole(acc) {
    if (!acc) return acc;
    if (acc.username === ADMIN_USER && !acc.isGuest) {
      acc.isAdmin = true; acc.isGM = true; acc.role = 'GM';
    } else {
      acc.isAdmin = false; acc.isGM = false; acc.role = 'USER';
    }
    return acc;
  }

  // Pure-JS SHA-256 fallback (works synchronously on file://, http://, and Node.js without WebCrypto restrictions)
  function sha256Sync(ascii) {
    function rightRotate(v, amt) { return (v >>> amt) | (v << (32 - amt)); }
    const maxWord = Math.pow(2, 32);
    const lProp = 'length';
    let i, j, result = '';
    const words = [];
    const bytes = unescape(encodeURIComponent(ascii));
    const bitLen = bytes[lProp] * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let c = 2; primeCounter < 64; c++) {
      if (!isComposite[c]) {
        for (i = 0; i < 313; i += c) isComposite[i] = c;
        hash[primeCounter] = (Math.pow(c, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(c, 1 / 3) * maxWord) | 0;
      }
    }
    let padded = bytes + '\x80';
    while (padded[lProp] % 64 - 56) padded += '\x00';
    for (i = 0; i < padded[lProp]; i++) {
      j = padded.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words[lProp]] = (bitLen / maxWord) | 0;
    words[words[lProp]] = bitLen;
    for (j = 0; j < words[lProp];) {
      const w = words.slice(j, j += 16);
      const oldHash = hash.slice(0);
      for (i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const t1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const t2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((t1 + t2) | 0);
        hash[4] = (hash[4] + t1) | 0;
        hash.pop();
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  async function sha256(str) {
    try {
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    return sha256Sync(str);
  }

  function genPin() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function loadAccounts() {
    let map = {};
    let dirty = false;
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      if (raw) map = JSON.parse(raw) || {};
    } catch (e) { map = {}; }
    // Revoke admin privileges from legacy default 'admin' account
    if (map.admin && (map.admin.isGM || map.admin.isAdmin || map.admin.role === 'GM')) {
      map.admin.isGM = false; map.admin.isAdmin = false; map.admin.role = 'USER';
      dirty = true;
    }
    const adminHash = ADMIN_PASS_HASH;
    if (!map[ADMIN_USER] || map[ADMIN_USER].passHash !== adminHash || map[ADMIN_USER].recoveryPin !== '' || !map[ADMIN_USER].isAdmin || !map[ADMIN_USER].isGM || map[ADMIN_USER].role !== 'GM') {
      map[ADMIN_USER] = {
        username: ADMIN_USER,
        passHash: adminHash,
        email: (map[ADMIN_USER] && map[ADMIN_USER].email) || 'gm_tridung@kynguyenthep.local',
        recoveryPin: '',
        isAdmin: true,
        isGM: true,
        role: 'GM',
        isGuest: false,
        createdAt: (map[ADMIN_USER] && map[ADMIN_USER].createdAt) || Date.now()
      };
      dirty = true;
    }
    if (dirty) saveAccounts(map);
    return map;
  }

  function saveAccounts(map) {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(map)); } catch (e) {}
  }

  function validEmail(em) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em || '');
  }

  const Auth = {
    current: null,
    sha256,
    sha256Sync,

    getSaveKey(username) {
      const clean = (username || 'guest').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      return 'kng_save_' + clean;
    },

    getBackupSaveKey(username) {
      return Auth.getSaveKey(username) + '_bak';
    },

    scoreSaveProgress(sv) {
      if (!sv || typeof sv !== 'object') return { revision: 0, playTimeSeconds: 0, progress: 0, savedAt: 0 };
      const p = sv.player || {};
      return {
        revision: Number(sv.revision) || 0,
        playTimeSeconds: Number(sv.playTimeSeconds) || 0,
        progress: (Number(p.lv) || 1) * 10000 + (Number(p.exp) || 0),
        savedAt: Number(sv.savedAt) || 0
      };
    },

    // Offline-First reconciliation: ALWAYS keep the save with higher revision / playTimeSeconds / progress / savedAt!
    reconcileOfflineOnlineSave(localSave, remoteSave) {
      if (!localSave && !remoteSave) return { winner: null, source: 'none', needsUpload: false };
      if (localSave && !remoteSave) return { winner: localSave, source: 'local', needsUpload: true };
      if (!localSave && remoteSave) return { winner: remoteSave, source: 'remote', needsUpload: false };
      const ls = Auth.scoreSaveProgress(localSave);
      const rs = Auth.scoreSaveProgress(remoteSave);
      const localBetter =
        ls.revision > rs.revision ||
        (ls.revision === rs.revision && ls.playTimeSeconds > rs.playTimeSeconds) ||
        (ls.revision === rs.revision && ls.playTimeSeconds === rs.playTimeSeconds && ls.progress > rs.progress) ||
        (ls.revision === rs.revision && ls.playTimeSeconds === rs.playTimeSeconds && ls.progress === rs.progress && ls.savedAt >= rs.savedAt);
      if (localBetter) {
        return { winner: localSave, source: 'local', needsUpload: !!localSave.offlineDirty || ls.revision > rs.revision || ls.progress > rs.progress };
      }
      return { winner: remoteSave, source: 'remote', needsUpload: false };
    },

    getSavedSession() {
      try {
        let raw = localStorage.getItem(SESSION_KEY);
        if (!raw) {
          const legacy = localStorage.getItem(LEGACY_SESSION_KEY);
          if (legacy) { raw = legacy; localStorage.setItem(SESSION_KEY, legacy); }
        }
        if (!raw) return null;
        const ses = JSON.parse(raw);
        if (!ses) return null;
        if (ses.isGuest) {
          const guestAcc = { username: 'guest', email: '', recoveryPin: '', isAdmin: false, isGM: false, role: 'USER', isGuest: true, lastLogin: ses.lastLogin || Date.now() };
          Auth.current = guestAcc;
          return guestAcc;
        }
        const map = loadAccounts();
        if (ses.username && map[ses.username]) {
          const acc = enforceRole(Object.assign({}, map[ses.username], { lastLogin: ses.lastLogin || Date.now() }));
          Auth.current = acc;
          return acc;
        }
      } catch (e) {}
      return null;
    },

    setSession(acc) {
      enforceRole(acc);
      Auth.current = acc;
      const payload = {
        username: acc.username,
        sessionToken: sha256Sync(acc.username + '|' + (acc.passHash || 'guest')),
        isGuest: !!acc.isGuest,
        isAdmin: !!acc.isAdmin,
        isGM: !!acc.isGM,
        role: acc.role || 'USER',
        lastLogin: Date.now()
      };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(payload)); } catch (e) {}
    },

    getSavedCredentials() {
      try {
        const raw = localStorage.getItem(CREDS_KEY);
        const list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) return [];
        return list
          .filter(x => x && x.username && x.p)
          .map(x => ({ username: x.username, password: decodeCred(x.p), isAdmin: x.username === ADMIN_USER, lastUsed: x.lastUsed || 0 }))
          .sort((a, b) => b.lastUsed - a.lastUsed);
      } catch (e) { return []; }
    },

    saveCredential(username, password, remember) {
      const u = (username || '').trim().toLowerCase();
      if (!u || u === 'guest') return;
      try {
        const raw = localStorage.getItem(CREDS_KEY);
        let list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) list = [];
        list = list.filter(x => x && x.username !== u);
        if (remember && password) {
          list.unshift({ username: u, p: encodeCred(password), isAdmin: u === ADMIN_USER, lastUsed: Date.now() });
          list = list.slice(0, 6);
        }
        localStorage.setItem(CREDS_KEY, JSON.stringify(list));
      } catch (e) {}
    },

    removeSavedCredential(username) {
      const u = (username || '').trim().toLowerCase();
      try {
        const raw = localStorage.getItem(CREDS_KEY);
        let list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) return;
        list = list.filter(x => x && x.username !== u);
        localStorage.setItem(CREDS_KEY, JSON.stringify(list));
      } catch (e) {}
    },

    register(username, password, email) {
      const u = (username || '').trim().toLowerCase();
      const em = (email || '').trim().toLowerCase();
      if (u.length < 3 || !/^[a-z0-9_-]+$/.test(u)) {
        return { ok: false, msg: 'Tên tài khoản từ 3 ký tự trở lên (chữ, số, _ hoặc -).' };
      }
      if (!password || password.length < 4) {
        return { ok: false, msg: 'Mật khẩu tối thiểu 4 ký tự.' };
      }
      if (!validEmail(em)) {
        return { ok: false, msg: 'Vui lòng nhập Email hợp lệ để liên kết khôi phục!' };
      }
      const map = loadAccounts();
      if (map[u]) return { ok: false, msg: 'Tên tài khoản này đã tồn tại!' };
      if (Object.values(map).some(a => a.email === em)) {
        return { ok: false, msg: 'Email này đã được liên kết với tài khoản khác!' };
      }
      const pin = genPin();
      const acc = {
        username: u,
        passHash: sha256Sync(password),
        email: em,
        recoveryPin: pin,
        isAdmin: false,
        isGM: false,
        role: 'USER',
        isGuest: false,
        createdAt: Date.now()
      };
      map[u] = acc;
      saveAccounts(map);
      Auth.setSession(acc);
      return { ok: true, account: acc, pin, msg: `Đăng ký thành công! Mã khôi phục 6 số của bạn: ${pin}` };
    },

    login(username, password) {
      const u = (username || '').trim().toLowerCase();
      if (u === ADMIN_USER && !/^[0-9a-f]{64}$/i.test(ADMIN_PASS_HASH)) {
        return { ok: false, msg: 'Chưa cấu hình ADMIN_PASS_HASH (SHA-256) trong js/auth.js.' };
      }
      const map = loadAccounts();
      const acc = map[u];
      if (!acc) return { ok: false, msg: 'Không tìm thấy tài khoản!' };
      const hash = sha256Sync(password || '');
      if (hash.toLowerCase() !== String(acc.passHash || '').toLowerCase()) return { ok: false, msg: 'Sai mật khẩu!' };
      enforceRole(acc);
      map[u] = acc; saveAccounts(map);
      Auth.setSession(acc);
      return { ok: true, account: acc, msg: acc.isAdmin ? 'Chào mừng [GM] Admin!' : `Đăng nhập thành công: ${acc.username}` };
    },

    loginGuest() {
      const acc = {
        username: 'guest',
        email: '',
        recoveryPin: '',
        isAdmin: false,
        isGM: false,
        role: 'USER',
        isGuest: true,
        createdAt: Date.now()
      };
      Auth.setSession(acc);
      return { ok: true, account: acc, msg: 'Đã vào chế độ Chơi Nhanh (Khách / Offline)!' };
    },

    upgradeGuest(username, password, email) {
      const oldKey = Auth.getSaveKey('guest');
      const res = Auth.register(username, password, email);
      if (!res.ok) return res;
      const newKey = Auth.getSaveKey(res.account.username);
      try {
        const guestData = localStorage.getItem(oldKey);
        if (guestData) localStorage.setItem(newKey, guestData);
      } catch (e) {}
      return Object.assign(res, { msg: `Đã nâng cấp & liên kết Email! Mã khôi phục 6 số: ${res.pin}` });
    },

    async resetPassword(email, pin, newPassword) {
      const em = (email || '').trim().toLowerCase();
      if (!validEmail(em)) return { ok: false, msg: 'Email không hợp lệ!' };

      // Real Firebase Auth password reset email if user fills FIREBASE_CONFIG.apiKey and is online
      const fb = window.KNG.FIREBASE_CONFIG;
      if (fb && fb.apiKey && (typeof navigator === 'undefined' || navigator.onLine)) {
        try {
          const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(fb.apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ requestType: 'PASSWORD_RESET', email: em })
          });
          if (r.ok) return { ok: true, msg: 'Đã gửi email đặt lại mật khẩu qua Firebase! Hãy kiểm tra hộp thư.' };
        } catch (e) {
          // Fall through to offline Email + PIN recovery
        }
      }

      // Offline recovery using linked Email + 6-digit PIN
      const map = loadAccounts();
      const acc = Object.values(map).find(a => a.email === em);
      if (!acc) return { ok: false, msg: 'Không tìm thấy tài khoản nào liên kết với Email này!' };
      if (acc.username === ADMIN_USER || !acc.recoveryPin) {
        return { ok: false, msg: 'Tài khoản GM không hỗ trợ khôi phục bằng mã PIN.' };
      }
      if ((pin || '').trim() !== acc.recoveryPin) {
        return { ok: false, msg: 'Mã khôi phục 6 số không chính xác!' };
      }
      if (!newPassword || newPassword.length < 4) {
        return { ok: false, msg: 'Mật khẩu mới tối thiểu 4 ký tự.' };
      }
      acc.passHash = sha256Sync(newPassword);
      acc.recoveryPin = genPin();
      saveAccounts(map);
      return { ok: true, pin: acc.recoveryPin, msg: `Đã đặt lại mật khẩu thành công! Mã khôi phục mới: ${acc.recoveryPin}` };
    },

    logout() {
      Auth.current = null;
      try {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(LEGACY_SESSION_KEY);
      } catch (e) {}
    }
  };

  try { loadAccounts(); } catch (e) {}
  window.KNG.Auth = Auth;
})();
