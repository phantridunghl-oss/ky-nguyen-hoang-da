/**
 * Đường dẫn lưu file: data/models/model_giant_beaver.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #25 (Hệ Nước / Bờ Sông — Hải Ly Khổng Lồ Castoroides)
 * Loài: Hải Ly Khổng Lồ (id: 'giant_beaver') — Hệ Nước/Bờ Sông | SizeTier 1 | Tier Small | Herbivore | Vua Farm Gỗ
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 72x48 -> 72x48px đúng tầm vóc Hải Ly khổng lồ Castoroides thân tròn đẫy đà: đuôi mái chèo dẹt
 *   to bản vân vảy lưới xám chì đặc trưng, cặp răng cửa đốn gỗ màu cam ngà (#ffb85c) dưới đôi má kem phúng phính
 *   (#e0c29b), bộ lông nâu hạt dẻ chống thấm (#8f613b) có nếp lông mượt, tai tròn nhỏ và chân sau có màng bơi;
 *   0% khối hộp chữ nhật thô.
 * - Phối màu nâu hạt dẻ (#8f613b) + má/bụng kem (#e0c29b) + răng cửa cam ngà & đuôi mái chèo xám lưới độc nhất,
 *   đổ bóng 4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân & tai phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Cạp Đốn Gỗ & Đập Đuôi Mái Chèo 3 pha (Anticipation -> Strike lao cạp răng cửa kèm tia dăm gỗ/nước -> Recoil),
 *   4 bàn chân chạm sát đáy khung vẽ (y = 46 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor / spineAnchor /
 *   saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên giữa lưng không đội lên đầu, down đầu đè mũi yên).
 * - Hỗ trợ đầy đủ Hải Ly Con dễ thương (isBaby: thân bầu bĩnh, mắt to 2 đốm sáng, má hồng, răng thỏ nhỏ xinh),
 *   dị hình Đực/Cái (Đực đuôi chèo rộng & răng cửa dài khỏe hơn), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 72;
  const CELL_H = 48;
  const DISPLAY_W = 72;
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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 143, g: 97, b: 59 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 143, g: 97, b: 59 };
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
      rim: mixHex(baseHex, '#fff4e0', rimMix != null ? rimMix : 0.30),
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
    const baseHex = src.body || src.primary || src.color || '#8f613b';
    const accentHex = src.accent || src.secondary || '#e0c29b';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.28, 0.79, 0.56);
    const bodyFar = darken4Tones(body, 0.79);
    const furDark = make4Tones(mixHex(baseHex, '#382112', 0.45), 0.16, 0.78, 0.55);
    const belly = make4Tones(accentHex, 0.30, 0.84, 0.66);
    const paw = make4Tones(mixHex(baseHex, '#362721', 0.52), 0.20, 0.78, 0.54);
    const pawFar = darken4Tones(paw, 0.79);
    const tail = make4Tones('#544c50', 0.26, 0.78, 0.54);
    const tooth = make4Tones('#ffb85c', 0.36, 0.82, 0.62);
    const nose = '#261a16';
    const eyeDark = '#1a1210';
    const outline = src.outline || '#24160e';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      body, bodyFar, furDark, belly, paw, pawFar, tail, tooth, nose,
      eyeDark, outline, elemType, elemGlow,
      cheek: '#f58c9b'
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
   * Vẽ đoạn chân thuôn mượt 4 sắc độ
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
   * Vẽ Đuôi Mái Chèo Dẹt Vân Vảy Lưới (Cross-Hatched Paddle Tail) góc ngang
   */
  function drawPaddleTailSide(ctx, baseX, baseY, facingDir, p, isBaby, isMale, tail0, tail1, isAtk, strike) {
    const b = -facingDir; // hướng kéo đuôi
    const len = isBaby ? 12 : (isMale ? 19 : 17);
    const halfH = isBaby ? 2.8 : (isMale ? 4.4 : 3.8);
    const swayY = (tail0 ? tail0.dy * 0.5 : 0) + (tail1 ? tail1.dy * 0.7 : 0) + (isAtk ? Math.round(-strike * 3) : 0);

    for (let i = 0; i <= len; i++) {
      const t = i / Math.max(1, len);
      const x = clamp(Math.round(baseX + b * i), 2, CELL_W - 3);
      // Hình mái chèo: hẹp ở gốc, phình rộng ở 60-85%, bo tròn ở chóp
      const widthCurve = Math.sin(Math.pow(t, 0.78) * Math.PI);
      const colH = Math.max(1, Math.round(halfH * (0.35 + 0.85 * widthCurve)));
      const cy = clamp(Math.round(baseY + t * 3 + swayY * t), 6, CELL_H - 4);

      for (let oy = -colH; oy <= colH; oy++) {
        const py = clamp(cy + oy, 2, CELL_H - 3);
        const ny = oy / Math.max(1, colH);
        const isGrid = (((i + py) % 3) === 0) || (((i - py + 30) % 3) === 0);
        let col = p.tail.base;
        if (ny < -0.55) col = p.tail.rim;
        else if (ny > 0.55) col = p.tail.deep;
        else if (isGrid) col = p.tail.mid;
        ctx.fillStyle = col;
        ctx.fillRect(x, py, 1, 1);
      }
    }
  }

  /**
   * Vẽ chân Hải Ly chắc chắn bám đất chạm sát đáy (y = groundY = 46)
   */
  function drawBeaverFootSide(ctx, hipX, hipY, groundY, facingDir, legTones, pawTones, isBaby, isHind, liftY, stepX) {
    const f = facingDir;
    const fy = clamp(Math.round(groundY - (liftY || 0)), 14, CELL_H - 2);
    const fx = clamp(Math.round(hipX + (stepX || 0)), 3, CELL_W - 4);

    drawTaperedSegment(ctx, hipX, hipY, fx, fy - 2, isBaby ? 2.4 : (isHind ? 3.4 : 2.8), isBaby ? 1.5 : 2.0, legTones);

    // Bàn chân sau có màng rộng hơn chân trước, chạm chuẩn y = fy
    const footLen = isBaby ? (isHind ? 6 : 4) : (isHind ? 8 : 6);
    const sx = f < 0 ? fx - footLen + 2 : fx - 1;
    px(ctx, clamp(sx, 1, CELL_W - 2 - footLen), fy - 2, footLen, 2, pawTones.base);
    px(ctx, clamp(sx + (f < 0 ? 1 : 0), 1, CELL_W - 2 - (footLen - 1)), fy, footLen - 1, 1, pawTones.deep);
    px(ctx, clamp(fx + f * (footLen - 2), 1, CELL_W - 2), fy, 1, 1, pawTones.rim);
  }

  /**
   * Dựng hình Hải Ly Khổng Lồ góc ngang (Left / Right) — Chân & tai xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 46 -> 1px outline tại y = 47 (footGap = 0)
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cx = Math.round(CELL_W * 0.52);
      const cy = groundY - (isBaby ? 7 : 8);
      drawPaddleTailSide(ctx, cx - f * (isBaby ? 10 : 13), cy + 2, f, p, isBaby, isMale, { dx: 0, dy: 2 }, { dx: 0, dy: 3 }, false, 0);
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 6.5 : 8.0, p.body, -f * 0.25);
      drawOrganicEllipse(ctx, cx + f * 2, cy + 3, isBaby ? 8 : 11, isBaby ? 3 : 4, p.belly, -f * 0.2);
      drawBeaverFootSide(ctx, cx - f * 6, cy + 3, groundY, f, p.body, p.paw, isBaby, true, 0, 0);
      drawBeaverFootSide(ctx, cx + f * 7, cy + 3, groundY, f, p.body, p.paw, isBaby, false, 0, 0);
      // Đầu hạ thấp lộ răng cửa & mắt X
      const hx = cx + f * (isBaby ? 11 : 15);
      drawOrganicEllipse(ctx, hx, cy + 1, isBaby ? 5.5 : 6.8, isBaby ? 4.8 : 5.8, p.body, -f * 0.2);
      px(ctx, clamp(hx + f * 4, 2, CELL_W - 3), cy + 4, 2, 3, p.tooth.base);
      const ex = clamp(hx + f * 1, 2, CELL_W - 4);
      px(ctx, ex, cy - 1, 2, 1, p.outline);
      px(ctx, ex + 1, cy, 1, 1, p.outline);
      return;
    }

    const atkPush = pose.isAtk ? Math.round(pose.strike * 3.5 - pose.anticipation * 2.0) : 0;
    const stepA = pose.legFar ? Math.round(pose.legFar.x * 1.2) : 0;
    const liftA = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const stepB = pose.legNear ? Math.round(pose.legNear.x * 1.2) : 0;
    const liftB = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;

    const cx = Math.round(CELL_W * 0.52 + f * atkPush);
    const cy = Math.round((isBaby ? 32 : 29) + breathY * 0.6);

    // 1. Hai chân phía xa (tối hơn 21%, lệch pha +5px)
    const hindX = cx - f * (isBaby ? 6 : 9);
    const frontX = cx + f * (isBaby ? 6 : 9);
    drawBeaverFootSide(ctx, hindX + f * 5, cy + 4, groundY, f, p.bodyFar, p.pawFar, isBaby, true, liftA, stepA);
    drawBeaverFootSide(ctx, frontX + f * 5, cy + 4, groundY, f, p.bodyFar, p.pawFar, isBaby, false, liftB, stepB);

    // 2. Đuôi mái chèo dẹt vân lưới vảy
    drawPaddleTailSide(
      ctx,
      cx - f * (isBaby ? 9 : 13),
      cy + (isBaby ? 3 : 4),
      f,
      p,
      isBaby,
      isMale,
      pose.tail0,
      pose.tail1,
      pose.isAtk,
      pose.strike
    );

    // 3. Thân lông nâu hạt dẻ tròn đẫy đà 4 sắc độ + bụng kem
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 12.5 : 16.5, isBaby ? 8.5 : 11.0, p.body, -f * 0.35);
    drawOrganicEllipse(ctx, cx + f * 2, cy + (isBaby ? 4.2 : 5.5), isBaby ? 8.5 : 11.5, isBaby ? 3.5 : 4.5, p.belly, -f * 0.2);

    // Vệt nếp lông mượt & bóng lưng
    for (let k = -2; k <= 1; k++) {
      px(ctx, clamp(cx + k * (isBaby ? 4 : 5), 2, CELL_W - 4), clamp(cy - (isBaby ? 5 : 7), 2, CELL_H - 4), 3, 1, p.furDark.mid);
    }
    if (p.elemGlow) {
      px(ctx, cx - 2, cy - (isBaby ? 8 : 10), 4, 1, p.elemGlow);
    }

    // 4. Hai chân phía gần (bám sát đất tại y = 46 -> footGap = 0)
    drawBeaverFootSide(ctx, hindX, cy + 4, groundY, f, p.body, p.paw, isBaby, true, liftB, stepB);
    drawBeaverFootSide(ctx, frontX, cy + 4, groundY, f, p.body, p.paw, isBaby, false, liftA, stepA);

    // 5. Đầu Hải Ly tròn bụ bẫm + Tai tròn xa/gần + Má kem phúng phính + Cặp Răng Cửa Đốn Gỗ
    const headX = clamp(cx + f * (isBaby ? 11 : 15) + (pose.glanceX || 0), 8, CELL_W - 9);
    const headY = clamp(cy - (isBaby ? 2 : 3) + (pose.glanceY || 0), 8, CELL_H - 12);

    // Tai tròn phía xa (tối hơn 21%, lệch pha)
    drawOrganicEllipse(ctx, clamp(headX + f * 1, 2, CELL_W - 3), headY - (isBaby ? 5 : 6), 2.0, 2.0, p.bodyFar, -f * 0.2);

    // Đầu chính
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 6.5 : 8.2, isBaby ? 5.8 : 7.0, p.body, -f * 0.35);
    // Má kem phúng phính (chubby muzzle cheeks)
    drawOrganicEllipse(ctx, clamp(headX + f * (isBaby ? 3 : 4), 2, CELL_W - 3), headY + (isBaby ? 2 : 2.5), isBaby ? 3.8 : 4.8, isBaby ? 2.8 : 3.4, p.belly, -f * 0.2);

    // Tai tròn phía gần
    drawOrganicEllipse(ctx, clamp(headX - f * (isBaby ? 3 : 4), 2, CELL_W - 3), headY - (isBaby ? 5 : 6), isBaby ? 2.2 : 2.6, isBaby ? 2.2 : 2.6, p.body, -f * 0.3);
    px(ctx, clamp(headX - f * (isBaby ? 3 : 4), 2, CELL_W - 3), headY - (isBaby ? 5 : 6), 1, 1, p.belly.mid);

    // Mũi đen nhỏ xinh
    const noseX = clamp(headX + f * (isBaby ? 6 : 8), 2, CELL_W - 3);
    px(ctx, noseX, headY, 2, 2, p.nose);
    px(ctx, noseX, headY, 1, 1, '#5c4a44');

    // Cặp răng cửa đốn gỗ khổng lồ màu cam ngà (#ffb85c) — Đực dài khỏe hơn; Con non nhỏ xinh
    const toothLen = isBaby ? 2 : (isMale ? 5 : 4);
    const toothOpen = pose.isAtk ? Math.round(pose.strike * 2) : 0;
    const tx = clamp(headX + f * (isBaby ? 5 : 7), 2, CELL_W - 3);
    px(ctx, tx, headY + 3 + toothOpen, 2, toothLen, p.tooth.base);
    px(ctx, tx, headY + 3 + toothOpen, 1, toothLen, p.tooth.rim);

    // Mắt (Hải Ly con mắt to 2 đốm sáng + má hồng; Trưởng thành mắt đen bóng 1px specular)
    const eyeX = clamp(headX + f * (isBaby ? 2 : 3), 2, CELL_W - 4);
    const eyeY = headY - 2;
    if (pose.isBlink) {
      px(ctx, eyeX, eyeY + 1, isBaby ? 3 : 2, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 3, p.eyeDark);
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 1, 1, '#ffffff');
      px(ctx, eyeX + (f < 0 ? 1 : 2), eyeY + 1, 1, 1, '#ffffff');
      px(ctx, clamp(eyeX + f * 1, 2, CELL_W - 4), eyeY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, eyeX, eyeY, 2, 2, p.eyeDark);
      px(ctx, eyeX + (f < 0 ? 1 : 0), eyeY, 1, 1, '#ffffff');
    }

    // Hiệu ứng tia dăm gỗ / nước bắn khi Cạp Đốn Gỗ (Strike)
    if (pose.isAtk && pose.strike > 0.25) {
      const fxX = clamp(tx + f * 3, 1, CELL_W - 3);
      const fxY = clamp(headY + 3, 2, CELL_H - 6);
      const chipCol = p.elemGlow || '#ffe599';
      px(ctx, fxX, fxY - 2, 2, 1, chipCol);
      px(ctx, clamp(fxX + f * 1, 1, CELL_W - 3), fxY + 1, 2, 1, p.tooth.rim);
      px(ctx, fxX, fxY + 3, 1, 1, '#ffffff');
    }
  }

  /**
   * Dựng hình Hải Ly Khổng Lồ góc Chính diện (Down) — Đôi má kem phúng phính & 2 răng cửa cam ngà nổi bật
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 8;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 11 : 14, isBaby ? 6.5 : 8, p.body, -0.2);
      px(ctx, cx - 10, groundY - 2, 5, 3, p.paw.mid);
      px(ctx, cx + 6, groundY - 2, 5, 3, p.paw.mid);
      px(ctx, cx - 2, cy + 4, 2, 3, p.tooth.base);
      px(ctx, cx + 1, cy + 4, 2, 3, p.tooth.base);
      px(ctx, cx - 5, cy - 2, 2, 1, p.outline);
      px(ctx, cx + 3, cy - 2, 2, 1, p.outline);
      return;
    }

    const stepL = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const stepR = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;
    const cy = Math.round((isBaby ? 31 : 28) + breathY * 0.6);

    // 1. Thân lông tròn vạm vỡ + bụng kem
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 11.5 : 15.0, isBaby ? 9.5 : 12.0, p.body, -0.25);
    drawOrganicEllipse(ctx, cx, cy + 4, isBaby ? 7.5 : 9.8, isBaby ? 5.5 : 7.0, p.belly, -0.15);

    // 2. Hai chân sau ló nhẹ hai bên & hai chân trước bám đất chuẩn y = 46
    for (let s = -1; s <= 1; s += 2) {
      const ly = clamp(groundY - (s < 0 ? stepL : stepR), 14, groundY);
      const fx = cx + s * (isBaby ? 7 : 9);
      drawTaperedSegment(ctx, fx, cy + 6, fx, ly - 2, isBaby ? 2.2 : 2.8, isBaby ? 1.5 : 2.0, p.body);
      px(ctx, fx - 2, ly - 2, 5, 2, p.paw.base);
      px(ctx, fx - 2, ly, 5, 1, p.paw.deep);
    }

    // 3. Đầu chính diện + 2 tai tròn + má kem + 2 răng cửa cam ngà
    const headX = cx + Math.round((pose.glanceX || 0) * 1.2);
    const headY = Math.round((isBaby ? 23 : 20) + breathY * 0.5);

    // 2 tai tròn trên đỉnh đầu
    drawOrganicEllipse(ctx, headX - (isBaby ? 6 : 8), headY - (isBaby ? 5 : 6), isBaby ? 2.2 : 2.6, isBaby ? 2.2 : 2.6, p.body, -0.2);
    drawOrganicEllipse(ctx, headX + (isBaby ? 6 : 8), headY - (isBaby ? 5 : 6), isBaby ? 2.2 : 2.6, isBaby ? 2.2 : 2.6, p.body, -0.2);

    drawOrganicEllipse(ctx, headX, headY, isBaby ? 7.8 : 9.8, isBaby ? 6.5 : 7.8, p.body, -0.25);

    // Đôi má kem phúng phính
    drawOrganicEllipse(ctx, headX - (isBaby ? 3 : 4), headY + 3, isBaby ? 3.2 : 4.2, isBaby ? 2.5 : 3.2, p.belly, -0.15);
    drawOrganicEllipse(ctx, headX + (isBaby ? 3 : 4), headY + 3, isBaby ? 3.2 : 4.2, isBaby ? 2.5 : 3.2, p.belly, -0.15);

    // Mũi đen tròn giữa mặt
    px(ctx, headX - 1, headY + 1, 3, 2, p.nose);
    px(ctx, headX, headY + 1, 1, 1, '#5c4a44');

    // Cặp răng cửa đôi cam ngà đặc trưng
    const toothLen = isBaby ? 2 : (isMale ? 5 : 4);
    px(ctx, headX - 2, headY + 4, 2, toothLen, p.tooth.rim);
    px(ctx, headX + 1, headY + 4, 2, toothLen, p.tooth.base);

    // Đôi mắt
    const eyeOff = isBaby ? 4 : 5;
    if (pose.isBlink) {
      px(ctx, headX - eyeOff - 1, headY - 1, 3, 1, p.outline);
      px(ctx, headX + eyeOff - 1, headY - 1, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff - 1;
        px(ctx, ex, headY - 2, 3, 3, p.eyeDark);
        px(ctx, ex, headY - 2, 1, 1, '#ffffff');
        px(ctx, ex + 2, headY, 1, 1, '#ffffff');
        px(ctx, ex, headY + 1, 2, 1, p.cheek);
      }
    } else {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff;
        px(ctx, ex - 1, headY - 2, 2, 2, p.eyeDark);
        px(ctx, ex - 1, headY - 2, 1, 1, '#ffffff');
      }
    }

    if (pose.isAtk && pose.strike > 0.25) {
      const chipCol = p.elemGlow || '#ffe599';
      px(ctx, headX - 5, headY + 7, 2, 1, chipCol);
      px(ctx, headX + 4, headY + 7, 2, 1, chipCol);
    }
  }

  /**
   * Dựng hình Hải Ly Khổng Lồ góc Từ sau (Up) — Nổi bật Đuôi Mái Chèo Dẹt Vân Lưới to bản phía trước
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 8;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 11 : 14, isBaby ? 6.5 : 8, p.body, 0.2);
      px(ctx, cx - 10, groundY - 2, 5, 3, p.paw.mid);
      px(ctx, cx + 6, groundY - 2, 5, 3, p.paw.mid);
      return;
    }

    const stepL = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const stepR = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;
    const cy = Math.round((isBaby ? 29 : 26) + breathY * 0.6);

    // 1. Đầu & 2 tai tròn nhô nhẹ phía trước lưng
    const headY = cy - (isBaby ? 8 : 10);
    drawOrganicEllipse(ctx, cx, headY, isBaby ? 6.5 : 8.0, isBaby ? 5.0 : 6.0, p.bodyFar, 0.2);
    drawOrganicEllipse(ctx, cx - (isBaby ? 5 : 7), headY - 4, 2.2, 2.2, p.bodyFar, 0.2);
    drawOrganicEllipse(ctx, cx + (isBaby ? 5 : 7), headY - 4, 2.2, 2.2, p.bodyFar, 0.2);

    // 2. Thân lưng tròn 4 sắc độ
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 11.5 : 15.0, isBaby ? 9.5 : 12.0, p.body, 0.2);
    px(ctx, cx - 3, cy - 5, 6, 1, p.furDark.mid);
    px(ctx, cx - 4, cy - 1, 8, 1, p.furDark.mid);
    if (p.elemGlow) {
      px(ctx, cx - 1, cy - 6, 3, 2, p.elemGlow);
    }

    // 3. Hai chân sau có màng bơi bám đất chuẩn y = 46
    for (let s = -1; s <= 1; s += 2) {
      const ly = clamp(groundY - (s < 0 ? stepL : stepR), 14, groundY);
      const fx = cx + s * (isBaby ? 8 : 10);
      drawTaperedSegment(ctx, fx, cy + 5, fx, ly - 2, isBaby ? 2.4 : 3.2, isBaby ? 1.6 : 2.1, p.body);
      px(ctx, fx - 3, ly - 2, 6, 2, p.paw.base);
      px(ctx, fx - 3, ly, 6, 1, p.paw.deep);
    }

    // 4. Đuôi mái chèo dẹt bản rộng vân lưới vảy vắt xuống giữa phía sau
    const tSway = pose.tail1 ? Math.round(pose.tail1.dx * 0.9) : 0;
    const tx = clamp(cx + tSway, 14, CELL_W - 15);
    const tailW = isBaby ? 4.2 : (isMale ? 6.2 : 5.4);
    const tailTop = cy + 4;
    const tailBot = groundY - 1;
    for (let y = tailTop; y <= tailBot; y++) {
      const t = (y - tailTop) / Math.max(1, tailBot - tailTop);
      const hw = Math.max(1, Math.round(tailW * (0.45 + 0.65 * Math.sin(Math.pow(t, 0.75) * Math.PI))));
      const rowX = Math.round(cx + (tx - cx) * t);
      for (let ox = -hw; ox <= hw; ox++) {
        const pxX = clamp(rowX + ox, 2, CELL_W - 3);
        const isGrid = (((pxX + y) % 3) === 0) || (((pxX - y + 30) % 3) === 0);
        let col = p.tail.base;
        if (Math.abs(ox) === hw) col = p.tail.deep;
        else if (isGrid) col = p.tail.mid;
        else if (ox < 0 && t < 0.5) col = p.tail.rim;
        ctx.fillStyle = col;
        ctx.fillRect(pxX, y, 1, 1);
      }
    }
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderGiantBeaverPose(ctx, dir, pose, pal) {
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
      renderBackView(ctx, pose, p, isBaby, isMale);
    } else {
      renderFrontView(ctx, pose, p, isBaby, isMale);
    }
  }

  /**
   * Áp viền pixel 1px sắc nét & hitFlash qua Offscreen Scratch Canvas tái sử dụng (0% shadowBlur)
   */
  function blitLiveWithOutline(ctx, tf, pal, flashAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const outlineCol = (pal && pal.outline) || '#24160e';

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
    down:  toAnchor(36, 20),
    up:    toAnchor(36, 16),
    left:  toAnchor(20, 26),
    right: toAnchor(52, 26)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(36, 24),
    up:    toAnchor(36, 26),
    left:  toAnchor(37, 23),
    right: toAnchor(35, 23)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(36, 27),
    up:    toAnchor(36, 13),
    left:  toAnchor(12, 30),
    right: toAnchor(60, 30)
  };

  const GIANT_BEAVER_MODEL = {
    id: 'giant_beaver',
    name: 'Hải Ly Khổng Lồ',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 39,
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
        isBlink: false,
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        tail0: frameName === 'walk_a' ? { dx: 1.5, dy: -1.0 } : (frameName === 'walk_b' ? { dx: -1.5, dy: 1.0 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 2.5, dy: -1.5 } : (frameName === 'walk_b' ? { dx: -2.5, dy: 1.5 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.2, y: -1.8 } : (frameName === 'walk_b' ? { x: 2.2, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.2, y: 0 } : (frameName === 'walk_b' ? { x: -2.2, y: -1.8 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderGiantBeaverPose(ctx, dir || 'right', pose, pal, shading);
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
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderGiantBeaverPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[GIANT_BEAVER_MODEL.id] = GIANT_BEAVER_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);