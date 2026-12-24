/**
 * Đường dẫn lưu file: data/models/model_mammoth.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #15 (Nhóm Gốc — Cự Thú Kỷ Băng Hà Tier 3 Giant Apex)
 * Loài: Voi Ma Mút (id: 'mammoth') — Hệ Cạn | SizeTier 3 | Tier Large | Herbivore | Cự Thú Quét Ngà & Đập Vòi
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 94x68 -> 136x98px đúng tầm vóc Cự Thú Tier 3 Giant Apex: chỏm đầu vòm cao, sống lưng dốc
 *   xuống hông phủ lớp lông xù dày tầng nâu gụ (#7a543e), diềm lông rủ dọc bụng, cặp ngà cong chữ J ngà kem
 *   (#fff0d1) khổng lồ, vòi đa đốt linh hoạt & 4 chân cột đồ sộ; 0% khối hộp thô.
 * - Phối màu nâu gụ trầm băng hà + ngà kem sáng & viền sương phủ độc nhất, đổ bóng 4 sắc độ thể tích
 *   (rimHighlight -> base -> midShadow -> deep), chân cột & ngà phía xa tối hơn 21% lệch pha 5-6px ở góc ngang.
 * - Đòn Quét Ngà & Vòi Gầm AOE 3 pha (Anticipation -> Strike -> Recoil) vung vòi kèn gầm kèm tia sáng đầu ngà,
 *   đáy 4 bàn chân cột chạm sát đáy khung vẽ (y = 66 -> 0px hở đất ở cả 4 hướng), chuẩn hóa headAnchor /
 *   spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng.
 * - Hỗ trợ đầy đủ Voi Con dễ thương (isBaby: lông xù nâu mật mềm, nụ ngà tròn nhỏ xinh, vòi ngắn cong, mắt to
 *   2 đốm sáng, má hồng), dị hình Đực/Cái (Đực ngà cong vút dài & chỏm vòm cao bề thế), nguyên tố Hỏa/Băng/Lôi/Độc,
 *   HitFlash & KO/Corpse.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 94;
  const CELL_H = 68;
  const DISPLAY_W = 136;
  const DISPLAY_H = 98;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 122, g: 84, b: 62 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 122, g: 84, b: 62 };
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
      rim: mixHex(baseHex, '#f8e6d0', 0.34),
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
    const rawBase = (pal && pal.base) || '#7a543e';
    const rawAccent = (pal && pal.accent) || '#fff0d1';
    const isBaby = !!(pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv'));
    const gender = (pal && (pal.gender || pal.sex)) || 'M';
    const isMale = gender === 'M' || gender === 'male';
    const elem = (pal && (pal.element || pal.elementalType || pal.elem)) || '';

    // Dị hình: Đực lông nâu gụ trầm uy nghi, Cái nâu quế sáng hơn, Voi con nâu mật bông mềm
    let furBase = rawBase;
    if (isBaby) furBase = mixHex(rawBase, '#c9976c', 0.36);
    else if (!isMale) furBase = mixHex(rawBase, '#9e7459', 0.22);

    const fur = build4Tones(furBase);
    const farFur = buildFar4Tones(fur);

    // Tầng lông xù rủ bụng & bờm chỏm đầu sẫm
    const skirtBase = isMale ? mixHex(fur.deep, '#2e1b10', 0.42) : mixHex(fur.mid, '#472c1c', 0.3);
    const skirt = build4Tones(skirtBase);

    // Ngà cong chữ J màu kem sáng (đổi sắc nhẹ theo nguyên tố nếu có)
    let tuskBase = rawAccent;
    if (elem === 'fire') tuskBase = '#ffb066';
    else if (elem === 'ice') tuskBase = '#ccf6ff';
    else if (elem === 'lightning') tuskBase = '#fff288';
    else if (elem === 'poison') tuskBase = '#c8ff8c';

    const tusk = {
      rim: '#ffffff',
      base: tuskBase,
      mid: mixHex(tuskBase, '#c2a67c', 0.50),
      deep: mixHex(tuskBase, '#6e5638', 0.65)
    };
    const farTusk = buildFar4Tones(tusk);

    // Móng chân ngà xám
    const nail = mixHex(tuskBase, '#c4b196', 0.52);
    const farNail = shadeHex(nail, 0.79);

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
      skirt,
      tusk,
      farTusk,
      nail,
      farNail,
      sparkCol,
      eyeIris: isMale ? '#d98c2b' : '#b88240',
      eyeDark: '#170f0b',
      cheek: '#f08a82',
      outline: (pal && pal.outline) || '#1c100a'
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

  // Vẽ đoạn nối thon mượt (ngà cong chữ J / vòi đa đốt / đuôi) 4 sắc độ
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

  // Vẽ chân cột voi đồ sộ phủ lông & 3 móng ngà chạm sát y = groundY (mặt ngang)
  function drawSideColumnLeg(ctx, hipX, hipY, footX, groundY, wTop, wFoot, tones, nailCol, isFar) {
    const legH = Math.max(4, Math.round(groundY - hipY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const bend = Math.sin(u * Math.PI) * (isFar ? 0.7 : 1.0);
      const cx = hipX + (footX - hipX) * u + bend;
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(hipY + i);

      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW, y, Math.max(1, Math.round(halfW * 0.42)), 1, tones.rim);
      px(ctx, cx + halfW - Math.max(1, Math.round(halfW * 0.45)), y, Math.max(1, Math.round(halfW * 0.45)), 1, tones.mid);
      if (u > 0.8) {
        px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
        px(ctx, cx + halfW - 1, y, 1, 1, tones.deep);
      }
    }
    const fx = Math.round(footX);
    const fy = Math.round(groundY);
    const fw = Math.max(5, Math.round(wFoot));
    px(ctx, fx - Math.round(fw * 0.55), fy - 2, fw + 1, 2, tones.mid);
    px(ctx, fx - Math.round(fw * 0.55), fy, fw + 1, 1, tones.deep);
    // 3 móng voi ngà
    px(ctx, fx - Math.round(fw * 0.55) - 1, fy - 1, 2, 2, nailCol);
    px(ctx, fx - Math.round(fw * 0.2), fy - 1, 2, 2, nailCol);
    px(ctx, fx + Math.round(fw * 0.15), fy, 2, 1, nailCol);
  }

  // Vẽ chân cột voi mặt trước/sau (down/up)
  function drawFrontBackColumnLeg(ctx, cx, topY, groundY, wTop, wFoot, tones, nailCol, showNails) {
    const legH = Math.max(4, Math.round(groundY - topY));
    for (let i = 0; i <= legH; i++) {
      const u = i / (legH || 1);
      const halfW = Math.max(2, Math.round((wTop + (wFoot - wTop) * u) * 0.5));
      const y = Math.round(topY + i);
      px(ctx, cx - halfW, y, halfW * 2, 1, tones.base);
      px(ctx, cx - halfW + 1, y, Math.max(1, Math.round(halfW * 0.55)), 1, tones.rim);
      px(ctx, cx + halfW - 1, y, 1, 1, tones.mid);
      px(ctx, cx - halfW, y, 1, 1, tones.mid);
      if (u > 0.82) px(ctx, cx - halfW, y, halfW * 2, 1, tones.mid);
    }
    const fw = Math.max(5, Math.round(wFoot));
    px(ctx, cx - Math.round(fw * 0.5), groundY, fw, 1, tones.deep);
    if (showNails) {
      px(ctx, cx - Math.round(fw * 0.45), groundY - 1, 2, 2, nailCol);
      px(ctx, cx - 1, groundY - 1, 2, 2, nailCol);
      px(ctx, cx + Math.round(fw * 0.25), groundY - 1, 2, 2, nailCol);
    }
  }

  // Vẽ 1 chiếc ngà cong chữ J khổng lồ (mặt ngang hướng trái)
  function drawSideJTusk(ctx, baseX, baseY, isBaby, isMale, stk, tones) {
    if (isBaby) {
      // Nụ ngà con non tròn nhỏ xinh
      drawTaperedSegment(ctx, baseX, baseY, baseX - 4, baseY + 1, 1.5, 0.8, tones);
      return { tipX: baseX - 4, tipY: baseY + 1 };
    }
    const lenScale = isMale ? 1.0 : 0.78;
    const sweepY = Math.round(stk * -5);
    const p1x = clamp(baseX - Math.round(8 * lenScale), 6, CELL_W - 2);
    const p1y = clamp(baseY + Math.round(5 * lenScale) + Math.round(sweepY * 0.4), 10, CELL_H - 6);
    const p2x = clamp(p1x - Math.round(10 * lenScale), 4, CELL_W - 2);
    const p2y = clamp(p1y + Math.round(1 * lenScale) + Math.round(sweepY * 0.8), 8, CELL_H - 6);
    const tipX = clamp(p2x - Math.round(4 * lenScale), 2, CELL_W - 2);
    const tipY = clamp(p2y - Math.round(11 * lenScale) + sweepY, 4, CELL_H - 12);

    drawTaperedSegment(ctx, baseX, baseY, p1x, p1y, isMale ? 2.8 : 2.3, isMale ? 2.4 : 1.9, tones);
    drawTaperedSegment(ctx, p1x, p1y, p2x, p2y, isMale ? 2.4 : 1.9, isMale ? 1.8 : 1.5, tones);
    drawTaperedSegment(ctx, p2x, p2y, tipX, tipY, isMale ? 1.8 : 1.5, 0.8, tones);
    px(ctx, tipX, tipY, 2, 1, '#ffffff');
    return { tipX, tipY };
  }

  // Vẽ mắt voi biểu cảm (Trưởng thành hiền uy / Voi con to tròn 2 đốm sáng + má hồng)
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
  // Mặt, vòi & cặp ngà chữ J hướng TRÁI, lưng dốc về PHẢI. Ground = y = 66
  // =========================================================================
  function drawSideView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 66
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

    const bodyShiftX = Math.round(ant * 2.5 - stk * 3.5 + rec * 1.0);
    const torsoCX = 54 + bodyShiftX;
    const torsoCY = (isBaby ? 44 : 36) + breathY;
    const torsoRX = isBaby ? 15 : 21;
    const torsoRY = isBaby ? 11 : 15;

    const legFR = pose.legFR || { x: 0, y: 0 };
    const legFF = pose.legFF || { x: 0, y: 0 };
    const legNR = pose.legNR || { x: 0, y: 0 };
    const legNF = pose.legNF || { x: 0, y: 0 };

    // 1. CHÂN CỘT PHÍA XA (tối hơn 21%, lệch pha 6px)
    drawSideColumnLeg(
      ctx,
      torsoCX + (isBaby ? 10 : 15), torsoCY + 6,
      clamp(torsoCX + (isBaby ? 11 : 17) + Math.round(legFR.x), 24, CELL_W - 8),
      clamp(GROUND_Y - 1 + Math.round(legFR.y), 58, GROUND_Y - 1),
      isBaby ? 8 : 11, isBaby ? 7 : 9,
      P.farFur, P.farNail, true
    );
    drawSideColumnLeg(
      ctx,
      torsoCX - (isBaby ? 10 : 14), torsoCY + 6,
      clamp(torsoCX - (isBaby ? 11 : 15) + Math.round(legFF.x), 16, CELL_W - 16),
      clamp(GROUND_Y - 1 + Math.round(legFF.y), 58, GROUND_Y - 1),
      isBaby ? 8 : 11, isBaby ? 7 : 9,
      P.farFur, P.farNail, true
    );

    // 2. ĐUÔI CHÙM LÔNG VẪY LỆCH PHA (hướng phải)
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const t1 = pose.tail1 || { dx: 0, dy: 0 };
    const tailBaseX = torsoCX + torsoRX - 2;
    const tailBaseY = torsoCY + 2;
    const tailTipX = clamp(tailBaseX + (isBaby ? 6 : 9) + Math.round(t0.dx + t1.dx), 64, CELL_W - 3);
    const tailTipY = clamp(tailBaseY + (isBaby ? 8 : 12) + Math.round(t0.dy), 38, GROUND_Y - 5);
    drawTaperedSegment(ctx, tailBaseX, tailBaseY, tailTipX, tailTipY, 2.2, 1.3, P.fur);
    drawVolumetricOval(ctx, tailTipX, tailTipY + 1, 2.5, 3.5, P.skirt, { rimFrac: 0.25, midFrac: 0.7, deepFrac: 0.9 });

    // 3. THÂN CỰ THÚ LƯNG DỐC, VAI CAO & DIỀM LÔNG RỦ DỌC BỤNG
    // Phần mông sau hơi thấp hơn vai (đặc trưng sống lưng dốc của Voi Ma Mút)
    drawVolumetricOval(ctx, torsoCX + 3, torsoCY + 2, torsoRX - 2, torsoRY - 2, P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.86 });
    // Khối vai trước đồ sộ vươn cao
    const shX = torsoCX - (isBaby ? 6 : 10);
    const shY = torsoCY - (isBaby ? 4 : 7);
    drawVolumetricOval(ctx, shX, shY, isBaby ? 10 : 14, isBaby ? 9 : 13, P.fur, { rimFrac: 0.22, midFrac: 0.64, deepFrac: 0.86 });

    // Diềm lông xù dài rủ từng tầng dọc hông bụng
    const skirtXs = isBaby ? [-9, -3, 3, 9] : [-13, -6, 1, 8, 15];
    for (let i = 0; i < skirtXs.length; i++) {
      const fx = torsoCX + skirtXs[i];
      const fy = torsoCY + torsoRY - 3 + (i % 2 === 0 ? 1 : 0);
      px(ctx, fx - 3, fy, 6, 4, P.skirt.base);
      px(ctx, fx - 2, fy + 3, 4, 2, P.skirt.deep);
    }

    // 4. NGÀ PHÍA XA (tối hơn 21%, lệch pha +4px/-3px để tách chiều sâu 2.5D rõ)
    const headX = clamp(shX - (isBaby ? 8 : 12) + Math.round((pose.neck0 && pose.neck0.dx) || 0), 22, 46);
    const headY = clamp(shY - (isBaby ? 1 : 2) + Math.round((pose.neck0 && pose.neck0.dy) || 0), 16, 42);

    drawSideJTusk(ctx, headX - 3, headY + 4, isBaby, isMale, stk, P.farTusk);

    // 5. ĐẦU VÒM CAO (CHỎM MA MÚT), TAI NHỎ LÔNG XÙ & VÒI ĐA ĐỐT LINH HOẠT
    // Chỏm đầu vòm cao đặc trưng (Đực vòm cao & bờm xù hơn)
    const domeY = headY - (isBaby ? 5 : (isMale ? 9 : 7));
    drawVolumetricOval(ctx, headX + 1, domeY, isBaby ? 6 : (isMale ? 8 : 7), isBaby ? 5 : (isMale ? 7 : 6), P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    px(ctx, headX - 2, domeY - (isBaby ? 4 : 6), 5, 2, P.fur.rim);

    // Khối mặt chính
    drawVolumetricOval(ctx, headX, headY, isBaby ? 7.5 : 10, isBaby ? 7 : 9, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });

    // Tai nhỏ phủ lông (đặc trưng Voi Ma Mút)
    drawVolumetricOval(ctx, headX + (isBaby ? 7 : 9), headY - 1, isBaby ? 3 : 4, isBaby ? 4 : 5, P.skirt, { rimFrac: 0.26, midFrac: 0.68, deepFrac: 0.9 });

    // Vòi dài linh hoạt 3 đốt (vung cao kèn gầm khi tấn công Strike!)
    const trunkBaseX = headX - (isBaby ? 6 : 8);
    const trunkBaseY = headY + 3;
    let t1x, t1y, t2x, t2y, t3x, t3y;
    if (pose.isAtk && stk > 0.25) {
      // Vung vòi cao kèn gầm AOE
      t1x = clamp(trunkBaseX - 5, 8, 40);
      t1y = clamp(trunkBaseY - 2, 10, 46);
      t2x = clamp(t1x - 5, 5, 36);
      t2y = clamp(t1y - 8, 6, 40);
      t3x = clamp(t2x + 2, 4, 38);
      t3y = clamp(t2y - 6, 4, 34);
    } else {
      // Thả vòi mềm mại uốn cong tự nhiên ở đầu vòi
      const sway = Math.round(breathY * 1.2 + ant * -2);
      t1x = clamp(trunkBaseX - 2 + sway, 8, 42);
      t1y = clamp(trunkBaseY + (isBaby ? 6 : 9), 24, GROUND_Y - 12);
      t2x = clamp(t1x - 1 + sway, 6, 42);
      t2y = clamp(t1y + (isBaby ? 6 : 9), 30, GROUND_Y - 6);
      t3x = clamp(t2x - (isBaby ? 3 : 4), 4, 42);
      t3y = clamp(t2y - 2, 28, GROUND_Y - 5);
    }
    drawTaperedSegment(ctx, trunkBaseX, trunkBaseY, t1x, t1y, isBaby ? 3.2 : 4.2, isBaby ? 2.5 : 3.2, P.fur);
    drawTaperedSegment(ctx, t1x, t1y, t2x, t2y, isBaby ? 2.5 : 3.2, isBaby ? 1.8 : 2.3, P.fur);
    drawTaperedSegment(ctx, t2x, t2y, t3x, t3y, isBaby ? 1.8 : 2.3, isBaby ? 1.3 : 1.6, P.fur);

    // Mắt biểu cảm
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    const gy = Math.round((pose.glanceY || 0) * 0.4);
    drawEye(ctx, headX - 2 + gx, headY - 2 + gy, P, pose);

    // 6. NGÀ CONG CHỮ J PHÍA GẦN (sáng rực ngà kem, nổi bật tiền cảnh)
    const nearTusk = drawSideJTusk(ctx, headX - 1, headY + 7, isBaby, isMale, stk, P.tusk);

    // Vệt sáng đầu ngà khi quét AOE (0% shadowBlur)
    if (pose.isAtk && stk > 0.25 && !isBaby) {
      const sx = clamp(nearTusk.tipX - 1, 1, CELL_W - 4);
      const sy = clamp(nearTusk.tipY - 1, 1, CELL_H - 4);
      px(ctx, sx, sy, 4, 1, '#ffffff');
      px(ctx, sx + 1, sy - 1, 1, 3, P.sparkCol);
    }

    // 7. CHÂN CỘT PHÍA GẦN (vẽ đè thân, chạm sát y = 66 -> footGap = 0)
    drawSideColumnLeg(
      ctx,
      torsoCX + (isBaby ? 4 : 9), torsoCY + 8,
      clamp(torsoCX + (isBaby ? 5 : 10) + Math.round(legNR.x), 20, CELL_W - 10),
      clamp(GROUND_Y + Math.round(legNR.y), 59, GROUND_Y),
      isBaby ? 9 : 13, isBaby ? 7 : 10,
      P.fur, P.nail, false
    );
    drawSideColumnLeg(
      ctx,
      torsoCX - (isBaby ? 5 : 9), torsoCY + 7,
      clamp(torsoCX - (isBaby ? 6 : 10) + Math.round(legNF.x), 14, CELL_W - 18),
      clamp(GROUND_Y + Math.round(legNF.y), 59, GROUND_Y),
      isBaby ? 9 : 12, isBaby ? 7 : 10,
      P.fur, P.nail, false
    );

    if (P.elem) {
      px(ctx, headX, domeY - (isBaby ? 4 : 6), 2, 1, P.sparkCol);
    }
  }

  // Tư thế KO / Xác thú nằm nghiêng nặng nề chạm sát đáy
  function drawSideKO(ctx, P, GROUND_Y) {
    const cx = 50;
    const cy = GROUND_Y - 10;
    drawVolumetricOval(ctx, cx, cy, 22, 10, P.fur, { rimFrac: 0.24, midFrac: 0.65, deepFrac: 0.88 });
    px(ctx, cx - 15, GROUND_Y - 4, 10, 5, P.fur.mid);
    px(ctx, cx + 8, GROUND_Y - 4, 10, 5, P.fur.mid);
    // Đầu vòm & ngà gục sát đất
    drawVolumetricOval(ctx, cx - 23, GROUND_Y - 8, 9, 7, P.fur, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.9 });
    drawTaperedSegment(ctx, cx - 29, GROUND_Y - 6, cx - 42, GROUND_Y - 10, 2.4, 1.0, P.tusk);
    drawTaperedSegment(ctx, cx - 30, GROUND_Y - 4, cx - 38, GROUND_Y - 2, 2.8, 1.6, P.fur);
    drawEye(ctx, cx - 25, GROUND_Y - 9, P, { isKO: true });
  }

  // =========================================================================
  // GÓC TRƯỚC (DOWN): Chỏm đầu vòm cao, cặp ngà cong chữ J xòe 2 bên & vòi đè mũi yên
  // =========================================================================
  function drawDownView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 66
    const cx = Math.round(CELL_W * 0.5); // 47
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

    // 1. CHÂN SAU (phía sau tối hơn 21%)
    const backSpan = isBaby ? 13 : 17;
    drawFrontBackColumnLeg(ctx, cx - backSpan, 42, clamp(GROUND_Y - 2 + Math.round(legFR.y), 58, GROUND_Y - 1), isBaby ? 7 : 10, isBaby ? 6 : 9, P.farFur, P.farNail, true);
    drawFrontBackColumnLeg(ctx, cx + backSpan, 42, clamp(GROUND_Y - 2 + Math.round(legNR.y), 58, GROUND_Y - 1), isBaby ? 7 : 10, isBaby ? 6 : 9, P.farFur, P.farNail, true);

    // 2. THÂN CỰ THÚ ĐỒ SỘ & DIỀM LÔNG NGỰC
    const torsoCY = (isBaby ? 38 : 34) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 15 : 20, isBaby ? 13 : 16, P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    px(ctx, cx - 10, torsoCY + 13, 20, 4, P.skirt.mid);

    // 3. CHÂN TRƯỚC CỘT LỚN (chạm sát y = 66 -> footGap = 0)
    const frontSpan = isBaby ? 10 : 13;
    drawFrontBackColumnLeg(ctx, cx - frontSpan, 44 + breathY, clamp(GROUND_Y + Math.round(legFF.y), 59, GROUND_Y), isBaby ? 8 : 11, isBaby ? 7 : 10, P.fur, P.nail, true);
    drawFrontBackColumnLeg(ctx, cx + frontSpan, 44 + breathY, clamp(GROUND_Y + Math.round(legNF.y), 59, GROUND_Y), isBaby ? 8 : 11, isBaby ? 7 : 10, P.fur, P.nail, true);

    // 4. ĐẦU VÒM CAO, TAI NHỎ, CẶP NGÀ CHỮ J ĐỐI XỨNG & VÒI (đè mũi yên)
    const headCY = (isBaby ? 32 : 28) + breathY - Math.round(stk * 2);
    // Đôi tai nhỏ phủ lông 2 bên
    const earSpan = isBaby ? 10 : 13;
    drawVolumetricOval(ctx, cx - earSpan, headCY, isBaby ? 3 : 4, isBaby ? 4 : 5, P.skirt, { rimFrac: 0.26, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx + earSpan, headCY, isBaby ? 3 : 4, isBaby ? 4 : 5, P.skirt, { rimFrac: 0.26, midFrac: 0.7, deepFrac: 0.9 });

    // Chỏm đầu vòm cao
    drawVolumetricOval(ctx, cx, headCY - (isBaby ? 6 : (isMale ? 10 : 8)), isBaby ? 7 : (isMale ? 9 : 8), isBaby ? 5 : (isMale ? 7 : 6), P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });
    // Khuôn mặt chính
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 9 : 12, isBaby ? 8 : 10, P.fur, { rimFrac: 0.24, midFrac: 0.66, deepFrac: 0.88 });

    // 2 mắt 2 bên
    const gx = Math.round((pose.glanceX || 0) * 0.4);
    drawEye(ctx, cx - (isBaby ? 5 : 7) + gx, headCY - 1, P, pose);
    drawEye(ctx, cx + (isBaby ? 5 : 7) + gx, headCY - 1, P, pose);

    // Cặp ngà cong chữ J xòe rộng 2 bên
    if (isBaby) {
      drawTaperedSegment(ctx, cx - 5, headCY + 5, cx - 9, headCY + 7, 1.5, 0.8, P.tusk);
      drawTaperedSegment(ctx, cx + 5, headCY + 5, cx + 9, headCY + 7, 1.5, 0.8, P.tusk);
    } else {
      const tSpread = isMale ? 24 : 19;
      const tDrop = headCY + (isMale ? 14 : 11);
      const tTipY = clamp(headCY + (isMale ? 2 : 4) - Math.round(stk * 5), 14, 44);
      for (let side = -1; side <= 1; side += 2) {
        const bx = cx + side * 6;
        const mx = cx + side * Math.round(tSpread * 0.68);
        const tx = cx + side * tSpread;
        drawTaperedSegment(ctx, bx, headCY + 6, mx, tDrop, isMale ? 2.8 : 2.3, isMale ? 2.0 : 1.7, P.tusk);
        drawTaperedSegment(ctx, mx, tDrop, tx, tTipY, isMale ? 2.0 : 1.7, 0.8, P.tusk);
        px(ctx, tx, tTipY, 1, 2, '#ffffff');
      }
    }

    // Vòi ở chính giữa mặt (cuộn vung lên khi gầm Strike)
    const trunkTipY = (pose.isAtk && stk > 0.25)
      ? clamp(headCY - 6, 8, 32)
      : clamp(headCY + (isBaby ? 15 : 22), 40, GROUND_Y - 5);
    drawTaperedSegment(ctx, cx, headCY + 4, cx + (pose.isAtk && stk > 0.25 ? 2 : 0), trunkTipY, isBaby ? 3.2 : 4.2, isBaby ? 1.6 : 2.0, P.fur);
  }

  // =========================================================================
  // GÓC SAU (UP): Mông lông xù dốc & đuôi chùm ở tiền cảnh, yên giữa lưng, cặp ngà xòe trước
  // =========================================================================
  function drawUpView(ctx, pose, P) {
    const GROUND_Y = CELL_H - 2; // 66
    const cx = Math.round(CELL_W * 0.5); // 47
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

    // 1. CẶP NGÀ CHỮ J XÒE RA 2 BÊN & CHỎM ĐẦU PHÍA TRƯỚC (xa người xem -> vẽ trước)
    const headCY = clamp((isBaby ? 25 : 20) + breathY - Math.round(stk * 2), 10, 30);
    if (!isBaby) {
      const tSpread = isMale ? 26 : 21;
      for (let side = -1; side <= 1; side += 2) {
        drawTaperedSegment(ctx, cx + side * 8, headCY + 4, cx + side * tSpread, clamp(headCY - 3 - Math.round(stk * 3), 5, 28), 2.3, 0.9, P.farTusk);
      }
    }
    // Chỏm đầu & đôi tai nhỏ phía trước
    drawVolumetricOval(ctx, cx, headCY, isBaby ? 8 : 11, isBaby ? 7 : 9, P.farFur, { rimFrac: 0.25, midFrac: 0.68, deepFrac: 0.88 });
    const earSpan = isBaby ? 10 : 13;
    drawVolumetricOval(ctx, cx - earSpan, headCY + 2, isBaby ? 3 : 4, isBaby ? 4 : 5, P.skirt, { rimFrac: 0.26, midFrac: 0.7, deepFrac: 0.9 });
    drawVolumetricOval(ctx, cx + earSpan, headCY + 2, isBaby ? 3 : 4, isBaby ? 4 : 5, P.skirt, { rimFrac: 0.26, midFrac: 0.7, deepFrac: 0.9 });

    // 2. CHÂN TRƯỚC (phía xa tối 21%)
    const frontSpan = isBaby ? 13 : 17;
    drawFrontBackColumnLeg(ctx, cx - frontSpan, 41, clamp(GROUND_Y - 2 + Math.round(legFF.y), 58, GROUND_Y - 1), isBaby ? 7 : 10, isBaby ? 6 : 9, P.farFur, P.farNail, false);
    drawFrontBackColumnLeg(ctx, cx + frontSpan, 41, clamp(GROUND_Y - 2 + Math.round(legNF.y), 58, GROUND_Y - 1), isBaby ? 7 : 10, isBaby ? 6 : 9, P.farFur, P.farNail, false);

    // 3. LƯNG LÔNG XÙ ĐỒ SỘ (chỗ đặt yên vững giữa lưng, không đội lên chỏm đầu)
    const torsoCY = (isBaby ? 38 : 36) + breathY;
    drawVolumetricOval(ctx, cx, torsoCY, isBaby ? 15 : 20, isBaby ? 12 : 15, P.fur, { rimFrac: 0.22, midFrac: 0.65, deepFrac: 0.88 });

    // 4. CHÂN SAU CỘT LỚN (tiền cảnh, chạm sát y = 66 -> footGap = 0)
    const backSpan = isBaby ? 10 : 13;
    drawFrontBackColumnLeg(ctx, cx - backSpan, 44 + breathY, clamp(GROUND_Y + Math.round(legFR.y), 59, GROUND_Y), isBaby ? 8 : 11, isBaby ? 7 : 10, P.fur, P.nail, false);
    drawFrontBackColumnLeg(ctx, cx + backSpan, 44 + breathY, clamp(GROUND_Y + Math.round(legNR.y), 59, GROUND_Y), isBaby ? 8 : 11, isBaby ? 7 : 10, P.fur, P.nail, false);

    // 5. ĐUÔI CHÙM LÔNG RỦ VẪY Ở TIỀN CẢNH
    const t0 = pose.tail0 || { dx: 0, dy: 0 };
    const tx = cx + Math.round(t0.dx * 1.4);
    const ty = clamp(torsoCY + 14 + Math.round(t0.dy), 46, GROUND_Y - 5);
    drawTaperedSegment(ctx, cx, torsoCY + 7, tx, ty, 2.2, 1.3, P.fur);
    drawVolumetricOval(ctx, tx, ty + 1, 2.5, 3.5, P.skirt, { rimFrac: 0.28, midFrac: 0.7, deepFrac: 0.9 });
  }

  // =========================================================================
  // BỘ ĐIỀU PHỐI 4 HƯỚNG
  // =========================================================================
  function renderMammothPose(ctx, dir, pose, pal) {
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

    const outlineCol = (pal && pal.outline) || '#1c100a';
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

  const MAMMOTH_MODEL = {
    id: 'mammoth',
    name: 'Voi Ma Mút',
    version: '1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'colossal',
    limbCount: 4,
    touchRadius: 56,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.40,

    // Điểm neo chuẩn hóa 4 hướng:
    // - spineAnchor / saddleAnchor: đặt yên giữa lưng ngay sau đỉnh vai (hướng up không đội lên chỏm đầu)
    // - headAnchor / mouthAnchor / muzzleAnchor: khớp hộp sọ vòm, vòi & đầu ngà
    headAnchor: {
      down:  toAnchor(47, 28),
      up:    toAnchor(47, 20),
      left:  toAnchor(32, 27),
      right: toAnchor(62, 27)
    },
    spineAnchor: {
      down:  toAnchor(47, 24),
      up:    toAnchor(47, 34),
      left:  toAnchor(54, 24),
      right: toAnchor(40, 24)
    },
    saddleAnchor: {
      down:  toAnchor(47, 24),
      up:    toAnchor(47, 34),
      left:  toAnchor(54, 24),
      right: toAnchor(40, 24)
    },
    mouthAnchor: {
      down:  toAnchor(47, 46),
      up:    toAnchor(47, 15),
      left:  toAnchor(18, 42),
      right: toAnchor(76, 42)
    },
    muzzleAnchor: {
      down:  toAnchor(47, 50),
      up:    toAnchor(47, 12),
      left:  toAnchor(14, 34),
      right: toAnchor(80, 34)
    },

    /**
     * Bake 6 frame cốt lõi vào Sprite Sheet (tương thích ngược & hỗ trợ headOverlay/tailOverlay)
     */
    drawFrame(ctx, dir, frameName, pal) {
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isBlink = frameName === 'idle_b';
      const stride = isWalkA ? 3.2 : isWalkB ? -3.2 : 0;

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
      renderMammothPose(ctx, dir, pose, pal);
    },

    /**
     * Render sống động 120-240FPS+ với 4 chân cột khổng lồ, cặp ngà cong chữ J & đòn vòi gầm quét ngà AOE 3 pha (0% shadowBlur)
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
        renderMammothPose(ctx, (tf && tf.dir) || 'down', pose, pal);
        return;
      }

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMammothPose(LIVE_CELL_CTX, (tf && tf.dir) || 'down', pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[MAMMOTH_MODEL.id] = MAMMOTH_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);