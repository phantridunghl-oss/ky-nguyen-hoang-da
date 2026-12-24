/**
 * Đường dẫn lưu file: data/models/model_tusoteuthis.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #31 (Hệ Nước / Đại Dương Sâu — Bạch Tuộc Kraken Tusoteuthis)
 * Loài: Bạch Tuộc Tusoteuthis (id: 'tusoteuthis') — Hệ Nước/Đại Dương Sâu | SizeTier 3 | Tier Apex | Lưỡng Tính ⚥ | Quất Xúc Tu Kraken
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 112x64 -> 152x87px đúng tầm vóc thủy quái Kraken đáy vực (HP 1180, ATK 64):
 *   chóp đầu mũ giáp vây mũi tên khổng lồ màu tím mận đáy vực (#6b2852) đổ bóng 4 sắc độ thể tích,
 *   dải dạ quang hồng neon (#ff70c6) phát sáng sắc nét, đôi mắt đại dương cỡ lớn có phản quang 1px,
 *   mỏ vẹt đen sắc bén và chùm xúc tu cơ bắp gắn giác hút phát sáng (lớp xúc tu xa tối hơn 21%, lệch 5px).
 * - Đòn Quất Xúc Tu Kraken 3 pha (Anticipation thu cuộn xúc tu -> Strike phóng lao 2 xúc tu săn mồi dài
 *   kèm vệt sáng dạ quang -> Recoil), chóp xúc tu chạm chuẩn đáy khung (maxY = 62 = CELL_H - 2 -> footGap = 0
 *   trên cả 4 hướng ở idle_a), chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: chóp tròn mũm mĩm, mắt to 2 đốm sáng, má hồng, xúc tu ngắn xinh),
 *   lưỡng tính / biến thể viền mào, nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO nằm ngang xẹp chóp rũ xúc tu.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 112;
  const CELL_H = 64;
  const DISPLAY_W = 152;
  const DISPLAY_H = 87;

  // Scratch Offscreen Canvas tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const LIVE_CELL = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  const LIVE_MASK = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  const LIVE_OUT = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  let LIVE_CELL_CTX = null;
  let LIVE_MASK_CTX = null;
  let LIVE_OUT_CTX = null;

  if (LIVE_CELL && LIVE_MASK && LIVE_OUT) {
    LIVE_CELL.width = CELL_W; LIVE_CELL.height = CELL_H;
    LIVE_MASK.width = CELL_W; LIVE_MASK.height = CELL_H;
    LIVE_OUT.width = CELL_W;  LIVE_OUT.height = CELL_H;
    LIVE_CELL_CTX = LIVE_CELL.getContext('2d');
    LIVE_MASK_CTX = LIVE_MASK.getContext('2d');
    LIVE_OUT_CTX = LIVE_OUT.getContext('2d');
    if (LIVE_CELL_CTX) LIVE_CELL_CTX.imageSmoothingEnabled = false;
    if (LIVE_MASK_CTX) LIVE_MASK_CTX.imageSmoothingEnabled = false;
    if (LIVE_OUT_CTX) LIVE_OUT_CTX.imageSmoothingEnabled = false;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // Giữ toàn bộ pixel vẽ bên trong biên an toàn [1..CELL_W-2] x [1..CELL_H-2]
  function px(ctx, x, y, w, h, color) {
    let rx = Math.round(x);
    let ry = Math.round(y);
    let rw = Math.round(w);
    let rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    if (rx < 1) { rw -= (1 - rx); rx = 1; }
    if (ry < 1) { rh -= (1 - ry); ry = 1; }
    if (rx + rw > CELL_W - 1) rw = (CELL_W - 1) - rx;
    if (ry + rh > CELL_H - 1) rh = (CELL_H - 1) - ry;
    if (rw <= 0 || rh <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, rw, rh);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 107, g: 40, b: 82 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 107, g: 40, b: 82 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const cr = clamp(Math.round(r), 0, 255);
    const cg = clamp(Math.round(g), 0, 255);
    const cb = clamp(Math.round(b), 0, 255);
    return '#' + ((1 << 24) + (cr << 16) + (cg << 8) + cb).toString(16).slice(1);
  }

  function shadeHex(hex, factor) {
    const c = hexToRgb(hex);
    return rgbToHex(c.r * factor, c.g * factor, c.b * factor);
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = clamp(t, 0, 1);
    return rgbToHex(
      a.r + (b.r - a.r) * k,
      a.g + (b.g - a.g) * k,
      a.b + (b.b - a.b) * k
    );
  }

  function make4Tones(baseHex, rimMix, midFactor, deepFactor) {
    return {
      rim: mixHex(baseHex, '#ffd6f0', rimMix != null ? rimMix : 0.28),
      base: baseHex,
      mid: shadeHex(baseHex, midFactor != null ? midFactor : 0.78),
      deep: shadeHex(baseHex, deepFactor != null ? deepFactor : 0.54)
    };
  }

  function darken4Tones(tones, factor) {
    const f = factor != null ? factor : 0.79;
    return {
      rim: shadeHex(tones.rim, f),
      base: shadeHex(tones.base, f),
      mid: shadeHex(tones.mid, f),
      deep: shadeHex(tones.deep, f)
    };
  }

  function resolvePalette(pal) {
    const src = pal || {};
    const baseHex = src.body || src.primary || src.color || '#6b2852';
    const accentHex = src.accent || src.secondary || '#ff70c6';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let bodyBase = baseHex;
    let dorsalBase = shadeHex(baseHex, 0.72);
    let neonBase = accentHex;
    let glowHex = mixHex(accentHex, '#ffffff', 0.42);

    if (elemType === 'fire') {
      bodyBase = mixHex(baseHex, '#9e2b1d', 0.45);
      dorsalBase = mixHex(dorsalBase, '#5e140c', 0.55);
      neonBase = '#ff944d';
      glowHex = '#ffe2b0';
    } else if (elemType === 'ice') {
      bodyBase = mixHex(baseHex, '#2d689c', 0.45);
      dorsalBase = mixHex(dorsalBase, '#16385c', 0.55);
      neonBase = '#7ef6ff';
      glowHex = '#e6fcff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      bodyBase = mixHex(baseHex, '#39328a', 0.45);
      dorsalBase = mixHex(dorsalBase, '#1d1852', 0.55);
      neonBase = '#fff466';
      glowHex = '#ffffd6';
    } else if (elemType === 'poison' || elemType === 'shadow') {
      bodyBase = mixHex(baseHex, '#451d6b', 0.45);
      dorsalBase = mixHex(dorsalBase, '#260d42', 0.55);
      neonBase = elemType === 'poison' ? '#85ff7a' : '#d580ff';
      glowHex = '#f2e0ff';
    }

    const body = make4Tones(bodyBase, 0.28, 0.78, 0.54);
    const dorsal = make4Tones(dorsalBase, 0.20, 0.76, 0.52);
    const neon = make4Tones(neonBase, 0.35, 0.78, 0.56);

    return {
      body,
      bodyFar: darken4Tones(body, 0.79),
      dorsal,
      dorsalFar: darken4Tones(dorsal, 0.79),
      neon,
      neonFar: darken4Tones(neon, 0.79),
      glow: glowHex,
      eyeIris: neonBase,
      eyeDark: '#12101c',
      cheek: '#ff85b3',
      beak: '#1d1324',
      beakRim: '#4a3559',
      outline: src.outline || '#140614',
      flash: src.flash || '#ffffff'
    };
  }

  function fillEllipse4(ctx, cx, cy, rx, ry, tones, opts) {
    const o = opts || {};
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const cxi = Math.round(cx);
    const cyi = Math.round(cy);

    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.floor(rxi * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span <= 0) continue;
      for (let dx = -span; dx <= span; dx++) {
        const nx = dx / rxi;
        const shade = o.lightTop ? (ny * 0.78 + Math.abs(nx) * 0.25) : (ny * 0.70 + nx * 0.36);
        let col = tones.base;
        if (shade < -0.44) col = tones.rim;
        else if (shade > 0.55) col = tones.deep;
        else if (shade > 0.22) col = tones.mid;
        px(ctx, cxi + dx, cyi + dy, 1, 1, col);
      }
    }
  }

  function fillEllipseFlat(ctx, cx, cy, rx, ry, col) {
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const cxi = Math.round(cx);
    const cyi = Math.round(cy);
    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.floor(rxi * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span > 0) px(ctx, cxi - span, cyi + dy, span * 2 + 1, 1, col);
    }
  }

  // Vẽ xúc tu uốn lượn Bézier bậc 2 kèm giác hút phát sáng
  function drawTentacle(ctx, x0, y0, cx1, cy1, x1, y1, w0, w1, tones, suckerCol, hasSuckers) {
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * cx1 + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * cy1 + t * t * y1;
      const r = Math.max(1.2, (w0 * (1 - t) + w1 * t) * 0.5);
      fillEllipse4(ctx, x, y, r, r * 0.92, tones, { lightTop: true });
      if (hasSuckers && t > 0.14 && t < 0.92 && i % 3 === 0) {
        px(ctx, x, y + Math.max(1, r * 0.55), 2, 1, suckerCol);
      }
    }
  }

  // Vẽ mắt Kraken (Baby mắt to tròn 2 đốm sáng + má hồng; Adult mắt đại dương sắc bén)
  function drawSideEye(ctx, ex, ey, isBaby, isBlink, isAtk, p) {
    if (isBlink) {
      px(ctx, ex - 1, ey + 1, isBaby ? 5 : 4, 1, p.eyeDark);
      return;
    }
    if (isBaby) {
      px(ctx, ex - 1, ey - 1, 5, 5, p.eyeDark);
      px(ctx, ex - 1, ey - 1, 2, 2, '#ffffff');
      px(ctx, ex + 2, ey + 2, 1, 1, '#ffe6f6');
      px(ctx, ex - 2, ey + 4, 2, 1, p.cheek);
    } else {
      fillEllipseFlat(ctx, ex + 1, ey + 1, 3.0, 2.8, p.eyeDark);
      px(ctx, ex, ey + 1, 3, 2, p.eyeIris);
      px(ctx, ex + 1, ey + 1, 2, 1, p.eyeDark); // Đồng tử ngang kiểu mực
      px(ctx, ex, ey, 1, 1, '#ffffff');
      if (isAtk) px(ctx, ex - 1, ey - 2, 4, 1, p.dorsal.deep);
    }
  }

  // =========================================================================
  // 1. SIDE VIEW (RIGHT — tự lật ngang cho LEFT)
  // =========================================================================
  function renderSide(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.8);
    const gX = clamp((pose.glanceX || 0) * 1.4, -2, 2);
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const whipOpen = isAtk && str > 0.16;

    // --- KO: Nằm ngang xẹp chóp đầu bên trái, xúc tu rũ mềm sang phải ---
    if (isKO) {
      // Vây mũi tên xẹp
      fillEllipse4(ctx, 18, 34, 10, 11, p.bodyFar);
      fillEllipse4(ctx, 28, 37, isBaby ? 14 : 18, isBaby ? 9 : 11, p.body);
      fillEllipse4(ctx, 26, 35, isBaby ? 11 : 14, 6, p.dorsal);
      px(ctx, 20, 36, 6, 2, p.neon.deep);
      px(ctx, 24, 41, 7, 2, p.neon.deep);

      // Đầu & mắt nhắm >
      fillEllipse4(ctx, 44, 39, 9, 8, p.body);
      px(ctx, 43, 36, 2, 1, p.eyeDark);
      px(ctx, 45, 37, 1, 1, p.eyeDark);
      px(ctx, 43, 38, 2, 1, p.eyeDark);

      // Xúc tu rũ mềm sang phải, chóp chạm đáy khung y = 62
      drawTentacle(ctx, 50, 38, 70, 42, 92, 48, 6, 2.2, p.bodyFar, p.neonFar.mid, true);
      drawTentacle(ctx, 49, 43, 66, 52, 86, 58, 6, 2.4, p.bodyFar, p.neonFar.mid, true);
      drawTentacle(ctx, 51, 41, 74, 46, 100, 52, 7, 2.2, p.body, p.neon.mid, true);
      drawTentacle(ctx, 48, 45, 68, 56, 88, 62, 6.5, 2.5, p.body, p.neon.mid, true);
      return;
    }

    const bodyCX = isBaby ? 40 : 38;
    const bodyCY = (isBaby ? 32 : 29) + breathY;
    const whipX = -ant * 8 + str * 18 - rec * 5;
    const wave = t0.dy * 1.4 + t1.dy * 0.9;

    // 1. Vây mũi tên khổng lồ bên xa (phía trái trên chóp)
    fillEllipse4(ctx, bodyCX - (isBaby ? 16 : 22), bodyCY - (isBaby ? 8 : 11), isBaby ? 10 : 14, isBaby ? 7 : 9, p.bodyFar);
    px(ctx, bodyCX - (isBaby ? 22 : 30), bodyCY - (isBaby ? 10 : 14), 4, 2, p.neonFar.base);

    // 2. Lớp xúc tu phía XA (tối hơn 21%, lệch 5px ngang)
    drawTentacle(
      ctx,
      bodyCX + 14 + 5, bodyCY + 3,
      bodyCX + 40 + wave + fFar.x * 0.8, bodyCY - 2 + fFar.y,
      clamp(bodyCX + 62 + whipX * 0.5, 68, 106), clamp(bodyCY + 2 + fFar.y, 16, 46),
      isBaby ? 6 : 7.5, 2.2, p.bodyFar, p.neonFar.base, true
    );
    drawTentacle(
      ctx,
      bodyCX + 12 + 5, bodyCY + 9,
      bodyCX + 38 - wave + fNear.x * 0.6, bodyCY + 18,
      clamp(bodyCX + 56 + whipX * 0.3, 68, 104), 60,
      isBaby ? 6 : 7.5, 2.4, p.bodyFar, p.neonFar.base, true
    );

    // 3. Chóp đầu mũ giáp vây mũi tên khổng lồ 4 sắc độ
    fillEllipse4(ctx, bodyCX - (isBaby ? 14 : 18), bodyCY - (isBaby ? 6 : 8), isBaby ? 10 : 14, isBaby ? 8 : 10, p.body);
    fillEllipse4(ctx, bodyCX - 2, bodyCY - 1, isBaby ? 16 : 22, isBaby ? 12 : 14, p.body);
    // Mảng lưng sẫm tím mận
    fillEllipse4(ctx, bodyCX - 3, bodyCY - 5, isBaby ? 13 : 18, isBaby ? 6 : 8, p.dorsal);
    // Vây cánh mũi tên phía gần nhấp nhô theo nhịp thở
    fillEllipse4(ctx, bodyCX - (isBaby ? 12 : 17), bodyCY + (isBaby ? 4 : 6) + breathY * 0.4, isBaby ? 9 : 13, isBaby ? 5 : 6, p.body);

    // Dải dạ quang hồng neon đặc trưng trên mũ giáp Kraken
    px(ctx, bodyCX - (isBaby ? 15 : 21), bodyCY - 6, isBaby ? 6 : 9, 2, p.neon.base);
    px(ctx, bodyCX - (isBaby ? 10 : 14), bodyCY - 2, isBaby ? 8 : 12, 2, p.neon.rim);
    px(ctx, bodyCX - 5, bodyCY + 3, isBaby ? 7 : 10, 2, p.neon.base);
    px(ctx, bodyCX - 18, bodyCY - 9, 3, 2, p.glow);
    px(ctx, bodyCX - 9, bodyCY - 11, 2, 2, p.glow);

    // 4. Phần đầu, mắt đại dương & mỏ vẹt Kraken
    const headX = bodyCX + (isBaby ? 10 : 14);
    const headY = bodyCY + (isBaby ? 4 : 5);
    fillEllipse4(ctx, headX, headY, isBaby ? 10 : 11, isBaby ? 9 : 10, p.body);
    // Mỏ vẹt đen sắc bén ở gốc xúc tu
    px(ctx, headX + 8, headY + 3, 4, 3, p.beak);
    px(ctx, headX + 9, headY + 2, 2, 1, p.beakRim);
    drawSideEye(ctx, headX + 1 + gX * 0.5, headY - 4, isBaby, isBlink, isAtk, p);

    // 5. Lớp xúc tu phía GẦN (cơ bắp, giác hút phát sáng, chóp chạm chuẩn y = 62 -> footGap = 0)
    // Xúc tu săn mồi trên (vung dài khi Strike)
    const whipTipX = clamp(headX + (isBaby ? 30 : 42) + whipX, 74, 108);
    const whipTipY = clamp(headY - (whipOpen ? 10 : 4) + t1.dy, 12, 42);
    drawTentacle(
      ctx,
      headX + 6, headY - 1,
      headX + 24 + t0.dx * 0.6, headY - (whipOpen ? 12 : 6) - wave * 0.5,
      whipTipX, whipTipY,
      isBaby ? 6.5 : 8, 2.2, p.body, p.neon.rim, true
    );
    if (whipOpen) {
      // Vệt sáng dạ quang khi quất xúc tu săn mồi
      px(ctx, clamp(whipTipX + 2, 1, CELL_W - 4), whipTipY - 1, 2, 1, p.glow);
      px(ctx, clamp(whipTipX - 4, 1, CELL_W - 4), whipTipY - 3, 2, 1, p.neon.rim);
    }

    // Xúc tu giữa (sải ngang quyền lực)
    drawTentacle(
      ctx,
      headX + 5, headY + 4,
      headX + 26 + wave * 0.4 + fNear.x, headY + 12,
      clamp(headX + (isBaby ? 32 : 44) + whipX * 0.65, 76, 106), clamp(headY + 18 + fNear.y, 44, 58),
      isBaby ? 6.5 : 8.5, 2.4, p.body, p.neon.base, true
    );

    // Xúc tu dưới-giữa & dưới (chạm chuẩn đáy y = 62 -> footGap = 0 trên idle_a)
    drawTentacle(
      ctx,
      headX + 2, headY + 8,
      headX + 18 - fFar.x * 0.7, headY + 22,
      clamp(headX + 26 + fFar.x * 0.5, 58, 92), 62,
      isBaby ? 7 : 8.5, 2.6, p.body, p.neon.rim, true
    );
    drawTentacle(
      ctx,
      headX - 4, headY + 8,
      headX - 10 + fNear.x * 0.5, headY + 24,
      clamp(headX - 18 + fNear.x * 0.4, 24, 54), 62,
      isBaby ? 6.5 : 8, 2.6, p.body, p.neon.base, true
    );
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — chóp mũ giáp dựng cao, 6 xúc tu xòe đối xứng)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.8);
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const cx = 56;
    const cy = (isBaby ? 32 : 28) + breathY;

    if (isKO) {
      drawTentacle(ctx, cx - 14, cy + 12, cx - 30, cy + 20, cx - 38, 62, 7, 2.4, p.bodyFar, p.neonFar.mid, true);
      drawTentacle(ctx, cx + 14, cy + 12, cx + 30, cy + 20, cx + 38, 62, 7, 2.4, p.bodyFar, p.neonFar.mid, true);
      fillEllipse4(ctx, cx, cy + 4, isBaby ? 18 : 22, isBaby ? 12 : 14, p.body, { lightTop: true });
      fillEllipse4(ctx, cx, cy, isBaby ? 14 : 18, 8, p.dorsal, { lightTop: true });
      px(ctx, cx - 8, cy + 8, 4, 1, p.eyeDark);
      px(ctx, cx + 4, cy + 8, 4, 1, p.eyeDark);
      return;
    }

    // Xúc tu lớp sau (tối hơn 21%)
    drawTentacle(ctx, cx - 14, cy + 12, cx - 30 + fFar.x, cy + 24, cx - 36 + fFar.x, 60, 7, 2.2, p.bodyFar, p.neonFar.base, true);
    drawTentacle(ctx, cx + 14, cy + 12, cx + 30 - fFar.x, cy + 24, cx + 36 - fFar.x, 60, 7, 2.2, p.bodyFar, p.neonFar.base, true);

    // Xúc tu lớp trước chạm chuẩn y = 62 -> footGap = 0
    drawTentacle(ctx, cx - 11, cy + 13, cx - 22 + fNear.x, cy + 24, cx - 26 + fNear.x, 62, 7.5, 2.4, p.body, p.neon.rim, true);
    drawTentacle(ctx, cx + 11, cy + 13, cx + 22 - fNear.x, cy + 24, cx + 26 - fNear.x, 62, 7.5, 2.4, p.body, p.neon.rim, true);
    drawTentacle(ctx, cx - 4, cy + 14, cx - 8, cy + 26, cx - 10, 62, 6.5, 2.2, p.body, p.neon.base, true);
    drawTentacle(ctx, cx + 4, cy + 14, cx + 8, cy + 26, cx + 10, 62, 6.5, 2.2, p.body, p.neon.base, true);

    // Vây cánh mũi tên 2 bên chóp
    fillEllipse4(ctx, cx - (isBaby ? 17 : 22), cy - 8, isBaby ? 9 : 13, isBaby ? 7 : 9, p.bodyFar, { lightTop: true });
    fillEllipse4(ctx, cx + (isBaby ? 17 : 22), cy - 8, isBaby ? 9 : 13, isBaby ? 7 : 9, p.bodyFar, { lightTop: true });

    // Chóp mũ giáp Kraken đối xứng
    fillEllipse4(ctx, cx, cy - 4, isBaby ? 16 : 20, isBaby ? 15 : 18, p.body, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 9, isBaby ? 12 : 16, isBaby ? 8 : 10, p.dorsal, { lightTop: true });
    px(ctx, cx - 10, cy - 8, 20, 2, p.neon.base);
    px(ctx, cx - 6, cy - 13, 12, 2, p.neon.rim);
    px(ctx, cx - 2, cy - 17, 4, 2, p.glow);

    // Đầu, mắt & mỏ vẹt Kraken
    const headY = cy + 9 + (isAtk ? str * 3 : 0);
    fillEllipse4(ctx, cx, headY, isBaby ? 13 : 15, isBaby ? 8 : 9, p.body, { lightTop: true });
    if (isBlink) {
      px(ctx, cx - 8, headY - 1, 5, 1, p.eyeDark);
      px(ctx, cx + 3, headY - 1, 5, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, cx - 9, headY - 3, 5, 5, p.eyeDark);
      px(ctx, cx - 9, headY - 3, 2, 2, '#ffffff');
      px(ctx, cx - 6, headY + 1, 1, 1, '#ffe6f6');
      px(ctx, cx + 4, headY - 3, 5, 5, p.eyeDark);
      px(ctx, cx + 4, headY - 3, 2, 2, '#ffffff');
      px(ctx, cx + 7, headY + 1, 1, 1, '#ffe6f6');
      px(ctx, cx - 11, headY + 2, 2, 1, p.cheek);
      px(ctx, cx + 9, headY + 2, 2, 1, p.cheek);
    } else {
      fillEllipseFlat(ctx, cx - 7, headY - 1, 3.2, 2.8, p.eyeDark);
      px(ctx, cx - 8, headY - 1, 3, 2, p.eyeIris);
      px(ctx, cx - 8, headY - 2, 1, 1, '#ffffff');
      fillEllipseFlat(ctx, cx + 7, headY - 1, 3.2, 2.8, p.eyeDark);
      px(ctx, cx + 6, headY - 1, 3, 2, p.eyeIris);
      px(ctx, cx + 6, headY - 2, 1, 1, '#ffffff');
    }
    px(ctx, cx - 2, headY + 3, 4, 4, p.beak);
    px(ctx, cx - 1, headY + 2, 2, 1, p.beakRim);
  }

  // =========================================================================
  // 3. BACK VIEW (UP — mặt lưng chóp mũ giáp rộng thoáng để đặt yên)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.8);
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const cx = 56;
    const cy = (isBaby ? 32 : 28) + breathY;

    if (isKO) {
      drawTentacle(ctx, cx - 14, cy + 12, cx - 30, cy + 20, cx - 38, 62, 7, 2.4, p.bodyFar, p.neonFar.mid, true);
      drawTentacle(ctx, cx + 14, cy + 12, cx + 30, cy + 20, cx + 38, 62, 7, 2.4, p.bodyFar, p.neonFar.mid, true);
      fillEllipse4(ctx, cx, cy + 2, isBaby ? 18 : 22, isBaby ? 12 : 14, p.dorsal, { lightTop: true });
      return;
    }

    // Xúc tu lớp sau & lớp trước chạm chuẩn đáy y = 62 -> footGap = 0
    drawTentacle(ctx, cx - 14, cy + 12, cx - 30 + fFar.x, cy + 24, cx - 36 + fFar.x, 60, 7, 2.2, p.bodyFar, p.neonFar.base, true);
    drawTentacle(ctx, cx + 14, cy + 12, cx + 30 - fFar.x, cy + 24, cx + 36 - fFar.x, 60, 7, 2.2, p.bodyFar, p.neonFar.base, true);
    drawTentacle(ctx, cx - 11, cy + 13, cx - 22 + fNear.x, cy + 24, cx - 26 + fNear.x, 62, 7.5, 2.4, p.body, p.neon.mid, true);
    drawTentacle(ctx, cx + 11, cy + 13, cx + 22 - fNear.x, cy + 24, cx + 26 - fNear.x, 62, 7.5, 2.4, p.body, p.neon.mid, true);
    drawTentacle(ctx, cx - 4, cy + 14, cx - 8, cy + 26, cx - 10, 62, 6.5, 2.2, p.body, p.neon.base, true);
    drawTentacle(ctx, cx + 4, cy + 14, cx + 8, cy + 26, cx + 10, 62, 6.5, 2.2, p.body, p.neon.base, true);

    // Vây cánh mũi tên 2 bên chóp
    fillEllipse4(ctx, cx - (isBaby ? 17 : 22), cy - 8, isBaby ? 9 : 13, isBaby ? 7 : 9, p.bodyFar, { lightTop: true });
    fillEllipse4(ctx, cx + (isBaby ? 17 : 22), cy - 8, isBaby ? 9 : 13, isBaby ? 7 : 9, p.bodyFar, { lightTop: true });

    // Mặt lưng chóp mũ giáp rộng thoáng
    fillEllipse4(ctx, cx, cy - 3, isBaby ? 16 : 20, isBaby ? 15 : 18, p.body, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 5, isBaby ? 13 : 17, isBaby ? 11 : 13, p.dorsal, { lightTop: true });
    px(ctx, cx - 11, cy - 6, 22, 2, p.neon.base);
    px(ctx, cx - 8, cy - 12, 16, 2, p.neon.rim);
    px(ctx, cx - 5, cy + 1, 10, 2, p.neon.mid);
    px(ctx, cx - 2, cy - 17, 4, 2, p.glow);
  }

  function renderTusoteuthisPose(ctx, dir, pose, pal) {
    const p = resolvePalette(pal);
    ctx.save();
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      renderSide(ctx, pose, p);
    } else if (dir === 'down') {
      renderDown(ctx, pose, p);
    } else if (dir === 'up') {
      renderUp(ctx, pose, p);
    } else {
      renderSide(ctx, pose, p);
    }
    ctx.restore();
  }

  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const p = resolvePalette(pal);

    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = p.outline;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  0,  1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (fAlpha > 0.01) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = 'rgba(255,255,255,' + clamp(fAlpha, 0, 1).toFixed(2) + ')';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
    }

    const drawW = (tf && tf.drawW) || DISPLAY_W;
    const drawH = (tf && tf.drawH) || DISPLAY_H;
    const drawX = (tf && tf.drawX != null) ? tf.drawX : (-drawW * 0.5);
    const drawY = (tf && tf.drawY != null) ? tf.drawY : (-drawH + 12);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
    ctx.restore();
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  const HEAD_ANCHOR = {
    down:  toAnchor(56, 36),
    up:    toAnchor(56, 20),
    left:  toAnchor(60, 34),
    right: toAnchor(52, 34)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(56, 22),
    up:    toAnchor(56, 24),
    left:  toAnchor(74, 24),
    right: toAnchor(38, 24)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(56, 42),
    up:    toAnchor(56, 30),
    left:  toAnchor(50, 38),
    right: toAnchor(62, 38)
  };

  const TUSOTEUTHIS_MODEL = {
    id: 'tusoteuthis',
    name: 'Bạch Tuộc Tusoteuthis',
    habitat: 'water',
    weightClass: 'colossal',
    limbCount: 6,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 54,
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.46,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dir, frameName, pal, shading, extra) {
      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: false,
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.2 : 0,
        glanceX: 0,
        glanceY: 0,
        tail0: frameName === 'walk_a' ? { dx: 1.5, dy: -1.4 } : (frameName === 'walk_b' ? { dx: -1.5, dy: 1.4 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 2.2, dy: -2.0 } : (frameName === 'walk_b' ? { dx: -2.2, dy: 2.0 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.2, y: -1.8 } : (frameName === 'walk_b' ? { x: 2.2, y: 1.5 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.2, y: 1.5 } : (frameName === 'walk_b' ? { x: -2.2, y: -1.8 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'H'
      };
      renderTusoteuthisPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && tf.attackPhase) || {};
      const limbs = (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || [];
      const fAlpha = (tf && tf.hitFlashAlpha) || 0;

      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)),
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && tf.isAttacking),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 },
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'H'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTusoteuthisPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[TUSOTEUTHIS_MODEL.id] = TUSOTEUTHIS_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);