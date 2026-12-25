/**
 * Đường dẫn lưu file: data/models/model_pteranodon.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #33 (Hệ Bay — Dực Long Lướt Gió Pteranodon)
 * Loài: Pteranodon (id: 'pteranodon') — Hệ Bay | SizeTier 2 | Tier Medium | Passive Scout | Bổ Nhào Mỏ Giáo
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 104x64 -> 126x78px đúng tầm vóc dực long trinh sát sải cánh rộng (scale 1.28, HP 190, ATK 18):
 *   đầu mũi tên khí động học với mào sọ vút ngược & mỏ giáo vàng nắng (#ffe18a), sải cánh màng da cam san hô cháy
 *   (#d96c45) đổ bóng 4 sắc độ thể tích có thanh xương ngón cánh & vuốt ngón nổi khối, ngực kem sáng (#f0c9a0);
 *   0% khối hộp chữ nhật thô.
 * - Cánh xa & chân xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D bay lượn; chóp cánh/chân chạm chuẩn
 *   đáy khung (maxY = 62 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Bổ Nhào Mỏ Giáo 3 pha (Anticipation thu cổ gập cánh -> Strike khép cánh lao đâm mỏ giáo kèm tia xé gió -> Recoil),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Dực Long Non dễ thương (isBaby: cánh ngắn xinh, mắt to 2 đốm sáng, má hồng, mào nhỏ),
 *   dị hình Đực/Cái (Đực mào sọ vút dài sắc nét; Cái mào gọn thanh thoát), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO rơi nằm bệt gập cánh.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 104;
  const CELL_H = 64;
  const DISPLAY_W = 126;
  const DISPLAY_H = 78;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 217, g: 108, b: 69 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 217, g: 108, b: 69 };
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
      rim: mixHex(baseHex, '#fff5de', rimMix != null ? rimMix : 0.28),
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
    const baseHex = src.body || src.primary || src.color || '#d96c45';
    const accentHex = src.accent || src.secondary || '#ffe18a';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let bodyBase = baseHex;
    let memBase = mixHex(baseHex, '#a8432b', 0.35);
    let bellyBase = src.belly || '#f0c9a0';
    let goldBase = accentHex;
    let windGleam = '#ffffff';

    if (elemType === 'fire') {
      bodyBase = mixHex(baseHex, '#d63e1c', 0.48);
      memBase = '#9e2310';
      bellyBase = '#ffd9a8';
      goldBase = '#ffb84d';
      windGleam = '#ffe6a3';
    } else if (elemType === 'ice') {
      bodyBase = mixHex(baseHex, '#4e96cc', 0.58);
      memBase = '#2f6b9e';
      bellyBase = '#eefaff';
      goldBase = '#9ef4ff';
      windGleam = '#e0fdff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      bodyBase = mixHex(baseHex, '#5852b5', 0.55);
      memBase = '#342e7d';
      bellyBase = '#edf0ff';
      goldBase = '#fff26b';
      windGleam = '#ffffc7';
    } else if (elemType === 'poison') {
      bodyBase = mixHex(baseHex, '#3e8c54', 0.55);
      memBase = '#235933';
      bellyBase = '#def7d9';
      goldBase = '#b7f56b';
      windGleam = '#e5ffbd';
    }

    const body = make4Tones(bodyBase, 0.28, 0.78, 0.55);
    const mem = make4Tones(memBase, 0.24, 0.78, 0.54);
    const belly = make4Tones(bellyBase, 0.32, 0.84, 0.66);
    const gold = make4Tones(goldBase, 0.40, 0.78, 0.56);

    return {
      body,
      bodyFar: darken4Tones(body, 0.79),
      mem,
      memFar: darken4Tones(mem, 0.79),
      belly,
      bellyFar: darken4Tones(belly, 0.79),
      gold,
      goldFar: darken4Tones(gold, 0.79),
      windGleam,
      claw: '#291f20',
      mouthIn: '#6e1c2a',
      eyeIris: '#ffae2b',
      eyeDark: '#161114',
      cheek: '#ff8da1',
      outline: src.outline || '#1f0f0b',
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
      const r = Math.max(1.0, (w0 * (1 - t) + w1 * t) * 0.5);
      fillEllipse4(ctx, x, y, r, r, tones, { lightTop: true });
    }
  }

  // Vẽ cánh màng da dơi hình tam giác cong có xương cánh & gân màng 4 sắc độ
  function drawMembraneWing(ctx, sx, sy, wx, wy, tx, ty, rx, ry, bodyTones, memTones, goldTones, clawCol) {
    // Điền màng da giữa 3 điểm (shoulder -> wrist -> tip -> hip/rear)
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Bờ trước xương cánh (shoulder -> wrist -> tip)
      let lx, ly;
      if (t < 0.45) {
        const k = t / 0.45;
        lx = sx + (wx - sx) * k;
        ly = sy + (wy - sy) * k;
      } else {
        const k = (t - 0.45) / 0.55;
        lx = wx + (tx - wx) * k;
        ly = wy + (ty - wy) * k;
      }
      // Bờ sau uốn võng tự nhiên (hip/rear -> tip)
      const mt = 1 - t;
      const midBackX = (rx + tx) * 0.5 + (wx - sx) * 0.12;
      const midBackY = (ry + ty) * 0.5 + 3;
      const bx = mt * mt * rx + 2 * mt * t * midBackX + t * t * tx;
      const by = mt * mt * ry + 2 * mt * t * midBackY + t * t * ty;

      // Kẻ dải màng da nối bờ trước với bờ sau
      const segs = 10;
      for (let j = 0; j <= segs; j++) {
        const s = j / segs;
        const mx = lx + (bx - lx) * s;
        const my = ly + (by - ly) * s;
        let col = memTones.base;
        if (s < 0.22) col = memTones.rim;
        else if (s > 0.78) col = memTones.deep;
        else if (s > 0.52) col = memTones.mid;
        px(ctx, mx - 1, my - 1, 2, 2, col);
      }
    }
    // Thanh xương ngón cánh chính nổi khối (shoulder -> wrist -> tip)
    drawOrganicLimb(ctx, sx, sy, wx, wy, 4.2, 3.2, bodyTones);
    drawOrganicLimb(ctx, wx, wy, tx, ty, 3.0, 1.4, bodyTones);
    // Viền vàng nắng dọc xương cánh & vuốt khớp cổ tay
    px(ctx, (sx + wx) * 0.5, (sy + wy) * 0.5 - 1, 3, 1, goldTones.rim);
    px(ctx, wx - 1, wy - 2, 2, 2, clawCol);
    px(ctx, wx + 1, wy - 2, 2, 1, goldTones.base);
  }

  // Vẽ đầu mũi tên Pteranodon + mào sọ vút ngược + mỏ giáo (Side view)
  function drawPteraHeadSide(ctx, hx, hy, isBaby, isMale, isBlink, isAtk, strikeOpen, p) {
    // Mào sọ vút ngược (Con Đực dài rực rỡ, Con Cái gọn thanh, Baby ngắn xinh)
    const crestLen = isBaby ? 7 : (isMale ? 19 : 11);
    for (let i = 0; i <= crestLen; i++) {
      const t = i / crestLen;
      const cx = hx - 2 - i;
      const cy = hy - 2 - t * (isBaby ? 3 : (isMale ? 8 : 4));
      const h = Math.max(1, Math.round((1 - t * 0.8) * (isBaby ? 3 : 5)));
      const col = t > 0.45 ? p.gold.base : p.body.base;
      px(ctx, cx, cy - h * 0.5, 1, h, col);
      px(ctx, cx, cy - h * 0.5, 1, 1, t > 0.4 ? p.gold.rim : p.body.rim);
    }

    // Hộp sọ thuôn khí động học
    fillEllipse4(ctx, hx, hy, isBaby ? 6 : 6.5, isBaby ? 4.5 : 4.2, p.body);

    // Mỏ giáo nhọn dài (vàng nắng có sống sáng)
    const beakLen = isBaby ? 11 : 19;
    const jawDrop = strikeOpen ? (isBaby ? 3 : 5) : 0;
    for (let i = 0; i <= beakLen; i++) {
      const t = i / beakLen;
      const bx = hx + 4 + i;
      const topY = hy - 2 + t * 2.2;
      const h = Math.max(1, Math.round((1 - t * 0.85) * (isBaby ? 3.5 : 4.5)));
      px(ctx, bx, topY, 1, h, t > 0.7 ? p.gold.deep : p.gold.base);
      px(ctx, bx, topY, 1, 1, p.gold.rim);
    }
    if (strikeOpen) {
      px(ctx, hx + 4, hy + 1, beakLen - 5, jawDrop, p.mouthIn);
    }
    for (let i = 0; i <= beakLen - 3; i++) {
      const t = i / Math.max(1, beakLen - 3);
      const bx = hx + 4 + i;
      const jy = hy + 1.5 + jawDrop * (0.3 + 0.7 * t);
      px(ctx, bx, jy, 1, Math.max(1, Math.round((1 - t * 0.7) * 2)), p.gold.mid);
    }
    if (strikeOpen) {
      // Vệt xé gió khi bổ nhào mỏ giáo
      px(ctx, clamp(hx + 6 + beakLen, 1, CELL_W - 4), hy - 2, 2, 1, p.windGleam);
      px(ctx, clamp(hx + 7 + beakLen, 1, CELL_W - 4), hy + 1, 2, 1, p.windGleam);
    }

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
      if (isAtk) px(ctx, ex - 1, ey - 1, 4, 1, p.body.deep);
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
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Rơi nằm bệt gập cánh, cổ rũ, mắt nhắm > ---
    if (isKO) {
      // Cánh xa gập sau
      drawMembraneWing(ctx, 42, 46, 30, 38, 12, 48, 34, 52, p.bodyFar, p.memFar, p.goldFar, p.claw);
      // Thân nằm bệt
      fillEllipse4(ctx, 46, 51, isBaby ? 12 : 16, isBaby ? 7 : 8, p.body);
      fillEllipseFlat(ctx, 48, 54, isBaby ? 9 : 13, 4, p.belly.base);
      // Cánh gần gập chạm đáy y = 62
      drawMembraneWing(ctx, 44, 50, 28, 48, 14, 62, 36, 59, p.body, p.mem, p.gold, p.claw);
      // Cổ & đầu rũ phải
      drawOrganicLimb(ctx, 58, 50, 70, 52, 5, 4, p.body);
      drawPteraHeadSide(ctx, 74, 52, isBaby, isMale, true, false, false, p);
      return;
    }

    const bodyCX = isBaby ? 48 : 47;
    const bodyCY = (isBaby ? 40 : 37) + breathY;
    const bodyRX = isBaby ? 11 : 14;
    const bodyRY = isBaby ? 7 : 8;

    // 1. Cánh phía XA (tối hơn 21%, lệch +5px ngang, vỗ vươn cao phía sau)
    const farLift = -18 + wingP * 14 - ant * 6 + str * 10;
    const farTipX = clamp(bodyCX - (isBaby ? 16 : 26) + 5 + str * 8, 8, 46);
    const farTipY = clamp(bodyCY + farLift - 8, 5, 46);
    drawMembraneWing(
      ctx,
      bodyCX + 6, bodyCY - 2,
      bodyCX + 2, clamp(bodyCY + farLift * 0.55, 10, 44),
      farTipX, farTipY,
      bodyCX - 6, bodyCY + 3,
      p.bodyFar, p.memFar, p.goldFar, p.claw
    );

    // 2. Chân thu gọn phía XA (21% darker, lệch +5px)
    drawOrganicLimb(ctx, bodyCX - 8 + 5, bodyCY + 5, bodyCX - 16 + 5, bodyCY + 14, 3.2, 2.0, p.bodyFar);
    px(ctx, bodyCX - 18 + 5, bodyCY + 14, 4, 2, p.claw);

    // 3. Thân khí động học 4 sắc độ + ngực kem sáng
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.body);
    fillEllipse4(ctx, bodyCX + 2, bodyCY + 3, bodyRX * 0.72, bodyRY * 0.54, p.belly, { lightTop: true });
    // Đuôi tam giác nhỏ đặc trưng Pteranodon
    fillEllipse4(ctx, bodyCX - bodyRX - 2, bodyCY + 2, 4, 2.5, p.body);

    // 4. Chân phía GẦN (chạm đáy hoặc gần đáy hỗ trợ đứng/lướt)
    drawOrganicLimb(ctx, bodyCX - 9, bodyCY + 5, bodyCX - 18, bodyCY + 15, 3.6, 2.2, p.body);
    px(ctx, bodyCX - 20, bodyCY + 15, 4, 2, p.claw);

    // 5. Cổ & đầu mũi tên (đòn Bổ Nhào Mỏ Giáo 3 pha)
    const lungeX = -ant * 5 + str * 11 - rec * 3 + gX;
    const lungeY = -ant * 4 + str * 6 + rec * 2 + gY;
    const neckX = bodyCX + (isBaby ? 9 : 11);
    const neckY = bodyCY - 2;
    const headX = clamp(neckX + (isBaby ? 7 : 10) + lungeX, 56, 76);
    const headY = clamp(neckY - (isBaby ? 6 : 8) + lungeY, 14, 38);

    drawOrganicLimb(ctx, neckX, neckY, headX - 2, headY + 1, isBaby ? 5.6 : 6.2, isBaby ? 4.4 : 4.8, p.body);
    drawOrganicLimb(ctx, neckX + 1, neckY + 2, headX - 1, headY + 2, 3.2, 2.6, p.belly);
    drawPteraHeadSide(ctx, headX, headY, isBaby, isMale, isBlink, isAtk, strikeOpen, p);

    // 6. Cánh màng da phía GẦN (vỗ toàn biên độ; ở idle_a wingP=0 chóp cánh chạm chuẩn y = 62 -> footGap = 0)
    const nearTipX = clamp(bodyCX - (isBaby ? 22 : 34) + str * 14, 5, 44);
    const nearTipY = clamp(62 + wingP * 10 - (wingP < 0 ? 18 : 0) - ant * 10, 14, 62);
    const nearWristX = bodyCX - (isBaby ? 6 : 9) + str * 5;
    const nearWristY = clamp(bodyCY + 12 + wingP * 5 - (wingP < 0 ? 12 : 0), 18, 52);
    drawMembraneWing(
      ctx,
      bodyCX + 3, bodyCY + 1,
      nearWristX, nearWristY,
      nearTipX, nearTipY,
      bodyCX - 9, bodyCY + 6,
      p.body, p.mem, p.gold, p.claw
    );
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — sải cánh rộng đối xứng, đầu/mỏ giáo đè mũi yên)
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
    const cx = 52;
    const cy = (isBaby ? 37 : 34) + breathY;

    if (isKO) {
      drawMembraneWing(ctx, cx - 8, cy + 8, cx - 26, cy + 14, cx - 40, 62, cx - 10, cy + 20, p.body, p.mem, p.gold, p.claw);
      drawMembraneWing(ctx, cx + 8, cy + 8, cx + 26, cy + 14, cx + 40, 62, cx + 10, cy + 20, p.body, p.mem, p.gold, p.claw);
      fillEllipse4(ctx, cx, cy + 10, 12, 8, p.body, { lightTop: true });
      px(ctx, cx - 5, cy + 12, 3, 1, p.eyeDark);
      px(ctx, cx + 2, cy + 12, 3, 1, p.eyeDark);
      return;
    }

    // 2 chân buông sau chạm chuẩn đáy y = 62 -> footGap = 0
    drawOrganicLimb(ctx, cx - 6, cy + 8, cx - 9, 61, 3.2, 2.0, p.bodyFar);
    drawOrganicLimb(ctx, cx + 6, cy + 8, cx + 9, 61, 3.2, 2.0, p.bodyFar);
    px(ctx, cx - 11, 61, 4, 2, p.claw);
    px(ctx, cx + 7, 61, 4, 2, p.claw);

    // Đôi cánh sải rộng đối xứng (vỗ lên/xuống theo wingP)
    const span = isBaby ? 32 : 46;
    const tipY = clamp(cy - 8 + wingP * 18, 6, 56);
    const wristY = clamp(cy - 6 + wingP * 10, 10, 48);
    drawMembraneWing(ctx, cx - 7, cy - 1, cx - span * 0.48, wristY, cx - span, tipY, cx - 7, cy + 8, p.body, p.mem, p.gold, p.claw);
    drawMembraneWing(ctx, cx + 7, cy - 1, cx + span * 0.48, wristY, cx + span, tipY, cx + 7, cy + 8, p.body, p.mem, p.gold, p.claw);

    // Thân & ngực kem sáng
    fillEllipse4(ctx, cx, cy, isBaby ? 9 : 11, isBaby ? 8 : 10, p.body, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 2, isBaby ? 6.5 : 8, isBaby ? 6 : 7, p.belly, { lightTop: true });

    // Cổ & đầu nhìn chính diện
    const headY = (isBaby ? 24 : 21) + (isAtk ? str * 5 : 0);
    // Mào sọ dựng phía sau đầu
    const crestH = isBaby ? 5 : (isMale ? 13 : 8);
    px(ctx, cx - 2, headY - 4 - crestH, 4, crestH, p.gold.base);
    px(ctx, cx - 1, headY - 5 - crestH, 2, crestH, p.gold.rim);

    fillEllipse4(ctx, cx, headY, isBaby ? 6.5 : 7, isBaby ? 5 : 5, p.body, { lightTop: true });
    if (isBlink) {
      px(ctx, cx - 5, headY - 1, 3, 1, p.eyeDark);
      px(ctx, cx + 2, headY - 1, 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, cx - 5, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx - 5, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx - 2, headY + 1, 1, 1, '#fff3d6');
      px(ctx, cx + 1, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx + 1, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx + 4, headY + 1, 1, 1, '#fff3d6');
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

    // Mỏ giáo nhọn chỉ xuống trước
    const bH = isBaby ? 9 : 15;
    px(ctx, cx - 3, headY + 2, 6, Math.floor(bH * 0.4), p.gold.base);
    px(ctx, cx - 2, headY + 2, 4, Math.floor(bH * 0.75), p.gold.base);
    px(ctx, cx - 1, headY + 2, 2, bH, p.gold.rim);
  }

  // =========================================================================
  // 3. BACK VIEW (UP — lưng thoáng đặt yên, mào sọ vút lên trên)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const cx = 52;
    const cy = (isBaby ? 37 : 34) + breathY;

    if (isKO) {
      drawMembraneWing(ctx, cx - 8, cy + 8, cx - 26, cy + 14, cx - 40, 62, cx - 10, cy + 20, p.bodyFar, p.memFar, p.goldFar, p.claw);
      drawMembraneWing(ctx, cx + 8, cy + 8, cx + 26, cy + 14, cx + 40, 62, cx + 10, cy + 20, p.bodyFar, p.memFar, p.goldFar, p.claw);
      fillEllipse4(ctx, cx, cy + 10, 12, 8, p.body, { lightTop: true });
      return;
    }

    // Cổ, đầu & mào sọ phía trước (trên)
    const headY = isBaby ? 22 : 18;
    drawOrganicLimb(ctx, cx, cy - 6, cx, headY + 2, 5.5, 4.5, p.bodyFar);
    fillEllipse4(ctx, cx, headY, 6, 4.5, p.bodyFar, { lightTop: true });
    const crestH = isBaby ? 5 : (isMale ? 12 : 7);
    px(ctx, cx - 2, headY - 3 - crestH, 4, crestH, p.gold.base);
    px(ctx, cx - 1, headY - 4 - crestH, 2, crestH, p.gold.rim);

    // 2 chân chạm chuẩn đáy y = 62 -> footGap = 0
    drawOrganicLimb(ctx, cx - 6, cy + 8, cx - 9, 61, 3.2, 2.0, p.body);
    drawOrganicLimb(ctx, cx + 6, cy + 8, cx + 9, 61, 3.2, 2.0, p.body);
    px(ctx, cx - 11, 61, 4, 2, p.claw);
    px(ctx, cx + 7, 61, 4, 2, p.claw);

    // Đôi cánh sải rộng nhìn từ phía sau
    const span = isBaby ? 32 : 46;
    const tipY = clamp(cy - 8 + wingP * 18, 6, 56);
    const wristY = clamp(cy - 6 + wingP * 10, 10, 48);
    drawMembraneWing(ctx, cx - 7, cy - 1, cx - span * 0.48, wristY, cx - span, tipY, cx - 7, cy + 8, p.body, p.mem, p.gold, p.claw);
    drawMembraneWing(ctx, cx + 7, cy - 1, cx + span * 0.48, wristY, cx + span, tipY, cx + 7, cy + 8, p.body, p.mem, p.gold, p.claw);

    // Lưng rộng 4 sắc độ đặt yên
    fillEllipse4(ctx, cx, cy, isBaby ? 9 : 11, isBaby ? 8 : 10, p.body, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 7 : 8.5, isBaby ? 5 : 6.5, p.mem, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 10, 4, 3, p.body, { lightTop: true });
  }

  function renderPteranodonPose(ctx, dir, pose, pal) {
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
    down:  toAnchor(52, 21),
    up:    toAnchor(52, 18),
    left:  toAnchor(36, 27),
    right: toAnchor(68, 27)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(52, 31),
    up:    toAnchor(52, 33),
    left:  toAnchor(57, 32),
    right: toAnchor(47, 32)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(52, 35),
    up:    toAnchor(52, 14),
    left:  toAnchor(15, 29),
    right: toAnchor(89, 29)
  };

  const PTERANODON_MODEL = {
    id: 'pteranodon',
    name: 'Pteranodon',
    habitat: 'air',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 46,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.30,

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
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderPteranodonPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);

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
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderPteranodonPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[PTERANODON_MODEL.id] = PTERANODON_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);