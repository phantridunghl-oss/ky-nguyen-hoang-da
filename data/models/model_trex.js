/**
 * Đường dẫn lưu file: data/models/model_trex.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #21 (Nhóm Gốc — Bạo Chúa Kỷ Phấn Trắng)
 * Loài: T-Rex (id: 'trex') — Hệ Cạn | SizeTier 3 | Tier King Apex | Carnivore | Hàm Nghiền Xương & Tiếng Gầm Bá Vương
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 104x66 -> 148x94px đúng tầm vóc Bạo Chúa Kỷ Phấn Trắng (scale 2.15, HP 1050, ATK 62):
 *   hộp sọ nghiền xương đồ sộ với gờ xương mày vàng kim (#ffd659) uy quyền, cổ cơ bắp dày có gai gáy dọc lưng,
 *   lồng ngực vạm vỡ kèm cặp tay trước 2 ngón nhỏ đặc trưng, cặp đùi săn mồi khổng lồ và đuôi đối trọng thon mượt
 *   2 đốt vằn hổ đỏ thẫm (#b83b32); 0% khối hộp chữ nhật thô.
 * - Phối màu đỏ bạo chúa (#b83b32) + vằn lưng sẫm, bụng cát kem & gờ mày vàng kim độc nhất, đổ bóng 4 sắc độ
 *   thể tích (rimHighlight -> base -> midShadow -> deep), chân & tay phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Cắn Nghiền Xương & Gầm Bá Vương AOE 3 pha (Anticipation ngửa cổ há hàm rộng -> Strike lao đớp nghiền xương
 *   kèm tia va đập -> Recoil), 2 bàn chân 3 móng chạm sát đáy khung vẽ (y = 64 -> 0px hở đất ở cả 4 hướng), chuẩn hóa
 *   headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên giữa lưng không đội
 *   lên cổ/đầu, down cổ/đầu đè lên trước mũi yên).
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: đầu to mõm tròn đáng yêu, mắt to 2 đốm sáng, má hồng, tay nhỏ xinh),
 *   dị hình Đực/Cái (Đực gờ mày vàng kim dày & gai gáy nổi đậm), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 104;
  const CELL_H = 66;
  const DISPLAY_W = 148;
  const DISPLAY_H = 94;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 184, g: 59, b: 50 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 184, g: 59, b: 50 };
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
      rim: mixHex(baseHex, '#fff6e0', rimMix != null ? rimMix : 0.28),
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
    const baseHex = src.body || src.primary || src.color || '#b83b32';
    const accentHex = src.accent || src.secondary || '#ffd659';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.28, 0.79, 0.55);
    const bodyFar = darken4Tones(body, 0.79);
    const stripe = make4Tones(mixHex(baseHex, '#3a1114', 0.54), 0.14, 0.78, 0.55);
    const belly = make4Tones(mixHex(baseHex, '#f0e0c4', 0.72), 0.26, 0.84, 0.66);
    const crest = make4Tones(accentHex, 0.34, 0.80, 0.58);
    const crestFar = darken4Tones(crest, 0.79);
    const claw = make4Tones('#dfd5be', 0.26, 0.76, 0.50);
    const clawFar = darken4Tones(claw, 0.79);
    const tooth = '#faf6ea';
    const mouthInner = '#962839';
    const mouthDeep = '#581220';
    const eyeIris = '#ffcf33';
    const eyePupil = '#161111';
    const outline = src.outline || '#240f10';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      body, bodyFar, stripe, belly, crest, crestFar,
      claw, clawFar, tooth, mouthInner, mouthDeep,
      eyeIris, eyePupil, outline, elemType, elemGlow,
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
   * Vẽ đoạn cơ thể thuôn mượt 4 sắc độ theo 2 tâm với bán kính biến thiên
   */
  function drawTaperedSegment(ctx, x1, y1, x2, y2, r1, r2, tones) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.35));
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
   * Vẽ bàn chân T-Rex 3 móng trụ vững chạm sát đáy khung (y = groundY = 64)
   */
  function drawRexFootSide(ctx, ankleX, ankleY, groundY, facingDir, tones, clawTones, isBaby, liftY) {
    const fy = clamp(Math.round(groundY - (liftY || 0)), 10, CELL_H - 2);
    const f = facingDir; // -1 left, +1 right
    const ax = Math.round(ankleX);

    // Cổ chân lực lưỡng kết thúc an toàn tại fy - 2
    drawTaperedSegment(ctx, ax, Math.round(ankleY), ax + f * 1, fy - 2, isBaby ? 2.2 : 2.9, isBaby ? 1.5 : 2.0, tones);

    // Bàn chân dày bám phẳng mặt đất tại y = fy
    const footLen = isBaby ? 7 : 9;
    const startX = f < 0 ? ax - footLen + 2 : ax - 1;
    px(ctx, clamp(startX, 1, CELL_W - 2 - footLen), fy - 2, footLen, 2, tones.mid);
    px(ctx, clamp(startX + (f < 0 ? 1 : 0), 1, CELL_W - 2 - (footLen - 1)), fy - 1, footLen - 1, 1, tones.deep);
    px(ctx, clamp(ax - 1, 1, CELL_W - 4), fy - 3, 3, 1, tones.rim);

    // Móng sau (dewclaw)
    const backX = clamp(ax - f * (isBaby ? 2 : 3), 1, CELL_W - 2);
    px(ctx, backX, fy - 1, 1, 1, clawTones.mid);
    px(ctx, backX, fy, 1, 1, tones.deep);

    // Các ngón trước & móng vuốt chạm đúng y = fy
    const midX = clamp(ax + f * (isBaby ? 4 : 6), 1, CELL_W - 2);
    const tipX = clamp(ax + f * (isBaby ? 6 : 8), 1, CELL_W - 2);
    px(ctx, midX, fy, 2, 1, tones.deep);
    px(ctx, tipX, fy - 1, 1, 1, clawTones.rim);
    px(ctx, tipX, fy, 1, 1, clawTones.base);
  }

  /**
   * Vẽ cặp tay trước 2 ngón nhỏ nhắn đặc trưng của T-Rex
   */
  function drawRexTinyArmSide(ctx, shX, shY, facingDir, tones, clawTones, isBaby, swingX) {
    const f = facingDir;
    const sx = Math.round(shX);
    const sy = Math.round(shY);
    const elbowX = sx + f * (isBaby ? 1 : 2);
    const elbowY = sy + (isBaby ? 3 : 4);
    const handX = elbowX + f * (isBaby ? 2 : 3) + Math.round((swingX || 0) * 0.35);
    const handY = elbowY + (isBaby ? 1 : 2);

    drawTaperedSegment(ctx, sx, sy, elbowX, elbowY, isBaby ? 1.5 : 2.0, isBaby ? 1.2 : 1.5, tones);
    drawTaperedSegment(ctx, elbowX, elbowY, handX, handY, isBaby ? 1.2 : 1.5, isBaby ? 1.0 : 1.2, tones);

    // 2 móng vuốt đặc trưng Tyrannosaurid
    px(ctx, clamp(handX + f * 1, 1, CELL_W - 2), clamp(handY, 1, CELL_H - 2), 1, 1, clawTones.rim);
    px(ctx, clamp(handX + f * 1, 1, CELL_W - 2), clamp(handY + 1, 1, CELL_H - 2), 1, 1, clawTones.base);
  }

  /**
   * Vẽ đuôi đối trọng 2 đốt dày khỏe thon mượt kèm vằn hổ sẫm
   */
  function drawRexTailSide(ctx, baseX, baseY, facingDir, p, isBaby, tail0, tail1) {
    const b = -facingDir;
    const len1 = isBaby ? 12 : 19;
    const len2 = isBaby ? 10 : 18;

    const midX = baseX + b * len1 + (tail0 ? tail0.dx * 0.5 : 0);
    const midY = baseY - (isBaby ? 1 : 2) + (tail0 ? tail0.dy * 0.55 : 0);
    const tipX = clamp(midX + b * len2 + (tail1 ? tail1.dx * 0.75 : 0), 3, CELL_W - 4);
    const tipY = clamp(midY - (isBaby ? 1 : 2) + (tail1 ? tail1.dy * 0.85 : 0), 10, CELL_H - 14);

    // Đuôi chính thuôn mượt 2 đốt
    drawTaperedSegment(ctx, baseX, baseY, midX, midY, isBaby ? 5.2 : 7.4, isBaby ? 3.2 : 4.5, p.body);
    drawTaperedSegment(ctx, midX, midY, tipX, tipY, isBaby ? 3.2 : 4.5, isBaby ? 1.1 : 1.4, p.body);

    // Dải bụng kem dưới gốc đuôi
    drawTaperedSegment(ctx, baseX, baseY + (isBaby ? 2 : 3), midX, midY + (isBaby ? 1 : 2), isBaby ? 2.2 : 3.2, isBaby ? 1.2 : 1.6, p.belly);

    // Vằn hổ sẫm & gai sống lưng nhỏ dọc đuôi
    const count = isBaby ? 3 : 6;
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const sx = Math.round(baseX + (tipX - baseX) * t);
      const sy = Math.round(baseY + (tipY - baseY) * t);
      const sh = Math.max(2, Math.round((isBaby ? 3 : 5) * (1 - t * 0.6)));
      px(ctx, clamp(sx, 2, CELL_W - 4), clamp(sy - Math.round(sh * 0.6), 2, CELL_H - 4), 2, sh, p.stripe.mid);
      if (!isBaby && i <= 4) {
        px(ctx, clamp(sx, 2, CELL_W - 3), clamp(sy - Math.round(sh * 0.8) - 1, 2, CELL_H - 4), 1, 1, p.crest.mid);
      }
    }
  }

  /**
   * Vẽ Hộp Sọ Nghiền Xương khổng lồ của T-Rex góc ngang + Gờ xương mày vàng kim + Răng nanh chuối
   */
  function drawRexHeadSide(ctx, headX, headY, facingDir, p, isBaby, isMale, pose) {
    const f = facingDir; // -1 left, +1 right
    const hx = Math.round(headX);
    const hy = Math.round(headY);
    const jawOpen = pose.isAtk
      ? clamp(Math.round((pose.anticipation * 4.5 + pose.strike * 6.5) * (isBaby ? 0.65 : 1)), 0, 7)
      : (pose.isKO ? 1 : 0);

    // 1. Gờ xương mày phía xa (2.5D tối hơn 21%, lệch pha)
    if (!isBaby) {
      const farBrowX = clamp(hx + f * 5, 2, CELL_W - 5);
      px(ctx, farBrowX - (f < 0 ? 2 : 0), hy - 7, 3, 2, p.crestFar.mid);
    }

    // 2. Hộp sọ sau đồ sộ & vòm hàm trên dày khỏe (đặc trưng T-Rex khác hẳn mõm dài Spino)
    drawOrganicEllipse(ctx, hx, hy, isBaby ? 7.0 : 9.2, isBaby ? 5.6 : 7.0, p.body, -f * 0.35);

    const snoutLen = isBaby ? 8 : 13;
    const snoutX = clamp(hx + f * snoutLen, 3, CELL_W - 4);
    drawTaperedSegment(ctx, hx + f * 3, hy - 1, snoutX, hy - 0.5, isBaby ? 4.8 : 6.2, isBaby ? 3.5 : 4.5, p.body);
    // Mũi tròn dày lực lưỡng
    drawOrganicEllipse(ctx, snoutX, hy, isBaby ? 3.2 : 4.2, isBaby ? 3.2 : 4.0, p.body, -f * 0.35);

    // Vệt vằn sẫm trên sống mũi
    px(ctx, clamp(hx + f * (isBaby ? 5 : 8), 2, CELL_W - 4), hy - (isBaby ? 4 : 5), 2, 2, p.stripe.mid);
    // Lỗ mũi trước
    px(ctx, clamp(snoutX - f * 1, 2, CELL_W - 3), hy - 2, 1, 1, p.outline);

    // 3. Gờ xương mày vàng kim phía gần (Đực dựng dày sắc nét; Cái gọn hơn; Con non chấm vàng nhỏ)
    const browX = clamp(hx + f * (isBaby ? 2 : 3), 2, CELL_W - 6);
    if (isBaby) {
      px(ctx, browX - (f < 0 ? 1 : 0), hy - 5, 2, 1, p.crest.rim);
    } else {
      const browH = isMale ? 3 : 2;
      const browW = isMale ? 6 : 5;
      const bx0 = f < 0 ? browX - browW + 2 : browX - 1;
      px(ctx, clamp(bx0, 2, CELL_W - 2 - browW), hy - 6, browW, 2, p.crest.base);
      px(ctx, clamp(bx0 + (f < 0 ? 1 : 0), 2, CELL_W - 2 - (browW - 1)), hy - 5 - browH, browW - 1, 1, p.elemGlow || p.crest.rim);
      if (isMale) {
        px(ctx, clamp(bx0 + (f < 0 ? 1 : 2), 2, CELL_W - 3), hy - 9, 2, 1, p.crest.rim);
      }
    }

    // 4. Khoang miệng & hàm dưới dày nghiền xương
    const lowerY = hy + (isBaby ? 3 : 4) + jawOpen;
    if (jawOpen > 0) {
      const mStartX = f < 0 ? snoutX + 1 : hx + 1;
      const mW = Math.max(4, Math.abs(snoutX - hx) - 2);
      px(ctx, clamp(mStartX, 2, CELL_W - 2 - mW), hy + 2, mW, jawOpen + 2, p.mouthInner);
      px(ctx, clamp(hx + f * 1, 2, CELL_W - 6), hy + 2, 4, jawOpen + 1, p.mouthDeep);
    }

    // Hàm dưới cơ bắp nối khớp hàm
    drawTaperedSegment(ctx, hx + f * 1, hy + (isBaby ? 3 : 4), snoutX - f * 1, lowerY, isBaby ? 3.0 : 3.9, isBaby ? 1.8 : 2.4, p.belly);
    drawTaperedSegment(ctx, hx + f * 2, hy + (isBaby ? 2 : 3), snoutX - f * 1, lowerY - 1, isBaby ? 2.1 : 2.7, isBaby ? 1.2 : 1.7, p.body);

    // 5. Răng nanh hình quả chuối sắc lẹm dọc 2 hàm
    const toothCount = isBaby ? 3 : 5;
    for (let i = 0; i < toothCount; i++) {
      const tx = Math.round(hx + f * ((isBaby ? 4 : 5) + i * (isBaby ? 2 : 2.1)));
      if (tx < 2 || tx > CELL_W - 3) continue;
      const bigTooth = (!isBaby && (i === 1 || i === 3));
      px(ctx, tx, hy + 3, 1, bigTooth ? 3 : 2, p.tooth);
      if (jawOpen >= 2 && i < toothCount - 1) {
        px(ctx, tx + f, lowerY - 2, 1, bigTooth ? 2 : 1, p.tooth);
      }
    }

    // 6. Mắt (Con non to tròn 2 đốm sáng + má hồng; Trưởng thành mắt vàng kim sắc lạnh)
    const eyeX = clamp(hx + f * (isBaby ? 2 : 3), 2, CELL_W - 4);
    const eyeY = hy - (isBaby ? 1 : 2);
    if (pose.isKO) {
      px(ctx, eyeX, eyeY, 2, 1, p.outline);
      px(ctx, eyeX + 1, eyeY + 1, 1, 1, p.outline);
    } else if (pose.isBlink) {
      px(ctx, eyeX, eyeY + 1, isBaby ? 3 : 2, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 3, '#171213');
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 1, 1, '#ffffff');
      px(ctx, eyeX + (f < 0 ? 1 : 2), eyeY + 1, 1, 1, '#ffffff');
      px(ctx, clamp(eyeX + f * 1, 2, CELL_W - 4), eyeY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 1, p.stripe.deep);
      px(ctx, eyeX, eyeY, 2, 2, p.eyeIris);
      px(ctx, eyeX + (f < 0 ? 0 : 1), eyeY, 1, 2, p.eyePupil);
      px(ctx, eyeX + (f < 0 ? 1 : 0), eyeY, 1, 1, '#ffffff');
    }

    // 7. Tia va đập hàm nghiền xương khi Strike
    if (pose.isAtk && pose.strike > 0.25) {
      const fxX = clamp(snoutX + f * 3, 1, CELL_W - 3);
      const fxY = clamp(hy + 2, 2, CELL_H - 8);
      const spark = p.elemGlow || '#fff4b8';
      px(ctx, fxX, fxY - 3, 2, 1, spark);
      px(ctx, clamp(fxX + f * 1, 1, CELL_W - 3), fxY, 2, 2, spark);
      px(ctx, fxX, fxY + 3, 2, 1, p.crest.rim);
    }
  }

  /**
   * Dựng hình T-Rex góc ngang (Left / Right) — 2.5D rõ chân & tay xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir;
    const groundY = CELL_H - 2; // 64 -> 1px outline tại y = 65 (footGap = 0)

    if (pose.isKO) {
      const cy = groundY - (isBaby ? 7 : 9);
      const cx = Math.round(CELL_W * 0.50);
      drawRexTailSide(ctx, cx - f * (isBaby ? 9 : 14), cy + 1, f, p, isBaby, { dx: 0, dy: 4 }, { dx: 0, dy: 5 });
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 19, isBaby ? 6.5 : 8.5, p.body, -f * 0.3);
      drawOrganicEllipse(ctx, cx + f * 2, cy + 3, isBaby ? 9 : 13, isBaby ? 3 : 4, p.belly, -f * 0.2);
      drawRexFootSide(ctx, cx - f * 6, cy + 4, groundY, f, p.bodyFar, p.clawFar, isBaby, 0);
      drawRexFootSide(ctx, cx - f * 1, cy + 5, groundY, f, p.body, p.claw, isBaby, 0);
      drawRexTinyArmSide(ctx, cx + f * (isBaby ? 8 : 12), cy + 2, f, p.body, p.claw, isBaby, 0);
      drawRexHeadSide(ctx, cx + f * (isBaby ? 14 : 21), groundY - (isBaby ? 6 : 7), f, p, isBaby, isMale, pose);
      return;
    }

    const breathY = pose.breathY || 0;
    const atkLean = pose.isAtk ? (pose.strike * 5.5 - pose.anticipation * 3.5) : 0;
    const atkDrop = pose.isAtk ? (pose.strike * 2.5 - pose.anticipation * 3.0) : 0;

    const torsoX = Math.round(CELL_W * 0.48 + f * (atkLean * 0.45));
    const torsoY = Math.round((isBaby ? 41 : 36) + breathY + atkDrop * 0.4);

    const farStepX = pose.legFar ? pose.legFar.x * 1.4 : 0;
    const farStepY = pose.legFar ? Math.max(0, -pose.legFar.y * 1.1) : 0;
    const nearStepX = pose.legNear ? pose.legNear.x * 1.4 : 0;
    const nearStepY = pose.legNear ? Math.max(0, -pose.legNear.y * 1.1) : 0;

    // 1. Tay trước phía xa (tối hơn 21%, lệch pha +5px)
    const shX = torsoX + f * (isBaby ? 9 : 14);
    const shY = torsoY + (isBaby ? 2 : 3);
    drawRexTinyArmSide(ctx, shX + f * 5, shY - 1, f, p.bodyFar, p.clawFar, isBaby, -nearStepX * 0.5);

    // 2. Chân phía xa (tối hơn 21%, lệch pha 5px)
    const hipX = torsoX - f * (isBaby ? 4 : 6);
    const hipY = torsoY + (isBaby ? 3 : 4);
    const farHipX = hipX + f * 5;
    const farKneeX = farHipX + f * (isBaby ? 3 : 4) + farStepX * 0.6;
    const farKneeY = hipY + (isBaby ? 7 : 10);
    const farAnkleX = farHipX - f * 1 + farStepX;
    const farAnkleY = groundY - (isBaby ? 4 : 6) - farStepY;
    drawTaperedSegment(ctx, farHipX, hipY, farKneeX, farKneeY, isBaby ? 4.4 : 6.2, isBaby ? 3.0 : 4.2, p.bodyFar);
    drawTaperedSegment(ctx, farKneeX, farKneeY, farAnkleX, farAnkleY, isBaby ? 2.8 : 3.9, isBaby ? 1.9 : 2.6, p.bodyFar);
    drawRexFootSide(ctx, farAnkleX, farAnkleY, groundY, f, p.bodyFar, p.clawFar, isBaby, farStepY);

    // 3. Đuôi đối trọng 2 đốt
    drawRexTailSide(
      ctx,
      torsoX - f * (isBaby ? 10 : 15),
      torsoY + (isBaby ? 0 : 0),
      f,
      p,
      isBaby,
      pose.tail0,
      pose.tail1
    );

    // 4. Thân chính vạm vỡ 4 sắc độ + bụng kem + vằn hổ lưng + sống gai vàng kim
    drawOrganicEllipse(ctx, torsoX, torsoY, isBaby ? 13.5 : 19.5, isBaby ? 8.2 : 11.2, p.body, -f * 0.35);
    drawOrganicEllipse(ctx, torsoX + f * 2, torsoY + (isBaby ? 3.8 : 5.4), isBaby ? 9.5 : 14.2, isBaby ? 3.8 : 5.2, p.belly, -f * 0.2);

    // Vằn hổ sẫm trên thân & gai gáy/lưng (Đực nổi rõ hơn Cái)
    for (let s = -2; s <= 2; s++) {
      const sx = torsoX + s * (isBaby ? 4 : 6);
      const sy = torsoY - (isBaby ? 5 : 8);
      px(ctx, clamp(sx, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 4), 2, isBaby ? 5 : 7, p.stripe.mid);
      px(ctx, clamp(sx + f, 2, CELL_W - 4), clamp(sy + 1, 2, CELL_H - 4), 1, isBaby ? 3 : 5, p.stripe.deep);
      if (!isBaby) {
        const ridgeH = isMale ? 2 : 1;
        px(ctx, clamp(sx, 2, CELL_W - 4), clamp(sy - ridgeH, 2, CELL_H - 4), 2, ridgeH, p.elemGlow || p.crest.base);
      }
    }

    // 5. Cổ cơ bắp dày khỏe hình chữ S + gai gáy
    const neckBaseX = torsoX + f * (isBaby ? 9 : 14);
    const neckBaseY = torsoY - (isBaby ? 3 : 4);
    const neckMidX = neckBaseX + f * (isBaby ? 4 : 6) + (pose.neck0 ? pose.neck0.dx * 0.5 : 0);
    const neckMidY = neckBaseY - (isBaby ? 5 : 7) + (pose.neck0 ? pose.neck0.dy * 0.5 : 0) + atkDrop * 0.4;
    const headX = clamp(
      neckMidX + f * (isBaby ? 3 : 6) + (pose.glanceX || 0) * 1.2 + f * (atkLean * 0.6),
      isBaby ? 14 : 20,
      CELL_W - (isBaby ? 15 : 21)
    );
    const headY = clamp(
      neckMidY - (isBaby ? 3 : 4) + (pose.glanceY || 0) * 0.8 + atkDrop * 0.5,
      11,
      CELL_H - 20
    );

    drawTaperedSegment(ctx, neckBaseX, neckBaseY, neckMidX, neckMidY, isBaby ? 5.6 : 7.8, isBaby ? 4.8 : 6.4, p.body);
    drawTaperedSegment(ctx, neckMidX, neckMidY, headX, headY + 1, isBaby ? 4.8 : 6.4, isBaby ? 4.4 : 5.8, p.body);
    // Dải cổ bụng sáng
    drawTaperedSegment(ctx, neckBaseX + f * 2, neckBaseY + 4, neckMidX + f * 2, neckMidY + 4, isBaby ? 2.4 : 3.2, isBaby ? 1.8 : 2.4, p.belly);
    // Gai gáy dọc cổ sau (Đực đậm)
    if (!isBaby) {
      for (let g = 0; g < 3; g++) {
        const gx = Math.round(neckBaseX + (neckMidX - neckBaseX) * (g / 2) - f * 4);
        const gy = Math.round(neckBaseY + (neckMidY - neckBaseY) * (g / 2) - 4);
        px(ctx, clamp(gx, 2, CELL_W - 4), clamp(gy, 2, CELL_H - 4), 2, isMale ? 2 : 1, p.crest.rim);
      }
    }

    // 6. Chân phía gần (đùi khổng lồ nổi khối 4 sắc độ, bám đất y = 64)
    const nearKneeX = hipX + f * (isBaby ? 3 : 5) + nearStepX * 0.6;
    const nearKneeY = hipY + (isBaby ? 7 : 10);
    const nearAnkleX = hipX - f * 1 + nearStepX;
    const nearAnkleY = groundY - (isBaby ? 4 : 6) - nearStepY;
    drawOrganicEllipse(ctx, hipX, hipY, isBaby ? 5.6 : 7.8, isBaby ? 5.8 : 8.0, p.body, -f * 0.35);
    // Vằn hổ đùi
    px(ctx, clamp(hipX - 1, 2, CELL_W - 4), clamp(hipY - 3, 2, CELL_H - 4), 2, isBaby ? 4 : 6, p.stripe.mid);
    drawTaperedSegment(ctx, hipX, hipY + 1, nearKneeX, nearKneeY, isBaby ? 4.6 : 6.4, isBaby ? 3.2 : 4.4, p.body);
    drawTaperedSegment(ctx, nearKneeX, nearKneeY, nearAnkleX, nearAnkleY, isBaby ? 3.0 : 4.1, isBaby ? 2.0 : 2.7, p.body);
    drawRexFootSide(ctx, nearAnkleX, nearAnkleY, groundY, f, p.body, p.claw, isBaby, nearStepY);

    // 7. Tay trước phía gần (2 ngón nhỏ nhắn đặc trưng T-Rex)
    drawRexTinyArmSide(ctx, shX, shY, f, p.body, p.claw, isBaby, farStepX * 0.5);

    // 8. Hộp sọ nghiền xương khổng lồ
    drawRexHeadSide(ctx, headX, headY, f, p, isBaby, isMale, pose);
  }

  /**
   * Dựng hình T-Rex góc Chính diện (Down) — Cổ/đầu bạo chúa đè lên trước mũi yên
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 64
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - (isBaby ? 8 : 10);
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 17, isBaby ? 7 : 9, p.body, -0.3);
      drawOrganicEllipse(ctx, cx, cy + 3, isBaby ? 8 : 11, isBaby ? 4 : 5, p.belly, -0.2);
      px(ctx, cx - 11, groundY - 2, 5, 3, p.body.mid);
      px(ctx, cx + 6, groundY - 2, 5, 3, p.body.mid);
      drawOrganicEllipse(ctx, cx - 2, groundY - 5, isBaby ? 7 : 9, isBaby ? 4.5 : 5.5, p.body, -0.2);
      px(ctx, cx - 5, groundY - 6, 2, 1, p.outline);
      px(ctx, cx + 1, groundY - 6, 2, 1, p.outline);
      return;
    }

    const atkDrop = pose.isAtk ? (pose.strike * 3.5 - pose.anticipation * 2.5) : 0;
    const stepL = pose.legFar ? Math.max(0, -pose.legFar.y * 1.2) : 0;
    const stepR = pose.legNear ? Math.max(0, -pose.legNear.y * 1.2) : 0;
    const torsoY = Math.round((isBaby ? 41 : 37) + breathY + atkDrop * 0.4);

    // 1. Đuôi ló phía sau lệch pha
    const tailShift = pose.tail0 ? Math.round(pose.tail0.dx * 0.9) : 0;
    drawOrganicEllipse(ctx, cx + tailShift + 7, torsoY + 3, isBaby ? 3.5 : 4.5, isBaby ? 5 : 7, p.bodyFar, 0.2);

    // 2. Thân ngực đồ sộ + bụng cát kem
    drawOrganicEllipse(ctx, cx, torsoY, isBaby ? 12.5 : 16.5, isBaby ? 9.5 : 13.0, p.body, -0.25);
    drawOrganicEllipse(ctx, cx, torsoY + (isBaby ? 2 : 3), isBaby ? 8.0 : 10.5, isBaby ? 6.5 : 8.5, p.belly, -0.15);

    // 3. Đôi chân sau lực lưỡng bám đất tại y = 64
    const legSpan = isBaby ? 9 : 12;
    const legs = [
      { side: -1, lift: stepL },
      { side: 1, lift: stepR }
    ];
    for (let i = 0; i < legs.length; i++) {
      const s = legs[i].side;
      const ly = clamp(Math.round(groundY - legs[i].lift), 12, groundY);
      const lx = cx + s * legSpan;
      drawTaperedSegment(ctx, lx - s * 1, torsoY + 5, lx, ly - 3, isBaby ? 4.0 : 5.4, isBaby ? 2.4 : 3.4, p.body);
      px(ctx, lx - 3, ly - 2, 7, 2, p.body.mid);
      px(ctx, lx - 3, ly - 1, 7, 1, p.body.deep);
      px(ctx, lx - 3, ly, 2, 1, p.claw.base);
      px(ctx, lx - 1, ly, 2, 1, p.claw.rim);
      px(ctx, lx + 2, ly, 2, 1, p.claw.base);
    }

    // 4. Hai tay trước 2 ngón nhỏ nhắn áp sát ngực
    for (let s = -1; s <= 1; s += 2) {
      const ax = cx + s * (isBaby ? 7 : 10);
      const ay = torsoY + (isBaby ? 2 : 3);
      drawTaperedSegment(ctx, ax, ay, ax - s * 1, ay + (isBaby ? 4 : 5), isBaby ? 1.4 : 1.9, isBaby ? 1.0 : 1.3, p.body);
      px(ctx, ax - s * 1, ay + (isBaby ? 5 : 6), 1, 1, p.claw.rim);
      px(ctx, ax, ay + (isBaby ? 5 : 6), 1, 1, p.claw.base);
    }

    // 5. Cổ dày & Hộp sọ nghiền xương hướng thẳng phía trước (đè lên trước mũi yên)
    const headX = cx + Math.round((pose.glanceX || 0) * 1.4);
    const headY = Math.round((isBaby ? 26 : 21) + breathY * 0.7 + atkDrop);
    const jawOpen = pose.isAtk ? clamp(Math.round(pose.anticipation * 3.5 + pose.strike * 5.5), 0, 6) : 0;

    drawTaperedSegment(ctx, cx, torsoY - 5, headX, headY + 3, isBaby ? 5.8 : 7.6, isBaby ? 5.0 : 6.4, p.body);
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 8.5 : 10.8, isBaby ? 6.4 : 7.8, p.body, -0.25);

    // Đôi gờ xương mày vàng kim uy quyền 2 bên đỉnh sọ
    if (isBaby) {
      px(ctx, headX - 5, headY - 6, 3, 1, p.crest.rim);
      px(ctx, headX + 3, headY - 6, 3, 1, p.crest.rim);
    } else {
      const bw = isMale ? 4 : 3;
      const bh = isMale ? 3 : 2;
      px(ctx, headX - 7, headY - 7, bw, bh, p.crest.base);
      px(ctx, headX - 7, headY - 7 - (isMale ? 1 : 0), bw - 1, 1, p.elemGlow || p.crest.rim);
      px(ctx, headX + 7 - bw + 1, headY - 7, bw, bh, p.crest.base);
      px(ctx, headX + 7 - bw + 2, headY - 7 - (isMale ? 1 : 0), bw - 1, 1, p.elemGlow || p.crest.rim);
    }

    // Mõm dày rộng phía trước
    const snoutH = isBaby ? 6 : 8;
    drawOrganicEllipse(ctx, headX, headY + snoutH - 1, isBaby ? 5.8 : 7.4, isBaby ? 4.0 : 4.8, p.body, -0.2);
    // 2 lỗ mũi
    px(ctx, headX - 3, headY + snoutH - 3, 1, 1, p.outline);
    px(ctx, headX + 3, headY + snoutH - 3, 1, 1, p.outline);

    // Khoang miệng & hàm dưới khi tấn công
    if (jawOpen > 0) {
      px(ctx, headX - 5, headY + snoutH + 2, 11, jawOpen + 1, p.mouthInner);
      px(ctx, headX - 4, headY + snoutH + 2, 9, jawOpen, p.mouthDeep);
      px(ctx, headX - 5, headY + snoutH + jawOpen + 2, 11, 2, p.belly.mid);
    }
    // Răng nanh lớn hàm trên
    px(ctx, headX - 4, headY + snoutH + 2, 1, isBaby ? 1 : 2, p.tooth);
    px(ctx, headX - 2, headY + snoutH + 2, 1, 2, p.tooth);
    px(ctx, headX + 2, headY + snoutH + 2, 1, 2, p.tooth);
    px(ctx, headX + 4, headY + snoutH + 2, 1, isBaby ? 1 : 2, p.tooth);

    // Đôi mắt 2 bên sọ
    const eyeOff = isBaby ? 5 : 6;
    if (pose.isBlink) {
      px(ctx, headX - eyeOff - 1, headY - 1, 3, 1, p.outline);
      px(ctx, headX + eyeOff - 1, headY - 1, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff - 1;
        px(ctx, ex, headY - 2, 3, 3, '#171213');
        px(ctx, ex, headY - 2, 1, 1, '#ffffff');
        px(ctx, ex + 2, headY, 1, 1, '#ffffff');
        px(ctx, ex, headY + 1, 2, 1, p.cheek);
      }
    } else {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff;
        px(ctx, ex - 1, headY - 3, 3, 1, p.stripe.deep);
        px(ctx, ex - 1, headY - 2, 2, 2, p.eyeIris);
        px(ctx, ex, headY - 2, 1, 2, p.eyePupil);
        px(ctx, ex - 1, headY - 2, 1, 1, '#ffffff');
      }
    }

    if (pose.isAtk && pose.strike > 0.25) {
      const spark = p.elemGlow || '#fff4b8';
      px(ctx, headX - 8, headY + snoutH + 3, 2, 3, spark);
      px(ctx, headX + 7, headY + snoutH + 3, 2, 3, spark);
    }
  }

  /**
   * Dựng hình T-Rex góc Từ sau (Up) — Yên đặt giữa lưng không đội lên cổ/đầu, đuôi đối trọng dày khỏe phía trước
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 64
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - (isBaby ? 8 : 10);
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 17, isBaby ? 7 : 9, p.body, 0.2);
      px(ctx, cx - 11, groundY - 2, 5, 3, p.body.mid);
      px(ctx, cx + 6, groundY - 2, 5, 3, p.body.mid);
      return;
    }

    const atkLift = pose.isAtk ? (pose.anticipation * 3 - pose.strike * 2) : 0;
    const stepL = pose.legFar ? Math.max(0, -pose.legFar.y * 1.2) : 0;
    const stepR = pose.legNear ? Math.max(0, -pose.legNear.y * 1.2) : 0;
    const torsoY = Math.round((isBaby ? 41 : 37) + breathY - atkLift * 0.4);

    // 1. Cổ & đầu vươn cao phía trước
    const headX = cx + Math.round((pose.glanceX || 0) * 1.2);
    const headY = Math.round((isBaby ? 22 : 17) + breathY * 0.5 - atkLift * 0.6);
    drawTaperedSegment(ctx, cx, torsoY - 7, headX, headY + 3, isBaby ? 5.6 : 7.4, isBaby ? 4.8 : 6.2, p.bodyFar);
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 7.6 : 9.4, isBaby ? 5.5 : 6.6, p.bodyFar, 0.2);

    // Gờ xương mày vàng kim ló 2 bên đỉnh sọ
    if (!isBaby) {
      const bw = isMale ? 4 : 3;
      px(ctx, headX - 7, headY - 5, bw, 2, p.crest.base);
      px(ctx, headX + 7 - bw + 1, headY - 5, bw, 2, p.crest.base);
    }

    // 2. Thân lưng rộng 4 sắc độ + vằn hổ + sống gai vàng kim
    drawOrganicEllipse(ctx, cx, torsoY, isBaby ? 12.5 : 16.5, isBaby ? 9.5 : 13.0, p.body, 0.2);
    for (let s = -1; s <= 1; s += 2) {
      px(ctx, cx + s * (isBaby ? 6 : 8), torsoY - 5, 2, isBaby ? 6 : 9, p.stripe.mid);
      px(ctx, cx + s * (isBaby ? 9 : 12), torsoY - 2, 2, isBaby ? 4 : 6, p.stripe.deep);
    }
    // Hàng gai gáy/sống lưng chạy dọc giữa
    for (let y = headY + 4; y <= torsoY + 4; y += 3) {
      px(ctx, cx - 1, clamp(y, 2, CELL_H - 4), 2, 2, isMale ? p.crest.rim : p.crest.mid);
    }

    // 3. Đôi chân sau lực lưỡng bám đất tại y = 64
    const legSpan = isBaby ? 9 : 12;
    const legs = [
      { side: -1, lift: stepL },
      { side: 1, lift: stepR }
    ];
    for (let i = 0; i < legs.length; i++) {
      const s = legs[i].side;
      const ly = clamp(Math.round(groundY - legs[i].lift), 12, groundY);
      const lx = cx + s * legSpan;
      drawTaperedSegment(ctx, lx - s * 1, torsoY + 5, lx, ly - 3, isBaby ? 4.2 : 5.6, isBaby ? 2.5 : 3.5, p.body);
      px(ctx, lx - 3, ly - 2, 7, 2, p.body.mid);
      px(ctx, lx - 3, ly - 1, 7, 1, p.body.deep);
      px(ctx, lx - 3, ly, 2, 1, p.claw.mid);
      px(ctx, lx - 1, ly, 2, 1, p.body.deep);
      px(ctx, lx + 2, ly, 2, 1, p.claw.mid);
    }

    // 4. Đuôi đối trọng dày khỏe thon mượt phía trước
    const t0x = pose.tail0 ? pose.tail0.dx * 0.8 : 0;
    const t1x = pose.tail1 ? pose.tail1.dx * 1.1 : 0;
    const tailMidX = cx + t0x;
    const tailMidY = torsoY + (isBaby ? 10 : 13);
    const tailTipX = clamp(cx + t1x, 12, CELL_W - 13);
    const tailTipY = Math.min(groundY - 2, tailMidY + (isBaby ? 7 : 10));

    drawTaperedSegment(ctx, cx, torsoY + 5, tailMidX, tailMidY, isBaby ? 5.0 : 6.8, isBaby ? 3.2 : 4.2, p.body);
    drawTaperedSegment(ctx, tailMidX, tailMidY, tailTipX, tailTipY, isBaby ? 3.2 : 4.2, isBaby ? 1.2 : 1.5, p.body);
    // Vằn hổ trên đuôi
    px(ctx, Math.round(tailMidX) - 2, tailMidY - 2, 4, 2, p.stripe.mid);
    px(ctx, Math.round((tailMidX + tailTipX) * 0.5) - 1, Math.round((tailMidY + tailTipY) * 0.5), 3, 2, p.stripe.deep);
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderTrexPose(ctx, dir, pose, pal) {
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
    const outlineCol = (pal && pal.outline) || '#240f10';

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

  /**
   * Chuyển tọa độ pixel trong cell 104x66 sang tọa độ anchor chuẩn engine (origin giữa đáy +12)
   */
  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  // Điểm neo chuẩn hóa 4 hướng (up đặt yên giữa lưng không đội lên cổ/đầu; down cổ/đầu đè lên trước mũi yên)
  const HEAD_ANCHOR = {
    down:  toAnchor(52, 21),
    up:    toAnchor(52, 17),
    left:  toAnchor(24, 21),
    right: toAnchor(80, 21)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(52, 31),
    up:    toAnchor(52, 36),
    left:  toAnchor(50, 29),
    right: toAnchor(54, 29)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(52, 31),
    up:    toAnchor(52, 13),
    left:  toAnchor(11, 22),
    right: toAnchor(93, 22)
  };

  const TREX_MODEL = {
    id: 'trex',
    name: 'T-Rex',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 56,
    headOverlayRatio: 0.48,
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
        neck0: frameName === 'idle_b' ? { dx: 0, dy: -0.8 } : { dx: 0, dy: 0 },
        tail0: frameName === 'walk_a' ? { dx: 1.5, dy: -1.0 } : (frameName === 'walk_b' ? { dx: -1.5, dy: 1.0 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 2.5, dy: -1.6 } : (frameName === 'walk_b' ? { dx: -2.5, dy: 1.4 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -3.2, y: -2.2 } : (frameName === 'walk_b' ? { x: 3.0, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 3.0, y: 0 } : (frameName === 'walk_b' ? { x: -3.2, y: -2.2 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderTrexPose(ctx, dir || 'right', pose, pal, shading);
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
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 },
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderTrexPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[TREX_MODEL.id] = TREX_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);