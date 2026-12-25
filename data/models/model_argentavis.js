/**
 * Đường dẫn lưu file: data/models/model_argentavis.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #34 (Hệ Bay — Đại Bàng Khổng Lồ Argentavis)
 * Loài: Đại Bàng Argentavis (id: 'argentavis') — Hệ Bay | SizeTier 2 | Tier Medium | Carnivore | Quắp Vuốt & Xé Mỏ
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 108x66 -> 138x84px đúng tầm vóc đại bàng khổng lồ chiến đấu & chở quặng (scale 1.56, HP 340, ATK 30):
 *   đôi cánh lông vũ tầng bản rộng xòe nan lông mút cánh màu nâu núi (#6e5849) đổ bóng 4 sắc độ thể tích,
 *   vòng bờm cổ lông xù hoàng kim (#f5d293), đầu đại bàng mỏ quặp sắc bén, đuôi quạt bản rộng viền vàng
 *   và cặp vuốt đại bàng vàng lớn quắp mồi; 0% khối hộp chữ nhật thô.
 * - Cánh xa & vuốt xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D; cặp vuốt đại bàng chạm chuẩn đáy khung
 *   (maxY = 64 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Quắp Vuốt & Xé Mỏ 3 pha (Anticipation dang cánh co vuốt -> Strike chìa mạnh cặp vuốt kèm vệt sáng & há mỏ -> Recoil),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Đại Bàng Con dễ thương (isBaby: thân lông tơ tròn bầu, mắt to 2 đốm sáng, má hồng, cánh nhỏ xinh),
 *   dị hình Đực/Cái (Đực bờm cổ hoàng kim dày oai vệ; Cái dáng gọn thanh viền đuôi sắc nét),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO rơi nằm nghiêng bệt cánh rũ.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 108;
  const CELL_H = 66;
  const DISPLAY_W = 138;
  const DISPLAY_H = 84;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 110, g: 88, b: 73 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 110, g: 88, b: 73 };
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
      rim: mixHex(baseHex, '#fff4de', rimMix != null ? rimMix : 0.28),
      base: baseHex,
      mid: shadeHex(baseHex, midFactor != null ? midFactor : 0.78),
      deep: shadeHex(baseHex, deepFactor != null ? deepFactor : 0.55)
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
    const baseHex = src.body || src.primary || src.color || '#6e5849';
    const accentHex = src.accent || src.secondary || '#f5d293';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let plumBase = baseHex;
    let dorsalBase = shadeHex(baseHex, 0.72);
    let bellyBase = src.belly || '#d8c3a5';
    let goldBase = accentHex;
    let talonBase = '#e8b648';
    let slashGleam = '#ffffff';

    if (elemType === 'fire') {
      plumBase = mixHex(baseHex, '#a6331b', 0.50);
      dorsalBase = mixHex(dorsalBase, '#5e140a', 0.55);
      bellyBase = '#ffd9b0';
      goldBase = '#ffb247';
      talonBase = '#ff7b3b';
      slashGleam = '#ffe6a3';
    } else if (elemType === 'ice') {
      plumBase = mixHex(baseHex, '#548ab8', 0.58);
      dorsalBase = mixHex(dorsalBase, '#274d73', 0.55);
      bellyBase = '#eefaff';
      goldBase = '#a8f4ff';
      talonBase = '#7ed9ff';
      slashGleam = '#e0fdff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      plumBase = mixHex(baseHex, '#4d4d9e', 0.52);
      dorsalBase = mixHex(dorsalBase, '#242361', 0.55);
      bellyBase = '#edf0ff';
      goldBase = '#fff26b';
      talonBase = '#ffe047';
      slashGleam = '#ffffc7';
    } else if (elemType === 'poison') {
      plumBase = mixHex(baseHex, '#3a7a4d', 0.52);
      dorsalBase = mixHex(dorsalBase, '#1b4729', 0.55);
      bellyBase = '#def7d9';
      goldBase = '#b7f56b';
      talonBase = '#8ee65c';
      slashGleam = '#e5ffbd';
    }

    const plum = make4Tones(plumBase, 0.28, 0.78, 0.55);
    const dorsal = make4Tones(dorsalBase, 0.22, 0.76, 0.52);
    const belly = make4Tones(bellyBase, 0.32, 0.84, 0.66);
    const gold = make4Tones(goldBase, 0.38, 0.78, 0.56);
    const talon = make4Tones(talonBase, 0.34, 0.78, 0.56);

    return {
      plum,
      plumFar: darken4Tones(plum, 0.79),
      dorsal,
      dorsalFar: darken4Tones(dorsal, 0.79),
      belly,
      bellyFar: darken4Tones(belly, 0.79),
      gold,
      goldFar: darken4Tones(gold, 0.79),
      talon,
      talonFar: darken4Tones(talon, 0.79),
      slashGleam,
      claw: '#1f1816',
      mouthIn: '#6e1c2a',
      eyeIris: '#ffae2b',
      eyeDark: '#161110',
      cheek: '#ff8da1',
      outline: src.outline || '#19110d',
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
        const shade = o.lightTop ? (ny * 0.78 + Math.abs(nx) * 0.25) : (ny * 0.70 + nx * 0.35);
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

  function drawOrganicLimb(ctx, x0, y0, x1, y1, w0, w1, tones) {
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = Math.max(1.1, (w0 * (1 - t) + w1 * t) * 0.5);
      fillEllipse4(ctx, x, y, r, r, tones, { lightTop: true });
    }
  }

  // Vẽ cánh lông vũ đại bàng tầng bản rộng có 5 nan lông mút cánh xòe quạt
  function drawFeatheredWing(ctx, sx, sy, mx, my, tx, ty, bx, by, plumTones, dorsalTones, goldTones, isMale) {
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      // Bờ trước cong lực lưỡng
      const lx = mt * mt * sx + 2 * mt * t * mx + t * t * tx;
      const ly = mt * mt * sy + 2 * mt * t * my + t * t * ty;
      // Bờ sau lông vũ
      const rx = bx + (tx - bx) * Math.pow(t, 0.85);
      const ry = by + (ty - by) * Math.pow(t, 0.92) + Math.sin(t * Math.PI) * 4;

      const segs = 9;
      for (let j = 0; j <= segs; j++) {
        const s = j / segs;
        const fx = lx + (rx - lx) * s;
        const fy = ly + (ry - ly) * s;
        let col = plumTones.base;
        if (s < 0.22) col = plumTones.rim;
        else if (s > 0.78) col = dorsalTones.deep;
        else if (s > 0.45) col = dorsalTones.base;
        px(ctx, fx - 1, fy - 1, 2, 2, col);
      }
      // Điểm nhấn viền lông tầng thứ cấp
      if (i % 4 === 0 && t > 0.15 && t < 0.85) {
        const midX = (lx + rx) * 0.5;
        const midY = (ly + ry) * 0.5;
        px(ctx, midX, midY, 2, 1, isMale ? goldTones.base : plumTones.rim);
      }
    }
    // 4 nan lông mút cánh xòe sắc nét
    for (let k = 0; k < 4; k++) {
      const ang = (k - 1.5) * 0.26;
      const dx = (tx - mx) * 0.34;
      const dy = (ty - my) * 0.34;
      const ftx = tx + dx * Math.cos(ang) - dy * Math.sin(ang);
      const fty = ty + dx * Math.sin(ang) + dy * Math.cos(ang);
      drawOrganicLimb(ctx, tx - dx * 0.2, ty - dy * 0.2, ftx, fty, 2.8, 1.4, k === 0 || k === 3 ? goldTones : dorsalTones);
    }
  }

  // Vẽ vuốt đại bàng quắp mồi (chạm chuẩn y = footY)
  function drawEagleTalon(ctx, hipX, hipY, footX, footY, isBaby, strikeOpen, talonTones, plumTones, clawCol, slashCol) {
    fillEllipse4(ctx, hipX, hipY + 2, isBaby ? 4.5 : 5.5, isBaby ? 4.5 : 5.5, plumTones);
    drawOrganicLimb(ctx, hipX, hipY + 4, footX, footY - 3, isBaby ? 3.4 : 4.2, isBaby ? 2.4 : 3.0, talonTones);
    // 3 ngón vuốt cong quắp sắc bén
    px(ctx, footX - 4, footY - 3, 7, 2, talonTones.base);
    px(ctx, footX - 3, footY - 3, 4, 1, talonTones.rim);
    px(ctx, footX - 5, footY - 2, 2, 2, clawCol); // Vuốt sau
    px(ctx, footX + 1, footY - 1, 2, 2, clawCol); // Vuốt giữa chạm đáy
    px(ctx, footX + 3, footY - 2, 2, 3, clawCol); // Vuốt trước chạm đáy
    if (strikeOpen && slashCol) {
      px(ctx, clamp(footX + 6, 1, CELL_W - 4), footY - 3, 2, 1, slashCol);
      px(ctx, clamp(footX + 7, 1, CELL_W - 4), footY - 1, 2, 1, slashCol);
    }
  }

  // Vẽ đầu đại bàng + mỏ quặp + mắt (Side view)
  function drawEagleHeadSide(ctx, hx, hy, isBaby, isBlink, isAtk, strikeOpen, p) {
    // Đầu lông nâu đồng + chỏm sáng
    fillEllipse4(ctx, hx, hy, isBaby ? 6.5 : 7.0, isBaby ? 5.2 : 5.4, p.plum);
    fillEllipse4(ctx, hx - 1, hy - 2, isBaby ? 5.0 : 5.6, 2.5, p.dorsal);
    // Chóp lông mày đại bàng oai vệ
    if (!isBaby) px(ctx, hx - 1, hy - 3, 5, 1, p.gold.rim);

    // Mỏ đại bàng quặp sắc bén
    const bLen = isBaby ? 6 : 9;
    const jawDrop = strikeOpen ? (isBaby ? 2 : 4) : 0;
    for (let i = 0; i <= bLen; i++) {
      const t = i / bLen;
      const topY = hy - 2 + t * t * 3.5;
      const botY = hy + 1.5 + (t > 0.65 ? (t - 0.65) * 9 : 0);
      px(ctx, hx + 4 + i, topY, 1, Math.max(1, botY - topY), t > 0.72 ? p.gold.deep : p.gold.base);
      px(ctx, hx + 4 + i, topY, 1, 1, p.gold.rim);
    }
    if (strikeOpen) {
      px(ctx, hx + 4, hy + 1, bLen - 3, jawDrop, p.mouthIn);
    }
    px(ctx, hx + 4, hy + 2 + jawDrop * 0.7, bLen - 3, 2, p.gold.mid);

    // Mắt
    const ex = hx + 1;
    const ey = hy - 1;
    if (isBlink) {
      px(ctx, ex - 1, ey, isBaby ? 4 : 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, ex - 1, ey - 1, 4, 4, p.eyeDark);
      px(ctx, ex - 1, ey - 1, 2, 2, '#ffffff');
      px(ctx, ex + 2, ey + 2, 1, 1, '#fff3d6');
      px(ctx, ex - 2, ey + 3, 2, 1, p.cheek);
    } else {
      px(ctx, ex, ey, 3, 3, p.eyeDark);
      px(ctx, ex, ey + 1, 2, 1, p.eyeIris);
      px(ctx, ex + 1, ey + 1, 1, 1, p.eyeDark);
      px(ctx, ex, ey, 1, 1, '#ffffff');
      if (isAtk) px(ctx, ex - 1, ey - 1, 4, 1, p.dorsal.deep);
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
    const gX = clamp((pose.glanceX || 0) * 1.2, -2, 2);
    const gY = clamp((pose.glanceY || 0) * 1.0, -2, 2);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const tailShiftY = clamp(pose.tailShiftY || 0, -3, 3);
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Rơi nằm nghiêng bệt cánh rũ, mắt nhắm > ---
    if (isKO) {
      // Đuôi quạt xòe trái
      fillEllipse4(ctx, 18, 50, 10, 5, p.dorsal);
      px(ctx, 9, 49, 4, 4, p.gold.mid);
      // Cánh xa gập sau
      drawFeatheredWing(ctx, 42, 46, 32, 38, 16, 46, 30, 52, p.plumFar, p.dorsalFar, p.goldFar, isMale);
      // Thân nằm bệt
      fillEllipse4(ctx, 46, 51, isBaby ? 13 : 17, isBaby ? 8 : 9, p.plum);
      fillEllipseFlat(ctx, 48, 54, isBaby ? 10 : 13, 4, p.belly.base);
      // Bờm cổ hoàng kim
      fillEllipse4(ctx, 60, 50, 7, 6, p.gold);
      // Cánh gần rũ chạm đáy y = 64
      drawFeatheredWing(ctx, 44, 50, 32, 54, 18, 63, 38, 60, p.plum, p.dorsal, p.gold, isMale);
      // Vuốt duỗi chạm đáy y = 64
      drawEagleTalon(ctx, 50, 54, 62, 64, isBaby, false, p.talon, p.plum, p.claw, null);
      // Đầu rũ nhắm mắt >
      drawEagleHeadSide(ctx, 70, 51, isBaby, true, false, false, p);
      return;
    }

    const bodyCX = isBaby ? 49 : 48;
    const bodyCY = (isBaby ? 40 : 37) + breathY;
    const bodyRX = isBaby ? 12 : 16;
    const bodyRY = isBaby ? 8 : 10;

    // 1. Cánh phía XA (21% darker, lệch +5px ngang, vỗ vươn cao phía sau)
    const farLift = -19 + wingP * 14 - ant * 6 + str * 8;
    const farTipX = clamp(bodyCX - (isBaby ? 15 : 26) + 5 + str * 6, 8, 50);
    const farTipY = clamp(bodyCY + farLift - 8, 5, 44);
    drawFeatheredWing(
      ctx,
      bodyCX + 6, bodyCY - 2,
      bodyCX + 4, clamp(bodyCY + farLift * 0.6, 8, 42),
      farTipX, farTipY,
      bodyCX - 6, bodyCY + 3,
      p.plumFar, p.dorsalFar, p.goldFar, isMale
    );

    // 2. Vuốt đại bàng phía XA (21% darker, lệch +5px ngang)
    const talonLunge = isAtk ? (str * 12 - ant * 4) : 0;
    drawEagleTalon(
      ctx,
      bodyCX + 3 + 5, bodyCY + 7,
      clamp(bodyCX + 9 + talonLunge, 46, 82),
      clamp(63 - ant * 5 - str * 3, 52, 63),
      isBaby, false, p.talonFar, p.plumFar, p.claw, null
    );

    // 3. Đuôi quạt bản rộng viền vàng (trái)
    const tailX = bodyCX - bodyRX - 6;
    const tailY = bodyCY + 3 + tailShiftY;
    fillEllipse4(ctx, tailX, tailY, isBaby ? 8 : 12, isBaby ? 4.5 : 6, p.dorsal);
    px(ctx, tailX - (isBaby ? 8 : 12), tailY - 2, 4, 5, p.gold.base);
    px(ctx, tailX - (isBaby ? 8 : 12), tailY - 2, 2, 4, p.gold.rim);

    // 4. Thân cơ bắp 4 sắc độ + ức kem sáng
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.plum);
    fillEllipse4(ctx, bodyCX - 1, bodyCY - 3, bodyRX * 0.85, bodyRY * 0.52, p.dorsal);
    fillEllipse4(ctx, bodyCX + 3, bodyCY + 3, bodyRX * 0.72, bodyRY * 0.56, p.belly, { lightTop: true });

    // 5. Vuốt đại bàng phía GẦN (chạm chuẩn y = 64 = CELL_H - 2 -> footGap = 0 trên idle_a)
    drawEagleTalon(
      ctx,
      bodyCX + 1, bodyCY + 7,
      clamp(bodyCX + 4 + talonLunge, 42, 78),
      clamp(64 - ant * 6 - str * 4, 52, 64),
      isBaby, strikeOpen, p.talon, p.plum, p.claw, p.slashGleam
    );

    // 6. Vòng bờm cổ lông xù hoàng kim (Đực dày oai vệ, Cái gọn thanh) & Đầu đại bàng
    const lungeX = -ant * 4 + str * 8 - rec * 3 + gX;
    const lungeY = -ant * 3 + str * 4 + rec * 2 + gY;
    const ruffX = bodyCX + (isBaby ? 9 : 13) + lungeX * 0.4;
    const ruffY = bodyCY - (isBaby ? 4 : 5) + lungeY * 0.4;
    const ruffR = isBaby ? 6.5 : (isMale ? 9.5 : 7.5);
    fillEllipse4(ctx, ruffX, ruffY, ruffR, ruffR * 0.85, p.gold);
    // Răng cưa lông bờm cổ
    if (isMale && !isBaby) {
      px(ctx, ruffX - 6, ruffY - 7, 3, 2, p.gold.rim);
      px(ctx, ruffX - 2, ruffY - 9, 4, 2, p.gold.rim);
      px(ctx, ruffX + 3, ruffY - 7, 3, 2, p.gold.base);
    }

    const headX = clamp(ruffX + (isBaby ? 5 : 8) + lungeX * 0.6, 58, 82);
    const headY = clamp(ruffY - (isBaby ? 5 : 7) + lungeY * 0.6, 13, 35);
    drawEagleHeadSide(ctx, headX, headY, isBaby, isBlink, isAtk, strikeOpen, p);

    // 7. Cánh lông vũ phía GẦN (vỗ toàn biên độ)
    const nearTipX = clamp(bodyCX - (isBaby ? 20 : 34) + str * 10, 6, 46);
    const nearTipY = clamp(56 + wingP * 12 - (wingP < 0 ? 22 : 0) - ant * 12, 12, 62);
    const nearMidX = bodyCX - (isBaby ? 8 : 13) + str * 4;
    const nearMidY = clamp(bodyCY + 8 + wingP * 7 - (wingP < 0 ? 14 : 0), 16, 52);
    drawFeatheredWing(
      ctx,
      bodyCX + 2, bodyCY,
      nearMidX, nearMidY,
      nearTipX, nearTipY,
      bodyCX - 10, bodyCY + 6,
      p.plum, p.dorsal, p.gold, isMale
    );
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — sải cánh rộng đối xứng, bờm cổ & đầu đè mũi yên)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const cx = 54;
    const cy = (isBaby ? 38 : 35) + breathY;

    if (isKO) {
      drawFeatheredWing(ctx, cx - 10, cy + 8, cx - 28, cy + 14, cx - 42, 63, cx - 12, cy + 20, p.plum, p.dorsal, p.gold, isMale);
      drawFeatheredWing(ctx, cx + 10, cy + 8, cx + 28, cy + 14, cx + 42, 63, cx + 12, cy + 20, p.plum, p.dorsal, p.gold, isMale);
      fillEllipse4(ctx, cx, cy + 10, 13, 9, p.plum, { lightTop: true });
      fillEllipse4(ctx, cx, cy + 12, 9, 5, p.gold, { lightTop: true });
      px(ctx, cx - 5, cy + 12, 3, 1, p.eyeDark);
      px(ctx, cx + 2, cy + 12, 3, 1, p.eyeDark);
      return;
    }

    // 2 vuốt đại bàng chạm chuẩn đáy y = 64 -> footGap = 0
    drawEagleTalon(ctx, cx - 7, cy + 8, cx - 9, 64, isBaby, isAtk && str > 0.16, p.talon, p.plum, p.claw, null);
    drawEagleTalon(ctx, cx + 7, cy + 8, cx + 9, 64, isBaby, isAtk && str > 0.16, p.talon, p.plum, p.claw, null);

    // Đôi cánh lông vũ bản rộng đối xứng
    const span = isBaby ? 34 : 47;
    const tipY = clamp(cy - 8 + wingP * 18, 6, 56);
    const midY = clamp(cy - 6 + wingP * 10, 10, 48);
    drawFeatheredWing(ctx, cx - 8, cy - 1, cx - span * 0.5, midY, cx - span, tipY, cx - 8, cy + 9, p.plum, p.dorsal, p.gold, isMale);
    drawFeatheredWing(ctx, cx + 8, cy - 1, cx + span * 0.5, midY, cx + span, tipY, cx + 8, cy + 9, p.plum, p.dorsal, p.gold, isMale);

    // Thân & ức kem sáng
    fillEllipse4(ctx, cx, cy, isBaby ? 11 : 13, isBaby ? 9 : 11, p.plum, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 2, isBaby ? 8 : 9.5, isBaby ? 6.5 : 8, p.belly, { lightTop: true });

    // Bờm cổ hoàng kim xù rộng
    const ruffR = isBaby ? 8 : (isMale ? 11.5 : 9.5);
    fillEllipse4(ctx, cx, cy - 6, ruffR, isBaby ? 6 : 7, p.gold, { lightTop: true });

    // Đầu đại bàng nhìn thẳng
    const headY = (isBaby ? 22 : 18) + (isAtk ? str * 4 : 0);
    fillEllipse4(ctx, cx, headY, isBaby ? 7.5 : 8, isBaby ? 6 : 6, p.plum, { lightTop: true });
    if (isBlink) {
      px(ctx, cx - 5, headY - 1, 3, 1, p.eyeDark);
      px(ctx, cx + 2, headY - 1, 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, cx - 6, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx - 6, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx - 3, headY + 1, 1, 1, '#fff3d6');
      px(ctx, cx + 2, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx + 2, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx + 5, headY + 1, 1, 1, '#fff3d6');
      px(ctx, cx - 7, headY + 2, 2, 1, p.cheek);
      px(ctx, cx + 5, headY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, cx - 5, headY - 1, 3, 3, p.eyeDark);
      px(ctx, cx - 4, headY, 1, 1, p.eyeIris);
      px(ctx, cx - 5, headY - 1, 1, 1, '#ffffff');
      px(ctx, cx + 2, headY - 1, 3, 3, p.eyeDark);
      px(ctx, cx + 3, headY, 1, 1, p.eyeIris);
      px(ctx, cx + 2, headY - 1, 1, 1, '#ffffff');
    }

    // Mỏ đại bàng quặp sắc nhọn chính diện
    px(ctx, cx - 3, headY + 1, 6, 4, p.gold.base);
    px(ctx, cx - 2, headY + 1, 4, 7, p.gold.base);
    px(ctx, cx - 1, headY + 1, 2, 8, p.gold.rim);
  }

  // =========================================================================
  // 3. BACK VIEW (UP — giữa lưng trống đặt yên, đuôi quạt viền vàng)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const cx = 54;
    const cy = (isBaby ? 38 : 35) + breathY;

    if (isKO) {
      drawFeatheredWing(ctx, cx - 10, cy + 8, cx - 28, cy + 14, cx - 42, 63, cx - 12, cy + 20, p.plumFar, p.dorsalFar, p.goldFar, isMale);
      drawFeatheredWing(ctx, cx + 10, cy + 8, cx + 28, cy + 14, cx + 42, 63, cx + 12, cy + 20, p.plumFar, p.dorsalFar, p.goldFar, isMale);
      fillEllipse4(ctx, cx, cy + 10, 13, 9, p.dorsal, { lightTop: true });
      return;
    }

    // Đầu & bờm cổ phía trước (trên)
    const headY = isBaby ? 20 : 16;
    fillEllipse4(ctx, cx, headY, isBaby ? 7 : 7.5, 5.5, p.dorsalFar, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 8, isBaby ? 7.5 : (isMale ? 11 : 9), 6, p.gold, { lightTop: true });

    // 2 vuốt đại bàng chạm chuẩn đáy y = 64 -> footGap = 0
    drawEagleTalon(ctx, cx - 7, cy + 8, cx - 9, 64, isBaby, false, p.talon, p.plum, p.claw, null);
    drawEagleTalon(ctx, cx + 7, cy + 8, cx + 9, 64, isBaby, false, p.talon, p.plum, p.claw, null);

    // Đôi cánh sải rộng nhìn từ phía sau
    const span = isBaby ? 34 : 47;
    const tipY = clamp(cy - 8 + wingP * 18, 6, 56);
    const midY = clamp(cy - 6 + wingP * 10, 10, 48);
    drawFeatheredWing(ctx, cx - 8, cy - 1, cx - span * 0.5, midY, cx - span, tipY, cx - 8, cy + 9, p.plum, p.dorsal, p.gold, isMale);
    drawFeatheredWing(ctx, cx + 8, cy - 1, cx + span * 0.5, midY, cx + span, tipY, cx + 8, cy + 9, p.plum, p.dorsal, p.gold, isMale);

    // Lưng rộng 4 sắc độ đặt yên
    fillEllipse4(ctx, cx, cy, isBaby ? 11 : 13, isBaby ? 9 : 11, p.plum, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 8.5 : 10, isBaby ? 6 : 7.5, p.dorsal, { lightTop: true });

    // Đuôi quạt bản rộng viền vàng phía sau
    fillEllipse4(ctx, cx, cy + 12, isBaby ? 9 : 12, isBaby ? 5 : 6, p.dorsal, { lightTop: true });
    px(ctx, cx - (isBaby ? 7 : 10), cy + 15, isBaby ? 14 : 20, 3, p.gold.base);
    px(ctx, cx - (isBaby ? 5 : 8), cy + 17, isBaby ? 10 : 16, 1, p.gold.rim);
  }

  function renderArgentavisPose(ctx, dir, pose, pal) {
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
    down:  toAnchor(54, 18),
    up:    toAnchor(54, 16),
    left:  toAnchor(39, 25),
    right: toAnchor(69, 25)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(54, 31),
    up:    toAnchor(54, 33),
    left:  toAnchor(60, 31),
    right: toAnchor(48, 31)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(54, 26),
    up:    toAnchor(54, 13),
    left:  toAnchor(25, 27),
    right: toAnchor(83, 27)
  };

  const ARGENTAVIS_MODEL = {
    id: 'argentavis',
    name: 'Đại Bàng Argentavis',
    habitat: 'air',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 48,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dir, frameName, pal, shading, extra) {
      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: frameName === 'idle_b',
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        wingPhase: frameName === 'walk_a' ? -0.9 : (frameName === 'walk_b' ? 0.85 : 0),
        tailShiftY: frameName === 'walk_a' ? 1.2 : (frameName === 'walk_b' ? -1.2 : 0),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderArgentavisPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || org.tailSegments || [];
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };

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
        wingPhase: rawWing,
        tailShiftY: t0.dy * 1.4,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderArgentavisPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[ARGENTAVIS_MODEL.id] = ARGENTAVIS_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);