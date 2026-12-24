/**
 * Đường dẫn lưu file: data/models/model_coelacanth.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #22 (Mở đầu Hệ Nước — Hóa Thạch Sống Cổ Đại)
 * Loài: Cá Coelacanth (id: 'coelacanth') — Hệ Nước | SizeTier 1 | Tier Small | Passive | Đuôi 3 Thùy & Vây Tay Cuống Thịt
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 64x40 -> 62x39px thanh thoát đúng dáng cá hóa thạch sống thân thuôn dài: đuôi 3 thùy cổ đại
 *   (tri-lobed tail) xòe tia xanh băng (#b8f2ff), 2 cặp vây tay cuống thịt (lobe-fins) đặc trưng, 2 vây lưng tách rời,
 *   nắp mang xương uốn cong và thân vảy giáp xanh lam biển sâu (#3b9eb5) lấm tấm đốm trắng cổ đại; 0% khối hộp thô.
 * - Phối màu xanh lam đại dương (#3b9eb5) + đốm bạc trắng cổ đại, bụng ánh bạc kem & tia vây xanh băng độc nhất,
 *   đổ bóng 4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), vây phía xa tối hơn 21% lệch pha 5px.
 * - Chuyển động bơi uốn lượn đuôi 3 thùy 2 đốt, chèo nhịp nhàng 2 cặp vây tay, đòn Đớp Nước & Bọt Khí 3 pha,
 *   mép vây bụng chạm chuẩn đáy khung (y = 38 -> 0px hở đáy ở cả 4 hướng), chuẩn hóa headAnchor / spineAnchor /
 *   saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Cá Con dễ thương (isBaby: thân tròn bầu bĩnh, mắt to 2 đốm sáng, má hồng), dị hình Đực/Cái
 *   (Đực vây lưng trước xòe cao tia sáng hơn), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO lật ngửa bụng.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 64;
  const CELL_H = 40;
  const DISPLAY_W = 62;
  const DISPLAY_H = 39;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 59, g: 158, b: 181 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 59, g: 158, b: 181 };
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
      rim: mixHex(baseHex, '#f0fcff', rimMix != null ? rimMix : 0.30),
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
    const baseHex = src.body || src.primary || src.color || '#3b9eb5';
    const accentHex = src.accent || src.secondary || '#b8f2ff';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.30, 0.79, 0.55);
    const bodyFar = darken4Tones(body, 0.79);
    const dorsal = make4Tones(mixHex(baseHex, '#12384a', 0.48), 0.16, 0.78, 0.55);
    const belly = make4Tones(mixHex(baseHex, '#dff4f7', 0.72), 0.28, 0.84, 0.66);
    const fin = make4Tones(mixHex(baseHex, accentHex, 0.52), 0.36, 0.80, 0.58);
    const finFar = darken4Tones(fin, 0.79);
    const spot = mixHex(accentHex, '#ffffff', 0.55);
    const ray = mixHex(accentHex, '#ffffff', 0.30);
    const eyeIris = '#ffe26a';
    const eyePupil = '#101d26';
    const outline = src.outline || '#0e2430';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7d38';
    else if (elemType === 'ice') elemGlow = '#8cf0ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      body, bodyFar, dorsal, belly, fin, finFar,
      spot, ray, eyeIris, eyePupil, outline, elemType, elemGlow,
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
   * Vẽ đoạn cơ thể thuôn mượt 4 sắc độ theo 2 tâm với bán kính biến thiên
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
   * Vẽ vây tay có cuống thịt (lobe-fin) đặc trưng của Cá Coelacanth
   */
  function drawLobeFinSide(ctx, baseX, baseY, tipX, tipY, stalkTones, finTones, rayCol) {
    const mx = Math.round((baseX + tipX) * 0.5);
    const my = Math.round((baseY + tipY) * 0.5);
    // Cuống thịt gốc vây
    drawTaperedSegment(ctx, baseX, baseY, mx, my, 1.8, 1.3, stalkTones);
    // Cánh vây quạt xòe tia sáng ở đầu cuống
    drawTaperedSegment(ctx, mx, my, tipX, tipY, 1.6, 1.2, finTones);
    px(ctx, clamp(tipX, 1, CELL_W - 2), clamp(tipY, 1, CELL_H - 2), 1, 1, rayCol);
  }

  /**
   * Vẽ Đuôi 3 Thùy Cổ Đại (Tri-Lobed Prehistoric Caudal Fin) xòe tia xanh băng
   */
  function drawTriLobedTailSide(ctx, baseX, baseY, facingDir, p, isBaby, tail0, tail1) {
    const b = -facingDir; // hướng kéo đuôi
    const swayY0 = tail0 ? Math.round(tail0.dy * 0.55) : 0;
    const swayY1 = tail1 ? Math.round(tail1.dy * 0.85) : 0;

    const pedX = baseX + b * (isBaby ? 5 : 8);
    const pedY = baseY + swayY0;

    // Cuống đuôi thuôn mượt
    drawTaperedSegment(ctx, baseX, baseY, pedX, pedY, isBaby ? 4.2 : 5.4, isBaby ? 2.5 : 3.2, p.body);

    // 3 thùy đuôi cổ đại: Thùy trên, Thùy dưới, và Chóp thùy giữa (epicaudal lobe)
    const lobeLen = isBaby ? 7 : 10;
    const lobeSpread = isBaby ? 6 : 9;

    const upTipX = clamp(pedX + b * lobeLen, 2, CELL_W - 3);
    const upTipY = clamp(pedY - lobeSpread + swayY1, 2, CELL_H - 3);
    const loTipX = clamp(pedX + b * lobeLen, 2, CELL_W - 3);
    const loTipY = clamp(pedY + lobeSpread + swayY1, 2, CELL_H - 3);
    const midTipX = clamp(pedX + b * (lobeLen + (isBaby ? 3 : 5)), 1, CELL_W - 2);
    const midTipY = clamp(pedY + swayY1, 3, CELL_H - 4);

    // Quét màng vây 3 thùy mượt theo đường cong
    for (let i = 0; i <= lobeLen; i++) {
      const t = i / Math.max(1, lobeLen);
      const x = clamp(Math.round(pedX + b * i), 2, CELL_W - 3);
      const yTop = Math.round(pedY - lobeSpread * Math.pow(t, 0.82) + swayY1 * t);
      const yBot = Math.round(pedY + lobeSpread * Math.pow(t, 0.82) + swayY1 * t);
      for (let y = clamp(yTop, 2, CELL_H - 3); y <= clamp(yBot, 2, CELL_H - 3); y++) {
        const isEdge = (y === yTop || y === yBot || i === lobeLen);
        const isRay = (Math.abs(y - pedY) % 3 === 0);
        let col = p.fin.base;
        if (isEdge) col = p.elemGlow || p.ray;
        else if (isRay) col = p.fin.rim;
        else if (y > pedY + 2) col = p.fin.mid;
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Thùy giữa nhô dài (đặc trưng độc nhất của Cá Coelacanth)
    drawTaperedSegment(ctx, pedX, pedY, midTipX, midTipY, isBaby ? 2.0 : 2.6, 1.0, p.body);
    px(ctx, midTipX, midTipY, 1, 1, p.elemGlow || p.ray);
    // Tia sáng chóp thùy trên & dưới
    px(ctx, upTipX, upTipY, 1, 1, p.ray);
    px(ctx, loTipX, loTipY, 1, 1, p.ray);
  }

  /**
   * Dựng hình Cá Coelacanth góc ngang (Left / Right) — Vây xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 38 -> 1px outline tại y = 39 (footGap = 0)
    const bobY = Math.round((pose.breathY || 0) * 0.6);
    const atkPush = pose.isAtk ? Math.round((pose.strike * 3.5 - pose.anticipation * 2.0)) : 0;

    if (pose.isKO) {
      // Cá KO lật ngửa bụng sáng nổi ngang mặt nước
      const cx = Math.round(CELL_W * 0.50);
      const cy = groundY - (isBaby ? 9 : 10);
      drawTriLobedTailSide(ctx, cx - f * (isBaby ? 9 : 13), cy, f, p, isBaby, { dx: 0, dy: 2 }, { dx: 0, dy: 3 });
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 18, isBaby ? 6.5 : 8.5, p.belly, -f * 0.25);
      drawOrganicEllipse(ctx, cx, cy + (isBaby ? 3 : 4), isBaby ? 11 : 15, isBaby ? 3.5 : 4.5, p.body, -f * 0.25);
      // Vây lưng rũ chạm chuẩn đáy khung y = 38
      drawLobeFinSide(ctx, cx - f * 2, cy + 5, cx - f * 6, groundY, p.body, p.fin, p.ray);
      // Mắt X
      const ex = clamp(cx + f * (isBaby ? 8 : 11), 2, CELL_W - 4);
      px(ctx, ex, cy + 1, 2, 1, p.outline);
      px(ctx, ex + 1, cy + 2, 1, 1, p.outline);
      return;
    }

    const cx = Math.round(CELL_W * 0.52 + f * atkPush);
    const cy = Math.round((isBaby ? 24 : 23) + bobY);

    const rowA = pose.legFar ? Math.round(pose.legFar.x * 0.7) : 0;
    const rowB = pose.legNear ? Math.round(pose.legNear.x * 0.7) : 0;

    // 1. Cặp vây tay phía xa (tối hơn 21%, lệch pha +5px)
    drawLobeFinSide(
      ctx,
      cx + f * (isBaby ? 6 : 9),
      cy + (isBaby ? 4 : 5),
      clamp(cx + f * (isBaby ? 3 : 4) + rowA, 2, CELL_W - 3),
      clamp(cy + (isBaby ? 11 : 13), 2, groundY),
      p.bodyFar,
      p.finFar,
      p.finFar.rim
    );
    drawLobeFinSide(
      ctx,
      cx - f * (isBaby ? 1 : 2),
      cy + (isBaby ? 5 : 6),
      clamp(cx - f * (isBaby ? 4 : 6) - rowA, 2, CELL_W - 3),
      groundY,
      p.bodyFar,
      p.finFar,
      p.finFar.rim
    );

    // 2. Hai vây lưng đặc trưng (Vây lưng trước xòe quạt gai; Vây lưng sau có cuống thịt)
    const d1H = isBaby ? 5 : (isMale ? 9 : 7);
    const d1X = cx + f * (isBaby ? 1 : 2);
    for (let i = 0; i < (isBaby ? 6 : 8); i++) {
      const t = i / (isBaby ? 5 : 7);
      const colH = Math.max(1, Math.round(d1H * Math.sin(clamp(t, 0.1, 0.95) * Math.PI)));
      const vx = clamp(d1X - f * i, 2, CELL_W - 3);
      for (let h = 1; h <= colH; h++) {
        const vy = clamp(cy - (isBaby ? 5 : 7) - h, 2, CELL_H - 3);
        ctx.fillStyle = h === colH ? (p.elemGlow || p.ray) : (i % 2 === 0 ? p.fin.rim : p.fin.base);
        ctx.fillRect(vx, vy, 1, 1);
      }
    }
    // Vây lưng sau dạng cuống thịt
    drawLobeFinSide(
      ctx,
      cx - f * (isBaby ? 7 : 10),
      cy - (isBaby ? 4 : 5),
      clamp(cx - f * (isBaby ? 11 : 15), 2, CELL_W - 3),
      clamp(cy - (isBaby ? 9 : 12), 2, CELL_H - 3),
      p.body,
      p.fin,
      p.ray
    );

    // 3. Đuôi 3 thùy cổ đại
    drawTriLobedTailSide(ctx, cx - f * (isBaby ? 10 : 14), cy, f, p, isBaby, pose.tail0, pose.tail1);

    // 4. Thân cá vảy giáp thuôn mượt 4 sắc độ + bụng ánh bạc kem
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 18, isBaby ? 6.8 : 8.8, p.body, -f * 0.35);
    drawOrganicEllipse(ctx, cx + f * 1, cy + (isBaby ? 3.2 : 4.2), isBaby ? 10 : 14, isBaby ? 3.0 : 4.0, p.belly, -f * 0.2);

    // Sống lưng xanh thẫm
    for (let k = -2; k <= 2; k++) {
      px(ctx, clamp(cx + k * (isBaby ? 3 : 4), 2, CELL_W - 4), clamp(cy - (isBaby ? 6 : 8), 2, CELL_H - 4), 3, 2, p.dorsal.mid);
    }

    // Đốm trắng bạc cổ đại lấm tấm đặc trưng trên vảy Coelacanth
    const spots = isBaby
      ? [[-4, -2], [0, -1], [4, -2], [-2, 1], [3, 1]]
      : [[-9, -2], [-5, -4], [-2, -1], [2, -3], [6, -1], [-7, 1], [-1, 2], [4, 1], [-11, 0]];
    for (let i = 0; i < spots.length; i++) {
      const sx = clamp(cx + spots[i][0] * f, 2, CELL_W - 3);
      const sy = clamp(cy + spots[i][1], 2, CELL_H - 3);
      px(ctx, sx, sy, 1, 1, p.spot);
    }

    // 5. Đầu cá, nắp mang xương & miệng đớp nước
    const headX = clamp(cx + f * (isBaby ? 11 : 15), 4, CELL_W - 5);
    const headY = cy + (isBaby ? 0 : 0);
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 5.2 : 6.8, isBaby ? 4.8 : 5.8, p.body, -f * 0.35);

    // Nắp mang xương uốn cong (operculum)
    const gillX = clamp(cx + f * (isBaby ? 7 : 10), 2, CELL_W - 3);
    px(ctx, gillX, cy - 3, 1, 6, p.dorsal.deep);
    px(ctx, clamp(gillX + f * 1, 2, CELL_W - 3), cy - 2, 1, 4, p.body.rim);

    // Miệng hếch cổ đại & bọt khí khi Strike
    const mouthX = clamp(headX + f * (isBaby ? 4 : 6), 1, CELL_W - 2);
    const mouthOpen = pose.isAtk ? clamp(Math.round(pose.anticipation * 2 + pose.strike * 3), 0, 3) : 0;
    px(ctx, mouthX, headY + 1, 1, 1 + mouthOpen, p.outline);
    if (pose.isAtk && pose.strike > 0.25) {
      const bx = clamp(mouthX + f * 2, 1, CELL_W - 3);
      px(ctx, bx, clamp(headY - 2, 2, CELL_H - 3), 2, 2, p.elemGlow || '#e8fcff');
      px(ctx, clamp(bx + f * 1, 1, CELL_W - 2), clamp(headY + 2, 2, CELL_H - 3), 1, 1, '#ffffff');
    }

    // Mắt (Cá con mắt to 2 đốm sáng + má hồng; Trưởng thành mắt vàng ánh biển sâu)
    const eyeX = clamp(headX + f * (isBaby ? 1 : 2), 2, CELL_W - 4);
    const eyeY = headY - 2;
    if (pose.isBlink) {
      px(ctx, eyeX, eyeY + 1, isBaby ? 3 : 2, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 3, '#101d26');
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 1, 1, '#ffffff');
      px(ctx, eyeX + (f < 0 ? 1 : 2), eyeY + 1, 1, 1, '#ffffff');
      px(ctx, clamp(eyeX + f * 1, 2, CELL_W - 4), eyeY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, eyeX, eyeY, 2, 2, p.eyeIris);
      px(ctx, eyeX + (f < 0 ? 0 : 1), eyeY, 1, 2, p.eyePupil);
      px(ctx, eyeX + (f < 0 ? 1 : 0), eyeY, 1, 1, '#ffffff');
    }

    // 6. Cặp vây tay phía gần (lobe-fin rõ cuống thịt) + vây hậu môn chạm chuẩn y = 38 (footGap = 0)
    drawLobeFinSide(
      ctx,
      cx + f * (isBaby ? 4 : 6),
      cy + (isBaby ? 4 : 5),
      clamp(cx - f * (isBaby ? 1 : 2) + rowB, 2, CELL_W - 3),
      clamp(cy + (isBaby ? 11 : 13), 2, groundY),
      p.body,
      p.fin,
      p.ray
    );
    drawLobeFinSide(
      ctx,
      cx - f * (isBaby ? 4 : 6),
      cy + (isBaby ? 5 : 6),
      clamp(cx - f * (isBaby ? 7 : 10) - rowB, 2, CELL_W - 3),
      groundY,
      p.body,
      p.fin,
      p.ray
    );
  }

  /**
   * Dựng hình Cá Coelacanth góc Chính diện (Down) — Xòe 2 cặp vây tay chèo nước 2 bên
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 38
    const bobY = Math.round((pose.breathY || 0) * 0.6);

    if (pose.isKO) {
      const cy = groundY - 9;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 8 : 10, isBaby ? 6 : 8, p.belly, -0.2);
      drawLobeFinSide(ctx, cx, cy + 5, cx, groundY, p.body, p.fin, p.ray);
      px(ctx, cx - 5, cy + 1, 2, 1, p.outline);
      px(ctx, cx + 3, cy + 1, 2, 1, p.outline);
      return;
    }

    const cy = Math.round((isBaby ? 24 : 23) + bobY);
    const finFlap = pose.legNear ? Math.round(pose.legNear.y * 0.9) : 0;

    // 1. Vây lưng trên xòe tia sáng (Đực cao hơn)
    const dH = isBaby ? 6 : (isMale ? 10 : 8);
    px(ctx, cx - 1, Math.max(2, cy - 8 - dH), 3, dH, p.fin.base);
    px(ctx, cx, Math.max(2, cy - 8 - dH), 1, dH, p.elemGlow || p.ray);

    // 2. Cặp vây bụng sau ló 2 bên chạm chuẩn đáy khung (y = 38)
    for (let s = -1; s <= 1; s += 2) {
      drawLobeFinSide(ctx, cx + s * 4, cy + 6, cx + s * (isBaby ? 8 : 11), groundY, p.bodyFar, p.finFar, p.finFar.rim);
    }

    // 3. Cặp vây ngực tay chèo dang rộng 2 bên
    for (let s = -1; s <= 1; s += 2) {
      drawLobeFinSide(
        ctx,
        cx + s * (isBaby ? 7 : 9),
        cy + 2,
        clamp(cx + s * (isBaby ? 15 : 20), 2, CELL_W - 3),
        clamp(cy + 6 + (s < 0 ? finFlap : -finFlap), 4, groundY - 2),
        p.body,
        p.fin,
        p.ray
      );
    }

    // 4. Thân & Đầu chính diện 4 sắc độ + bụng sáng + đốm trắng cổ đại
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 8.5 : 10.5, isBaby ? 7.5 : 9.2, p.body, -0.25);
    drawOrganicEllipse(ctx, cx, cy + 4, isBaby ? 5.8 : 7.2, isBaby ? 3.5 : 4.2, p.belly, -0.15);
    px(ctx, cx - 4, cy - 4, 1, 1, p.spot);
    px(ctx, cx + 3, cy - 3, 1, 1, p.spot);
    px(ctx, cx - 2, cy - 6, 1, 1, p.spot);

    // Miệng chính diện & bọt khí khi Strike
    const mouthOpen = pose.isAtk ? clamp(Math.round(pose.strike * 3), 0, 3) : 0;
    px(ctx, cx - 3, cy + 3, 7, 1 + mouthOpen, p.outline);
    if (pose.isAtk && pose.strike > 0.25) {
      px(ctx, cx - 5, cy + 6, 2, 2, p.elemGlow || '#e8fcff');
      px(ctx, cx + 4, cy + 5, 2, 2, '#ffffff');
    }

    // Đôi mắt 2 bên đầu
    const eyeOff = isBaby ? 5 : 6;
    if (pose.isBlink) {
      px(ctx, cx - eyeOff - 1, cy - 1, 3, 1, p.outline);
      px(ctx, cx + eyeOff - 1, cy - 1, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = cx + s * eyeOff - 1;
        px(ctx, ex, cy - 2, 3, 3, '#101d26');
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
  }

  /**
   * Dựng hình Cá Coelacanth góc Từ sau (Up) — Nổi bật đuôi 3 thùy & vây lưng giữa
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 38
    const bobY = Math.round((pose.breathY || 0) * 0.6);

    if (pose.isKO) {
      const cy = groundY - 9;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 8 : 10, isBaby ? 6 : 8, p.belly, 0.2);
      drawLobeFinSide(ctx, cx, cy + 5, cx, groundY, p.body, p.fin, p.ray);
      return;
    }

    const cy = Math.round((isBaby ? 22 : 21) + bobY);
    const finFlap = pose.legNear ? Math.round(pose.legNear.y * 0.9) : 0;
    const tSway = pose.tail1 ? Math.round(pose.tail1.dx * 1.1) : 0;

    // 1. Cặp vây ngực tay chèo phía trước (tối hơn nhẹ)
    for (let s = -1; s <= 1; s += 2) {
      drawLobeFinSide(
        ctx,
        cx + s * (isBaby ? 7 : 9),
        cy + 1,
        clamp(cx + s * (isBaby ? 15 : 20), 2, CELL_W - 3),
        clamp(cy + 4 + (s < 0 ? finFlap : -finFlap), 4, groundY - 3),
        p.bodyFar,
        p.finFar,
        p.finFar.rim
      );
    }

    // 2. Thân lưng nhìn từ sau + đốm bạc cổ đại
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 8.5 : 10.5, isBaby ? 7.5 : 9.2, p.body, 0.2);
    px(ctx, cx - 4, cy - 3, 1, 1, p.spot);
    px(ctx, cx + 4, cy - 2, 1, 1, p.spot);
    px(ctx, cx - 2, cy + 2, 1, 1, p.spot);
    px(ctx, cx + 2, cy + 3, 1, 1, p.spot);

    // 3. Vây lưng trên dọc sống lưng
    const dH = isBaby ? 6 : (isMale ? 10 : 8);
    px(ctx, cx - 1, Math.max(2, cy - 7 - dH), 3, dH, p.fin.base);
    px(ctx, cx, Math.max(2, cy - 7 - dH), 1, dH, p.elemGlow || p.ray);

    // 4. Đuôi 3 thùy uốn lượn phía trước chạm chuẩn đáy khung (y = 38)
    const tx = clamp(cx + tSway, 12, CELL_W - 13);
    drawTaperedSegment(ctx, cx, cy + 5, tx, groundY - 4, isBaby ? 3.5 : 4.4, 2.0, p.body);
    // Quạt đuôi 3 thùy chạm y = 38
    px(ctx, tx - 5, groundY - 5, 11, 4, p.fin.base);
    px(ctx, tx - 6, groundY - 3, 13, 2, p.fin.rim);
    px(ctx, tx - 2, groundY - 2, 5, 3, p.body.mid);
    px(ctx, tx - 1, groundY, 3, 1, p.elemGlow || p.ray);
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderCoelacanthPose(ctx, dir, pose, pal) {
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
    const outlineCol = (pal && pal.outline) || '#0e2430';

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
    down:  toAnchor(32, 22),
    up:    toAnchor(32, 16),
    left:  toAnchor(16, 22),
    right: toAnchor(48, 22)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(32, 18),
    up:    toAnchor(32, 21),
    left:  toAnchor(31, 18),
    right: toAnchor(33, 18)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(32, 27),
    up:    toAnchor(32, 13),
    left:  toAnchor(10, 24),
    right: toAnchor(54, 24)
  };

  const COELACANTH_MODEL = {
    id: 'coelacanth',
    name: 'Cá Coelacanth',
    habitat: 'water',
    weightClass: 'light',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 34,
    headOverlayRatio: 0.40,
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
        tail0: frameName === 'walk_a' ? { dx: 1.5, dy: -1.4 } : (frameName === 'walk_b' ? { dx: -1.5, dy: 1.4 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 2.8, dy: -2.2 } : (frameName === 'walk_b' ? { dx: -2.8, dy: 2.2 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.5, y: -1.5 } : (frameName === 'walk_b' ? { x: 2.5, y: 1.5 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.5, y: 1.5 } : (frameName === 'walk_b' ? { x: -2.5, y: -1.5 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderCoelacanthPose(ctx, dir || 'right', pose, pal, shading);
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
      renderCoelacanthPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[COELACANTH_MODEL.id] = COELACANTH_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);