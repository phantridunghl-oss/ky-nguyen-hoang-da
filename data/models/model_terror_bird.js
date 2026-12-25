/**
 * Đường dẫn lưu file: data/models/model_terror_bird.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #32 (Hệ Bay / Lượn — Chim Khủng Bố Terror Bird)
 * Loài: Chim Khủng Bố (id: 'terror_bird') — Hệ Bay/Lượn | SizeTier 1 | Tier Small | Carnivore | Bổ Mỏ Rìu
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 78x58 -> 86x64px đúng tầm vóc sát thủ mỏ rìu chạy nước rút (scale 1.15, HP 180, ATK 20):
 *   mỏ rìu quặp khổng lồ màu vàng ngà (#f7d894) có sống sáng sắc lẹm, chùm mào lông đầu vút ngược,
 *   thân phủ lông nâu đồng (#8f5e3b) đổ bóng 4 sắc độ thể tích phân mảng ức kem sáng (#e2c6a0),
 *   đôi cánh lông vỗ giữ thăng bằng, chùm lông đuôi rẽ quạt và đôi chân đà điểu cơ bắp 3 vuốt cong sắc bén;
 *   0% khối hộp chữ nhật thô.
 * - Chân xa & cánh xa tối hơn 21% (0.79x) và lệch pha 5px tạo chiều sâu 2.5D, bàn chân chạm chuẩn đáy khung
 *   (maxY = 56 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Bổ Mỏ Rìu 3 pha (Anticipation thu cổ xòe cánh -> Strike bổ mỏ rìu kèm vệt sáng chém -> Recoil),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Chim Non dễ thương (isBaby: thân tròn bông xù, mắt to 2 đốm sáng, má hồng, mỏ ngắn xinh),
 *   dị hình Đực/Cái (Đực mào đầu & đuôi vàng ngà vút dài rực rỡ; Cái mào gọn thanh thoát),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO nằm nghiêng duỗi chân.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 78;
  const CELL_H = 58;
  const DISPLAY_W = 86;
  const DISPLAY_H = 64;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 143, g: 94, b: 59 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 143, g: 94, b: 59 };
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
      rim: mixHex(baseHex, '#fff4dc', rimMix != null ? rimMix : 0.28),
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
    const baseHex = src.body || src.primary || src.color || '#8f5e3b';
    const accentHex = src.accent || src.secondary || '#f7d894';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let plumBase = baseHex;
    let dorsalBase = shadeHex(baseHex, 0.72);
    let bellyBase = src.belly || '#e2c6a0';
    let beakBase = accentHex;
    let crestBase = mixHex(accentHex, '#e89a4a', 0.35);
    let slashGleam = '#ffffff';

    if (elemType === 'fire') {
      plumBase = mixHex(baseHex, '#b53a1e', 0.48);
      dorsalBase = mixHex(dorsalBase, '#6e190b', 0.55);
      bellyBase = '#ffdcb0';
      beakBase = '#ffb84d';
      crestBase = '#ff6b2b';
      slashGleam = '#ffe4a8';
    } else if (elemType === 'ice') {
      plumBase = mixHex(baseHex, '#4f88b5', 0.52);
      dorsalBase = mixHex(dorsalBase, '#265078', 0.55);
      bellyBase = '#edf9ff';
      beakBase = '#9ef2ff';
      crestBase = '#6cd9ff';
      slashGleam = '#e0fdff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      plumBase = mixHex(baseHex, '#4d509e', 0.48);
      dorsalBase = mixHex(dorsalBase, '#262961', 0.55);
      bellyBase = '#eef2ff';
      beakBase = '#fff06b';
      crestBase = '#ffe047';
      slashGleam = '#ffffc2';
    } else if (elemType === 'poison') {
      plumBase = mixHex(baseHex, '#3f7d4d', 0.48);
      dorsalBase = mixHex(dorsalBase, '#1e4a2b', 0.55);
      bellyBase = '#dff7d9';
      beakBase = '#b7f56b';
      crestBase = '#7ee85a';
      slashGleam = '#e4ffb8';
    }

    const plum = make4Tones(plumBase, 0.28, 0.78, 0.55);
    const dorsal = make4Tones(dorsalBase, 0.20, 0.76, 0.52);
    const belly = make4Tones(bellyBase, 0.32, 0.84, 0.66);
    const beak = make4Tones(beakBase, 0.40, 0.78, 0.56);
    const crest = make4Tones(crestBase, 0.34, 0.78, 0.56);
    const leg = make4Tones('#c79a52', 0.28, 0.78, 0.56);

    return {
      plum,
      plumFar: darken4Tones(plum, 0.79),
      dorsal,
      dorsalFar: darken4Tones(dorsal, 0.79),
      belly,
      bellyFar: darken4Tones(belly, 0.79),
      beak,
      beakFar: darken4Tones(beak, 0.79),
      crest,
      crestFar: darken4Tones(crest, 0.79),
      leg,
      legFar: darken4Tones(leg, 0.79),
      slashGleam,
      claw: '#241c1b',
      mouthIn: '#731e2c',
      eyeIris: '#ffae2b',
      eyeDark: '#161110',
      cheek: '#ff8da1',
      outline: src.outline || '#1b110c',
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

  // Vẽ đoạn ống hữu cơ (cổ / chân / cánh) bằng nội suy điểm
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

  // Vẽ chân đà điểu 3 vuốt cong (chạm chuẩn y = footY)
  function drawBirdLegSide(ctx, hipX, hipY, strideX, footY, isBaby, legTones, plumTones, clawCol) {
    const kneeX = hipX - (isBaby ? 2 : 3) + strideX * 0.55;
    const kneeY = hipY + (isBaby ? 7 : 10);
    const ankleX = hipX - (isBaby ? 3 : 4) + strideX * 0.85;
    const ankleY = footY - 3;
    const toeBaseX = hipX + (isBaby ? 1 : 2) + strideX;

    // Đùi lông cơ bắp
    fillEllipse4(ctx, hipX, hipY + 2, isBaby ? 4.5 : 5.5, isBaby ? 5 : 6.5, plumTones);
    // Ống chân mảnh khỏe
    drawOrganicLimb(ctx, hipX, hipY + 5, kneeX, kneeY, isBaby ? 3.2 : 3.8, isBaby ? 2.4 : 2.8, legTones);
    drawOrganicLimb(ctx, kneeX, kneeY, ankleX, ankleY, isBaby ? 2.4 : 2.8, isBaby ? 2.2 : 2.6, legTones);
    // Bàn chân 3 ngón & vuốt cong chạm đúng footY
    px(ctx, ankleX - 2, footY - 2, 3, 2, legTones.mid);
    px(ctx, ankleX - 3, footY - 1, 2, 1, clawCol); // Vuốt sau
    px(ctx, ankleX, footY - 2, toeBaseX - ankleX + 4, 2, legTones.base);
    px(ctx, ankleX + 1, footY - 2, 3, 1, legTones.rim);
    px(ctx, toeBaseX + 3, footY - 1, 2, 2, clawCol); // Vuốt trước sắc bén chạm đáy
    px(ctx, toeBaseX + 1, footY - 1, 2, 2, clawCol); // Vuốt giữa chạm đáy
  }

  // Vẽ mỏ rìu quặp khổng lồ (Side view)
  function drawAxeBeakSide(ctx, bx, by, isBaby, strikeOpen, p) {
    const bLen = isBaby ? 8 : 14;
    const bH = isBaby ? 5 : 8;
    // Hàm trên cong hình lưỡi rìu
    for (let i = 0; i <= bLen; i++) {
      const t = i / bLen;
      const topY = by - bH * 0.48 + t * t * (isBaby ? 2.5 : 4.2);
      const botY = by + (isBaby ? 1.5 : 2.8) + (t > 0.72 ? (t - 0.72) * (isBaby ? 6 : 11) : 0);
      const col = t < 0.25 ? p.beak.mid : (t > 0.78 ? p.beak.deep : p.beak.base);
      px(ctx, bx + i, topY, 1, Math.max(1, botY - topY), col);
      px(ctx, bx + i, topY, 1, 1, p.beak.rim); // Sống mỏ sáng bóng
    }
    // Hàm dưới (há rộng khi bổ mỏ)
    const jawDrop = strikeOpen ? (isBaby ? 3 : 5) : 0;
    if (strikeOpen) {
      px(ctx, bx, by + 2, bLen - 3, jawDrop, p.mouthIn);
    }
    for (let i = 0; i <= bLen - 3; i++) {
      const t = i / Math.max(1, bLen - 3);
      const jy = by + 2.5 + jawDrop * (0.4 + 0.6 * t);
      px(ctx, bx + i, jy, 1, isBaby ? 1.5 : 2, t > 0.6 ? p.beak.deep : p.beak.mid);
    }
    // Lỗ mũi trên sống mỏ
    px(ctx, bx + 2, by - 1, 2, 1, p.beak.deep);
    if (strikeOpen) {
      // Vệt sáng chém của mỏ rìu
      px(ctx, clamp(bx + bLen + 2, 1, CELL_W - 4), by - 2, 2, 1, p.slashGleam);
      px(ctx, clamp(bx + bLen + 3, 1, CELL_W - 4), by + 1, 2, 2, p.slashGleam);
      px(ctx, clamp(bx + bLen + 1, 1, CELL_W - 4), by + 5, 2, 1, p.beak.rim);
    }
  }

  // Vẽ mắt Chim Khủng Bố
  function drawSideEye(ctx, ex, ey, isBaby, isBlink, isAtk, p) {
    if (isBlink) {
      px(ctx, ex - 1, ey, isBaby ? 4 : 3, 1, p.eyeDark);
      return;
    }
    if (isBaby) {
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
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Nằm nghiêng duỗi chân, cổ rũ, mắt nhắm > ---
    if (isKO) {
      // Lông đuôi xòe trái
      fillEllipse4(ctx, 14, 44, 7, 4, p.plumFar);
      px(ctx, 8, 43, 5, 2, p.crest.mid);
      // Chân xa & chân gần duỗi sang phải chạm y = 56
      drawOrganicLimb(ctx, 32, 47, 48, 53, 4, 2.5, p.legFar);
      px(ctx, 48, 52, 4, 3, p.claw);
      // Thân nằm nghiêng
      fillEllipse4(ctx, 30, 44, isBaby ? 11 : 14, isBaby ? 7 : 8, p.plum);
      fillEllipseFlat(ctx, 32, 47, isBaby ? 8 : 11, 4, p.belly.base);
      fillEllipse4(ctx, 29, 43, isBaby ? 6 : 8, 4, p.dorsal);
      // Chân gần duỗi chạm đáy khung y = 56
      drawOrganicLimb(ctx, 30, 48, 44, 55, 4.5, 2.5, p.leg);
      px(ctx, 44, 54, 4, 3, p.claw);
      // Cổ & đầu rũ phải
      drawOrganicLimb(ctx, 41, 43, 52, 45, 5, 4, p.plum);
      fillEllipse4(ctx, 56, 45, 6, 4.5, p.plum);
      drawAxeBeakSide(ctx, 60, 46, isBaby, false, p);
      px(ctx, 55, 43, 2, 1, p.eyeDark);
      px(ctx, 57, 44, 1, 1, p.eyeDark);
      px(ctx, 55, 45, 2, 1, p.eyeDark);
      return;
    }

    const bodyCX = isBaby ? 34 : 33;
    const bodyCY = (isBaby ? 35 : 32) + breathY;
    const bodyRX = isBaby ? 10 : 13;
    const bodyRY = isBaby ? 8 : 9;

    // 1. Cánh phía XA (21% darker, lệch +5px ngang, vỗ khi chạy/đánh)
    const wingLift = isAtk ? (ant * 5 + str * 6) : Math.abs(fNear.x) * 0.9;
    fillEllipse4(ctx, bodyCX + 5, bodyCY - 2 - wingLift * 0.5, isBaby ? 6 : 8, isBaby ? 3.5 : 4.5, p.plumFar);
    px(ctx, bodyCX + 1, bodyCY - 3 - wingLift * 0.5, 4, 2, p.crestFar.base);

    // 2. Chân phía XA (21% darker, lệch +5px ngang)
    const farFootY = clamp(55 + fFar.y * 0.8, 50, 56);
    drawBirdLegSide(ctx, bodyCX + 4, bodyCY + 5, clamp(fFar.x * 2.2, -7, 7), farFootY, isBaby, p.legFar, p.plumFar, p.claw);

    // 3. Chùm lông đuôi rẽ quạt (trái)
    const tailX = bodyCX - bodyRX - 2 + t0.dx * 0.6;
    const tailY = bodyCY - 2 + t0.dy * 0.6;
    fillEllipse4(ctx, tailX - 2, tailY - 1, isBaby ? 5 : 7, isBaby ? 3.5 : 4.5, p.plum);
    if (isMale && !isBaby) {
      // Con Đực chùm lông đuôi vàng ngà vút dài rực rỡ
      px(ctx, tailX - 10, tailY - 4, 8, 2, p.crest.base);
      px(ctx, tailX - 11, tailY - 5, 6, 1, p.crest.rim);
      px(ctx, tailX - 9, tailY - 1, 7, 2, p.crest.mid);
      px(ctx, tailX - 7, tailY + 2, 6, 1, p.dorsal.mid);
    } else {
      px(ctx, tailX - 7, tailY - 2, 5, 2, p.crest.mid);
      px(ctx, tailX - 6, tailY + 1, 4, 1, p.dorsal.mid);
    }

    // 4. Thân lông nâu đồng 4 sắc độ + ức kem sáng
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.plum);
    fillEllipse4(ctx, bodyCX - 1, bodyCY - 3, bodyRX * 0.85, bodyRY * 0.52, p.dorsal);
    fillEllipse4(ctx, bodyCX + 3, bodyCY + 3, bodyRX * 0.68, bodyRY * 0.55, p.belly, { lightTop: true });
    // Vệt lông xếp lớp trên hông
    px(ctx, bodyCX - 6, bodyCY - 1, 4, 1, p.dorsal.deep);
    px(ctx, bodyCX - 3, bodyCY + 1, 4, 1, p.dorsal.deep);

    // 5. Chân phía GẦN (chạm chuẩn y = 56 = CELL_H - 2 -> footGap = 0 trên idle_a)
    const nearFootY = clamp(56 + fNear.y * 0.8, 51, 56);
    drawBirdLegSide(ctx, bodyCX - 1, bodyCY + 5, clamp(fNear.x * 2.2, -7, 7), nearFootY, isBaby, p.leg, p.plum, p.claw);

    // 6. Cánh lông phía GẦN (vỗ giữ thăng bằng)
    fillEllipse4(ctx, bodyCX - 2, bodyCY - 1 - wingLift * 0.6, isBaby ? 6.5 : 8.5, isBaby ? 4 : 5, p.plum);
    fillEllipse4(ctx, bodyCX - 3, bodyCY - 2 - wingLift * 0.6, isBaby ? 5 : 7, 2.5, p.dorsal);
    px(ctx, bodyCX - 8, bodyCY - wingLift * 0.6, 4, 2, p.crest.base);
    px(ctx, bodyCX - 7, bodyCY + 2 - wingLift * 0.6, 3, 1, p.crest.rim);

    // 7. Cổ cơ bắp & đầu sát thủ mỏ rìu (đòn Bổ Mỏ 3 pha)
    const lungeX = -ant * 4 + str * 9 - rec * 3 + gX;
    const lungeY = -ant * 3 + str * 7 + rec * 2 + gY;
    const neckBaseX = bodyCX + (isBaby ? 7 : 9);
    const neckBaseY = bodyCY - (isBaby ? 3 : 4);
    const headX = clamp(neckBaseX + (isBaby ? 4 : 6) + lungeX, 40, 56);
    const headY = clamp(neckBaseY - (isBaby ? 9 : 13) + lungeY, 11, 29);

    drawOrganicLimb(ctx, neckBaseX, neckBaseY, headX, headY + 3, isBaby ? 6.5 : 7.2, isBaby ? 5.2 : 5.6, p.plum);
    drawOrganicLimb(ctx, neckBaseX + 2, neckBaseY + 1, headX + 1, headY + 4, isBaby ? 3.5 : 4.0, isBaby ? 2.8 : 3.0, p.belly);

    // Đầu tròn cơ bắp
    fillEllipse4(ctx, headX, headY, isBaby ? 6.5 : 7.0, isBaby ? 5.5 : 5.6, p.plum);
    fillEllipse4(ctx, headX - 1, headY - 2, isBaby ? 5.0 : 5.5, 2.6, p.dorsal);

    // Chùm mào lông đầu vút ngược (Đực dài rực rỡ, Cái gọn thanh)
    if (isMale && !isBaby) {
      px(ctx, headX - 9, headY - 6, 7, 2, p.crest.base);
      px(ctx, headX - 11, headY - 7, 6, 1, p.crest.rim);
      px(ctx, headX - 8, headY - 4, 5, 2, p.crest.mid);
      px(ctx, headX - 10, headY - 3, 4, 1, p.dorsal.mid);
    } else {
      px(ctx, headX - 7, headY - 4, 5, 2, p.crest.base);
      px(ctx, headX - 8, headY - 5, 4, 1, p.crest.rim);
    }

    // Mỏ rìu vàng ngà & mắt
    drawAxeBeakSide(ctx, headX + (isBaby ? 4 : 5), headY + 1, isBaby, strikeOpen, p);
    drawSideEye(ctx, headX + 1, headY - 2, isBaby, isBlink, isAtk, p);
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — đầu/cổ đè lên trước mũi yên)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const cx = 39;
    const cy = (isBaby ? 35 : 32) + breathY;

    if (isKO) {
      fillEllipse4(ctx, cx, cy + 9, isBaby ? 11 : 14, isBaby ? 7 : 8, p.plum, { lightTop: true });
      fillEllipseFlat(ctx, cx, cy + 12, isBaby ? 8 : 10, 4, p.belly.base);
      drawOrganicLimb(ctx, cx - 8, cy + 14, cx - 14, 55, 3.5, 2.2, p.leg);
      drawOrganicLimb(ctx, cx + 8, cy + 14, cx + 14, 55, 3.5, 2.2, p.leg);
      fillEllipse4(ctx, cx, cy + 15, 6, 4.5, p.plum);
      px(ctx, cx - 4, cy + 14, 3, 1, p.eyeDark);
      px(ctx, cx + 1, cy + 14, 3, 1, p.eyeDark);
      return;
    }

    // 2 chân đối xứng chạm chuẩn đáy y = 56 -> footGap = 0
    const lFootY = clamp(56 + fNear.y * 0.7, 52, 56);
    const rFootY = clamp(56 + fFar.y * 0.7, 52, 56);
    drawOrganicLimb(ctx, cx - 6, cy + 7, cx - 7, lFootY - 2, 4, 2.4, p.leg);
    drawOrganicLimb(ctx, cx + 6, cy + 7, cx + 7, rFootY - 2, 4, 2.4, p.leg);
    // Bàn chân 3 ngón chạm đáy
    px(ctx, cx - 10, lFootY - 2, 7, 2, p.leg.base);
    px(ctx, cx - 10, lFootY - 1, 2, 2, p.claw);
    px(ctx, cx - 7, lFootY - 1, 2, 2, p.claw);
    px(ctx, cx - 4, lFootY - 1, 2, 2, p.claw);
    px(ctx, cx + 3, rFootY - 2, 7, 2, p.leg.base);
    px(ctx, cx + 3, rFootY - 1, 2, 2, p.claw);
    px(ctx, cx + 6, rFootY - 1, 2, 2, p.claw);
    px(ctx, cx + 9, rFootY - 1, 2, 2, p.claw);

    // 2 cánh xòe 2 bên
    const wLift = isAtk ? 3 : 0;
    fillEllipse4(ctx, cx - (isBaby ? 11 : 14), cy - wLift, isBaby ? 4 : 5, isBaby ? 6 : 7.5, p.plumFar, { lightTop: true });
    fillEllipse4(ctx, cx + (isBaby ? 11 : 14), cy - wLift, isBaby ? 4 : 5, isBaby ? 6 : 7.5, p.plumFar, { lightTop: true });

    // Thân & ức kem sáng
    fillEllipse4(ctx, cx, cy, isBaby ? 10 : 12, isBaby ? 9 : 11, p.plum, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 2, isBaby ? 7.5 : 9, isBaby ? 6.5 : 8, p.belly, { lightTop: true });

    // Cổ & đầu vươn phía trước
    const headY = (isBaby ? 20 : 15) + (isAtk ? str * 4 : 0);
    drawOrganicLimb(ctx, cx, cy - 5, cx, headY + 4, isBaby ? 6 : 6.5, isBaby ? 5 : 5.5, p.plum);
    drawOrganicLimb(ctx, cx, cy - 4, cx, headY + 5, 3.5, 3.0, p.belly);

    // Mào đầu vút cao
    if (isMale && !isBaby) {
      px(ctx, cx - 3, headY - 10, 6, 5, p.crest.base);
      px(ctx, cx - 2, headY - 11, 4, 2, p.crest.rim);
    } else {
      px(ctx, cx - 2, headY - 8, 4, 3, p.crest.base);
    }

    // Đầu & mắt
    fillEllipse4(ctx, cx, headY, isBaby ? 7 : 7.5, isBaby ? 6 : 6, p.plum, { lightTop: true });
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
      px(ctx, cx - 5, headY - 2, 3, 3, p.eyeDark);
      px(ctx, cx - 4, headY - 1, 1, 1, p.eyeIris);
      px(ctx, cx - 5, headY - 2, 1, 1, '#ffffff');
      px(ctx, cx + 2, headY - 2, 3, 3, p.eyeDark);
      px(ctx, cx + 3, headY - 1, 1, 1, p.eyeIris);
      px(ctx, cx + 2, headY - 2, 1, 1, '#ffffff');
    }

    // Mỏ rìu nhìn chính diện sắc nhọn
    const bH = isBaby ? 6 : 9;
    px(ctx, cx - 3, headY + 1, 6, bH - 2, p.beak.base);
    px(ctx, cx - 2, headY + 1, 4, bH, p.beak.base);
    px(ctx, cx - 1, headY + 1, 2, bH + 1, p.beak.rim);
    if (isAtk && str > 0.16) {
      px(ctx, cx - 2, headY + bH, 4, 3, p.mouthIn);
    }
  }

  // =========================================================================
  // 3. BACK VIEW (UP — giữa lưng trống để đặt yên)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const fFar = pose.legFar || { x: 0, y: 0 };
    const fNear = pose.legNear || { x: 0, y: 0 };
    const cx = 39;
    const cy = (isBaby ? 35 : 32) + breathY;

    if (isKO) {
      fillEllipse4(ctx, cx, cy + 9, isBaby ? 11 : 14, isBaby ? 7 : 8, p.dorsal, { lightTop: true });
      drawOrganicLimb(ctx, cx - 8, cy + 14, cx - 14, 55, 3.5, 2.2, p.legFar);
      drawOrganicLimb(ctx, cx + 8, cy + 14, cx + 14, 55, 3.5, 2.2, p.legFar);
      return;
    }

    // Cổ & đầu phía trước
    const headY = isBaby ? 19 : 14;
    drawOrganicLimb(ctx, cx, cy - 6, cx, headY + 3, isBaby ? 6 : 6.5, isBaby ? 5 : 5.5, p.plumFar);
    fillEllipse4(ctx, cx, headY, isBaby ? 6.5 : 7, isBaby ? 5.5 : 5.5, p.dorsalFar, { lightTop: true });
    if (isMale && !isBaby) {
      px(ctx, cx - 3, headY - 9, 6, 5, p.crest.base);
      px(ctx, cx - 2, headY - 10, 4, 2, p.crest.rim);
    } else {
      px(ctx, cx - 2, headY - 7, 4, 3, p.crest.base);
    }

    // 2 chân chạm chuẩn đáy y = 56 -> footGap = 0
    const lFootY = clamp(56 + fNear.y * 0.7, 52, 56);
    const rFootY = clamp(56 + fFar.y * 0.7, 52, 56);
    drawOrganicLimb(ctx, cx - 6, cy + 7, cx - 7, lFootY - 2, 4, 2.4, p.leg);
    drawOrganicLimb(ctx, cx + 6, cy + 7, cx + 7, rFootY - 2, 4, 2.4, p.leg);
    px(ctx, cx - 9, lFootY - 2, 6, 2, p.leg.mid);
    px(ctx, cx - 8, lFootY - 1, 2, 2, p.claw);
    px(ctx, cx + 3, rFootY - 2, 6, 2, p.leg.mid);
    px(ctx, cx + 6, rFootY - 1, 2, 2, p.claw);

    // 2 cánh 2 bên
    fillEllipse4(ctx, cx - (isBaby ? 11 : 14), cy, isBaby ? 4 : 5, isBaby ? 6 : 7.5, p.plum, { lightTop: true });
    fillEllipse4(ctx, cx + (isBaby ? 11 : 14), cy, isBaby ? 4 : 5, isBaby ? 6 : 7.5, p.plum, { lightTop: true });

    // Lưng rộng 4 sắc độ
    fillEllipse4(ctx, cx, cy, isBaby ? 10 : 12, isBaby ? 9 : 11, p.plum, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 8 : 10, isBaby ? 6 : 8, p.dorsal, { lightTop: true });

    // Chùm lông đuôi rẽ quạt phía sau
    fillEllipse4(ctx, cx, cy + 9, isBaby ? 5 : 6.5, isBaby ? 4 : 5, p.plum, { lightTop: true });
    if (isMale && !isBaby) {
      px(ctx, cx - 5, cy + 11, 10, 3, p.crest.base);
      px(ctx, cx - 3, cy + 14, 6, 2, p.crest.rim);
    } else {
      px(ctx, cx - 3, cy + 11, 6, 2, p.crest.mid);
    }
  }

  function renderTerrorBirdPose(ctx, dir, pose, pal) {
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
    down:  toAnchor(39, 15),
    up:    toAnchor(39, 14),
    left:  toAnchor(30, 15),
    right: toAnchor(48, 15)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(39, 26),
    up:    toAnchor(39, 28),
    left:  toAnchor(45, 25),
    right: toAnchor(33, 25)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(39, 23),
    up:    toAnchor(39, 12),
    left:  toAnchor(15, 18),
    right: toAnchor(63, 18)
  };

  const TERROR_BIRD_MODEL = {
    id: 'terror_bird',
    name: 'Chim Khủng Bố',
    habitat: 'air',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 38,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.34,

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
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        tail0: frameName === 'walk_a' ? { dx: -1.4, dy: -1.0 } : (frameName === 'walk_b' ? { dx: 1.4, dy: 1.0 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.6, y: -1.8 } : (frameName === 'walk_b' ? { x: 2.6, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.6, y: 0 } : (frameName === 'walk_b' ? { x: -2.6, y: -1.8 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderTerrorBirdPose(ctx, dir || 'right', pose, pal, shading);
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
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 },
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTerrorBirdPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[TERROR_BIRD_MODEL.id] = TERROR_BIRD_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);