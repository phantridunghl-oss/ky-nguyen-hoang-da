/**
 * Đường dẫn lưu file: data/models/model_megalodon.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #29 (Hệ Nước / Đại Dương — Bá Chủ Cá Mập Megalodon)
 * Loài: Cá Mập Megalodon (id: 'megalodon') — Hệ Nước/Đại Dương | SizeTier 3 | Tier Large | Carnivore | Cuồng Xé Cá Mập
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 108x58 -> 146x78px đúng tầm vóc thủy quái ngư lôi Megalodon (scale 2.12, HP 580, ATK 46):
 *   thân ngư lôi cơ bắp thuôn dài, vây lưng tam giác dựng cao cong vút (Con Đực có vết mẻ sẹo chiến đấu),
 *   đuôi cá mập hình lưỡi liềm quẫy 2 đốt, 5 khe mang sâu hô hấp, cặp vây ngực sải rộng và bộ hàm răng cưa
 *   tam giác trắng băng sắc lẹm; 0% khối hộp chữ nhật thô.
 * - Phối màu xanh thép đại dương (#41658a) + mảng lưng sẫm có vệt sẹo, bụng trắng băng (#d9ecff) tương phản sắc nét,
 *   đổ bóng 4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), vây ngực phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Ngoạm Răng Cưa & Cuồng Xé 3 pha (Anticipation rướn mõm há toang hàm -> Strike lao đớp răng tam giác kèm tia
 *   bọt nước/chấn động -> Recoil), chóp vây ngực/đuôi chạm chuẩn đáy khung (y = 56 -> 0px hở đáy ở cả 4 hướng),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên giữa lưng
 *   không đội lên vây lưng/đầu, down đầu mõm đè lên trước mũi yên).
 * - Hỗ trợ đầy đủ Cá Mập Con dễ thương (isBaby: thân tròn bầu bĩnh, mắt to 2 đốm sáng, má hồng, vây nhỏ xinh),
 *   dị hình Đực/Cái (Đực vây lưng cao có vết mẻ sẹo; Cái thân đẫy đà vây mượt), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO lật ngửa bụng trắng (tonic immobility).
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 108;
  const CELL_H = 58;
  const DISPLAY_W = 146;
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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 65, g: 101, b: 138 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 65, g: 101, b: 138 };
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
      rim: mixHex(baseHex, '#e8f4ff', rimMix != null ? rimMix : 0.28),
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
    const baseHex = src.body || src.primary || src.color || '#41658a';
    const accentHex = src.accent || src.secondary || '#d9ecff';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.28, 0.79, 0.55);
    const bodyFar = darken4Tones(body, 0.79);
    const dorsal = make4Tones(mixHex(baseHex, '#142438', 0.48), 0.16, 0.78, 0.54);
    const belly = make4Tones(accentHex, 0.30, 0.85, 0.68);
    const bellyFar = darken4Tones(belly, 0.79);
    const scarCol = mixHex(accentHex, '#8ca8c4', 0.40);
    const tooth = '#f7fbff';
    const mouthInner = '#96283e';
    const mouthDeep = '#541222';
    const eyeDark = '#0c141d';
    const outline = src.outline || '#0e1b29';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#8cf0ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      body, bodyFar, dorsal, belly, bellyFar, scarCol,
      tooth, mouthInner, mouthDeep, eyeDark, outline,
      elemType, elemGlow,
      cheek: '#f58ea2'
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
   * Vẽ đoạn thân/đuôi/vây thuôn mượt 4 sắc độ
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
   * Vẽ vây lưng tam giác cong vút (Đực cao sắc có vết mẻ sẹo chiến đấu)
   */
  function drawDorsalFinSide(ctx, baseX, baseY, facingDir, p, isBaby, isMale) {
    const f = facingDir; // hướng đầu; vây cong về phía -f
    const h = isBaby ? 8 : (isMale ? 16 : 13);
    const w = isBaby ? 8 : 13;

    for (let row = 0; row < h; row++) {
      const t = row / Math.max(1, h - 1); // 0 đáy -> 1 đỉnh
      const py = clamp(Math.round(baseY - row), 2, CELL_H - 3);
      const lead = Math.round(t * w * 0.65);
      const trail = Math.round(w * (1 - t * 0.35));
      for (let i = -trail; i <= -lead + Math.round(w * 0.35); i++) {
        // Vết mẻ sẹo đặc trưng ở cạnh sau vây lưng Con Đực
        if (isMale && !isBaby && row >= 6 && row <= 8 && i <= -trail + 2) continue;
        const pxX = clamp(Math.round(baseX + i * f), 2, CELL_W - 3);
        let col = p.body.base;
        if (t > 0.72) col = p.elemGlow || p.dorsal.rim;
        else if (i > -lead + Math.round(w * 0.15)) col = p.body.rim;
        else if (i < -trail + 2) col = p.dorsal.deep;
        ctx.fillStyle = col;
        ctx.fillRect(pxX, py, 1, 1);
      }
    }
  }

  /**
   * Vẽ đuôi cá mập hình lưỡi liềm (Crescent Caudal Fin) quẫy 2 đốt
   */
  function drawSharkTailSide(ctx, baseX, baseY, facingDir, p, isBaby, tail0, tail1) {
    const b = -facingDir;
    const pedX = baseX + b * (isBaby ? 11 : 16);
    const pedY = baseY + (tail0 ? Math.round(tail0.dy * 0.5) : 0);
    const swayY = tail1 ? Math.round(tail1.dy * 0.9) : 0;

    // Cuống đuôi thuôn mạnh
    drawTaperedSegment(ctx, baseX, baseY, pedX, pedY, isBaby ? 5.0 : 7.0, isBaby ? 2.0 : 2.8, p.body);
    drawTaperedSegment(ctx, baseX, baseY + 2, pedX, pedY + 1, isBaby ? 2.2 : 3.2, 1.0, p.belly);

    // Thùy trên cao vút đặc trưng cá mập trắng / Megalodon
    const upTipX = clamp(pedX + b * (isBaby ? 11 : 17), 2, CELL_W - 3);
    const upTipY = clamp(pedY - (isBaby ? 13 : 20) + swayY, 2, CELL_H - 12);
    // Thùy dưới ngắn khỏe hơn
    const loTipX = clamp(pedX + b * (isBaby ? 8 : 13), 2, CELL_W - 3);
    const loTipY = clamp(pedY + (isBaby ? 9 : 14) + swayY, 12, CELL_H - 3);

    drawTaperedSegment(ctx, pedX, pedY, upTipX, upTipY, isBaby ? 3.2 : 4.6, 1.0, p.body);
    drawTaperedSegment(ctx, pedX, pedY, loTipX, loTipY, isBaby ? 2.8 : 4.0, 1.0, p.body);

    // Viền sáng mép trước thùy đuôi
    px(ctx, clamp(upTipX, 2, CELL_W - 3), clamp(upTipY, 2, CELL_H - 3), 1, 2, p.elemGlow || p.body.rim);
  }

  /**
   * Dựng hình Cá Mập Megalodon góc ngang (Left / Right) — Vây ngực xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 56 -> 1px outline tại y = 57 (footGap = 0)
    const bobY = Math.round((pose.breathY || 0) * 0.6);

    if (pose.isKO) {
      // Lật ngửa bụng trắng (Tonic Immobility), vây lưng chúc xuống chạm đáy khung y = 56
      const cx = Math.round(CELL_W * 0.50);
      const cy = groundY - (isBaby ? 11 : 14);
      drawSharkTailSide(ctx, cx - f * (isBaby ? 12 : 18), cy, f, p, isBaby, { dx: 0, dy: 2 }, { dx: 0, dy: 3 });
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 18 : 26, isBaby ? 7.5 : 10.0, p.belly, -f * 0.25);
      drawOrganicEllipse(ctx, cx, cy + (isBaby ? 4 : 5), isBaby ? 15 : 22, isBaby ? 3.8 : 5.0, p.body, -f * 0.25);
      // Vây lưng chúc xuống chạm chuẩn y = 56
      drawTaperedSegment(ctx, cx, cy + 6, cx - f * 6, groundY - 1, isBaby ? 3.2 : 4.4, 1.2, p.body);
      px(ctx, clamp(cx - f * 6, 2, CELL_W - 3), groundY, 2, 1, p.body.deep);
      // Mắt X
      const ex = clamp(cx + f * (isBaby ? 13 : 19), 2, CELL_W - 4);
      px(ctx, ex, cy + 1, 2, 1, p.outline);
      px(ctx, ex + 1, cy + 2, 1, 1, p.outline);
      return;
    }

    const atkPush = pose.isAtk ? Math.round(pose.strike * 4.5 - pose.anticipation * 3.0) : 0;
    const finSwing = pose.legNear ? Math.round(pose.legNear.x * 1.1) : 0;
    const cx = Math.round(CELL_W * 0.52 + f * atkPush);
    const cy = Math.round((isBaby ? 34 : 32) + bobY);

    // 1. Vây ngực phía xa (tối hơn 21%, lệch pha +5px)
    const farFinX = cx + f * (isBaby ? 8 : 12);
    drawTaperedSegment(
      ctx,
      farFinX,
      cy + (isBaby ? 3 : 4),
      clamp(farFinX - f * (isBaby ? 5 : 8) + finSwing, 2, CELL_W - 3),
      clamp(cy + (isBaby ? 11 : 15), 16, groundY - 2),
      isBaby ? 2.6 : 3.6,
      1.0,
      p.bodyFar
    );

    // 2. Vây lưng thứ nhất dựng cao & vây lưng thứ hai nhỏ gần đuôi
    drawDorsalFinSide(ctx, cx - f * (isBaby ? 1 : 2), cy - (isBaby ? 6 : 9), f, p, isBaby, isMale);
    drawTaperedSegment(
      ctx,
      cx - f * (isBaby ? 13 : 19),
      cy - (isBaby ? 3 : 4),
      cx - f * (isBaby ? 16 : 23),
      cy - (isBaby ? 6 : 8),
      1.8,
      0.8,
      p.body
    );

    // 3. Đuôi cá mập hình lưỡi liềm 2 đốt
    drawSharkTailSide(ctx, cx - f * (isBaby ? 14 : 21), cy, f, p, isBaby, pose.tail0, pose.tail1);

    // 4. Thân ngư lôi cơ bắp 4 sắc độ + bụng trắng băng (#d9ecff)
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 18 : 26, isBaby ? 8.8 : 11.8, p.body, -f * 0.35);
    // Mảng bụng trắng băng tương phản sắc nét
    drawOrganicEllipse(ctx, cx + f * 2, cy + (isBaby ? 4.2 : 5.6), isBaby ? 14 : 20, isBaby ? 4.2 : 5.6, p.belly, -f * 0.2);

    // Vằn lưng sẫm & vết sẹo chiến đấu (Con Đực)
    for (let k = -2; k <= 1; k++) {
      px(ctx, clamp(cx + k * (isBaby ? 5 : 7), 2, CELL_W - 4), clamp(cy - (isBaby ? 7 : 9), 2, CELL_H - 4), 3, 2, p.dorsal.mid);
    }
    if (isMale && !isBaby) {
      px(ctx, clamp(cx - f * 8, 2, CELL_W - 4), cy - 3, 1, 5, p.scarCol);
      px(ctx, clamp(cx - f * 5, 2, CELL_W - 4), cy - 2, 1, 4, p.scarCol);
    }

    // 5. Đầu ngư lôi nhọn, 5 khe mang sâu & bộ hàm răng cưa tam giác
    const headX = clamp(cx + f * (isBaby ? 14 : 21), 8, CELL_W - 9);
    const snoutTipX = clamp(headX + f * (isBaby ? 9 : 14), 2, CELL_W - 3);
    drawTaperedSegment(ctx, headX - f * 3, cy - 1, snoutTipX, cy - 1, isBaby ? 6.0 : 8.0, isBaby ? 2.2 : 2.8, p.body);

    // 5 khe mang sâu hô hấp sau mắt
    for (let g = 0; g < 5; g++) {
      const gx = clamp(cx + f * ((isBaby ? 7 : 10) + g * 2), 2, CELL_W - 3);
      px(ctx, gx, cy - 2, 1, isBaby ? 4 : 6, p.dorsal.deep);
    }

    // Khoang miệng & hàm dưới (Mở rộng khi tấn công)
    const jawOpen = pose.isAtk
      ? clamp(Math.round((pose.anticipation * 4.5 + pose.strike * 6.0) * (isBaby ? 0.65 : 1)), 0, 6)
      : (pose.isKO ? 1 : 0);
    const jawY = cy + (isBaby ? 3 : 4) + jawOpen;
    const mStartX = f < 0 ? snoutTipX + 2 : headX - 2;
    const mW = Math.max(5, Math.abs(snoutTipX - headX) + 1);
    if (jawOpen > 0) {
      px(ctx, clamp(mStartX, 2, CELL_W - 2 - mW), cy + 2, mW, jawOpen + 1, p.mouthInner);
      px(ctx, clamp(headX, 2, CELL_W - 5), cy + 2, 4, jawOpen, p.mouthDeep);
      // Hàm dưới trắng băng
      drawTaperedSegment(ctx, headX - f * 2, cy + 4, snoutTipX - f * 2, jawY, isBaby ? 2.5 : 3.2, isBaby ? 1.4 : 1.8, p.belly);
    } else {
      // Khe miệng lạnh lùng có răng lấp ló
      px(ctx, clamp(mStartX, 2, CELL_W - 2 - mW), cy + 3, mW, 1, p.outline);
    }

    // Răng nanh hình tam giác trắng băng
    const toothCount = isBaby ? 3 : 5;
    for (let i = 0; i < toothCount; i++) {
      const tx = Math.round(headX + f * (1 + i * (isBaby ? 2.2 : 2.5)));
      if (tx < 2 || tx > CELL_W - 3) continue;
      px(ctx, tx, cy + 3, 1, 2, p.tooth);
      if (jawOpen >= 2) {
        px(ctx, tx + f, jawY - 1, 1, 1, p.tooth);
      }
    }

    // Mắt (Cá mập con mắt to 2 đốm sáng + má hồng; Trưởng thành mắt đen sát thủ 1px specular)
    const eyeX = clamp(headX + f * (isBaby ? 2 : 4), 2, CELL_W - 4);
    const eyeY = cy - (isBaby ? 3 : 4);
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

    // 6. Vây ngực phía gần sải rộng lướt nước chạm chuẩn đáy khung (y = 56 -> footGap = 0)
    const nearFinBaseX = cx + f * (isBaby ? 4 : 6);
    const nearFinMidX = clamp(nearFinBaseX - f * (isBaby ? 4 : 6) - finSwing, 2, CELL_W - 3);
    const nearFinTipX = clamp(nearFinMidX - f * (isBaby ? 5 : 8), 2, CELL_W - 3);
    drawTaperedSegment(ctx, nearFinBaseX, cy + 4, nearFinMidX, cy + 12, isBaby ? 3.2 : 4.4, isBaby ? 2.2 : 3.0, p.body);
    drawTaperedSegment(ctx, nearFinMidX, cy + 12, nearFinTipX, groundY - 1, isBaby ? 2.2 : 3.0, 1.1, p.body);
    if (!pose.isAtk) {
      px(ctx, nearFinTipX, groundY, 2, 1, p.body.deep);
    }

    // Hiệu ứng ngoạm xé & bọt nước khi Strike
    if (pose.isAtk && pose.strike > 0.25) {
      const fxX = clamp(snoutTipX + f * 2, 1, CELL_W - 3);
      const spark = p.elemGlow || '#e8f8ff';
      px(ctx, fxX, clamp(cy - 2, 2, CELL_H - 4), 2, 1, spark);
      px(ctx, clamp(fxX + f * 1, 1, CELL_W - 3), clamp(cy + 2, 2, CELL_H - 4), 2, 1, '#ffffff');
      px(ctx, fxX, clamp(cy + 5, 2, CELL_H - 4), 2, 1, spark);
    }
  }

  /**
   * Dựng hình Cá Mập Megalodon góc Chính diện (Down) — Hàm răng cưa hình vòng cung & vây lưng dựng cao
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 56
    const bobY = Math.round((pose.breathY || 0) * 0.6);

    if (pose.isKO) {
      const cy = groundY - 12;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 8 : 10, p.belly, -0.2);
      drawTaperedSegment(ctx, cx, cy + 8, cx, groundY - 1, 3.0, 1.2, p.body);
      px(ctx, cx - 6, cy - 1, 2, 1, p.outline);
      px(ctx, cx + 5, cy - 1, 2, 1, p.outline);
      return;
    }

    const finFlap = pose.legNear ? Math.round(pose.legNear.y * 1.1) : 0;
    const cy = Math.round((isBaby ? 32 : 30) + bobY);

    // 1. Vây lưng tam giác dựng cao trên đỉnh đầu (Đực cao hơn)
    const dH = isBaby ? 9 : (isMale ? 17 : 14);
    for (let y = 0; y < dH; y++) {
      const hw = Math.max(0, Math.round((1 - y / dH) * 2.5));
      px(ctx, cx - hw, Math.max(2, cy - 10 - y), hw * 2 + 1, 1, y > dH * 0.7 ? (p.elemGlow || p.dorsal.rim) : p.body.base);
    }

    // 2. Cặp vây ngực sải rộng 2 bên (chóp vây chạm chuẩn y = 56 khi idle_a)
    for (let s = -1; s <= 1; s += 2) {
      const tipX = clamp(cx + s * (isBaby ? 22 : 32), 2, CELL_W - 3);
      const tipY = clamp(groundY - 4 + (s < 0 ? finFlap : -finFlap), 20, groundY - 1);
      drawTaperedSegment(ctx, cx + s * 10, cy + 4, tipX, tipY, isBaby ? 3.8 : 5.0, 1.2, p.body);
    }

    // 3. Thân ngư lôi chính diện 4 sắc độ + bụng trắng băng
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 17.5, isBaby ? 11.5 : 14.5, p.body, -0.25);
    drawOrganicEllipse(ctx, cx, cy + 6, isBaby ? 10 : 13.5, isBaby ? 6.5 : 8.5, p.belly, -0.15);

    // Vây bụng dưới chạm chuẩn đáy khung y = 56 (footGap = 0)
    px(ctx, cx - 2, groundY - 2, 5, 2, p.belly.mid);
    px(ctx, cx - 1, groundY, 3, 1, p.body.deep);

    // 4. Hàm răng cưa hình vòng cung & đôi mắt 2 bên
    const jawOpen = pose.isAtk ? clamp(Math.round(pose.anticipation * 3 + pose.strike * 5), 0, 5) : 0;
    const mW = isBaby ? 12 : 16;
    if (jawOpen > 0) {
      px(ctx, cx - Math.round(mW * 0.5), cy + 5, mW, jawOpen + 2, p.mouthInner);
      px(ctx, cx - Math.round(mW * 0.4), cy + 5, Math.round(mW * 0.8), jawOpen, p.mouthDeep);
    } else {
      px(ctx, cx - Math.round(mW * 0.5), cy + 6, mW, 2, p.outline);
    }
    // Răng tam giác trắng băng
    for (let x = -Math.round(mW * 0.4); x <= Math.round(mW * 0.4); x += 3) {
      px(ctx, cx + x, cy + 5, 1, 2, p.tooth);
      if (jawOpen >= 2) {
        px(ctx, cx + x + 1, cy + 6 + jawOpen, 1, 1, p.tooth);
      }
    }

    // Đôi mắt 2 bên đầu
    const eyeOff = isBaby ? 7 : 10;
    if (pose.isBlink) {
      px(ctx, cx - eyeOff - 1, cy - 1, 3, 1, p.outline);
      px(ctx, cx + eyeOff - 1, cy - 1, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = cx + s * eyeOff - 1;
        px(ctx, ex, cy - 2, 3, 3, p.eyeDark);
        px(ctx, ex, cy - 2, 1, 1, '#ffffff');
        px(ctx, ex + 2, cy, 1, 1, '#ffffff');
        px(ctx, ex, cy + 1, 2, 1, p.cheek);
      }
    } else {
      for (let s = -1; s <= 1; s += 2) {
        const ex = cx + s * eyeOff;
        px(ctx, ex - 1, cy - 2, 2, 2, p.eyeDark);
        px(ctx, ex - 1, cy - 2, 1, 1, '#ffffff');
      }
    }
  }

  /**
   * Dựng hình Cá Mập Megalodon góc Từ sau (Up) — Yên đặt giữa lưng trước vây, đuôi lưỡi liềm quẫy phía trước
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 56
    const bobY = Math.round((pose.breathY || 0) * 0.6);

    if (pose.isKO) {
      const cy = groundY - 12;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 8 : 10, p.belly, 0.2);
      drawTaperedSegment(ctx, cx, cy + 8, cx, groundY - 1, 3.0, 1.2, p.body);
      return;
    }

    const finFlap = pose.legNear ? Math.round(pose.legNear.y * 1.1) : 0;
    const tSway = pose.tail1 ? Math.round(pose.tail1.dx * 1.2) : 0;
    const cy = Math.round((isBaby ? 28 : 26) + bobY);

    // 1. Cặp vây ngực sải rộng 2 bên
    for (let s = -1; s <= 1; s += 2) {
      const tipX = clamp(cx + s * (isBaby ? 22 : 32), 2, CELL_W - 3);
      const tipY = clamp(cy + 10 + (s < 0 ? finFlap : -finFlap), 14, groundY - 8);
      drawTaperedSegment(ctx, cx + s * 10, cy + 2, tipX, tipY, isBaby ? 3.8 : 5.0, 1.2, p.bodyFar);
    }

    // 2. Thân lưng rộng 4 sắc độ
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 17.5, isBaby ? 11.5 : 14.5, p.body, 0.2);
    // Vây lưng tam giác dựng cao giữa lưng
    const dH = isBaby ? 9 : (isMale ? 16 : 13);
    for (let y = 0; y < dH; y++) {
      const hw = Math.max(0, Math.round((1 - y / dH) * 2.5));
      px(ctx, cx - hw, Math.max(2, cy - 8 - y), hw * 2 + 1, 1, y > dH * 0.7 ? (p.elemGlow || p.dorsal.rim) : p.body.base);
    }

    // 3. Đuôi lưỡi liềm quẫy phía trước chạm chuẩn đáy khung (y = 56 -> footGap = 0)
    const tx = clamp(cx + tSway, 14, CELL_W - 15);
    drawTaperedSegment(ctx, cx, cy + 8, tx, groundY - 6, isBaby ? 4.8 : 6.2, 2.2, p.body);
    drawTaperedSegment(ctx, tx, groundY - 6, tx, groundY - 1, 2.2, 1.2, p.body);
    px(ctx, tx - 3, groundY - 1, 7, 2, p.body.deep);
    px(ctx, tx - 1, groundY, 3, 1, p.elemGlow || p.body.rim);
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderMegalodonPose(ctx, dir, pose, pal) {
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
    const outlineCol = (pal && pal.outline) || '#0e1b29';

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
    down:  toAnchor(54, 28),
    up:    toAnchor(54, 18),
    left:  toAnchor(30, 30),
    right: toAnchor(78, 30)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(54, 22),
    up:    toAnchor(54, 25),
    left:  toAnchor(56, 23),
    right: toAnchor(52, 23)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(54, 37),
    up:    toAnchor(54, 14),
    left:  toAnchor(16, 33),
    right: toAnchor(92, 33)
  };

  const MEGALODON_MODEL = {
    id: 'megalodon',
    name: 'Cá Mập Megalodon',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 54,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.40,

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
        tail1: frameName === 'walk_a' ? { dx: 3.2, dy: -2.2 } : (frameName === 'walk_b' ? { dx: -3.2, dy: 2.2 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.4, y: -1.8 } : (frameName === 'walk_b' ? { x: 2.4, y: 1.6 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.4, y: 1.6 } : (frameName === 'walk_b' ? { x: -2.4, y: -1.8 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderMegalodonPose(ctx, dir || 'right', pose, pal, shading);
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
      renderMegalodonPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[MEGALODON_MODEL.id] = MEGALODON_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);