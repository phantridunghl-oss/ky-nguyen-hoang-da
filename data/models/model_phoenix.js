// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #58: PHOENIX
// File: data/models/model_phoenix.js
// Tham chiếu giải phẫu ARK Scorched Earth / Thần Điểu Phượng Hoàng Lửa
// - Khung chữ nhật thanh thoát: 80x62 (display 120x93, ~1.88x Hero 48px)
// - Đôi cánh hỏa diễm 3 khớp cong vút xếp 3 tầng lông lửa tách ngọn (0% khối hộp)
// - 3 dải lông đuôi phượng hoàng uốn lượn rực rỡ đính vân mắt phượng vàng kim (#ffea61)
// - Mào vương miện lửa 3 nhánh + cổ S thanh thoát + mỏ vàng sắc (#e8431a / #ffea61) 4 sắc độ
// - Góc ngang cánh/chân xa tối hơn 21% lệch pha 5px; hỗ trợ đực/cái/isBaby/nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 80;
  const CELL_H = 62;
  const DISPLAY_W = 120;
  const DISPLAY_H = 93;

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
    if (!hex || typeof hex !== 'string') return { r: 232, g: 67, b: 26 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 232, g: 67, b: 26 };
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

  // Tạo bộ 4 sắc độ chuẩn + phiên bản chi/cánh xa tối hơn 21%
  function makeToneSet(baseHex, rimHint, deepHint) {
    const base = baseHex || '#e8431a';
    const rimHighlight = rimHint || mixHex(base, '#fff7c2', 0.42);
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

  function getElementGlow(elemId) {
    if (!elemId || elemId === 'fire') return '#fff4a8';
    if (elemId === 'ice') return '#7ae8ff';
    if (elemId === 'lightning') return '#fff366';
    if (elemId === 'poison') return '#8cff5c';
    return '#fff4a8';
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
        px(ctx, x0 + 2, y, Math.max(2, Math.round(w * 0.50)), 1, cRim);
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

  // ---- VẼ 3 DẢI LÔNG ĐUÔI LỬA PHƯỢNG HOÀNG UỐN LƯỢN + VÂN MẮT PHƯỢNG ----
  function drawFlameTailRibbon(ctx, x0, y0, x1, y1, waveAmp, crimsonTones, goldTones, hotGlow, isMale) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const fx = clamp(Math.round(x0 + (x1 - x0) * t), 2, CELL_W - 3);
      const wave = Math.round(Math.sin(t * Math.PI * 1.6) * waveAmp);
      const fy = clamp(Math.round(y0 + (y1 - y0) * t + wave), 3, CELL_H - 4);
      const thick = t < 0.35 ? 3 : (t < 0.78 ? 2 : 1);
      const col = t > 0.76 ? hotGlow : (t > 0.45 ? goldTones.base : crimsonTones.base);
      px(ctx, fx, fy, 2, thick, col);
      if (t <= 0.55 && thick >= 2) {
        px(ctx, fx, fy, 2, 1, goldTones.rimHighlight);
      }
    }
    // Vân mắt phượng (solar ocellus) ở chóp dải đuôi
    const ex = clamp(x1, 3, CELL_W - 5);
    const ey = clamp(y1, 3, CELL_H - 5);
    px(ctx, ex - 1, ey - 1, isMale ? 4 : 3, 3, goldTones.base);
    px(ctx, ex, ey, isMale ? 2 : 1, 1, hotGlow);
  }

  // ---- VẼ CÁNH PHƯỢNG HOÀNG 3 KHỚP CONG VÚT XẾP 3 TẦNG LÔNG LỬA (GÓC NGANG) ----
  function drawPhoenixWingSide(ctx, rootX, rootY, wingMode, crimsonTones, goldTones, hotGlow, isBaby, isFar) {
    const cRim = isFar ? crimsonTones.farRim : crimsonTones.rimHighlight;
    const cBase = isFar ? crimsonTones.farBase : crimsonTones.base;
    const cMid = isFar ? crimsonTones.farMidShadow : crimsonTones.midShadow;
    const cDeep = isFar ? crimsonTones.farDeep : crimsonTones.deep;
    const gBase = isFar ? goldTones.farBase : goldTones.base;
    const gRim = isFar ? goldTones.farRim : hotGlow;

    const sc = isBaby ? 0.68 : 1.0;
    let j1x, j1y, j2x, j2y, tipX, tipY;

    if (wingMode === 'up') {
      j1x = rootX - Math.round(8 * sc);  j1y = rootY - Math.round(12 * sc);
      j2x = rootX - Math.round(19 * sc); j2y = rootY - Math.round(20 * sc);
      tipX = rootX - Math.round(31 * sc); tipY = rootY - Math.round(23 * sc);
    } else if (wingMode === 'down') {
      j1x = rootX - Math.round(9 * sc);  j1y = rootY + Math.round(3 * sc);
      j2x = rootX - Math.round(19 * sc); j2y = rootY + Math.round(8 * sc);
      tipX = rootX - Math.round(29 * sc); tipY = rootY + Math.round(11 * sc);
    } else if (wingMode === 'flare') {
      // Quạt cánh hỏa diễm khi tấn công
      j1x = rootX - Math.round(9 * sc);  j1y = rootY - Math.round(10 * sc);
      j2x = rootX - Math.round(21 * sc); j2y = rootY - Math.round(17 * sc);
      tipX = rootX - Math.round(33 * sc); tipY = rootY - Math.round(16 * sc);
    } else if (wingMode === 'folded') {
      j1x = rootX - Math.round(7 * sc);  j1y = rootY - Math.round(3 * sc);
      j2x = rootX - Math.round(16 * sc); j2y = rootY - Math.round(1 * sc);
      tipX = rootX - Math.round(23 * sc); tipY = rootY + Math.round(3 * sc);
    } else {
      // Idle vương giả: cánh uốn cong bồng bềnh lửa
      j1x = rootX - Math.round(8 * sc);  j1y = rootY - Math.round(8 * sc);
      j2x = rootX - Math.round(19 * sc); j2y = rootY - Math.round(14 * sc);
      tipX = rootX - Math.round(31 * sc); tipY = rootY - Math.round(11 * sc);
    }

    j1x = clamp(j1x, 5, CELL_W - 4);   j1y = clamp(j1y, 4, CELL_H - 8);
    j2x = clamp(j2x, 4, CELL_W - 4);   j2y = clamp(j2y, 3, CELL_H - 8);
    tipX = clamp(tipX, 3, CELL_W - 4); tipY = clamp(tipY, 2, CELL_H - 8);

    // 1. Tầng lông sơ cấp hỏa diễm tách ngọn (chuyển đỏ -> cam -> vàng -> trắng lửa)
    const primCount = isBaby ? 4 : 6;
    for (let i = 0; i < primCount; i++) {
      const t = i / Math.max(1, primCount - 1);
      const sx = Math.round(j2x + (tipX - j2x) * t);
      const sy = Math.round(j2y + (tipY - j2y) * t);
      const drop = Math.round((9 - i * 0.9) * sc);
      const back = Math.round((4 + i * 1.1) * sc);
      const ex = clamp(sx - back, 2, CELL_W - 3);
      const ey = clamp(sy + drop, 2, CELL_H - 5);

      const steps = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1);
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const fx = Math.round(sx + (ex - sx) * f);
        const fy = Math.round(sy + (ey - sy) * f);
        const col = f > 0.80 ? gRim : (f > 0.50 ? gBase : cBase);
        px(ctx, fx, fy, 2, 2, col);
      }
    }

    // 2. Tầng lông thứ cấp xếp mái ngói rực cháy giữa vai & cổ tay
    const secCount = isBaby ? 4 : 6;
    for (let i = 0; i < secCount; i++) {
      const t = i / Math.max(1, secCount - 1);
      const sx = Math.round(rootX + (j2x - rootX) * t);
      const sy = Math.round(rootY + (j2y - rootY) * t);
      const len = Math.round((10 - i * 0.5) * sc);
      px(ctx, clamp(sx - 2, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 3, len, i % 2 === 0 ? cBase : cMid);
      px(ctx, clamp(sx - 2, 2, CELL_W - 4), clamp(sy + len - 2, 2, CELL_H - 5), 3, 2, gBase);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 2, 3, cRim);
    }

    // 3. Xương bờ cánh cong 3 khớp rực sáng
    drawTaperedBand(ctx, rootX, rootY, isBaby ? 2 : 3, j1x, j1y, isBaby ? 2 : 3, crimsonTones, isFar);
    drawTaperedBand(ctx, j1x, j1y, isBaby ? 2 : 3, j2x, j2y, 2, crimsonTones, isFar);
    drawTaperedBand(ctx, j2x, j2y, 2, tipX, tipY, 1, goldTones, isFar);
    px(ctx, j2x, Math.max(2, j2y - 2), 3, 2, gRim);

    // Tia tàn lửa pixel rơi nhẹ quanh mép cánh (0% shadowBlur)
    if (!isFar && wingMode !== 'folded') {
      px(ctx, clamp(tipX - 1, 2, CELL_W - 3), clamp(tipY + 3, 2, CELL_H - 4), 1, 1, gRim);
      px(ctx, clamp(j2x - 2, 2, CELL_W - 3), clamp(j2y - 3, 2, CELL_H - 4), 1, 1, gBase);
    }
  }

  // ---- VẼ CÁNH PHƯỢNG HOÀNG 3 KHỚP ĐỐI XỨNG (GÓC TRƯỚC / SAU) ----
  function drawPhoenixWingSpread(ctx, rootX, rootY, sideSign, wingMode, crimsonTones, goldTones, hotGlow, isBaby) {
    const cRim = crimsonTones.rimHighlight;
    const cBase = crimsonTones.base;
    const cMid = crimsonTones.midShadow;
    const gBase = goldTones.base;
    const gRim = hotGlow;

    const sc = isBaby ? 0.68 : 1.0;
    let j1x, j1y, j2x, j2y, tipX, tipY;

    if (wingMode === 'up') {
      j1x = rootX + sideSign * Math.round(11 * sc); j1y = rootY - Math.round(11 * sc);
      j2x = rootX + sideSign * Math.round(23 * sc); j2y = rootY - Math.round(17 * sc);
      tipX = rootX + sideSign * Math.round(34 * sc); tipY = rootY - Math.round(13 * sc);
    } else if (wingMode === 'down') {
      j1x = rootX + sideSign * Math.round(12 * sc); j1y = rootY + Math.round(2 * sc);
      j2x = rootX + sideSign * Math.round(24 * sc); j2y = rootY + Math.round(8 * sc);
      tipX = rootX + sideSign * Math.round(34 * sc); tipY = rootY + Math.round(13 * sc);
    } else if (wingMode === 'flare') {
      j1x = rootX + sideSign * Math.round(11 * sc); j1y = rootY - Math.round(12 * sc);
      j2x = rootX + sideSign * Math.round(25 * sc); j2y = rootY - Math.round(19 * sc);
      tipX = rootX + sideSign * Math.round(35 * sc); tipY = rootY - Math.round(7 * sc);
    } else if (wingMode === 'folded') {
      j1x = rootX + sideSign * Math.round(8 * sc);  j1y = rootY - Math.round(3 * sc);
      j2x = rootX + sideSign * Math.round(13 * sc); j2y = rootY + Math.round(3 * sc);
      tipX = rootX + sideSign * Math.round(15 * sc); tipY = rootY + Math.round(10 * sc);
    } else {
      j1x = rootX + sideSign * Math.round(11 * sc); j1y = rootY - Math.round(6 * sc);
      j2x = rootX + sideSign * Math.round(23 * sc); j2y = rootY - Math.round(11 * sc);
      tipX = rootX + sideSign * Math.round(34 * sc); tipY = rootY - Math.round(4 * sc);
    }

    j1x = clamp(j1x, 4, CELL_W - 5);   j1y = clamp(j1y, 4, CELL_H - 8);
    j2x = clamp(j2x, 3, CELL_W - 4);   j2y = clamp(j2y, 3, CELL_H - 8);
    tipX = clamp(tipX, 2, CELL_W - 3); tipY = clamp(tipY, 3, CELL_H - 8);

    // 1. Lông sơ cấp lửa tách ngọn
    const primCount = isBaby ? 4 : 6;
    for (let i = 0; i < primCount; i++) {
      const t = i / Math.max(1, primCount - 1);
      const sx = Math.round(j2x + (tipX - j2x) * t);
      const sy = Math.round(j2y + (tipY - j2y) * t);
      const drop = Math.round((10 - i * 1.1) * sc);
      const outX = Math.round(sideSign * (2 + i * 0.7) * sc);
      const ex = clamp(sx + outX, 2, CELL_W - 3);
      const ey = clamp(sy + drop, 3, CELL_H - 5);

      const steps = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1);
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const fx = Math.round(sx + (ex - sx) * f);
        const fy = Math.round(sy + (ey - sy) * f);
        px(ctx, fx, fy, 2, 2, f > 0.78 ? gRim : (f > 0.48 ? gBase : cBase));
      }
    }

    // 2. Lông thứ cấp xếp lớp
    const secCount = isBaby ? 4 : 6;
    for (let i = 0; i < secCount; i++) {
      const t = i / Math.max(1, secCount - 1);
      const sx = Math.round(rootX + (j2x - rootX) * t);
      const sy = Math.round(rootY + (j2y - rootY) * t);
      const len = Math.round((10 - i * 0.4) * sc);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 3, len, i % 2 === 0 ? cBase : cMid);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy + len - 2, 2, CELL_H - 5), 3, 2, gBase);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 2, 3, cRim);
    }

    // 3. Xương bờ cánh 3 khớp
    drawTaperedBand(ctx, rootX, rootY, 2, j1x, j1y, 2, crimsonTones, false);
    drawTaperedBand(ctx, j1x, j1y, 2, j2x, j2y, 2, crimsonTones, false);
    drawTaperedBand(ctx, j2x, j2y, 2, tipX, tipY, 1, goldTones, false);
    px(ctx, clamp(j2x - 1, 2, CELL_W - 4), Math.max(2, j2y - 2), 3, 2, gRim);
  }

  // ---- VẼ CHÂN THẦN ĐIỂU (ĐÙI LÔNG ĐỎ + ỐNG CHÂN VẢY VÀNG + 3 VUỐT CHẠM ĐẤT 0PX) ----
  function drawPhoenixLeg(ctx, hipX, hipY, footX, footY, crimsonTones, goldTones, clawColor, isFar) {
    const cThigh = isFar ? crimsonTones.farMidShadow : crimsonTones.midShadow;
    const cLeg = isFar ? goldTones.farBase : goldTones.base;
    const cLegRim = isFar ? goldTones.farRim : goldTones.rimHighlight;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;

    // Đùi lông đỏ gọn gàng
    px(ctx, hipX - 2, hipY, 6, 6, cThigh);
    px(ctx, hipX - 1, hipY + 5, 4, 2, isFar ? goldTones.farMidShadow : goldTones.midShadow);
    // Ống chân chim thanh mảnh
    const legTop = hipY + 6;
    const legH = Math.max(4, footY - legTop);
    px(ctx, footX - 1, legTop, 3, legH, cLeg);
    px(ctx, footX - 1, legTop, 1, legH - 1, cLegRim);
    // 3 ngón vuốt sắc chạm đúng footY (FOOT_Y = CELL_H - 2)
    px(ctx, footX - 4, footY - 1, 8, 2, cLeg);
    px(ctx, footX - 5, footY, 2, 1, cClaw);
    px(ctx, footX + 2, footY - 1, 3, 2, cClaw);
    px(ctx, footX + 4, footY, 2, 1, isFar ? cClaw : '#fff8e0');
    px(ctx, footX, footY, 2, 1, cClaw);
  }

  function getPoseMotion(pose) {
    let walkPhase = 0;
    let breathY = 0;
    let str = 0;
    let isSleep = false;
    let wingMode = 'idle';

    if (pose === 'idle_a') { breathY = 0; wingMode = 'idle'; }
    else if (pose === 'idle_b') { breathY = 1; wingMode = 'idle'; }
    else if (pose === 'walk_a') { walkPhase = 1; breathY = -1; wingMode = 'up'; }
    else if (pose === 'walk_b') { walkPhase = -1; breathY = 0; wingMode = 'down'; }
    else if (pose === 'attack') { str = 1; breathY = 1; wingMode = 'flare'; }
    else if (pose === 'sleep') { isSleep = true; breathY = 0; wingMode = 'folded'; }

    return { walkPhase, breathY, str, isSleep, wingMode };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { crimsonTones, goldTones, chestColor, clawColor, hotGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 60 -> outline ở 61 -> footGap = 0

    // ---- TƯ THẾ NGỦ (SLEEP — CUỘN CÁNH LỬA ẤM, ĐUÔI PHƯỢNG TRẢI SÁT ĐẤT) ----
    if (isSleep) {
      const baseY = FOOT_Y - 7;
      // 2 dải đuôi lửa uốn mềm sát mặt đất
      drawFlameTailRibbon(ctx, 27, baseY + 2, 6, FOOT_Y - 2, 2, crimsonTones, goldTones, hotGlow, isMale);
      drawFlameTailRibbon(ctx, 29, baseY + 4, 11, FOOT_Y - 1, 1, crimsonTones, goldTones, hotGlow, isMale);

      // Thân thần điểu nằm gọn chạm đất FOOT_Y = 60
      drawVolumetricEllipse(ctx, 43, baseY, 14, 8, crimsonTones, chestColor, false);
      px(ctx, 37, FOOT_Y - 2, 12, 3, goldTones.midShadow);
      px(ctx, 47, FOOT_Y - 1, 3, 2, clawColor);

      // Cánh xếp gọn ôm lưng
      drawPhoenixWingSide(ctx, 48, baseY - 3, 'folded', crimsonTones, goldTones, hotGlow, isBaby, false);

      // Đầu phượng hoàng gối thấp, mào lửa rủ nhẹ, mắt nhắm
      px(ctx, 54, baseY - 5, 10, 8, crimsonTones.base);
      px(ctx, 55, baseY - 6, 8, 2, goldTones.base);
      px(ctx, 51, baseY - 7, 5, 2, hotGlow); // Mào lửa
      px(ctx, 63, baseY - 2, 5, 3, goldTones.base);
      px(ctx, 58, baseY - 2, 3, 1, pal.outline || '#240b06'); // Mắt nhắm
      return;
    }

    // ---- TƯ THẾ ĐỨNG / BAY / QUẠT CÁNH HỎA DIỄM ----
    const bodyY = (isBaby ? 39 : 36) + breathY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. CÁNH PHÍA XA (FAR WING — tối hơn 21%, lệch +5px sang phải & cao hơn 2px)
    drawPhoenixWingSide(ctx, 49 + lungeX, bodyY - 6, wingMode, crimsonTones, goldTones, hotGlow, isBaby, true);

    // 2. CHÂN PHÍA XA (FAR LEG — tối hơn 21%, lệch 5px)
    const stride = walkPhase * 4;
    const nearLegX = 41 + lungeX;
    const farLegX = nearLegX + 5;
    const farLift = walkPhase > 0 ? 3 : 0;
    const nearLift = walkPhase < 0 ? 3 : 0;
    const atkLift = str > 0 ? 3 : 0;

    drawPhoenixLeg(ctx, farLegX, bodyY + 5, clamp(farLegX + stride, 36, 56), FOOT_Y - farLift - atkLift, crimsonTones, goldTones, clawColor, true);

    // 3. 3 DẢI LÔNG ĐUÔI LỬA PHƯỢNG HOÀNG RỰC RỠ (Bên trái: x ~ 4..32)
    const tailRootX = 32 + lungeX;
    const tailRootY = bodyY + 1;
    const waveShift = walkPhase * 3 + (str > 0 ? -4 : 0);
    // Dải trên dài uốn cao
    drawFlameTailRibbon(ctx, tailRootX, tailRootY - 2, isBaby ? 13 : 5, clamp(bodyY - 12 + waveShift, 6, 40), 3, crimsonTones, goldTones, hotGlow, isMale);
    // Dải giữa rực rỡ nhất
    drawFlameTailRibbon(ctx, tailRootX, tailRootY + 1, isBaby ? 11 : 4, clamp(bodyY + 2 + waveShift, 12, 48), 2, crimsonTones, goldTones, hotGlow, isMale);
    // Dải dưới mềm mại
    if (!isBaby || isMale) {
      drawFlameTailRibbon(ctx, tailRootX + 1, tailRootY + 3, isBaby ? 16 : 9, clamp(bodyY + 12 + waveShift, 18, FOOT_Y - 5), 2, crimsonTones, goldTones, hotGlow, isMale);
    }

    // 4. THÂN THẦN ĐIỂU THANH THOÁT + NGỰC VÀNG RỰC LỬA (4 sắc độ countershading)
    const bodyRx = isBaby ? 11 : 14;
    const bodyRy = isBaby ? 8 : 9;
    drawVolumetricEllipse(ctx, 43 + lungeX, bodyY, bodyRx, bodyRy, crimsonTones, chestColor, false);
    // Vệt lông ức vàng cam chuyển sắc sang trọng
    drawVolumetricEllipse(ctx, 50 + lungeX, bodyY + 1, isBaby ? 6 : 8, isBaby ? 5 : 6, goldTones, null, false);

    // 5. CHÂN PHÍA GẦN (NEAR LEG — chạm đất 0px)
    drawPhoenixLeg(ctx, nearLegX, bodyY + 5, clamp(nearLegX - stride, 30, 50), FOOT_Y - nearLift - atkLift, crimsonTones, goldTones, clawColor, false);

    // 6. CÁNH PHÍA GẦN (NEAR 3-JOINT FLAME WING — sắc nét nhất)
    drawPhoenixWingSide(ctx, 44 + lungeX, bodyY - 4, wingMode, crimsonTones, goldTones, hotGlow, isBaby, false);

    // 7. CỔ S THANH THOÁT, ĐẦU PHƯỢNG HOÀNG & MÀO VƯƠNG MIỆN LỬA 3 NHÁNH
    const headX = Math.min(60, 54 + lungeX + (str > 0 ? 2 : 0));
    const headY = Math.max(8, bodyY - (isBaby ? 15 : 18) + (str > 0 ? 3 : 0));

    // Cổ S uốn cong quý phái (đỏ thắm chuyển vàng ức)
    drawTaperedBand(ctx, 51 + lungeX, bodyY - 4, isBaby ? 4 : 5, headX + 2, headY + 7, isBaby ? 3 : 4, crimsonTones, false);
    px(ctx, 53 + lungeX, bodyY - 7, 3, 6, goldTones.base);

    // Đầu phượng hoàng gọn sắc
    const hw = isBaby ? 10 : 11;
    px(ctx, headX, headY + 1, hw, 8, crimsonTones.base);
    px(ctx, headX + 1, headY, hw - 2, 2, crimsonTones.rimHighlight);
    px(ctx, headX + 2, headY + 6, hw - 3, 2, goldTones.base); // Cổ họng vàng

    // Mào vương miện lửa 3 nhánh vút ngược (đực ♂ dài rực hơn)
    const cLen = isBaby ? 4 : (isMale ? 9 : 6);
    // Nhánh trên cùng
    px(ctx, headX - cLen + 3, Math.max(2, headY - 4), cLen, 2, goldTones.base);
    px(ctx, headX - cLen + 2, Math.max(2, headY - 5), Math.max(2, cLen - 3), 2, hotGlow);
    // Nhánh giữa
    px(ctx, headX - cLen + 1, Math.max(3, headY - 1), cLen - 1, 2, crimsonTones.rimHighlight);
    px(ctx, headX - cLen + 1, Math.max(3, headY - 1), 2, 1, hotGlow);
    // Nhánh dưới
    if (isMale && !isBaby) {
      px(ctx, headX - cLen + 3, Math.max(5, headY + 2), cLen - 2, 2, goldTones.base);
    }

    // Mỏ phượng hoàng vàng kim sắc nhọn
    const beakX = headX + hw - 1;
    const beakY = headY + 3;
    px(ctx, beakX, beakY, isBaby ? 5 : 7, 3, goldTones.base);
    px(ctx, beakX, beakY, isBaby ? 4 : 6, 1, hotGlow);
    px(ctx, beakX + (isBaby ? 4 : 5), beakY + 2, 2, 2, goldTones.midShadow);
    if (str > 0) {
      px(ctx, beakX, beakY + 3, 5, 2, '#991a10');
      px(ctx, beakX, beakY + 5, 5, 1, goldTones.midShadow);
      // Ngọn lửa phun từ mỏ khi tấn công (0% shadowBlur)
      const fx = Math.min(CELL_W - 8, beakX + 5);
      px(ctx, fx, beakY + 1, 6, 2, hotGlow);
      px(ctx, fx + 2, beakY, 4, 4, goldTones.base);
      px(ctx, fx + 4, beakY + 2, 3, 2, crimsonTones.base);
    } else {
      px(ctx, beakX, beakY + 3, 4, 1, goldTones.deep);
    }

    // Mắt thần điểu phát sáng hoặc long lanh con non
    const eyeX = headX + 5;
    const eyeY = headY + 3;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#1f0a06');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, '#fff4a8');
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#ff9c8a'); // Má hồng
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#1f0a06');
      px(ctx, eyeX + 1, eyeY, 2, 2, hotGlow);
      px(ctx, eyeX + 1, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX - 1, eyeY - 1, 4, 1, goldTones.base);
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — CÁNH LỬA 3 KHỚP SẢI RỘNG, MÀO VƯƠNG MIỆN NỔI BẬT)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { crimsonTones, goldTones, chestColor, clawColor, hotGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 40
    const FOOT_Y = CELL_H - 2;           // 60

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 13, 9, crimsonTones, chestColor, false);
      drawPhoenixWingSpread(ctx, cx - 9, FOOT_Y - 12, -1, 'folded', crimsonTones, goldTones, hotGlow, isBaby);
      drawPhoenixWingSpread(ctx, cx + 9, FOOT_Y - 12, 1, 'folded', crimsonTones, goldTones, hotGlow, isBaby);
      px(ctx, cx - 8, FOOT_Y - 2, 6, 3, goldTones.base);
      px(ctx, cx + 2, FOOT_Y - 2, 6, 3, goldTones.base);
      px(ctx, cx - 5, FOOT_Y - 14, 10, 8, crimsonTones.base);
      px(ctx, cx - 2, FOOT_Y - 8, 4, 3, goldTones.base);
      px(ctx, cx - 4, FOOT_Y - 11, 2, 1, pal.outline || '#240b06');
      px(ctx, cx + 2, FOOT_Y - 11, 2, 1, pal.outline || '#240b06');
      return;
    }

    const bodyY = (isBaby ? 38 : 35) + breathY;

    // 1. Lông đuôi lửa tỏa nhẹ phía sau vai
    drawFlameTailRibbon(ctx, cx - 3, bodyY - 5, cx - 12, Math.max(4, bodyY - 24), 2, crimsonTones, goldTones, hotGlow, isMale);
    drawFlameTailRibbon(ctx, cx + 3, bodyY - 5, cx + 12, Math.max(4, bodyY - 24), -2, crimsonTones, goldTones, hotGlow, isMale);

    // 2. Đôi cánh hỏa diễm 3 khớp sải rộng hai bên
    drawPhoenixWingSpread(ctx, cx - 8, bodyY - 5, -1, wingMode, crimsonTones, goldTones, hotGlow, isBaby);
    drawPhoenixWingSpread(ctx, cx + 8, bodyY - 5, 1, wingMode, crimsonTones, goldTones, hotGlow, isBaby);

    // 3. Thân & ức vàng lửa rực rỡ
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 9 : 11, isBaby ? 9 : 11, crimsonTones, chestColor, false);
    drawVolumetricEllipse(ctx, cx, bodyY + 1, isBaby ? 6 : 8, isBaby ? 6 : 7, goldTones, null, false);

    // 4. Hai chân thần điểu chạm đất 0px
    const leftLift = walkPhase > 0 ? 3 : 0;
    const rightLift = walkPhase < 0 ? 3 : 0;
    const atkLift = str > 0 ? 3 : 0;
    drawPhoenixLeg(ctx, cx - 6, bodyY + 6, cx - 6, FOOT_Y - leftLift - atkLift, crimsonTones, goldTones, clawColor, false);
    drawPhoenixLeg(ctx, cx + 6, bodyY + 6, cx + 6, FOOT_Y - rightLift - atkLift, crimsonTones, goldTones, clawColor, false);

    // 5. Đầu phượng hoàng & mào vương miện lửa 3 nhánh chính diện
    const headY = Math.max(7, bodyY - (isBaby ? 15 : 18) + (str > 0 ? 3 : 0));
    const hw = isBaby ? 11 : 12;
    px(ctx, cx - Math.floor(hw * 0.5), headY + 1, hw, 9, crimsonTones.base);
    px(ctx, cx - Math.floor(hw * 0.5) + 1, headY, hw - 2, 2, crimsonTones.rimHighlight);

    // Mào lửa 3 nhánh đối xứng trên đỉnh đầu
    const crownH = isBaby ? 3 : (isMale ? 6 : 4);
    const cyTop = Math.max(1, headY - crownH);
    px(ctx, cx - 1, cyTop, 2, crownH + 1, hotGlow);
    px(ctx, cx - 5, Math.max(2, cyTop + 2), 3, crownH - 1, goldTones.base);
    px(ctx, cx + 2, Math.max(2, cyTop + 2), 3, crownH - 1, goldTones.base);

    // Mắt
    const eyeY = headY + 4;
    if (isBaby) {
      px(ctx, cx - 4, eyeY, 3, 3, '#1f0a06'); px(ctx, cx - 4, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 1, eyeY, 3, 3, '#1f0a06'); px(ctx, cx + 1, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 5, eyeY + 3, 2, 1, '#ff9c8a');
      px(ctx, cx + 3, eyeY + 3, 2, 1, '#ff9c8a');
    } else {
      px(ctx, cx - 5, eyeY, 3, 2, '#1f0a06'); px(ctx, cx - 4, eyeY, 2, 2, hotGlow);
      px(ctx, cx + 2, eyeY, 3, 2, '#1f0a06'); px(ctx, cx + 2, eyeY, 2, 2, hotGlow);
    }

    // Mỏ vàng chính diện
    px(ctx, cx - 2, headY + 6, 4, 4, goldTones.base);
    px(ctx, cx - 1, headY + 6, 2, 1, hotGlow);
    px(ctx, cx - 1, headY + 10, 2, 2, goldTones.midShadow);
    if (str > 0) {
      px(ctx, cx - 2, headY + 10, 4, 3, hotGlow);
      px(ctx, cx - 3, headY + 12, 6, 2, goldTones.base);
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN GIỮA LƯNG, CÁNH LỬA 3 KHỚP & 3 DẢI LÔNG ĐUÔI RỰC RỠ)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { crimsonTones, goldTones, chestColor, clawColor, hotGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 40
    const FOOT_Y = CELL_H - 2;           // 60

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 13, 9, crimsonTones, chestColor, false);
      drawPhoenixWingSpread(ctx, cx - 9, FOOT_Y - 12, -1, 'folded', crimsonTones, goldTones, hotGlow, isBaby);
      drawPhoenixWingSpread(ctx, cx + 9, FOOT_Y - 12, 1, 'folded', crimsonTones, goldTones, hotGlow, isBaby);
      drawFlameTailRibbon(ctx, cx, FOOT_Y - 5, cx, FOOT_Y - 1, 1, crimsonTones, goldTones, hotGlow, isMale);
      return;
    }

    const bodyY = (isBaby ? 38 : 35) + breathY;

    // 1. Gáy & mào lửa 3 nhánh phía trên
    const headY = Math.max(7, bodyY - (isBaby ? 15 : 18) + (str > 0 ? 2 : 0));
    px(ctx, cx - 5, headY + 1, 10, 9, crimsonTones.base);
    px(ctx, cx - 4, headY, 8, 2, crimsonTones.rimHighlight);
    const crownH = isBaby ? 3 : (isMale ? 6 : 4);
    const cyTop = Math.max(1, headY - crownH);
    px(ctx, cx - 1, cyTop, 2, crownH + 1, hotGlow);
    px(ctx, cx - 5, Math.max(2, cyTop + 2), 3, crownH - 1, goldTones.base);
    px(ctx, cx + 2, Math.max(2, cyTop + 2), 3, crownH - 1, goldTones.base);

    // 2. Đôi cánh hỏa diễm 3 khớp sải rộng
    drawPhoenixWingSpread(ctx, cx - 8, bodyY - 5, -1, wingMode, crimsonTones, goldTones, hotGlow, isBaby);
    drawPhoenixWingSpread(ctx, cx + 8, bodyY - 5, 1, wingMode, crimsonTones, goldTones, hotGlow, isBaby);

    // 3. Thân lưng (yên cưỡi đặt gọn giữa lưng)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 9 : 11, isBaby ? 9 : 11, crimsonTones, null, false);
    px(ctx, cx - 4, bodyY - 7, 8, 3, goldTones.base);

    // 4. Hai chân chạm đất 0px
    const leftLift = walkPhase < 0 ? 3 : 0;
    const rightLift = walkPhase > 0 ? 3 : 0;
    drawPhoenixLeg(ctx, cx - 6, bodyY + 6, cx - 6, FOOT_Y - leftLift, crimsonTones, goldTones, clawColor, false);
    drawPhoenixLeg(ctx, cx + 6, bodyY + 6, cx + 6, FOOT_Y - rightLift, crimsonTones, goldTones, clawColor, false);

    // 5. 3 DẢI LÔNG ĐUÔI PHƯỢNG HOÀNG RỰC RỠ XÒE PHÍA SAU
    const swing = str > 0 ? 8 : (walkPhase * 4);
    const tailY = Math.min(FOOT_Y - 2, bodyY + 21);
    drawFlameTailRibbon(ctx, cx, bodyY + 7, clamp(cx + swing, 12, CELL_W - 13), tailY, 2, crimsonTones, goldTones, hotGlow, isMale);
    drawFlameTailRibbon(ctx, cx - 3, bodyY + 7, clamp(cx - 10 + Math.round(swing * 0.5), 8, CELL_W - 10), Math.min(FOOT_Y - 4, bodyY + 18), 2, crimsonTones, goldTones, hotGlow, isMale);
    drawFlameTailRibbon(ctx, cx + 3, bodyY + 7, clamp(cx + 10 + Math.round(swing * 0.5), 8, CELL_W - 10), Math.min(FOOT_Y - 4, bodyY + 18), -2, crimsonTones, goldTones, hotGlow, isMale);
  }

  // ============================================================================
  // 4. BẢNG MÀU HỎA DIỄM ĐỘC BẢN PHOENIX & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#e8431a';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#ffea61';
    const isFemale = pal && pal.gender === 'F';

    // Bộ lông đỏ son rực cháy (cái pha sắc cam hoàng hôn ấm, đực đỏ thẫm rực lửa)
    const crimsonBase = isFemale ? mixHex(baseHex, '#f56c27', 0.22) : baseHex;
    const crimsonTones = makeToneSet(crimsonBase, mixHex(crimsonBase, '#ffcf70', 0.42), shadeHex(crimsonBase, 0.48));

    // Lông lửa vàng kim (#ffea61)
    const goldTones = makeToneSet(accentHex, '#fffbe0', mixHex(accentHex, '#c75b0a', 0.55));

    const chestColor = mixHex(accentHex, '#ff9c33', 0.40);
    const clawColor = '#4a1b0d';
    const hotGlow = getElementGlow(pal && pal.elemId);

    return { crimsonTones, goldTones, chestColor, clawColor, hotGlow };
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
    id: 'phoenix',
    name: 'Phượng Hoàng Lửa Phoenix',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 2,
    isFly: true,
    isAquatic: false,
    touchRadius: 52,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.40,

    headAnchor: {
      right: pxToAnchor(60, 21),
      left:  pxToAnchor(CELL_W - 60, 21),
      down:  pxToAnchor(40, 21),
      up:    pxToAnchor(40, 17)
    },
    spineAnchor: {
      right: pxToAnchor(43, 30),
      left:  pxToAnchor(CELL_W - 43, 30),
      down:  pxToAnchor(40, 29),
      up:    pxToAnchor(40, 34)
    },
    saddleAnchor: {
      right: pxToAnchor(43, 30),
      left:  pxToAnchor(CELL_W - 43, 30),
      down:  pxToAnchor(40, 29),
      up:    pxToAnchor(40, 34)
    },
    mouthAnchor: {
      right: pxToAnchor(71, 22),
      left:  pxToAnchor(CELL_W - 71, 22),
      down:  pxToAnchor(40, 29),
      up:    pxToAnchor(40, 12)
    },
    muzzleAnchor: {
      right: pxToAnchor(71, 22),
      left:  pxToAnchor(CELL_W - 71, 22),
      down:  pxToAnchor(40, 29),
      up:    pxToAnchor(40, 12)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
