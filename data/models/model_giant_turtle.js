/**
 * Đường dẫn lưu file: data/models/model_giant_turtle.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #27 (Hệ Nước / Bờ Sông — Pháo Đài Rùa Carbonemys)
 * Loài: Rùa Khổng Lồ (id: 'giant_turtle') — Hệ Nước/Bờ Sông | SizeTier 2 | Tier Medium | Herbivore | Pháo Đài Mai Giáp
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 84x54 -> 98x63px đúng tầm vóc Rùa Khổng Lồ Carbonemys đồ sộ: vòm mai pháo đài ghép tấm đa giác
 *   nổi khối màu xanh ngọc rêu (#3b8a6b) viền đai xương cát (#c9b37d) có gờ gai, đầu rùa mỏ quặp (snapping beak)
 *   trên chiếc cổ cơ bắp rụt/phóng linh hoạt, 4 chân trụ bọc vảy móng xương và đuôi ngắn có gai; 0% khối hộp thô.
 * - Phối màu xanh ngọc rêu (#3b8a6b) + viền mai & yếm bụng xương cát (#c9b37d) độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), 2 chân phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Rụt Cổ Phóng Đầu Đớp Mỏ Quặp 3 pha (Anticipation rụt sâu đầu vào mai -> Strike phóng cổ đớp mạnh kèm tia
 *   va đập -> Recoil), 4 bàn chân trụ chạm sát đáy khung vẽ (y = 52 -> 0px hở đất ở cả 4 hướng), chuẩn hóa
 *   headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên chính giữa đỉnh mai
 *   không đội lên cổ/đầu, down đầu đè lên trước mũi yên).
 * - Hỗ trợ đầy đủ Rùa Con dễ thương (isBaby: mai tròn nhỏ xinh, mắt to 2 đốm sáng, má hồng), dị hình Đực/Cái
 *   (Đực gờ gai sống lưng dọc đỉnh mai nổi rõ; Cái vòm mai bo tròn rộng vững chãi), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO lật ngửa mai lộ yếm bụng xương cát, 4 chân chổng lên trời.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 84;
  const CELL_H = 54;
  const DISPLAY_W = 98;
  const DISPLAY_H = 63;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 59, g: 138, b: 107 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 59, g: 138, b: 107 };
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
      rim: mixHex(baseHex, '#f2ffe8', rimMix != null ? rimMix : 0.28),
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
    const baseHex = src.body || src.primary || src.color || '#3b8a6b';
    const accentHex = src.accent || src.secondary || '#c9b37d';
    const elemType = src.element || src.elementType || src.elem || null;

    const shell = make4Tones(baseHex, 0.28, 0.79, 0.55);
    const shellSeam = shadeHex(baseHex, 0.42);
    const skin = make4Tones(mixHex(baseHex, '#4d7055', 0.45), 0.24, 0.79, 0.56);
    const skinFar = darken4Tones(skin, 0.79);
    const rimBone = make4Tones(accentHex, 0.32, 0.82, 0.60);
    const rimBoneFar = darken4Tones(rimBone, 0.79);
    const claw = make4Tones('#e3d9bc', 0.26, 0.78, 0.54);
    const clawFar = darken4Tones(claw, 0.79);
    const eyeIris = '#ffd242';
    const eyePupil = '#131c17';
    const outline = src.outline || '#12261e';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      shell, shellSeam, skin, skinFar, rimBone, rimBoneFar,
      claw, clawFar, eyeIris, eyePupil, outline, elemType, elemGlow,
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
   * Vẽ đoạn cơ thể/cổ/chân thuôn mượt 4 sắc độ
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
   * Vẽ chân trụ bọc vảy móng cứng của Rùa Khổng Lồ chạm sát đáy (y = groundY = 52)
   */
  function drawTurtleLegSide(ctx, hipX, hipY, groundY, facingDir, skinTones, clawTones, isBaby, liftY, stepX) {
    const f = facingDir;
    const fy = clamp(Math.round(groundY - (liftY || 0)), 14, CELL_H - 2);
    const lx = clamp(Math.round(hipX + (stepX || 0)), 3, CELL_W - 4);

    drawTaperedSegment(ctx, hipX, hipY, lx, fy - 2, isBaby ? 3.2 : 4.4, isBaby ? 2.6 : 3.6, skinTones);

    // Đế bàn chân trụ vững & 3 móng xương ngắn chạm đúng y = fy
    const footW = isBaby ? 6 : 8;
    const sx = f < 0 ? lx - footW + 3 : lx - 2;
    px(ctx, clamp(sx, 1, CELL_W - 2 - footW), fy - 2, footW, 2, skinTones.mid);
    px(ctx, clamp(sx, 1, CELL_W - 2 - footW), fy, footW, 1, skinTones.deep);
    // Móng xương trước
    px(ctx, clamp(lx + f * (isBaby ? 3 : 4), 1, CELL_W - 2), fy - 1, 1, 2, clawTones.rim);
    px(ctx, clamp(lx + f * (isBaby ? 2 : 3), 1, CELL_W - 2), fy, 1, 1, clawTones.base);
  }

  /**
   * Vẽ Vòm Mai Pháo Đài Ghép Tấm Đa Giác (Domed Polygonal Fortress Shell) góc ngang
   */
  function drawFortressShellSide(ctx, cx, cy, facingDir, p, isBaby, isMale) {
    const rx = isBaby ? 14 : 21;
    const ry = isBaby ? 10 : 15;
    const rimY = cy + (isBaby ? 3 : 4);

    // Vẽ nửa vòm mai trên (từ cy - ry đến rimY)
    for (let dy = -ry; dy <= (rimY - cy); dy++) {
      const ny = dy / ry;
      const span = Math.sqrt(Math.max(0, 1 - ny * ny));
      const halfW = Math.round(rx * span);
      const py = Math.round(cy + dy);
      if (py < 2 || py > CELL_H - 3) continue;

      const xL = Math.max(2, Math.round(cx - halfW));
      const xR = Math.min(CELL_W - 3, Math.round(cx + halfW));

      for (let pxX = xL; pxX <= xR; pxX++) {
        const nx = (pxX - cx) / Math.max(1, rx);
        const shade = ny * 0.70 + nx * (-facingDir * 0.35);
        let col = p.shell.base;
        if (shade < -0.45) col = p.shell.rim;
        else if (shade > 0.42) col = p.shell.deep;
        else if (shade > 0.10) col = p.shell.mid;

        // Đường rãnh tấm mai đa giác (hexagonal scute seams)
        const cellX = Math.abs(pxX - cx);
        const isHorizSeam = (dy === -Math.round(ry * 0.45) || dy === Math.round(ry * 0.05));
        const isVertSeam = (dy < 0 && (cellX === Math.round(rx * 0.32) || cellX === Math.round(rx * 0.68)))
          || (dy >= 0 && (cellX === Math.round(rx * 0.16) || cellX === Math.round(rx * 0.52)));
        if (isHorizSeam || isVertSeam) {
          col = p.shellSeam;
        }
        ctx.fillStyle = col;
        ctx.fillRect(pxX, py, 1, 1);
      }
    }

    // Đai viền mai xương cát (#c9b37d) dày nổi khối có gờ gai
    const rimW = rx * 2 + 2;
    px(ctx, clamp(cx - rx - 1, 2, CELL_W - 2 - rimW), rimY - 1, rimW, 3, p.rimBone.base);
    px(ctx, clamp(cx - rx, 2, CELL_W - 2 - (rimW - 2)), rimY - 1, rimW - 2, 1, p.rimBone.rim);
    px(ctx, clamp(cx - rx, 2, CELL_W - 2 - (rimW - 2)), rimY + 1, rimW - 2, 1, p.rimBone.deep);

    // Yếm bụng xương cát bên dưới đai mai
    px(ctx, clamp(cx - rx + 4, 2, CELL_W - 10), rimY + 2, Math.max(8, rimW - 10), 2, p.rimBone.mid);

    // Gờ gai xương sống nhọn dọc đỉnh mai cho Con Đực (♂) hoặc điểm sáng nguyên tố
    if (isMale && !isBaby) {
      for (let k = -2; k <= 2; k++) {
        const sx = Math.round(cx + k * 7);
        const nx = (k * 7) / rx;
        const sy = Math.round(cy - ry * Math.sqrt(Math.max(0.1, 1 - nx * nx))) - 2;
        px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 4), 3, 2, p.rimBone.base);
        px(ctx, clamp(sx, 2, CELL_W - 3), clamp(sy - 1, 2, CELL_H - 4), 1, 1, p.elemGlow || p.rimBone.rim);
      }
    } else if (p.elemGlow) {
      px(ctx, cx - 2, cy - ry + 1, 5, 1, p.elemGlow);
    }
  }

  /**
   * Dựng hình Rùa Khổng Lồ góc ngang (Left / Right) — 2 chân xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 52 -> 1px outline tại y = 53 (footGap = 0)
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      // Lật ngửa mai lộ yếm bụng xương cát, 4 chân chổng lên trời, mắt nhắm X
      const cx = Math.round(CELL_W * 0.50);
      const cy = groundY - (isBaby ? 7 : 9);
      // Vòm mai lật ngược tiếp xúc mặt đất chuẩn y = 52
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 14 : 20, isBaby ? 7 : 9, p.shell, -f * 0.2);
      px(ctx, cx - (isBaby ? 13 : 19), cy - (isBaby ? 4 : 6), isBaby ? 27 : 39, 3, p.rimBone.base);
      px(ctx, cx - (isBaby ? 11 : 17), cy - (isBaby ? 6 : 8), isBaby ? 23 : 35, 2, p.rimBone.rim);
      // 4 chân ngắn chổng lên trời
      drawTaperedSegment(ctx, cx - 10, cy - 5, cx - 12, cy - 13, 2.8, 2.2, p.skinFar);
      drawTaperedSegment(ctx, cx + 10, cy - 5, cx + 12, cy - 13, 2.8, 2.2, p.skinFar);
      drawTaperedSegment(ctx, cx - 6, cy - 5, cx - 8, cy - 14, 3.0, 2.4, p.skin);
      drawTaperedSegment(ctx, cx + 6, cy - 5, cx + 8, cy - 14, 3.0, 2.4, p.skin);
      // Đầu thò nghiêng mắt X
      const hx = cx + f * (isBaby ? 15 : 22);
      drawOrganicEllipse(ctx, hx, cy - 3, isBaby ? 4.5 : 6.0, isBaby ? 3.8 : 4.8, p.skin, -f * 0.2);
      px(ctx, clamp(hx + f * 1, 2, CELL_W - 4), cy - 4, 2, 1, p.outline);
      px(ctx, clamp(hx + f * 2, 2, CELL_W - 4), cy - 3, 1, 1, p.outline);
      // Điểm chạm đáy của vòm mai
      px(ctx, cx - 5, groundY - 1, 11, 2, p.shell.deep);
      return;
    }

    const stepA = pose.legFar ? Math.round(pose.legFar.x * 1.1) : 0;
    const liftA = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.0)) : 0;
    const stepB = pose.legNear ? Math.round(pose.legNear.x * 1.1) : 0;
    const liftB = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.0)) : 0;

    const cx = Math.round(CELL_W * 0.48);
    const cy = Math.round((isBaby ? 36 : 33) + breathY * 0.5);

    // 1. Hai chân trụ phía xa (tối hơn 21%, lệch pha +5px)
    const hindX = cx - f * (isBaby ? 8 : 12);
    const frontX = cx + f * (isBaby ? 8 : 12);
    drawTurtleLegSide(ctx, hindX + f * 5, cy + 5, groundY, f, p.skinFar, p.clawFar, isBaby, liftA, stepA);
    drawTurtleLegSide(ctx, frontX + f * 5, cy + 5, groundY, f, p.skinFar, p.clawFar, isBaby, liftB, stepB);

    // 2. Đuôi ngắn có gai nhỏ phía sau
    const tailBaseX = cx - f * (isBaby ? 13 : 20);
    const tailTipX = clamp(tailBaseX - f * (isBaby ? 5 : 8), 2, CELL_W - 3);
    const tailY = cy + (isBaby ? 4 : 5) + (pose.tail0 ? Math.round(pose.tail0.dy * 0.5) : 0);
    drawTaperedSegment(ctx, tailBaseX, tailY, tailTipX, tailY + 2, isBaby ? 2.4 : 3.2, 1.0, p.skin);
    px(ctx, clamp(Math.round((tailBaseX + tailTipX) * 0.5), 2, CELL_W - 3), tailY - 2, 2, 1, p.rimBone.base);

    // 3. Cổ & Đầu rùa mỏ quặp (Anticipation rụt sâu vào mai; Strike phóng cổ dài đớp Cleave!)
    const neckShift = pose.isAtk
      ? Math.round((pose.strike * 7.5 - pose.anticipation * 6.5) * (isBaby ? 0.7 : 1))
      : 0;
    const neckStartX = cx + f * (isBaby ? 11 : 17);
    const neckStartY = cy + (isBaby ? 2 : 3);
    const headX = clamp(
      neckStartX + f * ((isBaby ? 7 : 11) + neckShift) + (pose.glanceX || 0),
      8,
      CELL_W - 9
    );
    const headY = clamp(
      neckStartY - (isBaby ? 2 : 3) + (pose.glanceY || 0) * 0.6,
      10,
      CELL_H - 12
    );

    drawTaperedSegment(ctx, neckStartX, neckStartY, headX, headY + 1, isBaby ? 3.4 : 4.6, isBaby ? 3.0 : 4.0, p.skin);

    // 4. Vòm Mai Pháo Đài Ghép Tấm Đa Giác 4 sắc độ
    drawFortressShellSide(ctx, cx, cy, f, p, isBaby, isMale);

    // 5. Hai chân trụ phía gần bám sát đáy (y = 52 -> footGap = 0)
    drawTurtleLegSide(ctx, hindX, cy + 5, groundY, f, p.skin, p.claw, isBaby, liftB, stepB);
    drawTurtleLegSide(ctx, frontX, cy + 5, groundY, f, p.skin, p.claw, isBaby, liftA, stepA);

    // 6. Đầu rùa mỏ quặp (Snapping Beak) + Mắt
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 5.2 : 6.8, isBaby ? 4.4 : 5.4, p.skin, -f * 0.35);

    // Mỏ quặp xương sắc bén
    const beakX = clamp(headX + f * (isBaby ? 5 : 7), 2, CELL_W - 3);
    const jawOpen = pose.isAtk ? clamp(Math.round(pose.strike * 4), 0, 4) : 0;
    px(ctx, beakX - (f < 0 ? 1 : 0), headY - 1, 2, 3, p.rimBone.base);
    px(ctx, clamp(beakX + f * 1, 1, CELL_W - 2), headY + 1, 1, 2, p.rimBone.rim); // mũi mỏ quặp xuống
    if (jawOpen > 0) {
      px(ctx, clamp(beakX - (f < 0 ? 1 : 2), 2, CELL_W - 5), headY + 2, 3, jawOpen, '#942e42');
      px(ctx, beakX - (f < 0 ? 1 : 0), headY + 2 + jawOpen, 2, 2, p.rimBone.mid);
    }

    // Mắt (Rùa con mắt to 2 đốm sáng + má hồng; Trưởng thành mắt vàng hổ phách kiên nghị)
    const eyeX = clamp(headX + f * (isBaby ? 1 : 2), 2, CELL_W - 4);
    const eyeY = headY - 2;
    if (pose.isBlink) {
      px(ctx, eyeX, eyeY + 1, isBaby ? 3 : 2, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 3, '#131c17');
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 1, 1, '#ffffff');
      px(ctx, eyeX + (f < 0 ? 1 : 2), eyeY + 1, 1, 1, '#ffffff');
      px(ctx, clamp(eyeX + f * 1, 2, CELL_W - 4), eyeY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, eyeX, eyeY, 2, 2, p.eyeIris);
      px(ctx, eyeX + (f < 0 ? 0 : 1), eyeY, 1, 2, p.eyePupil);
      px(ctx, eyeX + (f < 0 ? 1 : 0), eyeY, 1, 1, '#ffffff');
    }

    // Hiệu ứng tia đớp mỏ quặp khi Strike
    if (pose.isAtk && pose.strike > 0.25) {
      const fxX = clamp(beakX + f * 3, 1, CELL_W - 3);
      const spark = p.elemGlow || '#fff4c2';
      px(ctx, fxX, clamp(headY - 2, 2, CELL_H - 4), 2, 1, spark);
      px(ctx, clamp(fxX + f * 1, 1, CELL_W - 3), clamp(headY + 1, 2, CELL_H - 4), 2, 1, '#ffffff');
      px(ctx, fxX, clamp(headY + 3, 2, CELL_H - 4), 2, 1, p.rimBone.rim);
    }
  }

  /**
   * Dựng hình Rùa Khổng Lồ góc Chính diện (Down) — Vòm mai rộng hùng vĩ & đầu mỏ quặp đè lên trước mũi yên
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 52
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 8;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 18, isBaby ? 7 : 9, p.shell, -0.2);
      px(ctx, cx - (isBaby ? 12 : 17), cy - 5, isBaby ? 25 : 35, 3, p.rimBone.rim);
      drawTaperedSegment(ctx, cx - 10, cy - 5, cx - 13, cy - 14, 2.8, 2.2, p.skin);
      drawTaperedSegment(ctx, cx + 10, cy - 5, cx + 13, cy - 14, 2.8, 2.2, p.skin);
      px(ctx, cx - 5, groundY - 1, 11, 2, p.shell.deep);
      return;
    }

    const stepL = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.0)) : 0;
    const stepR = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.0)) : 0;
    const cy = Math.round((isBaby ? 34 : 31) + breathY * 0.5);

    // 1. Vòm mai pháo đài chính diện
    const rx = isBaby ? 14 : 20;
    const ry = isBaby ? 11 : 15;
    drawOrganicEllipse(ctx, cx, cy - 2, rx, ry, p.shell, -0.25);
    // Rãnh tấm mai đa giác chính diện
    px(ctx, cx - rx + 4, cy - 5, rx * 2 - 8, 1, p.shellSeam);
    px(ctx, cx - Math.round(rx * 0.45), cy - ry + 3, 1, ry - 2, p.shellSeam);
    px(ctx, cx + Math.round(rx * 0.45), cy - ry + 3, 1, ry - 2, p.shellSeam);
    // Gai sống lưng đỉnh mai (Đực)
    if (isMale && !isBaby) {
      px(ctx, cx - 1, cy - ry - 3, 3, 3, p.rimBone.base);
      px(ctx, cx, cy - ry - 4, 1, 2, p.elemGlow || p.rimBone.rim);
    }
    // Đai viền mai xương cát
    px(ctx, cx - rx - 1, cy + 4, rx * 2 + 3, 3, p.rimBone.base);
    px(ctx, cx - rx, cy + 4, rx * 2 + 1, 1, p.rimBone.rim);

    // 2. Hai chân trụ trước bám đất chuẩn y = 52
    for (let s = -1; s <= 1; s += 2) {
      const ly = clamp(groundY - (s < 0 ? stepL : stepR), 14, groundY);
      const fx = cx + s * (isBaby ? 11 : 15);
      drawTaperedSegment(ctx, fx, cy + 6, fx, ly - 2, isBaby ? 3.2 : 4.4, isBaby ? 2.6 : 3.5, p.skin);
      px(ctx, fx - 3, ly - 2, 7, 2, p.skin.mid);
      px(ctx, fx - 3, ly, 2, 1, p.claw.rim);
      px(ctx, fx - 1, ly, 2, 1, p.claw.base);
      px(ctx, fx + 2, ly, 2, 1, p.claw.rim);
    }

    // 3. Đầu rùa mỏ quặp hướng thẳng phía trước
    const headDrop = pose.isAtk ? Math.round(pose.strike * 4 - pose.anticipation * 3) : 0;
    const headX = cx + Math.round((pose.glanceX || 0) * 1.2);
    const headY = clamp(cy + (isBaby ? 5 : 6) + headDrop, 14, groundY - 6);
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 6.2 : 8.0, isBaby ? 5.2 : 6.4, p.skin, -0.25);

    // Mỏ quặp xương giữa mặt
    px(ctx, headX - 2, headY + 2, 5, 3, p.rimBone.base);
    px(ctx, headX - 1, headY + 4, 3, 2, p.rimBone.rim);

    // Đôi mắt
    const eyeOff = isBaby ? 4 : 5;
    if (pose.isBlink) {
      px(ctx, headX - eyeOff - 1, headY - 1, 3, 1, p.outline);
      px(ctx, headX + eyeOff - 1, headY - 1, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff - 1;
        px(ctx, ex, headY - 2, 3, 3, '#131c17');
        px(ctx, ex, headY - 2, 1, 1, '#ffffff');
        px(ctx, ex + 2, headY, 1, 1, '#ffffff');
        px(ctx, ex, headY + 1, 2, 1, p.cheek);
      }
    } else {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff;
        px(ctx, ex - 1, headY - 2, 2, 2, p.eyeIris);
        px(ctx, ex, headY - 2, 1, 2, p.eyePupil);
        px(ctx, ex - 1, headY - 2, 1, 1, '#ffffff');
      }
    }
  }

  /**
   * Dựng hình Rùa Khổng Lồ góc Từ sau (Up) — Yên đặt chính giữa đỉnh mai, đuôi gai ngắn phía sau
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 52
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 8;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 18, isBaby ? 7 : 9, p.shell, 0.2);
      px(ctx, cx - (isBaby ? 12 : 17), cy - 5, isBaby ? 25 : 35, 3, p.rimBone.rim);
      px(ctx, cx - 5, groundY - 1, 11, 2, p.shell.deep);
      return;
    }

    const stepL = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.0)) : 0;
    const stepR = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.0)) : 0;
    const cy = Math.round((isBaby ? 33 : 30) + breathY * 0.5);

    // 1. Đầu rùa ló nhẹ phía trước đỉnh mai
    drawOrganicEllipse(ctx, cx, cy - (isBaby ? 13 : 17), isBaby ? 5.2 : 6.4, isBaby ? 4.2 : 5.0, p.skinFar, 0.2);

    // 2. Vòm mai pháo đài nhìn từ sau + rãnh đa giác + gai sống lưng (Đực)
    const rx = isBaby ? 14 : 20;
    const ry = isBaby ? 11 : 15;
    drawOrganicEllipse(ctx, cx, cy - 1, rx, ry, p.shell, 0.2);
    px(ctx, cx - rx + 4, cy - 4, rx * 2 - 8, 1, p.shellSeam);
    px(ctx, cx - rx + 5, cy + 1, rx * 2 - 10, 1, p.shellSeam);
    px(ctx, cx - Math.round(rx * 0.4), cy - ry + 3, 1, ry + 1, p.shellSeam);
    px(ctx, cx + Math.round(rx * 0.4), cy - ry + 3, 1, ry + 1, p.shellSeam);
    if (isMale && !isBaby) {
      for (let y = cy - ry + 2; y <= cy + 2; y += 5) {
        px(ctx, cx - 1, y, 3, 2, p.elemGlow || p.rimBone.rim);
      }
    }
    // Đai viền mai xương cát
    px(ctx, cx - rx - 1, cy + 5, rx * 2 + 3, 3, p.rimBone.base);
    px(ctx, cx - rx, cy + 5, rx * 2 + 1, 1, p.rimBone.rim);

    // 3. Hai chân trụ sau bám đất chuẩn y = 52
    for (let s = -1; s <= 1; s += 2) {
      const ly = clamp(groundY - (s < 0 ? stepL : stepR), 14, groundY);
      const fx = cx + s * (isBaby ? 11 : 15);
      drawTaperedSegment(ctx, fx, cy + 6, fx, ly - 2, isBaby ? 3.2 : 4.4, isBaby ? 2.6 : 3.5, p.skin);
      px(ctx, fx - 3, ly - 2, 7, 2, p.skin.mid);
      px(ctx, fx - 3, ly, 7, 1, p.skin.deep);
    }

    // 4. Đuôi ngắn có gai phía sau
    const tSway = pose.tail0 ? Math.round(pose.tail0.dx * 0.8) : 0;
    drawTaperedSegment(ctx, cx, cy + 8, cx + tSway, cy + (isBaby ? 14 : 16), isBaby ? 2.6 : 3.4, 1.0, p.skin);
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderGiantTurtlePose(ctx, dir, pose, pal) {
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
    const outlineCol = (pal && pal.outline) || '#12261e';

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
    down:  toAnchor(42, 37),
    up:    toAnchor(42, 13),
    left:  toAnchor(14, 33),
    right: toAnchor(70, 33)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(42, 22),
    up:    toAnchor(42, 24),
    left:  toAnchor(44, 21),
    right: toAnchor(40, 21)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(42, 42),
    up:    toAnchor(42, 9),
    left:  toAnchor(7,  34),
    right: toAnchor(77, 34)
  };

  const GIANT_TURTLE_MODEL = {
    id: 'giant_turtle',
    name: 'Rùa Khổng Lồ',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 46,
    headOverlayRatio: 0.42,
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
        tail0: frameName === 'walk_a' ? { dx: 1.5, dy: -0.8 } : (frameName === 'walk_b' ? { dx: -1.5, dy: 0.8 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.0, y: -1.5 } : (frameName === 'walk_b' ? { x: 2.0, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.0, y: 0 } : (frameName === 'walk_b' ? { x: -2.0, y: -1.5 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderGiantTurtlePose(ctx, dir || 'right', pose, pal, shading);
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
      renderGiantTurtlePose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[GIANT_TURTLE_MODEL.id] = GIANT_TURTLE_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);