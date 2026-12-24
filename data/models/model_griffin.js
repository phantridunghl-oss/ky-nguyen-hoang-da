// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #57: GRIFFIN
// File: data/models/model_griffin.js
// Tham chiếu giải phẫu ARK Ragnarok / Điểu Sư Thần Thoại (Đầu-Cánh Đại Bàng, Thân Sư Tử)
// - Khung chữ nhật chuẩn thú bay thần thoại: 80x60 (display 120x90, ~1.78x Hero 48px)
// - Đôi cánh đại bàng 3 khớp cong vút xếp 3 tầng lông vũ tách ngọn (0% khối chữ nhật thô)
// - Đầu đại bàng mỏ khoằm vàng ròng + mào tai lông vũ + yếm lông kem (#fff0c2)
// - Thân sư tử nâu đồng (#9c6e3b) 4 sắc độ, chân trước vuốt đại bàng, chân sau & đuôi chùm sư tử
// - Góc ngang cánh/chân phía xa tối hơn 21% lệch pha 5px; hỗ trợ đực/cái/isBaby/nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 80;
  const CELL_H = 60;
  const DISPLAY_W = 120;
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
    if (!hex || typeof hex !== 'string') return { r: 156, g: 110, b: 59 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 156, g: 110, b: 59 };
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
    const base = baseHex || '#9c6e3b';
    const rimHighlight = rimHint || mixHex(base, '#fff6db', 0.36);
    const midShadow = shadeHex(base, 0.77);
    const deep = deepHint || shadeHex(base, 0.54);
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

  // ---- Tiện ích vẽ pixel sắc nét (0% shadowBlur, 0% khối chữ nhật thô) ----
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

  // ---- VẼ CÁNH ĐẠI BÀNG 3 KHỚP CONG VÚT XẾP 3 TẦNG LÔNG VŨ (GÓC NGANG) ----
  // Tuyệt đối không vẽ tấm chữ nhật: chia rõ khớp vai -> khớp cổ tay -> lông sơ cấp tách ngọn
  function drawEagleWingSide(ctx, rootX, rootY, wingMode, featherTones, creamTones, elemGlow, isBaby, isFar) {
    const cRim = isFar ? featherTones.farRim : featherTones.rimHighlight;
    const cBase = isFar ? featherTones.farBase : featherTones.base;
    const cMid = isFar ? featherTones.farMidShadow : featherTones.midShadow;
    const cDeep = isFar ? featherTones.farDeep : featherTones.deep;
    const cTip = elemGlow || (isFar ? creamTones.farRim : creamTones.rimHighlight);
    const cCov = isFar ? creamTones.farBase : creamTones.base;

    const sc = isBaby ? 0.68 : 1.0;

    // 3 khớp giải phẫu theo trạng thái đập cánh (upstroke / mid / downstroke / dive / folded)
    let j1x, j1y, j2x, j2y, tipX, tipY;
    if (wingMode === 'up') {
      j1x = rootX - Math.round(8 * sc);  j1y = rootY - Math.round(11 * sc);
      j2x = rootX - Math.round(18 * sc); j2y = rootY - Math.round(18 * sc);
      tipX = rootX - Math.round(30 * sc); tipY = rootY - Math.round(21 * sc);
    } else if (wingMode === 'down') {
      j1x = rootX - Math.round(9 * sc);  j1y = rootY + Math.round(3 * sc);
      j2x = rootX - Math.round(18 * sc); j2y = rootY + Math.round(8 * sc);
      tipX = rootX - Math.round(28 * sc); tipY = rootY + Math.round(10 * sc);
    } else if (wingMode === 'dive') {
      // Lao dốc bổ nhào: cánh gập mũi tên sắc vút về sau
      j1x = rootX - Math.round(10 * sc); j1y = rootY - Math.round(9 * sc);
      j2x = rootX - Math.round(22 * sc); j2y = rootY - Math.round(15 * sc);
      tipX = rootX - Math.round(34 * sc); tipY = rootY - Math.round(13 * sc);
    } else if (wingMode === 'folded') {
      // Cánh xếp gọn ôm lưng khi ngủ
      j1x = rootX - Math.round(7 * sc);  j1y = rootY - Math.round(3 * sc);
      j2x = rootX - Math.round(16 * sc); j2y = rootY - Math.round(1 * sc);
      tipX = rootX - Math.round(24 * sc); tipY = rootY + Math.round(3 * sc);
    } else {
      // Idle vương giả: cánh hé nâng cong vút
      j1x = rootX - Math.round(8 * sc);  j1y = rootY - Math.round(7 * sc);
      j2x = rootX - Math.round(19 * sc); j2y = rootY - Math.round(12 * sc);
      tipX = rootX - Math.round(30 * sc); tipY = rootY - Math.round(9 * sc);
    }

    // Clamp toàn bộ tọa độ khớp cánh trong khung an toàn [2..CELL_W-3, 2..CELL_H-3]
    j1x = clamp(j1x, 5, CELL_W - 4);   j1y = clamp(j1y, 4, CELL_H - 8);
    j2x = clamp(j2x, 4, CELL_W - 4);   j2y = clamp(j2y, 3, CELL_H - 8);
    tipX = clamp(tipX, 3, CELL_W - 4); tipY = clamp(tipY, 2, CELL_H - 8);

    // 1. Tầng lông sơ cấp tách ngọn (5–6 phiến lông dài vát bậc từ khớp cổ tay -> chóp)
    const primCount = isBaby ? 4 : 6;
    for (let i = 0; i < primCount; i++) {
      const t = i / Math.max(1, primCount - 1);
      const sx = Math.round(j2x + (tipX - j2x) * t);
      const sy = Math.round(j2y + (tipY - j2y) * t);
      const fanDrop = Math.round((8 - i * 0.9) * sc);
      const fanBack = Math.round((4 + i * 1.1) * sc);
      const ex = clamp(sx - fanBack, 2, CELL_W - 3);
      const ey = clamp(sy + fanDrop, 2, CELL_H - 5);

      const steps = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1);
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const fx = Math.round(sx + (ex - sx) * f);
        const fy = Math.round(sy + (ey - sy) * f);
        const col = f > 0.78 ? cTip : (f > 0.45 ? cMid : cBase);
        px(ctx, fx, fy, 2, 2, col);
      }
    }

    // 2. Tầng lông thứ cấp xếp mái ngói giữa khớp vai (j1) và khớp cổ tay (j2)
    const secCount = isBaby ? 4 : 6;
    for (let i = 0; i < secCount; i++) {
      const t = i / Math.max(1, secCount - 1);
      const sx = Math.round(rootX + (j2x - rootX) * t);
      const sy = Math.round(rootY + (j2y - rootY) * t);
      const len = Math.round((9 - i * 0.5) * sc);
      const colBand = (i % 2 === 0) ? cBase : cMid;
      px(ctx, clamp(sx - 2, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 3, len, colBand);
      px(ctx, clamp(sx - 2, 2, CELL_W - 4), clamp(sy + len - 2, 2, CELL_H - 5), 3, 2, cDeep);
      // Viền lông phủ kem sáng phía trên
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 2, 3, cCov);
    }

    // 3. Khung xương cánh cong 3 khớp (bờ trước cánh sáng nổi khối)
    drawTaperedBand(ctx, rootX, rootY, isBaby ? 2 : 3, j1x, j1y, isBaby ? 2 : 3, featherTones, isFar);
    drawTaperedBand(ctx, j1x, j1y, isBaby ? 2 : 3, j2x, j2y, 2, featherTones, isFar);
    drawTaperedBand(ctx, j2x, j2y, 2, tipX, tipY, 1, featherTones, isFar);
    // Nhấn sáng đỉnh khớp cổ tay (alula)
    px(ctx, j2x, Math.max(2, j2y - 2), 3, 2, cRim);
  }

  // ---- VẼ CÁNH ĐẠI BÀNG 3 KHỚP ĐỐI XỨNG (GÓC TRƯỚC / SAU) ----
  function drawEagleWingSpread(ctx, rootX, rootY, sideSign, wingMode, featherTones, creamTones, elemGlow, isBaby) {
    const cRim = featherTones.rimHighlight;
    const cBase = featherTones.base;
    const cMid = featherTones.midShadow;
    const cDeep = featherTones.deep;
    const cTip = elemGlow || creamTones.rimHighlight;
    const cCov = creamTones.base;

    const sc = isBaby ? 0.68 : 1.0;
    let j1x, j1y, j2x, j2y, tipX, tipY;

    if (wingMode === 'up') {
      j1x = rootX + sideSign * Math.round(11 * sc); j1y = rootY - Math.round(10 * sc);
      j2x = rootX + sideSign * Math.round(23 * sc); j2y = rootY - Math.round(16 * sc);
      tipX = rootX + sideSign * Math.round(34 * sc); tipY = rootY - Math.round(12 * sc);
    } else if (wingMode === 'down') {
      j1x = rootX + sideSign * Math.round(12 * sc); j1y = rootY + Math.round(2 * sc);
      j2x = rootX + sideSign * Math.round(24 * sc); j2y = rootY + Math.round(7 * sc);
      tipX = rootX + sideSign * Math.round(34 * sc); tipY = rootY + Math.round(12 * sc);
    } else if (wingMode === 'dive') {
      j1x = rootX + sideSign * Math.round(11 * sc); j1y = rootY - Math.round(12 * sc);
      j2x = rootX + sideSign * Math.round(25 * sc); j2y = rootY - Math.round(18 * sc);
      tipX = rootX + sideSign * Math.round(35 * sc); tipY = rootY - Math.round(6 * sc);
    } else if (wingMode === 'folded') {
      j1x = rootX + sideSign * Math.round(8 * sc);  j1y = rootY - Math.round(3 * sc);
      j2x = rootX + sideSign * Math.round(13 * sc); j2y = rootY + Math.round(3 * sc);
      tipX = rootX + sideSign * Math.round(15 * sc); tipY = rootY + Math.round(10 * sc);
    } else {
      j1x = rootX + sideSign * Math.round(11 * sc); j1y = rootY - Math.round(6 * sc);
      j2x = rootX + sideSign * Math.round(23 * sc); j2y = rootY - Math.round(10 * sc);
      tipX = rootX + sideSign * Math.round(34 * sc); tipY = rootY - Math.round(3 * sc);
    }

    j1x = clamp(j1x, 4, CELL_W - 5);   j1y = clamp(j1y, 4, CELL_H - 8);
    j2x = clamp(j2x, 3, CELL_W - 4);   j2y = clamp(j2y, 3, CELL_H - 8);
    tipX = clamp(tipX, 2, CELL_W - 3); tipY = clamp(tipY, 3, CELL_H - 8);

    // 1. Tầng lông sơ cấp quạt xòe tách ngọn sắc nét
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
        px(ctx, fx, fy, 2, 2, f > 0.76 ? cTip : (f > 0.42 ? cMid : cBase));
      }
    }

    // 2. Tầng lông thứ cấp xếp lớp giữa thân và khớp cổ tay
    const secCount = isBaby ? 4 : 6;
    for (let i = 0; i < secCount; i++) {
      const t = i / Math.max(1, secCount - 1);
      const sx = Math.round(rootX + (j2x - rootX) * t);
      const sy = Math.round(rootY + (j2y - rootY) * t);
      const len = Math.round((10 - i * 0.4) * sc);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 3, len, i % 2 === 0 ? cBase : cMid);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy + len - 2, 2, CELL_H - 5), 3, 2, cDeep);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 6), 2, 3, cCov);
    }

    // 3. Xương bờ cánh cong 3 khớp
    drawTaperedBand(ctx, rootX, rootY, 2, j1x, j1y, 2, featherTones, false);
    drawTaperedBand(ctx, j1x, j1y, 2, j2x, j2y, 2, featherTones, false);
    drawTaperedBand(ctx, j2x, j2y, 2, tipX, tipY, 1, featherTones, false);
    px(ctx, clamp(j2x - 1, 2, CELL_W - 4), Math.max(2, j2y - 2), 3, 2, cRim);
  }

  // ---- VẼ CHÂN TRƯỚC VUỐT ĐẠI BÀNG (SCALY GOLDEN TALONS) ----
  function drawEagleTalonLeg(ctx, topX, topY, footX, footY, creamTones, goldTones, clawColor, isFar) {
    const cFeath = isFar ? creamTones.farBase : creamTones.base;
    const cScale = isFar ? goldTones.farBase : goldTones.base;
    const cScaleRim = isFar ? goldTones.farRim : goldTones.rimHighlight;
    const cScaleDeep = isFar ? goldTones.farDeep : goldTones.deep;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;

    // Ống đùi lông vũ kem phía trên
    px(ctx, topX - 2, topY, 6, 7, cFeath);
    px(ctx, topX - 1, topY + 6, 4, 2, isFar ? creamTones.farMidShadow : creamTones.midShadow);
    // Ống chân vảy vàng đại bàng
    const midY = topY + 7;
    const legH = Math.max(4, footY - midY);
    px(ctx, footX - 2, midY, 4, legH, cScale);
    px(ctx, footX - 1, midY, 1, legH - 1, cScaleRim);
    px(ctx, footX + 1, midY, 1, legH, cScaleDeep);
    // 3 vuốt đại bàng cong sắc chạm sát footY
    px(ctx, footX - 4, footY - 1, 8, 2, cScale);
    px(ctx, footX - 5, footY, 2, 1, cClaw); // Vuốt sau
    px(ctx, footX + 2, footY - 1, 3, 2, cClaw);
    px(ctx, footX + 4, footY, 2, 1, isFar ? cClaw : '#fff8e8'); // Mũi vuốt trước sắc
    px(ctx, footX, footY, 2, 1, cClaw);
  }

  // ---- VẼ CHÂN SAU SƯ TỬ (LION HINDQUARTERS & PAW) ----
  function drawLionHindLeg(ctx, hipX, hipY, footX, footY, lionTones, clawColor, isFar) {
    const cRim = isFar ? lionTones.farRim : lionTones.rimHighlight;
    const cBase = isFar ? lionTones.farBase : lionTones.base;
    const cMid = isFar ? lionTones.farMidShadow : lionTones.midShadow;
    const cDeep = isFar ? lionTones.farDeep : lionTones.deep;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;

    // Đùi sư tử cơ bắp
    drawVolumetricEllipse(ctx, hipX, hipY + 3, 5, 6, lionTones, null, isFar);
    // Ống chân sau cong nhẹ kiểu họ Mèo
    const ankleX = footX - 2;
    const ankleY = footY - 6;
    drawTaperedBand(ctx, hipX + 1, hipY + 7, 3, ankleX, ankleY, 2, lionTones, isFar);
    drawTaperedBand(ctx, ankleX, ankleY, 2, footX, footY - 2, 2, lionTones, isFar);
    // Bàn chân sư tử đệm mềm chạm sát footY
    px(ctx, footX - 3, footY - 2, 8, 3, cBase);
    px(ctx, footX - 2, footY - 2, 6, 1, cRim);
    px(ctx, footX - 3, footY, 7, 1, cDeep);
    px(ctx, footX + 4, footY, 2, 1, cClaw);
    px(ctx, footX + 1, footY, 2, 1, cMid);
  }

  // Giải mã chuyển động theo pose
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
    else if (pose === 'attack') { str = 1; breathY = 1; wingMode = 'dive'; }
    else if (pose === 'sleep') { isSleep = true; breathY = 0; wingMode = 'folded'; }

    return { walkPhase, breathY, str, isSleep, wingMode };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { lionTones, featherTones, creamTones, goldTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 58 -> outline ở 59 -> footGap = 0

    // ---- TƯ THẾ NGỦ (SLEEP — XẾP CÁNH ÔM LƯNG, ĐẦU ĐẠI BÀNG GỐI GỌN) ----
    if (isSleep) {
      const baseY = FOOT_Y - 7;
      // Đuôi sư tử vòng mềm sát đất
      drawTaperedBand(ctx, 22, baseY + 3, 2, 9, FOOT_Y - 2, 1, lionTones, false);
      px(ctx, 6, FOOT_Y - 3, 4, 3, featherTones.deep);
      px(ctx, 7, FOOT_Y - 2, 2, 1, creamTones.base);

      // Thân sư tử nằm sát đất chạm FOOT_Y = 58
      drawVolumetricEllipse(ctx, 39, baseY, 16, 8, lionTones, bellyColor, false);
      // Chân sau & vuốt trước thu gọn chạm đất
      px(ctx, 27, FOOT_Y - 3, 9, 4, lionTones.midShadow);
      px(ctx, 47, FOOT_Y - 2, 9, 3, goldTones.base);
      px(ctx, 54, FOOT_Y - 1, 3, 2, clawColor);

      // Cánh xếp gọn gàng ôm dọc lưng
      drawEagleWingSide(ctx, 46, baseY - 3, 'folded', featherTones, creamTones, elemGlow, isBaby, false);

      // Cổ lông kem & đầu đại bàng gối thấp, mắt nhắm nghiền
      drawVolumetricEllipse(ctx, 55, baseY - 1, 6, 6, creamTones, null, false);
      px(ctx, 57, baseY - 5, 10, 8, creamTones.base);
      px(ctx, 58, baseY - 6, 8, 2, creamTones.rimHighlight);
      // Mỏ khoằm vàng
      px(ctx, 66, baseY - 2, 5, 3, goldTones.base);
      px(ctx, 69, baseY, 2, 3, goldTones.midShadow);
      px(ctx, 61, baseY - 2, 3, 1, pal.outline || '#1a120a'); // Mắt nhắm
      return;
    }

    // ---- TƯ THẾ ĐỨNG / BAY ĐẬP CÁNH / LAO DỐC BỔ NHÀO ----
    const bodyY = (isBaby ? 38 : 35) + breathY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. CÁNH PHÍA XA (FAR WING — tối hơn 21%, đặt lệch +5px sang phải & cao hơn 2px)
    drawEagleWingSide(ctx, 48 + lungeX, bodyY - 6, wingMode, featherTones, creamTones, elemGlow, isBaby, true);

    // 2. CHÂN PHÍA XA (FAR LION HIND LEG & FAR EAGLE TALON — tối hơn 21%, lệch 5px)
    const stride = walkPhase * 4;
    const nearHindX = 28 + lungeX;
    const farHindX = nearHindX + 5;
    const nearFrontX = 48 + lungeX;
    const farFrontX = nearFrontX + 5;

    const farLiftA = walkPhase > 0 ? 3 : 0;
    const farLiftB = walkPhase < 0 ? 3 : 0;
    const nearLiftA = walkPhase < 0 ? 3 : 0;
    const nearLiftB = walkPhase > 0 ? 3 : 0;
    const atkTalonLift = str > 0 ? 5 : 0;

    drawLionHindLeg(ctx, farHindX, bodyY + 2, clamp(farHindX + stride, 24, 44), FOOT_Y - farLiftA, lionTones, clawColor, true);
    drawEagleTalonLeg(ctx, farFrontX, bodyY + 2, clamp(farFrontX - stride + (str > 0 ? 4 : 0), 42, 66), FOOT_Y - farLiftB - atkTalonLift, creamTones, goldTones, clawColor, true);

    // 3. ĐUÔI SƯ TỬ UỐN LƯỢN & CHÙM LÔNG CHÓP ĐUÔI (Bên trái)
    const tailTipX = isBaby ? 12 : 6;
    const tailTipY = clamp(bodyY - 4 + walkPhase * 3 + (str > 0 ? -4 : 0), 10, FOOT_Y - 6);
    const tailMidX = isBaby ? 19 : 15;
    const tailMidY = bodyY + 2 - walkPhase * 2;
    drawTaperedBand(ctx, 25 + lungeX, bodyY + 1, 2, tailMidX, tailMidY, 2, lionTones, false);
    drawTaperedBand(ctx, tailMidX, tailMidY, 2, tailTipX, tailTipY, 1, lionTones, false);
    // Chùm lông đuôi sư tử đặc trưng (nâu đậm + chóp sáng)
    px(ctx, tailTipX - 3, tailTipY - 2, 5, 4, featherTones.deep);
    px(ctx, tailTipX - 2, tailTipY - 1, 3, 2, creamTones.base);
    if (elemGlow) px(ctx, tailTipX - 3, tailTipY - 1, 1, 2, elemGlow);

    // 4. THÂN SƯ TỬ CƠ BẮP + YẾM LÔNG ĐẠI BÀNG CHUYỂN TIẾP MƯỢT MÀ
    const bodyRx = isBaby ? 13 : 16;
    const bodyRy = isBaby ? 8 : 9;
    drawVolumetricEllipse(ctx, 38 + lungeX, bodyY, bodyRx, bodyRy, lionTones, bellyColor, false);

    // Lớp yếm lông ngực kem đại bàng chồng bậc lên vai sư tử (đặc trưng Griffin!)
    drawVolumetricEllipse(ctx, 49 + lungeX, bodyY - 2, isBaby ? 8 : 10, isBaby ? 8 : 9, creamTones, null, false);
    // Tỉa vạt lông chuyển tiếp hình răng cưa giữa lông đại bàng & lông sư tử
    for (let fy = bodyY - 7; fy <= bodyY + 4; fy += 3) {
      px(ctx, 41 + lungeX + (fy % 2), fy, 3, 2, creamTones.midShadow);
      px(ctx, 43 + lungeX, fy, 2, 2, creamTones.base);
    }

    // 5. CHÂN PHÍA GẦN (NEAR LION HIND LEG & NEAR EAGLE TALON — chạm đất 0px)
    drawLionHindLeg(ctx, nearHindX, bodyY + 2, clamp(nearHindX - stride, 18, 38), FOOT_Y - nearLiftA, lionTones, clawColor, false);
    drawEagleTalonLeg(ctx, nearFrontX, bodyY + 2, clamp(nearFrontX + stride + (str > 0 ? 5 : 0), 38, 63), FOOT_Y - nearLiftB - atkTalonLift, creamTones, goldTones, clawColor, false);

    // 6. CÁNH PHÍA GẦN (NEAR 3-JOINT CURVED EAGLE WING — sắc nét nhất)
    drawEagleWingSide(ctx, 43 + lungeX, bodyY - 4, wingMode, featherTones, creamTones, elemGlow, isBaby, false);

    // 7. CỔ & ĐẦU ĐẠI BÀNG VƯƠNG GIẢ + MỎ KHOẰM VÀNG + MÀO TAI LÔNG VŨ
    const headX = Math.min(60, 54 + lungeX + (str > 0 ? 2 : 0));
    const headY = Math.max(8, bodyY - (isBaby ? 13 : 16) + (str > 0 ? 3 : 0));

    // Cổ lông vũ kem vươn cao
    drawTaperedBand(ctx, 51 + lungeX, bodyY - 4, isBaby ? 5 : 6, headX + 2, headY + 7, isBaby ? 4 : 5, creamTones, false);
    // Bờm lông gáy (đực ♂ xù dài hơn)
    if (isMale && !isBaby) {
      px(ctx, headX - 2, headY + 3, 4, 6, creamTones.rimHighlight);
      px(ctx, headX - 3, headY + 5, 3, 4, goldTones.rimHighlight);
    }

    // Khối đầu đại bàng sắc nét
    const hw = isBaby ? 10 : 12;
    const hh = isBaby ? 9 : 9;
    px(ctx, headX, headY + 1, hw, hh - 1, creamTones.base);
    px(ctx, headX + 1, headY, hw - 2, 2, creamTones.rimHighlight);
    px(ctx, headX + 1, headY + hh - 2, hw - 2, 2, creamTones.midShadow);

    // Mào tai lông vũ đặc trưng Điểu Sư (swept-back eagle ear-tufts)
    const tuftLen = isBaby ? 3 : (isMale ? 7 : 5);
    px(ctx, headX - tuftLen + 2, Math.max(2, headY - 2), tuftLen, 2, featherTones.base);
    px(ctx, headX - tuftLen + 1, Math.max(2, headY - 3), Math.max(2, tuftLen - 2), 2, elemGlow || goldTones.rimHighlight);
    px(ctx, headX - tuftLen + 3, Math.max(3, headY), tuftLen - 1, 1, featherTones.midShadow);

    // Mỏ đại bàng khoằm cong sắc bén (vàng kim 4 sắc độ)
    const beakX = headX + hw - 1;
    const beakY = headY + 3;
    px(ctx, beakX, beakY, isBaby ? 5 : 7, 3, goldTones.base);
    px(ctx, beakX, beakY, isBaby ? 4 : 6, 1, goldTones.rimHighlight);
    // Chóp mỏ khoằm cong móc xuống
    px(ctx, beakX + (isBaby ? 4 : 5), beakY + 2, 2, 3, goldTones.midShadow);
    px(ctx, beakX + (isBaby ? 5 : 6), beakY + 4, 1, 1, goldTones.deep);
    // Hàm dưới mở khi kêu / bổ nhào
    if (str > 0) {
      px(ctx, beakX, beakY + 3, 5, 2, '#7d1e28');
      px(ctx, beakX, beakY + 5, 5, 1, goldTones.midShadow);
    } else {
      px(ctx, beakX, beakY + 3, 4, 1, goldTones.deep);
    }

    // Đôi mắt đại bàng sắc lạnh hoặc long lanh con non
    const eyeX = headX + 5;
    const eyeY = headY + 3;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#17110a');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, '#fff3c4');
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#f09c9c'); // Má hồng
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#17110a');
      px(ctx, eyeX + 1, eyeY, 2, 2, elemGlow || '#ffcc33');
      px(ctx, eyeX + 1, eyeY, 1, 1, '#ffffff');
      // Gờ mày đại bàng oai phong
      px(ctx, eyeX - 1, eyeY - 1, 5, 1, featherTones.base);
    }

    // Hiệu ứng vệt gió vàng khi Lao Dốc Bổ Nhào / Cào Vuốt (0% shadowBlur)
    if (str > 0) {
      const fxCol = elemGlow || '#fff0c2';
      px(ctx, Math.min(CELL_W - 8, beakX + 3), Math.max(4, beakY - 3), 5, 1, fxCol);
      px(ctx, Math.min(CELL_W - 7, nearFrontX + 8), Math.min(FOOT_Y - 4, FOOT_Y - 7), 5, 1, fxCol);
      px(ctx, Math.min(CELL_W - 6, nearFrontX + 9), Math.min(FOOT_Y - 2, FOOT_Y - 5), 4, 1, goldTones.rimHighlight);
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — CÁNH SẢI RỘNG 3 KHỚP, ĐẦU ĐẠI BÀNG ĐÈ TRƯỚC MŨI YÊN)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { lionTones, featherTones, creamTones, goldTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 40
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 14, 9, lionTones, bellyColor, false);
      drawEagleWingSpread(ctx, cx - 10, FOOT_Y - 12, -1, 'folded', featherTones, creamTones, elemGlow, isBaby);
      drawEagleWingSpread(ctx, cx + 10, FOOT_Y - 12, 1, 'folded', featherTones, creamTones, elemGlow, isBaby);
      px(ctx, cx - 10, FOOT_Y - 3, 7, 4, goldTones.base);
      px(ctx, cx + 3, FOOT_Y - 3, 7, 4, goldTones.base);
      px(ctx, cx - 6, FOOT_Y - 14, 12, 9, creamTones.base);
      px(ctx, cx - 2, FOOT_Y - 8, 4, 4, goldTones.base);
      px(ctx, cx - 4, FOOT_Y - 11, 2, 1, pal.outline || '#1a120a');
      px(ctx, cx + 2, FOOT_Y - 11, 2, 1, pal.outline || '#1a120a');
      return;
    }

    const bodyY = (isBaby ? 37 : 34) + breathY;

    // 1. Đôi cánh đại bàng 3 khớp sải rộng hai bên
    drawEagleWingSpread(ctx, cx - 9, bodyY - 5, -1, wingMode, featherTones, creamTones, elemGlow, isBaby);
    drawEagleWingSpread(ctx, cx + 9, bodyY - 5, 1, wingMode, featherTones, creamTones, elemGlow, isBaby);

    // 2. Chân sau sư tử lấp ló hai bên (tối hơn 21%)
    px(ctx, cx - 14, bodyY + 7, 5, FOOT_Y - (bodyY + 7), lionTones.farBase);
    px(ctx, cx + 9, bodyY + 7, 5, FOOT_Y - (bodyY + 7), lionTones.farBase);

    // 3. Thân sư tử & yếm lông ngực đại bàng
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 10 : 12, isBaby ? 9 : 11, lionTones, bellyColor, false);
    drawVolumetricEllipse(ctx, cx, bodyY - 2, isBaby ? 9 : 11, isBaby ? 7 : 8, creamTones, null, false);

    // 4. Cặp chân trước vuốt đại bàng chạm đất 0px
    const leftLift = walkPhase > 0 ? 3 : 0;
    const rightLift = walkPhase < 0 ? 3 : 0;
    const atkLift = str > 0 ? 4 : 0;
    drawEagleTalonLeg(ctx, cx - 7, bodyY + 4, cx - 7, FOOT_Y - leftLift - atkLift, creamTones, goldTones, clawColor, false);
    drawEagleTalonLeg(ctx, cx + 7, bodyY + 4, cx + 7, FOOT_Y - rightLift - atkLift, creamTones, goldTones, clawColor, false);

    // 5. Đầu đại bàng chính diện + mào tai + mỏ khoằm vàng
    const headY = Math.max(6, bodyY - (isBaby ? 14 : 16) + (str > 0 ? 3 : 0));
    const hw = isBaby ? 12 : 14;
    px(ctx, cx - Math.floor(hw * 0.5), headY + 1, hw, 10, creamTones.base);
    px(ctx, cx - Math.floor(hw * 0.5) + 1, headY, hw - 2, 2, creamTones.rimHighlight);

    // Mào tai lông vũ vểnh hai bên (đực ♂ dài hơn)
    const earH = isBaby ? 2 : (isMale ? 5 : 3);
    const earY = Math.max(2, headY - earH + 2);
    px(ctx, cx - 8, earY, 3, earH, featherTones.base);
    px(ctx, cx + 5, earY, 3, earH, featherTones.base);
    px(ctx, cx - 8, earY, 2, 1, elemGlow || goldTones.rimHighlight);
    px(ctx, cx + 6, earY, 2, 1, elemGlow || goldTones.rimHighlight);

    // Mắt
    const eyeY = headY + 4;
    if (isBaby) {
      px(ctx, cx - 5, eyeY, 3, 3, '#17110a'); px(ctx, cx - 5, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 2, eyeY, 3, 3, '#17110a'); px(ctx, cx + 2, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 6, eyeY + 3, 2, 1, '#f09c9c');
      px(ctx, cx + 4, eyeY + 3, 2, 1, '#f09c9c');
    } else {
      const iris = elemGlow || '#ffcc33';
      px(ctx, cx - 6, eyeY, 3, 2, '#17110a'); px(ctx, cx - 5, eyeY, 2, 2, iris);
      px(ctx, cx + 3, eyeY, 3, 2, '#17110a'); px(ctx, cx + 3, eyeY, 2, 2, iris);
      px(ctx, cx - 6, eyeY - 1, 4, 1, featherTones.base);
      px(ctx, cx + 2, eyeY - 1, 4, 1, featherTones.base);
    }

    // Mỏ khoằm vàng chính diện
    px(ctx, cx - 2, headY + 6, 4, 4, goldTones.base);
    px(ctx, cx - 1, headY + 6, 2, 1, goldTones.rimHighlight);
    px(ctx, cx - 1, headY + 10, 2, 2, goldTones.midShadow);
    if (str > 0) {
      px(ctx, cx - 2, headY + 9, 4, 2, '#7d1e28');
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN NẰM GIỮA LƯNG, CÁNH 3 KHỚP XÒE RỘNG & ĐUÔI SƯ TỬ)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { lionTones, featherTones, creamTones, goldTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 40
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 14, 9, lionTones, bellyColor, false);
      drawEagleWingSpread(ctx, cx - 10, FOOT_Y - 12, -1, 'folded', featherTones, creamTones, elemGlow, isBaby);
      drawEagleWingSpread(ctx, cx + 10, FOOT_Y - 12, 1, 'folded', featherTones, creamTones, elemGlow, isBaby);
      px(ctx, cx - 2, FOOT_Y - 4, 4, 4, featherTones.deep);
      return;
    }

    const bodyY = (isBaby ? 37 : 34) + breathY;

    // 1. Gáy đại bàng & mào tai lông vũ phía trên
    const headY = Math.max(6, bodyY - (isBaby ? 14 : 16) + (str > 0 ? 2 : 0));
    px(ctx, cx - 6, headY + 1, 12, 10, creamTones.base);
    px(ctx, cx - 5, headY, 10, 2, creamTones.rimHighlight);
    const earH = isBaby ? 2 : (isMale ? 5 : 3);
    const earY = Math.max(2, headY - earH + 2);
    px(ctx, cx - 8, earY, 3, earH, featherTones.base);
    px(ctx, cx + 5, earY, 3, earH, featherTones.base);

    // 2. Đôi cánh đại bàng 3 khớp sải rộng hai bên
    drawEagleWingSpread(ctx, cx - 9, bodyY - 5, -1, wingMode, featherTones, creamTones, elemGlow, isBaby);
    drawEagleWingSpread(ctx, cx + 9, bodyY - 5, 1, wingMode, featherTones, creamTones, elemGlow, isBaby);

    // 3. Thân lưng sư tử rộng phẳng giữa lưng (đặt yên cưỡi hoàn hảo)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 10 : 12, isBaby ? 9 : 11, lionTones, null, false);
    // Vạt lông kem chuyển tiếp trên vai
    px(ctx, cx - 8, bodyY - 9, 16, 4, creamTones.base);
    px(ctx, cx - 6, bodyY - 5, 12, 2, creamTones.midShadow);

    // 4. Hai chân sau sư tử chạm đất 0px
    const leftLift = walkPhase < 0 ? 3 : 0;
    const rightLift = walkPhase > 0 ? 3 : 0;
    const drawBackPaw = (fx, fy) => {
      px(ctx, fx - 3, bodyY + 7, 6, fy - (bodyY + 7) - 1, lionTones.base);
      px(ctx, fx - 4, fy - 2, 8, 3, lionTones.midShadow);
      px(ctx, fx - 3, fy - 2, 6, 1, lionTones.rimHighlight);
      px(ctx, fx - 3, fy, 2, 1, clawColor);
      px(ctx, fx + 1, fy, 2, 1, clawColor);
    };
    drawBackPaw(cx - 8, FOOT_Y - leftLift);
    drawBackPaw(cx + 8, FOOT_Y - rightLift);

    // 5. Đuôi sư tử chùm lông vẫy ở chính giữa phía sau
    const swing = str > 0 ? 9 : (walkPhase * 4);
    const tipX = clamp(cx + swing, 12, CELL_W - 13);
    const tipY = Math.min(FOOT_Y - 3, bodyY + 18);
    drawTaperedBand(ctx, cx, bodyY + 7, 2, tipX, tipY, 1, lionTones, false);
    px(ctx, tipX - 2, tipY - 1, 5, 4, featherTones.deep);
    px(ctx, tipX - 1, tipY, 3, 2, creamTones.base);
  }

  // ============================================================================
  // 4. BẢNG MÀU ĐỘC BẢN GRIFFIN & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#9c6e3b';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#fff0c2';
    const isFemale = pal && pal.gender === 'F';

    // Thân sư tử nâu đồng vương giả (cái hơi ấm mật ong, đực đậm nâu sư tử)
    const lionBase = isFemale ? mixHex(baseHex, '#b8854b', 0.18) : baseHex;
    const lionTones = makeToneSet(lionBase, mixHex(lionBase, '#ffe6b8', 0.36), shadeHex(lionBase, 0.52));

    // Lông cánh đại bàng nâu sẫm sang trọng tương phản rõ với thân
    const featherBase = mixHex(shadeHex(baseHex, 0.72), '#4f351e', 0.38);
    const featherTones = makeToneSet(featherBase, mixHex(baseHex, '#d9ab73', 0.32), '#26170b');

    // Đầu, cổ & yếm lông kem trắng (#fff0c2)
    const creamTones = makeToneSet(accentHex, '#ffffff', shadeHex(accentHex, 0.66));

    // Mỏ khoằm & chân vuốt đại bàng vàng ròng
    const goldTones = makeToneSet('#e6a82e', '#fff099', '#8a5b0c');

    const bellyColor = mixHex(accentHex, '#e3cfa6', 0.45);
    const clawColor = '#2b221a';
    const elemGlow = getElementGlow(pal && pal.elemId);

    return { lionTones, featherTones, creamTones, goldTones, bellyColor, clawColor, elemGlow };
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
    id: 'griffin',
    name: 'Điểu Sư Griffin',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 4,
    isFly: true,
    isAquatic: false,
    touchRadius: 52,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.34,

    headAnchor: {
      right: pxToAnchor(61, 22),
      left:  pxToAnchor(CELL_W - 61, 22),
      down:  pxToAnchor(40, 23),
      up:    pxToAnchor(40, 18)
    },
    spineAnchor: {
      right: pxToAnchor(39, 28),
      left:  pxToAnchor(CELL_W - 39, 28),
      down:  pxToAnchor(40, 27),
      up:    pxToAnchor(40, 32)
    },
    saddleAnchor: {
      right: pxToAnchor(39, 28),
      left:  pxToAnchor(CELL_W - 39, 28),
      down:  pxToAnchor(40, 27),
      up:    pxToAnchor(40, 32)
    },
    mouthAnchor: {
      right: pxToAnchor(72, 23),
      left:  pxToAnchor(CELL_W - 72, 23),
      down:  pxToAnchor(40, 29),
      up:    pxToAnchor(40, 12)
    },
    muzzleAnchor: {
      right: pxToAnchor(72, 23),
      left:  pxToAnchor(CELL_W - 72, 23),
      down:  pxToAnchor(40, 29),
      up:    pxToAnchor(40, 12)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
