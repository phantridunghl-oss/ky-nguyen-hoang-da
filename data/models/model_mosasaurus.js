// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #64: MOSASAURUS
// File: data/models/model_mosasaurus.js
// Tham chiếu giải phẫu ARK / Thủy Long Mosasaurus (Bá chủ Biển Sâu sizeTier 4)
// - Khung chữ nhật trường mình thủy quái: 96x60 (display 176x110, ~2.45x Hero)
// - Thân thủy long khí động học xanh thâm hải (#184b6e) + sọc phát quang lam (#63e2ff) 4 sắc độ
// - Hàm nghiền nát đại dương đầy răng nanh hình nón, vây lưng răng cưa & đuôi 2 thùy hình lưỡi liềm
// - 4 mái chèo thủy lực vuốt chéo mượt (vây phía xa tối hơn 21%, lệch pha 5px)
// - Hỗ trợ Đực (♂) / Cái (♀), Con non (isBaby mắt long lanh) & Nguyên tố
// - Chuẩn neo yên 4 hướng, 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 96;
  const CELL_H = 60;
  const DISPLAY_W = 176;
  const DISPLAY_H = 110;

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
    if (!hex || typeof hex !== 'string') return { r: 24, g: 75, b: 110 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 24, g: 75, b: 110 };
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

  // Tạo bộ 4 sắc độ chuẩn + phiên bản vây xa tối hơn 21%
  function makeToneSet(baseHex, rimHint, deepHint) {
    const base = baseHex || '#184b6e';
    const rimHighlight = rimHint || mixHex(base, '#9ee6ff', 0.40);
    const midShadow = shadeHex(base, 0.74);
    const deep = deepHint || shadeHex(base, 0.46);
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

  function getAbyssGlow(elemId) {
    if (!elemId || elemId === 'ice') return '#63e2ff';
    if (elemId === 'fire') return '#ff8c3b';
    if (elemId === 'lightning') return '#ffe94d';
    if (elemId === 'poison') return '#7dff5c';
    return '#63e2ff';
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
      else if (t > 0.78) fill = bellyColor || cDeep;
      else if (t > 0.58) fill = cMid;

      px(ctx, x0, y, w, 1, fill);
      if (t >= 0.16 && t <= 0.30 && w >= 8) {
        px(ctx, x0 + 2, y, Math.max(2, Math.round(w * 0.55)), 1, cRim);
      }
      if (t > 0.66 && t <= 0.78 && bellyColor && w >= 6) {
        px(ctx, x0 + 2, y, w - 4, 1, bellyColor);
      }
    }
  }

  function drawTaperedBand(ctx, x0, y0, r0, x1, y1, r1, tones, bellyColor, isFar) {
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
    }
  }

  // ---- VẼ VÂY CHÈO THỦY LỰC VUỐT CHÉO MƯỢT (GÓC NGANG) ----
  // pal.animT (0..1) cho chuyển động liên tục; không truyền thì dùng 2 khung walk_a / walk_b
  let ANIM = null, PH = 0;
  function tri(ctx, a, b, c, col) {
    const P = [a, b, c];
    for (let y = Math.floor(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++) {
      const xs = [];
      P.forEach((p, i) => { const q = P[(i + 1) % 3], m = y + 0.5; if ((p[1] <= m) !== (q[1] <= m)) xs.push(p[0] + (m - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); });
      if (xs.length > 1) px(ctx, Math.min(...xs), y, Math.max(1, Math.abs(xs[1] - xs[0])), 1, col);
    }
  }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function line(ctx, a, b, w, col) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1; for (let i = 0; i <= n; i++) { const p = lerp(a, b, i / n); px(ctx, p[0], p[1], w, w, col); } }

  // Vây mái chèo liền phiến, quạt theo nhịp bơi (vây xa lệch pha)
  function paddle(ctx, r, tip, width, base, lead, trail, glow) {
    const dx = tip[0] - r[0], dy = tip[1] - r[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const at = (t, w) => [r[0] + dx * t + nx * w, r[1] + dy * t + ny * w];
    const a = at(0, width * 0.35), b = at(0, -width * 0.35), f = at(0.55, width * 0.7), g = at(0.5, -width * 0.4);
    tri(ctx, a, f, tip, base); tri(ctx, a, tip, b, base); tri(ctx, b, tip, g, base);
    line(ctx, a, f, 1, lead); line(ctx, f, tip, 1, lead); line(ctx, b, g, 1, trail); line(ctx, g, tip, 1, trail);
    if (glow) line(ctx, at(0.25, 0), at(0.65, 0), 1, glow);
  }
  function drawFlipperSide(ctx, rootX, rootY, len, width, sweepX, sweepY, t, glowCol, isFar) {
    const a = PH * (isFar ? -0.45 : 0.45), c = Math.cos(a), s = Math.sin(a);
    const tip = [clamp(rootX + sweepX * c - sweepY * s, 3, CELL_W - 4), clamp(rootY + sweepX * s + sweepY * c, 6, CELL_H - 3)];
    paddle(ctx, [rootX, rootY], tip, width, isFar ? t.farBase : t.base, isFar ? t.farRim : t.rimHighlight, isFar ? t.farDeep : t.deep, isFar ? null : glowCol);
  }

  // ---- VẼ VÂY CHÈO ĐỐI XỨNG (GÓC TRƯỚC / SAU) ----
  function drawFlipperSpread(ctx, rootX, rootY, sideSign, spanX, dropY, width, t, glowCol) {
    const tip = [clamp(rootX + sideSign * (spanX - Math.abs(PH) * 3), 2, CELL_W - 3), clamp(rootY + dropY + PH * 5, 6, CELL_H - 3)];
    paddle(ctx, [rootX, rootY], tip, width, t.base, t.rimHighlight, t.deep, glowCol);
  }

  // ---- VẼ ĐUÔI THỦY LONG 2 THÙY LƯỠI LIỀM (HYPOCERCAL CRESCENT FLUKE) ----
  function drawCrescentFlukeSide(ctx, tipX, tipY, seaTones, glowCol, isBaby) {
    const sc = isBaby ? 0.65 : 1.0;
    // Thùy trên cong ngược
    const upLen = Math.round(10 * sc);
    for (let i = 0; i < upLen; i++) {
      const fx = clamp(tipX - Math.round(i * 0.75), 2, CELL_W - 3);
      const fy = clamp(tipY - i, 3, CELL_H - 4);
      const w = Math.max(2, Math.round((4 - i * 0.25) * sc));
      px(ctx, fx, fy, w, 2, i > upLen - 3 ? seaTones.rimHighlight : seaTones.base);
    }
    // Thùy dưới dài mạnh mẽ hơn (chuẩn giải phẫu Mosasaurus)
    const dnLen = Math.round(13 * sc);
    for (let i = 0; i < dnLen; i++) {
      const fx = clamp(tipX - Math.round(i * 0.65), 2, CELL_W - 3);
      const fy = clamp(tipY + i, 4, CELL_H - 3);
      const w = Math.max(2, Math.round((5 - i * 0.28) * sc));
      px(ctx, fx, fy, w, 2, i > dnLen - 4 ? seaTones.midShadow : seaTones.base);
      if (i === Math.floor(dnLen * 0.45) && glowCol) {
        px(ctx, fx + 1, fy, 2, 1, glowCol);
      }
    }
  }

  function getPoseMotion(pose) {
    let swimPhase = 0;
    let bobY = 0;
    let str = 0;
    let isSleep = false;

    if (pose === 'idle_a') { bobY = 0; }
    else if (pose === 'idle_b') { bobY = 1; }
    else if (pose === 'walk_a') { swimPhase = 1; bobY = -1; }
    else if (pose === 'walk_b') { swimPhase = -1; bobY = 1; }
    else if (pose === 'attack') { str = 1; bobY = 0; }
    else if (pose === 'sleep') { isSleep = true; bobY = 2; }

    if (ANIM !== null && swimPhase !== 0) swimPhase = Math.sin(ANIM * Math.PI * 2);
    PH = swimPhase;
    return { swimPhase, bobY, str, isSleep };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { seaTones, finTones, bellyColor, glowCol } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { swimPhase, bobY, str, isSleep } = getPoseMotion(pose);

    const bodyY = 30 + bobY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. VÂY CHÈO PHÍA XA (FAR FLIPPERS — tối hơn 21%, đặt lệch +5px sang phải)
    const finSwing = isSleep ? 0 : (swimPhase * 4);
    drawFlipperSide(ctx, 41 + lungeX, bodyY + 6, 12, isBaby ? 4 : 6, -6 + finSwing, isBaby ? 11 : 14, seaTones, glowCol, true);
    drawFlipperSide(ctx, 63 + lungeX, bodyY + 5, 16, isBaby ? 5 : 8, -7 - finSwing, isBaby ? 13 : 17, seaTones, glowCol, true);

    // 2. ĐUÔI THỦY LONG KHỔNG LỒ UỐN SÓNG & VÂY ĐUÔI LƯỠI LIỀM (Bên trái: x ~ 3..38)
    const tailTipX = isBaby ? 16 : 10;
    const tailTipY = clamp(bodyY - 1 + swimPhase * 4 + (str > 0 ? -4 : 0), 14, CELL_H - 16);
    const tailMidX = isBaby ? 27 : 24;
    const tailMidY = bodyY + 1 - swimPhase * 2;

    drawTaperedBand(ctx, 38 + lungeX, bodyY, isBaby ? 6 : 8, tailMidX, tailMidY, isBaby ? 3 : 4, seaTones, bellyColor, false);
    drawTaperedBand(ctx, tailMidX, tailMidY, isBaby ? 3 : 4, tailTipX, tailTipY, 2, seaTones, bellyColor, false);
    drawCrescentFlukeSide(ctx, tailTipX, tailTipY, seaTones, glowCol, isBaby);

    // 3. THÂN THỦY LONG KHÍ ĐỘNG HỌC ĐỒ SỘ (4 sắc độ + countershading bụng sáng)
    const bodyRx = isBaby ? 16 : 21;
    const bodyRy = isBaby ? 9 : 11;
    drawVolumetricEllipse(ctx, 51 + lungeX, bodyY, bodyRx, bodyRy, seaTones, bellyColor, false);

    // Sọc phát quang biển sâu & sống vây lưng răng cưa (đực ♂ gai vây cao sắc hơn)
    const stripeCount = isBaby ? 4 : 6;
    for (let s = 0; s < stripeCount; s++) {
      const sx = 36 + lungeX + s * 6;
      const sy = bodyY - bodyRy + 2 + (s === 0 || s === stripeCount - 1 ? 2 : 0);
      px(ctx, sx, sy + 2, 3, 2, glowCol);
      const finH = isBaby ? 2 : (isMale ? 4 : 3);
      const fy = Math.max(2, sy - finH + 1);
      px(ctx, sx, fy, 3, finH, finTones.base);
      px(ctx, sx, fy, 2, 1, glowCol);
    }

    // 4. VÂY CHÈO PHÍA GẦN (NEAR PECTORAL & PELVIC FLIPPERS — sắc nét nhất)
    drawFlipperSide(ctx, 36 + lungeX, bodyY + 6, 12, isBaby ? 5 : 7, -7 - finSwing, isBaby ? 12 : 15, seaTones, glowCol, false);
    drawFlipperSide(ctx, 58 + lungeX, bodyY + 5, 16, isBaby ? 6 : 9, -8 + finSwing, isBaby ? 14 : 18, seaTones, glowCol, false);

    // 5. ĐẦU & HÀM NGHIỀN NÁT ĐẠI DƯƠNG KHỔNG LỒ (Bên phải: x ~ 66..93)
    const headX = Math.min(68, 66 + lungeX);
    const headY = bodyY - (isBaby ? 7 : 8);
    const skullW = isBaby ? 19 : 25; // Tối đa 68 + 25 = 93 (an toàn <= 94)
    const jawOpen = (str > 0 && !isSleep) ? 7 : 0;

    // Phần sọ sau & gờ mày vảy cứng
    px(ctx, headX, headY + 1, 11, 9, seaTones.base);
    px(ctx, headX + 1, headY, 10, 2, seaTones.rimHighlight);
    px(ctx, headX + 3, headY - (isMale && !isBaby ? 2 : 1), 6, 2, finTones.base);

    // Mõm trên dài uy lực kiểu thủy long
    const snoutW = skullW - 9;
    px(ctx, headX + 9, headY + 2, snoutW, 6, seaTones.base);
    px(ctx, headX + 9, headY + 1, snoutW - 2, 2, seaTones.rimHighlight);
    px(ctx, headX + 10, headY + 3, snoutW - 4, 1, glowCol); // Sọc phát quang sống mũi
    px(ctx, headX + 9 + snoutW - 3, headY + 3, 2, 1, seaTones.deep); // Lỗ mũi

    // Khoang miệng khổng lồ & răng nanh hình nón
    const mouthY = headY + 8;
    if (jawOpen > 0) {
      px(ctx, headX + 7, mouthY, snoutW + 1, jawOpen + 1, '#5e1422');
      px(ctx, headX + 8, mouthY + 2, snoutW - 4, 2, '#9e2638');
      for (let tx = headX + 10; tx <= headX + 9 + snoutW - 3; tx += 3) {
        px(ctx, tx, mouthY, 2, 2, '#fff9eb');
        px(ctx, tx, mouthY + jawOpen - 1, 2, 2, '#fff9eb');
      }
      // Hàm dưới mở rộng đầy uy lực
      px(ctx, headX + 3, mouthY + jawOpen + 1, skullW - 4, 4, seaTones.midShadow);
      px(ctx, headX + 5, mouthY + jawOpen + 4, skullW - 7, 1, bellyColor);
      // Bọt sóng xung kích cú đớp (0% shadowBlur)
      const fx = clamp(headX + skullW - 1, 4, CELL_W - 6);
      px(ctx, fx, mouthY, 4, 1, '#ffffff');
      px(ctx, fx + 1, mouthY + 3, 4, 2, glowCol);
      px(ctx, fx, mouthY + jawOpen + 1, 4, 1, '#ffffff');
    } else {
      px(ctx, headX + 8, mouthY, snoutW, 1, seaTones.deep);
      if (!isSleep) {
        for (let tx = headX + 11; tx <= headX + 9 + snoutW - 3; tx += 4) {
          px(ctx, tx, mouthY, 1, 2, '#fff9eb');
        }
      }
      px(ctx, headX + 3, mouthY + 1, skullW - 4, 4, seaTones.midShadow);
      px(ctx, headX + 5, mouthY + 4, skullW - 7, 1, bellyColor);
    }

    // Đôi mắt thâm hải phát sáng / nhắm ngủ / con non long lanh
    const eyeX = headX + 6;
    const eyeY = headY + 3;
    if (isSleep) {
      px(ctx, eyeX, eyeY + 1, 3, 1, '#07141f');
      // Bong bóng thở nhẹ khi ngủ dưới biển (0% shadowBlur)
      px(ctx, headX + skullW - 4, Math.max(4, headY - 4), 2, 2, glowCol);
      px(ctx, headX + skullW - 2, Math.max(2, headY - 8), 1, 1, '#ffffff');
    } else if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#07141f');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, glowCol);
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#ff9cb5');
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#07141f');
      px(ctx, eyeX + 1, eyeY, 2, 2, glowCol);
      px(ctx, eyeX + 1, eyeY, 1, 1, '#ffffff');
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — ĐẦU HÀM RỘNG ĐÈ TRƯỚC YÊN, 4 VÂY CHÈO XÒE ĐỐI XỨNG)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { seaTones, finTones, bellyColor, glowCol } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { swimPhase, bobY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 48
    const bodyY = 28 + bobY;

    // 1. Đuôi lưỡi liềm uốn lượn phía sau lưng
    const tailSwing = isSleep ? 0 : (str > 0 ? 12 : swimPhase * 6);
    drawTaperedBand(ctx, cx, bodyY - 8, 4, clamp(cx + tailSwing, 16, CELL_W - 17), Math.max(6, bodyY - 19), 2, seaTones, null, true);

    // 2. 4 Vây chèo thủy lực xòe hai bên (vây sau nhỏ hơn, vây trước bản rộng)
    const flap = isSleep ? 0 : (swimPhase * 3);
    drawFlipperSpread(ctx, cx - 13, bodyY - 2, -1, isBaby ? 14 : 20, -2 + flap, 5, seaTones, glowCol);
    drawFlipperSpread(ctx, cx + 13, bodyY - 2, 1, isBaby ? 14 : 20, -2 - flap, 5, seaTones, glowCol);
    drawFlipperSpread(ctx, cx - 14, bodyY + 5, -1, isBaby ? 20 : 28, 7 - flap, 8, seaTones, glowCol);
    drawFlipperSpread(ctx, cx + 14, bodyY + 5, 1, isBaby ? 20 : 28, 7 + flap, 8, seaTones, glowCol);

    // 3. Thân tròn khí động học & bụng sáng
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 13 : 16, isBaby ? 11 : 13, seaTones, bellyColor, false);
    px(ctx, cx - 8, bodyY + 4, 16, 8, bellyColor);
    // Vây lưng nhô trên đỉnh vai
    px(ctx, cx - 2, Math.max(3, bodyY - 14), 4, isMale ? 5 : 3, finTones.base);
    px(ctx, cx - 1, Math.max(3, bodyY - 14), 2, 2, glowCol);

    // 4. Đầu & hàm nghiền nát chính diện (đè lên trước mũi yên)
    const headY = bodyY - 2;
    const hw = isBaby ? 16 : 20;
    const jawOpen = (str > 0 && !isSleep) ? 7 : 0;

    px(ctx, cx - Math.floor(hw * 0.5), headY, hw, 10, seaTones.base);
    px(ctx, cx - Math.floor(hw * 0.5) + 1, headY - 1, hw - 2, 2, seaTones.rimHighlight);
    px(ctx, cx - 6, headY + 2, 12, 1, glowCol);

    // Mắt
    const eyeY = headY + 3;
    if (isSleep) {
      px(ctx, cx - 7, eyeY + 1, 3, 1, '#07141f');
      px(ctx, cx + 4, eyeY + 1, 3, 1, '#07141f');
    } else if (isBaby) {
      px(ctx, cx - 6, eyeY, 3, 3, '#07141f'); px(ctx, cx - 6, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 3, eyeY, 3, 3, '#07141f'); px(ctx, cx + 3, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 7, eyeY + 3, 2, 1, '#ff9cb5');
      px(ctx, cx + 5, eyeY + 3, 2, 1, '#ff9cb5');
    } else {
      px(ctx, cx - 8, eyeY, 3, 2, '#07141f'); px(ctx, cx - 7, eyeY, 2, 2, glowCol);
      px(ctx, cx + 5, eyeY, 3, 2, '#07141f'); px(ctx, cx + 5, eyeY, 2, 2, glowCol);
    }

    // Miệng & hàm răng hình nón
    const mouthY = headY + 10;
    if (jawOpen > 0) {
      px(ctx, cx - 8, mouthY, 16, jawOpen + 1, '#5e1422');
      for (let tx = cx - 7; tx <= cx + 6; tx += 3) {
        px(ctx, tx, mouthY, 2, 2, '#fff9eb');
        px(ctx, tx, mouthY + jawOpen - 1, 2, 2, '#fff9eb');
      }
      px(ctx, cx - 8, mouthY + jawOpen + 1, 16, 4, seaTones.midShadow);
      px(ctx, cx - 6, mouthY + jawOpen + 4, 12, 1, bellyColor);
    } else {
      px(ctx, cx - 8, mouthY, 16, 1, seaTones.deep);
      if (!isSleep) {
        px(ctx, cx - 6, mouthY, 1, 2, '#fff9eb');
        px(ctx, cx - 1, mouthY, 2, 2, '#fff9eb');
        px(ctx, cx + 5, mouthY, 1, 2, '#fff9eb');
      }
      px(ctx, cx - 7, mouthY + 1, 14, 4, seaTones.midShadow);
      px(ctx, cx - 5, mouthY + 4, 10, 1, bellyColor);
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN GIỮA LƯNG, 4 VÂY CHÈO XÒE RỘNG & ĐUÔI LƯỠI LIỀM QUẪY SÓNG)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { seaTones, finTones, glowCol } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { swimPhase, bobY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 48
    const bodyY = 27 + bobY;

    // 1. Đỉnh mõm & sọ thủy long phía trước
    px(ctx, cx - 8, Math.max(4, bodyY - 19), 16, 10, seaTones.base);
    px(ctx, cx - 6, Math.max(3, bodyY - 20), 12, 2, seaTones.rimHighlight);

    // 2. 4 Vây chèo thủy lực xòe hai bên
    const flap = isSleep ? 0 : (swimPhase * 3);
    drawFlipperSpread(ctx, cx - 14, bodyY - 4, -1, isBaby ? 20 : 28, -2 + flap, 8, seaTones, glowCol);
    drawFlipperSpread(ctx, cx + 14, bodyY - 4, 1, isBaby ? 20 : 28, -2 - flap, 8, seaTones, glowCol);
    drawFlipperSpread(ctx, cx - 12, bodyY + 7, -1, isBaby ? 14 : 20, 4 - flap, 5, seaTones, glowCol);
    drawFlipperSpread(ctx, cx + 12, bodyY + 7, 1, isBaby ? 14 : 20, 4 + flap, 5, seaTones, glowCol);

    // 3. Thân lưng rộng phẳng (yên cưỡi đặt gọn giữa lưng)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 13 : 16, isBaby ? 11 : 13, seaTones, null, false);
    // Dải vây sống lưng & sọc phát quang đối xứng
    for (let gy = bodyY - 9; gy <= bodyY + 9; gy += 4) {
      px(ctx, cx - 1, gy, 3, isMale ? 4 : 3, finTones.base);
      px(ctx, cx, gy, 1, 2, glowCol);
      px(ctx, cx - 9, gy, 3, 1, glowCol);
      px(ctx, cx + 6, gy, 3, 1, glowCol);
    }

    // 4. Đuôi dài & vây đuôi lưỡi liềm quẫy sóng mạnh phía sau
    const swing = isSleep ? 0 : (str > 0 ? 15 : swimPhase * 7);
    const midX = clamp(cx + Math.round(swing * 0.55), 14, CELL_W - 15);
    const tipX = clamp(cx + swing, 12, CELL_W - 13);
    const tipY = Math.min(CELL_H - 6, bodyY + 25);

    drawTaperedBand(ctx, cx, bodyY + 10, 5, midX, bodyY + 18, 3, seaTones, null, false);
    drawTaperedBand(ctx, midX, bodyY + 18, 3, tipX, tipY, 2, seaTones, null, false);
    // Vây đuôi lưỡi liềm xòe ngang chóp đuôi
    px(ctx, clamp(tipX - 8, 2, CELL_W - 18), tipY - 1, 16, 4, seaTones.base);
    px(ctx, clamp(tipX - 10, 2, CELL_W - 20), tipY + 1, 5, 3, seaTones.midShadow);
    px(ctx, clamp(tipX + 5, 2, CELL_W - 7), tipY + 1, 5, 3, seaTones.midShadow);
    px(ctx, tipX - 2, tipY, 4, 1, glowCol);
  }

  // ============================================================================
  // 4. BẢNG MÀU THÂM HẢI ĐỘC BẢN MOSASAURUS & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#184b6e';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#63e2ff';
    const isFemale = pal && pal.gender === 'F';

    // Da thủy long xanh thâm hải (cái pha sắc lam ngọc sáng nhẹ, đực xanh đen uy lực)
    const seaBase = isFemale ? mixHex(baseHex, '#226b8c', 0.22) : baseHex;
    const seaTones = makeToneSet(seaBase, mixHex(seaBase, '#8ce0ff', 0.42), '#061826');

    // Sống vây lưng & gờ mày
    const finTones = makeToneSet(shadeHex(seaBase, 0.72), accentHex, '#04101a');

    const bellyColor = mixHex(seaBase, '#d4eef7', 0.74);
    const glowCol = getAbyssGlow(pal && pal.elemId);

    return { seaTones, finTones, bellyColor, glowCol };
  }

  function drawFrame(ctx, dir, pose, pal, spec) {
    ANIM = pal && typeof pal.animT === 'number' ? pal.animT : null;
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
    id: 'mosasaurus',
    name: 'Thủy Long Mosasaurus',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 4,
    isFly: false,
    isAquatic: true,
    touchRadius: 62,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.38,

    headAnchor: {
      right: pxToAnchor(78, 28),
      left:  pxToAnchor(CELL_W - 78, 28),
      down:  pxToAnchor(48, 30),
      up:    pxToAnchor(48, 12)
    },
    spineAnchor: {
      right: pxToAnchor(51, 21),
      left:  pxToAnchor(CELL_W - 51, 21),
      down:  pxToAnchor(48, 21),
      up:    pxToAnchor(48, 27)
    },
    saddleAnchor: {
      right: pxToAnchor(51, 21),
      left:  pxToAnchor(CELL_W - 51, 21),
      down:  pxToAnchor(48, 21),
      up:    pxToAnchor(48, 27)
    },
    mouthAnchor: {
      right: pxToAnchor(91, 30),
      left:  pxToAnchor(CELL_W - 91, 30),
      down:  pxToAnchor(48, 36),
      up:    pxToAnchor(48, 9)
    },
    muzzleAnchor: {
      right: pxToAnchor(91, 30),
      left:  pxToAnchor(CELL_W - 91, 30),
      down:  pxToAnchor(48, 36),
      up:    pxToAnchor(48, 9)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
