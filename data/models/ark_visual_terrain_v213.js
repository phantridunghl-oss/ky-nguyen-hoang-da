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

  KNG.ArkVisualV213 = {
    version: VERSION,
    _installed: true,
    bakeHdChest,
    bakeWaypointSprite,
    bakeAbandonedLabSprite,
    bakeBossAltarBase,
    drawStructure,
    drawSealGate,
    updateLowHpVignette
  };
})(typeof window !== 'undefined' ? window : globalThis);
