window.KNG = window.KNG || {};

(function() {
  const MP = {
    peer: null,
    roomCode: null,
    isHost: false,
    hostOffline: false,
    onTribeUpdated: null,
    conns: {},
    status: 'offline',
    netOnline: (typeof navigator !== 'undefined' ? navigator.onLine : true),
    syncTimer: 0,
    joinTimeout: null,
    trade: null,
    party: { maxSize: 4, members: [] }, // [{ id, name, lv, heroId, isLeader }]
    tribe: null // { id, inviteCode, name, tag, isFounder, founderName, members:[{name, role, joinedAt}], storage:{}, sharedPets:true, sharedDoors:true, log:[] }
  };

  const ROLES = ['Thành Viên', 'Trưởng Lão', 'Tộc Trưởng'];
  const TRADE_KINDS = ['item', 'weapon', 'armor', 'pet', 'egg'];
  const ALLOWED_DIRS = ['up', 'down', 'left', 'right'];
  MP.ROLES = ROLES;

  function cleanStr(v, maxLen, fallback = '') {
    if (typeof v !== 'string') return fallback;
    return v.trim().slice(0, maxLen);
  }

  function cleanNum(v, min, max, fallback = 0) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function cleanCode(v) {
    if (typeof v !== 'string') return '';
    return v.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function sanitizeTribe(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const inviteCode = cleanCode(raw.inviteCode);
    const id = cleanStr(raw.id, 40, inviteCode ? 'tribe_' + inviteCode : '');
    const name = cleanStr(raw.name, 28, '');
    const tag = cleanStr(raw.tag, 4, '').toUpperCase();
    if (!id || name.length < 2) return null;
    const founderName = cleanStr(raw.founderName, 32, 'Thợ Săn');
    const members = [];
    if (Array.isArray(raw.members)) {
      for (const m of raw.members) {
        if (!m || typeof m !== 'object') continue;
        const mName = cleanStr(m.name, 32, '');
        if (!mName) continue;
        const role = ROLES.includes(m.role) ? m.role : 'Thành Viên';
        const joinedAt = Math.round(cleanNum(m.joinedAt, 0, 9e15, Date.now()));
        if (!members.some(x => x.name === mName)) members.push({ name: mName, role, joinedAt });
        if (members.length >= 20) break;
      }
    }
    const storage = {};
    if (raw.storage && typeof raw.storage === 'object' && !Array.isArray(raw.storage)) {
      const entries = Object.entries(raw.storage).slice(0, 30);
      for (const [k, v] of entries) {
        const key = cleanStr(k, 32, '');
        if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        storage[key] = Math.floor(cleanNum(v, 0, 999999, 0));
      }
    }
    const log = Array.isArray(raw.log)
      ? raw.log.filter(x => typeof x === 'string').slice(-50).map(x => cleanStr(x, 140, ''))
      : [];
    return {
      id,
      inviteCode,
      name,
      tag: tag || name.slice(0, 3).toUpperCase(),
      founderName,
      isFounder: !!raw.isFounder,
      members,
      storage,
      sharedDoors: raw.sharedDoors !== false,
      sharedPets: raw.sharedPets !== false,
      log
    };
  }

  function sanitizeTradeOffer(rawOffer) {
    if (!Array.isArray(rawOffer)) return [];
    const out = [];
    for (const sl of rawOffer) {
      if (out.length >= 6) break;
      if (!sl || typeof sl !== 'object' || !TRADE_KINDS.includes(sl.kind)) continue;
      if (sl.kind === 'item') {
        const id = cleanStr(sl.id, 40, '');
        if (!id) continue;
        out.push({ kind: 'item', id, qty: Math.floor(cleanNum(sl.qty, 1, 9999, 1)) });
      } else if (sl.kind === 'weapon' || sl.kind === 'armor') {
        const id = cleanStr(sl.id, 40, '');
        if (!id) continue;
        const rarity = cleanStr(sl.rarity, 20, 'common');
        const enhLv = Math.floor(cleanNum(sl.enh && sl.enh.lv, 0, 20, 0));
        const enh = { lv: enhLv };
        if (sl.enh && typeof sl.enh === 'object' && Array.isArray(sl.enh.substats)) {
          enh.substats = sl.enh.substats.slice(0, 4).filter(x => x && typeof x === 'object');
        }
        out.push({ kind: sl.kind, id, rarity, enh });
      } else if (sl.kind === 'pet') {
        if (!sl.pet || typeof sl.pet !== 'object') continue;
        const pet = Object.assign({}, sl.pet, {
          uid: cleanStr(sl.pet.uid, 64, 'pet_' + Date.now()),
          creatureId: cleanStr(sl.pet.creatureId, 40, 'dodo'),
          name: cleanStr(sl.pet.name, 32, 'Thú cưng'),
          lv: Math.floor(cleanNum(sl.pet.lv, 1, 999, 1))
        });
        out.push({ kind: 'pet', pet });
      } else if (sl.kind === 'egg') {
        if (!sl.egg || typeof sl.egg !== 'object') continue;
        const egg = Object.assign({}, sl.egg, {
          creatureId: cleanStr(sl.egg.creatureId, 40, 'dodo'),
          eggLevel: Math.floor(cleanNum(sl.egg.eggLevel, 1, 999, 1))
        });
        out.push({ kind: 'egg', egg });
      }
    }
    return out;
  }

  MP.cleanStr = cleanStr;
  MP.cleanCode = cleanCode;
  MP.sanitizeTribe = sanitizeTribe;
  MP.sanitizeTradeOffer = sanitizeTradeOffer;

  function clearJoinTimeout() {
    if (MP.joinTimeout) { clearTimeout(MP.joinTimeout); MP.joinTimeout = null; }
  }

  MP.initNetworkWatchers = function(state, onNetChange, onToast) {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    const syncBadge = () => {
      MP.netOnline = navigator.onLine;
      if (onNetChange) onNetChange(MP.netOnline);
    };
    window.addEventListener('online', () => {
      syncBadge();
      if (state && state.offlineDirty) {
        state.offlineDirty = false;
        if (onToast) onToast('☁️ Đã đồng bộ an toàn tiến trình chơi Offline lên phiên Online!', 'good');
      } else if (onToast) {
        onToast('🟢 Đã có mạng trở lại (ONLINE)! Sẵn sàng kết nối Bộ Lạc.', 'good');
      }
      if (state && state.tribe && state.tribe.inviteCode && MP.status === 'offline') {
        MP.autoConnectTribe(state, null, onToast);
      }
    });
    window.addEventListener('offline', () => {
      MP.netOnline = false;
      MP.disconnect(state, true);
      if (onNetChange) onNetChange(false);
      if (onToast) onToast('🟠 Mất kết nối! Tự động chuyển sang OFFLINE, giữ nguyên toàn bộ tài sản.', 'info');
    });
    syncBadge();
  };

  MP.broadcast = function(msg) {
    Object.values(MP.conns).forEach(c => { if (c.open) c.send(msg); });
  };

  MP.hostTribe = function(state, onChat, onToast) {
    const tribe = state && state.tribe;
    if (!tribe) return null;
    if (!tribe.inviteCode || cleanCode(tribe.inviteCode).length !== 6) {
      tribe.inviteCode = genCode();
      tribe.isFounder = true;
    }
    const code = cleanCode(tribe.inviteCode);
    if (!MP.netOnline || typeof Peer === 'undefined') {
      MP.status = 'offline';
      MP.hostOffline = false;
      if (onToast) onToast('Đang Offline hoặc chưa tải PeerJS — Bộ Lạc vẫn chơi đơn bình thường!', 'info');
      return code;
    }
    MP.disconnect(state, true);
    MP.roomCode = code;
    MP.isHost = true;
    MP.hostOffline = false;
    MP.status = 'connecting';
    const hostPeer = new Peer('KNG-TRIBE-' + code);
    MP.peer = hostPeer;
    hostPeer.on('open', () => {
      MP.status = 'host';
      MP.hostOffline = false;
      if (onToast) onToast(`🟢 Đang làm chủ Bộ Lạc [${tribe.tag}] • Mã mời: ${code}`, 'good');
      if (onChat) onChat(`[Bộ Lạc] Đã mở kết nối P2P theo mã mời: ${code}`, 'sys');
      if (MP.onTribeUpdated) MP.onTribeUpdated();
    });
    hostPeer.on('connection', conn => setupConn(conn, state, onChat, onToast));
    hostPeer.on('error', err => {
      if (err && err.type === 'unavailable-id') {
        try { hostPeer.destroy(); } catch (e) {}
        MP.isHost = false;
        MP.joinTribeByCode(code, state, onChat, onToast);
      } else {
        MP.status = 'offline';
        if (onToast) onToast('Không mở được kết nối P2P Bộ Lạc: ' + cleanStr(err && (err.type || err.message), 60, 'lỗi') + ' — vẫn chơi đơn bình thường.', 'info');
        if (MP.onTribeUpdated) MP.onTribeUpdated();
      }
    });
    return code;
  };

  MP.joinTribeByCode = function(code, state, onChat, onToast) {
    const clean = cleanCode(code);
    if (clean.length !== 6) {
      if (onToast) onToast('Mã mời Bộ Lạc phải gồm đúng 6 ký tự chữ/số!', 'bad');
      return { ok: false, msg: 'Mã mời Bộ Lạc phải gồm đúng 6 ký tự chữ/số!' };
    }
    if (!MP.netOnline || typeof Peer === 'undefined') {
      MP.status = 'offline';
      MP.hostOffline = false;
      if (onToast) onToast('Đang Offline hoặc chưa tải PeerJS — bạn vẫn chơi đơn bình thường.', 'info');
      return { ok: false, msg: 'Đang Offline — không thể kết nối Bộ Lạc lúc này.' };
    }
    MP.disconnect(state, true);
    MP.roomCode = clean;
    MP.isHost = false;
    MP.hostOffline = false;
    MP.status = 'connecting';

    const markHostOffline = (reason) => {
      clearJoinTimeout();
      MP.status = 'host_offline';
      MP.hostOffline = true;
      if (MP.peer) { try { MP.peer.destroy(); } catch (e) {} MP.peer = null; }
      const msg = `⚠️ Chủ Bộ Lạc [${clean}] hiện chưa online — bạn vẫn có thể chơi đơn bình thường!`;
      if (onToast) onToast(msg, 'info');
      if (onChat) onChat('[Bộ Lạc] ' + msg + (reason ? ' (' + reason + ')' : ''), 'sys');
      if (MP.onTribeUpdated) MP.onTribeUpdated();
    };

    const clientPeer = new Peer();
    MP.peer = clientPeer;
    MP.joinTimeout = setTimeout(() => {
      if (MP.status === 'connecting' && Object.keys(MP.conns).length === 0) {
        markHostOffline('hết thời gian chờ');
      }
    }, 7000);

    clientPeer.on('open', () => {
      const conn = clientPeer.connect('KNG-TRIBE-' + clean);
      if (!conn) { markHostOffline('không tạo được kết nối'); return; }
      setupConn(conn, state, onChat, onToast, clean);
    });
    clientPeer.on('error', err => {
      const et = cleanStr(err && (err.type || err.message), 40, 'network');
      if (et === 'peer-unavailable' || et === 'network' || et === 'disconnected' || MP.status === 'connecting') {
        markHostOffline(et);
      } else {
        clearJoinTimeout();
        MP.status = 'offline';
        if (onToast) onToast('Lỗi kết nối Bộ Lạc: ' + et, 'bad');
        if (MP.onTribeUpdated) MP.onTribeUpdated();
      }
    });
    return { ok: true, code: clean };
  };

  MP.autoConnectTribe = function(state, onChat, onToast) {
    if (!state || !state.tribe) return;
    if (!state.tribe.inviteCode || cleanCode(state.tribe.inviteCode).length !== 6) {
      state.tribe.inviteCode = genCode();
      state.tribe.isFounder = true;
      state.tribe.founderName = cleanStr(state.player && state.player.name, 32, 'Thợ Săn');
    }
    const isOwner = !!state.tribe.isFounder || (state.player && state.tribe.founderName === state.player.name);
    if (isOwner) MP.hostTribe(state, onChat, onToast);
    else MP.joinTribeByCode(state.tribe.inviteCode, state, onChat, onToast);
  };

  function setupConn(conn, state, onChat, onToast, joiningCode) {
    conn.on('open', () => {
      clearJoinTimeout();
      MP.conns[conn.peer] = conn;
      MP.hostOffline = false;
      if (!MP.isHost) {
        MP.status = 'client';
        const code = cleanCode(joiningCode || (state.tribe && state.tribe.inviteCode) || MP.roomCode || '');
        if (code) {
          conn.send({
            type: 'tribe_join',
            inviteCode: code,
            memberName: cleanStr(state.player && state.player.name, 32, 'Thợ Săn'),
            lv: Math.floor(cleanNum(state.player && state.player.lv, 1, 999, 1))
          });
        }
      }
      if (onToast) onToast('Đã kết nối với thành viên Bộ Lạc!', 'good');
      if (onChat) onChat('[Bộ Lạc] Kết nối P2P thành công!', 'peer');
      if (MP.isHost && state.tribe) conn.send({ type: 'tribe_sync', tribe: state.tribe });
      if (MP.isHost && typeof window.KNG.onWorldAdminPeerConnected === 'function') {
        try { window.KNG.onWorldAdminPeerConnected(conn, state); } catch (e) {}
      }
      if (MP.onTribeUpdated) MP.onTribeUpdated();
    });
    conn.on('data', data => {
      if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;
      const type = cleanStr(data.type, 32, '');
      if (type === 'pos') {
        const pl = data.payload;
        if (!pl || typeof pl !== 'object' || Array.isArray(pl)) return;
        const x = cleanNum(pl.x, -50000, 50000, 0);
        const y = cleanNum(pl.y, -50000, 50000, 0);
        const aimAngle = cleanNum(pl.aimAngle, -Math.PI * 4, Math.PI * 4, 0);
        const cleanPos = {
          name: cleanStr(pl.name, 32, 'Người chơi'),
          heroId: cleanStr(pl.heroId, 32, 'hunter'),
          zoneId: cleanStr(pl.zoneId, 40, 'camp'),
          x, y,
          dir: ALLOWED_DIRS.includes(pl.dir) ? pl.dir : 'down',
          aimAngle,
          lv: Math.floor(cleanNum(pl.lv, 1, 999, 1)),
          hp: cleanNum(pl.hp, 0, 1e6, 100),
          maxHp: cleanNum(pl.maxHp, 1, 1e6, 100),
          weaponId: cleanStr(pl.weaponId, 40, 'fists'),
          armorId: cleanStr(pl.armorId, 40, ''),
          mounted: !!pl.mounted,
          mountId: typeof pl.mountId === 'string' ? cleanStr(pl.mountId, 40, '') : null,
          mountElem: typeof pl.mountElem === 'string' ? cleanStr(pl.mountElem, 20, '') : null,
          mountGender: pl.mountGender === 'female' ? 'female' : (pl.mountGender === 'none' ? 'none' : 'male'),
          flying: !!pl.flying,
          sitting: !!pl.sitting,
          tribeId: typeof pl.tribeId === 'string' ? cleanStr(pl.tribeId, 40, '') : null,
          tribeName: cleanStr(pl.tribeName, 40, ''),
          isGM: false
        };
        const prev = state.peers[conn.peer];
        if (!prev || prev.zoneId !== cleanPos.zoneId || Math.hypot(x - (prev.x || 0), y - (prev.y || 0)) > 450) {
          state.peers[conn.peer] = Object.assign({ id: conn.peer, targetX: x, targetY: y, targetAim: aimAngle }, cleanPos);
        } else {
          Object.assign(prev, cleanPos, { id: conn.peer, x: prev.x, y: prev.y, aimAngle: prev.aimAngle, targetX: x, targetY: y, targetAim: aimAngle });
        }
        if (MP.isHost) Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send({ type: 'pos', payload: cleanPos }); });
      } else if (type === 'emote') {
        const name = cleanStr(data.name, 32, 'Người chơi');
        const icon = cleanStr(data.icon, 8, '👋');
        const text = cleanStr(data.text, 40, '');
        const pr = state.peers[conn.peer];
        if (pr) pr.emote = { icon, text, until: Date.now() + 3800 };
        if (onChat) onChat(`${name}: ${icon} ${text}`, 'peer');
        if (MP.isHost) Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send({ type: 'emote', name, icon, text }); });
      } else if (type === 'chat') {
        const ch = data.channel === 'tribe' ? 'tribe' : 'world';
        const tribeId = typeof data.tribeId === 'string' ? cleanStr(data.tribeId, 40, '') : null;
        if (ch === 'tribe' && state.tribe && tribeId !== state.tribe.id) return;
        const name = cleanStr(data.name, 32, 'Người chơi');
        const text = cleanStr(data.text, 120, '');
        if (!text) return;
        const prefix = ch === 'tribe' ? '[Bộ Lạc] ' : '';
        if (onChat) onChat(`${prefix}${name}: ${text}`, ch === 'tribe' ? 'sys' : 'peer');
        if (MP.isHost) Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send({ type: 'chat', name, text, channel: ch, tribeId }); });
      } else if (type === 'party_invite') {
        const fromName = cleanStr(data.fromName, 32, '');
        if (!fromName) return;
        const lv = Math.floor(cleanNum(data.lv, 1, 999, 1));
        const heroId = cleanStr(data.heroId, 32, 'hunter');
        if (MP.party.members.length < MP.party.maxSize && !MP.party.members.some(m => m.name === fromName)) {
          MP.party.members.push({ id: conn.peer, name: fromName, lv, heroId });
          if (onToast) onToast(`🤝 ${fromName} đã gia nhập Tổ Đội (${MP.party.members.length}/4)!`, 'good');
        }
      } else if (type === 'party_exp') {
        const zoneId = cleanStr(data.zoneId, 40, '');
        const fromName = cleanStr(data.fromName, 32, '');
        const amount = Math.floor(cleanNum(data.amount, 0, 100000, 0));
        if (amount > 0 && zoneId === state.zoneId && MP.isInParty(fromName) && window.KNG.onPartyExp) {
          window.KNG.onPartyExp(amount, fromName);
        }
      } else if (type === 'tribe_join') {
        if (!MP.isHost || !state.tribe) return;
        const code = cleanCode(data.inviteCode);
        if (!code || code !== cleanCode(state.tribe.inviteCode)) return;
        const memberName = cleanStr(data.memberName, 32, '');
        if (!memberName) return;
        if (!Array.isArray(state.tribe.members)) state.tribe.members = [];
        if (!state.tribe.members.some(m => m.name === memberName) && state.tribe.members.length < 20) {
          state.tribe.members.push({ name: memberName, role: 'Thành Viên', joinedAt: Date.now() });
          MP.addTribeLog(state, `${memberName} đã gia nhập Bộ Lạc!`);
          if (onToast) onToast(`🏰 ${memberName} đã gia nhập Bộ Lạc!`, 'good');
        }
        conn.send({ type: 'tribe_sync', tribe: state.tribe });
        MP.broadcast({ type: 'tribe_sync', tribe: state.tribe });
        if (MP.onTribeUpdated) MP.onTribeUpdated();
      } else if (type === 'tribe_leave') {
        if (!MP.isHost || !state.tribe) return;
        const memberName = cleanStr(data.memberName, 32, '');
        if (!memberName || memberName === state.tribe.founderName) return;
        const before = (state.tribe.members || []).length;
        state.tribe.members = (state.tribe.members || []).filter(m => m.name !== memberName);
        if (state.tribe.members.length < before) {
          MP.addTribeLog(state, `${memberName} đã rời Bộ Lạc.`);
          MP.broadcast({ type: 'tribe_sync', tribe: state.tribe });
          if (MP.onTribeUpdated) MP.onTribeUpdated();
        }
      } else if (type === 'tribe_sync') {
        const cleanTribe = sanitizeTribe(data.tribe);
        if (!cleanTribe) return;
        const isFirstJoin = !state.tribe;
        if (isFirstJoin || (state.tribe.inviteCode && cleanTribe.inviteCode === cleanCode(state.tribe.inviteCode)) || state.tribe.id === cleanTribe.id) {
          const keepFounder = !isFirstJoin && (!!state.tribe.isFounder || !!MP.isHost);
          state.tribe = Object.assign({}, cleanTribe, { isFounder: keepFounder });
          if (isFirstJoin && onToast) onToast(`🏰 Đã gia nhập Bộ Lạc [${cleanTribe.tag}] ${cleanTribe.name}!`, 'good');
          if (MP.onTribeUpdated) MP.onTribeUpdated();
        }
      } else if (type === 'world_admin_sync') {
        if (MP.isHost) return;
        const ownerName = cleanStr(data.ownerName, 32, 'Chủ Phòng');
        const admins = Array.isArray(data.admins)
          ? data.admins.slice(0, 30).map(x => cleanStr(x, 32, '')).filter(Boolean)
          : [];
        if (typeof window.KNG.onWorldAdminSync === 'function') {
          window.KNG.onWorldAdminSync({ ownerName, admins }, state);
        }
      } else if (type === 'world_rules_sync') {
        if (MP.isHost) return;
        const rawDelay = Number(data.respawnDelaySec);
        const respawnDelaySec = [0, 5, 10].includes(rawDelay) ? rawDelay : 5;
        if (typeof window.KNG.onWorldRulesSync === 'function') {
          window.KNG.onWorldRulesSync({ respawnDelaySec }, state);
        }
      } else if (type.startsWith('trade_')) {
        const targetPeer = typeof data.targetPeer === 'string' ? cleanStr(data.targetPeer, 64, '') : '';
        const cleanTradeData = {
          type,
          targetPeer: targetPeer || undefined,
          fromName: cleanStr(data.fromName, 32, 'Người chơi'),
          locked: !!data.locked,
          offer: type === 'trade_update' ? sanitizeTradeOffer(data.offer) : undefined
        };
        if (targetPeer && MP.peer && targetPeer !== MP.peer.id) {
          if (MP.isHost && MP.conns[targetPeer] && MP.conns[targetPeer].open) {
            MP.conns[targetPeer].send(cleanTradeData);
          }
          return;
        }
        if (window.KNG.onTradeEvent) window.KNG.onTradeEvent(type.slice(6), conn.peer, cleanTradeData);
      }
    });
    conn.on('close', () => {
      delete MP.conns[conn.peer];
      delete state.peers[conn.peer];
      if (!MP.isHost && Object.keys(MP.conns).length === 0 && MP.status === 'client') {
        MP.status = 'host_offline';
        MP.hostOffline = true;
        if (onToast) onToast('⚠️ Chủ Bộ Lạc đã thoát — bạn vẫn tiếp tục chơi đơn bình thường.', 'info');
      }
      if (MP.onTribeUpdated) MP.onTribeUpdated();
    });
    conn.on('error', () => {
      if (!MP.isHost && MP.status === 'connecting') {
        clearJoinTimeout();
        MP.status = 'host_offline';
        MP.hostOffline = true;
        if (onToast) onToast('⚠️ Không kết nối được Chủ Bộ Lạc — bạn vẫn có thể chơi đơn bình thường.', 'info');
        if (MP.onTribeUpdated) MP.onTribeUpdated();
      }
    });
  }

  MP.sendToPeer = function(peerId, msg) {
    const c = MP.conns[peerId];
    if (c && c.open) { c.send(msg); return true; }
    if (!MP.isHost && Object.keys(MP.conns).length > 0) {
      MP.broadcast(Object.assign({ targetPeer: peerId }, msg));
      return true;
    }
    return false;
  };

  MP.sendChat = function(name, text, channel, _isGM, tribeId) {
    const cleanText = cleanStr(text, 120, '');
    if (!cleanText) return;
    MP.broadcast({
      type: 'chat',
      name: cleanStr(name, 32, 'Người chơi'),
      text: cleanText,
      channel: channel === 'tribe' ? 'tribe' : 'world',
      tribeId: typeof tribeId === 'string' ? cleanStr(tribeId, 40, '') : null
    });
  };

  MP.sendEmote = function(name, icon, text) {
    MP.broadcast({
      type: 'emote',
      name: cleanStr(name, 32, 'Người chơi'),
      icon: cleanStr(icon, 8, '👋'),
      text: cleanStr(text, 40, '')
    });
  };

  MP.isAlly = function(peer, state) {
    if (!peer) return false;
    if (MP.isInParty(peer.name)) return true;
    return !!(state && state.tribe && peer.tribeId && peer.tribeId === state.tribe.id);
  };

  // Smooth 120FPS position & aim interpolation between 12Hz network packets
  MP.interpolatePeers = function(dt, state) {
    if (!state || !state.peers) return;
    const alpha = 1 - Math.pow(0.0004, Math.min(0.1, dt || 0.016));
    Object.values(state.peers).forEach(pr => {
      if (pr.targetX === undefined || pr.targetY === undefined) return;
      const dx = pr.targetX - pr.x, dy = pr.targetY - pr.y;
      if (Math.hypot(dx, dy) > 450) { pr.x = pr.targetX; pr.y = pr.targetY; }
      else { pr.x += dx * alpha; pr.y += dy * alpha; }
      if (pr.targetAim !== undefined) {
        let da = pr.targetAim - (pr.aimAngle || 0);
        while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        pr.aimAngle = (pr.aimAngle || 0) + da * alpha;
      }
    });
  };

  // ===== PARTY (Tổ Đội — max 4) =====
  MP.isInParty = function(name) {
    return MP.party.members.some(m => m.name === name);
  };

  MP.inviteToParty = function(peerId, peerObj, state) {
    if (!peerObj) return { ok: false, msg: 'Người chơi không còn kết nối!' };
    if (MP.party.members.length >= MP.party.maxSize) return { ok: false, msg: 'Tổ đội đã đủ 4 người!' };
    const pName = cleanStr(peerObj.name, 32, 'Người chơi');
    if (MP.party.members.some(m => m.name === pName)) return { ok: false, msg: 'Người này đã ở trong Tổ Đội!' };
    MP.party.members.push({ id: peerId, name: pName, lv: Math.floor(cleanNum(peerObj.lv, 1, 999, 1)), heroId: cleanStr(peerObj.heroId, 32, 'hunter') });
    MP.sendToPeer(peerId, { type: 'party_invite', fromName: cleanStr(state.player.name, 32, 'Thợ Săn'), lv: state.player.lv, heroId: state.player.heroId });
    return { ok: true, msg: `Đã thêm ${pName} vào Tổ Đội!` };
  };

  MP.leaveParty = function() {
    MP.party.members = [];
  };

  MP.shareExp = function(amount, zoneId, fromName) {
    if (MP.party.members.length === 0) return;
    MP.broadcast({ type: 'party_exp', amount: Math.max(5, Math.round(amount * 0.4)), zoneId, fromName: cleanStr(fromName, 32, 'Thợ Săn') });
  };

  // ===== TRIBE (Bộ Lạc — Key L, P2P Invite Code) =====
  MP.createTribe = function(state, name, tag, onChat, onToast) {
    const clean = cleanStr(name, 28, '');
    if (clean.length < 2) return { ok: false, msg: 'Tên Bộ Lạc tối thiểu 2 ký tự.' };
    const inviteCode = genCode();
    const founderName = cleanStr(state.player && state.player.name, 32, 'Thợ Săn');
    const cleanTag = (cleanStr(tag, 4, '') || clean.slice(0, 3)).toUpperCase().slice(0, 4);
    const t = {
      id: 'tribe_' + inviteCode,
      inviteCode,
      name: clean,
      tag: cleanTag,
      isFounder: true,
      founderName,
      members: [{ name: founderName, role: 'Tộc Trưởng', joinedAt: Date.now() }],
      storage: { wood: 10, stone: 10 },
      sharedDoors: true,
      sharedPets: true,
      log: []
    };
    state.tribe = t;
    MP.addTribeLog(state, `${founderName} đã sáng lập Bộ Lạc [${t.tag}] ${t.name}! (Mã mời: ${inviteCode})`);
    MP.hostTribe(state, onChat, onToast);
    return { ok: true, inviteCode, msg: `Đã lập Bộ Lạc [${t.tag}] ${t.name} • Mã mời: ${inviteCode}` };
  };

  MP.leaveTribe = function(state, onChat, onToast) {
    if (!state || !state.tribe) return;
    const oldName = cleanStr(state.tribe.name, 28, 'Bộ Lạc');
    const myName = cleanStr(state.player && state.player.name, 32, 'Thợ Săn');
    if (Object.keys(MP.conns).length > 0) {
      MP.broadcast({ type: 'tribe_leave', memberName: myName });
    }
    MP.disconnect(state);
    MP.leaveParty();
    state.tribe = null;
    MP.hostOffline = false;
    if (onToast) onToast(`🚪 Đã rời Bộ Lạc ${oldName}.`, 'info');
    if (onChat) onChat(`[Bộ Lạc] Bạn đã rời ${oldName}.`, 'sys');
    if (MP.onTribeUpdated) MP.onTribeUpdated();
  };

  MP.addTribeLog = function(state, text) {
    if (!state.tribe) return;
    const ts = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    state.tribe.log = state.tribe.log || [];
    state.tribe.log.push(`[${ts}] ${cleanStr(text, 120, '')}`);
    if (state.tribe.log.length > 50) state.tribe.log.shift();
    MP.broadcast({ type: 'tribe_sync', tribe: state.tribe });
  };

  MP.cycleMemberRole = function(state, memberName) {
    if (!state.tribe) return;
    const m = state.tribe.members.find(x => x.name === memberName);
    if (!m) return;
    m.role = ROLES[(ROLES.indexOf(m.role) + 1) % ROLES.length];
    MP.addTribeLog(state, `Cập nhật chức vụ ${m.name} → ${m.role}.`);
  };

  MP.sendWorldAdminSync = function(ownerName, admins, targetConn) {
    if (!MP.isHost) return;
    const msg = {
      type: 'world_admin_sync',
      ownerName: cleanStr(ownerName, 32, 'Chủ Phòng'),
      admins: Array.isArray(admins) ? admins.slice(0, 30).map(x => cleanStr(x, 32, '')).filter(Boolean) : []
    };
    if (targetConn && targetConn.open) {
      targetConn.send(msg);
    } else {
      MP.broadcast(msg);
    }
  };

  MP.sendWorldRulesSync = function(rules, targetConn) {
    if (!MP.isHost) return;
    const rawDelay = rules && Number(rules.respawnDelaySec);
    const respawnDelaySec = [0, 5, 10].includes(rawDelay) ? rawDelay : 5;
    const msg = {
      type: 'world_rules_sync',
      respawnDelaySec
    };
    if (targetConn && targetConn.open) {
      targetConn.send(msg);
    } else {
      MP.broadcast(msg);
    }
  };

  MP.tick = function(dt, state) {
    if (Object.keys(MP.conns).length === 0) return;
    MP.syncTimer += dt;
    if (MP.syncTimer < 0.08) return; // ~12.5 Hz (light on mobile 4G)
    MP.syncTimer = 0;
    const p = state.player;
    MP.broadcast({
      type: 'pos',
      payload: {
        name: cleanStr(p.name, 32, 'Thợ Săn'), heroId: p.heroId, zoneId: state.zoneId,
        x: Math.round(p.x), y: Math.round(p.y),
        dir: p.dir || 'down', aimAngle: Number((p.aimAngle || 0).toFixed(2)),
        lv: p.lv, hp: Math.round(p.hp), maxHp: p.maxHp,
        weaponId: p.weaponId, armorId: p.armorId,
        mounted: !!state.mounted,
        mountId: (state.mounted && state.activePet) ? state.activePet.creatureId : null,
        mountElem: (state.mounted && state.activePet) ? state.activePet.element : null,
        mountGender: (state.mounted && state.activePet) ? state.activePet.gender : 'male',
        flying: !!state.flying, sitting: !!state.sitting,
        tribeId: state.tribe ? state.tribe.id : null,
        tribeName: state.tribe ? '[' + state.tribe.tag + '] ' + state.tribe.name : ''
      }
    });
  };

  MP.disconnect = function(state, keepOfflineNotice) {
    clearJoinTimeout();
    Object.values(MP.conns).forEach(c => { try { c.close(); } catch (e) {} });
    MP.conns = {};
    if (MP.peer) { try { MP.peer.destroy(); } catch (e) {} MP.peer = null; }
    MP.status = 'offline';
    MP.isHost = false;
    if (!keepOfflineNotice) { MP.roomCode = null; MP.hostOffline = false; }
    if (state) state.peers = {};
  };

  // Seasonal World Events
  MP.EVENTS = [
    { id: 'x2_exp', name: 'X2 Kinh Nghiệm Hoang Dã', desc: 'Tăng gấp đôi EXP nhận được khi săn quái.' },
    { id: 'elem_storm', name: 'Bão Nguyên Tố', desc: 'Tỉ lệ xuất hiện sinh vật Nhiễm Nguyên Tố (x1.5) tăng vọt.' },
    { id: 'mecha_march', name: 'Binh Đoàn Cơ Khí', desc: 'Rơi thêm Linh Kiện Thép & Hợp Kim từ mọi quái.' }
  ];

  MP.getActiveEvent = function() {
    const idx = Math.floor(Date.now() / (1000 * 60 * 10)) % MP.EVENTS.length;
    return MP.EVENTS[idx];
  };

  window.KNG.MP = MP;
})();
