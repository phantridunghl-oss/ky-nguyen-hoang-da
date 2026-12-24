/**
 * Đường dẫn lưu file: data/models/model_woolly_rhino.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #14 (Nhóm Gốc — Chiến Xa Lông Xù Kỷ Băng Hà)
 * Loài: Tê Giác Lông Mượt (id: 'woolly_rhino') — Hệ Cạn | SizeTier 2 | Tier Medium | Herbivore | Tank Húc Đẩy Lùi
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 90x60 -> 108x72px đúng tầm vóc Tê Giác Lông Mượt đồ sộ: sừng mũi chính ngà kem (#fff0d1)
 *   bản lưỡi cong vút ngoại cỡ kèm sừng phụ, bướu vai cơ bắp phủ lông xù tầng dày, diềm tua lông rủ dọc hông bụng,
 *   4 chân trụ lông xù chắc nịch & đuôi chùm lông; 0% khối hộp thô.
 * - Phối màu nâu xám băng hà ấm (#9c8b7a) + bờm vai sẫm phủ sương sáng & sừng ngà kem độc nhất, đổ bóng 4 sắc độ
 *   thể tích (rimHighlight -> base -> midShadow -> deep), chân phía xa tối hơn 21% lệch pha 5px ở góc ngang.
 * - Đòn Húc Hất Sừng Cleave 3 pha (Anticipation chúi đầu -> Strike hất sừng -> Recoil) kèm tia sáng đầu sừng,
 *   đáy 4 bàn chân chạm sát đáy khung vẽ (y = 58 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor / spineAnchor /
 *   saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: lông xù sáng mềm, nụ sừng tròn nhỏ xinh, mắt to 2 đốm sáng, má hồng),
 *   dị hình Đực/Cái (Đực sừng chính dài cong sắc & bờm vai dựng dày; Cái sừng thon gọn), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 90;
  const CELL_H = 60;
  const DISPLAY_W = 108;
  const DISPLAY_H = 72;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 156, g: 139, b: 122 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 156, g: 139, b: 122 };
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
      rim: mixHex(baseHex, '#fff8eb', 0.36),
      base: baseHex,
      mid: shadeHex(baseHex, 0.77),
      deep: shadeHex(baseHex, 0.52)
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
    const rawBase = (pal && pal.base) || '#9c8b7a';
    const rawAccent = (pal && pal.accent) || '#fff0d1';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: Đực lông nâu xám sẫm bờm vai dày, Cái xám kem sáng mượt, Con non lông bông sáng mềm
    let furBase = rawBase;
    if (isBaby) furBase = mixHex(rawBase, '#dfd0bd', 0.36);
    else if (!isMale) furBase = mixHex(rawBase, '#c4b4a2', 0.22);

    const fur = build4Tones(furBase);
    const farFur = buildFar4Tones(fur);

    // Bờm vai & yếm lông rủ sẫm tạo tương phản tầng lông dày
    const maneBase = isMale ? mixHex(fur.deep, '#3d3026', 0.45) : mixHex(fur.mid, '#54463a', 0.28);
    const mane = build4Tones(maneBase);

    // Sừng mũi bản lưỡi ngà kem (đổi sắc nhẹ theo nguyên tố nếu có)
    let hornBase = rawAccent;
    if (elem === 'fire') hornBase = '#ffae66';
    else if (elem === 'ice') hornBase = '#c8f5ff';
    else if (elem === 'lightning') hornBase = '#fff188';
    else if (elem === 'poison') hornBase = '#c6ff88';

    const horn = {
      rim: '#ffffff',
      base: hornBase,
      mid: mixHex(hornBase, '#b8a282', 0.50),
      deep: mixHex(hornBase, '#66543d', 0.65)
    };

    // Móng guốc 3 ngón sẫm
    const hoof = '#382c24';
    const farHoof = '#281f1a';

    let sparkCol = '#ffffff';
    if (elem === 'fire') sparkCol = '#ff7043';
    else if (elem === 'ice') sparkCol = '#7aeaff';
    else if (elem === 'lightning') sparkCol = '#ffee58';
    else if (elem === 'poison') sparkCol = '#9cff38';

    return {
      isBaby,
      isMale,
      elem,
      fur,
      farFur,
      mane,
      horn,
      hoof,
      farHoof,
      sparkCol,
      eyeIris: isMale ? '#d99130' : '#b88848',
      eyeDark: '#1b1410',
      cheek: '#f08a82',
      outline: (pal && pal.outline) || '#211812'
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

  // Vẽ đoạn nối thon mượt (sừng cong / đuôi chùm lông) 4 sắc độ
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

  // Vẽ chân trụ tê giác phủ lông xù & guốc 3 ngón chạm sát y = groundY (mặt ngang)
  function drawSideRhinoLeg(ctx, hipX, hipY, footX, groundY, wTop, wFoot, tones, hoofCol, isFar) {
    const legH = Math.max(4, Math.round(groundY - hipY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const bend = Math.sin(u * Math.PI) * (isFar ? 0.8 : 1.1);
      const cx = hipX + (footX - hipX) * u + bend;
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(hipY + i);

      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW, y, Math.max(1, Math.round(halfW * 0.42)), 1, tones.rim);
      px(ctx, cx + halfW - Math.max(1, Math.round(halfW * 0.45)), y, Math.max(1, Math.round(halfW * 0.45)), 1, tones.mid);
      if (u > 0.78) {
        px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
        px(ctx, cx + halfW - 1, y, 1, 1, tones.deep);
      }
    }
    // Bàn chân trụ bè & 3 móng guốc chạm sát y = groundY
    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    const fw = Math.max(5, Math.round(wFoot));
    px(ctx, fx - Math.round(fw * 0.55), fy - 2, fw + 1, 2, tones.mid);
    px(ctx, fx - Math.round(fw * 0.55), fy, fw + 1, 1, tones.deep);
    px(ctx, fx - Math.round(fw * 0.55) - 1, fy - 1, 2, 2, hoofCol);
    px(ctx, fx - Math.round(fw * 0.2), fy - 1, 2, 2, hoofCol);
    px(ctx, fx + Math.round(fw * 0.15), fy, 2, 1, hoofCol);
  }

  // Vẽ chân trụ tê giác mặt trước/sau (down/up)
  function drawFrontBackRhinoLeg(ctx, cx, topY, groundY, wTop, wFoot, tones, hoofCol, showHooves) {
    const legH = Math.max(4, Math.round(groundY - topY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(topY + i);
      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW + 1, y, Math.max(1, Math.round(halfW * 0.55)), 1, tones.rim);
      px(ctx, cx + halfW - 1, y, 1, 1, tones.mid);
      px(ctx, cx - halfW, y, 1, 1, tones.mid);
      if (u > 0.8) px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
    }
    const fw = Math.max(5, Math.round(wFoot));
    px(ctx, cx - Math.round(fw * 0.5), groundY, fw, 1, tones.deep);
    if (showHooves) {
      px(ctx, cx - Math.round(fw * 0.45), groundY - 1, 2, 2, hoofCol);
      px(ctx, cx - 1, groundY - 1, 2, 2, hoofCol);
      px(ctx, cx + Math.round(fw * 0.25), groundY - 1, 2, 2, hoofCol);
    }
  }

  // Vẽ mắt biểu cảm (Trưởng thành sâu lì / Con non to tròn 2 đốm sáng + má hồng)
  function drawEye(ctx, x, y, P, pose) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (pose.isKO) {
      px(ctx, ix - 1, iy, 3, 1, P.eyeDark);
      px(ctx, ix, iy - 1, 1, 3, P.eyeDark);
      return;
    }
    if (pose.isBlink) {
      px(ctx, ix - 1, iy, 2, 1, P.fur.deep);
      return;
    }
    if (P.isBaby) {
      px(ctx, ix - 1, iy - 1, 3, 3, P.eyeDark);
      px(ctx, ix - 1, iy - 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff');
      px(ctx, ix + 1, iy + 2, 2, 1, P.cheek);
    } else {
      px(ctx, ix - 1, iy - 2, 3, 1, P.fur.deep);
      px(ctx, ix, iy - 1, 2, 2, P.eyeIris);
      px(ctx, ix, iy, 1, 1, P.eyeDark);
      px(ctx, ix + 1, iy - 1, 1, 1, '#ffffff');
    }
  }

  // =========================================================================
  // GÓC NGANG (LEFT — xoay gương sang RIGHT ở ngoài)
  // Mặt & sừng hướng TRÁI, đuôi chùm lông hướng PHẢI. Ground = y = 58
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 58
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

    // Đòn Húc Hất Sừng Cleave 3 pha: chúi đầu lấy đà (ant) -> lao tới hất sừng lên (stk)
    const bodyShiftX = Math.round(ant * 2.5 - stk * 4.0 + rec * 1.2);
    const headPitchY = Math.round(ant * 4.0 - stk * 5.0 + rec * 1.0);
    const headFwdX = Math.round(ant * 1.5 - stk * 3.5 + rec * 1.0);

    const torsoCX = 50 + bodyShiftX;
    const torsoCY = (isBaby ? 40 : 34) + breathY;
    const torsoRX = isBaby ? 14 : 19;
    const torsoRY = isBaby ? 10 : 12;

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN PHÍA XA (tối hơn 21%, lệch pha 5px)
    drawSideRhinoLeg(
      ctx,
      torsoCX + (isBaby ? 9 : 14), torsoCY + 5,
      clamp(torsoCX + (isBaby ? 10 : 16) + Math.round(legFR.x), 20, CELL_W - 7),
      clamp(GROUND_Y - 1 + Math.round(legFR.y), 50, GROUND_Y - 1),
      isBaby ? 7 : 10, isBaby ? 6 : 8,
      P.farFur, P.farHoof, true
    );
    drawSideRhinoLeg(
      ctx,
      torsoCX - (isBaby ? 10 : 14), torsoCY + 5,
      clamp(torsoCX - (isBaby ? 11 : 15) + Math.round(legFF.x), 14, CELL_W - 14),
      clamp(GROUND_Y - 1 + Math.round(legFF.y), 50, GROUND_Y - 1),
      isBaby ? 7 : 9, isBaby ? 6 : 8,
      P.farFur, P.farHoof, true
    );

    // 2. ĐUÔI CHÙM LÔNG VẪY LỆCH PHA (hướng phải)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const tailBaseX = torsoCX + torsoRX - 1;
    const tailBaseY = torsoCY;
    const tailTipX = clamp(tailBaseX + (isBaby ? 6 : 8) + Math.round(t0.dx + t1.dx), 60, CELL_W - 3);
    const tailTipY = clamp(tailBaseY + (isBaby ? 7 : 9) + Math.round(t0.dy), 32, GROUND_Y - 4);
    drawTaperedSegment(ctx, tailBaseX, tailBaseY, tailTipX, tailTipY, 2.0, 1.2, P.fur);
    // Chùm lông đuôi sẫm màu
    drawVolumetricOval(ctx, tailTipX, tailTipY + 1, 2.5, 3, P.mane, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });

    // 3. THÂN LÔNG XÙ ĐỒ SỘ + BƯỚU VAI CƠ BẮP + DIỀM TUA LÔNG RỦ DỌC HÔNG BỤNG
    drawVolumetricOval(ctx, torsoCX, torsoCY, torsoRX, torsoRY, P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.86 });

    // Bướu vai cao đồ sộ phủ bờm lông dày (Đực dựng dày & sẫm màu hơn)
    const humpX = torsoCX - (isBaby ? 6 : 9);
    const humpY = torsoCY - (isBaby ? 5 : (isMale ? 9 : 7));
    const humpRX = isBaby ? 8 : (isMale ? 12 : 10);
    const humpRY = isBaby ? 6 : (isMale ? 9 : 7);
    drawVolumetricOval(ctx, humpX, humpY, humpRX, humpRY, (isMale && !isBaby) ? P.mane : P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    // Chỏm lông phủ sương sáng trên đỉnh bướu vai
    px(ctx, humpX - 4, humpY - humpRY + 1, 7, 2, P.fur.rim);

    // Diềm tua lông rủ từng cụm bước hữu cơ dọc bụng-hông (đặc trưng Woolly Rhino)
    const fringeXs = isBaby ? [-8, -3, 2, 7] : [-12, -6, 0, 6, 12];
    for (let i = 0; i < fringeXs.length; i++) {
      const fx = torsoCX + fringeXs[i];
      const fy = torsoCY + torsoRY - 2 + (i % 2 === 0 ? 1 : 0);
      px(ctx, fx - 2, fy, 4, 3, P.mane.base);
      px(ctx, fx - 1, fy + 2, 2, 2, P.mane.deep);
    }

    // 4. ĐẦU NẶNG, RÂU HÀM LÔNG XÙ, TAI NHỎ & BỘ ĐÔI SỪNG NGÀ CONG VÚT
    const headX = clamp(torsoCX - torsoRX - (isBaby ? 4 : 6) + headFwdX + Math.round((pose.neck0 && pose.neck0.dx) || 0), 18, 42);
    const headY = clamp(torsoCY + (isBaby ? 1 : 2) + headPitchY + Math.round((pose.neck0 && pose.neck0.dy) || 0), 20, GROUND_Y - 12);

    // Tai nhỏ xù phía xa & gần
    px(ctx, headX + 4, headY - (isBaby ? 7 : 9), 2, 4, P.farFur.base);
    px(ctx, headX + 6, headY - (isBaby ? 6 : 8), 3, 4, P.fur.base);

    // Hộp sọ & mõm dài chúc thấp đặc trưng tê giác
    drawVolumetricOval(ctx, headX, headY, isBaby ? 7 : 9, isBaby ? 5.5 : 6.5, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, headX - (isBaby ? 6 : 8), headY + 2, isBaby ? 4 : 5, isBaby ? 3.5 : 4.2, P.fur, { rimFrac: 0.24, midFrac: 0.68, deepFrac: 0.88 });
    // Chùm râu lông xù dưới cằm & lỗ mũi
    px(ctx, headX - (isBaby ? 6 : 8), headY + 5, 6, 3, P.mane.mid);
    px(ctx, headX - (isBaby ? 9 : 12), headY + 2, 2, 1, P.fur.deep);

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    const gy = Math.round((pose.glanceY || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 1 + gy, P, pose);

    // Sừng phụ phía sau (chỉ rõ ở trưởng thành)
    if (!isBaby) {
      const secX = headX - 5;
      const secY = headY - 4;
      drawTaperedSegment(ctx, secX, secY, secX - 2, clamp(secY - (isMale ? 6 : 4), 4, 34), 2.0, 0.9, P.horn);
    }

    // Sừng mũi chính bản lưỡi cong vút ngoại cỡ (vũ khí biểu tượng Woolly Rhino!)
    const hornBaseX = headX - (isBaby ? 8 : 11);
    const hornBaseY = headY - 1;
    if (isBaby) {
      // Nụ sừng con non tròn nhỏ xinh
      drawTaperedSegment(ctx, hornBaseX, hornBaseY, hornBaseX - 3, hornBaseY - 4, 1.8, 1.0, P.horn);
    } else {
      const hLen = isMale ? 18 : 14;
      const hMidX = clamp(hornBaseX - Math.round(hLen * 0.45), 4, CELL_W - 2);
      const hMidY = clamp(hornBaseY - Math.round(hLen * 0.45) - Math.round(stk * 2), 6, GROUND_Y - 12);
      const hTipX = clamp(hornBaseX - Math.round(hLen * 0.72), 2, CELL_W - 2);
      const hTipY = clamp(hornBaseY - Math.round(hLen * 0.95) - Math.round(stk * 4), 2, GROUND_Y - 14);

      px(ctx, hornBaseX - 1, hornBaseY - 1, 3, 3, P.horn.deep);
      drawTaperedSegment(ctx, hornBaseX, hornBaseY, hMidX, hMidY, isMale ? 2.8 : 2.3, isMale ? 2.0 : 1.6, P.horn);
      drawTaperedSegment(ctx, hMidX, hMidY, hTipX, hTipY, isMale ? 2.0 : 1.6, 0.8, P.horn);
      px(ctx, hTipX, hTipY, 2, 1, '#ffffff');

      // Tia sáng Cleave khi hất sừng tấn công (0% shadowBlur)
      if (pose.isAtk && stk > 0.25) {
        const sx = clamp(hTipX - 1, 1, CELL_W - 4);
        const sy = clamp(hTipY - 1, 1, CELL_H - 4);
        px(ctx, sx, sy, 4, 1, '#ffffff');
        px(ctx, sx + 1, sy - 1, 1, 3, P.sparkCol);
        px(ctx, clamp(hMidX - 3, 1, CELL_W - 3), clamp(hMidY - 1, 1, CELL_H - 3), 2, 1, P.sparkCol);
      }
    }

    // 5. CHÂN PHÍA GẦN (vẽ đè thân, chạm sát y = 58 -> footGap = 0)
    drawSideRhinoLeg(
      ctx,
      torsoCX + (isBaby ? 4 : 9), torsoCY + 6,
      clamp(torsoCX + (isBaby ? 5 : 10) + Math.round(legNR.x), 18, CELL_W - 9),
      clamp(GROUND_Y + Math.round(legNR.y), 51, GROUND_Y),
      isBaby ? 8 : 11, isBaby ? 6 : 8,
      P.fur, P.hoof, false
    );
    drawSideRhinoLeg(
      ctx,
      torsoCX - (isBaby ? 5 : 9), torsoCY + 6,
      clamp(torsoCX - (isBaby ? 6 : 10) + Math.round(legNF.x), 12, CELL_W - 18),
      clamp(GROUND_Y + Math.round(legNF.y), 51, GROUND_Y),
      isBaby ? 7 : 10, isBaby ? 6 : 8,
      P.fur, P.hoof, false
    );

    if (P.elem) {
      px(ctx, humpX, humpY - humpRY + 1, 2, 1, P.sparkCol);
    }
  }

  // Tư thế KO / Xác thú nằm nghiêng nặng nề chạm sát đáy
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 46;
    const cy = GROUND_Y - 8;
    drawVolumetricOval(ctx, cx, cy, 19, 8, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx - 10, cy - 3, 9, 6, P.mane, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    px(ctx, cx - 12, GROUND_Y - 3, 8, 4, P.fur.mid);
    px(ctx, cx + 6, GROUND_Y - 3, 8, 4, P.fur.mid);
    // Đầu & sừng gục sát đất
    drawVolumetricOval(ctx, cx - 22, GROUND_Y - 6, 8, 5, P.fur, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });
    drawTaperedSegment(ctx, cx - 28, GROUND_Y - 7, cx - 39, GROUND_Y - 12, 2.3, 0.9, P.horn);
    drawEye(ctx, cx - 24, GROUND_Y - 7, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Bướu vai cao, đầu xù & sừng ngà chính vươn cao chính giữa đè mũi yên
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 58
    const cx = Math.round(CELL_W * 0.5); // 45
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const ant = pose.anticipation || 0;
    const stk = pose.strike || 0;
    const headPitch = Math.round(ant * 3.0 - stk * 4.0);

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN SAU (phía sau tối hơn 21%)
    const backSpan = isBaby ? 11 : 15;
    drawFrontBackRhinoLeg(ctx, cx - backSpan, 38, clamp(GROUND_Y - 2 + Math.round(legFR.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farHoof, true);
    drawFrontBackRhinoLeg(ctx, cx + backSpan, 38, clamp(GROUND_Y - 2 + Math.round(legNR.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farHoof, true);

    // 2. BƯỚU VAI ĐỒ SỘ & THÂN LÔNG XÙ + DIỀM LÔNG BỤNG
    const torsoCY = (isBaby ? 35 : 31) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY - (isBaby ? 6 : (isMale ? 10 : 8)), isBaby ? 11 : (isMale ? 15 : 13), isBaby ? 7 : (isMale ? 9 : 8), (isMale && !isBaby) ? P.mane : P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 13 : 17, isBaby ? 11 : 13, P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    // Diềm lông xù dưới ngực
    px(ctx, cx - 7, torsoCY + 10, 14, 3, P.mane.mid);

    // 3. CHÂN TRƯỚC TRỤ NẶNG (chạm sát y = 58 -> footGap = 0)
    const frontSpan = isBaby ? 9 : 12;
    drawFrontBackRhinoLeg(ctx, cx - frontSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legFF.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.hoof, true);
    drawFrontBackRhinoLeg(ctx, cx + frontSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legNF.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.hoof, true);

    // 4. ĐẦU XÙ, TAI NHỎ, MẮT 2 BÊN & SỪNG NGÀ CHÍNH VƯƠN CAO CHÍNH GIỮA (đè mũi yên)
    const headCY = clamp((isBaby ? 34 : 32) + breathY + headPitch, 18, 42);
    // Đôi tai nhỏ xù
    px(ctx, cx - (isBaby ? 8 : 10), headCY - 7, 3, 4, P.fur.base);
    px(ctx, cx + (isBaby ? 5 : 7), headCY - 7, 3, 4, P.fur.base);

    // Khuôn mặt & mõm rộng
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 8 : 10, isBaby ? 7 : 8, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, headCY + 5, isBaby ? 5 : 6, 3.5, P.mane, { rimFrac: 0.28, midFrac: 0.72, deepFrac: 0.9 });
    // 2 lỗ mũi
    px(ctx, cx - 3, headCY + 4, 1, 1, P.fur.deep);
    px(ctx, cx + 2, headCY + 4, 1, 1, P.fur.deep);

    // 2 mắt 2 bên
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - (isBaby ? 5 : 6) + gx, headCY - 1, P, pose);
    drawEye(ctx, cx + (isBaby ? 5 : 6) + gx, headCY - 1, P, pose);

    // Sừng mũi chính vươn thẳng lên chính giữa mõm (siêu ấn tượng!)
    if (isBaby) {
      drawTaperedSegment(ctx, cx, headCY + 2, cx, headCY - 3, 1.8, 0.9, P.horn);
    } else {
      const hTipY = clamp(headCY - (isMale ? 18 : 14) - Math.round(stk * 3), 3, 28);
      drawTaperedSegment(ctx, cx, headCY + 3, cx, hTipY, isMale ? 2.8 : 2.3, 0.8, P.horn);
      px(ctx, cx, hTipY, 1, 2, '#ffffff');
      if (pose.isAtk && stk > 0.25) {
        px(ctx, cx - 2, hTipY, 5, 1, '#ffffff');
        px(ctx, cx, clamp(hTipY - 2, 1, 24), 1, 3, P.sparkCol);
      }
    }
  }

  // =========================================================================
  // GÓC SAU (UP): Mông lông xù & đuôi chùm lông ở tiền cảnh, yên đặt giữa lưng sau bướu vai
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 58
    const cx = Math.round(CELL_W * 0.5); // 45
    const isBaby = P.isBaby;
    const isMale = P.isMale;
    const breathY = Math.round(pose.breathY || 0);
    const stk = pose.strike || 0;

    if (pose.isKO) {
      drawSideKO(ctx, P, GROUND_Y);
      return;
    }

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÓP SỪNG NGÀ, TAI & ĐẦU Ở PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const headCY = clamp((isBaby ? 24 : 20) + breathY - Math.round(stk * 3), 10, 30);
    if (!isBaby) {
      drawTaperedSegment(ctx, cx, headCY - 3, cx, clamp(headCY - (isMale ? 13 : 10), 2, 16), 2.0, 0.8, P.horn);
    }
    px(ctx, cx - (isBaby ? 8 : 10), headCY - 4, 3, 3, P.farFur.base);
    px(ctx, cx + (isBaby ? 5 : 7), headCY - 4, 3, 3, P.farFur.base);
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 7.5 : 9, isBaby ? 5.5 : 6.5, P.farFur, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });

    // 2. CHÂN TRƯỚC (phía xa tối 21%)
    const frontSpan = isBaby ? 11 : 15;
    drawFrontBackRhinoLeg(ctx, cx - frontSpan, 37, clamp(GROUND_Y - 2 + Math.round(legFF.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farHoof, false);
    drawFrontBackRhinoLeg(ctx, cx + frontSpan, 37, clamp(GROUND_Y - 2 + Math.round(legNF.y), 50, GROUND_Y - 1), isBaby ? 6 : 8, isBaby ? 5 : 7, P.farFur, P.farHoof, false);

    // 3. BƯỚU VAI & LƯNG LÔNG XÙ RỘNG (chỗ đặt yên phẳng vững ngay sau bướu vai)
    const torsoCY = (isBaby ? 35 : 33) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY - (isBaby ? 5 : 7), isBaby ? 11 : (isMale ? 15 : 13), isBaby ? 6 : 8, (isMale && !isBaby) ? P.mane : P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });
    drawVolumetricOval(ctx, cx, torsoCY + 1, isBaby ? 13 : 17, isBaby ? 10 : 12, P.fur, { rimFrac: 0.22, midFrac: 0.66, deepFrac: 0.88 });

    // 4. CHÂN SAU TRỤ NẶNG (tiền cảnh, chạm sát y = 58 -> footGap = 0)
    const backSpan = isBaby ? 9 : 12;
    drawFrontBackRhinoLeg(ctx, cx - backSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legFR.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.hoof, false);
    drawFrontBackRhinoLeg(ctx, cx + backSpan, 40 + breathY, clamp(GROUND_Y + Math.round(legNR.y), 51, GROUND_Y), isBaby ? 7 : 9, isBaby ? 6 : 8, P.fur, P.hoof, false);

    // 5. ĐUÔI CHÙM LÔNG RỦ VẪY Ở TIỀN CẢNH
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const tx = cx + Math.round(t0.dx * 1.4);
    const ty = clamp(torsoCY + 12 + Math.round(t0.dy), 42, GROUND_Y - 4);
    drawTaperedSegment(ctx, cx, torsoCY + 6, tx, ty, 2.0, 1.2, P.fur);
    drawVolumetricOval(ctx, tx, ty + 1, 2.5, 3, P.mane, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderWoollyRhinoPose(ctx, dir, pose, pal) {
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

    const outlineCol = (pal && pal.outline) || '#211812';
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

  const WOOLLY_RHINO_MODEL = {
    id: 'woolly_rhino',
    name: 'Tê Giác Lông Mượt',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 4,
    touchRadius: 50,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.40,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên chính giữa lưng sau bướu vai (hướng up không đội lên cổ/đầu)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp hộp sọ, mõm & sừng chính
    headAnchor: {
      down:  toAnchor(45, 32),
      up:    toAnchor(45, 20),
      left:  toAnchor(25, 36),
      right: toAnchor(65, 36)
    },
    spineAnchor: {
      down:  toAnchor(45, 26),
      up:    toAnchor(45, 33),
      left:  toAnchor(52, 26),
      right: toAnchor(38, 26)
    },
    saddleAnchor: {
      down:  toAnchor(45, 26),
      up:    toAnchor(45, 33),
      left:  toAnchor(52, 26),
      right: toAnchor(38, 26)
    },
    mouthAnchor: {
      down:  toAnchor(45, 37),
      up:    toAnchor(45, 14),
      left:  toAnchor(14, 38),
      right: toAnchor(76, 38)
    },
    muzzleAnchor: {
      down:  toAnchor(45, 39),
      up:    toAnchor(45, 11),
      left:  toAnchor(11, 36),
      right: toAnchor(79, 36)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích ngược & hỗ trợ headOverlay/tailOverlay)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 3.0 : isWalkB ? -3.0 : 0;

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
        tail0: { dx: isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0), dy: isBlink ? -1 : 0 },
        tail1: { dx: isWalkA ? -1.4 : isWalkB ? 1.4 : (isBlink ? 1 : 0), dy: isBlink ? -1 : 0 },
        legFR: { x: -stride * 0.7, y: isWalkB ? -2 : 0 },
        legFF: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNR: { x: stride * 0.7,  y: isWalkA ? -2 : 0 },
        legNF: { x: -stride * 0.7, y: isWalkB ? -2 : 0 }
      };
      renderWoollyRhinoPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân trụ nặng, bướu vai lông xù & đòn húc sừng Cleave 3 pha (0% shadowBlur)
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
        legFR: limbs[0] || { x: 0, y: 0 },
        legFF: limbs[1] || { x: 0, y: 0 },
        legNR: limbs[2] || { x: 0, y: 0 },
        legNF: limbs[3] || { x: 0, y: 0 }
      };

      if (!LIVE_CELL_CTX) {
        renderWoollyRhinoPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderWoollyRhinoPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[WOOLLY_RHINO_MODEL.id] = WOOLLY_RHINO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);