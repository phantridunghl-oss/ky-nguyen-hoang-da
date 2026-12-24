/**
 * Đường dẫn lưu file: data/models/model_electric_ray.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #28 (Hệ Nước / Đại Dương — Cá Đuối Điện Cao Thế)
 * Loài: Cá Đuối Điện (id: 'electric_ray') — Hệ Nước/Đại Dương | SizeTier 2 | Tier Medium | Carnivore | Xung Điện Nước
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 88x52 -> 102x60px phô diễn sải cánh vây hình thoi lượn sóng uyển chuyển của Cá Đuối Điện:
 *   đôi cánh vây xanh lam đại dương (#2875a8) uốn cong thanh thoát mang dải cơ quan phát điện vàng cao thế (#ffe545),
 *   cặp vây sừng đầu (cephalic fins) kẹp nòng phóng sét, bụng bạc sáng có khe mang và đuôi roi gai điện 2 đốt;
 *   0% khối hộp chữ nhật thô.
 * - Phối màu xanh lam biển sâu (#2875a8) + vệt phát điện vàng cao thế (#ffe545) + bụng bạc kem độc nhất, đổ bóng
 *   4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), cánh phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Xung Điện Nước & Phóng Cầu Sét 3 pha (Anticipation tụ tia sét 1px giữa cặp vây đầu -> Strike phóng cầu điện
 *   cao thế & tia sét gãy khúc tại muzzleAnchor -> Recoil), chóp cánh/đuôi chạm chuẩn đáy khung (y = 50 -> 0px hở đáy
 *   ở cả 4 hướng), chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Cá Đuối Con dễ thương (isBaby: cánh bo tròn xinh xắn, mắt to 2 đốm sáng, má hồng), dị hình Đực/Cái
 *   (Đực cánh góc cạnh & ngòi gai điện đuôi dài hơn), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO lật ngửa bụng bạc.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 88;
  const CELL_H = 52;
  const DISPLAY_W = 102;
  const DISPLAY_H = 60;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 40, g: 117, b: 168 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 40, g: 117, b: 168 };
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
      rim: mixHex(baseHex, '#e8f8ff', rimMix != null ? rimMix : 0.30),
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
    const baseHex = src.body || src.primary || src.color || '#2875a8';
    const accentHex = src.accent || src.secondary || '#ffe545';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.30, 0.79, 0.55);
    const bodyFar = darken4Tones(body, 0.79);
    const wingDark = make4Tones(mixHex(baseHex, '#0f2d47', 0.48), 0.16, 0.78, 0.54);
    const belly = make4Tones(mixHex(baseHex, '#ebf7ff', 0.78), 0.28, 0.85, 0.68);
    const volt = make4Tones(accentHex, 0.45, 0.82, 0.60);
    const voltFar = darken4Tones(volt, 0.79);
    const eyeIris = '#fff275';
    const eyePupil = '#0d1b29';
    const outline = src.outline || '#0c2033';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#fff066';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      body, bodyFar, wingDark, belly, volt, voltFar,
      eyeIris, eyePupil, outline, elemType, elemGlow,
      cheek: '#f58ca0'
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
   * Vẽ đoạn cơ thể/đuôi/cánh thuôn mượt 4 sắc độ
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
   * Vẽ cánh vây manta uốn cong 3 khớp thanh thoát (không khối hộp)
   */
  function drawMantaWingSide(ctx, baseX, baseY, midX, midY, tipX, tipY, tones, voltTones, isBaby) {
    const r0 = isBaby ? 4.2 : 5.8;
    const r1 = isBaby ? 3.2 : 4.4;
    const r2 = isBaby ? 1.2 : 1.5;
    drawTaperedSegment(ctx, baseX, baseY, midX, midY, r0, r1, tones);
    drawTaperedSegment(ctx, midX, midY, tipX, tipY, r1, r2, tones);
    // Dải cơ quan phát điện vàng dọc mép cánh
    if (voltTones) {
      drawTaperedSegment(ctx, Math.round((baseX + midX) * 0.5), Math.round((baseY + midY) * 0.5), Math.round((midX + tipX) * 0.5), Math.round((midY + tipY) * 0.5), 1.0, 0.8, voltTones);
    }
  }

  /**
   * Vẽ đuôi roi gai điện 2 đốt uốn lượn
   */
  function drawElectricTailSide(ctx, baseX, baseY, facingDir, p, isBaby, isMale, tail0, tail1) {
    const b = -facingDir;
    const len1 = isBaby ? 11 : 17;
    const len2 = isBaby ? 10 : (isMale ? 18 : 15);
    const midX = baseX + b * len1 + (tail0 ? tail0.dx * 0.5 : 0);
    const midY = baseY + (tail0 ? tail0.dy * 0.6 : 0);
    const tipX = clamp(midX + b * len2 + (tail1 ? tail1.dx * 0.7 : 0), 2, CELL_W - 3);
    const tipY = clamp(midY - (isBaby ? 2 : 3) + (tail1 ? tail1.dy * 0.9 : 0), 5, CELL_H - 5);

    drawTaperedSegment(ctx, baseX, baseY, midX, midY, isBaby ? 2.4 : 3.2, isBaby ? 1.4 : 1.8, p.body);
    drawTaperedSegment(ctx, midX, midY, tipX, tipY, isBaby ? 1.4 : 1.8, 0.8, p.body);

    // Ngòi gai điện cao thế phát sáng ở đầu đuôi (Đực dài & rực hơn)
    const barbCol = p.elemGlow || p.volt.rim;
    px(ctx, clamp(tipX, 1, CELL_W - 3), clamp(tipY, 1, CELL_H - 2), 2, 1, barbCol);
    if (isMale && !isBaby) {
      px(ctx, clamp(tipX + b * 2, 1, CELL_W - 3), clamp(tipY - 1, 1, CELL_H - 2), 2, 1, '#ffffff');
    }
  }

  /**
   * Dựng hình Cá Đuối Điện góc ngang (Left / Right) — Cánh xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 50 -> 1px outline tại y = 51 (footGap = 0)
    const bobY = Math.round((pose.breathY || 0) * 0.6);
    const glowCol = p.elemGlow || p.volt.rim;

    if (pose.isKO) {
      // Lật ngửa bụng bạc lộ khe mang, cánh rũ chạm đáy khung y = 50
      const cx = Math.round(CELL_W * 0.52);
      const cy = groundY - (isBaby ? 9 : 11);
      drawElectricTailSide(ctx, cx - f * (isBaby ? 10 : 14), cy, f, p, isBaby, isMale, { dx: 0, dy: 2 }, { dx: 0, dy: 3 });
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 14 : 19, isBaby ? 6 : 8, p.belly, -f * 0.2);
      // 4 khe mang ngang trên bụng bạc
      for (let g = 0; g < 4; g++) {
        px(ctx, clamp(cx + f * (2 + g * 2), 2, CELL_W - 3), cy - 1, 1, 3, p.body.mid);
      }
      // Cánh rũ chạm chuẩn đáy khung y = 50
      drawMantaWingSide(ctx, cx - f * 2, cy + 3, cx - f * 7, cy + 7, cx - f * 4, groundY, p.body, null, isBaby);
      // Mắt X
      const ex = clamp(cx + f * (isBaby ? 9 : 13), 2, CELL_W - 4);
      px(ctx, ex, cy + 1, 2, 1, p.outline);
      px(ctx, ex + 1, cy + 2, 1, 1, p.outline);
      return;
    }

    const flap = pose.legNear ? Math.round(pose.legNear.y * 1.6) : 0;
    const atkPush = pose.isAtk ? Math.round(pose.strike * 3.0 - pose.anticipation * 1.5) : 0;
    const cx = Math.round(CELL_W * 0.54 + f * atkPush);
    const cy = Math.round((isBaby ? 30 : 28) + bobY);

    // 1. Cánh vây phía xa vươn cong phía trên thân (tối hơn 21%, lệch pha +5px)
    const farBaseX = cx + f * 4;
    const farMidX = clamp(cx + f * (isBaby ? 1 : 2), 4, CELL_W - 5);
    const farMidY = clamp(cy - (isBaby ? 9 : 13) + Math.round(flap * 0.6), 4, CELL_H - 12);
    const farTipX = clamp(cx - f * (isBaby ? 6 : (isMale ? 11 : 9)), 4, CELL_W - 5);
    const farTipY = clamp(cy - (isBaby ? 16 : (isMale ? 22 : 19)) + flap, 2, CELL_H - 14);
    drawMantaWingSide(ctx, farBaseX, cy - 2, farMidX, farMidY, farTipX, farTipY, p.bodyFar, p.voltFar, isBaby);

    // 2. Đuôi roi gai điện dài 2 đốt
    drawElectricTailSide(ctx, cx - f * (isBaby ? 10 : 15), cy + 1, f, p, isBaby, isMale, pose.tail0, pose.tail1);

    // 3. Thân giữa thuôn khí động học 4 sắc độ + bụng bạc
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 14 : 20, isBaby ? 6.5 : 8.2, p.body, -f * 0.35);
    drawOrganicEllipse(ctx, cx + f * 2, cy + (isBaby ? 3.2 : 4.2), isBaby ? 11 : 15, isBaby ? 2.8 : 3.5, p.belly, -f * 0.2);

    // Dải cơ quan phát điện vàng cao thế trên sống lưng
    for (let k = -2; k <= 2; k++) {
      const vx = clamp(cx + k * (isBaby ? 3 : 5), 2, CELL_W - 4);
      px(ctx, vx, cy - (isBaby ? 5 : 6), 2, 2, k % 2 === 0 ? glowCol : p.volt.base);
    }

    // 4. Cặp vây sừng đầu (cephalic fins) kẹp nòng phóng điện phía trước
    const headX = clamp(cx + f * (isBaby ? 12 : 17), 6, CELL_W - 7);
    const headY = cy;
    // Vây sừng xa
    drawTaperedSegment(ctx, headX + f * 2, headY - 2, clamp(headX + f * (isBaby ? 7 : 10), 2, CELL_W - 3), headY - 3, 1.8, 1.0, p.bodyFar);
    // Vây sừng gần
    drawTaperedSegment(ctx, headX, headY + 1, clamp(headX + f * (isBaby ? 6 : 9), 2, CELL_W - 3), headY + 2, 2.0, 1.1, p.body);

    // Mắt (Cá Đuối Con mắt to 2 đốm sáng + má hồng; Trưởng thành mắt vàng điện sắc nét)
    const eyeX = clamp(headX - f * 1, 2, CELL_W - 4);
    const eyeY = headY - 2;
    if (pose.isBlink) {
      px(ctx, eyeX, eyeY + 1, isBaby ? 3 : 2, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 3, p.eyePupil);
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 1, 1, '#ffffff');
      px(ctx, eyeX + (f < 0 ? 1 : 2), eyeY + 1, 1, 1, '#ffffff');
      px(ctx, clamp(eyeX + f * 1, 2, CELL_W - 4), eyeY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, eyeX, eyeY, 2, 2, p.eyeIris);
      px(ctx, eyeX + (f < 0 ? 0 : 1), eyeY, 1, 2, p.eyePupil);
      px(ctx, eyeX + (f < 0 ? 1 : 0), eyeY, 1, 1, '#ffffff');
    }

    // 5. Cánh vây phía gần lượn cong xuống chạm chuẩn đáy khung (y = 50 -> footGap = 0)
    const nearMidX = clamp(cx - f * (isBaby ? 1 : 2), 4, CELL_W - 5);
    const nearMidY = clamp(cy + (isBaby ? 9 : 12) - Math.round(flap * 0.6), 14, groundY - 4);
    const nearTipX = clamp(cx - f * (isBaby ? 8 : (isMale ? 13 : 11)), 4, CELL_W - 5);
    const nearTipY = clamp(groundY - Math.max(0, flap), 16, groundY);
    drawMantaWingSide(ctx, cx, cy + 2, nearMidX, nearMidY, nearTipX, nearTipY, p.body, p.volt, isBaby);
    // Đảm bảo chóp cánh chạm chuẩn đáy y = 50 khi idle_a
    if (!pose.isAtk && flap === 0) {
      px(ctx, nearTipX, groundY, 2, 1, p.body.deep);
    }

    // 6. Hiệu ứng Phóng Cầu Điện & Tia Sét Cao Thế (Anticipation -> Strike)
    if (pose.isAtk && (pose.anticipation > 0.2 || pose.strike > 0.15)) {
      const orbX = clamp(headX + f * (pose.strike > 0.2 ? 9 : 6), 2, CELL_W - 4);
      const orbY = clamp(headY, 4, CELL_H - 6);
      drawOrganicEllipse(ctx, orbX, orbY, pose.strike > 0.2 ? 2.6 : 1.8, 2.2, p.volt, -f * 0.2);
      px(ctx, orbX, orbY, 1, 1, '#ffffff');
      if (pose.strike > 0.25) {
        // Tia sét zic-zac 1px sắc nét
        px(ctx, clamp(orbX + f * 3, 1, CELL_W - 3), clamp(orbY - 3, 2, CELL_H - 3), 2, 1, glowCol);
        px(ctx, clamp(orbX + f * 4, 1, CELL_W - 3), clamp(orbY - 1, 2, CELL_H - 3), 2, 1, '#ffffff');
        px(ctx, clamp(orbX + f * 3, 1, CELL_W - 3), clamp(orbY + 2, 2, CELL_H - 3), 2, 1, glowCol);
      }
    }
  }

  /**
   * Dựng hình Cá Đuối Điện góc Chính diện (Down) — Đôi cánh vây hình thoi sải rộng uyển chuyển 2 bên
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 50
    const bobY = Math.round((pose.breathY || 0) * 0.6);
    const glowCol = p.elemGlow || p.volt.rim;

    if (pose.isKO) {
      const cy = groundY - 10;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 14 : 20, isBaby ? 6 : 8, p.belly, -0.2);
      px(ctx, cx - 18, groundY - 2, 10, 3, p.body.mid);
      px(ctx, cx + 9, groundY - 2, 10, 3, p.body.mid);
      px(ctx, cx - 5, cy - 1, 2, 1, p.outline);
      px(ctx, cx + 3, cy - 1, 2, 1, p.outline);
      return;
    }

    const flap = pose.legNear ? Math.round(pose.legNear.y * 1.6) : 0;
    const cy = Math.round((isBaby ? 29 : 27) + bobY);

    // 1. Đuôi roi điện uốn nhẹ phía sau
    const tSway = pose.tail1 ? Math.round(pose.tail1.dx * 1.1) : 0;
    drawTaperedSegment(ctx, cx, cy - 6, clamp(cx + tSway, 12, CELL_W - 13), Math.max(3, cy - (isBaby ? 17 : 22)), 2.0, 0.8, p.bodyFar);
    px(ctx, clamp(cx + tSway, 12, CELL_W - 13), Math.max(3, cy - (isBaby ? 17 : 22)), 2, 1, glowCol);

    // 2. Đôi cánh vây hình thoi sải rộng 2 bên (chóp cánh uốn cong mềm mại chạm chuẩn y = 50 khi idle_a)
    const wingSpan = isBaby ? 24 : (isMale ? 38 : 34);
    for (let s = -1; s <= 1; s += 2) {
      const midX = cx + s * Math.round(wingSpan * 0.52);
      const midY = clamp(cy + 2 - Math.round(flap * 0.6), 8, groundY - 6);
      const tipX = clamp(cx + s * wingSpan, 2, CELL_W - 3);
      const tipY = clamp(cy + (isBaby ? 10 : 12) + flap, 8, groundY - 2);
      drawMantaWingSide(ctx, cx + s * 6, cy, midX, midY, tipX, tipY, p.body, p.volt, isBaby);
    }

    // 3. Thân giữa & bụng bạc + cặp vây sừng đầu kẹp miệng
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 10.5 : 13.5, isBaby ? 8.0 : 10.0, p.body, -0.25);
    drawOrganicEllipse(ctx, cx, cy + 4, isBaby ? 7.5 : 9.8, isBaby ? 4.2 : 5.2, p.belly, -0.15);

    // Dải phát điện trên vai
    px(ctx, cx - 7, cy - 3, 3, 2, glowCol);
    px(ctx, cx + 5, cy - 3, 3, 2, glowCol);

    // Cặp vây sừng đầu (cephalic prongs) vươn xuống dưới chạm chuẩn đáy khung y = 50
    for (let s = -1; s <= 1; s += 2) {
      drawTaperedSegment(ctx, cx + s * 5, cy + 6, cx + s * 6, groundY - 1, 2.0, 1.2, p.body);
      px(ctx, cx + s * 6, groundY, 1, 1, p.body.deep);
    }

    // Đôi mắt 2 bên đầu
    const eyeOff = isBaby ? 6 : 8;
    if (pose.isBlink) {
      px(ctx, cx - eyeOff - 1, cy - 1, 3, 1, p.outline);
      px(ctx, cx + eyeOff - 1, cy - 1, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = cx + s * eyeOff - 1;
        px(ctx, ex, cy - 2, 3, 3, p.eyePupil);
        px(ctx, ex, cy - 2, 1, 1, '#ffffff');
        px(ctx, ex + 2, cy, 1, 1, '#ffffff');
        px(ctx, ex, cy + 1, 2, 1, p.cheek);
      }
    } else {
      for (let s = -1; s <= 1; s += 2) {
        const ex = cx + s * eyeOff;
        px(ctx, ex - 1, cy - 2, 2, 2, p.eyeIris);
        px(ctx, ex, cy - 2, 1, 2, p.eyePupil);
        px(ctx, ex - 1, cy - 2, 1, 1, '#ffffff');
      }
    }

    // Cầu sét giữa 2 vây sừng đầu khi Strike
    if (pose.isAtk && (pose.anticipation > 0.2 || pose.strike > 0.15)) {
      const oy = clamp(cy + 12 + Math.round(pose.strike * 5), 14, groundY - 2);
      drawOrganicEllipse(ctx, cx, oy, 2.8, 2.4, p.volt, -0.2);
      px(ctx, cx, oy, 1, 1, '#ffffff');
      px(ctx, cx - 4, oy, 2, 1, glowCol);
      px(ctx, cx + 3, oy, 2, 1, glowCol);
    }
  }

  /**
   * Dựng hình Cá Đuối Điện góc Từ sau (Up) — Sải cánh hình thoi rộng & đuôi roi gai điện phía trước
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 50
    const bobY = Math.round((pose.breathY || 0) * 0.6);
    const glowCol = p.elemGlow || p.volt.rim;

    if (pose.isKO) {
      const cy = groundY - 10;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 14 : 20, isBaby ? 6 : 8, p.belly, 0.2);
      px(ctx, cx - 18, groundY - 2, 10, 3, p.body.mid);
      px(ctx, cx + 9, groundY - 2, 10, 3, p.body.mid);
      return;
    }

    const flap = pose.legNear ? Math.round(pose.legNear.y * 1.6) : 0;
    const cy = Math.round((isBaby ? 24 : 22) + bobY);

    // 1. Cặp vây sừng đầu ló nhẹ phía trước
    drawTaperedSegment(ctx, cx - 5, cy - 6, cx - 7, Math.max(3, cy - 13), 1.8, 1.0, p.bodyFar);
    drawTaperedSegment(ctx, cx + 5, cy - 6, cx + 7, Math.max(3, cy - 13), 1.8, 1.0, p.bodyFar);

    // 2. Đôi cánh vây hình thoi sải rộng 2 bên
    const wingSpan = isBaby ? 24 : (isMale ? 38 : 34);
    for (let s = -1; s <= 1; s += 2) {
      const midX = cx + s * Math.round(wingSpan * 0.52);
      const midY = clamp(cy + 1 - Math.round(flap * 0.6), 6, groundY - 10);
      const tipX = clamp(cx + s * wingSpan, 2, CELL_W - 3);
      const tipY = clamp(cy + (isBaby ? 8 : 10) + flap, 6, groundY - 6);
      drawMantaWingSide(ctx, cx + s * 6, cy, midX, midY, tipX, tipY, p.body, p.volt, isBaby);
    }

    // 3. Thân lưng rộng 4 sắc độ + dải phát điện hình chữ V vàng cao thế
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 10.5 : 13.5, isBaby ? 8.5 : 10.5, p.body, 0.2);
    px(ctx, cx - 6, cy - 4, 3, 2, glowCol);
    px(ctx, cx + 4, cy - 4, 3, 2, glowCol);
    px(ctx, cx - 3, cy + 1, 2, 2, p.volt.base);
    px(ctx, cx + 2, cy + 1, 2, 2, p.volt.base);

    // 4. Đuôi roi gai điện dài vắt xuống chạm chuẩn đáy khung (y = 50 -> footGap = 0)
    const t0x = pose.tail0 ? Math.round(pose.tail0.dx * 0.9) : 0;
    const t1x = pose.tail1 ? Math.round(pose.tail1.dx * 1.3) : 0;
    const midX = cx + t0x;
    const midY = cy + 14;
    const tipX = clamp(cx + t1x, 12, CELL_W - 13);
    drawTaperedSegment(ctx, cx, cy + 6, midX, midY, isBaby ? 2.4 : 3.2, 1.5, p.body);
    drawTaperedSegment(ctx, midX, midY, tipX, groundY - 1, 1.5, 0.9, p.body);
    px(ctx, tipX, groundY, 2, 1, glowCol);
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderElectricRayPose(ctx, dir, pose, pal) {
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
    const outlineCol = (pal && pal.outline) || '#0c2033';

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
    down:  toAnchor(44, 27),
    up:    toAnchor(44, 14),
    left:  toAnchor(24, 28),
    right: toAnchor(64, 28)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(44, 22),
    up:    toAnchor(44, 22),
    left:  toAnchor(42, 23),
    right: toAnchor(46, 23)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(44, 42),
    up:    toAnchor(44, 9),
    left:  toAnchor(14, 28),
    right: toAnchor(74, 28)
  };

  const ELECTRIC_RAY_MODEL = {
    id: 'electric_ray',
    name: 'Cá Đuối Điện',
    habitat: 'water',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 46,
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.38,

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
        tail0: frameName === 'walk_a' ? { dx: 1.8, dy: -1.4 } : (frameName === 'walk_b' ? { dx: -1.8, dy: 1.4 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 3.0, dy: -2.2 } : (frameName === 'walk_b' ? { dx: -3.0, dy: 2.2 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: 0, y: -2.2 } : (frameName === 'walk_b' ? { x: 0, y: 2.0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 0, y: -2.2 } : (frameName === 'walk_b' ? { x: 0, y: 2.0 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderElectricRayPose(ctx, dir || 'right', pose, pal, shading);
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
      renderElectricRayPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[ELECTRIC_RAY_MODEL.id] = ELECTRIC_RAY_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);