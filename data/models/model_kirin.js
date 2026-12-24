// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #60: KIRIN
// File: data/models/model_kirin.js
// Tham chiếu giải phẫu Thần Thú Kỳ Lân Lôi Hỏa Phương Đông (Vảy Rồng - Sừng Hươu - Bờm Sét)
// - Khung chữ nhật uy nghi: 76x60 (display 114x90, ~1.66x Hero 48px)
// - Thân vảy rồng lam thẫm (#2b5ca8) 4 sắc độ thể tích + bụng vảy bạc sáng (countershading)
// - Đầu rồng uy nghiêm có râu rồng uốn lượn + cặp sừng hươu phân nhánh vàng lôi (#ffe94d)
// - Bờm sấm sét dựng nhọn, đuôi rồng chùm lôi vân & 4 chân vó chẻ tóe tia điện (xa tối 21% lệch 5px)
// - Hỗ trợ Đực (♂) / Cái (♀), Con non (isBaby mắt long lanh) & Nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 76;
  const CELL_H = 60;
  const DISPLAY_W = 114;
  const DISPLAY_H = 90;

  // Offscreen scratch canvas tái sử dụng (0 cấp phát mỗi frame ở 120–240FPS+)
  let LIVE_CELL = null;
  let LIVE_MASK = null;
  let LIVE_OUT = null;

  function ensureLiveBuffers(w, h) {
    if (typeof document === 'undefined') return null;
    if (!LIVE_CELL) {
      LIVE_CELL = document.createElement('canvas');
      LIVE_MASK = document.createElement('canvas');
      LIVE_OUT = document.createElement('canvas');
    }
    if (LIVE_CELL.width !== w || LIVE_CELL.height !== h) {
      LIVE_CELL.width = w; LIVE_CELL.height = h;
      LIVE_MASK.width = w; LIVE_MASK.height = h;
      LIVE_OUT.width = w; LIVE_OUT.height = h;
    }
    return { cell: LIVE_CELL, mask: LIVE_MASK, out: LIVE_OUT };
  }

  // ---- Tiện ích màu sắc & đổ bóng 4 sắc độ thể tích ----
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return { r: 43, g: 92, b: 168 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 43, g: 92, b: 168 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const toH = (c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
    return '#' + toH(r) + toH(g) + toH(b);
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

  // Tạo bộ 4 sắc độ chuẩn + phiên bản chi xa tối hơn 21%
  function makeToneSet(baseHex, rimHint, deepHint) {
    const base = baseHex || '#2b5ca8';
    const rimHighlight = rimHint || mixHex(base, '#b8e3ff', 0.40);
    const midShadow = shadeHex(base, 0.76);
    const deep = deepHint || shadeHex(base, 0.50);
    return {
      rimHighlight,
      base,
      midShadow,
      deep,
      farRim: shadeHex(rimHighlight, 0.79),
      farBase: shadeHex(base, 0.79),
      farMidShadow: shadeHex(midShadow, 0.79),
      farDeep: shadeHex(deep, 0.79)
    };
  }

  function getArcColor(elemId) {
    if (!elemId || elemId === 'lightning') return '#b8f7ff';
    if (elemId === 'fire') return '#ff9c3b';
    if (elemId === 'ice') return '#8ceeff';
    if (elemId === 'poison') return '#8cff5c';
    return '#b8f7ff';
  }

  // ---- Tiện ích vẽ pixel sắc nét (0% shadowBlur) ----
  function px(ctx, x, y, w, h, color) {
    if (!color || w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawVolumetricEllipse(ctx, cx, cy, rx, ry, tones, bellyColor, isFar) {
    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cBase = isFar ? tones.farBase : tones.base;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cDeep = isFar ? tones.farDeep : tones.deep;

    const yMin = Math.ceil(cy - ry);
    const yMax = Math.floor(cy + ry);
    const spanY = Math.max(1, yMax - yMin);

    for (let y = yMin; y <= yMax; y++) {
      const dy = (y - cy) / Math.max(1, ry);
      const ins = 1 - dy * dy;
      if (ins <= 0) continue;
      const hw = Math.round(rx * Math.sqrt(ins));
      if (hw <= 0) continue;
      const x0 = Math.round(cx - hw);
      const w = hw * 2;
      const t = (y - yMin) / spanY;

      let fill = cBase;
      if (t < 0.16) fill = cRim;
      else if (t > 0.80) fill = bellyColor || cDeep;
      else if (t > 0.60) fill = cMid;

      px(ctx, x0, y, w, 1, fill);
      if (t >= 0.16 && t <= 0.30 && w >= 8) {
        px(ctx, x0 + 2, y, Math.max(2, Math.round(w * 0.52)), 1, cRim);
      }
      if (t > 0.68 && t <= 0.80 && bellyColor && w >= 6) {
        px(ctx, x0 + 2, y, w - 4, 1, bellyColor);
      }
    }
  }

  function drawTaperedBand(ctx, x0, y0, r0, x1, y1, r1, tones, isFar) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cBase = isFar ? tones.farBase : tones.base;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cDeep = isFar ? tones.farDeep : tones.deep;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = Math.round(x0 + (x1 - x0) * t);
      const cy = Math.round(y0 + (y1 - y0) * t);
      const r = Math.max(1, Math.round(r0 + (r1 - r0) * t));
      const h = r * 2;
      const topY = cy - r;

      px(ctx, cx, topY, 2, h, cBase);
      if (h >= 3) {
        px(ctx, cx, topY, 2, 1, cRim);
        px(ctx, cx, topY + h - 1, 2, 1, cDeep);
      }
      if (h >= 5) {
        px(ctx, cx, topY + h - 2, 2, 1, cMid);
      }
    }
  }

  // ---- VẼ VẢY RỒNG LẤP LÁNH TRÊN THÂN KIRIN ----
  function drawDragonScales(ctx, cx, cy, rx, ry, scaleTones, boltTones, isMale) {
    for (let row = -1; row <= 1; row++) {
      const sy = cy + row * 3;
      const shift = (row === 0) ? 2 : 0;
      for (let sx = cx - rx + 4 + shift; sx <= cx + rx - 5; sx += 4) {
        px(ctx, sx, sy, 2, 1, scaleTones.rimHighlight);
        px(ctx, sx + 1, sy + 1, 2, 1, scaleTones.deep);
      }
    }
    if (isMale) {
      px(ctx, cx - 4, cy - 2, 2, 1, boltTones.rimHighlight);
      px(ctx, cx + 3, cy - 1, 2, 1, boltTones.rimHighlight);
    }
  }

  // ---- VẼ CẶP SỪNG HƯƠU PHÂN NHÁNH (STAG-DRAGON ANTLERS) GÓC NGANG ----
  function drawAntlersSide(ctx, baseX, baseY, boltTones, arcCol, isMale, isBaby, isAttack) {
    const mainLen = isBaby ? 4 : (isMale ? 10 : 8);
    const cBase = boltTones.base;
    const cRim = boltTones.rimHighlight;
    const cMid = boltTones.midShadow;

    // Nhánh sừng xa (tối hơn 21% tạo chiều sâu 2 cặp sừng)
    const farX = baseX + 2;
    for (let i = 0; i < mainLen - 1; i++) {
      const ax = clamp(Math.round(farX - i * 0.55), 2, CELL_W - 3);
      const ay = clamp(Math.round(baseY - 1 - i * 0.9), 2, CELL_H - 4);
      px(ctx, ax, ay, 2, 2, boltTones.farBase);
    }

    // Nhánh sừng chính phía gần phân chạc 3 nhánh uy nghi
    for (let i = 0; i < mainLen; i++) {
      const ax = clamp(Math.round(baseX - i * 0.65), 2, CELL_W - 3);
      const ay = clamp(Math.round(baseY - i * 0.95), 2, CELL_H - 4);
      px(ctx, ax, ay, 2, 2, i > mainLen - 3 ? cRim : cBase);
      if (i === 0) px(ctx, ax, ay + 1, 2, 1, cMid);
    }

    if (!isBaby) {
      // Chạc sừng hướng về trước (brow tine)
      const b1x = clamp(baseX - 2, 2, CELL_W - 4);
      const b1y = clamp(baseY - 4, 2, CELL_H - 4);
      px(ctx, b1x + 1, b1y - 1, 3, 2, cBase);
      px(ctx, b1x + 3, b1y - 2, 2, 1, cRim);

      // Chạc sừng đỉnh phân nhánh (crown tine — nổi bật hơn ở đực ♂)
      if (isMale) {
        const b2x = clamp(baseX - 5, 2, CELL_W - 4);
        const b2y = clamp(baseY - 7, 2, CELL_H - 4);
        px(ctx, b2x + 1, b2y - 2, 2, 3, cRim);
        px(ctx, b2x + 2, b2y - 3, 1, 2, '#ffffff');
      }
    }

    // Tia hồ quang điện lóe giữa hai sừng khi tấn công (0% shadowBlur)
    if (isAttack) {
      const lx = clamp(baseX + 3, 3, CELL_W - 9);
      const ly = clamp(baseY - 5, 3, CELL_H - 6);
      px(ctx, lx, ly, 3, 1, arcCol);
      px(ctx, lx + 2, ly + 1, 3, 1, '#ffffff');
      px(ctx, lx + 4, ly, 3, 1, boltTones.base);
    }
  }

  // ---- VẼ CHÂN VẢY RỒNG + LỬA SẤM CỔ CHÂN + VÓ CHẺ CHẠM ĐẤT 0PX ----
  function drawKirinLeg(ctx, topX, topY, footX, footY, scaleTones, boltTones, arcCol, isHind, isFar) {
    const cBase = isFar ? scaleTones.farBase : scaleTones.base;
    const cRim = isFar ? scaleTones.farRim : scaleTones.rimHighlight;
    const cMid = isFar ? scaleTones.farMidShadow : scaleTones.midShadow;
    const cSpark = isFar ? boltTones.farBase : boltTones.base;
    const cSparkRim = isFar ? boltTones.farRim : arcCol;

    if (isHind) {
      drawVolumetricEllipse(ctx, topX, topY + 2, 4, 6, scaleTones, null, isFar);
    } else {
      px(ctx, topX - 2, topY, 5, 7, cBase);
      px(ctx, topX - 2, topY, 2, 6, cRim);
    }

    const kneeX = isHind ? (topX - 2 + Math.round((footX - topX) * 0.45)) : Math.round((topX + footX) * 0.5);
    const kneeY = Math.round((topY + 6 + footY - 4) * 0.5);
    const drawSeg = (x0, y0, x1, y1, w) => {
      const st = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= st; i++) {
        const f = i / st;
        const sx = Math.round(x0 + (x1 - x0) * f);
        const sy = Math.round(y0 + (y1 - y0) * f);
        px(ctx, sx - 1, sy, w, 2, cBase);
        px(ctx, sx - 1, sy, 1, 2, cRim);
        px(ctx, sx + w - 2, sy, 1, 2, cMid);
      }
    };
    drawSeg(topX, topY + 5, kneeX, kneeY, 3);
    drawSeg(kneeX, kneeY, footX, footY - 3, 3);

    // Chùm lông lôi điện dựng nhọn ở cổ chân (đặc trưng Kirin)
    px(ctx, footX - 4, footY - 5, 4, 3, cSpark);
    px(ctx, footX - 5, footY - 6, 2, 2, cSparkRim);

    // Vó chẻ hắc diện thạch viền vàng chạm sát footY (FOOT_Y = CELL_H - 2)
    px(ctx, footX - 2, footY - 2, 5, 3, '#1e263d');
    px(ctx, footX - 1, footY - 2, 3, 1, cSpark);
    px(ctx, footX + 1, footY, 1, 1, '#0d1221'); // Rãnh vó chẻ
  }

  // ---- VẼ ĐUÔI RỒNG VẢY LAM + CHÙM LÔI VÂN VÀNG SÉT ----
  function drawKirinTailSide(ctx, rootX, rootY, waveShift, scaleTones, boltTones, arcCol, isBaby) {
    const tipX = isBaby ? 11 : 5;
    const tipY = clamp(rootY - 5 + waveShift, 10, CELL_H - 8);
    const midX = Math.round((rootX + tipX) * 0.5);
    const midY = rootY + 3 - Math.round(waveShift * 0.5);

    drawTaperedBand(ctx, rootX, rootY, 2, midX, midY, 2, scaleTones, false);
    drawTaperedBand(ctx, midX, midY, 2, tipX, tipY, 1, scaleTones, false);
    // Chùm lôi vân vàng-lam tóe lửa điện ở chóp đuôi
    px(ctx, tipX - 3, tipY - 3, 6, 5, boltTones.base);
    px(ctx, tipX - 4, tipY - 4, 3, 2, arcCol);
    px(ctx, tipX - 2, tipY - 1, 3, 2, boltTones.rimHighlight);
  }

  function getPoseMotion(pose) {
    let walkPhase = 0;
    let breathY = 0;
    let str = 0;
    let isSleep = false;

    if (pose === 'idle_a') { breathY = 0; }
    else if (pose === 'idle_b') { breathY = 1; }
    else if (pose === 'walk_a') { walkPhase = 1; breathY = -1; }
    else if (pose === 'walk_b') { walkPhase = -1; breathY = 0; }
    else if (pose === 'attack') { str = 1; breathY = 0; }
    else if (pose === 'sleep') { isSleep = true; breathY = 0; }

    return { walkPhase, breathY, str, isSleep };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { scaleTones, boltTones, bellyColor, arcCol } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 58 -> outline ở 59 -> footGap = 0

    // ---- TƯ THẾ NGỦ (SLEEP) ----
    if (isSleep) {
      const baseY = FOOT_Y - 7;
      drawKirinTailSide(ctx, 22, baseY + 2, 2, scaleTones, boltTones, arcCol, isBaby);
      drawVolumetricEllipse(ctx, 38, baseY, 16, 8, scaleTones, bellyColor, false);
      drawDragonScales(ctx, 38, baseY - 1, 14, 6, scaleTones, boltTones, isMale);
      px(ctx, 25, FOOT_Y - 3, 10, 4, scaleTones.midShadow);
      px(ctx, 45, FOOT_Y - 2, 10, 3, scaleTones.midShadow);
      px(ctx, 53, FOOT_Y - 1, 3, 2, '#1e263d');

      drawTaperedBand(ctx, 49, baseY - 1, 4, 56, baseY - 5, 3, scaleTones, false);
      px(ctx, 47, baseY - 7, 8, 4, boltTones.base); // Bờm sét rủ
      px(ctx, 55, baseY - 7, 12, 7, scaleTones.base);
      px(ctx, 56, baseY - 8, 9, 2, scaleTones.rimHighlight);
      px(ctx, 59, baseY - 4, 3, 1, pal.outline || '#0c162b'); // Mắt nhắm
      drawAntlersSide(ctx, 58, baseY - 8, boltTones, arcCol, isMale, isBaby, false);
      return;
    }

    // ---- TƯ THẾ ĐỨNG / PHI LƯỚT MÂY / HỒ QUANG THIÊN LÔI ----
    const bodyY = (isBaby ? 36 : 33) + breathY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. CHÂN PHÍA XA (FAR LEGS — tối hơn 21%, lệch 5px sang phải)
    const stride = walkPhase * 5;
    const nearHindX = 25 + lungeX;
    const farHindX = nearHindX + 5;
    const nearFrontX = 46 + lungeX;
    const farFrontX = nearFrontX + 5;

    const farLiftA = walkPhase > 0 ? 4 : 0;
    const farLiftB = walkPhase < 0 ? 4 : 0;
    const nearLiftA = walkPhase < 0 ? 4 : 0;
    const nearLiftB = walkPhase > 0 ? 4 : 0;
    const atkFrontLift = str > 0 ? 6 : 0;

    drawKirinLeg(ctx, farHindX, bodyY + 2, clamp(farHindX + stride, 21, 42), FOOT_Y - farLiftA, scaleTones, boltTones, arcCol, true, true);
    drawKirinLeg(ctx, farFrontX, bodyY + 2, clamp(farFrontX - stride + (str > 0 ? 4 : 0), 42, 65), FOOT_Y - farLiftB - atkFrontLift, scaleTones, boltTones, arcCol, false, true);

    // 2. ĐUÔI RỒNG CHÙM LÔI VÂN (Bên trái)
    drawKirinTailSide(ctx, 22 + lungeX, bodyY - 1, walkPhase * 3 + (str > 0 ? -4 : 0), scaleTones, boltTones, arcCol, isBaby);

    // 3. THÂN VẢY RỒNG LAM THẪM + BỤNG VẢY BẠC (4 sắc độ countershading)
    const bodyRx = isBaby ? 13 : 16;
    const bodyRy = isBaby ? 8 : 9;
    drawVolumetricEllipse(ctx, 37 + lungeX, bodyY, bodyRx, bodyRy, scaleTones, bellyColor, false);
    drawDragonScales(ctx, 37 + lungeX, bodyY - 1, bodyRx, bodyRy, scaleTones, boltTones, isMale);

    // Chùm lông lôi điện trên vai
    px(ctx, 45 + lungeX, bodyY - 9, 6, 3, boltTones.base);
    px(ctx, 44 + lungeX, bodyY - 10, 4, 2, arcCol);

    // 4. CHÂN PHÍA GẦN (NEAR LEGS — chạm đất 0px)
    drawKirinLeg(ctx, nearHindX, bodyY + 2, clamp(nearHindX - stride, 16, 37), FOOT_Y - nearLiftA, scaleTones, boltTones, arcCol, true, false);
    drawKirinLeg(ctx, nearFrontX, bodyY + 2, clamp(nearFrontX + stride + (str > 0 ? 5 : 0), 38, 61), FOOT_Y - nearLiftB - atkFrontLift, scaleTones, boltTones, arcCol, false, false);

    // 5. CỔ RỒNG VƯƠN CAO & BỜM SẤM SÉT DỰNG NHỌN
    const neckTopX = Math.min(57, 52 + lungeX + (str > 0 ? 2 : 0));
    const neckTopY = Math.max(13, bodyY - (isBaby ? 13 : 16) + (str > 0 ? 4 : 0));
    drawTaperedBand(ctx, 47 + lungeX, bodyY - 3, isBaby ? 4 : 5, neckTopX, neckTopY + 3, isBaby ? 3 : 4, scaleTones, false);
    // Vảy bụng cổ sáng
    px(ctx, 51 + lungeX, bodyY - 8, 2, 7, bellyColor);

    // Bờm sấm sét dựng góc cạnh dọc gáy (đực ♂ dày và tóe tia điện mạnh hơn)
    const spikeCount = isBaby ? 4 : 6;
    for (let m = 0; m < spikeCount; m++) {
      const f = m / Math.max(1, spikeCount - 1);
      const mx = Math.round((46 + lungeX) + (neckTopX - (46 + lungeX)) * f) - (isMale ? 5 : 4) - (m % 2);
      const my = Math.round((bodyY - 5) + (neckTopY - (bodyY - 5)) * f);
      px(ctx, mx, my, isMale ? 6 : 5, 3, m % 2 === 0 ? boltTones.base : boltTones.rimHighlight);
      if (m % 2 === 0) px(ctx, mx - 1, my, 2, 1, arcCol);
    }

    // 6. ĐẦU RỒNG KỲ LÂN, RÂU RỒNG & CẶP SỪNG HƯƠU PHÂN NHÁNH
    const headX = neckTopX - 1;
    const headY = Math.max(9, neckTopY - 2);

    // Cặp sừng hươu phân nhánh vàng lôi
    drawAntlersSide(ctx, headX + 3, headY - 1, boltTones, arcCol, isMale, isBaby, str > 0);

    // Khối đầu rồng sắc góc cạnh
    px(ctx, headX, headY, 10, 7, scaleTones.base);
    px(ctx, headX + 1, headY - 1, 8, 2, scaleTones.rimHighlight);
    // Mõm rồng oai vệ
    const muzzleX = headX + 8;
    const muzzleY = headY + 2;
    px(ctx, muzzleX, muzzleY, isBaby ? 5 : 7, 5, scaleTones.base);
    px(ctx, muzzleX + 1, muzzleY, isBaby ? 4 : 5, 1, scaleTones.rimHighlight);
    px(ctx, muzzleX, muzzleY + 4, isBaby ? 5 : 6, 1, bellyColor);
    px(ctx, muzzleX + (isBaby ? 4 : 5), muzzleY + 2, 1, 1, scaleTones.deep);

    // Râu rồng uốn lượn & râu cằm lôi điện (đặc trưng Kỳ Lân Phương Đông!)
    const wx = clamp(muzzleX + 4, 2, CELL_W - 6);
    px(ctx, wx, muzzleY + 3, 3, 1, boltTones.rimHighlight);
    px(ctx, clamp(wx + 2, 2, CELL_W - 4), muzzleY + 4, 2, 1, arcCol);
    px(ctx, headX + 6, headY + 7, 4, 2, boltTones.base); // Râu cằm vàng

    // Đôi mắt lôi quang rực sáng hoặc long lanh con non
    const eyeX = headX + 5;
    const eyeY = headY + 2;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#0b1530');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, '#ffe94d');
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#f29cb8');
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#0b1530');
      px(ctx, eyeX + 1, eyeY, 2, 2, boltTones.rimHighlight);
      px(ctx, eyeX + 1, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX - 1, eyeY - 1, 4, 1, boltTones.base);
    }

    // Tia sét zic-zac phóng ra phía trước khi tấn công (0% shadowBlur)
    if (str > 0) {
      const sx = clamp(muzzleX + 6, 4, CELL_W - 8);
      const sy = clamp(muzzleY, 4, CELL_H - 6);
      px(ctx, sx, sy, 3, 1, arcCol);
      px(ctx, sx + 2, sy + 1, 3, 1, '#ffffff');
      px(ctx, sx + 4, sy - 1, 3, 1, boltTones.base);
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — CẶP SỪNG HƯƠU XÒE RỘNG CHÍNH DIỆN, ĐẦU ĐÈ TRƯỚC YÊN)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { scaleTones, boltTones, bellyColor, arcCol } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 38
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 13, 8, scaleTones, bellyColor, false);
      px(ctx, cx - 10, FOOT_Y - 3, 7, 4, scaleTones.midShadow);
      px(ctx, cx + 3, FOOT_Y - 3, 7, 4, scaleTones.midShadow);
      px(ctx, cx - 6, FOOT_Y - 15, 12, 10, scaleTones.base);
      px(ctx, cx - 4, FOOT_Y - 11, 2, 1, pal.outline || '#0c162b');
      px(ctx, cx + 2, FOOT_Y - 11, 2, 1, pal.outline || '#0c162b');
      px(ctx, cx - 6, FOOT_Y - 21, 2, 6, boltTones.base);
      px(ctx, cx + 4, FOOT_Y - 21, 2, 6, boltTones.base);
      return;
    }

    const bodyY = (isBaby ? 36 : 33) + breathY;

    // 1. Chân sau lấp ló hai bên (tối hơn 21%)
    px(ctx, cx - 11, bodyY + 6, 3, FOOT_Y - (bodyY + 6), scaleTones.farBase);
    px(ctx, cx + 8, bodyY + 6, 3, FOOT_Y - (bodyY + 6), scaleTones.farBase);

    // 2. Thân & ngực vảy bạc
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 10 : 12, isBaby ? 9 : 10, scaleTones, bellyColor, false);
    px(ctx, cx - 5, bodyY + 1, 10, 8, bellyColor);

    // 3. Cặp chân trước chạm đất 0px
    const leftLift = walkPhase > 0 ? 4 : 0;
    const rightLift = walkPhase < 0 ? 4 : 0;
    const atkLift = str > 0 ? 5 : 0;
    drawKirinLeg(ctx, cx - 7, bodyY + 4, cx - 7, FOOT_Y - leftLift - atkLift, scaleTones, boltTones, arcCol, false, false);
    drawKirinLeg(ctx, cx + 7, bodyY + 4, cx + 7, FOOT_Y - rightLift - atkLift, scaleTones, boltTones, arcCol, false, false);

    // 4. Cổ, bờm sấm sét dựng hai bên & đầu rồng chính diện
    const headY = Math.max(11, bodyY - (isBaby ? 13 : 16) + (str > 0 ? 4 : 0));
    px(ctx, cx - 5, headY + 7, 10, 11, scaleTones.base);
    px(ctx, cx - 9, headY + 3, 4, 11, boltTones.base);
    px(ctx, cx + 5, headY + 3, 4, 11, boltTones.base);
    px(ctx, cx - 10, headY + 4, 2, 3, arcCol);
    px(ctx, cx + 8, headY + 4, 2, 3, arcCol);

    // Cặp sừng hươu phân nhánh xòe đối xứng phía trên đầu (y >= 1)
    const antH = isBaby ? 4 : (isMale ? 9 : 7);
    const antTopY = Math.max(1, headY - antH);
    for (let i = 0; i <= antH; i++) {
      const f = i / Math.max(1, antH);
      const spread = Math.round(4 + (1 - f) * (isMale ? 7 : 5));
      px(ctx, cx - spread, antTopY + i, 2, 2, i < 2 ? boltTones.rimHighlight : boltTones.base);
      px(ctx, cx + spread - 2, antTopY + i, 2, 2, i < 2 ? boltTones.rimHighlight : boltTones.base);
    }
    if (!isBaby) {
      // Nhánh phụ trong
      px(ctx, cx - 5, Math.max(2, antTopY + 3), 2, 3, boltTones.rimHighlight);
      px(ctx, cx + 3, Math.max(2, antTopY + 3), 2, 3, boltTones.rimHighlight);
    }
    if (str > 0) {
      // Hồ quang điện nối ngang giữa 2 nhánh sừng
      px(ctx, cx - 5, Math.max(2, antTopY + 2), 10, 1, arcCol);
      px(ctx, cx - 2, Math.max(1, antTopY + 1), 4, 1, '#ffffff');
    }

    // Khối mặt rồng & râu rồng hai bên
    px(ctx, cx - 6, headY, 12, 9, scaleTones.base);
    px(ctx, cx - 5, headY - 1, 10, 2, scaleTones.rimHighlight);
    px(ctx, cx - 5, headY + 8, 10, 4, scaleTones.base);
    px(ctx, cx - 3, headY + 11, 6, 2, boltTones.base); // Râu cằm
    // Râu rồng uốn hai bên
    px(ctx, cx - 9, headY + 9, 4, 1, boltTones.rimHighlight);
    px(ctx, cx + 5, headY + 9, 4, 1, boltTones.rimHighlight);

    // Mắt
    const eyeY = headY + 3;
    if (isBaby) {
      px(ctx, cx - 5, eyeY, 3, 3, '#0b1530'); px(ctx, cx - 5, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 2, eyeY, 3, 3, '#0b1530'); px(ctx, cx + 2, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 6, eyeY + 3, 2, 1, '#f29cb8');
      px(ctx, cx + 4, eyeY + 3, 2, 1, '#f29cb8');
    } else {
      px(ctx, cx - 6, eyeY, 3, 2, '#0b1530'); px(ctx, cx - 5, eyeY, 2, 2, boltTones.rimHighlight);
      px(ctx, cx + 3, eyeY, 3, 2, '#0b1530'); px(ctx, cx + 3, eyeY, 2, 2, boltTones.rimHighlight);
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN GIỮA LƯNG, BỜM SÉT DỌC GÁY & ĐUÔI LÔI VÂN PHÍA SAU)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { scaleTones, boltTones, bellyColor, arcCol } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 38
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 13, 8, scaleTones, bellyColor, false);
      px(ctx, cx - 3, FOOT_Y - 5, 6, 5, boltTones.base);
      return;
    }

    const bodyY = (isBaby ? 36 : 33) + breathY;

    // 1. Gáy, cặp sừng hươu phân nhánh & bờm sấm sét dọc sống cổ
    const headY = Math.max(10, bodyY - (isBaby ? 13 : 16));
    const antH = isBaby ? 4 : (isMale ? 9 : 7);
    const antTopY = Math.max(1, headY - antH);
    for (let i = 0; i <= antH; i++) {
      const f = i / Math.max(1, antH);
      const spread = Math.round(4 + (1 - f) * (isMale ? 7 : 5));
      px(ctx, cx - spread, antTopY + i, 2, 2, boltTones.base);
      px(ctx, cx + spread - 2, antTopY + i, 2, 2, boltTones.base);
    }
    px(ctx, cx - 5, headY, 10, 12, scaleTones.base);
    px(ctx, cx - 2, headY + 1, 4, 14, boltTones.base);
    px(ctx, cx - 1, headY + 2, 2, 11, arcCol);

    // 2. Thân lưng vảy rồng (yên cưỡi nằm gọn giữa lưng)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 10 : 12, isBaby ? 9 : 10, scaleTones, null, false);
    drawDragonScales(ctx, cx, bodyY, isBaby ? 8 : 10, isBaby ? 7 : 8, scaleTones, boltTones, isMale);

    // 3. Cặp chân sau chạm đất 0px
    const leftLift = walkPhase < 0 ? 4 : 0;
    const rightLift = walkPhase > 0 ? 4 : 0;
    drawKirinLeg(ctx, cx - 7, bodyY + 4, cx - 7, FOOT_Y - leftLift, scaleTones, boltTones, arcCol, true, false);
    drawKirinLeg(ctx, cx + 7, bodyY + 4, cx + 7, FOOT_Y - rightLift, scaleTones, boltTones, arcCol, true, false);

    // 4. Đuôi rồng vảy lam & chùm lôi vân vẫy phía sau
    const swing = str > 0 ? 9 : (walkPhase * 4);
    const tipX = clamp(cx + swing, 10, CELL_W - 11);
    const tipY = Math.min(FOOT_Y - 3, bodyY + 18);
    drawTaperedBand(ctx, cx, bodyY + 6, 2, tipX, tipY, 1, scaleTones, false);
    px(ctx, tipX - 3, tipY - 2, 6, 5, boltTones.base);
    px(ctx, tipX - 1, tipY - 1, 3, 2, arcCol);
  }

  // ============================================================================
  // 4. BẢNG MÀU LÔI HỎA ĐỘC BẢN KIRIN & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#2b5ca8';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#ffe94d';
    const isFemale = pal && pal.gender === 'F';

    // Vảy rồng lam thẫm (cái pha sắc lam ngọc sáng nhẹ, đực lam bão đậm uy lực)
    const scaleBase = isFemale ? mixHex(baseHex, '#3d7ec9', 0.22) : baseHex;
    const scaleTones = makeToneSet(scaleBase, mixHex(scaleBase, '#99d6ff', 0.44), shadeHex(scaleBase, 0.48));

    // Sừng hươu & bờm sấm sét vàng rực (#ffe94d)
    const boltTones = makeToneSet(accentHex, '#ffffff', mixHex(accentHex, '#b8740a', 0.55));

    const bellyColor = mixHex(scaleBase, '#d4ebff', 0.68);
    const arcCol = getArcColor(pal && pal.elemId);

    return { scaleTones, boltTones, bellyColor, arcCol };
  }

  function drawFrame(ctx, dir, pose, pal, spec) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const tb = buildToneBundle(pal || {}, spec || {});

    ctx.save();
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      drawSideView(ctx, pose, pal || {}, spec || {}, tb);
    } else if (dir === 'right') {
      drawSideView(ctx, pose, pal || {}, spec || {}, tb);
    } else if (dir === 'up') {
      drawBackView(ctx, pose, pal || {}, spec || {}, tb);
    } else {
      drawFrontView(ctx, pose, pal || {}, spec || {}, tb);
    }
    ctx.restore();
  }

  function pxToAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  // ============================================================================
  // 5. ĐĂNG KÝ MODEL CHUẨN VỚI CREATURE MODEL ENGINE
  // ============================================================================
  const MODEL = {
    id: 'kirin',
    name: 'Kỳ Lân Lôi Hỏa Kirin',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 4,
    isFly: false,
    isAquatic: false,
    touchRadius: 48,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.35,

    headAnchor: {
      right: pxToAnchor(58, 20),
      left:  pxToAnchor(CELL_W - 58, 20),
      down:  pxToAnchor(38, 22),
      up:    pxToAnchor(38, 17)
    },
    spineAnchor: {
      right: pxToAnchor(38, 26),
      left:  pxToAnchor(CELL_W - 38, 26),
      down:  pxToAnchor(38, 25),
      up:    pxToAnchor(38, 30)
    },
    saddleAnchor: {
      right: pxToAnchor(38, 26),
      left:  pxToAnchor(CELL_W - 38, 26),
      down:  pxToAnchor(38, 25),
      up:    pxToAnchor(38, 30)
    },
    mouthAnchor: {
      right: pxToAnchor(68, 23),
      left:  pxToAnchor(CELL_W - 68, 23),
      down:  pxToAnchor(38, 30),
      up:    pxToAnchor(38, 12)
    },
    muzzleAnchor: {
      right: pxToAnchor(68, 23),
      left:  pxToAnchor(CELL_W - 68, 23),
      down:  pxToAnchor(38, 30),
      up:    pxToAnchor(38, 12)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
