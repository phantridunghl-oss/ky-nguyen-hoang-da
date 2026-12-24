/**
 * Đường dẫn lưu file: data/models/model_giant_frog.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #23 (Hệ Nước / Đầm Lầy — Ếch Quỷ Beelzebufo)
 * Loài: Ếch Khổng Lồ (id: 'giant_frog') — Hệ Nước/Đầm Lầy | SizeTier 1 | Tier Small | Carnivore | Phóng Lưỡi Quét Ngang
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 68x48 -> 68x48px đúng dáng ếch tiền sử Beelzebufo thân bè thấp săn chắc: đôi mắt lồi nhô cao
 *   trên đỉnh đầu, túi thanh quản vàng kem (#ffe17a) phồng theo nhịp thở, lưng xanh ngọc đầm lầy (#45a858) ẩm ướt
 *   lấm tấm đốm vàng sẫm, cặp đùi sau chữ Z lò xo cơ bắp và bàn chân màng rộng; 0% khối hộp chữ nhật thô.
 * - Phối màu xanh lục đầm lầy (#45a858) + đốm rêu vàng, bụng & túi cổ vàng kem (#ffe17a) độc nhất, đổ bóng 4 sắc độ
 *   thể tích (rimHighlight -> base -> midShadow -> deep), chân & mắt phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Phóng Lưỡi Quét Ngang 3 pha (Anticipation thu mình phồng cổ há hàm -> Strike bắn lưỡi hồng dính dài kèm giọt
 *   độc gây mê -> Recoil), 4 bàn chân màng chạm sát đáy khung vẽ (y = 46 -> 0px hở đất ở cả 4 hướng), chuẩn hóa
 *   headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên giữa lưng không đội
 *   lên đầu, down đầu mắt lồi đè lên trước mũi yên).
 * - Hỗ trợ đầy đủ Ếch Con dễ thương (isBaby: thân tròn bầu bĩnh, mắt to 2 đốm sáng, má hồng), dị hình Đực/Cái
 *   (Đực túi thanh quản lớn sáng hơn), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO nằm bẹp thè lưỡi.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 68;
  const CELL_H = 48;
  const DISPLAY_W = 68;
  const DISPLAY_H = 48;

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

  function px(ctx, x, y, w, h, color) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, rw, rh);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 69, g: 168, b: 88 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 69, g: 168, b: 88 };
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
      rim: mixHex(baseHex, '#f4ffe0', rimMix != null ? rimMix : 0.30),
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
    const baseHex = src.body || src.primary || src.color || '#45a858';
    const accentHex = src.accent || src.secondary || '#ffe17a';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.32, 0.79, 0.55);
    const bodyFar = darken4Tones(body, 0.79);
    const spotDark = make4Tones(mixHex(baseHex, '#184225', 0.52), 0.16, 0.78, 0.55);
    const sac = make4Tones(accentHex, 0.32, 0.84, 0.64);
    const sacFar = darken4Tones(sac, 0.79);
    const web = make4Tones(mixHex(baseHex, accentHex, 0.45), 0.24, 0.80, 0.58);
    const webFar = darken4Tones(web, 0.79);
    const tongue = make4Tones('#f76b98', 0.36, 0.80, 0.58);
    const mouthInner = '#9c2d4a';
    const eyeIris = '#ffcf38';
    const eyePupil = '#141a14';
    const outline = src.outline || '#122918';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#94ff3b';

    return {
      body, bodyFar, spotDark, sac, sacFar, web, webFar,
      tongue, mouthInner, eyeIris, eyePupil, outline, elemType, elemGlow,
      cheek: '#f794a4'
    };
  }

  /**
   * Vẽ khối elip hữu cơ 4 sắc độ thể tích (rim -> base -> mid -> deep) bằng pixel bước mượt
   */
  function drawOrganicEllipse(ctx, cx, cy, rx, ry, tones, lightDir) {
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const x0 = Math.round(cx);
    const y0 = Math.round(cy);
    const lx = lightDir || -0.3;

    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.sqrt(Math.max(0, 1 - ny * ny));
      const halfW = Math.round(rxi * span);
      if (halfW <= 0 && rxi > 1) continue;
      const py = y0 + dy;
      if (py < 1 || py > CELL_H - 2) continue;

      const xL = Math.max(1, x0 - halfW);
      const xR = Math.min(CELL_W - 2, x0 + halfW);
      if (xR < xL) continue;

      for (let pxX = xL; pxX <= xR; pxX++) {
        const nx = (pxX - x0) / Math.max(1, rxi);
        const shade = ny * 0.72 + nx * lx * 0.42;
        let col = tones.base;
        if (shade < -0.44) col = tones.rim;
        else if (shade > 0.48) col = tones.deep;
        else if (shade > 0.14) col = tones.mid;
        ctx.fillStyle = col;
        ctx.fillRect(pxX, py, 1, 1);
      }
    }
  }

  /**
   * Vẽ đoạn chi/lưỡi thuôn mượt 4 sắc độ
   */
  function drawTaperedSegment(ctx, x1, y1, x2, y2, r1, r2, tones) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x1 + dx * t;
      const cy = y1 + dy * t;
      const r = r1 + (r2 - r1) * t;
      if (r <= 0.75) {
        const ix = Math.round(cx);
        const iy = Math.round(cy);
        if (ix >= 1 && ix <= CELL_W - 2 && iy >= 1 && iy <= CELL_H - 2) {
          ctx.fillStyle = tones.base;
          ctx.fillRect(ix, iy, 1, 1);
        }
        continue;
      }
      const ri = Math.max(1, Math.round(r));
      const ix0 = Math.round(cx);
      const iy0 = Math.round(cy);
      for (let oy = -ri; oy <= ri; oy++) {
        const py = iy0 + oy;
        if (py < 1 || py > CELL_H - 2) continue;
        const ny = oy / ri;
        const hw = Math.round(ri * Math.sqrt(Math.max(0, 1 - ny * ny)));
        const xl = Math.max(1, ix0 - hw);
        const xr = Math.min(CELL_W - 2, ix0 + hw);
        let col = tones.base;
        if (ny < -0.45) col = tones.rim;
        else if (ny > 0.45) col = tones.deep;
        else if (ny > 0.12) col = tones.mid;
        ctx.fillStyle = col;
        ctx.fillRect(xl, py, xr - xl + 1, 1);
      }
    }
  }

  /**
   * Vẽ chân sau chữ Z lò xo có màng bơi rộng chạm sát đáy (y = groundY)
   */
  function drawFrogHindLegSide(ctx, hipX, hipY, groundY, facingDir, tones, webTones, isBaby, liftY, hopExt) {
    const f = facingDir;
    const fy = clamp(Math.round(groundY - (liftY || 0)), 12, CELL_H - 2);
    const ext = hopExt || 0;

    // Đùi chữ Z gập cao về phía trước rồi bẻ xuống cổ chân
    const kneeX = clamp(hipX + f * (isBaby ? 4 : 6) - f * ext, 2, CELL_W - 3);
    const kneeY = hipY - (isBaby ? 2 : 3);
    const ankleX = clamp(hipX - f * (isBaby ? 3 : 5) - f * ext * 1.4, 2, CELL_W - 3);
    const ankleY = fy - 2;

    drawTaperedSegment(ctx, hipX, hipY, kneeX, kneeY, isBaby ? 3.5 : 4.8, isBaby ? 2.8 : 3.8, tones);
    drawTaperedSegment(ctx, kneeX, kneeY, ankleX, ankleY, isBaby ? 2.6 : 3.4, isBaby ? 1.6 : 2.1, tones);

    // Bàn chân màng rộng bám phẳng mặt đất tại y = fy
    const footLen = isBaby ? 7 : 10;
    const startX = f < 0 ? ankleX - footLen + 2 : ankleX - 1;
    px(ctx, clamp(startX, 1, CELL_W - 2 - footLen), fy - 2, footLen, 2, webTones.base);
    px(ctx, clamp(startX + (f < 0 ? 1 : 0), 1, CELL_W - 2 - (footLen - 1)), fy - 1, footLen - 1, 1, tones.deep);
    // Các ngón chân màng chạm đúng y = fy
    px(ctx, clamp(ankleX + f * (isBaby ? 4 : 6), 1, CELL_W - 3), fy, 2, 1, webTones.mid);
    px(ctx, clamp(ankleX + f * (isBaby ? 6 : 8), 1, CELL_W - 2), fy, 1, 1, webTones.rim);
  }

  /**
   * Vẽ chân trước chống đất chắc chắn của ếch chạm sát đáy (y = groundY)
   */
  function drawFrogFrontLegSide(ctx, shX, shY, groundY, facingDir, tones, webTones, isBaby, liftY, stepX) {
    const f = facingDir;
    const fy = clamp(Math.round(groundY - (liftY || 0)), 12, CELL_H - 2);
    const footX = clamp(Math.round(shX + f * (isBaby ? 2 : 3) + (stepX || 0)), 2, CELL_W - 3);

    drawTaperedSegment(ctx, shX, shY, footX, fy - 2, isBaby ? 2.0 : 2.7, isBaby ? 1.4 : 1.9, tones);
    // Bàn tay 3 ngón trải phẳng tại y = fy
    const w = isBaby ? 4 : 6;
    const sx = f < 0 ? footX - w + 1 : footX - 1;
    px(ctx, clamp(sx, 1, CELL_W - 2 - w), fy - 1, w, 2, tones.mid);
    px(ctx, clamp(footX + f * (isBaby ? 2 : 3), 1, CELL_W - 2), fy, 1, 1, webTones.rim);
  }

  /**
   * Dựng hình Ếch Khổng Lồ góc ngang (Left / Right) — Chân & mắt xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 46 -> 1px outline tại y = 47 (footGap = 0)
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      // Nằm bẹp duỗi chân màng về sau, mắt X, thè đầu lưỡi hồng
      const cx = Math.round(CELL_W * 0.50);
      const cy = groundY - (isBaby ? 6 : 8);
      drawFrogHindLegSide(ctx, cx - f * (isBaby ? 7 : 10), cy + 2, groundY, f, p.bodyFar, p.webFar, isBaby, 0, 4);
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 5.5 : 7.0, p.body, -f * 0.25);
      drawOrganicEllipse(ctx, cx + f * 3, cy + 3, isBaby ? 8 : 11, isBaby ? 2.5 : 3.2, p.sac, -f * 0.2);
      drawFrogHindLegSide(ctx, cx - f * (isBaby ? 5 : 8), cy + 3, groundY, f, p.body, p.web, isBaby, 0, 5);
      drawFrogFrontLegSide(ctx, cx + f * (isBaby ? 8 : 11), cy + 2, groundY, f, p.body, p.web, isBaby, 0, 2);
      // Mắt nhắm X & đầu lưỡi hồng thè ra
      const ex = clamp(cx + f * (isBaby ? 7 : 10), 2, CELL_W - 4);
      px(ctx, ex, cy - 3, 2, 1, p.outline);
      px(ctx, ex + 1, cy - 2, 1, 1, p.outline);
      const tx = clamp(cx + f * (isBaby ? 13 : 17), 2, CELL_W - 4);
      px(ctx, tx, cy + 2, 3, 2, p.tongue.base);
      px(ctx, tx + (f < 0 ? 0 : 2), cy + 3, 1, 1, p.tongue.rim);
      return;
    }

    const hopLift = (pose.legNear && pose.legNear.y < -0.5) ? Math.min(4, Math.round(-pose.legNear.y * 1.4)) : 0;
    const atkLean = pose.isAtk ? Math.round(pose.strike * 2.5 - pose.anticipation * 2.0) : 0;
    const cx = Math.round(CELL_W * 0.48 + f * atkLean);
    const cy = Math.round((isBaby ? 32 : 29) + breathY * 0.7 - hopLift);

    // 1. Chân sau & chân trước phía xa (tối hơn 21%, lệch pha +5px)
    const hipX = cx - f * (isBaby ? 6 : 9);
    const hipY = cy + (isBaby ? 3 : 4);
    const shX = cx + f * (isBaby ? 7 : 10);
    const shY = cy + (isBaby ? 3 : 4);

    drawFrogHindLegSide(ctx, hipX + f * 5, hipY - 1, groundY, f, p.bodyFar, p.webFar, isBaby, hopLift, hopLift > 0 ? 3 : 0);
    drawFrogFrontLegSide(ctx, shX + f * 5, shY - 1, groundY, f, p.bodyFar, p.webFar, isBaby, hopLift * 0.6, 0);

    // 2. Mắt lồi phía xa (tối hơn 21%, lệch pha)
    const headX = cx + f * (isBaby ? 8 : 11);
    const headY = cy - (isBaby ? 4 : 5);
    drawOrganicEllipse(ctx, clamp(headX + f * 4, 3, CELL_W - 4), headY - (isBaby ? 3 : 4), isBaby ? 2.6 : 3.2, isBaby ? 2.4 : 3.0, p.bodyFar, -f * 0.2);

    // 3. Thân ếch bè dốc mượt 4 sắc độ + bóng lưng ẩm ướt + đốm vàng rêu
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 17.5, isBaby ? 8.2 : 10.6, p.body, -f * 0.35);
    // Gò lưng nối đầu tạo dáng ếch Beelzebufo hầm hố
    drawOrganicEllipse(ctx, cx + f * (isBaby ? 4 : 6), cy - (isBaby ? 2.5 : 3.5), isBaby ? 9 : 12, isBaby ? 6.0 : 7.8, p.body, -f * 0.35);

    // Bụng & túi thanh quản vàng kem phồng theo nhịp thở (Đực phồng lớn & sáng hơn)
    const sacPuff = (isMale ? 1.2 : 0.7) + Math.max(0, -breathY) * 1.1 + (pose.isAtk ? pose.anticipation * 1.8 : 0);
    drawOrganicEllipse(
      ctx,
      cx + f * (isBaby ? 7 : 10),
      cy + (isBaby ? 3.5 : 4.5) + sacPuff * 0.4,
      (isBaby ? 6.5 : 8.5) + sacPuff * 0.7,
      (isBaby ? 3.2 : 4.2) + sacPuff * 0.6,
      p.sac,
      -f * 0.2
    );

    // Hoa văn đốm đầm lầy & gờ da ẩm trên lưng
    const spots = isBaby
      ? [[-4, -3], [1, -4], [-1, 0]]
      : [[-8, -2], [-3, -5], [2, -6], [-5, 1], [1, -1]];
    for (let i = 0; i < spots.length; i++) {
      const sx = clamp(cx + spots[i][0] * f, 2, CELL_W - 4);
      const sy = clamp(cy + spots[i][1], 2, CELL_H - 4);
      px(ctx, sx, sy, 2, 2, p.spotDark.mid);
      px(ctx, sx, sy, 1, 1, p.sac.base);
    }
    // Ánh bóng ẩm ướt 1px dọc sống lưng
    px(ctx, clamp(cx - f * 2, 2, CELL_W - 5), clamp(cy - (isBaby ? 7 : 9), 2, CELL_H - 4), 4, 1, p.elemGlow || p.body.rim);

    // 4. Miệng rộng & Đòn Phóng Lưỡi Quét Ngang 3 pha
    const mouthX = clamp(headX + f * (isBaby ? 6 : 8), 2, CELL_W - 3);
    const mouthY = cy + (isBaby ? 1 : 1);
    const mouthOpen = pose.isAtk ? clamp(Math.round(pose.anticipation * 2.5 + pose.strike * 4.5), 0, 5) : 0;

    if (mouthOpen > 0) {
      const mW = isBaby ? 5 : 7;
      const mx0 = f < 0 ? mouthX : mouthX - mW;
      px(ctx, clamp(mx0, 2, CELL_W - 2 - mW), mouthY - 1, mW, mouthOpen + 1, p.mouthInner);
    } else {
      // Nét cười rộng đặc trưng của ếch
      const mW = isBaby ? 6 : 8;
      const mx0 = f < 0 ? mouthX : mouthX - mW;
      px(ctx, clamp(mx0, 2, CELL_W - 2 - mW), mouthY, mW, 1, p.outline);
    }

    // Lưỡi hồng dính phóng vút ra khi Strike!
    if (pose.isAtk && pose.strike > 0.15) {
      const tongueLen = Math.round((isBaby ? 11 : 16) * pose.strike);
      const tTipX = clamp(mouthX + f * tongueLen, 2, CELL_W - 3);
      const tTipY = clamp(mouthY + Math.round(Math.sin(pose.strike * Math.PI) * -2), 4, CELL_H - 6);
      drawTaperedSegment(ctx, mouthX, mouthY, tTipX, tTipY, 1.8, 1.3, p.tongue);
      // Đầu lưỡi phình tròn dính + giọt dịch gây mê
      drawOrganicEllipse(ctx, tTipX, tTipY, 2.2, 2.0, p.tongue, -f * 0.2);
      px(ctx, clamp(tTipX + f * 1, 1, CELL_W - 2), clamp(tTipY - 2, 1, CELL_H - 2), 1, 1, p.elemGlow || '#fff4cc');
      px(ctx, clamp(tTipX - f * 1, 1, CELL_W - 2), clamp(tTipY + 2, 1, CELL_H - 2), 1, 1, p.elemGlow || '#c2ff70');
    }

    // 5. Mắt lồi phía gần nhô cao trên đỉnh đầu (Con non mắt to 2 đốm sáng + má hồng)
    const eyeCx = clamp(headX + f * (isBaby ? 0 : 1), 3, CELL_W - 4);
    const eyeCy = headY - (isBaby ? 3 : 4);
    drawOrganicEllipse(ctx, eyeCx, eyeCy, isBaby ? 3.2 : 3.8, isBaby ? 3.0 : 3.5, p.body, -f * 0.3);

    if (pose.isBlink) {
      px(ctx, eyeCx - 1, eyeCy, 3, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeCx - 1, eyeCy - 1, 3, 3, '#141a14');
      px(ctx, eyeCx - 1, eyeCy - 1, 1, 1, '#ffffff');
      px(ctx, eyeCx + 1, eyeCy + 1, 1, 1, '#ffffff');
      px(ctx, clamp(eyeCx + f * 1, 2, CELL_W - 4), eyeCy + 3, 2, 1, p.cheek);
    } else {
      px(ctx, eyeCx - 1, eyeCy - 1, 3, 3, p.eyeIris);
      px(ctx, eyeCx - 1, eyeCy, 3, 1, p.eyePupil); // đồng tử ngang đặc trưng loài ếch
      px(ctx, eyeCx + (f < 0 ? 1 : -1), eyeCy - 1, 1, 1, '#ffffff');
    }

    // 6. Chân sau chữ Z & chân trước phía gần bám đất chuẩn y = 46 (footGap = 0)
    drawFrogHindLegSide(ctx, hipX, hipY, groundY, f, p.body, p.web, isBaby, hopLift, hopLift > 0 ? 3 : 0);
    drawFrogFrontLegSide(ctx, shX, shY, groundY, f, p.body, p.web, isBaby, hopLift * 0.5, 0);
  }

  /**
   * Dựng hình Ếch Khổng Lồ góc Chính diện (Down) — Túi thanh quản vàng kem nổi bật & đôi mắt lồi 2 bên đỉnh đầu
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 7;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 6 : 7.5, p.body, -0.2);
      px(ctx, cx - 15, groundY - 2, 7, 3, p.web.mid);
      px(ctx, cx + 9, groundY - 2, 7, 3, p.web.mid);
      px(ctx, cx - 7, cy - 4, 2, 1, p.outline);
      px(ctx, cx + 5, cy - 4, 2, 1, p.outline);
      px(ctx, cx - 1, cy + 3, 3, 4, p.tongue.base);
      return;
    }

    const hopLift = (pose.legNear && pose.legNear.y < -0.5) ? Math.min(4, Math.round(-pose.legNear.y * 1.4)) : 0;
    const cy = Math.round((isBaby ? 31 : 28) + breathY * 0.7 - hopLift);

    // 1. Cặp đùi sau chữ Z gấp phồng 2 bên hông + bàn chân màng bám đất tại y = 46
    for (let s = -1; s <= 1; s += 2) {
      const hx = cx + s * (isBaby ? 11 : 15);
      drawOrganicEllipse(ctx, hx, cy + 4, isBaby ? 4.5 : 6.0, isBaby ? 5.5 : 7.2, p.bodyFar, s * 0.25);
      const fy = clamp(groundY - hopLift, 12, groundY);
      px(ctx, clamp(hx + s * 1 - 3, 1, CELL_W - 8), fy - 2, 7, 2, p.web.base);
      px(ctx, clamp(hx + s * 1 - 3, 1, CELL_W - 8), fy, 7, 1, p.web.mid);
    }

    // 2. Thân ếch bè rộng 4 sắc độ
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 12.5 : 16.5, isBaby ? 9.0 : 11.5, p.body, -0.25);

    // Túi thanh quản vàng kem tròn phồng giữa cổ
    const sacPuff = (isMale ? 1.5 : 0.7) + Math.max(0, -breathY) * 1.1;
    drawOrganicEllipse(ctx, cx, cy + (isBaby ? 4.5 : 5.5), (isBaby ? 7.5 : 10.0) + sacPuff, (isBaby ? 4.2 : 5.5) + sacPuff * 0.6, p.sac, -0.15);

    // Đốm đầm lầy trên trán & lưng
    px(ctx, cx - 4, cy - 6, 2, 2, p.spotDark.mid);
    px(ctx, cx + 3, cy - 5, 2, 2, p.spotDark.mid);
    px(ctx, cx - 1, cy - 8, 3, 1, p.elemGlow || p.body.rim);

    // 3. Cặp chân trước chống vững phía trước chạm y = 46
    for (let s = -1; s <= 1; s += 2) {
      const fx = cx + s * (isBaby ? 7 : 9);
      const fy = clamp(groundY - Math.round(hopLift * 0.5), 12, groundY);
      drawTaperedSegment(ctx, fx, cy + 5, fx, fy - 2, isBaby ? 2.0 : 2.7, isBaby ? 1.4 : 1.9, p.body);
      px(ctx, fx - 2, fy - 1, 5, 2, p.body.mid);
      px(ctx, fx - 2, fy, 5, 1, p.web.base);
    }

    // 4. Đôi mắt lồi cỡ lớn nhô cao 2 bên đỉnh đầu
    const eyeOff = isBaby ? 6 : 8;
    const eyeY = cy - (isBaby ? 8 : 10);
    for (let s = -1; s <= 1; s += 2) {
      const ex = cx + s * eyeOff;
      drawOrganicEllipse(ctx, ex, eyeY, isBaby ? 3.4 : 4.0, isBaby ? 3.2 : 3.8, p.body, -0.25);
      if (pose.isBlink) {
        px(ctx, ex - 1, eyeY, 3, 1, p.outline);
      } else if (isBaby) {
        px(ctx, ex - 1, eyeY - 1, 3, 3, '#141a14');
        px(ctx, ex - 1, eyeY - 1, 1, 1, '#ffffff');
        px(ctx, ex + 1, eyeY + 1, 1, 1, '#ffffff');
        px(ctx, ex - 1, eyeY + 3, 2, 1, p.cheek);
      } else {
        px(ctx, ex - 1, eyeY - 1, 3, 3, p.eyeIris);
        px(ctx, ex - 1, eyeY, 3, 1, p.eyePupil);
        px(ctx, ex - 1, eyeY - 1, 1, 1, '#ffffff');
      }
    }

    // 5. Miệng rộng chính diện & lưỡi phóng thẳng xuống khi Strike
    const mW = isBaby ? 10 : 14;
    if (pose.isAtk && pose.strike > 0.15) {
      px(ctx, cx - Math.round(mW * 0.45), cy + 1, Math.round(mW * 0.9), 4, p.mouthInner);
      const tEndY = clamp(cy + 3 + Math.round((isBaby ? 9 : 13) * pose.strike), 8, groundY - 1);
      drawTaperedSegment(ctx, cx, cy + 2, cx, tEndY, 2.0, 1.5, p.tongue);
      drawOrganicEllipse(ctx, cx, tEndY, 2.4, 2.0, p.tongue, -0.2);
      px(ctx, cx - 2, tEndY, 1, 1, p.elemGlow || '#fff4cc');
      px(ctx, cx + 2, tEndY, 1, 1, p.elemGlow || '#c2ff70');
    } else {
      px(ctx, cx - Math.round(mW * 0.5), cy + 1, mW, 1, p.outline);
    }
  }

  /**
   * Dựng hình Ếch Khổng Lồ góc Từ sau (Up) — Yên đặt giữa lưng, 2 mắt lồi phía trước & 2 đùi chữ Z phía sau
   */
  function renderBackView(ctx, pose, p, isBaby) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 7;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 6 : 7.5, p.body, 0.2);
      px(ctx, cx - 15, groundY - 2, 7, 3, p.web.mid);
      px(ctx, cx + 9, groundY - 2, 7, 3, p.web.mid);
      return;
    }

    const hopLift = (pose.legNear && pose.legNear.y < -0.5) ? Math.min(4, Math.round(-pose.legNear.y * 1.4)) : 0;
    const cy = Math.round((isBaby ? 31 : 28) + breathY * 0.7 - hopLift);

    // 1. Đôi mắt lồi nhô lên phía trước đỉnh đầu
    const eyeOff = isBaby ? 6 : 8;
    const eyeY = cy - (isBaby ? 8 : 10);
    drawOrganicEllipse(ctx, cx - eyeOff, eyeY, isBaby ? 3.0 : 3.6, isBaby ? 2.8 : 3.4, p.bodyFar, 0.2);
    drawOrganicEllipse(ctx, cx + eyeOff, eyeY, isBaby ? 3.0 : 3.6, isBaby ? 2.8 : 3.4, p.bodyFar, 0.2);

    // 2. Thân lưng rộng 4 sắc độ + sống lưng sáng ẩm + đốm đầm lầy
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 12.5 : 16.5, isBaby ? 9.0 : 11.5, p.body, 0.2);
    px(ctx, cx - 1, cy - 7, 3, isBaby ? 10 : 14, p.body.rim);
    px(ctx, cx - 6, cy - 3, 2, 2, p.spotDark.mid);
    px(ctx, cx + 5, cy - 3, 2, 2, p.spotDark.mid);
    px(ctx, cx - 5, cy + 3, 2, 2, p.spotDark.deep);
    px(ctx, cx + 4, cy + 3, 2, 2, p.spotDark.deep);
    if (p.elemGlow) {
      px(ctx, cx, cy - 6, 1, 8, p.elemGlow);
    }

    // 3. Cặp đùi chữ Z cơ bắp phía sau & bàn chân màng rộng bám đất tại y = 46
    for (let s = -1; s <= 1; s += 2) {
      const hx = cx + s * (isBaby ? 10 : 14);
      drawOrganicEllipse(ctx, hx, cy + 4, isBaby ? 4.8 : 6.2, isBaby ? 5.6 : 7.4, p.body, s * 0.2);
      const fy = clamp(groundY - hopLift, 12, groundY);
      drawTaperedSegment(ctx, hx, cy + 8, hx + s * 1, fy - 2, isBaby ? 2.4 : 3.2, isBaby ? 1.6 : 2.1, p.body);
      px(ctx, clamp(hx + s * 1 - 3, 1, CELL_W - 8), fy - 2, 7, 2, p.web.base);
      px(ctx, clamp(hx + s * 1 - 3, 1, CELL_W - 8), fy, 7, 1, p.web.mid);
    }
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderGiantFrogPose(ctx, dir, pose, pal) {
    const p = resolvePalette(pal);
    const isBaby = !!(
      (pose && pose.isBaby) ||
      (pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv' || pal.stage === 'baby'))
    );
    const sexRaw = (pose && pose.sex) || (pal && (pal.sex || pal.gender)) || 'M';
    const isMale = (sexRaw === 'M' || sexRaw === 'male' || sexRaw === '♂');

    if (dir === 'left') {
      renderSideView(ctx, -1, pose, p, isBaby, isMale);
    } else if (dir === 'right') {
      renderSideView(ctx, 1, pose, p, isBaby, isMale);
    } else if (dir === 'up') {
      renderBackView(ctx, pose, p, isBaby);
    } else {
      renderFrontView(ctx, pose, p, isBaby, isMale);
    }
  }

  /**
   * Áp viền pixel 1px sắc nét & hitFlash qua Offscreen Scratch Canvas tái sử dụng (0% shadowBlur)
   */
  function blitLiveWithOutline(ctx, tf, pal, flashAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const outlineCol = (pal && pal.outline) || '#122918';

    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = outlineCol;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (flashAlpha > 0.02) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = 'rgba(255,255,255,' + clamp(flashAlpha, 0, 0.85).toFixed(2) + ')';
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
    down:  toAnchor(34, 21),
    up:    toAnchor(34, 18),
    left:  toAnchor(22, 22),
    right: toAnchor(46, 22)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(34, 25),
    up:    toAnchor(34, 28),
    left:  toAnchor(34, 23),
    right: toAnchor(34, 23)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(34, 30),
    up:    toAnchor(34, 15),
    left:  toAnchor(14, 30),
    right: toAnchor(54, 30)
  };

  const GIANT_FROG_MODEL = {
    id: 'giant_frog',
    name: 'Ếch Khổng Lồ',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 38,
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
        isBlink: false,
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        legFar: frameName === 'walk_a' ? { x: -2.0, y: -2.2 } : (frameName === 'walk_b' ? { x: 2.0, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.0, y: -2.2 } : (frameName === 'walk_b' ? { x: -2.0, y: 0 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderGiantFrogPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && tf.attackPhase) || {};
      const limbs = (tf && tf.limbs) || [];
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
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 },
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderGiantFrogPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[GIANT_FROG_MODEL.id] = GIANT_FROG_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);