// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #59: UNICORN
// File: data/models/model_unicorn.js
// Tham chiếu giải phẫu ARK Equus / Kỳ Lân Thánh Quang (Ngựa chiến thuần trắng)
// - Khung chữ nhật thanh thoát: 72x56 (display 108x84, ~1.56x Hero 48px)
// - Bộ lông trắng ngọc trai (#f2f5ff) đổ bóng 4 sắc độ lam-bạc nổi khối + đốm ánh bạc
// - Sừng xoắn thánh quang vàng kim (#ffe878), bờm trắng tung bay, lông cổ chân & vó vàng
// - 4 chân ngựa chiến thanh mảnh vững chắc (chân xa tối hơn 21%, lệch pha 5px)
// - Hỗ trợ Đực (♂) / Cái (♀), Con non (isBaby mắt long lanh) & Nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 72;
  const CELL_H = 56;
  const DISPLAY_W = 108;
  const DISPLAY_H = 84;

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
    if (!hex || typeof hex !== 'string') return { r: 242, g: 245, b: 255 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 242, g: 245, b: 255 };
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
  function makeToneSet(baseHex, rimHint, midHint, deepHint) {
    const base = baseHex || '#f2f5ff';
    const rimHighlight = rimHint || '#ffffff';
    const midShadow = midHint || shadeHex(base, 0.80);
    const deep = deepHint || shadeHex(base, 0.60);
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

  function getElementGlow(elemId) {
    if (!elemId) return '#fff9cc';
    if (elemId === 'fire') return '#ff9b42';
    if (elemId === 'ice') return '#7ee8ff';
    if (elemId === 'lightning') return '#fff266';
    if (elemId === 'poison') return '#8cff66';
    return '#fff9cc';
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

  // ---- VẼ CHÂN NGỰA CHIẾN (ĐÙI -> KHUỶU -> LÔNG CỔ CHÂN -> VÓ VÀNG CHẠM ĐẤT 0PX) ----
  function drawEquineLeg(ctx, topX, topY, footX, footY, coatTones, maneTones, goldTones, isHind, isFar) {
    const cBase = isFar ? coatTones.farBase : coatTones.base;
    const cRim = isFar ? coatTones.farRim : coatTones.rimHighlight;
    const cMid = isFar ? coatTones.farMidShadow : coatTones.midShadow;
    const cFet = isFar ? maneTones.farBase : maneTones.rimHighlight;
    const cHoof = isFar ? goldTones.farBase : goldTones.base;
    const cHoofRim = isFar ? goldTones.farRim : goldTones.rimHighlight;
    const cHoofDeep = isFar ? goldTones.farDeep : goldTones.deep;

    // 1. Bắp đùi trên / vai ngựa
    if (isHind) {
      drawVolumetricEllipse(ctx, topX, topY + 2, 4, 6, coatTones, null, isFar);
    } else {
      px(ctx, topX - 2, topY, 5, 7, cBase);
      px(ctx, topX - 2, topY, 2, 6, cRim);
    }

    // 2. Ống chân thanh mảnh có khớp gối/cổ chân rõ ràng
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

    // 3. Chùm lông cổ chân (Feathered fetlock) mềm mại
    px(ctx, footX - 3, footY - 4, 4, 3, cFet);
    px(ctx, footX - 4, footY - 3, 2, 2, isFar ? maneTones.farMidShadow : maneTones.base);

    // 4. Vó ngựa vàng kim lấp lánh chạm sát footY (FOOT_Y = CELL_H - 2)
    px(ctx, footX - 2, footY - 2, 5, 3, cHoof);
    px(ctx, footX - 1, footY - 2, 3, 1, cHoofRim);
    px(ctx, footX - 2, footY, 5, 1, cHoofDeep);
  }

  // ---- VẼ SỪNG XOẮN THÁNH QUANG (SPIRAL RADIANT HORN) ----
  function drawSpiralHornSide(ctx, baseX, baseY, len, goldTones, holyGlow, isAttack) {
    for (let i = 0; i < len; i++) {
      const f = i / Math.max(1, len - 1);
      const hx = clamp(Math.round(baseX + i * 0.95), 2, CELL_W - 3);
      const hy = clamp(Math.round(baseY - i * 0.85), 2, CELL_H - 4);
      const thick = f < 0.35 ? 3 : (f < 0.72 ? 2 : 1);
      // Vân xoắn ốc xen kẽ vàng sáng - vàng đậm - ánh thánh quang
      const col = (i % 3 === 0) ? holyGlow : (i % 3 === 1 ? goldTones.base : goldTones.midShadow);
      px(ctx, hx, hy, thick, thick, col);
      if (thick >= 2) {
        px(ctx, hx, hy, 1, 1, '#ffffff');
      }
    }
    // Hạt ánh sáng thánh quang quanh chóp sừng (0% shadowBlur)
    const tipX = clamp(Math.round(baseX + (len - 1) * 0.95), 3, CELL_W - 4);
    const tipY = clamp(Math.round(baseY - (len - 1) * 0.85), 3, CELL_H - 4);
    px(ctx, tipX, tipY, 1, 1, '#ffffff');
    if (isAttack) {
      px(ctx, clamp(tipX + 2, 2, CELL_W - 3), clamp(tipY - 2, 2, CELL_H - 3), 2, 1, holyGlow);
      px(ctx, clamp(tipX + 3, 2, CELL_W - 3), clamp(tipY + 1, 2, CELL_H - 3), 2, 1, '#ffffff');
      px(ctx, clamp(tipX - 2, 2, CELL_W - 3), clamp(tipY - 3, 2, CELL_H - 3), 1, 2, holyGlow);
    }
  }

  // ---- VẼ ĐUÔI NGỰA BỒNG BỀNH ÁNH BẠC-VÀNG ----
  function drawFlowingTailSide(ctx, rootX, rootY, waveShift, maneTones, goldTones, holyGlow, isBaby) {
    const len = isBaby ? 11 : 17;
    for (let i = 0; i < len; i++) {
      const f = i / Math.max(1, len - 1);
      const tx = clamp(Math.round(rootX - i * 0.85), 2, CELL_W - 3);
      const wave = Math.round(Math.sin(f * Math.PI * 1.4) * 2.5 + waveShift * f);
      const ty = clamp(Math.round(rootY + i * 0.85 + wave), 5, CELL_H - 4);
      const w = f < 0.25 ? 3 : (f < 0.72 ? 4 : 2);
      const col = f > 0.78 ? holyGlow : (f < 0.45 ? maneTones.rimHighlight : maneTones.base);
      px(ctx, tx, ty, w, 2, col);
      if (f > 0.2 && f < 0.85) {
        px(ctx, tx, ty + 2, Math.max(1, w - 1), 1, maneTones.midShadow);
      }
      if (i % 5 === 2) {
        px(ctx, tx + 1, ty, 1, 1, goldTones.rimHighlight);
      }
    }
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
    const { coatTones, maneTones, goldTones, bellyColor, holyGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 54 -> outline tại 55 -> footGap = 0

    // ---- TƯ THẾ NẰM NGỦ (SLEEP — NGỰA GẬP CHÂN GỌN GÀNG, SỪNG ÁNH VÀNG DỊU) ----
    if (isSleep) {
      const baseY = FOOT_Y - 7;
      // Đuôi trắng trải mềm sát đất
      drawFlowingTailSide(ctx, 21, baseY + 1, 0, maneTones, goldTones, holyGlow, isBaby);
      // Thân ngựa nằm chạm đất FOOT_Y = 54
      drawVolumetricEllipse(ctx, 36, baseY, 15, 7, coatTones, bellyColor, false);
      // Chân gập dưới bụng chạm đúng FOOT_Y = 54
      px(ctx, 24, FOOT_Y - 3, 9, 4, coatTones.midShadow);
      px(ctx, 43, FOOT_Y - 2, 10, 3, coatTones.midShadow);
      px(ctx, 51, FOOT_Y - 1, 3, 2, goldTones.base);

      // Cổ hạ thấp & đầu ngựa thanh tú gối nghỉ
      drawTaperedBand(ctx, 47, baseY - 1, 4, 54, baseY - 5, 3, coatTones, false);
      px(ctx, 46, baseY - 6, 7, 4, maneTones.rimHighlight); // Bờm rủ
      px(ctx, 53, baseY - 7, 11, 7, coatTones.base);
      px(ctx, 54, baseY - 8, 8, 2, coatTones.rimHighlight);
      px(ctx, 57, baseY - 4, 3, 1, pal.outline || '#3a425e'); // Mắt nhắm hiền hòa
      drawSpiralHornSide(ctx, 60, baseY - 8, isBaby ? 4 : 7, goldTones, holyGlow, false);
      return;
    }

    // ---- TƯ THẾ ĐỨNG / PHI NƯỚC ĐẠI / ĐÂM SỪNG THÁNH QUANG ----
    const bodyY = (isBaby ? 33 : 30) + breathY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. CHÂN PHÍA XA (FAR LEGS — tối hơn 21%, lệch 5px sang phải)
    const stride = walkPhase * 5;
    const nearHindX = 24 + lungeX;
    const farHindX = nearHindX + 5;
    const nearFrontX = 44 + lungeX;
    const farFrontX = nearFrontX + 5;

    const farLiftA = walkPhase > 0 ? 4 : 0;
    const farLiftB = walkPhase < 0 ? 4 : 0;
    const nearLiftA = walkPhase < 0 ? 4 : 0;
    const nearLiftB = walkPhase > 0 ? 4 : 0;
    const atkFrontLift = str > 0 ? 6 : 0;

    drawEquineLeg(ctx, farHindX, bodyY + 2, clamp(farHindX + stride, 20, 40), FOOT_Y - farLiftA, coatTones, maneTones, goldTones, true, true);
    drawEquineLeg(ctx, farFrontX, bodyY + 2, clamp(farFrontX - stride + (str > 0 ? 4 : 0), 40, 62), FOOT_Y - farLiftB - atkFrontLift, coatTones, maneTones, goldTones, false, true);

    // 2. ĐUÔI DÀI BỒNG BỀNH (Bên trái)
    drawFlowingTailSide(ctx, 21 + lungeX, bodyY - 2, walkPhase * 2 + (str > 0 ? -3 : 0), maneTones, goldTones, holyGlow, isBaby);

    // 3. THÂN NGỰA CHIẾN THANH THOÁT (4 sắc độ lam-bạc + đốm ngọc trai hông)
    const bodyRx = isBaby ? 12 : 15;
    const bodyRy = isBaby ? 7 : 8;
    drawVolumetricEllipse(ctx, 35 + lungeX, bodyY, bodyRx, bodyRy, coatTones, bellyColor, false);
    // Đốm ánh bạc-vàng tinh tế bên hông sau
    px(ctx, 25 + lungeX, bodyY - 3, 2, 1, holyGlow);
    px(ctx, 28 + lungeX, bodyY - 1, 2, 1, coatTones.rimHighlight);
    px(ctx, 26 + lungeX, bodyY + 1, 2, 1, coatTones.midShadow);

    // 4. CHÂN PHÍA GẦN (NEAR LEGS — chạm đất 0px)
    drawEquineLeg(ctx, nearHindX, bodyY + 2, clamp(nearHindX - stride, 15, 35), FOOT_Y - nearLiftA, coatTones, maneTones, goldTones, true, false);
    drawEquineLeg(ctx, nearFrontX, bodyY + 2, clamp(nearFrontX + stride + (str > 0 ? 5 : 0), 36, 58), FOOT_Y - nearLiftB - atkFrontLift, coatTones, maneTones, goldTones, false, false);

    // 5. CỔ NGỰA VƯƠN CAO QUÝ PHÁI + BỜM TRẮNG TUNG BAY
    const neckTopX = Math.min(54, 49 + lungeX + (str > 0 ? 2 : 0));
    const neckTopY = Math.max(12, bodyY - (isBaby ? 12 : 15) + (str > 0 ? 4 : 0));
    drawTaperedBand(ctx, 45 + lungeX, bodyY - 2, isBaby ? 4 : 5, neckTopX, neckTopY + 3, isBaby ? 3 : 4, coatTones, false);

    // Bờm trắng ánh vàng tung bay dọc gáy (đực ♂ dày bồng bềnh hơn)
    const maneThick = isMale && !isBaby ? 5 : 3;
    for (let m = 0; m < 5; m++) {
      const f = m / 4;
      const mx = Math.round((44 + lungeX) + (neckTopX - (44 + lungeX)) * f) - maneThick - (m % 2);
      const my = Math.round((bodyY - 4) + (neckTopY - (bodyY - 4)) * f);
      px(ctx, mx, my, maneThick + 2, 3, m % 2 === 0 ? maneTones.rimHighlight : maneTones.base);
      if (m === 1 || m === 3) px(ctx, mx, my, 2, 1, holyGlow);
    }

    // 6. ĐẦU NGỰA THANH TÚ, TAI NHỌN & SỪNG XOẮN THÁNH QUANG
    const headX = neckTopX - 1;
    const headY = Math.max(8, neckTopY - 2);

    // Tai ngựa nhọn thanh thoát
    px(ctx, headX, Math.max(2, headY - 4), 2, 4, coatTones.base);
    px(ctx, headX + 1, Math.max(2, headY - 3), 1, 3, maneTones.midShadow);
    px(ctx, headX + 3, Math.max(2, headY - 3), 2, 3, coatTones.rimHighlight);

    // Khối sọ & sống mũi ngựa vát chéo thanh thoát
    px(ctx, headX, headY, 9, 7, coatTones.base);
    px(ctx, headX + 1, headY - 1, 7, 2, coatTones.rimHighlight);
    // Mõm thuôn dài về phía trước-dưới
    const muzzleX = headX + 7;
    const muzzleY = headY + 2;
    px(ctx, muzzleX, muzzleY, isBaby ? 5 : 7, 5, coatTones.base);
    px(ctx, muzzleX + 1, muzzleY, isBaby ? 4 : 5, 1, coatTones.rimHighlight);
    px(ctx, muzzleX, muzzleY + 4, isBaby ? 5 : 6, 1, coatTones.midShadow);
    px(ctx, muzzleX + (isBaby ? 4 : 5), muzzleY + 2, 1, 1, coatTones.deep); // Lỗ mũi
    // Chòm lông bờm trán mềm
    px(ctx, headX + 3, headY - 1, 4, 2, maneTones.rimHighlight);

    // Sừng xoắn thánh quang vàng kim (dài & oai vệ hơn ở đực ♂, ngắn đáng yêu ở con non)
    const hornLen = isBaby ? 5 : (isMale ? 11 : 9);
    drawSpiralHornSide(ctx, headX + 6, headY - 1, hornLen, goldTones, holyGlow, str > 0);

    // Đôi mắt xanh lam ngọc quý phái hoặc long lanh con non
    const eyeX = headX + 4;
    const eyeY = headY + 2;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#1a274d');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, '#a8d8ff');
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#f7b2c4'); // Má hồng
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#1a274d');
      px(ctx, eyeX + 1, eyeY, 2, 2, '#5ca8ff');
      px(ctx, eyeX + 1, eyeY, 1, 1, '#ffffff');
    }

    // Hào quang thánh tẩy hình chữ thập sao pixel khi tấn công (0% shadowBlur)
    if (str > 0) {
      const sx = clamp(headX + 15, 4, CELL_W - 5);
      const sy = clamp(headY - 5, 4, CELL_H - 6);
      px(ctx, sx, sy - 2, 1, 5, holyGlow);
      px(ctx, sx - 2, sy, 5, 1, holyGlow);
      px(ctx, sx, sy, 1, 1, '#ffffff');
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — SỪNG XOẮN VƯƠN CAO CHÍNH GIỮA, CỔ/ĐẦU ĐÈ TRƯỚC YÊN)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { coatTones, maneTones, goldTones, bellyColor, holyGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 36
    const FOOT_Y = CELL_H - 2;           // 54

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 9, 12, 8, coatTones, bellyColor, false);
      px(ctx, cx - 10, FOOT_Y - 3, 7, 4, coatTones.midShadow);
      px(ctx, cx + 3, FOOT_Y - 3, 7, 4, coatTones.midShadow);
      px(ctx, cx - 5, FOOT_Y - 14, 10, 10, coatTones.base);
      px(ctx, cx - 4, FOOT_Y - 10, 2, 1, pal.outline || '#3a425e');
      px(ctx, cx + 2, FOOT_Y - 10, 2, 1, pal.outline || '#3a425e');
      px(ctx, cx - 1, FOOT_Y - 21, 2, 7, goldTones.base);
      px(ctx, cx, FOOT_Y - 21, 1, 3, holyGlow);
      return;
    }

    const bodyY = (isBaby ? 33 : 30) + breathY;

    // 1. Chân sau lấp ló nhẹ hai bên (tối hơn 21%)
    px(ctx, cx - 10, bodyY + 6, 3, FOOT_Y - (bodyY + 6), coatTones.farBase);
    px(ctx, cx + 7, bodyY + 6, 3, FOOT_Y - (bodyY + 6), coatTones.farBase);

    // 2. Thân ngực ngựa chiến vạm vỡ
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 9 : 11, isBaby ? 8 : 10, coatTones, bellyColor, false);

    // 3. Cặp chân trước thanh mảnh chạm đất 0px
    const leftLift = walkPhase > 0 ? 4 : 0;
    const rightLift = walkPhase < 0 ? 4 : 0;
    const atkLift = str > 0 ? 5 : 0;
    drawEquineLeg(ctx, cx - 6, bodyY + 4, cx - 6, FOOT_Y - leftLift - atkLift, coatTones, maneTones, goldTones, false, false);
    drawEquineLeg(ctx, cx + 6, bodyY + 4, cx + 6, FOOT_Y - rightLift - atkLift, coatTones, maneTones, goldTones, false, false);

    // 4. Cổ dựng cao, bờm trắng rẽ hai bên & đầu ngựa chính diện
    const headY = Math.max(10, bodyY - (isBaby ? 13 : 16) + (str > 0 ? 4 : 0));
    px(ctx, cx - 5, headY + 7, 10, 11, coatTones.base);
    px(ctx, cx - 7, headY + 5, 3, 10, maneTones.rimHighlight); // Bờm trái
    px(ctx, cx + 4, headY + 5, 3, 10, maneTones.rimHighlight); // Bờm phải

    // Tai nhọn hai bên
    px(ctx, cx - 6, Math.max(3, headY - 3), 2, 4, coatTones.base);
    px(ctx, cx + 4, Math.max(3, headY - 3), 2, 4, coatTones.base);

    // Khối mặt & sống mũi thon dài chính diện
    px(ctx, cx - 5, headY, 10, 9, coatTones.base);
    px(ctx, cx - 4, headY - 1, 8, 2, coatTones.rimHighlight);
    px(ctx, cx - 4, headY + 8, 8, 5, coatTones.base);
    px(ctx, cx - 3, headY + 12, 6, 1, coatTones.midShadow);
    px(ctx, cx - 2, headY + 10, 1, 1, coatTones.deep);
    px(ctx, cx + 1, headY + 10, 1, 1, coatTones.deep);

    // Sừng xoắn vàng kim vươn thẳng chính giữa trán (kẹp y >= 1)
    const hornH = isBaby ? 5 : (isMale ? 10 : 8);
    const hornTopY = Math.max(1, headY - hornH);
    for (let y = hornTopY; y <= headY; y++) {
      const f = (y - hornTopY) / Math.max(1, headY - hornTopY);
      const w = f > 0.65 ? 3 : (f > 0.25 ? 2 : 1);
      const col = (y % 3 === 0) ? holyGlow : (y % 3 === 1 ? goldTones.base : goldTones.midShadow);
      px(ctx, cx - Math.floor(w * 0.5), y, w, 1, col);
    }

    // Mắt
    const eyeY = headY + 3;
    if (isBaby) {
      px(ctx, cx - 5, eyeY, 3, 3, '#1a274d'); px(ctx, cx - 5, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 2, eyeY, 3, 3, '#1a274d'); px(ctx, cx + 2, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 5, eyeY + 3, 2, 1, '#f7b2c4');
      px(ctx, cx + 3, eyeY + 3, 2, 1, '#f7b2c4');
    } else {
      px(ctx, cx - 5, eyeY, 2, 2, '#1a274d'); px(ctx, cx - 5, eyeY, 1, 1, '#5ca8ff');
      px(ctx, cx + 3, eyeY, 2, 2, '#1a274d'); px(ctx, cx + 4, eyeY, 1, 1, '#5ca8ff');
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN NẰM GIỮA LƯNG, ĐUÔI TRẮNG MƯỢT RŨ PHÍA SAU)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { coatTones, maneTones, goldTones, bellyColor, holyGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 36
    const FOOT_Y = CELL_H - 2;           // 54

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 9, 12, 8, coatTones, bellyColor, false);
      px(ctx, cx - 3, FOOT_Y - 5, 6, 5, maneTones.rimHighlight);
      return;
    }

    const bodyY = (isBaby ? 33 : 30) + breathY;

    // 1. Gáy, tai nhọn & chóp sừng vàng lấp ló phía trên
    const headY = Math.max(9, bodyY - (isBaby ? 13 : 16));
    const hornH = isBaby ? 4 : (isMale ? 8 : 6);
    const hornTopY = Math.max(1, headY - hornH);
    px(ctx, cx - 1, hornTopY, 2, hornH + 1, goldTones.base);
    px(ctx, cx, hornTopY, 1, 3, holyGlow);
    px(ctx, cx - 5, Math.max(3, headY - 2), 2, 4, coatTones.base);
    px(ctx, cx + 3, Math.max(3, headY - 2), 2, 4, coatTones.base);
    px(ctx, cx - 4, headY, 8, 12, coatTones.base);
    // Bờm trắng chạy dọc chính giữa gáy xuống vai
    px(ctx, cx - 2, headY + 1, 4, 14, maneTones.rimHighlight);
    px(ctx, cx - 1, headY + 3, 2, 11, holyGlow);

    // 2. Thân lưng & hông ngựa tròn đều (yên cưỡi đặt gọn giữa lưng)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 9 : 11, isBaby ? 8 : 10, coatTones, null, false);

    // 3. Cặp chân sau chạm đất 0px
    const leftLift = walkPhase < 0 ? 4 : 0;
    const rightLift = walkPhase > 0 ? 4 : 0;
    drawEquineLeg(ctx, cx - 6, bodyY + 4, cx - 6, FOOT_Y - leftLift, coatTones, maneTones, goldTones, true, false);
    drawEquineLeg(ctx, cx + 6, bodyY + 4, cx + 6, FOOT_Y - rightLift, coatTones, maneTones, goldTones, true, false);

    // 4. Đuôi ngựa trắng ánh bạc vẫy mềm phía sau
    const swing = str > 0 ? 7 : (walkPhase * 4);
    const tailLen = isBaby ? 12 : 17;
    for (let i = 0; i < tailLen; i++) {
      const f = i / Math.max(1, tailLen - 1);
      const tx = clamp(Math.round(cx + swing * f), 10, CELL_W - 11);
      const ty = Math.min(FOOT_Y - 2, bodyY + 5 + i);
      const w = f < 0.3 ? 4 : (f < 0.75 ? 5 : 3);
      px(ctx, tx - Math.floor(w * 0.5), ty, w, 2, f > 0.75 ? holyGlow : maneTones.rimHighlight);
      if (f > 0.25 && f < 0.85) {
        px(ctx, tx - Math.floor(w * 0.5), ty + 1, 1, 1, maneTones.midShadow);
      }
    }
  }

  // ============================================================================
  // 4. BẢNG MÀU THÁNH QUANG ĐỘC BẢN UNICORN & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#f2f5ff';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#ffe878';
    const isFemale = pal && pal.gender === 'F';

    // Bộ lông trắng ngọc trai với 4 sắc độ lam-bạc (cái hơi ánh hồng ngọc nhẹ)
    const coatBase = isFemale ? mixHex(baseHex, '#fff0f7', 0.16) : baseHex;
    const coatTones = makeToneSet(
      coatBase,
      '#ffffff',
      mixHex(coatBase, '#9aa8cc', 0.48),
      mixHex(coatBase, '#6b78a3', 0.68)
    );

    // Bờm & đuôi trắng tinh khôi ánh bạc
    const maneTones = makeToneSet('#fafcff', '#ffffff', '#cfd9f2', '#9aa7cc');

    // Sừng xoắn & vó vàng thánh quang (#ffe878)
    const goldTones = makeToneSet(accentHex, '#fffbe0', mixHex(accentHex, '#c28b22', 0.48), '#8a5d0d');

    const bellyColor = mixHex(coatBase, '#b8c4e0', 0.38);
    const holyGlow = getElementGlow(pal && pal.elemId);

    return { coatTones, maneTones, goldTones, bellyColor, holyGlow };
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
    id: 'unicorn',
    name: 'Kỳ Lân Thánh Quang Unicorn',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 4,
    isFly: false,
    isAquatic: false,
    touchRadius: 46,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.34,

    headAnchor: {
      right: pxToAnchor(54, 18),
      left:  pxToAnchor(CELL_W - 54, 18),
      down:  pxToAnchor(36, 20),
      up:    pxToAnchor(36, 15)
    },
    spineAnchor: {
      right: pxToAnchor(36, 23),
      left:  pxToAnchor(CELL_W - 36, 23),
      down:  pxToAnchor(36, 23),
      up:    pxToAnchor(36, 28)
    },
    saddleAnchor: {
      right: pxToAnchor(36, 23),
      left:  pxToAnchor(CELL_W - 36, 23),
      down:  pxToAnchor(36, 23),
      up:    pxToAnchor(36, 28)
    },
    mouthAnchor: {
      right: pxToAnchor(63, 21),
      left:  pxToAnchor(CELL_W - 63, 21),
      down:  pxToAnchor(36, 28),
      up:    pxToAnchor(36, 10)
    },
    muzzleAnchor: {
      right: pxToAnchor(63, 21),
      left:  pxToAnchor(CELL_W - 63, 21),
      down:  pxToAnchor(36, 28),
      up:    pxToAnchor(36, 10)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
