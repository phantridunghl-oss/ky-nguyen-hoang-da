// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #56: GIGANOTOSAURUS
// File: data/models/model_giganotosaurus.js
// Tham chiếu giải phẫu ARK / Path of Titans (Siêu Bạo Chúa Carcharodontosaurid)
// - Khung chữ nhật trường mình chuẩn sizeTier 4: 96x66 (display 174x120, ~2.48x Hero)
// - Hộp sọ Giga thuôn dài hàm vuông sắc lẹm, gờ mày gai cao, răng cưa xuất huyết
// - Sống lưng vảy xương răng cưa + vằn hổ dung nham đỏ rực (#5c2626 / #ff5e3a) 4 sắc độ
// - Chi trước 3 vuốt cơ bắp & cặp chân sau khổng lồ (chân xa tối hơn 21%, lệch 5px)
// - Hỗ trợ Đực (♂) / Cái (♀), Con non (isBaby mắt long lanh) & Nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 96;
  const CELL_H = 66;
  const DISPLAY_W = 174;
  const DISPLAY_H = 120;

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
    if (!hex || typeof hex !== 'string') return { r: 92, g: 38, b: 38 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 92, g: 38, b: 38 };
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

  // Tạo bảng 4 sắc độ thể tích + bản chi xa tối hơn 21%
  function makeToneSet(baseHex, rimHint, deepHint) {
    const base = baseHex || '#5c2626';
    const rimHighlight = rimHint || mixHex(base, '#ffccb8', 0.34);
    const midShadow = shadeHex(base, 0.76);
    const deep = deepHint || shadeHex(base, 0.52);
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
    if (!elemId) return null;
    if (elemId === 'fire') return '#ff7b29';
    if (elemId === 'ice') return '#66e0ff';
    if (elemId === 'lightning') return '#ffe94d';
    if (elemId === 'poison') return '#76ff4d';
    return null;
  }

  // ---- Tiện ích vẽ pixel sắc nét (0% shadowBlur, tỉa bậc chéo mượt) ----
  function px(ctx, x, y, w, h, color) {
    if (!color || w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Khối bầu dục thể tích 4 sắc độ + bụng countershading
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
      else if (t > 0.62) fill = cMid;

      px(ctx, x0, y, w, 1, fill);
      if (t >= 0.16 && t <= 0.30 && w >= 8) {
        px(ctx, x0 + 2, y, Math.max(2, Math.round(w * 0.55)), 1, cRim);
      }
      if (t > 0.68 && t <= 0.80 && bellyColor && w >= 6) {
        px(ctx, x0 + 2, y, w - 4, 1, bellyColor);
      }
    }
  }

  // Đoạn ống vát chéo 4 sắc độ (cho cổ cơ bắp & đuôi siêu dài)
  function drawTaperedLimbBand(ctx, x0, y0, r0, x1, y1, r1, tones, bellyColor, isFar, stripeColor, stripeFreq) {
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
        px(ctx, cx, topY + h - 1, 2, 1, bellyColor || cDeep);
      }
      if (h >= 5) {
        px(ctx, cx, topY + h - 2, 2, 1, cMid);
      }
      if (stripeColor && stripeFreq && i > 2 && i < steps - 2 && (i % stripeFreq === 0) && h >= 4) {
        px(ctx, cx, topY + 1, 2, Math.max(2, Math.floor(h * 0.48)), stripeColor);
      }
    }
  }

  // Vẽ chân sau khủng long bạo chúa (đùi cơ bắp -> cổ chân -> bàn chân 3 vuốt chạm đất 0px)
  function drawTheropodLeg(ctx, hipX, hipY, footX, footY, tones, stripeColor, clawColor, isBaby, isFar) {
    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cBase = isFar ? tones.farBase : tones.base;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cDeep = isFar ? tones.farDeep : tones.deep;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;

    // 1. Đùi cơ bắp khổng lồ
    const thighRx = isBaby ? 5 : 7;
    const thighRy = isBaby ? 7 : 9;
    drawVolumetricEllipse(ctx, hipX, hipY + 4, thighRx, thighRy, tones, null, isFar);
    if (stripeColor && !isFar) {
      px(ctx, hipX - 3, hipY + 1, 5, 2, stripeColor);
      px(ctx, hipX - 2, hipY + 5, 4, 2, stripeColor);
    }

    // 2. Đầu gối -> ống chân chéo mạnh về sau (tư thế digitigrade đặc trưng)
    const kneeX = hipX + (isBaby ? 2 : 3);
    const kneeY = hipY + (isBaby ? 9 : 12);
    const ankleX = footX - (isBaby ? 2 : 3);
    const ankleY = footY - (isBaby ? 6 : 8);

    drawTaperedLimbBand(ctx, kneeX, kneeY, isBaby ? 3 : 4, ankleX, ankleY, isBaby ? 2 : 3, tones, null, isFar, null, 0);

    // 3. Cổ chân -> bàn chân 3 ngón vuốt sắc chạm đúng footY (FOOT_Y = CELL_H - 2)
    drawTaperedLimbBand(ctx, ankleX, ankleY, isBaby ? 2 : 3, footX, footY - 2, isBaby ? 2 : 2, tones, null, isFar, null, 0);

    // Bàn chân rộng lực lưỡng
    px(ctx, footX - 4, footY - 2, 10, 3, cBase);
    px(ctx, footX - 3, footY - 2, 8, 1, cRim);
    px(ctx, footX - 4, footY, 9, 1, cDeep);
    // Móng huyền phía sau (dewclaw)
    px(ctx, footX - 5, footY - 1, 2, 2, cClaw);
    // 3 móng vuốt sắc hướng trước chạm sát footY
    px(ctx, footX + 4, footY - 1, 3, 2, cClaw);
    px(ctx, footX + 6, footY, 2, 1, isFar ? cClaw : '#fff2dc');
    px(ctx, footX + 1, footY, 2, 1, cClaw);
    px(ctx, footX - 2, footY, 2, 1, cMid);
  }

  // Vẽ tay trước 3 vuốt đặc trưng của Giganotosaurus (lớn và dài hơn tay T-Rex)
  function drawGigaForearm(ctx, sx, sy, tones, clawColor, str, isBaby, isFar) {
    const cBase = isFar ? tones.farBase : tones.base;
    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;

    const swing = str > 0 ? 2 : 0;
    const armLen = isBaby ? 4 : 6;
    // Bắp tay trên
    px(ctx, sx, sy, 3, armLen, cBase);
    px(ctx, sx, sy, 1, armLen - 1, cRim);
    // Cẳng tay vươn về trước
    const ex = sx + 1;
    const ey = sy + armLen - 1;
    px(ctx, ex, ey, armLen + swing, 3, cBase);
    px(ctx, ex, ey, armLen + swing - 1, 1, cRim);
    px(ctx, ex, ey + 2, armLen + swing, 1, cMid);
    // 3 ngón vuốt cong sắc lẹm
    const hx = ex + armLen + swing;
    px(ctx, hx, ey, 2, 1, cClaw);
    px(ctx, hx, ey + 1, 3, 1, cClaw);
    px(ctx, hx - 1, ey + 2, 2, 1, cClaw);
  }

  // Vẽ hàng gai sống lưng xương răng cưa đặc trưng của Giganotosaurus
  function drawDorsalRidge(ctx, points, spineTones, isMale, isBaby, elemGlow) {
    const cTip = elemGlow || spineTones.rimHighlight;
    const cBase = spineTones.base;
    const cMid = spineTones.midShadow;
    const scaleH = isBaby ? 0.55 : (isMale ? 1.15 : 0.85);

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const h = Math.max(1, Math.round(p.h * scaleH));
      const yTop = Math.max(1, Math.round(p.y - h));
      px(ctx, p.x, yTop, 2, h, cBase);
      px(ctx, p.x, yTop, 1, 1, cTip);
      if (h >= 3) {
        px(ctx, p.x + 1, yTop + h - 1, 1, 1, cMid);
      }
    }
  }

  // Giải mã chuyển động theo pose
  function getPoseMotion(pose) {
    let walkPhase = 0;
    let breathY = 0;
    let str = 0;
    let isSleep = false;

    if (pose === 'idle_a') { breathY = 0; }
    else if (pose === 'idle_b') { breathY = 1; }
    else if (pose === 'walk_a') { walkPhase = 1; breathY = -1; }
    else if (pose === 'walk_b') { walkPhase = -1; breathY = 0; }
    else if (pose === 'attack') { str = 1; breathY = 1; }
    else if (pose === 'sleep') { isSleep = true; breathY = 0; }

    return { walkPhase, breathY, str, isSleep };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { hideTones, stripeTones, spineTones, bellyColor, farBellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 64 -> outline tại 65 -> footGap = 0

    // ---- TƯ THẾ NẰM NGỦ (SLEEP) ----
    if (isSleep) {
      const baseY = FOOT_Y - 7;
      // Đuôi dài cuộn sát đất bên trái
      drawTaperedLimbBand(ctx, 32, baseY + 2, 5, 5, FOOT_Y - 2, 1, hideTones, bellyColor, false, stripeTones.base, 5);
      // Chân sau co gập sát đất chạm FOOT_Y = 64
      drawVolumetricEllipse(ctx, 42, FOOT_Y - 6, 8, 6, hideTones, null, false);
      px(ctx, 46, FOOT_Y - 2, 10, 3, hideTones.midShadow);
      px(ctx, 54, FOOT_Y - 1, 3, 2, clawColor);

      // Thân trường nằm sấp sát đất
      drawVolumetricEllipse(ctx, 48, baseY, 17, 8, hideTones, bellyColor, false);
      // Vằn hổ lưng
      for (let i = 0; i < 4; i++) {
        px(ctx, 37 + i * 6, baseY - 6, 3, 5, stripeTones.base);
      }
      // Hàng gai lưng
      drawDorsalRidge(ctx, [
        { x: 34, y: baseY - 6, h: 2 }, { x: 40, y: baseY - 8, h: 3 },
        { x: 46, y: baseY - 8, h: 3 }, { x: 52, y: baseY - 7, h: 3 },
        { x: 58, y: baseY - 6, h: 2 }
      ], spineTones, isMale, isBaby, elemGlow);

      // Cổ hạ thấp & đầu Giga gối sát mặt đất
      drawTaperedLimbBand(ctx, 61, baseY, 6, 70, FOOT_Y - 7, 5, hideTones, bellyColor, false, stripeTones.base, 4);
      // Đầu Giga thuôn dài nằm nghỉ
      px(ctx, 69, FOOT_Y - 12, 20, 9, hideTones.base);
      px(ctx, 70, FOOT_Y - 13, 17, 2, hideTones.rimHighlight);
      px(ctx, 71, FOOT_Y - 14, 6, 2, spineTones.base); // Gờ mày
      px(ctx, 71, FOOT_Y - 4, 17, 3, bellyColor);      // Hàm dưới chạm đất
      px(ctx, 75, FOOT_Y - 9, 4, 1, pal.outline || '#140c0c'); // Mắt nhắm nghiền
      px(ctx, 86, FOOT_Y - 10, 2, 1, hideTones.deep);  // Lỗ mũi
      return;
    }

    // ---- TƯ THẾ ĐỨNG / BƯỚC SĂN MỒI / NGOẠM XÉ XUẤT HUYẾT ----
    const torsoY = (isBaby ? 36 : 31) + breathY;
    const lungeX = str > 0 ? 3 : 0;
    const headPitchY = str > 0 ? 4 : (walkPhase * 1);

    // 1. CHI PHÍA XA (FAR LEG & FAR ARM — tối hơn 21%, lệch 5px)
    const stride = walkPhase * 6;
    const nearHipX = 43 + lungeX;
    const farHipX = nearHipX + 5; // Lệch 5px sang phải tạo chiều sâu 2.5D
    const nearFootX = clamp(nearHipX - 2 - stride, 28, 60);
    const farFootX = clamp(farHipX - 1 + stride, 33, 66);
    const farFootLift = walkPhase > 0 ? 3 : 0;
    const nearFootLift = walkPhase < 0 ? 3 : 0;

    drawTheropodLeg(ctx, farHipX, torsoY + 3, farFootX, FOOT_Y - farFootLift, hideTones, null, clawColor, isBaby, true);
    drawGigaForearm(ctx, 62 + lungeX, torsoY + 4, hideTones, clawColor, str, isBaby, true);

    // 2. ĐUÔI DÀI CÂN BẰNG UỐN LƯỢN S-CURVE (Bên trái: x ~ 3..34)
    const tailTipX = isBaby ? 11 : 3;
    const tailTipY = Math.max(8, torsoY - (isBaby ? 2 : 5) - walkPhase * 2 + (str > 0 ? -4 : 0));
    const tailMidX = isBaby ? 23 : 19;
    const tailMidY = torsoY - 1 + walkPhase;

    drawTaperedLimbBand(ctx, 35 + lungeX, torsoY + 1, isBaby ? 6 : 8, tailMidX, tailMidY, isBaby ? 3 : 4, hideTones, bellyColor, false, stripeTones.base, 4);
    drawTaperedLimbBand(ctx, tailMidX, tailMidY, isBaby ? 3 : 4, tailTipX, tailTipY, 1, hideTones, bellyColor, false, stripeTones.base, 5);

    // 3. THÂN CƠ BẮP TRƯỜNG MÌNH + LỒNG NGỰC SÂU (4 sắc độ + countershading)
    const bodyRx = isBaby ? 13 : 16;
    const bodyRy = isBaby ? 9 : 11;
    drawVolumetricEllipse(ctx, 47 + lungeX, torsoY, bodyRx, bodyRy, hideTones, bellyColor, false);
    // Vai & ngực vạm vỡ
    drawVolumetricEllipse(ctx, 57 + lungeX, torsoY - 1, isBaby ? 8 : 10, isBaby ? 8 : 10, hideTones, bellyColor, false);

    // Hoa văn vằn hổ dung nham độc bản trên lưng & mạn sườn Giga
    const stripeCount = isBaby ? 4 : 6;
    for (let s = 0; s < stripeCount; s++) {
      const sx = 35 + lungeX + s * 5;
      const sy = torsoY - bodyRy + 2 + (s === 0 || s === stripeCount - 1 ? 2 : 0);
      const sh = isMale ? 8 : 6;
      px(ctx, sx, sy, 3, sh, stripeTones.base);
      px(ctx, sx, sy, 2, 2, elemGlow || stripeTones.rimHighlight);
      px(ctx, sx + 1, sy + sh - 2, 2, 2, stripeTones.midShadow);
    }

    // 4. HÀNG GAI XƯƠNG SỐNG LƯNG CHẠY DỌC TỪ GÁY -> ĐUÔI
    drawDorsalRidge(ctx, [
      { x: tailMidX - 4, y: tailMidY - 3, h: 2 },
      { x: tailMidX + 2, y: tailMidY - 4, h: 2 },
      { x: 27 + lungeX, y: torsoY - 5, h: 3 },
      { x: 33 + lungeX, y: torsoY - 8, h: 3 },
      { x: 39 + lungeX, y: torsoY - 10, h: 4 },
      { x: 45 + lungeX, y: torsoY - 11, h: 4 },
      { x: 51 + lungeX, y: torsoY - 11, h: 4 },
      { x: 57 + lungeX, y: torsoY - 11, h: 4 },
      { x: 62 + lungeX, y: torsoY - 12, h: 3 }
    ], spineTones, isMale, isBaby, elemGlow);

    // 5. CHI PHÍA GẦN (NEAR LEG & NEAR 3-CLAW FOREARM)
    drawTheropodLeg(ctx, nearHipX, torsoY + 3, nearFootX, FOOT_Y - nearFootLift, hideTones, stripeTones.base, clawColor, isBaby, false);
    drawGigaForearm(ctx, 57 + lungeX, torsoY + 5, hideTones, clawColor, str, isBaby, false);

    // 6. CỔ S-CURVE CƠ BẮP & ĐẦU SIÊU BẠO CHÚA GIGANOTOSAURUS (Bên phải)
    const neckEndX = Math.min(73, 68 + lungeX + (str > 0 ? 1 : 0));
    const neckEndY = Math.max(12, torsoY - (isBaby ? 9 : 11) + headPitchY);

    drawTaperedLimbBand(ctx, 59 + lungeX, torsoY - 3, isBaby ? 6 : 8, neckEndX, neckEndY + 2, isBaby ? 5 : 7, hideTones, bellyColor, false, stripeTones.base, 3);
    // Gờ gân cổ & vạch cuồng nộ (Rage glow) ở con đực hoặc khi tấn công
    if (isMale || str > 0 || elemGlow) {
      const rageCol = elemGlow || (str > 0 ? '#ff4221' : stripeTones.rimHighlight);
      px(ctx, 63 + lungeX, neckEndY + 4, 5, 1, rageCol);
      px(ctx, 65 + lungeX, neckEndY + 6, 4, 1, stripeTones.base);
    }

    // ---- HỘP SỌ DÀI SẮC LẸM ĐẶC TRƯNG GIGANOTOSAURUS ----
    const headX = Math.min(72, neckEndX - 2);
    const headY = Math.max(5, neckEndY - (isBaby ? 6 : 8));
    const skullW = isBaby ? 17 : 22; // Tối đa 72 + 22 = 94 (an toàn <= CELL_W - 2)
    const jawOpen = str > 0 ? 5 : 0;

    // Phần sọ sau & gờ mày lacrimal nhô cao sắc bén
    px(ctx, headX, headY + 2, 10, 9, hideTones.base);
    px(ctx, headX + 1, headY + 1, 9, 2, hideTones.rimHighlight);
    // Mào mày xương sừng (Lacrimal crests — lớn hơn rõ rệt ở đực ♂)
    const crestH = isBaby ? 1 : (isMale ? 3 : 2);
    const crestY = Math.max(2, headY + 1 - crestH);
    px(ctx, headX + 2, crestY, 6, crestH, spineTones.base);
    px(ctx, headX + 3, crestY, 4, 1, elemGlow || spineTones.rimHighlight);

    // Mõm trên thuôn dài hẹp, sống mũi gồ ghề (đặc trưng Carcharodontosaurid)
    const snoutW = skullW - 8;
    px(ctx, headX + 8, headY + 3, snoutW, 6, hideTones.base);
    px(ctx, headX + 8, headY + 2, snoutW - 2, 2, hideTones.rimHighlight);
    px(ctx, headX + 9, headY + 3, snoutW - 4, 2, stripeTones.base); // Dải vằn sống mũi
    // Chóp mõm vát gọn & lỗ mũi
    px(ctx, headX + 8 + snoutW - 2, headY + 4, 2, 5, hideTones.midShadow);
    px(ctx, headX + 8 + snoutW - 3, headY + 4, 2, 1, hideTones.deep);

    // Khoang miệng đỏ thẫm & răng nanh lưỡi cưa sắc lẹm
    const mouthY = headY + 9;
    if (jawOpen > 0) {
      px(ctx, headX + 7, mouthY, snoutW, jawOpen + 2, '#6e1620');
      px(ctx, headX + 8, mouthY + 2, snoutW - 4, 2, '#b82c3a'); // Lưỡi đỏ
      // Răng hàm trên (lưỡi cưa sắc nhọn)
      for (let tx = headX + 9; tx <= headX + 8 + snoutW - 3; tx += 3) {
        px(ctx, tx, mouthY, 2, 2, '#fff9eb');
        px(ctx, tx, mouthY + 2, 1, 1, '#e6d8be');
      }
      // Răng hàm dưới
      for (let tx = headX + 10; tx <= headX + 8 + snoutW - 4; tx += 3) {
        px(ctx, tx, mouthY + jawOpen, 2, 2, '#fff9eb');
      }
    } else {
      // Miệng ngậm nhưng vẫn lộ dãy nanh trắng sắc nhọn đan xen
      px(ctx, headX + 8, mouthY, snoutW - 1, 1, hideTones.deep);
      for (let tx = headX + 10; tx <= headX + 8 + snoutW - 3; tx += 4) {
        px(ctx, tx, mouthY, 1, 2, '#fff9eb');
      }
    }

    // Hàm dưới dày góc cạnh (cằm vuông Giga đặc trưng)
    const lowerJawY = mouthY + (jawOpen > 0 ? jawOpen + 1 : 1);
    px(ctx, headX + 2, lowerJawY, skullW - 4, 4, hideTones.midShadow);
    px(ctx, headX + 4, lowerJawY + 3, skullW - 6, 1, bellyColor);
    // Cằm vuông nhô đặc trưng của Giganotosaurus
    px(ctx, headX + skullW - 5, lowerJawY + 1, 3, 4, hideTones.base);
    px(ctx, headX + skullW - 4, lowerJawY + 4, 2, 1, bellyColor);

    // Đôi mắt săn mồi hoặc mắt long lanh con non
    const eyeX = headX + 5;
    const eyeY = headY + 4;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#170d0d');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, '#ffd9cc');
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#f09595'); // Má hồng
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#170d0d');
      px(ctx, eyeX + 1, eyeY, 2, 2, elemGlow || (str > 0 ? '#ff3b1f' : '#ffae2b'));
      px(ctx, eyeX + 1, eyeY, 1, 1, '#fff9d6');
    }

    // Hiệu ứng vệt cắn xuất huyết khi tấn công (0% shadowBlur)
    if (str > 0) {
      const fxMain = elemGlow || '#ff4a2b';
      const fxBright = '#fff2d6';
      const fxX = Math.min(CELL_W - 6, headX + skullW - 2);
      px(ctx, fxX, Math.max(2, headY + 4), 4, 1, fxBright);
      px(ctx, fxX + 1, Math.max(3, headY + 6), 4, 2, fxMain);
      px(ctx, fxX, Math.min(CELL_H - 4, lowerJawY + 3), 4, 1, fxMain);
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — ĐẦU & CỔ DÀI ĐÈ LÊN TRƯỚC MŨI YÊN)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { hideTones, stripeTones, spineTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 48
    const FOOT_Y = CELL_H - 2;           // 64

    if (isSleep) {
      // Thân nằm sấp, đuôi vòng nhẹ phía sau, đầu Giga gối trước ngực chạm đất
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 12, 18, 10, hideTones, bellyColor, false);
      px(ctx, cx - 18, FOOT_Y - 5, 10, 6, hideTones.midShadow);
      px(ctx, cx + 8, FOOT_Y - 5, 10, 6, hideTones.midShadow);
      // Đầu nằm chính diện sát đất
      px(ctx, cx - 8, FOOT_Y - 13, 16, 12, hideTones.base);
      px(ctx, cx - 6, FOOT_Y - 14, 12, 2, spineTones.base);
      px(ctx, cx - 6, FOOT_Y - 3, 12, 3, bellyColor);
      px(ctx, cx - 5, FOOT_Y - 9, 3, 1, pal.outline || '#140c0c');
      px(ctx, cx + 2, FOOT_Y - 9, 3, 1, pal.outline || '#140c0c');
      return;
    }

    const bodyY = (isBaby ? 35 : 32) + breathY;
    const leftLift = walkPhase > 0 ? 3 : 0;
    const rightLift = walkPhase < 0 ? 3 : 0;

    // 1. Đuôi lấp ló vung phía sau
    const tailSwing = str > 0 ? 12 : (walkPhase * 5);
    drawTaperedLimbBand(ctx, cx, bodyY - 6, 4, clamp(cx + tailSwing, 12, CELL_W - 13), bodyY - 14, 2, hideTones, null, true, stripeTones.base, 4);

    // 2. Cặp đùi & chân sau khổng lồ hai bên chạm sát FOOT_Y = 64
    const legSpread = isBaby ? 12 : 15;
    // Đùi trái & phải
    drawVolumetricEllipse(ctx, cx - legSpread, bodyY + 6, isBaby ? 6 : 8, isBaby ? 8 : 10, hideTones, null, false);
    drawVolumetricEllipse(ctx, cx + legSpread, bodyY + 6, isBaby ? 6 : 8, isBaby ? 8 : 10, hideTones, null, false);
    // Ống chân & bàn chân 3 vuốt
    const drawFrontFoot = (fx, fy) => {
      px(ctx, fx - 4, bodyY + 11, 8, fy - (bodyY + 11) - 1, hideTones.base);
      px(ctx, fx - 4, bodyY + 11, 2, fy - (bodyY + 11) - 1, hideTones.midShadow);
      px(ctx, fx - 5, fy - 2, 10, 3, hideTones.midShadow);
      px(ctx, fx - 4, fy - 2, 8, 1, hideTones.rimHighlight);
      px(ctx, fx - 5, fy, 2, 1, clawColor);
      px(ctx, fx - 1, fy, 2, 1, clawColor);
      px(ctx, fx + 3, fy, 2, 1, clawColor);
    };
    drawFrontFoot(cx - legSpread, FOOT_Y - leftLift);
    drawFrontFoot(cx + legSpread, FOOT_Y - rightLift);

    // 3. Thân & lồng ngực vạm vỡ chính diện
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 13 : 16, isBaby ? 12 : 14, hideTones, bellyColor, false);
    // Mảng ngực bụng sáng (countershading)
    px(ctx, cx - 7, bodyY + 2, 14, 10, bellyColor);
    px(ctx, cx - 5, bodyY + 11, 10, 3, shadeHex(bellyColor, 0.85));
    // Vằn vai
    px(ctx, cx - 13, bodyY - 7, 5, 3, stripeTones.base);
    px(ctx, cx + 8, bodyY - 7, 5, 3, stripeTones.base);

    // Hai tay trước 3 vuốt ép trước ngực
    const armY = bodyY + 3 + (str > 0 ? 2 : 0);
    px(ctx, cx - 11, armY, 4, 7, hideTones.base);
    px(ctx, cx + 7, armY, 4, 7, hideTones.base);
    px(ctx, cx - 11, armY + 7, 5, 2, clawColor);
    px(ctx, cx + 6, armY + 7, 5, 2, clawColor);

    // 4. Cổ dựng cao & đầu Giga hẹp-cao đầy uy lực chính diện
    const headY = Math.max(4, (isBaby ? 14 : 10) + breathY + (str > 0 ? 4 : 0));
    const headW = isBaby ? 14 : 16;
    const jawOpen = str > 0 ? 6 : 0;

    // Cổ cơ bắp
    px(ctx, cx - 6, headY + 10, 12, 12, hideTones.base);
    px(ctx, cx - 4, headY + 12, 8, 9, bellyColor);

    // Gờ mày xương sừng hai bên đỉnh đầu (đực ♂ nhọn cao hơn)
    const crestH = isBaby ? 2 : (isMale ? 4 : 3);
    const crestY = Math.max(1, headY - crestH + 2);
    px(ctx, cx - 7, crestY, 4, crestH, spineTones.base);
    px(ctx, cx + 3, crestY, 4, crestH, spineTones.base);
    px(ctx, cx - 6, crestY, 2, 1, elemGlow || spineTones.rimHighlight);
    px(ctx, cx + 4, crestY, 2, 1, elemGlow || spineTones.rimHighlight);

    // Khối sọ & sống mõm hẹp sắc của Giga
    px(ctx, cx - Math.floor(headW * 0.5), headY + 2, headW, 11, hideTones.base);
    px(ctx, cx - 5, headY + 1, 10, 2, hideTones.rimHighlight);
    px(ctx, cx - 3, headY + 3, 6, 8, stripeTones.base); // Dải vằn sống mũi
    // Lỗ mũi hai bên chóp mõm
    px(ctx, cx - 4, headY + 10, 2, 1, hideTones.deep);
    px(ctx, cx + 2, headY + 10, 2, 1, hideTones.deep);

    // Mắt
    const eyeY = headY + 5;
    if (isBaby) {
      px(ctx, cx - 6, eyeY, 3, 3, '#170d0d');
      px(ctx, cx - 6, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 4, eyeY + 2, 1, 1, '#ffd9cc');
      px(ctx, cx + 3, eyeY, 3, 3, '#170d0d');
      px(ctx, cx + 3, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 5, eyeY + 2, 1, 1, '#ffd9cc');
      px(ctx, cx - 7, eyeY + 3, 2, 1, '#f09595');
      px(ctx, cx + 5, eyeY + 3, 2, 1, '#f09595');
    } else {
      const iris = elemGlow || (str > 0 ? '#ff3b1f' : '#ffae2b');
      px(ctx, cx - 7, eyeY, 3, 2, '#170d0d');
      px(ctx, cx - 6, eyeY, 2, 2, iris);
      px(ctx, cx - 6, eyeY, 1, 1, '#fff9d6');
      px(ctx, cx + 4, eyeY, 3, 2, '#170d0d');
      px(ctx, cx + 4, eyeY, 2, 2, iris);
      px(ctx, cx + 5, eyeY, 1, 1, '#fff9d6');
    }

    // Miệng & răng lưỡi cưa
    const mouthY = headY + 13;
    if (jawOpen > 0) {
      px(ctx, cx - 6, mouthY, 12, jawOpen + 1, '#6e1620');
      px(ctx, cx - 3, mouthY + 2, 6, 3, '#b82c3a');
      // Răng nanh trên & dưới
      for (let tx = cx - 5; tx <= cx + 4; tx += 3) {
        px(ctx, tx, mouthY, 2, 2, '#fff9eb');
        px(ctx, tx, mouthY + jawOpen - 1, 2, 2, '#fff9eb');
      }
      px(ctx, cx - 6, mouthY + jawOpen + 1, 12, 3, hideTones.midShadow);
      px(ctx, cx - 4, mouthY + jawOpen + 3, 8, 1, bellyColor);
    } else {
      px(ctx, cx - 6, mouthY, 12, 1, hideTones.deep);
      px(ctx, cx - 5, mouthY, 1, 2, '#fff9eb');
      px(ctx, cx - 1, mouthY, 2, 2, '#fff9eb');
      px(ctx, cx + 4, mouthY, 1, 2, '#fff9eb');
      px(ctx, cx - 5, mouthY + 1, 10, 3, hideTones.midShadow);
      px(ctx, cx - 4, mouthY + 3, 8, 1, bellyColor);
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN NẰM GIỮA LƯNG, ĐUÔI VẪY PHÍA SAU)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { hideTones, stripeTones, spineTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 48
    const FOOT_Y = CELL_H - 2;           // 64

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 12, 18, 10, hideTones, bellyColor, false);
      px(ctx, cx - 18, FOOT_Y - 5, 10, 6, hideTones.midShadow);
      px(ctx, cx + 8, FOOT_Y - 5, 10, 6, hideTones.midShadow);
      drawTaperedLimbBand(ctx, cx, FOOT_Y - 8, 6, cx + 14, FOOT_Y - 2, 2, hideTones, bellyColor, false, stripeTones.base, 4);
      return;
    }

    const bodyY = (isBaby ? 35 : 32) + breathY;
    const leftLift = walkPhase < 0 ? 3 : 0;
    const rightLift = walkPhase > 0 ? 3 : 0;

    // 1. Gáy & đỉnh đầu (mào mày nhô nhẹ phía trên)
    const headTopY = Math.max(4, (isBaby ? 13 : 9) + breathY + (str > 0 ? 2 : 0));
    px(ctx, cx - 7, headTopY + 2, 14, 11, hideTones.base);
    px(ctx, cx - 6, headTopY + 1, 12, 2, hideTones.rimHighlight);
    const crestH = isBaby ? 2 : (isMale ? 4 : 3);
    const crestY = Math.max(1, headTopY - crestH + 2);
    px(ctx, cx - 6, crestY, 3, crestH, spineTones.base);
    px(ctx, cx + 3, crestY, 3, crestH, spineTones.base);

    // 2. Thân lưng rộng & cặp đùi khổng lồ hai bên
    const legSpread = isBaby ? 12 : 15;
    drawVolumetricEllipse(ctx, cx - legSpread, bodyY + 6, isBaby ? 6 : 8, isBaby ? 8 : 10, hideTones, null, false);
    drawVolumetricEllipse(ctx, cx + legSpread, bodyY + 6, isBaby ? 6 : 8, isBaby ? 8 : 10, hideTones, null, false);

    const drawBackFoot = (fx, fy) => {
      px(ctx, fx - 4, bodyY + 11, 8, fy - (bodyY + 11) - 1, hideTones.base);
      px(ctx, fx - 5, fy - 2, 10, 3, hideTones.midShadow);
      px(ctx, fx - 4, fy - 2, 8, 1, hideTones.rimHighlight);
      px(ctx, fx - 4, fy, 2, 1, clawColor);
      px(ctx, fx + 2, fy, 2, 1, clawColor);
    };
    drawBackFoot(cx - legSpread, FOOT_Y - leftLift);
    drawBackFoot(cx + legSpread, FOOT_Y - rightLift);

    // Lưng chính (rộng vừa vặn đặt yên cưỡi giữa lưng, không chạm cổ/đầu)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 13 : 16, isBaby ? 12 : 14, hideTones, null, false);
    // Vằn hổ đối xứng hai bên lưng
    for (let r = 0; r < 4; r++) {
      const ry = bodyY - 9 + r * 5;
      px(ctx, cx - 11, ry, 6, 2, stripeTones.base);
      px(ctx, cx + 5, ry, 6, 2, stripeTones.base);
    }

    // Sống gai xương chạy dọc chính giữa từ gáy -> hết lưng
    for (let gy = headTopY + 4; gy <= bodyY + 10; gy += 4) {
      px(ctx, cx - 1, gy, 3, 3, spineTones.base);
      px(ctx, cx, gy, 1, 1, elemGlow || spineTones.rimHighlight);
    }

    // 3. Đuôi cơ bắp vẫy mạnh phía sau (quất ngang khi attack)
    const swing = str > 0 ? 15 : (walkPhase * 6);
    const tailMidX = clamp(cx + Math.round(swing * 0.55), 14, CELL_W - 15);
    const tailTipX = clamp(cx + swing, 10, CELL_W - 11);
    const tailBaseY = bodyY + 9;
    const tailTipY = Math.min(FOOT_Y - 2, tailBaseY + (isBaby ? 12 : 17));

    drawTaperedLimbBand(ctx, cx, tailBaseY, isBaby ? 5 : 6, tailMidX, tailBaseY + 8, isBaby ? 3 : 4, hideTones, null, false, stripeTones.base, 3);
    drawTaperedLimbBand(ctx, tailMidX, tailBaseY + 8, isBaby ? 3 : 4, tailTipX, tailTipY, 1, hideTones, null, false, stripeTones.base, 4);

    if (str > 0) {
      const fxCol = elemGlow || '#ff5e3a';
      px(ctx, clamp(tailTipX - 10, 2, CELL_W - 10), tailTipY - 4, 8, 1, fxCol);
      px(ctx, clamp(tailTipX - 12, 2, CELL_W - 10), tailTipY - 1, 9, 1, '#fff2d6');
    }
  }

  // ============================================================================
  // 4. BẢNG MÀU ĐỘC BẢN GIGANOTOSAURUS & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#5c2626';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#ff5e3a';
    const isFemale = pal && pal.gender === 'F';

    // Da đỏ thẫm núi lửa (đực đậm sắc huyết hơn, cái hơi ngả nâu đồng thanh thoát)
    const hideBase = isFemale ? mixHex(baseHex, '#733b32', 0.22) : baseHex;
    const hideTones = makeToneSet(hideBase, mixHex(hideBase, '#d48678', 0.36), shadeHex(hideBase, 0.48));

    // Vằn hổ dung nham rực lửa (#ff5e3a)
    const stripeTones = makeToneSet(accentHex, mixHex(accentHex, '#fff0b8', 0.42), shadeHex(accentHex, 0.56));

    // Gai xương sống lưng & mào mày: đá núi lửa đen-đỏ có đỉnh sáng rực
    const spineBase = mixHex(shadeHex(baseHex, 0.62), '#2b1818', 0.45);
    const spineTones = makeToneSet(spineBase, mixHex(accentHex, '#ffd6b0', 0.38), '#170b0b');

    // Bụng countershading sáng ấm màu tro xương
    const bellyColor = (pal && pal.belly) || '#c9b3a3';
    const farBellyColor = shadeHex(bellyColor, 0.79);
    const clawColor = '#ebe0cc';
    const elemGlow = getElementGlow(pal && pal.elemId);

    return { hideTones, stripeTones, spineTones, bellyColor, farBellyColor, clawColor, elemGlow };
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
    id: 'giganotosaurus',
    name: 'Giganotosaurus',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 2,
    isFly: false,
    isAquatic: false,
    touchRadius: 62,
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.36,

    headAnchor: {
      right: pxToAnchor(78, 17),
      left:  pxToAnchor(CELL_W - 78, 17),
      down:  pxToAnchor(48, 17),
      up:    pxToAnchor(48, 13)
    },
    spineAnchor: {
      right: pxToAnchor(47, 21),
      left:  pxToAnchor(CELL_W - 47, 21),
      down:  pxToAnchor(48, 21),
      up:    pxToAnchor(48, 30)
    },
    saddleAnchor: {
      right: pxToAnchor(47, 21),
      left:  pxToAnchor(CELL_W - 47, 21),
      down:  pxToAnchor(48, 21),
      up:    pxToAnchor(48, 30)
    },
    mouthAnchor: {
      right: pxToAnchor(91, 22),
      left:  pxToAnchor(CELL_W - 91, 22),
      down:  pxToAnchor(48, 25),
      up:    pxToAnchor(48, 10)
    },
    muzzleAnchor: {
      right: pxToAnchor(91, 22),
      left:  pxToAnchor(CELL_W - 91, 22),
      down:  pxToAnchor(48, 25),
      up:    pxToAnchor(48, 10)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
