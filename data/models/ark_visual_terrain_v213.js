// ============================================================================
// KỶ NGUYÊN HOANG DÃ — VIỀN ĐỎ MÁU THẤP, HD PIXEL ART 2.5D HÒM/TRỤ/TẾ ĐÀN
// & ĐỒNG BỘ TẦM ĐÁNH MỞ RỘNG (v2.1.3)
// File: data/models/ark_visual_terrain_v213.js
// 0% ctx.shadowBlur • imageSmoothingEnabled = false • Offscreen Canvas Cache
// ============================================================================
(function initArkVisualTerrainV213(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  if (KNG.ArkVisualV213 && KNG.ArkVisualV213._installed) {
    return;
  }

  const VERSION = '2.1.3';
  const _chestHdCache = new Map();
  const _wpCache = new Map();
  const _labCache = new Map();
  const _altarCache = new Map();

  let _stylesInjected = false;
  let _lastHpUpdateMs = 0;

  // ==========================================================================
  // 1. TIỆN ÍCH CANVAS & OFF-SCREEN CACHE
  // ==========================================================================
  function makeCanvas(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function crisp(ctx) {
    ctx.imageSmoothingEnabled = false;
  }

  function drawShadowEllipse(ctx, x, y, rx, ry, alpha) {
    ctx.fillStyle = `rgba(8, 12, 18, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLabel(ctx, text, x, y, color) {
    ctx.font = 'bold 10.5px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#080c12';
    ctx.fillText(text, Math.round(x) + 1, Math.round(y) + 1);
    ctx.fillStyle = color || '#ffe994';
    ctx.fillText(text, Math.round(x), Math.round(y));
  }

  // ==========================================================================
  // 2. HIỆU ỨNG VIỀN ĐỎ MÀN HÌNH KHI MÁU THẤP (< 35% HP, KIỂU ARK)
  // ==========================================================================
  function injectStyles() {
    if (_stylesInjected || typeof document === 'undefined') return;
    _stylesInjected = true;
    const css = document.createElement('style');
    css.id = 'ark-visual-terrain-v213-css';
    css.textContent = `
      @keyframes v213Heartbeat {
        0%, 100% { transform: scale(1); }
        18% { transform: scale(1.015); }
        34% { transform: scale(1); }
        52% { transform: scale(1.012); }
      }
      #v213-low-hp-vignette {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 45;
        opacity: 0;
        background: radial-gradient(
          ellipse at center,
          rgba(160, 12, 18, 0) 42%,
          rgba(155, 10, 18, 0.34) 72%,
          rgba(115, 4, 10, 0.84) 100%
        );
        transition: opacity 0.22s ease;
        will-change: opacity, transform;
      }
      #v213-low-hp-vignette.is-pulsing {
        animation: v213Heartbeat 1.15s ease-in-out infinite;
      }
    `;
    document.head.appendChild(css);
  }

  function ensureLowHpVignetteEl() {
    if (typeof document === 'undefined') return null;
    injectStyles();
    let el = document.getElementById('v213-low-hp-vignette');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v213-low-hp-vignette';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  function updateLowHpVignette(state) {
    const el = ensureLowHpVignetteEl();
    if (!el) return;

    // Ẩn hoàn toàn ở màn hình đăng nhập / chọn thế giới / đang hồi sinh
    const ts = document.getElementById('title-screen');
    const wo = document.getElementById('v200-world-overlay');
    if (
      !state ||
      !state.player ||
      state.player.dead ||
      state.respawnTimer > 0 ||
      (ts && !ts.classList.contains('hidden')) ||
      (wo && !wo.classList.contains('hidden'))
    ) {
      if (el.style.opacity !== '0') el.style.opacity = '0';
      el.classList.remove('is-pulsing');
      return;
    }

    let ratio = (state.player.hp || 0) / Math.max(1, state.player.maxHp || 1);
    if (state.mounted && state.activePet && state.activePet.hp > 0) {
      const mRatio = state.activePet.hp / Math.max(1, state.activePet.maxHp || 1);
      if (mRatio < ratio) ratio = mRatio;
    }

    if (ratio >= 0.35 || ratio <= 0) {
      if (el.style.opacity !== '0') el.style.opacity = '0';
      el.classList.remove('is-pulsing');
      return;
    }

    // Tăng dần mượt từ 35% -> 10% HP
    const t = Math.max(0, Math.min(1, (0.35 - ratio) / 0.25));
    const op = (0.18 + t * 0.72).toFixed(2);
    if (el.style.opacity !== op) el.style.opacity = op;
    el.classList.toggle('is-pulsing', true);
  }

  // ==========================================================================
  // 3. HD PIXEL ART 2.5D — RƯƠNG KHO BÁU (`chest`)
  // ==========================================================================
  const CHEST_THEMES = {
    common:    { wood: '#8f5a31', woodHi: '#b57845', woodDk: '#523018', trim: '#788496', trimHi: '#b0bcc9', gem: '#e2e8f0' },
    bronze:    { wood: '#7d4d2a', woodHi: '#a66b3c', woodDk: '#452712', trim: '#c78b44', trimHi: '#f0b86c', gem: '#ffe18a' },
    silver:    { wood: '#4c5f78', woodHi: '#6b84a3', woodDk: '#293647', trim: '#a8b8c8', trimHi: '#e3edf7', gem: '#64e9ff' },
    rare:      { wood: '#2e5c78', woodHi: '#4583a8', woodDk: '#183447', trim: '#b8c8d8', trimHi: '#edf5ff', gem: '#3df4ff' },
    cyan:      { wood: '#1f5e6e', woodHi: '#2f8ba1', woodDk: '#103540', trim: '#4ae6ff', trimHi: '#b8f7ff', gem: '#ffffff' },
    gold:      { wood: '#7c4b1e', woodHi: '#a8692c', woodDk: '#45270b', trim: '#e0a838', trimHi: '#ffdf7a', gem: '#ff6b4a' },
    epic:      { wood: '#4f2c6b', woodHi: '#744499', woodDk: '#2b163d', trim: '#d49cff', trimHi: '#f2ddff', gem: '#ff70f5' },
    legendary: { wood: '#6e281d', woodHi: '#9e3e2c', woodDk: '#3b120c', trim: '#ffbf3b', trimHi: '#fff0a6', gem: '#00f7ff' }
  };

  function bakeHdChest(tier, opened) {
    const keyTier = String(tier || 'common').toLowerCase();
    const isOpen = !!opened;
    const key = keyTier + '_' + (isOpen ? '1' : '0');
    if (_chestHdCache.has(key)) return _chestHdCache.get(key);

    const p = CHEST_THEMES[keyTier] || CHEST_THEMES.common;
    const c = makeCanvas(64, 64);
    if (!c) return null;
    const ctx = c.getContext('2d');
    crisp(ctx);

    // Viền bóng tiếp đất
    ctx.fillStyle = 'rgba(8, 12, 18, 0.34)';
    ctx.fillRect(10, 52, 44, 6);
    ctx.fillRect(14, 56, 36, 3);

    // Khung viền ngoài thân rương 2.5D
    ctx.fillStyle = '#090d14';
    ctx.fillRect(10, 28, 44, 26);

    // Mặt trước thân rương
    ctx.fillStyle = p.wood;
    ctx.fillRect(12, 30, 40, 22);
    ctx.fillStyle = p.woodHi;
    ctx.fillRect(12, 30, 40, 5);
    ctx.fillStyle = p.woodDk;
    ctx.fillRect(12, 47, 40, 5);
    // Rãnh ván gỗ
    ctx.fillStyle = p.woodDk;
    ctx.fillRect(12, 38, 40, 2);

    // Nẹp thép / vàng hai bên
    ctx.fillStyle = p.trim;
    ctx.fillRect(12, 30, 5, 22);
    ctx.fillRect(47, 30, 5, 22);
    ctx.fillStyle = p.trimHi;
    ctx.fillRect(13, 31, 2, 18);
    ctx.fillRect(48, 31, 2, 18);
    // Đinh tán
    ctx.fillStyle = '#18202c';
    ctx.fillRect(14, 34, 2, 2);
    ctx.fillRect(14, 44, 2, 2);
    ctx.fillRect(48, 34, 2, 2);
    ctx.fillRect(48, 44, 2, 2);

    if (!isOpen) {
      // Nắp vòm 2.5D đóng kín
      ctx.fillStyle = '#090d14';
      ctx.fillRect(12, 14, 40, 16);
      ctx.fillRect(10, 18, 44, 12);

      ctx.fillStyle = p.woodHi;
      ctx.fillRect(14, 16, 36, 6);
      ctx.fillStyle = p.wood;
      ctx.fillRect(12, 20, 40, 8);
      ctx.fillStyle = p.woodDk;
      ctx.fillRect(12, 27, 40, 2);

      // Đai nắp vòm
      ctx.fillStyle = p.trim;
      ctx.fillRect(12, 18, 5, 11);
      ctx.fillRect(47, 18, 5, 11);
      ctx.fillStyle = p.trimHi;
      ctx.fillRect(13, 18, 2, 8);
      ctx.fillRect(48, 18, 2, 8);
      ctx.fillRect(14, 16, 36, 2);

      // Khóa trung tâm + ngọc lấp lánh
      ctx.fillStyle = '#090d14';
      ctx.fillRect(26, 25, 12, 12);
      ctx.fillStyle = p.trim;
      ctx.fillRect(28, 27, 8, 8);
      ctx.fillStyle = p.trimHi;
      ctx.fillRect(28, 27, 8, 2);
      ctx.fillStyle = p.gem;
      ctx.fillRect(30, 29, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(30, 29, 2, 2);
    } else {
      // Nắp vòm bật mở ra sau + lòng rương tối + chút ánh vàng sót lại
      ctx.fillStyle = '#090d14';
      ctx.fillRect(10, 8, 44, 20);
      ctx.fillStyle = p.woodDk;
      ctx.fillRect(12, 10, 40, 16);
      ctx.fillStyle = p.trim;
      ctx.fillRect(12, 10, 5, 16);
      ctx.fillRect(47, 10, 5, 16);
      ctx.fillStyle = p.trimHi;
      ctx.fillRect(12, 10, 40, 3);
      // Lòng rương mở
      ctx.fillStyle = '#140c08';
      ctx.fillRect(14, 26, 36, 6);
      ctx.fillStyle = '#d99e2e';
      ctx.fillRect(18, 28, 6, 3);
      ctx.fillRect(28, 27, 5, 4);
      ctx.fillRect(38, 28, 6, 3);
    }

    _chestHdCache.set(key, c);
    return c;
  }

  // ==========================================================================
  // 4. HD PIXEL ART 2.5D — TRỤ DỊCH CHUYỂN (`waypoint` OBELISK KIỂU ARK)
  // ==========================================================================
  function bakeWaypointSprite(lit) {
    const key = lit ? 'lit' : 'dim';
    if (_wpCache.has(key)) return _wpCache.get(key);

    const c = makeCanvas(96, 128);
    if (!c) return null;
    const ctx = c.getContext('2d');
    crisp(ctx);

    const glow = lit ? '#3df4ff' : '#4a5a6e';
    const glowHi = lit ? '#d9fbff' : '#6f8096';
    const stone = '#526073';
    const stoneHi = '#7b8da3';
    const stoneDk = '#2d3745';

    // Bệ bậc thang đá cổ 3 tầng
    ctx.fillStyle = '#090d14';
    ctx.fillRect(12, 98, 72, 20);
    ctx.fillRect(18, 88, 60, 14);
    ctx.fillRect(26, 78, 44, 14);

    ctx.fillStyle = stoneDk;
    ctx.fillRect(14, 100, 68, 16);
    ctx.fillStyle = stone;
    ctx.fillRect(14, 100, 68, 11);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(14, 100, 68, 3);

    ctx.fillStyle = stoneDk;
    ctx.fillRect(20, 90, 56, 10);
    ctx.fillStyle = stone;
    ctx.fillRect(20, 90, 56, 7);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(20, 90, 56, 2);

    ctx.fillStyle = stone;
    ctx.fillRect(28, 80, 40, 10);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(28, 80, 40, 2);

    // 2 cột dẫn năng lượng hai bên
    for (const px of [24, 62]) {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(px, 34, 10, 56);
      ctx.fillStyle = stoneDk;
      ctx.fillRect(px + 2, 36, 6, 52);
      ctx.fillStyle = stoneHi;
      ctx.fillRect(px + 2, 36, 2, 50);
      // Khe cổ ngữ trên cột
      ctx.fillStyle = glow;
      ctx.fillRect(px + 4, 44, 2, 8);
      ctx.fillRect(px + 4, 58, 2, 8);
      ctx.fillRect(px + 4, 72, 2, 8);
    }

    // Trụ Obelisk trung tâm vuốt nhọn kiểu ARK
    ctx.fillStyle = '#090d14';
    ctx.fillRect(36, 26, 24, 60);
    ctx.fillRect(40, 14, 16, 16);
    ctx.fillStyle = stone;
    ctx.fillRect(38, 28, 20, 56);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(38, 28, 6, 54);
    ctx.fillStyle = stoneDk;
    ctx.fillRect(52, 28, 6, 56);
    // Đỉnh chóp Obelisk
    ctx.fillStyle = stone;
    ctx.fillRect(42, 16, 12, 14);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(42, 16, 4, 12);

    // Khe mạch cổ ngữ Aether dọc thân trụ
    ctx.fillStyle = glow;
    ctx.fillRect(46, 36, 4, 44);
    ctx.fillStyle = glowHi;
    ctx.fillRect(47, 38, 2, 40);
    // Dải năng lượng chân bệ
    ctx.fillStyle = glow;
    ctx.fillRect(30, 84, 36, 3);
    ctx.fillRect(22, 95, 52, 2);
    ctx.fillRect(16, 107, 64, 2);

    _wpCache.set(key, c);
    return c;
  }

  // ==========================================================================
  // 5. HD PIXEL ART 2.5D — TRẠM NGHIÊN CỨU BỎ HOANG (`abandoned_lab` + `ruin_crate`)
  // ==========================================================================
  function bakeAbandonedLabSprite() {
    if (_labCache.has('lab')) return _labCache.get('lab');
    const c = makeCanvas(128, 96);
    if (!c) return null;
    const ctx = c.getContext('2d');
    crisp(ctx);

    // Bóng chân nhà thép
    ctx.fillStyle = 'rgba(8, 12, 18, 0.34)';
    ctx.fillRect(10, 76, 108, 14);

    // Khối chính nhà trạm
    ctx.fillStyle = '#0a0f18';
    ctx.fillRect(14, 24, 92, 58);
    ctx.fillStyle = '#405064';
    ctx.fillRect(16, 26, 88, 54);
    ctx.fillStyle = '#556980';
    ctx.fillRect(16, 26, 88, 10);
    ctx.fillStyle = '#2b3645';
    ctx.fillRect(16, 70, 88, 10);

    // Mái dốc viền kim loại + đường gân rêu
    ctx.fillStyle = '#0a0f18';
    ctx.fillRect(8, 14, 104, 14);
    ctx.fillStyle = '#62768f';
    ctx.fillRect(10, 16, 100, 10);
    ctx.fillStyle = '#8fa4bd';
    ctx.fillRect(10, 16, 100, 3);
    // Rêu phủ nhẹ
    ctx.fillStyle = '#4a7a48';
    ctx.fillRect(14, 22, 14, 4);
    ctx.fillRect(84, 20, 16, 6);
    ctx.fillRect(22, 68, 10, 6);

    // Cửa hầm thép + đèn báo
    ctx.fillStyle = '#0a0f18';
    ctx.fillRect(32, 42, 34, 40);
    ctx.fillStyle = '#1b2430';
    ctx.fillRect(34, 44, 30, 36);
    ctx.fillStyle = '#2d3b4d';
    ctx.fillRect(36, 46, 12, 34);
    ctx.fillRect(50, 46, 12, 34);
    ctx.fillStyle = '#3df4ff';
    ctx.fillRect(46, 36, 6, 3);

    // Cửa sổ kính vỡ
    ctx.fillStyle = '#1c3447';
    ctx.fillRect(74, 42, 20, 14);
    ctx.fillStyle = '#64c2d9';
    ctx.fillRect(76, 44, 8, 4);
    ctx.fillRect(74, 54, 20, 2);

    // Ăng-ten nóc trạm
    ctx.fillStyle = '#8496ab';
    ctx.fillRect(92, 2, 3, 14);
    ctx.fillStyle = '#ff6b4a';
    ctx.fillRect(91, 2, 5, 3);

    _labCache.set('lab', c);
    return c;
  }

  // ==========================================================================
  // 6. HD PIXEL ART 2.5D — 5 TẾ ĐÀN BOSS RIÊNG BIỆT
  // ==========================================================================
  function bakeBossAltarBase(altarKey) {
    if (_altarCache.has(altarKey)) return _altarCache.get(altarKey);
    const c = makeCanvas(160, 144);
    if (!c) return null;
    const ctx = c.getContext('2d');
    crisp(ctx);

    if (altarKey === 'altar_arachne') {
      // Đầm Lầy: Bệ đá rêu + mạng tơ + trụ độc xanh lá
      ctx.fillStyle = '#090d14';
      ctx.fillRect(18, 92, 124, 38);
      ctx.fillRect(28, 76, 104, 24);
      ctx.fillStyle = '#2a3629';
      ctx.fillRect(20, 94, 120, 34);
      ctx.fillStyle = '#40543c';
      ctx.fillRect(20, 94, 120, 16);
      ctx.fillStyle = '#526b4b';
      ctx.fillRect(30, 78, 100, 18);
      // 2 trụ đá quấn rêu & tơ trắng
      for (const px of [24, 114]) {
        ctx.fillStyle = '#090d14';
        ctx.fillRect(px, 28, 22, 66);
        ctx.fillStyle = '#3a4a38';
        ctx.fillRect(px + 2, 30, 18, 62);
        ctx.fillStyle = '#597352';
        ctx.fillRect(px + 2, 30, 6, 60);
        // Sợi tơ & rêu
        ctx.fillStyle = '#d7e3d4';
        ctx.fillRect(px + 4, 38, 14, 2);
        ctx.fillRect(px + 2, 54, 18, 2);
        ctx.fillStyle = '#8ef542';
        ctx.fillRect(px + 9, 44, 4, 8);
        ctx.fillRect(px + 9, 64, 4, 10);
      }
      // Mạng tơ nối giữa 2 trụ
      ctx.fillStyle = '#dce8da';
      ctx.fillRect(44, 36, 72, 2);
      ctx.fillRect(44, 52, 72, 2);
      ctx.fillRect(54, 42, 52, 1);
      ctx.fillRect(62, 60, 36, 1);
      // Lồng bệ cầu độc giữa
      ctx.fillStyle = '#182417';
      ctx.fillRect(60, 62, 40, 26);
      ctx.fillStyle = '#7dff42';
      ctx.fillRect(64, 84, 32, 3);
    } else if (altarKey === 'altar_wendigo') {
      // Đỉnh Tuyết: Bệ băng cổ + các trụ tinh thể băng xanh lam
      ctx.fillStyle = '#09101a';
      ctx.fillRect(16, 94, 128, 36);
      ctx.fillRect(28, 76, 104, 24);
      ctx.fillStyle = '#2d4761';
      ctx.fillRect(18, 96, 124, 32);
      ctx.fillStyle = '#567c9e';
      ctx.fillRect(18, 96, 124, 14);
      ctx.fillStyle = '#cce8fa';
      ctx.fillRect(30, 78, 100, 8);
      ctx.fillStyle = '#4e7396';
      ctx.fillRect(30, 86, 100, 12);
      // 4 trụ tinh thể băng nhọn
      const spires = [[22, 26, 20, 68], [46, 36, 16, 48], [98, 36, 16, 48], [118, 26, 20, 68]];
      for (let i = 0; i < spires.length; i++) {
        const [sx, sy, sw, sh] = spires[i];
        ctx.fillStyle = '#0b1826';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = '#369cd6';
        ctx.fillRect(sx + 2, sy + 4, sw - 4, sh - 6);
        ctx.fillStyle = '#9ce6ff';
        ctx.fillRect(sx + 2, sy + 4, Math.max(4, Math.round(sw * 0.35)), sh - 10);
        ctx.fillStyle = '#f2fbff';
        ctx.fillRect(sx + 4, sy - 6, sw - 8, 10);
        ctx.fillRect(sx + 6, sy - 12, Math.max(4, sw - 12), 6);
      }
      // Bệ trung tâm khắc ấn băng
      ctx.fillStyle = '#19324d';
      ctx.fillRect(62, 62, 36, 26);
      ctx.fillStyle = '#6be8ff';
      ctx.fillRect(70, 68, 20, 4);
      ctx.fillRect(78, 62, 4, 20);
    } else if (altarKey === 'altar_ignis_rex') {
      // Núi Lửa: Bệ hắc diện thạch + rãnh dung nham cháy rực cam đỏ
      ctx.fillStyle = '#0a0709';
      ctx.fillRect(14, 92, 132, 40);
      ctx.fillRect(26, 74, 108, 24);
      ctx.fillStyle = '#241a1d';
      ctx.fillRect(16, 94, 128, 36);
      ctx.fillStyle = '#3b2b2e';
      ctx.fillRect(16, 94, 128, 14);
      ctx.fillStyle = '#2b2024';
      ctx.fillRect(28, 76, 104, 20);
      // Rãnh dung nham cam đỏ rực
      ctx.fillStyle = '#ff4b1a';
      ctx.fillRect(24, 106, 112, 4);
      ctx.fillRect(40, 88, 80, 4);
      ctx.fillStyle = '#ffcf54';
      ctx.fillRect(36, 107, 88, 2);
      ctx.fillRect(54, 89, 52, 2);
      // 2 sừng trụ hắc diện thạch + chậu lửa
      for (const px of [20, 116]) {
        ctx.fillStyle = '#0a0709';
        ctx.fillRect(px, 24, 24, 72);
        ctx.fillStyle = '#292029';
        ctx.fillRect(px + 2, 26, 20, 68);
        ctx.fillStyle = '#473847';
        ctx.fillRect(px + 2, 26, 6, 66);
        ctx.fillStyle = '#ff5e26';
        ctx.fillRect(px + 8, 42, 6, 36);
        ctx.fillStyle = '#ffd65c';
        ctx.fillRect(px + 10, 46, 2, 28);
        // Chậu lửa đỉnh
        ctx.fillStyle = '#181214';
        ctx.fillRect(px - 2, 22, 28, 8);
      }
      // Ngai hắc diện thạch giữa
      ctx.fillStyle = '#140e12';
      ctx.fillRect(58, 52, 44, 34);
      ctx.fillStyle = '#ff511c';
      ctx.fillRect(62, 56, 36, 4);
      ctx.fillRect(76, 56, 8, 26);
    } else if (altarKey === 'altar_chronos_prime') {
      // Tàn Tích Thép: Bệ Stargate cơ khí Aether
      ctx.fillStyle = '#090e16';
      ctx.fillRect(16, 104, 128, 28);
      ctx.fillStyle = '#2c394a';
      ctx.fillRect(18, 106, 124, 24);
      ctx.fillStyle = '#4a607a';
      ctx.fillRect(18, 106, 124, 6);
      // Cột đỡ 2 bên cổng vòng
      ctx.fillStyle = '#1d2733';
      ctx.fillRect(26, 82, 16, 30);
      ctx.fillRect(118, 82, 16, 30);
      // Khung vòng Stargate vàng - thép
      ctx.fillStyle = '#090e16';
      ctx.beginPath();
      ctx.arc(80, 62, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#44556b';
      ctx.beginPath();
      ctx.arc(80, 62, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8fa4bd';
      ctx.beginPath();
      ctx.arc(80, 62, 41, 0, Math.PI * 2);
      ctx.fill();
      // Cắt lõi vòng
      ctx.fillStyle = '#0f2033';
      ctx.beginPath();
      ctx.arc(80, 62, 33, 0, Math.PI * 2);
      ctx.fill();
      // Bệ điều khiển trung tâm
      ctx.fillStyle = '#f5b841';
      ctx.fillRect(58, 108, 44, 6);
      ctx.fillStyle = '#3df4ff';
      ctx.fillRect(68, 110, 24, 2);
    } else if (altarKey === 'kraken_altar') {
      // Biển Sâu: Đền thờ san hô cổ + bệ đá ngọc biển
      ctx.fillStyle = '#051424';
      ctx.fillRect(10, 96, 140, 36);
      ctx.fillRect(24, 78, 112, 24);
      ctx.fillStyle = '#163f5c';
      ctx.fillRect(12, 98, 136, 32);
      ctx.fillStyle = '#286a8f';
      ctx.fillRect(12, 98, 136, 12);
      ctx.fillStyle = '#1e5273';
      ctx.fillRect(26, 80, 108, 18);
      // Cột san hô hai bên
      for (const px of [18, 120]) {
        ctx.fillStyle = '#051424';
        ctx.fillRect(px, 28, 22, 68);
        ctx.fillStyle = '#206878';
        ctx.fillRect(px + 2, 30, 18, 64);
        ctx.fillStyle = '#3cb2bf';
        ctx.fillRect(px + 2, 30, 6, 60);
        // Nhánh san hô hồng cam
        ctx.fillStyle = '#ff6b81';
        ctx.fillRect(px - 4, 42, 8, 6);
        ctx.fillRect(px + 18, 36, 8, 6);
        ctx.fillStyle = '#38f2ff';
        ctx.fillRect(px + 9, 52, 4, 18);
      }
      // Bệ trung tâm ngọc lục bảo
      ctx.fillStyle = '#0d2c42';
      ctx.fillRect(58, 62, 44, 28);
      ctx.fillStyle = '#38ffd5';
      ctx.fillRect(62, 84, 36, 4);
    }

    _altarCache.set(altarKey, c);
    return c;
  }

  // ==========================================================================
  // 7. HÀM VẼ CHÍNH ĐƯỢC MÓC VÀO `js/render.js`
  // ==========================================================================
  function drawStructure(ctx, st, t, campLevels, state) {
    if (!ctx || !st) return false;
    const x = Math.round(st.x || 0);
    const y = Math.round(st.y || 0);
    const time = t || 0;

    if (st.type === 'waypoint') {
      const lit = !!(state && state.activatedWaypoints && state.activatedWaypoints[st.wpId]);
      const spr = bakeWaypointSprite(lit);
      if (!spr) return false;
      ctx.save();
      crisp(ctx);
      drawShadowEllipse(ctx, x, y + 14, 36, 12, 0.34);

      if (lit) {
        // Vòng sóng năng lượng dưới chân trụ
        const rr = 22 + (time * 24) % 28;
        ctx.strokeStyle = `rgba(61, 244, 255, ${Math.max(0.12, 1 - rr / 52).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 8, rr, rr * 0.40, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Tia sáng dẫn trời mảnh sắc nét
        ctx.fillStyle = `rgba(61, 244, 255, ${(0.12 + 0.06 * Math.sin(time * 4)).toFixed(2)})`;
        ctx.fillRect(x - 4, y - 140, 8, 92);
      }

      ctx.drawImage(spr, x - 48, y - 104);

      // Lõi tinh thể Aether bay lơ lửng
      const bob = Math.round(Math.sin(time * 4.2) * 4);
      ctx.fillStyle = '#090d14';
      ctx.fillRect(x - 9, y - 114 + bob, 18, 22);
      ctx.fillStyle = lit ? '#2ae8ff' : '#4a5a6e';
      ctx.fillRect(x - 7, y - 112 + bob, 14, 18);
      ctx.fillStyle = lit ? '#d9fbff' : '#7b8da3';
      ctx.fillRect(x - 5, y - 110 + bob, 6, 12);
      ctx.fillStyle = lit ? '#ffffff' : '#9fb0c4';
      ctx.fillRect(x - 3, y - 108 + bob, 2, 6);

      if (st.label) drawLabel(ctx, st.label, x, y + 36, lit ? '#8cf8ff' : '#e5eef7');
      ctx.restore();
      return true;
    }

    if (st.type === 'abandoned_lab') {
      const spr = bakeAbandonedLabSprite();
      if (!spr) return false;
      const ready = !(state && state.ruinCrateCd && state.ruinCrateCd[st.ruinId] > Date.now());
      const chestSpr = bakeHdChest(ready ? 'gold' : 'common', !ready);
      ctx.save();
      crisp(ctx);
      ctx.drawImage(spr, x - 64, y - 70);
      if (chestSpr) {
        ctx.drawImage(chestSpr, x + 10, y - 24, 38, 38);
        if (ready) {
          // Lấp lánh pixel khi hòm đồ sẵn sàng mở
          const pOff = Math.round(Math.sin(time * 6) * 2);
          ctx.fillStyle = '#fff5a6';
          ctx.fillRect(x + 28, y - 22 + pOff, 3, 3);
          ctx.fillRect(x + 18, y - 16 - pOff, 2, 2);
          ctx.fillRect(x + 38, y - 14 + pOff, 2, 2);
        }
      }
      if (st.label) drawLabel(ctx, st.label, x, y + 36, ready ? '#ffe680' : '#c6d4e3');
      ctx.restore();
      return true;
    }

    if (st.type === 'abyss_temple') {
      const spr = bakeBossAltarBase('kraken_altar');
      if (!spr) return false;
      ctx.save();
      crisp(ctx);
      drawShadowEllipse(ctx, x, y + 18, 72, 22, 0.38);

      const rr = 34 + (time * 22) % 34;
      ctx.strokeStyle = `rgba(56, 255, 213, ${Math.max(0.10, 1 - rr / 70).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 8, rr, rr * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.drawImage(spr, x - 80, y - 108);

      // Đinh Ba phát quang xanh ngọc bay trên bệ
      const bob = Math.round(Math.sin(time * 3.4) * 4);
      ctx.fillStyle = '#38ffd5';
      ctx.fillRect(x - 2, y - 92 + bob, 4, 42);
      ctx.fillRect(x - 14, y - 88 + bob, 28, 4);
      ctx.fillRect(x - 14, y - 106 + bob, 4, 20);
      ctx.fillRect(x - 2, y - 114 + bob, 4, 24);
      ctx.fillRect(x + 10, y - 106 + bob, 4, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 112 + bob, 2, 16);

      if (st.label) drawLabel(ctx, '[E] ' + st.label, x, y + 36, '#7affea');
      ctx.restore();
      return true;
    }

    return false;
  }

  function drawSealGate(ctx, gate, t) {
    if (!ctx || !gate) return false;
    const spr = bakeBossAltarBase(gate.id);
    if (!spr) return false;
    const x = Math.round(gate.x || 0);
    const y = Math.round(gate.y || 0);
    const time = t || 0;

    ctx.save();
    crisp(ctx);
    drawShadowEllipse(ctx, x, y + 18, 72, 22, 0.38);
    ctx.drawImage(spr, x - 80, y - 108);

    if (gate.id === 'altar_arachne') {
      const bob = Math.round(Math.sin(time * 3.8) * 3);
      ctx.fillStyle = '#090d14';
      ctx.fillRect(x - 13, y - 62 + bob, 26, 26);
      ctx.fillStyle = '#5be038';
      ctx.fillRect(x - 11, y - 60 + bob, 22, 22);
      ctx.fillStyle = '#bfff7d';
      ctx.fillRect(x - 8, y - 57 + bob, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 6, y - 55 + bob, 3, 3);
    } else if (gate.id === 'altar_wendigo') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      ctx.fillStyle = pulse > 0.5 ? '#c4f8ff' : '#5ad8ff';
      ctx.fillRect(x - 8, y - 72, 16, 26);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 4, y - 68, 4, 16);
    } else if (gate.id === 'altar_ignis_rex') {
      // Lửa cháy trên 2 chậu hắc diện thạch
      const fH = 8 + Math.round(Math.sin(time * 12) * 3);
      for (const ox of [-48, 48]) {
        ctx.fillStyle = '#ff4b1a';
        ctx.fillRect(x + ox - 8, y - 92 - fH, 16, fH + 6);
        ctx.fillStyle = '#ffd15c';
        ctx.fillRect(x + ox - 4, y - 88 - Math.round(fH * 0.6), 8, Math.round(fH * 0.6) + 4);
      }
      ctx.fillStyle = '#ff9c38';
      ctx.fillRect(x - 6, y - 54, 12, 12);
    } else if (gate.id === 'altar_chronos_prime') {
      // Xoáy cổng vòng Stargate vàng - lam
      const cx = x;
      const cy = y - 46;
      ctx.fillStyle = 'rgba(42, 232, 255, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const ang = time * 1.4 + (i * Math.PI) / 4;
        const rx = cx + Math.cos(ang) * 39;
        const ry = cy + Math.sin(ang) * 39;
        ctx.fillStyle = i % 2 === 0 ? '#ffd35c' : '#3df4ff';
        ctx.fillRect(Math.round(rx - 3), Math.round(ry - 3), 6, 6);
      }
      const ir = 12 + Math.round(Math.sin(time * 6) * 3);
      ctx.fillStyle = '#ffd978';
      ctx.beginPath();
      ctx.arc(cx, cy, ir, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 3, cy - 3, 6, 6);
    }

    if (gate.name) drawLabel(ctx, '[E] ' + gate.name, x, y + 32, '#ffe994');
    ctx.restore();
    return true;
  }

  // ==========================================================================
  // 8. ĐỒNG BỘ TẦM ĐÁNH MỞ RỘNG CHO THÚ THẦN THOẠI & HOOKS
  // ==========================================================================
  const EXPANSION_REACH_BOOST = {
    brontosaurus: 1.42,
    brachiosaurus: 1.42,
    diplodocus: 1.42,
    giganotosaurus: 1.42,
    mosasaurus: 1.42,
    roc: 1.40,
    phoenix: 1.38,
    therizinosaurus: 1.38,
    griffin: 1.38,
    kirin: 1.38,
    cerberus: 1.38,
    rock_drake: 1.38,
    crystal_drake: 1.38,
    magma_wyvern: 1.40,
    glacier_wyvern: 1.40,
    doedicurus: 1.35,
    unicorn: 1.35
  };

  function installAttackProfileReachBoost() {
    if (typeof KNG.getAttackProfile !== 'function' || KNG.getAttackProfile._v213Boosted) return;
    const origProf = KNG.getAttackProfile;
    const wrapped = function v213GetAttackProfile(spec) {
      const prof = origProf.apply(this, arguments);
      if (prof && spec && EXPANSION_REACH_BOOST[spec.id]) {
        const mult = EXPANSION_REACH_BOOST[spec.id];
        const nextReach = Math.round((prof.meleeReach || 70) * mult);
        return Object.assign({}, prof, {
          meleeReach: nextReach,
          range: nextReach + (prof.bodyRadius || 24)
        });
      }
      return prof;
    };
    wrapped._v213Boosted = true;
    KNG.getAttackProfile = wrapped;
  }

  function installSpriteOverrides() {
    if (KNG.Render && !KNG.Render._v213ChestWrapped) {
      KNG.Render.bakeChest = function v213BakeChest(tier, opened) {
        return bakeHdChest(tier, opened);
      };
      KNG.Render._v213ChestWrapped = true;
    }
    if (KNG.EnvNodesWorld && typeof KNG.EnvNodesWorld.bakeChest === 'function' && !KNG.EnvNodesWorld._v213ChestWrapped) {
      KNG.EnvNodesWorld.bakeChest = function v213EnvBakeChest(tier, opened) {
        return bakeHdChest(tier, opened);
      };
      KNG.EnvNodesWorld._v213ChestWrapped = true;
    }
  }

  function installRenderHook() {
    if (!KNG.Render || typeof KNG.Render.render !== 'function' || KNG.Render._v213VignetteWrapped) return;
    const origRender = KNG.Render.render;
    KNG.Render.render = function v213RenderWrapper(ctx, state, vw, vh) {
      const res = origRender.apply(this, arguments);
      const now = Date.now();
      if (now - _lastHpUpdateMs >= 100) {
        _lastHpUpdateMs = now;
        updateLowHpVignette(state);
      }
      return res;
    };
    KNG.Render._v213VignetteWrapped = true;
  }

  function installAll() {
    injectStyles();
    ensureLowHpVignetteEl();
    installAttackProfileReachBoost();
    installSpriteOverrides();
    installRenderHook();
  }

  function boot() {
    installAll();
    if (typeof setInterval === 'function') {
      let tries = 0;
      const iv = setInterval(() => {
        tries++;
        installAll();
        if (tries >= 6) clearInterval(iv);
      }, 350);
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

  // ==========================================================================
  // 8. ĐẠO CỤ MÔI TRƯỜNG 2.5D HD PIXEL ART (v2.4.1 — OFFSCREEN CANVAS CACHE)
  //    0% ctx.shadowBlur • imageSmoothingEnabled = false • Y-sort & culling
  // ==========================================================================
  const _envPropCache = new Map();
  const GROUND_PROPS = new Set(['moss_patch', 'seaweed_kelp']);
  const ENV_PROP_KINDS = new Set([
    'fossil_skull', 'fossil_ribcage', 'fossil_spine', 'fossil_ammonite', 'fossil_jaw_claw',
    'fallen_log', 'moss_patch', 'fern_cluster', 'seaweed_kelp', 'desert_cactus',
    'snow_pine', 'canopy_ancient', 'charred_tree', 'mangrove_tree',
    'jagged_rock', 'obsidian_spire', 'crystal_cluster', 'towering_peak'
  ]);
  const TALL_ENV_PROPS = new Set(['towering_peak', 'canopy_ancient', 'snow_pine', 'charred_tree', 'mangrove_tree', 'obsidian_spire', 'desert_cactus']);

  function pxRect(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function pxPoly(ctx, pts, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
    ctx.closePath();
    ctx.fill();
  }
  function pxOval(ctx, cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(Math.round(cx), Math.round(cy), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function resolvePeakVariant(zone) {
    if (!zone) return 'alpine';
    const st = zone.terrainStyle || '';
    if (st === 'snow' || st === 'frost_foothills') return 'snow';
    if (st === 'volcano' || st === 'charred_canyon') return 'volcano';
    if (st === 'red_canyon' || st === 'canyon' || st === 'desert') return 'canyon';
    return 'alpine';
  }

  function bakeEnvProp(kind, variant) {
    const key = variant ? `${kind}|${variant}` : kind;
    if (_envPropCache.has(key)) return _envPropCache.get(key);

    let entry = null;
    if (kind === 'fossil_skull') {
      const cv = makeCanvas(108, 74); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 54, 58, 42, 11, 'rgba(8,12,18,0.34)');
      // Nửa chìm cát/đá
      pxOval(cx, 54, 52, 44, 14, '#7d6e58');
      // Khung xương sọ khủng long khổng lồ nằm nghiêng
      pxPoly(cx, [[14, 50], [22, 22], [44, 12], [68, 16], [92, 32], [96, 46], [76, 54], [46, 56], [22, 54]], '#18130f');
      pxPoly(cx, [[18, 48], [25, 25], [45, 16], [67, 19], [89, 34], [91, 44], [74, 50], [46, 52]], '#cfc2a8');
      pxPoly(cx, [[25, 25], [45, 16], [67, 19], [64, 30], [38, 30]], '#ede4cf');
      // Hốc mắt & hốc mũi sâu
      pxPoly(cx, [[38, 28], [52, 24], [55, 36], [42, 39]], '#261e18');
      pxPoly(cx, [[60, 28], [69, 27], [71, 37], [61, 38]], '#261e18');
      pxOval(cx, 82, 35, 4, 3, '#261e18');
      // Hàng răng sắc
      for (let i = 0; i < 6; i++) {
        const tx = 58 + i * 6;
        pxPoly(cx, [[tx, 46], [tx + 3, 46], [tx + 2, 55]], '#f5efe1');
      }
      // Sừng gãy sau gáy
      pxPoly(cx, [[24, 24], [10, 12], [20, 18], [32, 19]], '#d8ccb2');
      pxPoly(cx, [[36, 17], [28, 6], [39, 14]], '#ede4cf');
      entry = { cv, w: 108, h: 74, ax: 54, ay: 60 };
    } else if (kind === 'fossil_ribcage') {
      const cv = makeCanvas(124, 82); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 62, 66, 52, 11, 'rgba(8,12,18,0.34)');
      // Cột sống giữa nối các xương sườn
      pxRect(cx, 16, 56, 92, 9, '#18130f');
      pxRect(cx, 18, 58, 88, 5, '#cfc2a8');
      pxRect(cx, 18, 58, 88, 2, '#ede4cf');
      // 6 cặp xương sườn cổ đại uốn vòm cao
      for (let i = 0; i < 6; i++) {
        const bx = 26 + i * 14;
        const h = 44 - Math.abs(i - 2.5) * 6;
        pxPoly(cx, [[bx - 3, 60], [bx - 12, 60 - h * 0.55], [bx - 2, 60 - h], [bx + 5, 60 - h + 4], [bx - 4, 60 - h * 0.52], [bx + 4, 60]], '#1c1612');
        pxPoly(cx, [[bx - 1, 59], [bx - 9, 60 - h * 0.55], [bx - 1, 60 - h + 2], [bx + 3, 60 - h + 5], [bx - 5, 60 - h * 0.52], [bx + 3, 59]], '#dfd3ba');
        pxRect(cx, bx - 2, 60 - h + 3, 3, Math.max(4, h * 0.45), '#f5efe1');
      }
      entry = { cv, w: 124, h: 82, ax: 62, ay: 68 };
    } else if (kind === 'fossil_spine') {
      const cv = makeCanvas(112, 44); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 56, 30, 48, 8, 'rgba(8,12,18,0.28)');
      // Chuỗi đốt sống uốn lượn nửa chìm đất
      for (let i = 0; i < 8; i++) {
        const sx = 14 + i * 12;
        const sy = 22 + Math.round(Math.sin(i * 0.85) * 5);
        pxRect(cx, sx - 5, sy - 6, 10, 11, '#1c1612');
        pxRect(cx, sx - 4, sy - 5, 8, 8, '#cfc2a8');
        pxRect(cx, sx - 3, sy - 5, 6, 3, '#f2ead9');
        pxRect(cx, sx - 1, sy - 10, 3, 5, '#dfd3ba');
      }
      entry = { cv, w: 112, h: 44, ax: 56, ay: 30 };
    } else if (kind === 'fossil_ammonite') {
      const cv = makeCanvas(68, 54); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 34, 38, 26, 9, 'rgba(8,12,18,0.26)');
      // Vỏ xoắn ốc Ammonite cổ đại
      pxOval(cx, 34, 28, 21, 16, '#1c1917');
      pxOval(cx, 34, 27, 19, 14, '#c7b89c');
      pxOval(cx, 32, 25, 13, 10, '#e5d9c3');
      pxOval(cx, 34, 27, 9, 7, '#a89678');
      pxOval(cx, 36, 26, 5, 4, '#dfd3ba');
      pxOval(cx, 36, 26, 2, 2, '#695d4a');
      // Gân vỏ xoắn
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        pxRect(cx, 34 + Math.cos(a) * 12, 27 + Math.sin(a) * 9, 2, 3, '#807059');
      }
      entry = { cv, w: 68, h: 54, ax: 34, ay: 38 };
    } else if (kind === 'fossil_jaw_claw') {
      const cv = makeCanvas(92, 86); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 46, 70, 34, 10, 'rgba(8,12,18,0.34)');
      // Tảng đá nền
      pxPoly(cx, [[12, 70], [22, 46], [56, 44], [78, 56], [82, 70]], '#1e2028');
      pxPoly(cx, [[16, 68], [25, 49], [54, 47], [75, 58], [78, 68]], '#5b616e');
      pxPoly(cx, [[25, 49], [54, 47], [50, 56], [26, 58]], '#858d9e');
      // Xương hàm khổng lồ cắm xiên
      pxPoly(cx, [[18, 56], [28, 18], [40, 12], [48, 22], [38, 60]], '#1a1410');
      pxPoly(cx, [[21, 54], [30, 21], [39, 16], [44, 23], [36, 57]], '#d9ccb2');
      pxRect(cx, 30, 20, 4, 26, '#f5efe1');
      // 3 móng vuốt khổng lồ vươn lên
      const claws = [[52, 54, 62, 16], [62, 56, 76, 24], [44, 58, 52, 26]];
      claws.forEach(([x0, y0, x1, y1]) => {
        pxPoly(cx, [[x0 - 5, y0], [x1, y1], [x0 + 6, y0 + 2]], '#181412');
        pxPoly(cx, [[x0 - 3, y0 - 1], [x1, y1 + 3], [x0 + 3, y0]], '#e8dec8');
      });
      entry = { cv, w: 92, h: 86, ax: 46, ay: 72 };
    } else if (kind === 'fallen_log') {
      const cv = makeCanvas(116, 54); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 58, 38, 48, 10, 'rgba(8,12,18,0.34)');
      // Thân cây đổ ngang 2.5D
      pxRect(cx, 12, 18, 92, 22, '#1a120a');
      pxRect(cx, 14, 20, 88, 18, '#6b4226');
      pxRect(cx, 14, 20, 88, 6, '#94613b');
      pxRect(cx, 14, 33, 88, 5, '#422715');
      // Vết nứt vỏ
      pxRect(cx, 24, 27, 24, 2, '#3a2011');
      pxRect(cx, 58, 25, 28, 2, '#3a2011');
      pxRect(cx, 38, 31, 20, 2, '#3a2011');
      // Mặt cắt vân gỗ bên phải & gãy răng cưa bên trái
      pxOval(cx, 102, 29, 7, 9, '#d6b78d');
      pxOval(cx, 102, 29, 4, 6, '#9a6b42');
      pxOval(cx, 102, 29, 2, 2, '#59361a');
      pxPoly(cx, [[12, 18], [5, 24], [12, 28], [6, 35], [12, 40]], '#8c5a34');
      // Mảng rêu xanh dày phủ trên thân cây
      pxRect(cx, 22, 16, 26, 6, '#2e7d32');
      pxRect(cx, 25, 14, 18, 4, '#66bb6a');
      pxRect(cx, 62, 17, 24, 5, '#2e7d32');
      pxRect(cx, 66, 15, 14, 4, '#81c784');
      // Nấm nhỏ mọc cạnh rêu
      pxRect(cx, 40, 14, 2, 4, '#e7dec3'); pxRect(cx, 38, 12, 6, 3, '#ef4444');
      pxRect(cx, 74, 14, 2, 3, '#e7dec3'); pxRect(cx, 72, 12, 6, 2, '#fbbf24');
      entry = { cv, w: 116, h: 54, ax: 58, ay: 38 };
    } else if (kind === 'moss_patch') {
      const cv = makeCanvas(72, 44); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 30, 24, 22, 12, 'rgba(34, 87, 44, 0.72)');
      pxOval(cx, 46, 21, 16, 9, 'rgba(46, 125, 50, 0.72)');
      pxOval(cx, 28, 21, 13, 6, 'rgba(102, 187, 106, 0.65)');
      pxOval(cx, 45, 19, 8, 4, 'rgba(134, 239, 172, 0.55)');
      pxRect(cx, 20, 25, 3, 2, '#bef264');
      pxRect(cx, 39, 24, 4, 2, '#4ade80');
      pxRect(cx, 50, 18, 2, 2, '#bbf7d0');
      entry = { cv, w: 72, h: 44, ax: 36, ay: 22 };
    } else if (kind === 'fern_cluster') {
      const cv = makeCanvas(56, 46); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 28, 36, 16, 6, 'rgba(8,12,18,0.28)');
      const leaves = [
        [[28, 35], [6, 22], [18, 18]],
        [[28, 35], [14, 8], [26, 14]],
        [[28, 35], [28, 4], [36, 14]],
        [[28, 35], [44, 10], [42, 22]],
        [[28, 35], [52, 24], [38, 28]]
      ];
      leaves.forEach((pts, idx) => {
        pxPoly(cx, pts, idx % 2 === 0 ? '#1b5e20' : '#2e7d32');
        pxPoly(cx, [pts[0], [Math.round((pts[0][0] + pts[1][0]) * 0.55), Math.round((pts[0][1] + pts[1][1]) * 0.55)], pts[2]], '#66bb6a');
      });
      pxRect(cx, 25, 31, 6, 4, '#a3e635');
      entry = { cv, w: 56, h: 46, ax: 28, ay: 36 };
    } else if (kind === 'seaweed_kelp') {
      const cv = makeCanvas(60, 56); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 30, 44, 22, 8, 'rgba(6, 36, 48, 0.45)');
      // Rạn san hô hồng & cam
      pxPoly(cx, [[12, 42], [10, 26], [16, 28], [18, 18], [24, 26], [26, 42]], '#e11d48');
      pxPoly(cx, [[14, 40], [13, 28], [18, 22], [22, 28], [22, 40]], '#fb7185');
      pxOval(cx, 44, 38, 9, 6, '#f97316');
      pxOval(cx, 43, 35, 6, 4, '#fdba74');
      // Rong biển xanh ngọc uốn lượn
      pxRect(cx, 27, 14, 4, 30, '#0f766e');
      pxRect(cx, 25, 18, 4, 6, '#14b8a6');
      pxRect(cx, 31, 24, 4, 6, '#2dd4bf');
      pxRect(cx, 34, 16, 4, 28, '#115e59');
      pxRect(cx, 36, 12, 3, 12, '#5eead4');
      entry = { cv, w: 60, h: 56, ax: 30, ay: 44 };
    } else if (kind === 'desert_cactus') {
      const cv = makeCanvas(52, 86); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 26, 74, 15, 6, 'rgba(8,12,18,0.32)');
      // Thân chính xương rồng cột
      pxRect(cx, 20, 12, 12, 64, '#0f2912');
      pxRect(cx, 22, 14, 8, 60, '#2e7d32');
      pxRect(cx, 23, 14, 3, 60, '#66bb6a');
      // Nhánh trái
      pxRect(cx, 8, 28, 12, 9, '#0f2912'); pxRect(cx, 8, 20, 8, 16, '#0f2912');
      pxRect(cx, 10, 30, 10, 5, '#2e7d32'); pxRect(cx, 10, 22, 5, 12, '#4caf50');
      // Nhánh phải
      pxRect(cx, 32, 34, 12, 9, '#0f2912'); pxRect(cx, 36, 22, 8, 18, '#0f2912');
      pxRect(cx, 32, 36, 10, 5, '#2e7d32'); pxRect(cx, 38, 24, 4, 15, '#66bb6a');
      // Nụ hoa vàng/hồng trên đỉnh
      pxRect(cx, 23, 9, 6, 4, '#f43f5e');
      pxRect(cx, 25, 8, 2, 3, '#fde047');
      entry = { cv, w: 52, h: 86, ax: 26, ay: 74 };
    } else if (kind === 'snow_pine') {
      const cv = makeCanvas(96, 134); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 48, 118, 28, 10, 'rgba(8,12,18,0.34)');
      pxRect(cx, 41, 86, 14, 34, '#24140b'); pxRect(cx, 43, 88, 10, 30, '#5c3a21');
      const tiers = [[48, 86, 38, 28], [48, 66, 32, 26], [48, 46, 26, 24], [48, 28, 18, 20]];
      tiers.forEach(([tx, ty, hw, h]) => {
        pxPoly(cx, [[tx - hw - 2, ty + 2], [tx, ty - h - 2], [tx + hw + 2, ty + 2]], '#0d1b24');
        pxPoly(cx, [[tx - hw, ty], [tx, ty - h], [tx + hw, ty]], '#1b4332');
        pxPoly(cx, [[tx - hw, ty], [tx, ty - h], [tx, ty]], '#2d6a4f');
        // Tuyết phủ dày trên tán
        pxPoly(cx, [[tx - hw + 4, ty - Math.round(h * 0.35)], [tx, ty - h], [tx + hw - 4, ty - Math.round(h * 0.35)], [tx + hw - 10, ty - Math.round(h * 0.2)], [tx, ty - Math.round(h * 0.38)], [tx - hw + 10, ty - Math.round(h * 0.2)]], '#dbeafe');
        pxPoly(cx, [[tx - hw + 8, ty - Math.round(h * 0.48)], [tx, ty - h], [tx + 2, ty - Math.round(h * 0.48)]], '#f8fafc');
      });
      entry = { cv, w: 96, h: 134, ax: 48, ay: 118 };
    } else if (kind === 'canopy_ancient') {
      const cv = makeCanvas(132, 148); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 66, 130, 40, 12, 'rgba(8,12,18,0.38)');
      // Rễ bạnh đồ sộ & thân cổ thụ
      pxPoly(cx, [[42, 132], [54, 72], [78, 72], [90, 132]], '#1e120a');
      pxPoly(cx, [[46, 130], [56, 74], [76, 74], [86, 130]], '#5e3c23');
      pxRect(cx, 56, 76, 8, 52, '#855834');
      pxRect(cx, 50, 96, 8, 12, '#3d7d38'); // Rêu bám thân
      // Tán cổ thụ 3 lớp rộng
      pxOval(cx, 66, 56, 54, 34, '#0f2912');
      pxOval(cx, 44, 58, 30, 22, '#1b5e20');
      pxOval(cx, 88, 58, 30, 22, '#1b5e20');
      pxOval(cx, 66, 48, 46, 28, '#2e7d32');
      pxOval(cx, 54, 38, 28, 18, '#4caf50');
      pxOval(cx, 78, 42, 24, 15, '#388e3c');
      pxOval(cx, 58, 30, 18, 10, '#81c784');
      entry = { cv, w: 132, h: 148, ax: 66, ay: 130 };
    } else if (kind === 'charred_tree') {
      const cv = makeCanvas(82, 114); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 41, 100, 22, 8, 'rgba(8,12,18,0.34)');
      // Thân cây cháy đen trơ cành
      pxPoly(cx, [[32, 102], [36, 36], [46, 36], [52, 102]], '#0c0a09');
      pxPoly(cx, [[35, 100], [38, 38], [44, 38], [49, 100]], '#292524');
      pxRect(cx, 38, 48, 2, 34, '#ea580c'); // Khe than hồng
      pxRect(cx, 42, 68, 2, 14, '#fb923c');
      // Cành khô trơ vươn lên
      pxPoly(cx, [[38, 48], [16, 22], [22, 20], [40, 40]], '#1c1917');
      pxPoly(cx, [[44, 52], [66, 26], [62, 22], [42, 44]], '#1c1917');
      pxPoly(cx, [[40, 38], [32, 10], [37, 10], [43, 36]], '#292524');
      pxPoly(cx, [[43, 36], [52, 14], [55, 16], [46, 38]], '#292524');
      entry = { cv, w: 82, h: 114, ax: 41, ay: 100 };
    } else if (kind === 'mangrove_tree') {
      const cv = makeCanvas(108, 124); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 54, 108, 34, 10, 'rgba(8,12,18,0.32)');
      // Rễ chùm đan xen đặc trưng vùng đầm lầy/sông
      const roots = [[54, 72, 28, 108], [54, 72, 40, 110], [54, 72, 54, 112], [54, 72, 68, 110], [54, 72, 80, 108]];
      roots.forEach(([x0, y0, x1, y1]) => {
        pxPoly(cx, [[x0 - 4, y0], [x1 - 4, y1], [x1 + 4, y1], [x0 + 4, y0]], '#26170d');
        pxPoly(cx, [[x0 - 2, y0], [x1 - 2, y1], [x1 + 2, y1], [x0 + 2, y0]], '#634128');
      });
      pxRect(cx, 48, 48, 12, 32, '#4e331e');
      // Tán đước xanh thẫm & dây leo rủ
      pxOval(cx, 54, 40, 42, 24, '#0f2918');
      pxOval(cx, 42, 38, 26, 18, '#1e5c33');
      pxOval(cx, 66, 38, 26, 18, '#1e5c33');
      pxOval(cx, 54, 30, 32, 16, '#388e50');
      pxOval(cx, 48, 24, 18, 9, '#66bb6a');
      pxRect(cx, 24, 46, 2, 24, '#4caf50');
      pxRect(cx, 82, 44, 2, 26, '#4caf50');
      entry = { cv, w: 108, h: 124, ax: 54, ay: 108 };
    } else if (kind === 'jagged_rock') {
      const cv = makeCanvas(76, 78); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 38, 64, 30, 10, 'rgba(8,12,18,0.34)');
      // Mũi đá lởm chởm sắc cạnh 3 khối
      pxPoly(cx, [[10, 64], [18, 26], [30, 44], [38, 8], [52, 30], [64, 24], [68, 64]], '#181c24');
      pxPoly(cx, [[14, 62], [20, 30], [31, 46], [38, 14], [38, 62]], '#8a94a6');
      pxPoly(cx, [[38, 14], [50, 32], [62, 28], [64, 62], [38, 62]], '#525b6b');
      pxPoly(cx, [[20, 30], [28, 42], [22, 62]], '#b4becc');
      pxPoly(cx, [[38, 14], [43, 30], [38, 46]], '#cbd5e1');
      entry = { cv, w: 76, h: 78, ax: 38, ay: 64 };
    } else if (kind === 'obsidian_spire') {
      const cv = makeCanvas(72, 94); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 36, 78, 28, 10, 'rgba(8,12,18,0.38)');
      // Cột Hắc Diện Thạch đen tím + khe dung nham rực cam
      pxPoly(cx, [[12, 78], [20, 34], [36, 6], [52, 32], [60, 78]], '#090710');
      pxPoly(cx, [[16, 76], [23, 36], [36, 10], [36, 76]], '#2e2447');
      pxPoly(cx, [[36, 10], [49, 34], [56, 76], [36, 76]], '#181226');
      pxPoly(cx, [[24, 38], [36, 10], [31, 46]], '#6d589c');
      // Khe dung nham sáng sắc nét (0% shadowBlur)
      pxRect(cx, 35, 34, 3, 28, '#ea580c');
      pxRect(cx, 36, 40, 1, 18, '#fef08a');
      pxRect(cx, 25, 56, 10, 2, '#f97316');
      entry = { cv, w: 72, h: 94, ax: 36, ay: 78 };
    } else if (kind === 'crystal_cluster') {
      const cv = makeCanvas(72, 82); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      pxOval(cx, 36, 68, 28, 9, 'rgba(8,12,18,0.32)');
      // Cụm pha lê xanh lam / tím 3 mũi sắc nhọn
      const isPurple = variant === 'purple';
      const cHi = isPurple ? '#f0abfc' : '#bae6fd';
      const cMid = isPurple ? '#a855f7' : '#38bdf8';
      const cLo = isPurple ? '#581c87' : '#0369a1';
      // Mũi trái
      pxPoly(cx, [[10, 68], [16, 30], [28, 42], [26, 68]], '#0b0f1a');
      pxPoly(cx, [[13, 66], [17, 34], [25, 44], [24, 66]], cMid);
      pxPoly(cx, [[13, 66], [17, 34], [19, 66]], cHi);
      // Mũi phải
      pxPoly(cx, [[44, 68], [52, 26], [62, 38], [60, 68]], '#0b0f1a');
      pxPoly(cx, [[46, 66], [52, 30], [59, 40], [57, 66]], cLo);
      pxPoly(cx, [[46, 66], [52, 30], [52, 66]], cMid);
      // Mũi trung tâm cao
      pxPoly(cx, [[24, 68], [30, 18], [38, 6], [46, 20], [48, 68]], '#0b0f1a');
      pxPoly(cx, [[27, 66], [32, 22], [38, 10], [38, 66]], cHi);
      pxPoly(cx, [[38, 10], [44, 22], [46, 66], [38, 66]], cMid);
      pxRect(cx, 35, 16, 2, 24, '#ffffff');
      entry = { cv, w: 72, h: 82, ax: 36, ay: 68 };
    } else if (kind === 'towering_peak') {
      const cv = makeCanvas(210, 240); if (!cv) return null;
      const cx = cv.getContext('2d'); crisp(cx);
      const v = variant || 'alpine';
      const P = v === 'snow'
        ? { lo: '#364b61', mid: '#5d7a96', hi: '#8ca9c4', cap: '#eef6fc', capLo: '#b8d7eb' }
        : v === 'volcano'
        ? { lo: '#241715', mid: '#472c27', hi: '#6e453b', cap: '#ea580c', capLo: '#9a3412' }
        : v === 'canyon'
        ? { lo: '#4f2414', mid: '#8c3f23', hi: '#c96b42', cap: '#e69767', capLo: '#a84f2b' }
        : { lo: '#2d3748', mid: '#4a5568', hi: '#718096', cap: '#cbd5e0', capLo: '#8fa1b5' };

      // Đổ bóng chân núi sâu rộng
      pxOval(cx, 105, 208, 92, 24, 'rgba(8,12,18,0.42)');
      // Khối núi chính cao chót vót 2.5D dựng đứng
      pxPoly(cx, [[12, 208], [46, 128], [76, 82], [104, 18], [134, 78], [164, 126], [198, 208]], '#0f131a');
      // Sườn sáng (trái) & Sườn tối (phải)
      pxPoly(cx, [[18, 204], [50, 130], [79, 86], [104, 24], [108, 204]], P.hi);
      pxPoly(cx, [[104, 24], [131, 82], [160, 128], [192, 204], [108, 204]], P.lo);
      // Các gờ vách đá tầng bậc sắc nét
      pxPoly(cx, [[48, 162], [74, 118], [94, 128], [84, 204]], P.mid);
      pxPoly(cx, [[118, 132], [146, 120], [168, 168], [134, 204]], P.mid);
      pxPoly(cx, [[32, 204], [48, 162], [68, 174], [60, 204]], P.lo);
      // Chóp núi / tuyết phủ / miệng núi lửa
      if (v === 'volcano') {
        pxOval(cx, 104, 30, 18, 7, '#1a0a06');
        pxOval(cx, 104, 30, 13, 5, '#ea580c');
        pxOval(cx, 104, 29, 7, 3, '#fef08a');
        // Dòng dung nham chảy xuống sườn núi
        pxPoly(cx, [[100, 34], [92, 86], [96, 120], [102, 84], [106, 34]], P.cap);
        pxPoly(cx, [[108, 34], [122, 92], [118, 128], [112, 88]], P.capLo);
      } else {
        pxPoly(cx, [[79, 86], [104, 24], [126, 72], [114, 64], [104, 78], [94, 66]], P.cap);
        pxPoly(cx, [[104, 24], [126, 72], [114, 64], [104, 78]], P.capLo);
      }
      entry = { cv, w: 210, h: 240, ax: 105, ay: 206 };
    }

    if (entry) _envPropCache.set(key, entry);
    return entry;
  }

  function hasEnvProp(kind) {
    return ENV_PROP_KINDS.has(kind);
  }

  function isGroundProp(kind) {
    return GROUND_PROPS.has(kind);
  }

  function drawEnvProp(ctx, pr, t, zone, state, plRef) {
    if (!ctx || !pr || !ENV_PROP_KINDS.has(pr.kind)) return false;
    const variant = pr.kind === 'towering_peak'
      ? resolvePeakVariant(zone)
      : (pr.kind === 'crystal_cluster' && ((pr.seed || 0) > 0.5 || (zone && zone.id === 'cave_crystal' && (Math.round(pr.x) % 2 === 0)))) ? 'purple' : null;
    const spr = bakeEnvProp(pr.kind, variant);
    if (!spr) return false;

    const time = t || 0;
    const occ = TALL_ENV_PROPS.has(pr.kind) && plRef && !(state && state.flying) &&
      plRef.y < pr.y && plRef.y > pr.y - (pr.kind === 'towering_peak' ? 190 : 110) &&
      Math.abs(plRef.x - pr.x) < (pr.kind === 'towering_peak' ? 88 : 48);

    const shakeX = pr.shakeT > 0 ? Math.sin(time * 58) * 5 * Math.min(1, pr.shakeT * 4) : 0;
    const sway = (pr.kind === 'fern_cluster' || pr.kind === 'seaweed_kelp')
      ? Math.sin(time * (pr.kind === 'seaweed_kelp' ? 2.4 : 1.8) + pr.x * 0.04) * 0.06
      : 0;

    ctx.save();
    crisp(ctx);
    if (occ) ctx.globalAlpha = 0.48;
    const dx = Math.round(pr.x + shakeX - spr.ax);
    const dy = Math.round(pr.y - spr.ay);
    if (sway !== 0) {
      ctx.translate(Math.round(pr.x + shakeX), Math.round(pr.y));
      ctx.transform(1, 0, sway, 1, 0, 0);
      ctx.drawImage(spr.cv, -spr.ax, -spr.ay);
    } else {
      ctx.drawImage(spr.cv, dx, dy);
    }

    // Chi tiết động siêu nhẹ cho núi cao chót vót (mây trôi / khói đỏ) & tinh thể phát sáng (0% shadowBlur)
    if (pr.kind === 'towering_peak') {
      const pv = resolvePeakVariant(zone);
      if (pv === 'volcano') {
        const rise = Math.round((time * 18) % 28);
        ctx.fillStyle = 'rgba(234, 88, 12, 0.55)';
        ctx.fillRect(Math.round(pr.x + Math.sin(time * 2.5 + pr.x) * 8) - 8, Math.round(pr.y - 196 - rise), 14, 7);
        ctx.fillStyle = 'rgba(71, 85, 105, 0.58)';
        ctx.fillRect(Math.round(pr.x + Math.cos(time * 1.9 + pr.x) * 12) - 12, Math.round(pr.y - 210 - rise), 22, 8);
      } else {
        const drift = Math.sin(time * 0.8 + pr.x * 0.01) * 18;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.68)';
        ctx.fillRect(Math.round(pr.x - 42 + drift), Math.round(pr.y - 182), 34, 9);
        ctx.fillRect(Math.round(pr.x + 12 - drift * 0.6), Math.round(pr.y - 166), 28, 8);
      }
    } else if (pr.kind === 'crystal_cluster' && Math.sin(time * 3.5 + pr.x) > 0.25) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(pr.x - 2), Math.round(pr.y - 54), 3, 3);
      ctx.fillRect(Math.round(pr.x + 14), Math.round(pr.y - 34), 2, 2);
    }

    ctx.restore();
    return true;
  }

  KNG.ArkVisualV213 = {
    version: VERSION,
    _installed: true,
    bakeHdChest,
    bakeWaypointSprite,
    bakeAbandonedLabSprite,
    bakeBossAltarBase,
    drawStructure,
    drawSealGate,
    updateLowHpVignette,
    hasEnvProp,
    isGroundProp,
    drawEnvProp
  };
})(typeof window !== 'undefined' ? window : globalThis);
