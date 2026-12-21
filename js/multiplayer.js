window.KNG = window.KNG || {};

(function() {
  const MP = {
    peer: null,
    roomCode: null,
    isHost: false,
    conns: {},
    status: 'offline',
    syncTimer: 0
  };

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  MP.createRoom = function(state, onChat, onToast) {
    if (typeof Peer === 'undefined') {
      onToast('Không tải được PeerJS (đang offline). Chơi đơn vẫn hoạt động!', 'bad');
      return null;
    }
    MP.disconnect(state);
    const code = genCode();
    MP.roomCode = code;
    MP.isHost = true;
    MP.status = 'connecting';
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
      onToast('Lỗi PeerJS: ' + (err.type || err.message), 'bad');
    });
    return code;
  };

  MP.joinRoom = function(code, state, onChat, onToast) {
    code = (code || '').trim().toUpperCase();
    if (!code) { onToast('Vui lòng nhập Mã Phòng!', 'bad'); return; }
    if (typeof Peer === 'undefined') {
      onToast('Không tải được PeerJS (đang offline).', 'bad');
      return;
    }
    MP.disconnect(state);
    MP.roomCode = code;
    MP.isHost = false;
    MP.status = 'connecting';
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
      onChat('[P2P] Kết nối thành công!', 'peer');
    });
    conn.on('data', data => {
      if (!data || !data.type) return;
      if (data.type === 'pos') {
        state.peers[conn.peer] = data.payload;
        if (MP.isHost) {
          Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send(data); });
        }
      } else if (data.type === 'chat') {
        onChat(`${data.name}: ${data.text}`, 'peer');
        if (MP.isHost) {
          Object.values(MP.conns).forEach(c => { if (c.peer !== conn.peer && c.open) c.send(data); });
        }
      }
    });
    conn.on('close', () => {
      delete MP.conns[conn.peer];
      delete state.peers[conn.peer];
    });
  }

  MP.sendChat = function(name, text) {
    const msg = { type: 'chat', name, text };
    Object.values(MP.conns).forEach(c => { if (c.open) c.send(msg); });
  };

  MP.tick = function(dt, state) {
    if (Object.keys(MP.conns).length === 0) return;
    MP.syncTimer += dt;
    if (MP.syncTimer < 0.09) return;
    MP.syncTimer = 0;
    const p = state.player;
    const msg = {
      type: 'pos',
      payload: {
        name: p.name, heroId: p.heroId, zoneId: state.zoneId,
        x: Math.round(p.x), y: Math.round(p.y),
        lv: p.lv, hp: Math.round(p.hp), maxHp: p.maxHp
      }
    };
    Object.values(MP.conns).forEach(c => { if (c.open) c.send(msg); });
  };

  MP.disconnect = function(state) {
    Object.values(MP.conns).forEach(c => { try { c.close(); } catch (e) {} });
    MP.conns = {};
    if (MP.peer) { try { MP.peer.destroy(); } catch (e) {} MP.peer = null; }
    MP.status = 'offline';
    MP.roomCode = null;
    if (state) state.peers = {};
  };

  // World Events rotation
  MP.EVENTS = [
    { id: 'x2_exp', name: 'X2 Kinh Nghiệm Hoang Dã', desc: 'Tăng gấp đôi EXP nhận được khi săn quái.' },
    { id: 'elem_storm', name: 'Bão Nguyên Tố', desc: 'Tỉ lệ xuất hiện sinh vật Nhiễm Nguyên Tố tăng vọt.' },
    { id: 'mecha_march', name: 'Binh Đoàn Cơ Khí', desc: 'Rơi thêm Phế Liệu Thép & Hợp Kim từ mọi quái.' }
  ];

  MP.getActiveEvent = function() {
    const idx = Math.floor(Date.now() / (1000 * 60 * 10)) % MP.EVENTS.length;
    return MP.EVENTS[idx];
  };

  window.KNG.MP = MP;
})();
