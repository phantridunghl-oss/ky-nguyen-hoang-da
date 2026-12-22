window.KNG = window.KNG || {};

(function() {
  const MP = {
    peer: null,
    roomCode: null,
    isHost: false,
    conns: {},
    status: 'offline',
    netOnline: (typeof navigator !== 'undefined' ? navigator.onLine : true),
    syncTimer: 0,
    trade: null,
    party: { maxSize: 4, members: [] }, // [{ id, name, lv, heroId, isLeader }]
    tribe: null // { id, name, tag, members:[{name, role}], sharedStorage:{}, sharedPets:true, sharedDoors:true, log:[] }
  };

  const ROLES = ['Thành Viên', 'Trưởng Lão', 'Tộc Trưởng'];
  MP.ROLES = ROLES;

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  MP.initNetworkWatchers = function(state, onNetChange, onToast) {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    const syncBadge = () => {
      MP.netOnline = navigator.onLine;
      if (onNetChange) onNetChange(MP.netOnline);
    };
    window.addEventListener('online', () => {
      syncBadge();
      if (onToast) onToast('🟢 Đã có mạng trở lại (ONLINE)! Có thể vào phòng P2P.', 'good');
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

  MP.PUBLIC_WORLD_ID = 'KNG-WORLD-01';

  MP.autoJoinPublicWorld = function(state, onChat, onToast) {
    if (!MP.netOnline || typeof Peer === 'undefined') return;
    MP.disconnect(state, true);
    MP.roomCode = 'WORLD';
    MP.isHost = true;
    MP.status = 'connecting';
    const hostPeer = new Peer(MP.PUBLIC_WORLD_ID);
    MP.peer = hostPeer;
    hostPeer.on('open', () => {
      MP.status = 'host';
      if (onChat) onChat('[Thế giới] Bạn đã kết nối Thế Giới Chung Online (Host: WORLD-01).', 'sys');
    });
    hostPeer.on('connection', conn => setupConn(conn, state, onChat, onToast));
    hostPeer.on('error', err => {
      if (err && err.type === 'unavailable-id') {
        try { hostPeer.destroy(); } catch (e) {}
        MP.isHost = false;
        const clientPeer = new Peer();
        MP.peer = clientPeer;
        clientPeer.on('open', () => {
          const conn = clientPeer.connect(MP.PUBLIC_WORLD_ID);
          setupConn(conn, state, onChat, onToast);
        });
        clientPeer.on('error', () => { MP.status = 'offline'; });
      } else {
        MP.status = 'offline';
      }
    });
  };

  MP.createRoom = function(state, onChat, onToast) {
    if (!MP.netOnline || typeof Peer === 'undefined') {
      onToast('Đang Offline hoặc chưa tải PeerJS. Trò chơi vẫn chạy mượt ở chế độ Offline!', 'info');
      return null;
    }
    MP.disconnect(state);
    const code = genCode();
    MP.roomCode = code; MP.isHost = true; MP.status = 'connecting';
    const peer = new Peer('KNG-' + code);
    MP.peer = peer;
    peer.on('open', () => {
      MP.status = 'host';
      onToast(`Đã tạo phòng P2P: ${code}`, 'good');
      onChat(`[Hệ thống] Phòng P2P đã mở: ${code}`, 'sys');
    });
    peer.on('connection', conn => setupConn(conn, state, onChat, onToast));
    peer.on('error', err => {
      MP.status = 'offline';
      onToast('Lỗi PeerJS: ' + (err.type || err.message) + ' — tự chuyển Offline.', 'info');
    });
    return code;
  };

  MP.joinRoom = function(code, state, onChat, onToast) {
    code = (code || '').trim().toUpperCase();
    if (!code) { onToast('Vui lòng nhập Mã Phòng!', 'bad'); return; }
    if (!MP.netOnline || typeof Peer === 'undefined') {
      onToast('Đang Offline — không thể vào phòng Online.', 'info');
      return;
    }
    MP.disconnect(state);
    MP.roomCode = code; MP.isHost = false; MP.status = 'connecting';
    const peer = new Peer();
    MP.peer = peer;
    peer.on('open', () => {
      const conn = peer.connect('KNG-' + code);
      setupConn(conn, state, onChat, onToast);
    });
    peer.on('error', err => {
      MP.status = 'offline';
      onToast('Không vào được phòng: ' + (err.type || err.message), 'bad');
    });
  };

  function setupConn(conn, state, onChat, onToast) {
    conn.on('open', () => {
      MP.conns[conn.peer] = conn;
      if (!MP.isHost) MP.status = 'client';
      onToast('Đã kết nối với người chơi P2P!', 'good');
      onChat('[P2P] Kết nối đồng đội thành công!', 'peer');
      if (state.tribe) conn.send({ type: 'tribe_sync', tribe: state.tribe });
    });
    conn.on('data', data => {
      if (!data || !data.type) return;
      if (data.type === 'pos') {
        const pl = data.payload || {};
        const prev = state.peers[conn.peer];
        if (!prev || prev.zoneId !== pl.zoneId || Math.hypot((pl.x || 0) - (prev.x || 0), (pl.y || 0) - (prev.y || 0)) > 450) {
          state.peers[conn.peer] = Object.assign({ id: conn.peer, targetX: pl.x, targetY: pl.y, targetAim: pl.aimAngle || 0 }, pl);
        } else {
          Object.assign(prev, pl, { id: conn.peer, x: prev.x, y: prev.y, aimAngle: prev.aimAngle, targetX: pl.x, targetY: pl.y, targetAim: pl.aimAngle || 0 });
        }
        if (MP.isHost) Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send(data); });
      } else if (data.type === 'emote') {
        const pr = state.peers[conn.peer];
        if (pr) pr.emote = { icon: data.icon, text: data.text, until: Date.now() + 3800 };
        if (onChat) onChat(`${data.name || 'Người chơi'}: ${data.icon} ${data.text}`, 'peer');
        if (MP.isHost) Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send(data); });
      } else if (data.type === 'chat') {
        const ch = data.channel || 'world';
        if (ch === 'tribe' && state.tribe && data.tribeId !== state.tribe.id) return;
        const prefix = ch === 'tribe' ? '[Bộ Lạc] ' : '';
        onChat(`${prefix}${data.isGM ? '[GM] ' : ''}${data.name}: ${data.text}`, ch === 'tribe' ? 'sys' : 'peer');
        if (MP.isHost) Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send(data); });
      } else if (data.type === 'party_invite') {
        if (MP.party.members.length < MP.party.maxSize) {
          if (!MP.party.members.some(m => m.name === data.fromName)) {
            MP.party.members.push({ id: conn.peer, name: data.fromName, lv: data.lv || 1, heroId: data.heroId || 'hunter' });
            onToast(`🤝 ${data.fromName} đã gia nhập Tổ Đội (${MP.party.members.length}/4)!`, 'good');
          }
        }
      } else if (data.type === 'party_exp') {
        if (data.zoneId === state.zoneId && MP.isInParty(data.fromName) && window.KNG.onPartyExp) {
          window.KNG.onPartyExp(data.amount, data.fromName);
        }
      } else if (data.type === 'tribe_sync') {
        if (state.tribe && data.tribe && state.tribe.id === data.tribe.id) {
          state.tribe.storage = Object.assign(state.tribe.storage || {}, data.tribe.storage || {});
          if (Array.isArray(data.tribe.log)) {
            state.tribe.log = data.tribe.log.slice(-40);
          }
        }
      } else if (data.type && data.type.startsWith('trade_')) {
        if (data.targetPeer && MP.peer && data.targetPeer !== MP.peer.id) {
          if (MP.isHost && MP.conns[data.targetPeer] && MP.conns[data.targetPeer].open) {
            MP.conns[data.targetPeer].send(data);
          }
          return;
        }
        if (window.KNG.onTradeEvent) window.KNG.onTradeEvent(data.type.slice(6), conn.peer, data);
      }
    });
    conn.on('close', () => {
      delete MP.conns[conn.peer];
      delete state.peers[conn.peer];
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

  MP.sendChat = function(name, text, channel, isGM, tribeId) {
    MP.broadcast({ type: 'chat', name, text, channel: channel || 'world', isGM: !!isGM, tribeId: tribeId || null });
  };

  MP.sendEmote = function(name, icon, text) {
    MP.broadcast({ type: 'emote', name, icon, text });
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
    if (MP.party.members.length >= MP.party.maxSize) return { ok: false, msg: 'Tổ đội đã đủ 4 người!' };
    if (MP.party.members.some(m => m.name === peerObj.name)) return { ok: false, msg: 'Người này đã ở trong Tổ Đội!' };
    MP.party.members.push({ id: peerId, name: peerObj.name, lv: peerObj.lv || 1, heroId: peerObj.heroId || 'hunter' });
    const c = MP.conns[peerId];
    if (c && c.open) c.send({ type: 'party_invite', fromName: state.player.name, lv: state.player.lv, heroId: state.player.heroId });
    return { ok: true, msg: `Đã thêm ${peerObj.name} vào Tổ Đội!` };
  };

  MP.leaveParty = function() {
    MP.party.members = [];
  };

  MP.shareExp = function(amount, zoneId, fromName) {
    if (MP.party.members.length === 0) return;
    MP.broadcast({ type: 'party_exp', amount: Math.max(5, Math.round(amount * 0.4)), zoneId, fromName });
  };

  // ===== TRIBE (Bộ Lạc — Key L) =====
  MP.createTribe = function(state, name, tag) {
    const clean = (name || '').trim();
    if (clean.length < 2) return { ok: false, msg: 'Tên Bộ Lạc tối thiểu 2 ký tự.' };
    const t = {
      id: 'tribe_' + Date.now(),
      name: clean,
      tag: ((tag || clean.slice(0, 3)).toUpperCase()).slice(0, 4),
      members: [{ name: state.player.name, role: 'Tộc Trưởng', joinedAt: Date.now() }],
      storage: { wood: 10, stone: 10 },
      sharedDoors: true,
      sharedPets: true,
      log: []
    };
    state.tribe = t;
    MP.addTribeLog(state, `${state.player.name} đã sáng lập Bộ Lạc [${t.tag}] ${t.name}!`);
    MP.broadcast({ type: 'tribe_sync', tribe: t });
    return { ok: true, msg: `Đã lập Bộ Lạc [${t.tag}] ${t.name}!` };
  };

  MP.addTribeLog = function(state, text) {
    if (!state.tribe) return;
    const ts = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    state.tribe.log = state.tribe.log || [];
    state.tribe.log.push(`[${ts}] ${text}`);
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

  MP.tick = function(dt, state) {
    if (Object.keys(MP.conns).length === 0) return;
    MP.syncTimer += dt;
    if (MP.syncTimer < 0.08) return; // ~12.5 Hz (light on mobile 4G)
    MP.syncTimer = 0;
    const p = state.player;
    MP.broadcast({
      type: 'pos',
      payload: {
        name: p.name, heroId: p.heroId, zoneId: state.zoneId,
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
        tribeName: state.tribe ? '[' + state.tribe.tag + '] ' + state.tribe.name : '',
        isGM: !!(window.KNG.Auth && window.KNG.Auth.current && window.KNG.Auth.current.isGM)
      }
    });
  };

  MP.disconnect = function(state, keepOfflineNotice) {
    Object.values(MP.conns).forEach(c => { try { c.close(); } catch (e) {} });
    MP.conns = {};
    if (MP.peer) { try { MP.peer.destroy(); } catch (e) {} MP.peer = null; }
    MP.status = 'offline';
    if (!keepOfflineNotice) MP.roomCode = null;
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
