/**
 * Đường dẫn lưu file: data/models/model_carno.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #19 (Nhóm Gốc — Hung Thần Bò Mộng Tốc Độ Cao)
 * Loài: Carnotaurus (id: 'carno') — Hệ Cạn | SizeTier 2 | Tier Medium | Carnivore | Chạy Nước Rút & Húc Sừng
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 88x58 -> 104x68px đúng tầm vóc Carnotaurus chạy nước rút (spd 130): mõm ngắn vuông dày đặc
 *   trưng, cặp sừng bò mộng vàng xương (#ffd485) cong sắc 2.5D, cặp tay trước tí hon độc nhất, hai hàng vảy
 *   xương (osteoderm) dọc lưng đỏ đất (#9e472d), đùi chạy dài & đuôi thăng bằng; 0% khối hộp thô.
 * - Phối màu đỏ đất nung (#9e472d) + vằn lưng sẫm, bụng cát kem & sừng vàng xương độc nhất, đổ bóng 4 sắc độ
 *   thể tích (rimHighlight -> base -> midShadow -> deep), chân, tay & sừng phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Húc Sừng & Đớp AOE 3 pha (Anticipation chúi đầu hạ sừng -> Strike lao húc há hàm nanh + tia sáng đầu
 *   sừng -> Recoil), 2 bàn chân 3 móng chạm sát đáy khung vẽ (y = 56 -> 0px hở đất ở cả 4 hướng), chuẩn hóa
 *   headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: đầu tròn mõm ngắn, nụ sừng bò nhỏ xinh, mắt to 2 đốm sáng, má hồng),
 *   dị hình Đực/Cái (Đực sừng bò dài cong sắc & hàng vảy lưng nổi đậm), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 88;
  const CELL_H = 58;
  const DISPLAY_W = 104;
  const DISPLAY_H = 68;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 158, g: 71, b: 45 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 158, g: 71, b: 45 };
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
    return rgbToHex(
      a.r + (b.r - a.r) * t,
      a.g + (b.g - a.g) * t,
      a.b + (b.b - a.b) * t
    );
  }

  function build4Tones(baseHex) {
    return {
      rim: mixHex(baseHex, '#ffe4c8', 0.34),
      base: baseHex,
      mid: shadeHex(baseHex, 0.77),
      deep: shadeHex(baseHex, 0.50)
    };
  }

  function buildFar4Tones(tones) {
    return {
      rim: shadeHex(tones.rim, 0.79),
      base: shadeHex(tones.base, 0.79),
      mid: shadeHex(tones.mid, 0.79),
      deep: shadeHex(tones.deep, 0.79)
    };
  }

  function makePalette(pal) {
    const rawBase = (pal && pal.base) || '#9e472d';
    const rawAccent = (pal && pal.accent) || '#ffd485';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: Đực đỏ đất đậm rực, Cái nâu cam sáng thanh gọn, Con non cam đất tươi mềm
    let hideBase = rawBase;
    if (isBaby) hideBase = mixHex(rawBase, '#eb9770', 0.30);
    else if (!isMale) hideBase = mixHex(rawBase, '#c97858', 0.20);

    const hide = build4Tones(hideBase);
    const farHide = buildFar4Tones(hide);

    // Bụng cát kem sáng (countershading)
    const bellyBase = (pal && pal.belly) || mixHex(hideBase, '#f7e4c8', 0.58);
    const belly = build4Tones(bellyBase);

    // Dải sẫm lưng & sọc đuôi
    const stripeBase = mixHex(hide.deep, '#33120b', 0.48);
    const stripe = build4Tones(stripeBase);

    // Cặp sừng bò mộng & vảy xương osteoderm (đổi sắc theo nguyên tố nếu có)
    let hornBase = rawAccent;
    if (elem === 'fire') hornBase = '#ff7b24';
    else if (elem === 'ice') hornBase = '#7aeaff';
    else if (elem === 'lightning') hornBase = '#ffee58';
    else if (elem === 'poison') hornBase = '#9cff38';

    const horn = {
      rim: '#ffffff',
      base: hornBase,
      mid: mixHex(hornBase, '#b88c52', 0.48),
      deep: mixHex(hornBase, '#5e3f1c', 0.65)
    };
    const farHorn = buildFar4Tones(horn);

    const claw = '#f2e8d4';
    const farClaw = shadeHex(claw, 0.79);

    return {
      isBaby,
      isMale,
      elem,
      hide,
      farHide,
      belly,
      stripe,
      horn,
      farHorn,
      claw,
      farClaw,
      mouthRed: '#9e2424',
      fang: '#ffffff',
      eyeIris: isMale ? '#ffbe2e' : '#e6a83c',
      eyeDark: '#170c0a',
      cheek: '#f58c82',
      outline: (pal && pal.outline) || '#1c0e0a'
    };
  }

  // Vẽ hình bầu dục thể tích 4 sắc độ bước pixel hữu cơ (0% khối hộp thô)
  function drawVolumetricOval(ctx, cx, cy, rx, ry, t, opts) {
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const rimFrac = (opts && opts.rimFrac !== undefined) ? opts.rimFrac : 0.24;
    const midFrac = (opts && opts.midFrac !== undefined) ? opts.midFrac : 0.65;
    const deepFrac = (opts && opts.deepFrac !== undefined) ? opts.deepFrac : 0.85;

    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const halfW = Math.round(irx * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (halfW <= 0) continue;
      const y = icy + dy;
      const fracY = (dy + iry) / (2 * iry || 1);

      let rowCol = t.base;
      if (fracY < rimFrac) rowCol = t.rim;
      else if (fracY >= deepFrac) rowCol = t.deep;
      else if (fracY >= midFrac) rowCol = t.mid;

      px(ctx, icx - halfW, y, halfW * 2, 1, rowCol);
      if (halfW >= 4 && fracY >= rimFrac && fracY < deepFrac) {
        px(ctx, icx - halfW, y, 1, 1, t.mid);
        px(ctx, icx + halfW - 1, y, 1, 1, t.mid);
      }
    }
  }

  // Vẽ đoạn nối thon mượt 4 sắc độ
  function drawTaperedSegment(ctx, x0, y0, x1, y1, r0, r1, t) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.4));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = x0 + dx * u;
      const y = y0 + dy * u;
      const r = r0 + (r1 - r0) * u;
      const ir = Math.max(1, Math.round(r));
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ir === 1) {
        px(ctx, ix, iy, 1, 1, u < 0.35 ? t.rim : t.base);
      } else {
        for (let oy = -ir; oy <= ir; oy++) {
          const hw = Math.round(ir * Math.sqrt(Math.max(0, 1 - (oy / (ir + 0.3)) * (oy / (ir + 0.3)))));
          if (hw <= 0) continue;
          const fy = (oy + ir) / (2 * ir);
          const col = fy < 0.28 ? t.rim : (fy > 0.78 ? t.deep : (fy > 0.56 ? t.mid : t.base));
          px(ctx, ix - hw, iy + oy, hw * 2, 1, col);
        }
      }
    }
  }

  // Vẽ chân chạy nước rút siêu dài của Carnotaurus (khớp gập chữ Z + bàn chân 3 móng chạm groundY)
  function drawSideSprinterLeg(ctx, hipX, hipY, footX, groundY, tones, clawCol, isBaby) {
    const kneeX = Math.round(hipX - (isBaby ? 2 : 3));
    const kneeY = Math.round(hipY + (isBaby ? 6 : 9));
    const ankleX = Math.round(footX + (isBaby ? 3 : 4));
    const ankleY = Math.round(groundY - (isBaby ? 5 : 7));

    drawVolumetricOval(ctx, hipX, hipY + 2, isBaby ? 4.2 : 6.0, isBaby ? 5.2 : 7.0, tones, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawTaperedSegment(ctx, kneeX, kneeY, ankleX, ankleY, isBaby ? 2.4 : 3.1, isBaby ? 1.6 : 2.1, tones);
    drawTaperedSegment(ctx, ankleX, ankleY, footX, groundY - 2, isBaby ? 1.6 : 2.1, 1.2, tones);

    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    px(ctx, fx - 5, fy - 1, 7, 2, tones.mid);
    px(ctx, fx - 7, fy, 3, 1, clawCol);
    px(ctx, fx - 4, fy, 2, 1, clawCol);
    px(ctx, fx + 1, fy - 1, 2, 1, clawCol);
  }

  // Vẽ chân chạy mặt trước/sau (down/up)
  function drawFrontBackLeg(ctx, cx, topY, groundY, tones, clawCol, showClaws, isBaby) {
    const midY = Math.round((topY + groundY) * 0.55);
    drawTaperedSegment(ctx, cx, topY, cx, midY, isBaby ? 3.2 : 4.4, isBaby ? 2.0 : 2.6, tones);
    drawTaperedSegment(ctx, cx, midY, cx, groundY - 2, isBaby ? 2.0 : 2.6, 1.2, tones);
    px(ctx, cx - 3, groundY - 1, 6, 2, tones.mid);
    if (showClaws) {
      px(ctx, cx - 3, groundY, 2, 1, clawCol);
      px(ctx, cx - 1, groundY, 2, 1, clawCol);
      px(ctx, cx + 2, groundY, 2, 1, clawCol);
    }
  }

  // Vẽ mắt biểu cảm (Trưởng thành sắc dữ / Con non to tròn 2 đốm sáng + má hồng)
  function drawEye(ctx, x, y, P, pose) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (pose.isKO) {
      px(ctx, ix - 1, iy, 3, 1, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 3, P.eyeDark);
      return;
    }
    if (pose.isBlink) {
      px(ctx, ix - 1, iy, 2, 1, P.hide.deep);
      return;
    }
    if (P.isBaby) {
      px(ctx, ix - 1, iy - 1, 3, 3, P.eyeDark);
      px(ctx, ix - 1, iy - 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 2, 2, 1, P.cheek);
    } else {
      px(ctx, ix - 1, iy - 1, 3, 2, P.eyeIris);
      px(ctx, ix, iy - 1, 1, 2, P.eyeDark);
      px(ctx, ix + 1, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Đầu ngắn vuông 2 sừng bò hướng TRÁI, đuôi thẳng thăng bằng hướng PHẢI. Ground = y = 56
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 56
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const rec = pose.recoil || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    // Đòn Húc Sừng & Đớp 3 pha: chúi đầu hạ sừng (ant) -> lao húc ngang (stk)
    const bodyShiftX = Math.round(ant * 2.0 - stk * 4.5 + rec * 1.2);
    const torsoCX = 45 + bodyShiftX;
    const torsoCY = (isBaby ? 37 : 31) + breathY;
    const torsoRX = isBaby ? 11 : 14;
    const torsoRY = isBaby ? 6.5 : 8.5;

    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // 1. CHÂN PHÍA XA & TAY TÍ HON PHÍA XA (tối hơn 21%, lệch pha 5px)
    drawSideSprinterLeg(
      ctx,
      torsoCX + 5, torsoCY + 4,
      clamp(torsoCX + 6 + Math.round(legFar.x), 22, CELL_W - 14),
      clamp(GROUND_Y - 1 + Math.round(legFar.y), 48, GROUND_Y - 1),
      P.farHide, P.farClaw, isBaby
    );
    // Tay trước tí hon phía xa đặc trưng Carnotaurus
    px(ctx, torsoCX - torsoRX + 3, torsoCY + 4, 3, 2, P.farHide.base);
    px(ctx, torsoCX - torsoRX + 2, torsoCY + 5, 2, 1, P.farClaw);

    // 2. ĐUÔI THẲNG CÂN BẰNG 2 ĐỐT LỆCH PHA (hướng phải)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const tBaseX = torsoCX + torsoRX - 2;
    const tBaseY = torsoCY - 1;
    const tMidX = clamp(tBaseX + (isBaby ? 9 : 14) + Math.round(t0.dx), 52, CELL_W - 12);
    const tMidY = clamp(tBaseY - 1 + Math.round(t0.dy), 16, 42);
    const tTipX = clamp(tMidX + (isBaby ? 8 : 12) + Math.round(t1.dx), 60, CELL_W - 2);
    const tTipY = clamp(tMidY + Math.round(t1.dy), 16, 44);

    drawTaperedSegment(ctx, tBaseX, tBaseY, tMidX, tMidY, isBaby ? 3.8 : 5.0, isBaby ? 2.2 : 2.8, P.hide);
    drawTaperedSegment(ctx, tMidX, tMidY, tTipX, tTipY, isBaby ? 2.2 : 2.8, 1.0, P.hide);
    // Hạt vảy xương osteoderm trên đuôi
    px(ctx, tBaseX + 4, tBaseY - 5, 2, 1, P.horn.mid);
    px(ctx, tMidX - 2, tMidY - 4, 2, 1, P.horn.mid);

    // 3. THÂN CHẠY NƯỚC RÚT + VẰN SẪM + HAI HÀNG VẢY XƯƠNG OSTEODERM NỔI
    drawVolumetricOval(ctx, torsoCX, torsoCY, torsoRX, torsoRY, P.hide, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.86 });
    drawVolumetricOval(ctx, torsoCX - 1, torsoCY + (isBaby ? 4 : 5), torsoRX - 3, isBaby ? 2.2 : 3.0, P.belly, { rimFrac: 0.3, midFrac: 0.72, deepFrac: 0.9 });

    // Hàng vảy xương (osteoderm) nổi đặc trưng Carnotaurus dọc lưng & hông
    const studs = isBaby ? [-5, 1, 6] : [-8, -2, 4, 10];
    for (let i = 0; i < studs.length; i++) {
      const sx = torsoCX + studs[i];
      const sy = torsoCY - torsoRY + 2;
      px(ctx, sx, sy, 2, isBaby ? 3 : 5, P.stripe.base);
      // Hạt vảy xương nổi phía trên lưng & giữa hông
      px(ctx, sx, sy - (isMale && !isBaby ? 2 : 1), 2, isMale && !isBaby ? 2 : 1, P.horn.base);
      px(ctx, sx + 1, torsoCY, 2, 1, P.horn.mid);
    }

    // 4. CỔ CƠ BẮP, ĐẦU NGẮN VUÔNG BULLDOG, CẶP SỪNG BÒ MỘNG 2.5D & HÀM NANH
    const neckX = torsoCX - torsoRX + 2 + Math.round((pose.neck0 && pose.neck0.dx) || 0);
    const neckY = torsoCY - 2 + Math.round((pose.neck0 && pose.neck0.dy) || 0);
    const headX = clamp(neckX - (isBaby ? 6 : 8) + Math.round(ant * 1.5 - stk * 4.5), 14, 38);
    const headY = clamp(neckY - (isBaby ? 5 : 7) + Math.round(ant * 2.5 + stk * 3.5), 11, 34);

    drawTaperedSegment(ctx, neckX + 3, neckY + 2, headX + 4, headY + 2, isBaby ? 3.8 : 5.0, isBaby ? 3.2 : 4.2, P.hide);

    // Sừng bò mộng phía xa — tối hơn 21%, lệch pha +3px/-2px tách chiều sâu 2.5D
    if (!isBaby) {
      const fhTipX = clamp(headX - (isMale ? 5 : 3), 2, 34);
      const fhTipY = clamp(headY - (isMale ? 12 : 9) + Math.round(stk * 2), 2, 26);
      drawTaperedSegment(ctx, headX + 1, headY - 4, fhTipX, fhTipY, isMale ? 2.0 : 1.6, 0.8, P.farHorn);
    }

    // Hộp sọ ngắn vuông dày kiểu bulldog độc nhất của Carnotaurus!
    drawVolumetricOval(ctx, headX, headY, isBaby ? 5.8 : 7.5, isBaby ? 4.8 : 5.8, P.hide, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Mõm ngắn tù phía trước
    const snoutX = clamp(headX - (isBaby ? 4 : 6), 5, 30);
    const snoutY = headY + 1;
    drawVolumetricOval(ctx, snoutX, snoutY, isBaby ? 3.2 : 4.2, isBaby ? 3.0 : 3.8, P.hide, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    px(ctx, snoutX - 2, snoutY - 1, 2, 1, P.hide.deep);

    // Hàm dưới & răng nanh trắng (há rộng khi lao húc Strike)
    const jawDrop = (pose.isAtk && (stk > 0.2 || ant > 0.3)) ? (isBaby ? 3 : 5) : 0;
    if (jawDrop > 0) {
      px(ctx, snoutX - 2, snoutY + 2, isBaby ? 6 : 8, jawDrop, P.mouthRed);
      px(ctx, snoutX - 1, snoutY + 2, 1, 2, P.fang);
      px(ctx, snoutX + 2, snoutY + 2, 1, 2, P.fang);
      px(ctx, snoutX + 4, snoutY + 2, 1, 2, P.fang);
      drawTaperedSegment(ctx, headX, headY + 4, snoutX - 1, snoutY + 3 + jawDrop, 1.8, 1.1, P.hide);
    } else {
      px(ctx, snoutX - 2, snoutY + 2, isBaby ? 6 : 8, 2, P.hide.mid);
      px(ctx, snoutX, snoutY + 2, 1, 1, P.fang);
      px(ctx, snoutX + 3, snoutY + 2, 1, 1, P.fang);
    }

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    const gy = Math.round((pose.glanceY || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 1 + gy, P, pose);

    // Sừng bò mộng phía gần (cong vút sắc nét sáng vàng xương)
    if (isBaby) {
      drawTaperedSegment(ctx, headX - 1, headY - 4, headX - 3, headY - 7, 1.5, 0.8, P.horn);
    } else {
      const nhTipX = clamp(headX - (isMale ? 8 : 6), 2, 32);
      const nhTipY = clamp(headY - (isMale ? 10 : 8) + Math.round(stk * 2), 2, 28);
      px(ctx, headX - 2, headY - 5, 3, 2, P.horn.deep);
      drawTaperedSegment(ctx, headX - 1, headY - 4, nhTipX, nhTipY, isMale ? 2.2 : 1.7, 0.8, P.horn);
      px(ctx, nhTipX, nhTipY, 2, 1, '#ffffff');

      // Tia sáng đầu sừng khi húc AOE Strike (0% shadowBlur)
      if (pose.isAtk && stk > 0.25) {
        const sx = clamp(nhTipX - 2, 1, 24);
        const sy = clamp(nhTipY - 1, 1, 30);
        px(ctx, sx, sy, 4, 1, '#ffffff');
        px(ctx, sx + 1, sy - 1, 1, 3, P.horn.base);
      }
    }

    // 5. CHÂN SAU PHÍA GẦN & TAY TÍ HON PHÍA GẦN (chạm sát y = 56 -> footGap = 0)
    drawSideSprinterLeg(
      ctx,
      torsoCX, torsoCY + 5,
      clamp(torsoCX + 1 + Math.round(legNear.x), 20, CELL_W - 18),
      clamp(GROUND_Y + Math.round(legNear.y), 49, GROUND_Y),
      P.hide, P.claw, isBaby
    );
    // Tay trước tí hon phía gần đặc trưng Carnotaurus
    px(ctx, torsoCX - torsoRX + 6, torsoCY + 5, 3, 2, P.hide.base);
    px(ctx, torsoCX - torsoRX + 5, torsoCY + 6, 2, 1, P.claw);
  }

  // Tư thế KO / Xác thú nằm nghiêng chạm sát đáy y = 56
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 44;
    const cy = GROUND_Y - 7;
    drawVolumetricOval(ctx, cx, cy, 15, 6.5, P.hide, { rimFrac: 0.24, midFrac: 0.65, deepFrac: 0.88 });
    drawTaperedSegment(ctx, cx + 13, GROUND_Y - 5, cx + 32, GROUND_Y - 3, 3.6, 1.1, P.hide);
    px(ctx, cx - 4, GROUND_Y - 2, 10, 3, P.hide.mid);
    drawTaperedSegment(ctx, cx - 12, cy, cx - 22, GROUND_Y - 5, 3.8, 3.0, P.hide);
    drawVolumetricOval(ctx, cx - 25, GROUND_Y - 5, 6.5, 4.5, P.hide, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawTaperedSegment(ctx, cx - 25, GROUND_Y - 9, cx - 30, GROUND_Y - 13, 1.8, 0.8, P.horn);
    drawEye(ctx, cx - 26, GROUND_Y - 6, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Đầu vuông bulldog, cặp sừng bò mộng xòe rộng & hàm nanh đè mũi yên
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 56
    const cx = Math.round(CELL_W * 0.5); // 44
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // 1. THÂN SĂN MỒI & BỤNG KEM + TAY TÍ HON 2 BÊN NGỰC
    const torsoCY = (isBaby ? 36 : 32) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 9 : 12, isBaby ? 8 : 10, P.hide, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, torsoCY + 4, isBaby ? 5 : 7, isBaby ? 4 : 5, P.belly, { rimFrac: 0.28, midFrac: 0.72, deepFrac: 0.9 });
    // Cặp tay tí hon 2 bên ngực
    px(ctx, cx - 10, torsoCY + 3, 2, 3, P.hide.mid);
    px(ctx, cx + 8, torsoCY + 3, 2, 3, P.hide.mid);

    // 2. HAI CHÂN CHẠY NƯỚC RÚT (chạm sát y = 56 -> footGap = 0)
    const legSpan = isBaby ? 6 : 8;
    drawFrontBackLeg(ctx, cx - legSpan, 38 + breathY, clamp(GROUND_Y + Math.round(legFar.y), 49, GROUND_Y), P.hide, P.claw, true, isBaby);
    drawFrontBackLeg(ctx, cx + legSpan, 38 + breathY, clamp(GROUND_Y + Math.round(legNear.y), 49, GROUND_Y), P.hide, P.claw, true, isBaby);

    // 3. CỔ, ĐẦU NGẮN VUÔNG BULLDOG & CẶP SỪNG BÒ MỘNG XÒE RỘNG (đè mũi yên)
    const headCY = clamp((isBaby ? 27 : 22) + breathY + Math.round(stk * 4), 12, 34);
    drawTaperedSegment(ctx, cx, torsoCY - 3, cx, headCY + 3, isBaby ? 4.0 : 5.0, isBaby ? 3.5 : 4.2, P.hide);

    // Cặp sừng bò mộng đối xứng xòe chéo oai vệ
    const hSpread = isBaby ? 9 : (isMale ? 15 : 12);
    const hLift = isBaby ? 4 : (isMale ? 8 : 6);
    drawTaperedSegment(ctx, cx - 5, headCY - 3, cx - hSpread, clamp(headCY - 3 - hLift, 3, 22), isBaby ? 1.5 : 2.2, 0.8, P.horn);
    drawTaperedSegment(ctx, cx + 5, headCY - 3, cx + hSpread, clamp(headCY - 3 - hLift, 3, 22), isBaby ? 1.5 : 2.2, 0.8, P.horn);

    // Khuôn mặt ngắn dày kiểu bulldog
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 6.5 : 8, isBaby ? 5.5 : 6.8, P.hide, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, headCY + 4, isBaby ? 4.5 : 5.5, 3.2, P.hide, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });

    if (pose.isAtk && stk > 0.2) {
      px(ctx, cx - 4, headCY + 5, 8, 5, P.mouthRed);
      px(ctx, cx - 3, headCY + 5, 1, 2, P.fang);
      px(ctx, cx, headCY + 5, 1, 2, P.fang);
      px(ctx, cx + 2, headCY + 5, 1, 2, P.fang);
    } else {
      px(ctx, cx - 3, headCY + 6, 6, 1, P.hide.deep);
    }

    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - 4 + gx, headCY - 1, P, pose);
    drawEye(ctx, cx + 4 + gx, headCY - 1, P, pose);
  }

  // =========================================================================
  // GÓC SAU (UP): Đuôi dài & 2 hàng vảy xương ở tiền cảnh, yên đặt giữa lưng, cặp sừng bò xòe trước
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 56
    const cx = Math.round(CELL_W * 0.5); // 44
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFar = pose.legFar || { x: 0, y: 0 };
    const legNear = pose.legNear || { x: 0, y: 0 };

    // 1. CẶP SỪNG BÒ MỘNG XÒE RỘNG & ĐẦU PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const headCY = clamp((isBaby ? 21 : 16) + breathY - Math.round(stk * 2), 8, 26);
    const hSpread = isBaby ? 9 : (isMale ? 15 : 12);
    const hLift = isBaby ? 4 : (isMale ? 8 : 6);
    drawTaperedSegment(ctx, cx - 5, headCY - 2, cx - hSpread, clamp(headCY - 2 - hLift, 2, 18), isBaby ? 1.4 : 2.0, 0.8, P.farHorn);
    drawTaperedSegment(ctx, cx + 5, headCY - 2, cx + hSpread, clamp(headCY - 2 - hLift, 2, 18), isBaby ? 1.4 : 2.0, 0.8, P.farHorn);
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 6 : 7.5, isBaby ? 4.8 : 5.8, P.farHide, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    drawTaperedSegment(ctx, cx, headCY + 3, cx, 30 + breathY, isBaby ? 3.5 : 4.4, isBaby ? 4.4 : 5.2, P.farHide);

    // 2. LƯNG VẢY XƯƠNG OSTEODERM 2 HÀNG (yên đặt giữa lưng, không đội lên cổ/đầu)
    const torsoCY = (isBaby ? 34 : 31) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 9 : 12, isBaby ? 8 : 10, P.hide, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    // 2 hàng hạt vảy xương song song dọc sống lưng
    px(ctx, cx - 3, torsoCY - 6, 2, 2, P.horn.base);
    px(ctx, cx + 1, torsoCY - 6, 2, 2, P.horn.base);
    px(ctx, cx - 3, torsoCY - 1, 2, 2, P.horn.base);
    px(ctx, cx + 1, torsoCY - 1, 2, 2, P.horn.base);
    px(ctx, cx - 3, torsoCY + 4, 2, 2, P.horn.base);
    px(ctx, cx + 1, torsoCY + 4, 2, 2, P.horn.base);

    // 3. HAI CHÂN CHẠY NƯỚC RÚT (chạm sát y = 56 -> footGap = 0)
    const legSpan = isBaby ? 6 : 8;
    drawFrontBackLeg(ctx, cx - legSpan, 38 + breathY, clamp(GROUND_Y + Math.round(legFar.y), 49, GROUND_Y), P.hide, P.claw, false, isBaby);
    drawFrontBackLeg(ctx, cx + legSpan, 38 + breathY, clamp(GROUND_Y + Math.round(legNear.y), 49, GROUND_Y), P.hide, P.claw, false, isBaby);

    // 4. ĐUÔI DÀI THẲNG VẪY LỆCH PHA Ở TIỀN CẢNH
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const tMidX = cx + Math.round(t0.dx * 1.3);
    const tMidY = clamp(torsoCY + 12, 40, GROUND_Y - 7);
    const tTipX = clamp(tMidX + Math.round(t1.dx * 1.5), 22, CELL_W - 22);
    const tTipY = clamp(tMidY + (isBaby ? 6 : 9), 46, GROUND_Y - 2);

    drawTaperedSegment(ctx, cx, torsoCY + 6, tMidX, tMidY, isBaby ? 3.2 : 4.0, isBaby ? 1.8 : 2.4, P.hide);
    drawTaperedSegment(ctx, tMidX, tMidY, tTipX, tTipY, isBaby ? 1.8 : 2.4, 1.0, P.hide);
    px(ctx, tMidX - 1, tMidY - 2, 2, 2, P.horn.mid);
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderCarnoPose(ctx, dir, pose, pal) {
    const P = makePalette(pal);
    ctx.save();
    if (dir === 'right') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      drawSideView(ctx, pose, P);
    } else if (dir === 'left') {
      drawSideView(ctx, pose, P);
    } else if (dir === 'up') {
      drawUpView(ctx, pose, P);
    } else {
      drawDownView(ctx, pose, P);
    }
    ctx.restore();
  }

  // =========================================================================
  // VIỀN ĐEN 1PX SẮC NÉT & HITFLASH QUA SCRATCH OFFSCREEN CANVAS (0% shadowBlur)
  // =========================================================================
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;

    const outlineCol = (pal && pal.outline) || '#1c0e0a';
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

    const flash = (typeof fAlpha === 'number' && fAlpha > 0)
      ? fAlpha
      : ((tf && typeof tf.hitFlash === 'number') ? tf.hitFlash : 0);
    if (flash > 0.01) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = '#ffffff';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

      LIVE_OUT_CTX.save();
      LIVE_OUT_CTX.globalAlpha = clamp(flash, 0, 0.85);
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
      LIVE_OUT_CTX.restore();
    }

    const dw = (tf && tf.displayW) || DISPLAY_W;
    const dh = (tf && tf.displayH) || DISPLAY_H;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, -dw * 0.5, -dh + 12, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  const CARNO_MODEL = {
    id: 'carno',
    name: 'Carnotaurus',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 2,
    touchRadius: 46,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.44,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên giữa lưng (hướng up không đội lên cổ/đầu)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp hộp sọ vuông, hàm nanh & cặp sừng bò
    headAnchor: {
      down:  toAnchor(44, 22),
      up:    toAnchor(44, 16),
      left:  toAnchor(25, 22),
      right: toAnchor(63, 22)
    },
    spineAnchor: {
      down:  toAnchor(44, 28),
      up:    toAnchor(44, 30),
      left:  toAnchor(45, 24),
      right: toAnchor(43, 24)
    },
    saddleAnchor: {
      down:  toAnchor(44, 28),
      up:    toAnchor(44, 30),
      left:  toAnchor(45, 24),
      right: toAnchor(43, 24)
    },
    mouthAnchor: {
      down:  toAnchor(44, 29),
      up:    toAnchor(44, 11),
      left:  toAnchor(16, 24),
      right: toAnchor(72, 24)
    },
    muzzleAnchor: {
      down:  toAnchor(44, 31),
      up:    toAnchor(44, 9),
      left:  toAnchor(14, 23),
      right: toAnchor(74, 23)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích ngược & hỗ trợ headOverlay/tailOverlay)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 3.5 : isWalkB ? -3.5 : 0;

      const pose = {
        isKO: frameName === 'ko_down',
        isBlink,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 1 : 0,
        recoil: 0,
        breathY: (isWalkA || isWalkB) ? -1 : (isBlink ? 0.6 : 0),
        glanceX: 0,
        glanceY: 0,
        neck0: { dx: 0, dy: 0 },
        tail0: { dx: isWalkA ? -1.2 : isWalkB ? 1.2 : (isBlink ? 0.8 : 0), dy: isWalkA ? -0.8 : isWalkB ? 0.8 : 0 },
        tail1: { dx: isWalkA ? -1.8 : isWalkB ? 1.8 : (isBlink ? 1.0 : 0), dy: isWalkA ? -1.0 : isWalkB ? 1.0 : 0 },
        legFar:  { x: -stride * 0.8, y: isWalkB ? -2.5 : 0 },
        legNear: { x: stride * 0.8,  y: isWalkA ? -2.5 : 0 }
      };
      renderCarnoPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với dáng chạy nước rút 2 chân, cặp sừng bò mộng & đòn húc sừng đớp AOE 3 pha (0% shadowBlur)
     */
    drawLive(ctx, tf, pal, _Shading, _OrganicMotion, fAlpha) {
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || [];
      const neckSegs = org.neckSegments || [];
      const tailSegs = org.tailSegments || [];
      const atk = (tf && tf.atkTf) || { anticipation: 0, strike: 0, recoil: 0 };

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
        legFar:  limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 }
      };

      if (!LIVE_CELL_CTX) {
        renderCarnoPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderCarnoPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[CARNO_MODEL.id] = CARNO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);