/**
 * Đường dẫn lưu file: data/models/model_sarco.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #26 (Hệ Nước / Đầm Lầy — Hoàng Đế Cá Sấu Sarcosuchus)
 * Loài: Cá Sấu Chúa (id: 'sarco') — Hệ Nước/Đầm Lầy | SizeTier 2 | Tier Medium | Carnivore | Táp Phục Kích & Xoay Xé Xác
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 104x48 -> 128x59px kéo trường thân thuôn dài thấp đặc trưng của Cá Sấu Chúa Sarcosuchus:
 *   bộ hàm siêu dài đầy răng nanh hình nón so le kết thúc bằng bướu chóp mũi bulla đặc trưng, đôi mắt kính tiềm vọng
 *   gờ cao, hai hàng giáp vảy xương (osteoderm) xanh rêu (#2b704e) viền xanh cốm (#b8e08d), bụng vảy sáng và đuôi
 *   mái chèo có gai răng cưa 2 đốt uốn lượn; 0% khối hộp chữ nhật thô.
 * - Phối màu xanh rêu đầm lầy (#2b704e) + viền giáp xanh cốm (#b8e08d) + bụng kem vảy ngang độc nhất, đổ bóng
 *   4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân & mắt phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Táp Phục Kích & Cú Xoay Xé Xác 3 pha (Anticipation mở toang hàm trên -> Strike lao táp sập hàm kèm tia
 *   bọt nước/cắn -> Recoil), 4 bàn chân khuỳnh có móng chạm sát đáy khung vẽ (y = 46 -> 0px hở đất ở cả 4 hướng),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên giữa lưng
 *   không đội lên cổ/đầu, down đầu mõm dài đè lên trước mũi yên).
 * - Hỗ trợ đầy đủ Cá Sấu Con dễ thương (isBaby: mõm ngắn tròn xinh, mắt to 2 đốm sáng, má hồng, vảy lưng nhỏ),
 *   dị hình Đực/Cái (Đực bướu mũi bulla to & gai đuôi cao sắc nét), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 104;
  const CELL_H = 48;
  const DISPLAY_W = 128;
  const DISPLAY_H = 59;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 43, g: 112, b: 78 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 43, g: 112, b: 78 };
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
      rim: mixHex(baseHex, '#ecffdc', rimMix != null ? rimMix : 0.28),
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
    const baseHex = src.body || src.primary || src.color || '#2b704e';
    const accentHex = src.accent || src.secondary || '#b8e08d';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.28, 0.79, 0.55);
    const bodyFar = darken4Tones(body, 0.79);
    const scute = make4Tones(mixHex(baseHex, '#112e21', 0.46), 0.20, 0.78, 0.54);
    const scuteHi = make4Tones(accentHex, 0.30, 0.82, 0.62);
    const belly = make4Tones(mixHex(accentHex, '#f0f5dc', 0.52), 0.28, 0.84, 0.66);
    const claw = make4Tones('#dfd8c0', 0.26, 0.76, 0.50);
    const clawFar = darken4Tones(claw, 0.79);
    const tooth = '#f9f7ec';
    const mouthInner = '#9c2d42';
    const mouthDeep = '#5c1524';
    const eyeIris = '#ffd23b';
    const eyePupil = '#111a14';
    const outline = src.outline || '#0f2419';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7224';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      body, bodyFar, scute, scuteHi, belly, claw, clawFar,
      tooth, mouthInner, mouthDeep, eyeIris, eyePupil,
      outline, elemType, elemGlow,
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
   * Vẽ đoạn thân/đuôi/chân thuôn mượt 4 sắc độ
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
   * Vẽ chân bò khuỳnh bọc vảy có móng sắc chạm sát đáy khung (y = groundY = 46)
   */
  function drawCrocLegSide(ctx, hipX, hipY, groundY, facingDir, tones, clawTones, isBaby, liftY, stepX) {
    const f = facingDir;
    const fy = clamp(Math.round(groundY - (liftY || 0)), 14, CELL_H - 2);
    const kneeX = clamp(Math.round(hipX - f * 2 + (stepX || 0) * 0.5), 2, CELL_W - 3);
    const kneeY = Math.round((hipY + fy) * 0.5);
    const ankleX = clamp(Math.round(hipX + f * 1 + (stepX || 0)), 2, CELL_W - 3);

    drawTaperedSegment(ctx, hipX, hipY, kneeX, kneeY, isBaby ? 2.4 : 3.4, isBaby ? 1.8 : 2.5, tones);
    drawTaperedSegment(ctx, kneeX, kneeY, ankleX, fy - 2, isBaby ? 1.8 : 2.4, isBaby ? 1.4 : 1.8, tones);

    // Bàn chân 3 móng bám đất chuẩn tại y = fy
    const footLen = isBaby ? 6 : 8;
    const sx = f < 0 ? ankleX - footLen + 2 : ankleX - 1;
    px(ctx, clamp(sx, 1, CELL_W - 2 - footLen), fy - 2, footLen, 2, tones.mid);
    px(ctx, clamp(sx + (f < 0 ? 1 : 0), 1, CELL_W - 2 - (footLen - 1)), fy, footLen - 1, 1, tones.deep);
    px(ctx, clamp(ankleX + f * (footLen - 2), 1, CELL_W - 2), fy - 1, 1, 1, clawTones.rim);
    px(ctx, clamp(ankleX + f * (footLen - 2), 1, CELL_W - 2), fy, 1, 1, clawTones.base);
  }

  /**
   * Vẽ đuôi mái chèo có hàng gai vây răng cưa (serrated scutes) 2 đốt uốn lượn
   */
  function drawCrocTailSide(ctx, baseX, baseY, facingDir, p, isBaby, isMale, tail0, tail1) {
    const b = -facingDir;
    const len1 = isBaby ? 12 : 18;
    const len2 = isBaby ? 11 : 18;

    const midX = baseX + b * len1 + (tail0 ? tail0.dx * 0.45 : 0);
    const midY = baseY + (isBaby ? 1 : 1) + (tail0 ? tail0.dy * 0.55 : 0);
    const tipX = clamp(midX + b * len2 + (tail1 ? tail1.dx * 0.65 : 0), 2, CELL_W - 3);
    const tipY = clamp(midY + (tail1 ? tail1.dy * 0.85 : 0), 8, CELL_H - 5);

    drawTaperedSegment(ctx, baseX, baseY, midX, midY, isBaby ? 4.2 : 5.8, isBaby ? 2.5 : 3.4, p.body);
    drawTaperedSegment(ctx, midX, midY, tipX, tipY, isBaby ? 2.5 : 3.4, isBaby ? 1.0 : 1.3, p.body);
    drawTaperedSegment(ctx, baseX, baseY + (isBaby ? 2 : 3), midX, midY + 1, isBaby ? 1.8 : 2.4, 1.0, p.belly);

    // Hàng gai vây răng cưa dọc sống đuôi (Đực dựng cao sắc nét hơn)
    const scuteCount = isBaby ? 5 : 9;
    const scuteH = isBaby ? 2 : (isMale ? 4 : 3);
    for (let i = 1; i <= scuteCount; i++) {
      const t = i / (scuteCount + 1);
      const sx = Math.round(baseX + (tipX - baseX) * t);
      const sy = Math.round(baseY + (tipY - baseY) * t);
      const h = Math.max(1, Math.round(scuteH * (1 - t * 0.45)));
      const yTop = clamp(sy - Math.round((isBaby ? 3 : 4) * (1 - t * 0.5)) - h, 2, CELL_H - 4);
      px(ctx, clamp(sx, 2, CELL_W - 4), yTop, 2, h, p.scute.base);
      px(ctx, clamp(sx, 2, CELL_W - 3), yTop, 1, 1, p.elemGlow || p.scuteHi.rim);
    }
  }

  /**
   * Vẽ Đầu & Bộ Hàm Cá Sấu Chúa Siêu Dài kèm Bướu Chóp Mũi Bulla + Mắt Kính Tiềm Vọng
   */
  function drawSarcoHeadSide(ctx, headX, headY, facingDir, p, isBaby, isMale, pose) {
    const f = facingDir;
    const hx = Math.round(headX);
    const hy = Math.round(headY);
    const jawOpen = pose.isAtk
      ? clamp(Math.round((pose.anticipation * 4.5 + pose.strike * 6.0) * (isBaby ? 0.65 : 1)), 0, 6)
      : (pose.isKO ? 1 : 0);

    // Mắt gờ cao phía xa (2.5D tối hơn 21%, lệch pha)
    drawOrganicEllipse(ctx, clamp(hx + f * 3, 2, CELL_W - 3), hy - (isBaby ? 4 : 5), isBaby ? 2.2 : 2.6, isBaby ? 2.0 : 2.4, p.bodyFar, -f * 0.2);

    // Sọ sau phẳng bọc giáp
    drawOrganicEllipse(ctx, hx, hy, isBaby ? 5.6 : 7.4, isBaby ? 4.0 : 4.8, p.body, -f * 0.35);

    // Mõm trên siêu dài đặc trưng Sarcosuchus (nghiêng lên khi há hàm)
    const snoutLen = isBaby ? 10 : 20;
    const snoutTipX = clamp(hx + f * snoutLen, 3, CELL_W - 4);
    const upperLift = jawOpen > 0 ? Math.round(jawOpen * 0.65) : 0;
    const tipY = clamp(hy - upperLift, 4, CELL_H - 8);

    drawTaperedSegment(ctx, hx + f * 3, hy - 1, snoutTipX, tipY, isBaby ? 3.2 : 3.9, isBaby ? 1.8 : 2.2, p.body);

    // Bướu chóp mũi Bulla (đặc trưng độc nhất của Sarcosuchus — Đực to nổi bật)
    const bullaR = isBaby ? 2.0 : (isMale ? 3.2 : 2.5);
    drawOrganicEllipse(ctx, snoutTipX, tipY - 0.5, bullaR, bullaR * 0.9, p.body, -f * 0.3);
    px(ctx, clamp(snoutTipX, 2, CELL_W - 3), clamp(tipY - 2, 2, CELL_H - 3), 1, 1, p.outline); // lỗ mũi trên bulla

    // Khoang miệng đỏ thẫm khi há hàm
    const lowerY = clamp(hy + (isBaby ? 2 : 3) + Math.round(jawOpen * 0.45), 6, CELL_H - 4);
    if (jawOpen > 0) {
      const mStartX = f < 0 ? snoutTipX + 2 : hx + 2;
      const mW = Math.max(4, Math.abs(snoutTipX - hx) - 3);
      px(ctx, clamp(mStartX, 2, CELL_W - 2 - mW), Math.min(tipY + 1, hy + 1), mW, jawOpen + 1, p.mouthInner);
      px(ctx, clamp(hx + f * 2, 2, CELL_W - 5), hy + 1, 3, jawOpen, p.mouthDeep);
    }

    // Hàm dưới thuôn dài vảy sáng
    drawTaperedSegment(ctx, hx + f * 2, hy + (isBaby ? 2 : 3), snoutTipX - f * 1, lowerY, isBaby ? 2.0 : 2.4, isBaby ? 1.2 : 1.5, p.belly);

    // Hàng răng nanh hình nón so le dày đặc dọc 2 hàm
    const toothCount = isBaby ? 4 : 7;
    for (let i = 0; i < toothCount; i++) {
      const t = (i + 1) / (toothCount + 1);
      const tx = Math.round(hx + f * 3 + (snoutTipX - (hx + f * 3)) * t);
      const ty = Math.round(hy + (tipY - hy) * t) + 2;
      if (tx < 2 || tx > CELL_W - 3) continue;
      const big = (!isBaby && (i === 1 || i === 4 || i === 6));
      px(ctx, tx, clamp(ty, 2, CELL_H - 3), 1, big ? 2 : 1, p.tooth);
      if (jawOpen >= 2 && i % 2 === 0) {
        px(ctx, tx, clamp(lowerY - 1, 2, CELL_H - 3), 1, 1, p.tooth);
      }
    }

    // Mắt kính tiềm vọng phía gần (Con non mắt to 2 đốm sáng + má hồng; Trưởng thành mắt vàng hổ phách)
    const eyeCx = clamp(hx + f * (isBaby ? 0 : 1), 3, CELL_W - 4);
    const eyeCy = hy - (isBaby ? 4 : 5);
    drawOrganicEllipse(ctx, eyeCx, eyeCy, isBaby ? 2.6 : 3.0, isBaby ? 2.4 : 2.7, p.body, -f * 0.3);

    if (pose.isKO) {
      px(ctx, eyeCx - 1, eyeCy, 2, 1, p.outline);
      px(ctx, eyeCx, eyeCy + 1, 1, 1, p.outline);
    } else if (pose.isBlink) {
      px(ctx, eyeCx - 1, eyeCy, 3, 1, p.outline);
    } else if (isBaby) {
      px(ctx, eyeCx - 1, eyeCy - 1, 3, 3, '#111a14');
      px(ctx, eyeCx - 1, eyeCy - 1, 1, 1, '#ffffff');
      px(ctx, eyeCx + 1, eyeCy + 1, 1, 1, '#ffffff');
      px(ctx, clamp(eyeCx + f * 1, 2, CELL_W - 4), eyeCy + 3, 2, 1, p.cheek);
    } else {
      px(ctx, eyeCx - 1, eyeCy - 1, 2, 2, p.eyeIris);
      px(ctx, eyeCx + (f < 0 ? -1 : 0), eyeCy - 1, 1, 2, p.eyePupil);
      px(ctx, eyeCx + (f < 0 ? 0 : -1), eyeCy - 1, 1, 1, '#ffffff');
    }

    // Hiệu ứng táp hàm & tia bọt nước khi Strike
    if (pose.isAtk && pose.strike > 0.25) {
      const fxX = clamp(snoutTipX + f * 2, 1, CELL_W - 3);
      const fxY = clamp(tipY + 2, 2, CELL_H - 6);
      const spark = p.elemGlow || '#e8ffdf';
      px(ctx, fxX, fxY - 2, 2, 1, spark);
      px(ctx, clamp(fxX + f * 1, 1, CELL_W - 3), fxY, 2, 1, '#ffffff');
      px(ctx, fxX, fxY + 2, 2, 1, p.scuteHi.rim);
    }
  }

  /**
   * Dựng hình Cá Sấu Chúa góc ngang (Left / Right) — 2.5D rõ chân & mắt xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir;
    const groundY = CELL_H - 2; // 46 -> 1px outline tại y = 47 (footGap = 0)
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cx = Math.round(CELL_W * 0.50);
      const cy = groundY - (isBaby ? 6 : 7);
      drawCrocTailSide(ctx, cx - f * (isBaby ? 11 : 16), cy + 1, f, p, isBaby, isMale, { dx: 0, dy: 2 }, { dx: 0, dy: 3 });
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 14 : 20, isBaby ? 5.5 : 6.8, p.body, -f * 0.25);
      drawOrganicEllipse(ctx, cx, cy + 2, isBaby ? 11 : 16, isBaby ? 3.2 : 4.2, p.belly, -f * 0.2);
      drawCrocLegSide(ctx, cx - f * 9, cy + 2, groundY, f, p.body, p.claw, isBaby, 0, 0);
      drawCrocLegSide(ctx, cx + f * 9, cy + 2, groundY, f, p.body, p.claw, isBaby, 0, 0);
      drawSarcoHeadSide(ctx, cx + f * (isBaby ? 14 : 21), cy + 1, f, p, isBaby, isMale, pose);
      return;
    }

    const atkPush = pose.isAtk ? Math.round(pose.strike * 4.0 - pose.anticipation * 2.5) : 0;
    const stepA = pose.legFar ? Math.round(pose.legFar.x * 1.3) : 0;
    const liftA = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const stepB = pose.legNear ? Math.round(pose.legNear.x * 1.3) : 0;
    const liftB = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;

    const cx = Math.round(CELL_W * 0.48 + f * atkPush);
    const cy = Math.round((isBaby ? 35 : 33) + breathY * 0.5);

    // 1. Hai chân phía xa (tối hơn 21%, lệch pha +5px)
    const hindX = cx - f * (isBaby ? 8 : 12);
    const frontX = cx + f * (isBaby ? 8 : 12);
    drawCrocLegSide(ctx, hindX + f * 5, cy + 3, groundY, f, p.bodyFar, p.clawFar, isBaby, liftA, stepA);
    drawCrocLegSide(ctx, frontX + f * 5, cy + 3, groundY, f, p.bodyFar, p.clawFar, isBaby, liftB, stepB);

    // 2. Đuôi mái chèo răng cưa dài 2 đốt
    drawCrocTailSide(
      ctx,
      cx - f * (isBaby ? 11 : 17),
      cy + 1,
      f,
      p,
      isBaby,
      isMale,
      pose.tail0,
      pose.tail1
    );

    // 3. Thân cá sấu dài thấp bọc giáp 4 sắc độ + bụng vảy sáng
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 15 : 22, isBaby ? 6.2 : 8.0, p.body, -f * 0.35);
    drawOrganicEllipse(ctx, cx + f * 1, cy + (isBaby ? 3.2 : 4.2), isBaby ? 12 : 17, isBaby ? 2.6 : 3.4, p.belly, -f * 0.2);

    // Hai hàng tấm giáp vảy xương (osteoderm) nổi khối chạy dọc lưng
    const scuteCount = isBaby ? 5 : 8;
    for (let i = 0; i < scuteCount; i++) {
      const sx = Math.round(cx - f * (isBaby ? 10 : 15) + f * i * (isBaby ? 4.5 : 4.2));
      const sy = cy - (isBaby ? 5 : 7);
      px(ctx, clamp(sx, 2, CELL_W - 5), clamp(sy, 2, CELL_H - 4), 3, isBaby ? 2 : 3, p.scute.base);
      px(ctx, clamp(sx, 2, CELL_W - 4), clamp(sy - 1, 2, CELL_H - 4), 2, 1, p.elemGlow || p.scuteHi.rim);
      // Vằn hông sẫm
      if (i % 2 === 0) {
        px(ctx, clamp(sx + f, 2, CELL_W - 4), clamp(cy - 2, 2, CELL_H - 4), 2, 3, p.scute.mid);
      }
    }

    // 4. Hai chân phía gần bám sát đáy khung (y = 46 -> footGap = 0)
    drawCrocLegSide(ctx, hindX, cy + 3, groundY, f, p.body, p.claw, isBaby, liftB, stepB);
    drawCrocLegSide(ctx, frontX, cy + 3, groundY, f, p.body, p.claw, isBaby, liftA, stepA);

    // 5. Đầu & bộ hàm siêu dài có bướu mũi bulla
    const headX = clamp(cx + f * (isBaby ? 14 : 21) + (pose.glanceX || 0), 14, CELL_W - 15);
    const headY = clamp(cy - (isBaby ? 1 : 2) + (pose.glanceY || 0) * 0.6, 8, CELL_H - 10);
    drawSarcoHeadSide(ctx, headX, headY, f, p, isBaby, isMale, pose);
  }

  /**
   * Dựng hình Cá Sấu Chúa góc Chính diện (Down) — Mõm dài & mắt gờ cao đè lên trước mũi yên
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 7;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 5.5 : 7, p.belly, -0.2);
      px(ctx, cx - 13, groundY - 2, 6, 3, p.body.mid);
      px(ctx, cx + 8, groundY - 2, 6, 3, p.body.mid);
      px(ctx, cx - 5, cy - 3, 2, 1, p.outline);
      px(ctx, cx + 3, cy - 3, 2, 1, p.outline);
      return;
    }

    const stepL = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const stepR = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;
    const cy = Math.round((isBaby ? 32 : 29) + breathY * 0.5);

    // 1. Đuôi ló nhẹ phía sau lệch pha
    const tailShift = pose.tail0 ? Math.round(pose.tail0.dx * 1.1) : 0;
    drawOrganicEllipse(ctx, cx + tailShift, cy - 10, isBaby ? 4 : 5.5, isBaby ? 4 : 5, p.bodyFar, 0.2);

    // 2. Thân bọc giáp thấp bè 4 sắc độ + bụng vảy sáng
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 12.5 : 16.5, isBaby ? 8.0 : 10.2, p.body, -0.25);
    drawOrganicEllipse(ctx, cx, cy + 4, isBaby ? 8.5 : 11.2, isBaby ? 4.2 : 5.2, p.belly, -0.15);
    // Hàng giáp xương trên lưng
    px(ctx, cx - 6, cy - 7, 3, 2, p.scuteHi.base);
    px(ctx, cx + 4, cy - 7, 3, 2, p.scuteHi.base);

    // 3. Bốn chân khuỳnh hai bên chạm sát đáy y = 46
    for (let s = -1; s <= 1; s += 2) {
      const ly = clamp(groundY - (s < 0 ? stepL : stepR), 14, groundY);
      const fx = cx + s * (isBaby ? 12 : 16);
      drawTaperedSegment(ctx, cx + s * (isBaby ? 8 : 11), cy + 3, fx, ly - 2, isBaby ? 2.4 : 3.2, isBaby ? 1.6 : 2.1, p.body);
      px(ctx, fx - 3, ly - 2, 6, 2, p.body.mid);
      px(ctx, fx - 3, ly, 2, 1, p.claw.base);
      px(ctx, fx, ly, 2, 1, p.claw.rim);
      px(ctx, fx + 2, ly, 1, 1, p.claw.base);
    }

    // 4. Đầu phẳng, mắt kính tiềm vọng & mõm siêu dài vươn thẳng về trước
    const headX = cx + Math.round((pose.glanceX || 0) * 1.2);
    const headY = Math.round((isBaby ? 25 : 22) + breathY * 0.4);
    const jawOpen = pose.isAtk ? clamp(Math.round(pose.anticipation * 3 + pose.strike * 5), 0, 5) : 0;

    drawOrganicEllipse(ctx, headX, headY, isBaby ? 7.5 : 9.4, isBaby ? 5.0 : 5.8, p.body, -0.25);

    // Đôi mắt gờ cao 2 bên đỉnh sọ
    const eyeOff = isBaby ? 4 : 5;
    for (let s = -1; s <= 1; s += 2) {
      const ex = headX + s * eyeOff;
      const ey = headY - 4;
      drawOrganicEllipse(ctx, ex, ey, isBaby ? 2.6 : 3.0, isBaby ? 2.4 : 2.7, p.body, -0.25);
      if (pose.isBlink) {
        px(ctx, ex - 1, ey, 3, 1, p.outline);
      } else if (isBaby) {
        px(ctx, ex - 1, ey - 1, 3, 3, '#111a14');
        px(ctx, ex - 1, ey - 1, 1, 1, '#ffffff');
        px(ctx, ex + 1, ey + 1, 1, 1, '#ffffff');
        px(ctx, ex - 1, ey + 3, 2, 1, p.cheek);
      } else {
        px(ctx, ex - 1, ey - 1, 2, 2, p.eyeIris);
        px(ctx, ex, ey - 1, 1, 2, p.eyePupil);
        px(ctx, ex - 1, ey - 1, 1, 1, '#ffffff');
      }
    }

    // Mõm siêu dài thuôn xuống + bướu mũi bulla phía trước
    const snoutH = isBaby ? 9 : 14;
    drawTaperedSegment(ctx, headX, headY + 2, headX, headY + snoutH, isBaby ? 4.4 : 5.4, isBaby ? 2.8 : 3.5, p.body);
    const bullaR = isBaby ? 3.2 : (isMale ? 4.6 : 3.8);
    drawOrganicEllipse(ctx, headX, headY + snoutH, bullaR, bullaR * 0.75, p.body, -0.2);
    px(ctx, headX - 2, headY + snoutH - 1, 1, 1, p.outline);
    px(ctx, headX + 2, headY + snoutH - 1, 1, 1, p.outline);

    // Khoang miệng & răng nanh 2 bên mõm
    if (jawOpen > 0) {
      px(ctx, headX - 4, headY + snoutH + 1, 9, jawOpen + 1, p.mouthInner);
      px(ctx, headX - 4, headY + snoutH + jawOpen + 1, 9, 2, p.belly.mid);
    }
    px(ctx, headX - 4, headY + snoutH - 2, 1, 2, p.tooth);
    px(ctx, headX - 2, headY + snoutH + 1, 1, 2, p.tooth);
    px(ctx, headX + 2, headY + snoutH + 1, 1, 2, p.tooth);
    px(ctx, headX + 4, headY + snoutH - 2, 1, 2, p.tooth);
  }

  /**
   * Dựng hình Cá Sấu Chúa góc Từ sau (Up) — Yên đặt giữa lưng, 2 hàng giáp xương & đuôi gai răng cưa phía trước
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 46
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - 7;
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 5.5 : 7, p.body, 0.2);
      px(ctx, cx - 13, groundY - 2, 6, 3, p.body.mid);
      px(ctx, cx + 8, groundY - 2, 6, 3, p.body.mid);
      return;
    }

    const stepL = pose.legFar ? Math.max(0, Math.round(-pose.legFar.y * 1.1)) : 0;
    const stepR = pose.legNear ? Math.max(0, Math.round(-pose.legNear.y * 1.1)) : 0;
    const cy = Math.round((isBaby ? 28 : 25) + breathY * 0.5);

    // 1. Đầu & mõm vươn về phía trước
    drawTaperedSegment(ctx, cx, cy - 6, cx, cy - (isBaby ? 15 : 19), isBaby ? 4.4 : 5.4, isBaby ? 2.4 : 3.0, p.bodyFar);
    drawOrganicEllipse(ctx, cx, cy - (isBaby ? 16 : 20), isBaby ? 2.8 : (isMale ? 4.0 : 3.4), 2.4, p.bodyFar, 0.2);

    // 2. Thân lưng bọc giáp rộng 4 sắc độ + 2 hàng vảy xương osteoderm
    drawOrganicEllipse(ctx, cx, cy, isBaby ? 12.5 : 16.5, isBaby ? 8.0 : 10.2, p.body, 0.2);
    for (let y = cy - 6; y <= cy + 4; y += 3) {
      px(ctx, cx - 4, y, 2, 2, p.scute.base);
      px(ctx, cx - 4, y, 1, 1, p.elemGlow || p.scuteHi.rim);
      px(ctx, cx + 3, y, 2, 2, p.scute.base);
      px(ctx, cx + 3, y, 1, 1, p.elemGlow || p.scuteHi.rim);
    }

    // 3. Chân khuỳnh 2 bên bám đất chuẩn y = 46
    for (let s = -1; s <= 1; s += 2) {
      const ly = clamp(groundY - (s < 0 ? stepL : stepR), 14, groundY);
      const fx = cx + s * (isBaby ? 12 : 16);
      drawTaperedSegment(ctx, cx + s * (isBaby ? 8 : 11), cy + 3, fx, ly - 2, isBaby ? 2.4 : 3.2, isBaby ? 1.6 : 2.1, p.body);
      px(ctx, fx - 3, ly - 2, 6, 2, p.body.mid);
      px(ctx, fx - 3, ly, 2, 1, p.claw.mid);
      px(ctx, fx, ly, 2, 1, p.body.deep);
      px(ctx, fx + 2, ly, 1, 1, p.claw.mid);
    }

    // 4. Đuôi mái chèo có gai răng cưa uốn lượn phía trước
    const t0x = pose.tail0 ? pose.tail0.dx * 0.9 : 0;
    const t1x = pose.tail1 ? pose.tail1.dx * 1.2 : 0;
    const midX = cx + t0x;
    const midY = cy + 9;
    const tipX = clamp(cx + t1x, 14, CELL_W - 15);
    const tipY = groundY - 1;

    drawTaperedSegment(ctx, cx, cy + 5, midX, midY, isBaby ? 4.6 : 6.0, isBaby ? 2.8 : 3.6, p.body);
    drawTaperedSegment(ctx, midX, midY, tipX, tipY, isBaby ? 2.8 : 3.6, 1.2, p.body);
    // Hàng gai giữa sống đuôi
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const gx = Math.round(cx + (tipX - cx) * t);
      const gy = Math.round(cy + 6 + (tipY - (cy + 6)) * t);
      px(ctx, clamp(gx, 2, CELL_W - 3), clamp(gy, 2, CELL_H - 3), 1, 2, p.scuteHi.rim);
    }
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderSarcoPose(ctx, dir, pose, pal) {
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
    const outlineCol = (pal && pal.outline) || '#0f2419';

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
    down:  toAnchor(52, 22),
    up:    toAnchor(52, 12),
    left:  toAnchor(31, 31),
    right: toAnchor(73, 31)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(52, 26),
    up:    toAnchor(52, 25),
    left:  toAnchor(54, 28),
    right: toAnchor(50, 28)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(52, 37),
    up:    toAnchor(52, 6),
    left:  toAnchor(11, 31),
    right: toAnchor(93, 31)
  };

  const SARCO_MODEL = {
    id: 'sarco',
    name: 'Cá Sấu Chúa',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 4,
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
        isBlink: false,
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        tail0: frameName === 'walk_a' ? { dx: 1.8, dy: -1.0 } : (frameName === 'walk_b' ? { dx: -1.8, dy: 1.0 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 3.0, dy: -1.5 } : (frameName === 'walk_b' ? { dx: -3.0, dy: 1.5 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -2.6, y: -1.8 } : (frameName === 'walk_b' ? { x: 2.6, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 2.6, y: 0 } : (frameName === 'walk_b' ? { x: -2.6, y: -1.8 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderSarcoPose(ctx, dir || 'right', pose, pal, shading);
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
      renderSarcoPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[SARCO_MODEL.id] = SARCO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);