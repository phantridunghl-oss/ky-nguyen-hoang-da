/**
 * Đường dẫn lưu file: data/models/model_plesiosaur.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #30 (Hệ Nước / Đại Dương — Rắn Biển Plesiosaurus)
 * Loài: Rắn Biển Plesiosaurus (id: 'plesiosaur') — Hệ Nước/Đại Dương | SizeTier 3 | Tier Large | Carnivore | Quất Cổ Đớp Răng Kim
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 108x66 -> 146x89px đúng tầm vóc thủy quái cổ dài đại dương (scale chuẩn, HP 780, ATK 52):
 *   cổ rắn biển siêu dài 3 đốt uốn chữ S thanh thoát, thân thuôn tròn cơ bắp có mảng lưng xanh biển sâu (#246c9e)
 *   phân mảng bụng & mào cổ xanh băng (#8ff0ff), 4 vây mái chèo to bản quạt nước lệch pha, đầu nhỏ đầy răng kim
 *   sắc bén và đuôi bánh lái nhọn; 0% khối hộp chữ nhật thô.
 * - Đổ bóng 4 sắc độ thể tích (rim -> base -> mid -> deep), 2 vây chèo phía xa tối hơn 21% (0.79x) và lệch pha 5px.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: cổ ngắn bầu bĩnh, mắt to 2 đốm sáng, má hồng, vây nhỏ xinh),
 *   dị hình Đực/Cái (Đực mào cổ & sống lưng xanh băng dựng cao sắc nét; Cái cổ mượt thanh thoát),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO nổi nghiêng rũ cổ.
 * - Chóp vây mái chèo chạm chuẩn đáy khung (maxY = 64 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 108;
  const CELL_H = 66;
  const DISPLAY_W = 146;
  const DISPLAY_H = 89;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 36, g: 108, b: 158 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 36, g: 108, b: 158 };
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
      rim: mixHex(baseHex, '#e2f8ff', rimMix != null ? rimMix : 0.28),
      base: baseHex,
      mid: shadeHex(baseHex, midFactor != null ? midFactor : 0.79),
      deep: shadeHex(baseHex, deepFactor != null ? deepFactor : 0.56)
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
    const baseHex = src.body || src.primary || src.color || '#246c9e';
    const accentHex = src.accent || src.secondary || '#8ff0ff';
    const elemType = src.element || src.elementType || src.elem || null;

    let bodyBase = baseHex;
    let dorsalBase = shadeHex(baseHex, 0.72);
    let bellyBase = mixHex(accentHex, '#e8fbff', 0.48);
    let crestBase = accentHex;
    let glowHex = mixHex(accentHex, '#ffffff', 0.35);

    if (elemType === 'fire') {
      bodyBase = mixHex(baseHex, '#9e3824', 0.45);
      dorsalBase = mixHex(dorsalBase, '#641b12', 0.55);
      bellyBase = '#ffd2a6';
      crestBase = '#ff7b3b';
      glowHex = '#ffe27a';
    } else if (elemType === 'ice') {
      bodyBase = mixHex(baseHex, '#3e88c2', 0.35);
      dorsalBase = mixHex(dorsalBase, '#1e4e7c', 0.45);
      bellyBase = '#eefaff';
      crestBase = '#8cecff';
      glowHex = '#d9fcff';
    } else if (elemType === 'lightning') {
      bodyBase = mixHex(baseHex, '#33489c', 0.42);
      dorsalBase = mixHex(dorsalBase, '#1d2761', 0.52);
      bellyBase = '#dfe8ff';
      crestBase = '#a8e8ff';
      glowHex = '#fff58f';
    } else if (elemType === 'poison') {
      bodyBase = mixHex(baseHex, '#2a7562', 0.42);
      dorsalBase = mixHex(dorsalBase, '#18443a', 0.52);
      bellyBase = '#d6f5d8';
      crestBase = '#7ef28d';
      glowHex = '#d4ff6b';
    }

    const skin = make4Tones(bodyBase, 0.28, 0.79, 0.56);
    const dorsal = make4Tones(dorsalBase, 0.20, 0.78, 0.55);
    const belly = make4Tones(bellyBase, 0.32, 0.85, 0.68);
    const crest = make4Tones(crestBase, 0.36, 0.80, 0.58);

    return {
      skin,
      skinFar: darken4Tones(skin, 0.79),
      dorsal,
      dorsalFar: darken4Tones(dorsal, 0.79),
      belly,
      bellyFar: darken4Tones(belly, 0.79),
      crest,
      crestFar: darken4Tones(crest, 0.79),
      glow: glowHex,
      eyeIris: elemType === 'fire' ? '#ffb347' : (elemType === 'poison' ? '#95ff6b' : '#ffe875'),
      eyeDark: '#0c1c2c',
      cheek: '#ff8da8',
      mouthIn: '#5a1e38',
      tooth: '#ffffff',
      outline: src.outline || '#071422',
      flash: src.flash || '#ffffff',
      elemType
    };
  }

  // Vẽ hình elip pixel 4 sắc độ thể tích (bo tròn tự nhiên, 0% khối hộp thô)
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
        const shade = o.lightTop ? (ny * 0.8 + Math.abs(nx) * 0.25) : (ny * 0.72 + nx * 0.35);
        let col = tones.base;
        if (shade < -0.45) col = tones.rim;
        else if (shade > 0.56) col = tones.deep;
        else if (shade > 0.22) col = tones.mid;
        px(ctx, cxi + dx, cyi + dy, 1, 1, col);
      }
    }
  }

  // Vẽ elip 1 màu phẳng / phân mảng bụng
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

  // Vẽ vây mái chèo cong 4 sắc độ bằng nội suy Bézier bậc 2
  function drawPaddleFlipper(ctx, x0, y0, cx1, cy1, x1, y1, w0, wMid, w1, tones, crestCol) {
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * cx1 + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * cy1 + t * t * y1;
      // Bề rộng phình ở giữa mái chèo rồi thon dần ra chóp
      let w;
      if (t < 0.45) {
        const k = t / 0.45;
        w = w0 + (wMid - w0) * Math.sin(k * Math.PI * 0.5);
      } else {
        const k = (t - 0.45) / 0.55;
        w = wMid + (w1 - wMid) * k * k;
      }
      const rx = Math.max(1.2, w * 0.5);
      const ry = Math.max(1.2, w * 0.36);
      fillEllipse4(ctx, x, y, rx, ry, tones, { lightTop: true });
      if (crestCol && t > 0.25 && t < 0.88 && i % 3 === 0) {
        px(ctx, x + rx * 0.2, y - ry * 0.2, 1, 1, crestCol);
      }
    }
  }

  // Vẽ mắt Plesiosaur (Baby mắt to tròn 2 đốm sáng + má hồng; Adult mắt sắc có phản quang)
  function drawSideEye(ctx, ex, ey, isBaby, isBlink, isAtk, p) {
    if (isBlink) {
      px(ctx, ex - 1, ey, isBaby ? 4 : 3, 1, p.eyeDark);
      return;
    }
    if (isBaby) {
      px(ctx, ex - 1, ey - 1, 4, 4, p.eyeDark);
      px(ctx, ex - 1, ey - 1, 2, 2, '#ffffff');
      px(ctx, ex + 2, ey + 2, 1, 1, '#d8f4ff');
      px(ctx, ex - 2, ey + 3, 2, 1, p.cheek);
    } else {
      px(ctx, ex, ey, 3, 3, p.eyeDark);
      px(ctx, ex, ey + 1, 2, 1, p.eyeIris);
      px(ctx, ex + 1, ey + 1, 1, 1, p.eyeDark);
      px(ctx, ex, ey, 1, 1, '#ffffff');
      if (isAtk) px(ctx, ex - 1, ey - 1, 3, 1, p.dorsal.deep);
    }
  }

  // =========================================================================
  // 1. SIDE VIEW (RIGHT — tự lật ngang cho LEFT)
  // =========================================================================
  function renderSide(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const gX = clamp((pose.glanceX || 0) * 1.4, -2, 2);
    const gY = clamp((pose.glanceY || 0) * 1.2, -2, 2);
    const n0 = pose.neck0 || { dx: 0, dy: 0 };
    const n1 = pose.neck1 || { dx: 0, dy: 0 };
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Nổi nghiêng rũ cổ dài gục xuống ---
    if (isKO) {
      // Đuôi rũ trái
      drawPaddleFlipper(ctx, 26, 46, 16, 48, 7, 45, 7, 5, 2, p.skin, p.crest.mid);
      px(ctx, 5, 43, 5, 3, p.crest.mid);
      // 2 vây chèo xa buông lơi
      drawPaddleFlipper(ctx, 36, 46, 33, 54, 30, 62, 6, 8, 2, p.skinFar);
      drawPaddleFlipper(ctx, 58, 46, 61, 54, 64, 62, 6, 9, 2, p.skinFar);
      // Thân nghiêng lộ bụng xanh băng
      fillEllipse4(ctx, 48, 44, isBaby ? 15 : 19, isBaby ? 8 : 10, p.skin);
      fillEllipseFlat(ctx, 48, 47, isBaby ? 12 : 16, 5, p.belly.base);
      fillEllipseFlat(ctx, 48, 48, isBaby ? 9 : 13, 3, p.belly.rim);
      // Mảng lưng sẫm & đốm phát sáng
      fillEllipseFlat(ctx, 46, 39, isBaby ? 12 : 15, 4, p.dorsal.mid);
      px(ctx, 38, 39, 2, 2, p.glow);
      px(ctx, 47, 38, 2, 2, p.glow);
      px(ctx, 55, 40, 2, 2, p.glow);
      // 2 vây chèo gần xòe xuống chạm đáy khung
      drawPaddleFlipper(ctx, 33, 48, 27, 56, 22, 64, 7, 10, 2.5, p.skin, p.crest.mid);
      drawPaddleFlipper(ctx, 56, 48, 60, 56, 62, 64, 8, 11, 2.5, p.skin, p.crest.mid);
      // Cổ dài rũ mềm sang phải
      const neckPts = [
        { x: 64, y: 42, rx: 6.5, ry: 5.2 },
        { x: 72, y: 44, rx: 5.2, ry: 4.2 },
        { x: 80, y: 48, rx: 4.5, ry: 3.8 },
        { x: 88, y: 52, rx: 4.0, ry: 3.2 }
      ];
      for (let i = 0; i < neckPts.length; i++) {
        const s = neckPts[i];
        fillEllipse4(ctx, s.x, s.y, s.rx, s.ry, p.skin);
        fillEllipseFlat(ctx, s.x, s.y + 2, s.rx * 0.7, 1.5, p.belly.base);
      }
      // Đầu gục nhắm mắt >
      fillEllipse4(ctx, 94, 53, 7, 4, p.skin);
      fillEllipseFlat(ctx, 95, 55, 5, 1.8, p.belly.base);
      px(ctx, 93, 51, 2, 1, p.eyeDark);
      px(ctx, 94, 52, 2, 1, p.eyeDark);
      px(ctx, 93, 53, 2, 1, p.eyeDark);
      return;
    }

    const bodyCX = isBaby ? 50 : 48;
    const bodyCY = (isBaby ? 45 : 42) + breathY;
    const bodyRX = isBaby ? 15 : 21;
    const bodyRY = isBaby ? 9 : 11;

    // 1. Vây chèo phía XA (21% darker, lệch +5px ngang so với vây gần)
    const farRearX = bodyCX - (isBaby ? 8 : 11) + 5 + clamp(fFar.x * 0.8, -3, 3);
    const farRearTipX = farRearX - 6 - clamp(fFar.x * 1.4, -4, 4);
    const farRearTipY = 63 + clamp(fFar.y * 1.2, -3, 1);
    drawPaddleFlipper(
      ctx,
      farRearX, bodyCY + 5,
      farRearX - 3, bodyCY + 14,
      farRearTipX, farRearTipY,
      isBaby ? 6 : 8, isBaby ? 8 : 11, 2.2,
      p.skinFar
    );

    const farFrontX = bodyCX + (isBaby ? 9 : 13) + 5 + clamp(fNear.x * 0.7, -3, 3);
    const farFrontTipX = farFrontX + 3 - clamp(fNear.x * 1.4, -4, 4);
    const farFrontTipY = 63 + clamp(fNear.y * 1.2, -3, 1);
    drawPaddleFlipper(
      ctx,
      farFrontX, bodyCY + 5,
      farFrontX + 4, bodyCY + 14,
      farFrontTipX, farFrontTipY,
      isBaby ? 6.5 : 9, isBaby ? 9 : 13, 2.4,
      p.skinFar
    );

    // 2. Đuôi bánh lái 2 đốt thuôn nhọn (trái)
    const tailMidX = bodyCX - bodyRX - 6 + t0.dx * 0.5;
    const tailMidY = bodyCY + 2 + t0.dy * 0.7;
    const tailTipX = clamp(tailMidX - (isBaby ? 11 : 18) + t1.dx, 5, 32);
    const tailTipY = clamp(tailMidY + 3 + t1.dy, 28, 56);
    drawPaddleFlipper(
      ctx,
      bodyCX - bodyRX + 5, bodyCY + 1,
      tailMidX, tailMidY,
      tailTipX, tailTipY,
      isBaby ? 8 : 11, isBaby ? 5.5 : 7, 1.8,
      p.skin, p.crest.mid
    );
    // Vây lái nhỏ ở chóp đuôi
    fillEllipse4(ctx, tailTipX - 1, tailTipY - 1, isBaby ? 3.5 : 4.5, isBaby ? 2.5 : 3.2, p.crest);
    if (isMale && !isBaby) {
      px(ctx, tailMidX - 1, tailMidY - 5, 3, 2, p.crest.base);
      px(ctx, tailMidX - 5, tailMidY - 3, 3, 2, p.crest.rim);
    }

    // 3. Thân thuôn tròn cơ bắp 4 sắc độ + bụng xanh băng
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.skin);
    // Mảng lưng sẫm đại dương
    fillEllipse4(ctx, bodyCX - 1, bodyCY - 4, bodyRX * 0.86, bodyRY * 0.56, p.dorsal);
    // Mảng bụng sáng phân mảng countershading
    fillEllipse4(ctx, bodyCX + 1, bodyCY + 5, bodyRX * 0.80, bodyRY * 0.45, p.belly, { lightTop: true });
    // Đường gợn sườn & đốm phát quang biển sâu
    px(ctx, bodyCX - 11, bodyCY - 2, 2, 2, p.glow);
    px(ctx, bodyCX - 3, bodyCY - 4, 2, 2, p.glow);
    px(ctx, bodyCX + 5, bodyCY - 3, 2, 2, p.glow);
    px(ctx, bodyCX + 12, bodyCY - 1, 2, 1, p.crest.rim);
    if (!isBaby) {
      px(ctx, bodyCX - 7, bodyCY + 1, 3, 1, p.dorsal.deep);
      px(ctx, bodyCX + 1, bodyCY + 2, 4, 1, p.dorsal.deep);
      px(ctx, bodyCX + 9, bodyCY + 1, 3, 1, p.dorsal.deep);
    }

    // Mào sống lưng con Đực (cao, sắc nét xanh băng) / Con Cái (viền mượt)
    if (isMale && !isBaby) {
      for (let i = 0; i < 5; i++) {
        const sx = bodyCX - 14 + i * 6;
        const sh = i === 2 ? 5 : (i === 1 || i === 3 ? 4 : 3);
        px(ctx, sx, bodyCY - bodyRY - sh + 2, 3, sh, p.crest.base);
        px(ctx, sx, bodyCY - bodyRY - sh + 1, 2, 1, p.crest.rim);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const sx = bodyCX - 10 + i * 6;
        px(ctx, sx, bodyCY - bodyRY, 3, 2, p.crest.rim);
      }
    }

    // 4. Cổ rắn biển 3 đốt uốn chữ S thanh thoát (đòn đánh quất cổ 3 pha)
    const whipX = -ant * 7 + str * 14 - rec * 5 + gX;
    const whipY = -ant * 5 + str * 9 + rec * 2 + gY;

    const nbX = bodyCX + (isBaby ? 11 : 15);
    const nbY = bodyCY - (isBaby ? 3 : 4);
    const nm1X = nbX + (isBaby ? 6 : 8) + n0.dx * 0.6 + whipX * 0.22;
    const nm1Y = nbY - (isBaby ? 8 : 13) + n0.dy * 0.6 + whipY * 0.22;
    const nm2X = nm1X + (isBaby ? 2 : 3) + n1.dx * 0.8 + whipX * 0.55;
    const nm2Y = nm1Y - (isBaby ? 7 : 12) + n1.dy * 0.8 + whipY * 0.45;
    const headX = clamp(nm2X + (isBaby ? 7 : 10) + whipX * 0.35, 62, 93);
    const headY = clamp(nm2Y - (isBaby ? 1 : 2) + whipY * 0.28, 10, 40);

    const segSteps = isBaby ? 16 : 24;
    for (let i = 0; i <= segSteps; i++) {
      const t = i / segSteps;
      const mt = 1 - t;
      // Đường cong Bézier bậc 3 tạo dáng cổ chữ S đặc trưng Plesiosaurus
      const sx = mt * mt * mt * nbX + 3 * mt * mt * t * (nbX + 10) + 3 * mt * t * t * (nm2X - 4) + t * t * t * headX;
      const sy = mt * mt * mt * nbY + 3 * mt * mt * t * (nm1Y + 6) + 3 * mt * t * t * (nm2Y - 4) + t * t * t * headY;
      const r = (isBaby ? 5.6 : 6.4) * (1 - t * 0.44);
      fillEllipse4(ctx, sx, sy, r, r * 0.9, p.skin);
      // Bụng cổ xanh băng chạy dọc mặt trước-dưới
      fillEllipseFlat(ctx, sx + r * 0.32, sy + r * 0.22, r * 0.56, r * 0.52, p.belly.base);
      if (t > 0.14 && t < 0.88 && i % 3 === 0) {
        if (isMale && !isBaby) {
          // Mào cổ sắc nét con Đực
          px(ctx, sx - r - 2, sy - 1, 3, 2, p.crest.base);
          px(ctx, sx - r - 2, sy - 2, 2, 1, p.crest.rim);
        } else {
          px(ctx, sx - r, sy - 1, 2, 1, p.crest.rim);
        }
      }
      if (t > 0.2 && t < 0.8 && i % 6 === 0) {
        px(ctx, sx - 1, sy, 2, 1, p.glow);
      }
    }

    // 5. Đầu rắn biển nhỏ + bộ hàm răng kim
    const hRX = isBaby ? 6.5 : 8.5;
    const hRY = isBaby ? 5.0 : 4.6;
    fillEllipse4(ctx, headX + 2, headY, hRX, hRY, p.skin);
    fillEllipse4(ctx, headX + 1, headY - 2, hRX * 0.8, hRY * 0.48, p.dorsal);
    if (isMale && !isBaby) {
      // Mào đỉnh đầu con Đực
      px(ctx, headX - 4, headY - 5, 4, 2, p.crest.base);
      px(ctx, headX - 5, headY - 6, 3, 1, p.crest.rim);
    }

    // Hàm dưới & răng kim sắc bén
    const jawDrop = strikeOpen ? 4 : 0;
    fillEllipseFlat(ctx, headX + 5, headY + 2 + jawDrop * 0.5, isBaby ? 4.8 : 6.2, 2.0, p.belly.base);
    if (strikeOpen) {
      px(ctx, headX + 2, headY + 1, 8, 3, p.mouthIn);
      px(ctx, headX + 3, headY + 1, 1, 2, p.tooth);
      px(ctx, headX + 5, headY + 1, 1, 2, p.tooth);
      px(ctx, headX + 7, headY + 1, 1, 2, p.tooth);
      px(ctx, headX + 9, headY + 1, 1, 2, p.tooth);
      px(ctx, headX + 4, headY + 3, 1, 1, p.tooth);
      px(ctx, headX + 6, headY + 3, 1, 1, p.tooth);
      px(ctx, headX + 8, headY + 3, 1, 1, p.tooth);
      // Tia sóng/bọt nước khi lao đớp
      px(ctx, clamp(headX + 12, 1, CELL_W - 4), headY - 1, 2, 1, p.glow);
      px(ctx, clamp(headX + 13, 1, CELL_W - 4), headY + 2, 2, 1, p.crest.rim);
    } else if (!isBaby) {
      // Răng kim lộ nhẹ dọc mép hàm
      px(ctx, headX + 5, headY + 2, 1, 1, p.tooth);
      px(ctx, headX + 7, headY + 2, 1, 1, p.tooth);
    }
    px(ctx, headX + 7, headY - 1, 1, 1, p.dorsal.deep); // Lỗ mũi
    drawSideEye(ctx, headX + 1, headY - 2, isBaby, isBlink, isAtk, p);

    // 6. Vây mái chèo phía GẦN (sải rộng, chạm chuẩn đáy y = 64 -> footGap = 0 trên idle_a)
    const nearRearX = bodyCX - (isBaby ? 8 : 11) + clamp(fNear.x * 0.8, -3, 3);
    const nearRearTipX = nearRearX - 7 - clamp(fNear.x * 1.4, -4, 4);
    const nearRearTipY = 64 + clamp(fNear.y * 1.2, -3, 0);
    drawPaddleFlipper(
      ctx,
      nearRearX, bodyCY + 6,
      nearRearX - 4, bodyCY + 15,
      nearRearTipX, nearRearTipY,
      isBaby ? 7 : 9, isBaby ? 9.5 : 12.5, 2.4,
      p.skin, p.crest.rim
    );

    const nearFrontX = bodyCX + (isBaby ? 8 : 12) + clamp(fFar.x * 0.8, -3, 3);
    const nearFrontTipX = nearFrontX + 2 - clamp(fFar.x * 1.4, -4, 4);
    const nearFrontTipY = 64 + clamp(fFar.y * 1.2, -3, 0);
    drawPaddleFlipper(
      ctx,
      nearFrontX, bodyCY + 6,
      nearFrontX + 3, bodyCY + 15,
      nearFrontTipX, nearFrontTipY,
      isBaby ? 7.5 : 10, isBaby ? 10.5 : 14, 2.6,
      p.skin, p.crest.rim
    );
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — cổ vươn phía trước đè lên mũi yên)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const gX = clamp((pose.glanceX || 0) * 1.2, -2, 2);
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const cx = 54;
    const cy = (isBaby ? 44 : 41) + breathY;

    if (isKO) {
      drawPaddleFlipper(ctx, cx - 18, cy + 5, cx - 28, cy + 12, cx - 35, 62, 7, 10, 2, p.skinFar);
      drawPaddleFlipper(ctx, cx + 18, cy + 5, cx + 28, cy + 12, cx + 35, 62, 7, 10, 2, p.skinFar);
      fillEllipse4(ctx, cx, cy, isBaby ? 16 : 20, isBaby ? 10 : 12, p.skin, { lightTop: true });
      fillEllipse4(ctx, cx, cy + 3, isBaby ? 13 : 16, isBaby ? 6 : 7, p.belly, { lightTop: true });
      fillEllipse4(ctx, cx, cy + 11, 8, 5, p.skin);
      px(ctx, cx - 5, cy + 10, 3, 1, p.eyeDark);
      px(ctx, cx + 2, cy + 10, 3, 1, p.eyeDark);
      return;
    }

    // 2 vây mái chèo sau hơi tối hơn ở phía sau
    drawPaddleFlipper(ctx, cx - 14, cy + 4, cx - 26, cy + 11, cx - 32 + fFar.x, 62, 7, 9, 2.2, p.skinFar);
    drawPaddleFlipper(ctx, cx + 14, cy + 4, cx + 26, cy + 11, cx + 32 - fFar.x, 62, 7, 9, 2.2, p.skinFar);

    // 2 vây mái chèo trước sải rộng, chạm chuẩn y = 64 -> footGap = 0
    drawPaddleFlipper(ctx, cx - 13, cy + 6, cx - 24, cy + 15, cx - 29 + fNear.x, 64, 8.5, 11.5, 2.5, p.skin, p.crest.rim);
    drawPaddleFlipper(ctx, cx + 13, cy + 6, cx + 24, cy + 15, cx + 29 - fNear.x, 64, 8.5, 11.5, 2.5, p.skin, p.crest.rim);

    // Thân bầu dục tròn 4 sắc độ + bụng sáng xanh băng
    fillEllipse4(ctx, cx, cy, isBaby ? 15 : 19, isBaby ? 10 : 12, p.skin, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 3, isBaby ? 13 : 16, isBaby ? 6 : 7, p.dorsal, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 4, isBaby ? 11 : 14, isBaby ? 6 : 7, p.belly, { lightTop: true });
    px(ctx, cx - 10, cy - 4, 2, 2, p.glow);
    px(ctx, cx + 8, cy - 4, 2, 2, p.glow);

    // Cổ dài vươn thẳng lên trước (đè lên trước mũi yên)
    const headY = (isBaby ? 19 : 14) + (isAtk ? str * 4 : 0);
    const headX = cx + gX;
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = cx + (headX - cx) * t;
      const sy = (cy - 2) + (headY - (cy - 2)) * t;
      const r = (isBaby ? 6.2 : 6.8) * (1 - t * 0.30);
      fillEllipse4(ctx, sx, sy, r, r * 0.85, p.skin, { lightTop: true });
      fillEllipseFlat(ctx, sx, sy + 1, r * 0.62, r * 0.55, p.belly.base);
      if (isMale && !isBaby && t > 0.2 && t < 0.85 && i % 4 === 0) {
        px(ctx, sx - 1, sy - r, 2, 2, p.crest.rim);
      }
    }

    // Đầu nhìn thẳng đối xứng
    fillEllipse4(ctx, headX, headY, isBaby ? 8 : 9, isBaby ? 6 : 6.5, p.skin, { lightTop: true });
    fillEllipse4(ctx, headX, headY - 2, isBaby ? 6.5 : 7.5, 3.5, p.dorsal, { lightTop: true });
    if (isMale && !isBaby) {
      px(ctx, headX - 2, headY - 8, 4, 3, p.crest.base);
      px(ctx, headX - 1, headY - 9, 2, 1, p.crest.rim);
    }

    // Mắt 2 bên
    if (isBlink) {
      px(ctx, headX - 5, headY - 1, 3, 1, p.eyeDark);
      px(ctx, headX + 2, headY - 1, 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, headX - 6, headY - 2, 4, 4, p.eyeDark);
      px(ctx, headX - 6, headY - 2, 2, 2, '#ffffff');
      px(ctx, headX - 3, headY + 1, 1, 1, '#d8f4ff');
      px(ctx, headX + 2, headY - 2, 4, 4, p.eyeDark);
      px(ctx, headX + 2, headY - 2, 2, 2, '#ffffff');
      px(ctx, headX + 5, headY + 1, 1, 1, '#d8f4ff');
      px(ctx, headX - 7, headY + 2, 2, 1, p.cheek);
      px(ctx, headX + 5, headY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, headX - 6, headY - 2, 3, 3, p.eyeDark);
      px(ctx, headX - 5, headY - 1, 1, 1, p.eyeIris);
      px(ctx, headX - 6, headY - 2, 1, 1, '#ffffff');
      px(ctx, headX + 3, headY - 2, 3, 3, p.eyeDark);
      px(ctx, headX + 4, headY - 1, 1, 1, p.eyeIris);
      px(ctx, headX + 3, headY - 2, 1, 1, '#ffffff');
    }

    // Miệng & răng kim
    if (isAtk && str > 0.16) {
      px(ctx, headX - 4, headY + 2, 8, 4, p.mouthIn);
      px(ctx, headX - 3, headY + 2, 1, 2, p.tooth);
      px(ctx, headX - 1, headY + 2, 1, 2, p.tooth);
      px(ctx, headX + 1, headY + 2, 1, 2, p.tooth);
      px(ctx, headX + 3, headY + 2, 1, 2, p.tooth);
    } else {
      px(ctx, headX - 3, headY + 3, 6, 1, p.mouthIn);
    }
  }

  // =========================================================================
  // 3. BACK VIEW (UP — giữa lưng trống để đặt yên, cổ vươn xa phía trước)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const cx = 54;
    const cy = (isBaby ? 44 : 41) + breathY;

    if (isKO) {
      drawPaddleFlipper(ctx, cx - 18, cy + 4, cx - 28, cy + 12, cx - 35, 62, 7, 10, 2, p.skinFar);
      drawPaddleFlipper(ctx, cx + 18, cy + 4, cx + 28, cy + 12, cx + 35, 62, 7, 10, 2, p.skinFar);
      fillEllipse4(ctx, cx, cy, isBaby ? 16 : 20, isBaby ? 10 : 12, p.dorsal, { lightTop: true });
      fillEllipse4(ctx, cx, cy + 10, 5, 8, p.skin);
      return;
    }

    // Cổ vươn lên trên từ vai trước
    const headY = isBaby ? 18 : 12;
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sy = (cy - 4) + (headY - (cy - 4)) * t;
      const r = (isBaby ? 6.0 : 6.6) * (1 - t * 0.30);
      fillEllipse4(ctx, cx, sy, r, r * 0.85, p.skinFar, { lightTop: true });
      if (isMale && !isBaby && t > 0.1 && t < 0.9 && i % 3 === 0) {
        px(ctx, cx - 1, sy - 1, 2, 3, p.crest.base);
        px(ctx, cx - 1, sy - 2, 2, 1, p.crest.rim);
      }
    }
    fillEllipse4(ctx, cx, headY, isBaby ? 7.5 : 8.5, isBaby ? 5.5 : 6, p.dorsalFar, { lightTop: true });
    if (isMale && !isBaby) {
      px(ctx, cx - 2, headY - 7, 4, 3, p.crest.base);
      px(ctx, cx - 1, headY - 8, 2, 1, p.crest.rim);
    }

    // 2 vây mái chèo trước (ở xa hơn góc nhìn sau)
    drawPaddleFlipper(ctx, cx - 14, cy + 3, cx - 26, cy + 11, cx - 32 + fFar.x, 62, 7.5, 10, 2.2, p.skinFar);
    drawPaddleFlipper(ctx, cx + 14, cy + 3, cx + 26, cy + 11, cx + 32 - fFar.x, 62, 7.5, 10, 2.2, p.skinFar);

    // 2 vây mái chèo sau chạm chuẩn y = 64 -> footGap = 0
    drawPaddleFlipper(ctx, cx - 13, cy + 6, cx - 24, cy + 15, cx - 28 + fNear.x, 64, 8, 11, 2.5, p.skin, p.crest.mid);
    drawPaddleFlipper(ctx, cx + 13, cy + 6, cx + 24, cy + 15, cx + 28 - fNear.x, 64, 8, 11, 2.5, p.skin, p.crest.mid);

    // Lưng rộng 4 sắc độ (khoảng trống giữa lưng đặt yên)
    fillEllipse4(ctx, cx, cy, isBaby ? 15 : 19, isBaby ? 10 : 12, p.skin, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 13 : 16, isBaby ? 7 : 9, p.dorsal, { lightTop: true });
    px(ctx, cx - 8, cy - 3, 2, 2, p.glow);
    px(ctx, cx + 6, cy - 3, 2, 2, p.glow);
    px(ctx, cx - 6, cy + 3, 2, 2, p.glow);
    px(ctx, cx + 4, cy + 3, 2, 2, p.glow);

    // Sống lưng & đuôi bánh lái chỉ xuống
    if (isMale && !isBaby) {
      px(ctx, cx - 1, cy - 8, 2, 4, p.crest.base);
      px(ctx, cx - 1, cy + 5, 2, 4, p.crest.base);
    }
    drawPaddleFlipper(ctx, cx, cy + 8, cx, cy + 16, cx, 64, 7, 5, 2, p.skin, p.crest.rim);
  }

  function renderPlesiosaurPose(ctx, dir, pose, pal) {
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

    // Tạo mặt nạ silhouette để viền 1px sắc nét không tốn shadowBlur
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
    down:  toAnchor(54, 14),
    up:    toAnchor(54, 12),
    left:  toAnchor(24, 14),
    right: toAnchor(84, 14)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(54, 34),
    up:    toAnchor(54, 37),
    left:  toAnchor(60, 32),
    right: toAnchor(48, 32)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(54, 19),
    up:    toAnchor(54, 9),
    left:  toAnchor(15, 16),
    right: toAnchor(93, 16)
  };

  const PLESIOSAUR_MODEL = {
    id: 'plesiosaur',
    name: 'Rắn Biển Plesiosaurus',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 50,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.36,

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
        strike: frameName === 'attack' ? 0.90 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        neck0: frameName === 'walk_a' ? { dx: 1.0, dy: -1.0 } : (frameName === 'walk_b' ? { dx: -1.0, dy: 1.0 } : { dx: 0, dy: 0 }),
        neck1: frameName === 'walk_a' ? { dx: 1.8, dy: -1.2 } : (frameName === 'walk_b' ? { dx: -1.8, dy: 1.2 } : { dx: 0, dy: 0 }),
        tail0: frameName === 'walk_a' ? { dx: 1.2, dy: -1.2 } : (frameName === 'walk_b' ? { dx: -1.2, dy: 1.2 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 2.0, dy: -2.0 } : (frameName === 'walk_b' ? { dx: -2.0, dy: 2.0 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.0, y: -1.6 } : (frameName === 'walk_b' ? { x: 2.0, y: 1.2 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.0, y: 1.2 } : (frameName === 'walk_b' ? { x: -2.0, y: -1.6 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderPlesiosaurPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && tf.attackPhase) || {};
      const limbs = (tf && tf.limbs) || [];
      const neckSegs = (org.neck && org.neck.segments) || [];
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
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        neck1: neckSegs[1] || neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 },
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderPlesiosaurPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[PLESIOSAUR_MODEL.id] = PLESIOSAUR_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);