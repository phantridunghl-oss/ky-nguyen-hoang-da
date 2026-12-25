// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #61: ROC
// File: data/models/model_roc.js
// Tham chiếu giải phẫu Quái Điểu Khổng Lồ Roc (Chúa tể Đảo Bay sizeTier 4)
// - Khung chữ nhật đại cảnh: 96x70 (display 168x122, ~2.52x Hero 48px)
// - Đôi cánh bão tố 3 khớp cong vút xếp 3 tầng lông vũ tách ngọn (0% khối hộp)
// - Bộ lông tím trầm hoàng hôn (#4e415e) & viền vàng hổ phách (#ffbf59) 4 sắc độ
// - Mỏ khoằm khổng lồ, cổ lông xù vương giả, đuôi quạt bản rộng & vuốt quắp siêu nặng
// - Góc ngang cánh/chân xa tối hơn 21% lệch pha 6px; hỗ trợ đực/cái/isBaby/nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 96;
  const CELL_H = 70;
  const DISPLAY_W = 168;
  const DISPLAY_H = 122;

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
    if (!hex || typeof hex !== 'string') return { r: 78, g: 65, b: 94 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 78, g: 65, b: 94 };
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
    const base = baseHex || '#4e415e';
    const rimHighlight = rimHint || mixHex(base, '#ded4eb', 0.36);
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
    if (!elemId) return null;
    if (elemId === 'fire') return '#ff7b29';
    if (elemId === 'ice') return '#7ee8ff';
    if (elemId === 'lightning') return '#ffe94d';
    if (elemId === 'poison') return '#8cff5c';
    return null;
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

  // ---- VẼ CÁNH QUÁI ĐIỂU ROC 3 KHỚP KHỔNG LỒ XẾP 3 TẦNG LÔNG VŨ (GÓC NGANG) ----
  function drawRocWingSide(ctx, rootX, rootY, wingMode, plumTones, amberTones, elemGlow, isBaby, isFar) {
    const cRim = isFar ? plumTones.farRim : plumTones.rimHighlight;
    const cBase = isFar ? plumTones.farBase : plumTones.base;
    const cMid = isFar ? plumTones.farMidShadow : plumTones.midShadow;
    const cDeep = isFar ? plumTones.farDeep : plumTones.deep;
    const aBase = isFar ? amberTones.farBase : amberTones.base;
    const aTip = elemGlow || (isFar ? amberTones.farRim : amberTones.rimHighlight);

    const sc = isBaby ? 0.66 : 1.0;
    let j1x, j1y, j2x, j2y, tipX, tipY;

    if (wingMode === 'up') {
      j1x = rootX - Math.round(10 * sc); j1y = rootY - Math.round(14 * sc);
      j2x = rootX - Math.round(23 * sc); j2y = rootY - Math.round(23 * sc);
      tipX = rootX - Math.round(39 * sc); tipY = rootY - Math.round(26 * sc);
    } else if (wingMode === 'down') {
      j1x = rootX - Math.round(11 * sc); j1y = rootY + Math.round(4 * sc);
      j2x = rootX - Math.round(24 * sc); j2y = rootY + Math.round(10 * sc);
      tipX = rootX - Math.round(37 * sc); tipY = rootY + Math.round(14 * sc);
    } else if (wingMode === 'tempest') {
      j1x = rootX - Math.round(12 * sc); j1y = rootY - Math.round(12 * sc);
      j2x = rootX - Math.round(26 * sc); j2y = rootY - Math.round(20 * sc);
      tipX = rootX - Math.round(42 * sc); tipY = rootY - Math.round(17 * sc);
    } else if (wingMode === 'folded') {
      j1x = rootX - Math.round(9 * sc);  j1y = rootY - Math.round(4 * sc);
      j2x = rootX - Math.round(20 * sc); j2y = rootY - Math.round(1 * sc);
      tipX = rootX - Math.round(30 * sc); tipY = rootY + Math.round(4 * sc);
    } else {
      j1x = rootX - Math.round(10 * sc); j1y = rootY - Math.round(9 * sc);
      j2x = rootX - Math.round(23 * sc); j2y = rootY - Math.round(16 * sc);
      tipX = rootX - Math.round(38 * sc); tipY = rootY - Math.round(12 * sc);
    }

    j1x = clamp(j1x, 5, CELL_W - 4);   j1y = clamp(j1y, 4, CELL_H - 9);
    j2x = clamp(j2x, 4, CELL_W - 4);   j2y = clamp(j2y, 3, CELL_H - 9);
    tipX = clamp(tipX, 3, CELL_W - 4); tipY = clamp(tipY, 2, CELL_H - 9);

    // 1. Tầng lông sơ cấp tách ngọn bản lớn (7 phiến lông bão tố)
    const primCount = isBaby ? 5 : 7;
    for (let i = 0; i < primCount; i++) {
      const t = i / Math.max(1, primCount - 1);
      const sx = Math.round(j2x + (tipX - j2x) * t);
      const sy = Math.round(j2y + (tipY - j2y) * t);
      const drop = Math.round((11 - i * 0.9) * sc);
      const back = Math.round((5 + i * 1.2) * sc);
      const ex = clamp(sx - back, 2, CELL_W - 3);
      const ey = clamp(sy + drop, 2, CELL_H - 6);

      const steps = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1);
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const fx = Math.round(sx + (ex - sx) * f);
        const fy = Math.round(sy + (ey - sy) * f);
        const col = f > 0.80 ? aTip : (f > 0.45 ? cMid : cBase);
        px(ctx, fx, fy, 2, 2, col);
      }
    }

    // 2. Tầng lông thứ cấp xếp lớp mái ngói + vạch vàng hổ phách
    const secCount = isBaby ? 5 : 7;
    for (let i = 0; i < secCount; i++) {
      const t = i / Math.max(1, secCount - 1);
      const sx = Math.round(rootX + (j2x - rootX) * t);
      const sy = Math.round(rootY + (j2y - rootY) * t);
      const len = Math.round((12 - i * 0.5) * sc);
      px(ctx, clamp(sx - 2, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 7), 4, len, i % 2 === 0 ? cBase : cMid);
      px(ctx, clamp(sx - 2, 2, CELL_W - 4), clamp(sy + len - 2, 2, CELL_H - 6), 4, 2, cDeep);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy + 1, 2, CELL_H - 7), 3, 2, aBase);
    }

    // 3. Khung xương bờ cánh 3 khớp vạm vỡ
    drawTaperedBand(ctx, rootX, rootY, isBaby ? 2 : 3, j1x, j1y, isBaby ? 2 : 3, plumTones, isFar);
    drawTaperedBand(ctx, j1x, j1y, isBaby ? 2 : 3, j2x, j2y, 2, plumTones, isFar);
    drawTaperedBand(ctx, j2x, j2y, 2, tipX, tipY, 1, plumTones, isFar);
    px(ctx, j2x, Math.max(2, j2y - 2), 4, 2, cRim);
  }

  // ---- VẼ CÁNH ROC 3 KHỚP SẢI RỘNG ĐỐI XỨNG (GÓC TRƯỚC / SAU) ----
  function drawRocWingSpread(ctx, rootX, rootY, sideSign, wingMode, plumTones, amberTones, elemGlow, isBaby) {
    const cRim = plumTones.rimHighlight;
    const cBase = plumTones.base;
    const cMid = plumTones.midShadow;
    const cDeep = plumTones.deep;
    const aBase = amberTones.base;
    const aTip = elemGlow || amberTones.rimHighlight;

    const sc = isBaby ? 0.66 : 1.0;
    let j1x, j1y, j2x, j2y, tipX, tipY;

    if (wingMode === 'up') {
      j1x = rootX + sideSign * Math.round(13 * sc); j1y = rootY - Math.round(12 * sc);
      j2x = rootX + sideSign * Math.round(28 * sc); j2y = rootY - Math.round(19 * sc);
      tipX = rootX + sideSign * Math.round(41 * sc); tipY = rootY - Math.round(15 * sc);
    } else if (wingMode === 'down') {
      j1x = rootX + sideSign * Math.round(14 * sc); j1y = rootY + Math.round(3 * sc);
      j2x = rootX + sideSign * Math.round(29 * sc); j2y = rootY + Math.round(9 * sc);
      tipX = rootX + sideSign * Math.round(41 * sc); tipY = rootY + Math.round(15 * sc);
    } else if (wingMode === 'tempest') {
      j1x = rootX + sideSign * Math.round(14 * sc); j1y = rootY - Math.round(14 * sc);
      j2x = rootX + sideSign * Math.round(30 * sc); j2y = rootY - Math.round(21 * sc);
      tipX = rootX + sideSign * Math.round(42 * sc); tipY = rootY - Math.round(7 * sc);
    } else if (wingMode === 'folded') {
      j1x = rootX + sideSign * Math.round(9 * sc);  j1y = rootY - Math.round(3 * sc);
      j2x = rootX + sideSign * Math.round(15 * sc); j2y = rootY + Math.round(4 * sc);
      tipX = rootX + sideSign * Math.round(18 * sc); tipY = rootY + Math.round(12 * sc);
    } else {
      j1x = rootX + sideSign * Math.round(13 * sc); j1y = rootY - Math.round(7 * sc);
      j2x = rootX + sideSign * Math.round(28 * sc); j2y = rootY - Math.round(12 * sc);
      tipX = rootX + sideSign * Math.round(41 * sc); tipY = rootY - Math.round(4 * sc);
    }

    j1x = clamp(j1x, 4, CELL_W - 5);   j1y = clamp(j1y, 4, CELL_H - 9);
    j2x = clamp(j2x, 3, CELL_W - 4);   j2y = clamp(j2y, 3, CELL_H - 9);
    tipX = clamp(tipX, 2, CELL_W - 3); tipY = clamp(tipY, 3, CELL_H - 9);

    // 1. Lông sơ cấp tách ngọn
    const primCount = isBaby ? 5 : 7;
    for (let i = 0; i < primCount; i++) {
      const t = i / Math.max(1, primCount - 1);
      const sx = Math.round(j2x + (tipX - j2x) * t);
      const sy = Math.round(j2y + (tipY - j2y) * t);
      const drop = Math.round((12 - i * 1.1) * sc);
      const outX = Math.round(sideSign * (2 + i * 0.7) * sc);
      const ex = clamp(sx + outX, 2, CELL_W - 3);
      const ey = clamp(sy + drop, 3, CELL_H - 6);

      const steps = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1);
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const fx = Math.round(sx + (ex - sx) * f);
        const fy = Math.round(sy + (ey - sy) * f);
        px(ctx, fx, fy, 2, 2, f > 0.78 ? aTip : (f > 0.45 ? cMid : cBase));
      }
    }

    // 2. Lông thứ cấp xếp mái ngói
    const secCount = isBaby ? 5 : 7;
    for (let i = 0; i < secCount; i++) {
      const t = i / Math.max(1, secCount - 1);
      const sx = Math.round(rootX + (j2x - rootX) * t);
      const sy = Math.round(rootY + (j2y - rootY) * t);
      const len = Math.round((12 - i * 0.4) * sc);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 7), 4, len, i % 2 === 0 ? cBase : cMid);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy + len - 2, 2, CELL_H - 6), 4, 2, cDeep);
      px(ctx, clamp(sx - 1, 2, CELL_W - 4), clamp(sy + 1, 2, CELL_H - 7), 3, 2, aBase);
    }

    // 3. Xương bờ cánh 3 khớp
    drawTaperedBand(ctx, rootX, rootY, 3, j1x, j1y, 2, plumTones, false);
    drawTaperedBand(ctx, j1x, j1y, 2, j2x, j2y, 2, plumTones, false);
    drawTaperedBand(ctx, j2x, j2y, 2, tipX, tipY, 1, plumTones, false);
    px(ctx, clamp(j2x - 1, 2, CELL_W - 4), Math.max(2, j2y - 2), 4, 2, cRim);
  }

  // ---- VẼ CHÂN VUỐT QUẮP CHIM SĂN MỒI CỦA QUÁI ĐIỂU ROC (KHỚP GẤP TỰ NHIÊN / GẬP GỌN KHI BAY) ----
  function drawTitanTalonLeg(ctx, hipX, hipY, footX, footY, plumTones, amberTones, clawColor, isFar, isFlying, viewMode) {
    const cThigh = isFar ? plumTones.farBase : plumTones.base;
    const cThighMid = isFar ? plumTones.farMidShadow : plumTones.midShadow;
    const cThighDeep = isFar ? plumTones.farDeep : plumTones.deep;
    const cThighRim = isFar ? plumTones.farRim : plumTones.rimHighlight;
    const cShank = isFar ? amberTones.farBase : amberTones.base;
    const cShankMid = isFar ? amberTones.farMidShadow : amberTones.midShadow;
    const cShankRim = isFar ? amberTones.farRim : amberTones.rimHighlight;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;
    const cClawTip = isFar ? cClaw : '#fff0cc';
    const mode = viewMode || 'side';

    // === TRẠNG THÁI ĐANG BAY (KHÔNG LANDED): GẬP GỌN 2 CHÂN VUỐT RA SAU THÂN ===
    if (isFlying) {
      if (mode === 'side') {
        // Đùi lông vũ kéo xuôi ra sau thân
        px(ctx, hipX - 5, hipY - 1, 9, 5, cThigh);
        px(ctx, hipX - 4, hipY - 1, 5, 2, cThighRim);
        px(ctx, hipX - 7, hipY + 2, 7, 4, cThighMid);
        // Khớp cổ chân gập gọn sát bụng sau
        const hockX = hipX - 8;
        const hockY = hipY + 5;
        px(ctx, hockX - 1, hockY - 1, 4, 3, cShankMid);
        px(ctx, hockX, hockY - 1, 2, 1, cShankRim);
        // Ống chân ngắn ép ngang ra sau thân (không thõng thẳng xuống)
        px(ctx, hockX - 6, hockY + 1, 7, 3, cShank);
        px(ctx, hockX - 5, hockY + 1, 5, 1, cShankRim);
        // 3 ngón trước + 1 ngón sau khép gọn ôm vuốt quắp về phía đuôi
        const talonX = hockX - 7;
        const talonY = hockY + 1;
        px(ctx, talonX - 3, talonY, 4, 2, cShank);       // Ngón giữa khép sau
        px(ctx, talonX - 5, talonY + 1, 3, 2, cClaw);    // Vuốt giữa cong
        px(ctx, talonX - 2, talonY + 2, 3, 2, cShankMid);// Ngón ngoài khép gọn
        px(ctx, talonX - 4, talonY + 3, 2, 2, cClaw);    // Vuốt ngoài
        px(ctx, talonX - 1, talonY - 1, 3, 1, cShankRim);// Ngón trong
        px(ctx, talonX - 3, talonY - 1, 2, 1, cClawTip);
        px(ctx, talonX + 1, talonY + 3, 2, 2, cClaw);    // Ngón sau (hallux) gập khít
        return;
      }

      // Góc trước / sau khi đang bay: gập sát gọn hai chân vuốt dưới bụng
      const sideSign = footX < Math.floor(CELL_W * 0.5) ? -1 : 1;
      px(ctx, hipX - 4, hipY - 1, 8, 5, cThigh);
      px(ctx, hipX - 3, hipY - 1, 4, 2, cThighRim);
      px(ctx, hipX - 3 + sideSign, hipY + 3, 6, 3, cThighMid);
      const tuckX = hipX + sideSign;
      const tuckY = hipY + 6;
      px(ctx, tuckX - 3, tuckY, 6, 3, cShank);
      px(ctx, tuckX - 2, tuckY, 3, 1, cShankRim);
      // 3 ngón vuốt co gọn ôm vào bụng
      px(ctx, tuckX - 4, tuckY + 2, 2, 2, cClaw);
      px(ctx, tuckX - 1, tuckY + 3, 2, 2, cClaw);
      px(ctx, tuckX + 2, tuckY + 2, 2, 2, cClaw);
      px(ctx, tuckX - 1, tuckY + 2, 2, 1, cClawTip);
      return;
    }

    // === TRẠNG THÁI ĐẬU / ĐỨNG ĐẤT (LANDED): ĐÙI PHỦ LÔNG + KHỚP CỔ CHÂN GẤP GÓC + 3 NGÓN TRƯỚC & 1 NGÓN SAU ===
    const totalH = Math.max(10, footY - hipY);
    const thighH = Math.max(6, Math.round(totalH * 0.52)); // Phủ lông đùi sâu giúp rút ngắn ống chân tự nhiên

    if (mode === 'side') {
      // 1. Khớp đùi phủ lông vũ dày kiểu "quần lông" chim săn mồi, nghiêng nhẹ ra sau về khớp cổ chân
      const hockX = hipX - 3;
      const hockY = hipY + thighH;
      for (let i = 0; i <= thighH; i++) {
        const f = i / Math.max(1, thighH);
        const cx = Math.round(hipX + (hockX - hipX) * f);
        const w = Math.max(4, Math.round(9 - f * 4));
        const x0 = cx - Math.floor(w * 0.5);
        px(ctx, x0, hipY + i, w, 1, f > 0.65 ? cThighMid : cThigh);
        if (w >= 5) {
          px(ctx, x0 + w - 2, hipY + i, 2, 1, cThighRim);
          px(ctx, x0, hipY + i, 1, 1, cThighDeep);
        }
      }
      // Viền chùm lông phủ cổ chân (tạo chuyển tiếp mềm từ đùi lông sang ống chân vảy)
      px(ctx, hockX - 3, hockY - 2, 6, 2, cThighMid);
      px(ctx, hockX - 2, hockY - 1, 4, 2, cThighDeep);

      // 2. Khớp cổ chân (hock) gấp góc rõ nét & ống chân vảy vàng ngắn nghiêng chéo về trước
      const ankleY = hockY + 1;
      const footTopY = Math.max(ankleY + 2, footY - 2);
      const shankSpan = Math.max(2, footTopY - ankleY);
      // Củ khớp cổ chân gấp ra sau
      px(ctx, hockX - 2, hockY, 4, 3, cShankMid);
      px(ctx, hockX, hockY, 2, 2, cShank);
      // Ống chân ngắn chéo từ (hockX, ankleY) tới (footX, footTopY)
      for (let i = 0; i <= shankSpan; i++) {
        const f = i / shankSpan;
        const sx = Math.round(hockX + (footX - hockX) * f);
        const sy = ankleY + i;
        px(ctx, sx - 1, sy, 3, 1, cShank);
        px(ctx, sx + 1, sy, 1, 1, cShankRim);
        if (i % 2 === 1) px(ctx, sx - 1, sy, 1, 1, cShankMid); // Ngấn vảy chân chim săn mồi
      }

      // 3. Bàn chân & 4 ngón bám phẳng mặt đất (3 ngón trước tách rõ + 1 ngón sau hallux)
      px(ctx, footX - 2, footY - 2, 5, 2, cShank);         // Đệm bàn chân
      px(ctx, footX - 1, footY - 2, 3, 1, cShankRim);

      // 1 ngón sau (hallux) vươn ngang ra sau bám phẳng mặt đất
      px(ctx, footX - 6, footY - 1, 4, 2, cShankMid);
      px(ctx, footX - 5, footY - 1, 3, 1, cShank);
      px(ctx, footX - 8, footY - 1, 2, 2, cClaw);
      px(ctx, footX - 9, footY, 1, 1, cClaw);

      // 3 ngón trước tách bậc rõ rệt bám sát đường footY (FOOT_Y = CELL_H - 2)
      // Ngón trong (hơi cao trên cùng)
      px(ctx, footX + 2, footY - 2, 3, 1, cShankRim);
      px(ctx, footX + 5, footY - 2, 2, 2, cClaw);
      // Ngón giữa (dài nhất, vuốt cong sắc bén)
      px(ctx, footX + 2, footY - 1, 5, 2, cShank);
      px(ctx, footX + 3, footY - 1, 3, 1, cShankRim);
      px(ctx, footX + 7, footY - 1, 3, 2, cClaw);
      px(ctx, footX + 9, footY, 1, 1, cClawTip);
      // Ngón ngoài (bám thấp sát nền)
      px(ctx, footX + 1, footY, 4, 1, cShankMid);
      px(ctx, footX + 5, footY, 2, 1, cClaw);
      return;
    }

    // Góc trước / sau (front / back) khi đậu đất: đùi lông nở nhẹ ra ngoài, cổ chân gấp vào trong, 3 ngón trước xòe + 1 ngón sau
    const sideSign = footX < Math.floor(CELL_W * 0.5) ? -1 : 1;
    const hockX = hipX + sideSign * 2;
    const hockY = hipY + thighH;

    // 1. Đùi phủ lông vũ vạm vỡ thuôn xuống khớp cổ chân
    for (let i = 0; i <= thighH; i++) {
      const f = i / Math.max(1, thighH);
      const cx = Math.round(hipX + (hockX - hipX) * f);
      const w = Math.max(4, Math.round(8 - f * 3));
      const x0 = cx - Math.floor(w * 0.5);
      px(ctx, x0, hipY + i, w, 1, f > 0.65 ? cThighMid : cThigh);
      if (w >= 5) px(ctx, x0 + 1, hipY + i, 2, 1, cThighRim);
    }
    px(ctx, hockX - 2, hockY - 1, 5, 2, cThighDeep);

    // 2. Khớp cổ chân gấp góc tự nhiên & ống chân vảy vàng ngắn hướng vào bàn chân
    const ankleY = hockY + 1;
    const footTopY = Math.max(ankleY + 2, footY - 2);
    const shankSpan = Math.max(2, footTopY - ankleY);
    px(ctx, hockX - 2, hockY, 4, 2, cShankMid);
    for (let i = 0; i <= shankSpan; i++) {
      const f = i / shankSpan;
      const sx = Math.round(hockX + (footX - hockX) * f);
      const sy = ankleY + i;
      px(ctx, sx - 1, sy, 3, 1, cShank);
      px(ctx, sx, sy, 1, 1, cShankRim);
    }

    // 3. Bàn chân & 3 ngón trước xòe rộng + 1 ngón sau bám phẳng mặt đất
    px(ctx, footX - 2, footY - 2, 5, 2, cShank);
    // 1 ngón sau (hallux) chĩa vào trong/sau
    px(ctx, footX - sideSign * 3, footY - 2, 2, 2, cShankMid);
    px(ctx, footX - sideSign * 4, footY - 1, 2, 2, cClaw);
    // 3 ngón trước xòe đối xứng chạm phẳng footY
    px(ctx, footX - 5, footY - 1, 3, 2, cShank);
    px(ctx, footX - 6, footY, 2, 1, cClaw);        // Ngón trái
    px(ctx, footX - 1, footY - 1, 3, 2, cShankRim);
    px(ctx, footX - 1, footY, 3, 1, cClaw);        // Ngón giữa
    px(ctx, footX, footY, 1, 1, cClawTip);
    px(ctx, footX + 2, footY - 1, 3, 2, cShank);
    px(ctx, footX + 4, footY, 2, 1, cClaw);        // Ngón phải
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
    else if (pose === 'attack') { str = 1; breathY = 1; wingMode = 'tempest'; }
    else if (pose === 'sleep') { isSleep = true; breathY = 0; wingMode = 'folded'; }

    return { walkPhase, breathY, str, isSleep, wingMode };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { plumTones, collarTones, amberTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 68 -> outline ở 69 -> footGap = 0

    // ---- TƯ THẾ NGỦ (SLEEP — XẾP CÁNH BÃO TỐ NHƯ ÁO CHOÀNG CHẠM ĐẤT) ----
    if (isSleep) {
      const baseY = FOOT_Y - 10;
      // Đuôi quạt rộng trải sát đất
      px(ctx, 11, FOOT_Y - 5, 19, 5, plumTones.midShadow);
      px(ctx, 10, FOOT_Y - 4, 4, 4, amberTones.base);
      // Thân khổng lồ nằm gọn chạm FOOT_Y = 68
      drawVolumetricEllipse(ctx, 48, baseY, 19, 10, plumTones, bellyColor, false);
      px(ctx, 41, FOOT_Y - 3, 15, 4, amberTones.midShadow);
      px(ctx, 54, FOOT_Y - 1, 4, 2, clawColor);

      drawRocWingSide(ctx, 55, baseY - 4, 'folded', plumTones, amberTones, elemGlow, isBaby, false);

      // Cổ xù & đầu Roc gối nghỉ
      drawVolumetricEllipse(ctx, 64, baseY - 2, 7, 7, collarTones, null, false);
      px(ctx, 66, baseY - 6, 12, 9, plumTones.base);
      px(ctx, 77, baseY - 3, 7, 4, amberTones.base);
      px(ctx, 81, baseY, 3, 3, amberTones.midShadow);
      px(ctx, 71, baseY - 2, 4, 1, pal.outline || '#140e1c'); // Mắt nhắm
      return;
    }

    // ---- TƯ THẾ ĐỨNG / BAY / BÃO TỐ SẢI CÁNH ROC ----
    const bodyY = (isBaby ? 43 : 39) + breathY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. CÁNH PHÍA XA (FAR WING — tối hơn 21%, lệch +6px sang phải & cao hơn 2px)
    drawRocWingSide(ctx, 57 + lungeX, bodyY - 7, wingMode, plumTones, amberTones, elemGlow, isBaby, true);

    // 2. CHÂN VUỐT PHÍA XA (FAR LEG — tối hơn 21%, lệch +6px; gập gọn khi bay)
    const isFlying = (pal && typeof pal.landed === 'boolean')
      ? !pal.landed
      : (pal && typeof pal.isFly === 'boolean')
        ? pal.isFly
        : (wingMode === 'up' || wingMode === 'down' || wingMode === 'tempest');
    const stride = walkPhase * 5;
    const nearLegX = 48 + lungeX;
    const farLegX = nearLegX + 6;
    const farLift = walkPhase > 0 ? 4 : 0;
    const nearLift = walkPhase < 0 ? 4 : 0;
    const atkLift = str > 0 ? 5 : 0;

    drawTitanTalonLeg(ctx, farLegX, bodyY + 6, clamp(farLegX + stride + (str > 0 ? 5 : 0), 42, 70), FOOT_Y - farLift - atkLift, plumTones, amberTones, clawColor, true, isFlying, 'side');

    // 3. ĐUÔI QUẠT BẢN RỘNG XẾP 5 LÔNG LÁI (Bên trái)
    const tailY = bodyY + 2 + walkPhase * 2 + (str > 0 ? -3 : 0);
    const tailW = isBaby ? 15 : 22;
    for (let f = 0; f < 4; f++) {
      const tx = clamp(34 + lungeX - tailW + f * 2, 4, CELL_W - 10);
      const ty = clamp(tailY - 4 + f * 3, 14, FOOT_Y - 6);
      px(ctx, tx, ty, tailW - f * 2, 3, f % 2 === 0 ? plumTones.base : plumTones.midShadow);
      px(ctx, tx, ty, 3, 3, elemGlow || amberTones.base); // Dải viền chóp đuôi vàng hổ phách
    }

    // 4. THÂN ĐỒ SỘ & NGỰC QUÁI ĐIỂU 4 SẮC ĐỘ + CỔ LÔNG XÙ VƯƠNG GIẢ
    const bodyRx = isBaby ? 14 : 18;
    const bodyRy = isBaby ? 10 : 12;
    drawVolumetricEllipse(ctx, 50 + lungeX, bodyY, bodyRx, bodyRy, plumTones, bellyColor, false);
    // Vạt lông ức sáng & vòng cổ lông xù dày oai vệ
    drawVolumetricEllipse(ctx, 60 + lungeX, bodyY - 3, isBaby ? 9 : 11, isBaby ? 8 : 10, collarTones, null, false);
    for (let cy = bodyY - 8; cy <= bodyY + 4; cy += 3) {
      px(ctx, 50 + lungeX + (cy % 2), cy, 4, 2, collarTones.midShadow);
      px(ctx, 52 + lungeX, cy, 3, 2, collarTones.base);
    }

    // 5. CHÂN VUỐT PHÍA GẦN (NEAR TITAN TALON — chạm đất 0px khi đậu, gập gọn khi bay)
    drawTitanTalonLeg(ctx, nearLegX, bodyY + 6, clamp(nearLegX - stride + (str > 0 ? 6 : 0), 34, 65), FOOT_Y - nearLift - atkLift, plumTones, amberTones, clawColor, false, isFlying, 'side');

    // 6. CÁNH PHÍA GẦN (NEAR 3-JOINT STORM WING — sắc nét nhất)
    drawRocWingSide(ctx, 51 + lungeX, bodyY - 5, wingMode, plumTones, amberTones, elemGlow, isBaby, false);

    // 7. ĐẦU QUÁI ĐIỂU ROC, MÀO VƯƠNG MẠO KÉP & MỎ KHOẰM KHỔNG LỒ
    const headX = Math.min(72, 65 + lungeX + (str > 0 ? 2 : 0));
    const headY = Math.max(9, bodyY - (isBaby ? 16 : 20) + (str > 0 ? 3 : 0));

    drawTaperedBand(ctx, 61 + lungeX, bodyY - 6, isBaby ? 5 : 7, headX + 3, headY + 8, isBaby ? 4 : 5, collarTones, false);

    const hw = isBaby ? 11 : 13;
    px(ctx, headX, headY + 1, hw, 10, plumTones.base);
    px(ctx, headX + 1, headY, hw - 2, 2, plumTones.rimHighlight);
    px(ctx, headX + 2, headY + 8, hw - 3, 3, collarTones.base); // Cằm lông xù

    // Mào vương mạo lông kép vút ngược (đực ♂ to dày ánh vàng hổ phách)
    const crestLen = isBaby ? 4 : (isMale ? 10 : 7);
    px(ctx, headX - crestLen + 3, Math.max(2, headY - 3), crestLen, 3, plumTones.base);
    px(ctx, headX - crestLen + 2, Math.max(2, headY - 4), Math.max(3, crestLen - 3), 2, elemGlow || amberTones.rimHighlight);
    px(ctx, headX - crestLen + 1, Math.max(4, headY), crestLen - 1, 2, plumTones.midShadow);

    // Mỏ khoằm khổng lồ bẻ gãy giáp (vàng hổ phách + chóp thép đen)
    const beakX = headX + hw - 1;
    const beakY = headY + 3;
    const beakW = isBaby ? 6 : 9;
    px(ctx, beakX, beakY, beakW, 4, amberTones.base);
    px(ctx, beakX, beakY, beakW - 1, 1, amberTones.rimHighlight);
    px(ctx, beakX + beakW - 3, beakY + 3, 3, 4, amberTones.midShadow);
    px(ctx, beakX + beakW - 2, beakY + 6, 2, 2, '#241c2e'); // Chóp móc sắc đen
    if (str > 0) {
      px(ctx, beakX, beakY + 4, beakW - 2, 3, '#7d1e2b');
      px(ctx, beakX, beakY + 7, beakW - 3, 1, amberTones.midShadow);
    } else {
      px(ctx, beakX, beakY + 4, beakW - 3, 1, amberTones.deep);
    }

    // Mắt chúa tể bầu trời hoặc long lanh con non
    const eyeX = headX + 6;
    const eyeY = headY + 4;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#140e1c');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, '#ffdf85');
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#e896b0');
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#140e1c');
      px(ctx, eyeX + 1, eyeY, 2, 2, elemGlow || amberTones.rimHighlight);
      px(ctx, eyeX + 1, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX - 1, eyeY - 1, 5, 1, plumTones.deep); // Mày dữ tợn
    }

    // Vệt gió bão lốc xoáy khi tấn công (0% shadowBlur)
    if (str > 0) {
      const fxCol = elemGlow || '#e6dcff';
      px(ctx, Math.min(CELL_W - 8, beakX + 3), Math.max(4, beakY - 4), 6, 1, fxCol);
      px(ctx, Math.min(CELL_W - 7, farLegX + 7), Math.min(FOOT_Y - 6, FOOT_Y - 9), 5, 1, amberTones.rimHighlight);
      px(ctx, Math.min(CELL_W - 6, farLegX + 8), Math.min(FOOT_Y - 3, FOOT_Y - 6), 5, 1, fxCol);
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — SẢI CÁNH KHỔNG LỒ CHE BẦU TRỜI, ĐẦU ĐÈ TRƯỚC MŨI YÊN)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { plumTones, collarTones, amberTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 48
    const FOOT_Y = CELL_H - 2;           // 68

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 12, 16, 10, plumTones, bellyColor, false);
      drawRocWingSpread(ctx, cx - 11, FOOT_Y - 14, -1, 'folded', plumTones, amberTones, elemGlow, isBaby);
      drawRocWingSpread(ctx, cx + 11, FOOT_Y - 14, 1, 'folded', plumTones, amberTones, elemGlow, isBaby);
      px(ctx, cx - 10, FOOT_Y - 3, 8, 4, amberTones.base);
      px(ctx, cx + 2, FOOT_Y - 3, 8, 4, amberTones.base);
      px(ctx, cx - 7, FOOT_Y - 16, 14, 10, plumTones.base);
      px(ctx, cx - 2, FOOT_Y - 9, 4, 5, amberTones.base);
      px(ctx, cx - 5, FOOT_Y - 12, 3, 1, pal.outline || '#140e1c');
      px(ctx, cx + 2, FOOT_Y - 12, 3, 1, pal.outline || '#140e1c');
      return;
    }

    const bodyY = (isBaby ? 42 : 38) + breathY;

    // 1. Sải cánh 3 khớp khổng lồ hai bên
    drawRocWingSpread(ctx, cx - 10, bodyY - 6, -1, wingMode, plumTones, amberTones, elemGlow, isBaby);
    drawRocWingSpread(ctx, cx + 10, bodyY - 6, 1, wingMode, plumTones, amberTones, elemGlow, isBaby);

    // 2. Thân & cổ lông xù oai phong
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 11 : 14, isBaby ? 11 : 13, plumTones, bellyColor, false);
    drawVolumetricEllipse(ctx, cx, bodyY - 3, isBaby ? 10 : 12, isBaby ? 7 : 8, collarTones, null, false);

    // 3. Cặp chân vuốt quắp chim săn mồi chạm đất 0px khi đậu, gập gọn dưới bụng khi bay
    const isFlying = (pal && typeof pal.landed === 'boolean')
      ? !pal.landed
      : (pal && typeof pal.isFly === 'boolean')
        ? pal.isFly
        : (wingMode === 'up' || wingMode === 'down' || wingMode === 'tempest');
    const leftLift = walkPhase > 0 ? 4 : 0;
    const rightLift = walkPhase < 0 ? 4 : 0;
    const atkLift = str > 0 ? 4 : 0;
    drawTitanTalonLeg(ctx, cx - 8, bodyY + 7, cx - 9, FOOT_Y - leftLift - atkLift, plumTones, amberTones, clawColor, false, isFlying, 'front');
    drawTitanTalonLeg(ctx, cx + 8, bodyY + 7, cx + 9, FOOT_Y - rightLift - atkLift, plumTones, amberTones, clawColor, false, isFlying, 'front');

    // 4. Đầu Quái Điểu Roc chính diện + mào kép + mỏ khoằm lớn
    const headY = Math.max(7, bodyY - (isBaby ? 17 : 21) + (str > 0 ? 3 : 0));
    const hw = isBaby ? 13 : 15;
    px(ctx, cx - Math.floor(hw * 0.5), headY + 1, hw, 11, plumTones.base);
    px(ctx, cx - Math.floor(hw * 0.5) + 1, headY, hw - 2, 2, plumTones.rimHighlight);

    // Mào vương mạo kép đối xứng
    const earH = isBaby ? 3 : (isMale ? 6 : 4);
    const earY = Math.max(1, headY - earH + 2);
    px(ctx, cx - 9, earY, 4, earH, plumTones.base);
    px(ctx, cx + 5, earY, 4, earH, plumTones.base);
    px(ctx, cx - 9, earY, 2, 1, elemGlow || amberTones.rimHighlight);
    px(ctx, cx + 7, earY, 2, 1, elemGlow || amberTones.rimHighlight);

    // Mắt
    const eyeY = headY + 4;
    if (isBaby) {
      px(ctx, cx - 5, eyeY, 3, 3, '#140e1c'); px(ctx, cx - 5, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 2, eyeY, 3, 3, '#140e1c'); px(ctx, cx + 2, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 6, eyeY + 3, 2, 1, '#e896b0');
      px(ctx, cx + 4, eyeY + 3, 2, 1, '#e896b0');
    } else {
      const iris = elemGlow || amberTones.rimHighlight;
      px(ctx, cx - 6, eyeY, 3, 2, '#140e1c'); px(ctx, cx - 5, eyeY, 2, 2, iris);
      px(ctx, cx + 3, eyeY, 3, 2, '#140e1c'); px(ctx, cx + 3, eyeY, 2, 2, iris);
      px(ctx, cx - 6, eyeY - 1, 4, 1, plumTones.deep);
      px(ctx, cx + 2, eyeY - 1, 4, 1, plumTones.deep);
    }

    // Mỏ khoằm lớn chính diện
    px(ctx, cx - 3, headY + 6, 6, 5, amberTones.base);
    px(ctx, cx - 2, headY + 6, 4, 1, amberTones.rimHighlight);
    px(ctx, cx - 2, headY + 11, 4, 3, '#241c2e');
    if (str > 0) px(ctx, cx - 2, headY + 10, 4, 2, '#7d1e2b');
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN GIỮA LƯNG, CÁNH 3 KHỚP SẢI RỘNG & ĐUÔI QUẠT BẢN LỚN)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { plumTones, collarTones, amberTones, bellyColor, clawColor, elemGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep, wingMode } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 48
    const FOOT_Y = CELL_H - 2;           // 68

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 12, 16, 10, plumTones, bellyColor, false);
      drawRocWingSpread(ctx, cx - 11, FOOT_Y - 14, -1, 'folded', plumTones, amberTones, elemGlow, isBaby);
      drawRocWingSpread(ctx, cx + 11, FOOT_Y - 14, 1, 'folded', plumTones, amberTones, elemGlow, isBaby);
      px(ctx, cx - 7, FOOT_Y - 5, 14, 5, plumTones.midShadow);
      return;
    }

    const bodyY = (isBaby ? 42 : 38) + breathY;

    // 1. Gáy & mào vương mạo kép phía trên
    const headY = Math.max(7, bodyY - (isBaby ? 17 : 21) + (str > 0 ? 2 : 0));
    px(ctx, cx - 6, headY + 1, 12, 11, plumTones.base);
    px(ctx, cx - 5, headY, 10, 2, plumTones.rimHighlight);
    const earH = isBaby ? 3 : (isMale ? 6 : 4);
    const earY = Math.max(1, headY - earH + 2);
    px(ctx, cx - 9, earY, 4, earH, plumTones.base);
    px(ctx, cx + 5, earY, 4, earH, plumTones.base);

    // 2. Sải cánh 3 khớp khổng lồ
    drawRocWingSpread(ctx, cx - 10, bodyY - 6, -1, wingMode, plumTones, amberTones, elemGlow, isBaby);
    drawRocWingSpread(ctx, cx + 10, bodyY - 6, 1, wingMode, plumTones, amberTones, elemGlow, isBaby);

    // 3. Thân lưng rộng (yên cưỡi đặt gọn giữa lưng)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 11 : 14, isBaby ? 11 : 13, plumTones, null, false);
    px(ctx, cx - 9, bodyY - 10, 18, 4, collarTones.base);

    // 4. Hai chân vuốt chim săn mồi chạm đất 0px khi đậu, gập gọn khi bay
    const isFlying = (pal && typeof pal.landed === 'boolean')
      ? !pal.landed
      : (pal && typeof pal.isFly === 'boolean')
        ? pal.isFly
        : (wingMode === 'up' || wingMode === 'down' || wingMode === 'tempest');
    const leftLift = walkPhase < 0 ? 4 : 0;
    const rightLift = walkPhase > 0 ? 4 : 0;
    drawTitanTalonLeg(ctx, cx - 8, bodyY + 7, cx - 9, FOOT_Y - leftLift, plumTones, amberTones, clawColor, false, isFlying, 'back');
    drawTitanTalonLeg(ctx, cx + 8, bodyY + 7, cx + 9, FOOT_Y - rightLift, plumTones, amberTones, clawColor, false, isFlying, 'back');

    // 5. Đuôi quạt bản rộng 5 lông lái xòe phía sau
    const swing = str > 0 ? 6 : (walkPhase * 3);
    const tailTop = bodyY + 8;
    const tailH = isBaby ? 13 : 18;
    for (let f = -2; f <= 2; f++) {
      const fx = clamp(cx + f * 4 + Math.round(swing * 0.5), 10, CELL_W - 14);
      const fh = tailH - Math.abs(f) * 2;
      const ey = Math.min(FOOT_Y - 2, tailTop + fh);
      px(ctx, fx - 2, tailTop, 4, ey - tailTop, f % 2 === 0 ? plumTones.base : plumTones.midShadow);
      px(ctx, fx - 2, ey - 3, 4, 3, elemGlow || amberTones.base);
    }
  }

  // ============================================================================
  // 4. BẢNG MÀU HOÀNG HÔN ĐỘC BẢN ROC & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#4e415e';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#ffbf59';
    const isFemale = pal && pal.gender === 'F';

    // Bộ lông tím bão hoàng hôn (cái pha sắc oải hương sáng nhẹ, đực tím đậm uy nghi)
    const plumBase = isFemale ? mixHex(baseHex, '#6a5a80', 0.20) : baseHex;
    const plumTones = makeToneSet(plumBase, mixHex(plumBase, '#d4c7e8', 0.40), shadeHex(plumBase, 0.46));

    // Vòng cổ lông xù màu bạc-oải hương tương phản mạnh
    const collarBase = mixHex(plumBase, '#cfc6de', 0.58);
    const collarTones = makeToneSet(collarBase, '#f4f0fa', shadeHex(collarBase, 0.62));

    // Mỏ, chân vuốt & viền lông vàng hổ phách (#ffbf59)
    const amberTones = makeToneSet(accentHex, '#fff0b3', mixHex(accentHex, '#8f550d', 0.55));

    const bellyColor = mixHex(plumBase, '#b8aec7', 0.42);
    const clawColor = '#1f1926';
    const elemGlow = getElementGlow(pal && pal.elemId);

    return { plumTones, collarTones, amberTones, bellyColor, clawColor, elemGlow };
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
    id: 'roc',
    name: 'Quái Điểu Khổng Lồ Roc',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 2,
    isFly: true,
    isAquatic: false,
    touchRadius: 62,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.36,

    headAnchor: {
      right: pxToAnchor(72, 24),
      left:  pxToAnchor(CELL_W - 72, 24),
      down:  pxToAnchor(48, 24),
      up:    pxToAnchor(48, 20)
    },
    spineAnchor: {
      right: pxToAnchor(50, 32),
      left:  pxToAnchor(CELL_W - 50, 32),
      down:  pxToAnchor(48, 31),
      up:    pxToAnchor(48, 36)
    },
    saddleAnchor: {
      right: pxToAnchor(50, 32),
      left:  pxToAnchor(CELL_W - 50, 32),
      down:  pxToAnchor(48, 31),
      up:    pxToAnchor(48, 36)
    },
    mouthAnchor: {
      right: pxToAnchor(85, 25),
      left:  pxToAnchor(CELL_W - 85, 25),
      down:  pxToAnchor(48, 31),
      up:    pxToAnchor(48, 13)
    },
    muzzleAnchor: {
      right: pxToAnchor(85, 25),
      left:  pxToAnchor(CELL_W - 85, 25),
      down:  pxToAnchor(48, 31),
      up:    pxToAnchor(48, 13)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);