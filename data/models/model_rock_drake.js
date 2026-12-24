// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #63: ROCK DRAKE
// File: data/models/model_rock_drake.js
// Tham chiếu giải phẫu ARK Aberration / Long Thằn Lằn Rock Drake
// - Khung chữ nhật trường mình: 90x60 (display 144x96, ~1.74x Hero 48px)
// - Thân rồng thằn lằn 4 chân leo vách xanh ngọc thẫm (#2e6b78) 4 sắc độ + vạch phát quang
// - Mào lông vũ san hô cam (#ff7a45) xòe vút sau đầu, vây lông lượn cánh tay & đuôi quạt lông
// - 4 chân móng leo đá cơ bắp (chân & vây lông phía xa tối hơn 21%, lệch pha 5px)
// - Hỗ trợ Đực (♂) / Cái (♀), Con non (isBaby mắt long lanh) & Nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 90;
  const CELL_H = 60;
  const DISPLAY_W = 144;
  const DISPLAY_H = 96;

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
    if (!hex || typeof hex !== 'string') return { r: 46, g: 107, b: 120 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 46, g: 107, b: 120 };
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
    const base = baseHex || '#2e6b78';
    const rimHighlight = rimHint || mixHex(base, '#b8f4ff', 0.38);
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

  function getBioGlow(elemId) {
    if (!elemId) return '#66f7ff';
    if (elemId === 'fire') return '#ff9c3b';
    if (elemId === 'ice') return '#8ceeff';
    if (elemId === 'lightning') return '#ffe94d';
    if (elemId === 'poison') return '#8cff5c';
    return '#66f7ff';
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

  // ---- VẼ CHÂN LEO VÁCH ĐÁ & VÂY LÔNG LƯỢN CÁNH TAY ROCK DRAKE (CHẠM ĐẤT 0PX) ----
  function drawDrakeLeg(ctx, topX, topY, footX, footY, scaleTones, plumeTones, clawColor, isFront, isFlare, isBaby, isFar) {
    const cBase = isFar ? scaleTones.farBase : scaleTones.base;
    const cRim = isFar ? scaleTones.farRim : scaleTones.rimHighlight;
    const cMid = isFar ? scaleTones.farMidShadow : scaleTones.midShadow;
    const cDeep = isFar ? scaleTones.farDeep : scaleTones.deep;
    const pBase = isFar ? plumeTones.farBase : plumeTones.base;
    const pRim = isFar ? plumeTones.farRim : plumeTones.rimHighlight;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;

    // 1. Đùi / vai bò sát chắc khỏe
    drawVolumetricEllipse(ctx, topX, topY + 2, isFront ? 4 : 5, isFront ? 5 : 6, scaleTones, null, isFar);

    // 2. Khuỷu -> cẳng chân linh hoạt leo vách
    const kneeX = isFront ? (topX - 2) : (topX + 2);
    const kneeY = Math.round((topY + 6 + footY - 4) * 0.5);
    drawTaperedBand(ctx, topX, topY + 5, 2, kneeX, kneeY, 2, scaleTones, null, isFar);
    drawTaperedBand(ctx, kneeX, kneeY, 2, footX, footY - 2, 2, scaleTones, null, isFar);

    // 3. Vây lông lượn đặc trưng dọc cẳng tay trước Rock Drake (xòe rộng khi lao vồ)
    if (isFront) {
      const finLen = isBaby ? 4 : (isFlare ? 9 : 6);
      for (let f = 0; f < 3; f++) {
        const fx = clamp(kneeX - finLen + f * 2, 2, CELL_W - 4);
        const fy = clamp(kneeY - 2 + f * 2, 4, footY - 3);
        px(ctx, fx, fy, finLen - f, 2, f === 0 ? pRim : pBase);
      }
    }

    // 4. Bàn chân & 3 móng leo vách cong sắc chạm đúng footY (FOOT_Y = CELL_H - 2)
    px(ctx, footX - 3, footY - 2, 8, 3, cBase);
    px(ctx, footX - 2, footY - 2, 6, 1, cRim);
    px(ctx, footX - 3, footY, 7, 1, cDeep);
    px(ctx, footX + 4, footY - 1, 3, 2, cClaw);
    px(ctx, footX + 6, footY, 1, 1, isFar ? cClaw : '#fff5e0');
    px(ctx, footX + 1, footY, 2, 1, cClaw);
    px(ctx, footX - 2, footY, 2, 1, cMid);
  }

  // ---- VẼ MÀO LÔNG VŨ SAN HÔ XÒE VÚT SAU ĐẦU (SIGNATURE ROCK DRAKE CREST) ----
  function drawHeadPlumesSide(ctx, rootX, rootY, plumeTones, bioGlow, isMale, isBaby, isFlare) {
    const count = isBaby ? 3 : (isMale ? 6 : 5);
    const baseLen = isBaby ? 5 : (isMale ? 12 : 9);
    const flareLift = isFlare ? 3 : 0;

    for (let i = 0; i < count; i++) {
      const f = i / Math.max(1, count - 1);
      const len = Math.round(baseLen - i * 0.8);
      const sx = rootX - Math.round(i * 0.6);
      const sy = rootY + Math.round(i * 1.4);
      const ex = clamp(sx - len, 2, CELL_W - 3);
      const ey = clamp(sy - Math.round((5 - i * 1.2 + flareLift)), 2, CELL_H - 6);

      const st = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1);
      for (let s = 0; s <= st; s++) {
        const t = s / st;
        const fx = Math.round(sx + (ex - sx) * t);
        const fy = Math.round(sy + (ey - sy) * t);
        const col = t > 0.78 ? plumeTones.rimHighlight : (t > 0.45 ? plumeTones.base : plumeTones.midShadow);
        px(ctx, fx, fy, 2, 2, col);
      }
      if (i === 0 || i === 2) {
        px(ctx, ex, ey, 1, 1, bioGlow);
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
    else if (pose === 'attack') { str = 1; breathY = 1; }
    else if (pose === 'sleep') { isSleep = true; breathY = 0; }

    return { walkPhase, breathY, str, isSleep };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { scaleTones, plumeTones, bellyColor, clawColor, bioGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 58 -> outline ở 59 -> footGap = 0

    // ---- TƯ THẾ NGỦ (SLEEP — NẰM SẤP GỌN GÀNG, ĐUÔI QUẠT LÔNG TRẢI SÁT ĐẤT) ----
    if (isSleep) {
      const baseY = FOOT_Y - 7;
      // Đuôi dài & quạt lông đuôi nằm sát đất
      drawTaperedBand(ctx, 30, baseY + 2, 4, 9, FOOT_Y - 2, 1, scaleTones, bellyColor, false);
      px(ctx, 4, FOOT_Y - 4, 8, 3, plumeTones.base);
      px(ctx, 3, FOOT_Y - 3, 3, 2, plumeTones.rimHighlight);

      // Thân thằn lằn rồng nằm sát đất chạm FOOT_Y = 58
      drawVolumetricEllipse(ctx, 47, baseY, 18, 7, scaleTones, bellyColor, false);
      px(ctx, 33, FOOT_Y - 3, 10, 4, scaleTones.midShadow);
      px(ctx, 56, FOOT_Y - 2, 10, 3, scaleTones.midShadow);
      px(ctx, 64, FOOT_Y - 1, 3, 2, clawColor);

      // Cổ hạ thấp & đầu Rock Drake gối nghỉ, mào lông rủ gọn
      drawTaperedBand(ctx, 61, baseY, 4, 69, FOOT_Y - 7, 3, scaleTones, bellyColor, false);
      drawHeadPlumesSide(ctx, 69, FOOT_Y - 10, plumeTones, bioGlow, isMale, isBaby, false);
      px(ctx, 68, FOOT_Y - 10, 15, 7, scaleTones.base);
      px(ctx, 69, FOOT_Y - 11, 12, 2, scaleTones.rimHighlight);
      px(ctx, 73, FOOT_Y - 7, 3, 1, pal.outline || '#0c1f24'); // Mắt nhắm
      return;
    }

    // ---- TƯ THẾ ĐỨNG / LEO CHẠY / TÀNG HÌNH LAO VỒ ----
    const bodyY = (isBaby ? 38 : 35) + breathY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. CHÂN PHÍA XA (FAR LEGS & FAR GLIDE-FIN — tối hơn 21%, lệch 5px)
    const stride = walkPhase * 5;
    const nearHindX = 34 + lungeX;
    const farHindX = nearHindX + 5;
    const nearFrontX = 56 + lungeX;
    const farFrontX = nearFrontX + 5;

    const farLiftA = walkPhase > 0 ? 4 : 0;
    const farLiftB = walkPhase < 0 ? 4 : 0;
    const nearLiftA = walkPhase < 0 ? 4 : 0;
    const nearLiftB = walkPhase > 0 ? 4 : 0;
    const atkLift = str > 0 ? 5 : 0;

    drawDrakeLeg(ctx, farHindX, bodyY + 2, clamp(farHindX + stride, 28, 50), FOOT_Y - farLiftA, scaleTones, plumeTones, clawColor, false, false, isBaby, true);
    drawDrakeLeg(ctx, farFrontX, bodyY + 2, clamp(farFrontX - stride + (str > 0 ? 4 : 0), 50, 74), FOOT_Y - farLiftB - atkLift, scaleTones, plumeTones, clawColor, true, str > 0 || walkPhase !== 0, isBaby, true);

    // 2. ĐUÔI DÀI UỐN LƯỢN & QUẠT LÔNG BÁNH LÁI SAN HÔ (Bên trái: x ~ 3..33)
    const tailTipX = isBaby ? 12 : 4;
    const tailTipY = clamp(bodyY - 5 + walkPhase * 3 + (str > 0 ? -5 : 0), 10, FOOT_Y - 9);
    const tailMidX = isBaby ? 22 : 19;
    const tailMidY = bodyY + 2 - walkPhase * 2;

    drawTaperedBand(ctx, 34 + lungeX, bodyY + 1, isBaby ? 4 : 5, tailMidX, tailMidY, isBaby ? 2 : 3, scaleTones, bellyColor, false);
    drawTaperedBand(ctx, tailMidX, tailMidY, isBaby ? 2 : 3, tailTipX + 4, tailTipY, 1, scaleTones, bellyColor, false);

    // Quạt lông lái chóp đuôi san hô cam rực rỡ
    px(ctx, tailTipX - 1, tailTipY - 3, 9, 3, plumeTones.base);
    px(ctx, tailTipX - 2, tailTipY - 2, 5, 2, plumeTones.rimHighlight);
    px(ctx, tailTipX, tailTipY + 1, 8, 3, plumeTones.midShadow);
    px(ctx, tailTipX - 1, tailTipY, 3, 1, bioGlow);

    // 3. THÂN RỒNG THẰN LẰN THUÔN DÀI + VẠCH PHÁT QUANG HANG NGẦM (4 sắc độ)
    const bodyRx = isBaby ? 14 : 18;
    const bodyRy = isBaby ? 7 : 8;
    drawVolumetricEllipse(ctx, 47 + lungeX, bodyY, bodyRx, bodyRy, scaleTones, bellyColor, false);
    // Vạch phát quang sinh học dọc mạn sườn (Aberration glow)
    for (let b = 0; b < 4; b++) {
      px(ctx, 35 + lungeX + b * 6, bodyY - 2, 3, 1, bioGlow);
      px(ctx, 36 + lungeX + b * 6, bodyY - 5, 2, 2, plumeTones.base); // Gai lông nhỏ dọc sống lưng
    }

    // 4. CHÂN PHÍA GẦN (NEAR LEGS & GLIDE-FIN — chạm đất 0px)
    drawDrakeLeg(ctx, nearHindX, bodyY + 2, clamp(nearHindX - stride, 22, 44), FOOT_Y - nearLiftA, scaleTones, plumeTones, clawColor, false, false, isBaby, false);
    drawDrakeLeg(ctx, nearFrontX, bodyY + 2, clamp(nearFrontX + stride + (str > 0 ? 5 : 0), 46, 70), FOOT_Y - nearLiftB - atkLift, scaleTones, plumeTones, clawColor, true, str > 0 || walkPhase !== 0, isBaby, false);

    // 5. CỔ VƯƠN DÀI, ĐẦU RỒNG THẰN LẰN & MÀO LÔNG VŨ SAN HÔ XÒE VÚT
    const headX = Math.min(70, 65 + lungeX + (str > 0 ? 2 : 0));
    const headY = Math.max(11, bodyY - (isBaby ? 13 : 15) + (str > 0 ? 3 : 0));

    drawTaperedBand(ctx, 59 + lungeX, bodyY - 2, isBaby ? 4 : 5, headX + 2, headY + 5, isBaby ? 3 : 4, scaleTones, bellyColor, false);
    // Mào lông vũ san hô xòe sau đầu
    drawHeadPlumesSide(ctx, headX + 2, headY + 1, plumeTones, bioGlow, isMale, isBaby, str > 0);

    // Hộp sọ & mõm rồng thằn lằn góc cạnh
    const skullW = isBaby ? 13 : 16;
    const jawOpen = str > 0 ? 4 : 0;
    px(ctx, headX, headY + 1, 9, 7, scaleTones.base);
    px(ctx, headX + 1, headY, 8, 2, scaleTones.rimHighlight);
    px(ctx, headX + 8, headY + 2, skullW - 8, 5, scaleTones.base);
    px(ctx, headX + 8, headY + 1, skullW - 10, 2, scaleTones.rimHighlight);
    px(ctx, headX + skullW - 2, headY + 3, 2, 1, scaleTones.deep); // Lỗ mũi

    // Miệng & răng nanh
    const mouthY = headY + 7;
    if (jawOpen > 0) {
      px(ctx, headX + 7, mouthY, skullW - 7, jawOpen + 1, '#6e1928');
      px(ctx, headX + 9, mouthY, 2, 2, '#fff8eb');
      px(ctx, headX + skullW - 3, mouthY, 2, 2, '#fff8eb');
      px(ctx, headX + 4, mouthY + jawOpen + 1, skullW - 5, 2, scaleTones.midShadow);
      px(ctx, headX + 6, mouthY + jawOpen + 2, skullW - 7, 1, bellyColor);
      // Vệt quang học tàng hình / lao vồ khi tấn công (0% shadowBlur)
      const fx = clamp(headX + skullW, 2, CELL_W - 6);
      px(ctx, fx, headY + 3, 4, 1, bioGlow);
      px(ctx, fx + 1, headY + 6, 4, 1, plumeTones.rimHighlight);
    } else {
      px(ctx, headX + 8, mouthY, skullW - 8, 1, scaleTones.deep);
      px(ctx, headX + 4, mouthY + 1, skullW - 5, 2, scaleTones.midShadow);
      px(ctx, headX + 6, mouthY + 2, skullW - 7, 1, bellyColor);
    }

    // Mắt săn hang động hoặc long lanh con non
    const eyeX = headX + 5;
    const eyeY = headY + 3;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#0b1e24');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, bioGlow);
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#ff9c8a');
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#0b1e24');
      px(ctx, eyeX + 1, eyeY, 2, 2, plumeTones.rimHighlight);
      px(ctx, eyeX + 1, eyeY, 1, 1, '#ffffff');
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — MÀO LÔNG SAN HÔ XÒE QUẠT RỰC RỠ, ĐẦU ĐÈ TRƯỚC YÊN)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { scaleTones, plumeTones, bellyColor, clawColor, bioGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 45
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 9, 15, 8, scaleTones, bellyColor, false);
      px(ctx, cx - 12, FOOT_Y - 3, 8, 4, scaleTones.midShadow);
      px(ctx, cx + 4, FOOT_Y - 3, 8, 4, scaleTones.midShadow);
      px(ctx, cx - 6, FOOT_Y - 14, 12, 9, scaleTones.base);
      px(ctx, cx - 11, FOOT_Y - 14, 5, 4, plumeTones.base);
      px(ctx, cx + 6, FOOT_Y - 14, 5, 4, plumeTones.base);
      px(ctx, cx - 4, FOOT_Y - 10, 2, 1, pal.outline || '#0c1f24');
      px(ctx, cx + 2, FOOT_Y - 10, 2, 1, pal.outline || '#0c1f24');
      return;
    }

    const bodyY = (isBaby ? 37 : 34) + breathY;

    // 1. Chân sau lấp ló hai bên (tối hơn 21%)
    px(ctx, cx - 15, bodyY + 6, 4, FOOT_Y - (bodyY + 6), scaleTones.farBase);
    px(ctx, cx + 11, bodyY + 6, 4, FOOT_Y - (bodyY + 6), scaleTones.farBase);

    // 2. Thân & ngực sáng (countershading)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 11 : 13, isBaby ? 8 : 10, scaleTones, bellyColor, false);
    px(ctx, cx - 5, bodyY + 1, 10, 8, bellyColor);

    // 3. Cặp chân trước leo vách + vây lông lượn hai bên chạm đất 0px
    const leftLift = walkPhase > 0 ? 4 : 0;
    const rightLift = walkPhase < 0 ? 4 : 0;
    const atkLift = str > 0 ? 4 : 0;
    // Vây lông lượn xòe nhẹ bên ngoài cánh tay
    const finOut = str > 0 ? 7 : 4;
    px(ctx, cx - 12 - finOut, bodyY + 6, finOut + 2, 5, plumeTones.base);
    px(ctx, cx + 10, bodyY + 6, finOut + 2, 5, plumeTones.base);
    px(ctx, cx - 12 - finOut, bodyY + 6, 2, 2, plumeTones.rimHighlight);
    px(ctx, cx + 10 + finOut, bodyY + 6, 2, 2, plumeTones.rimHighlight);

    drawDrakeLeg(ctx, cx - 9, bodyY + 5, cx - 9, FOOT_Y - leftLift - atkLift, scaleTones, plumeTones, clawColor, false, false, isBaby, false);
    drawDrakeLeg(ctx, cx + 9, bodyY + 5, cx + 9, FOOT_Y - rightLift - atkLift, scaleTones, plumeTones, clawColor, false, false, isBaby, false);

    // 4. Đầu Rock Drake & quạt mào lông san hô xòe rộng đối xứng chính diện
    const headY = Math.max(10, bodyY - (isBaby ? 13 : 16) + (str > 0 ? 3 : 0));
    const fanW = isBaby ? 5 : (isMale ? 10 : 8);
    // Quạt mào lông vũ san hô hai bên & đỉnh đầu
    for (let i = 0; i < 4; i++) {
      const fy = Math.max(2, headY - 4 + i * 3);
      const fw = Math.max(3, fanW - i);
      px(ctx, cx - 6 - fw, fy, fw, 2, i % 2 === 0 ? plumeTones.base : plumeTones.rimHighlight);
      px(ctx, cx + 6, fy, fw, 2, i % 2 === 0 ? plumeTones.base : plumeTones.rimHighlight);
    }
    px(ctx, cx - 3, Math.max(2, headY - 5), 6, 4, plumeTones.base);
    px(ctx, cx - 2, Math.max(2, headY - 6), 4, 2, bioGlow);

    // Khối mặt rồng thằn lằn chính diện
    px(ctx, cx - 6, headY, 12, 9, scaleTones.base);
    px(ctx, cx - 5, headY - 1, 10, 2, scaleTones.rimHighlight);
    px(ctx, cx - 4, headY + 8, 8, 4, scaleTones.base);
    px(ctx, cx - 2, headY + 9, 1, 1, scaleTones.deep);
    px(ctx, cx + 1, headY + 9, 1, 1, scaleTones.deep);

    // Mắt
    const eyeY = headY + 3;
    if (isBaby) {
      px(ctx, cx - 5, eyeY, 3, 3, '#0b1e24'); px(ctx, cx - 5, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 2, eyeY, 3, 3, '#0b1e24'); px(ctx, cx + 2, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 6, eyeY + 3, 2, 1, '#ff9c8a');
      px(ctx, cx + 4, eyeY + 3, 2, 1, '#ff9c8a');
    } else {
      px(ctx, cx - 6, eyeY, 3, 2, '#0b1e24'); px(ctx, cx - 5, eyeY, 2, 2, plumeTones.rimHighlight);
      px(ctx, cx + 3, eyeY, 3, 2, '#0b1e24'); px(ctx, cx + 3, eyeY, 2, 2, plumeTones.rimHighlight);
    }

    if (str > 0) {
      px(ctx, cx - 4, headY + 11, 8, 3, '#6e1928');
      px(ctx, cx - 3, headY + 11, 1, 2, '#fff8eb');
      px(ctx, cx + 2, headY + 11, 1, 2, '#fff8eb');
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN GIỮA LƯNG, MÀO LÔNG SAN HÔ & ĐUÔI QUẠT LÔNG PHÍA SAU)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { scaleTones, plumeTones, bellyColor, clawColor, bioGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 45
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 9, 15, 8, scaleTones, bellyColor, false);
      px(ctx, cx - 5, FOOT_Y - 5, 10, 4, plumeTones.base);
      return;
    }

    const bodyY = (isBaby ? 37 : 34) + breathY;

    // 1. Gáy & quạt mào lông san hô xòe rộng phía trên
    const headY = Math.max(10, bodyY - (isBaby ? 13 : 16));
    const fanW = isBaby ? 5 : (isMale ? 10 : 8);
    for (let i = 0; i < 4; i++) {
      const fy = Math.max(2, headY - 4 + i * 3);
      const fw = Math.max(3, fanW - i);
      px(ctx, cx - 6 - fw, fy, fw, 2, plumeTones.base);
      px(ctx, cx + 6, fy, fw, 2, plumeTones.base);
    }
    px(ctx, cx - 5, headY, 10, 11, scaleTones.base);
    px(ctx, cx - 3, Math.max(2, headY - 5), 6, 6, plumeTones.base);
    px(ctx, cx - 2, Math.max(2, headY - 5), 4, 2, bioGlow);

    // 2. Thân lưng rộng phẳng (yên cưỡi đặt gọn giữa lưng)
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 11 : 13, isBaby ? 8 : 10, scaleTones, null, false);
    for (let gy = bodyY - 5; gy <= bodyY + 5; gy += 4) {
      px(ctx, cx - 1, gy, 2, 2, plumeTones.base);
      px(ctx, cx - 6, gy, 2, 1, bioGlow);
      px(ctx, cx + 4, gy, 2, 1, bioGlow);
    }

    // 3. Cặp chân sau chạm đất 0px
    const leftLift = walkPhase < 0 ? 4 : 0;
    const rightLift = walkPhase > 0 ? 4 : 0;
    drawDrakeLeg(ctx, cx - 9, bodyY + 5, cx - 9, FOOT_Y - leftLift, scaleTones, plumeTones, clawColor, false, false, isBaby, false);
    drawDrakeLeg(ctx, cx + 9, bodyY + 5, cx + 9, FOOT_Y - rightLift, scaleTones, plumeTones, clawColor, false, false, isBaby, false);

    // 4. Đuôi dài & quạt lông lái san hô vẫy phía sau
    const swing = str > 0 ? 12 : (walkPhase * 5);
    const tipX = clamp(cx + swing, 10, CELL_W - 11);
    const tipY = Math.min(FOOT_Y - 3, bodyY + 19);
    drawTaperedBand(ctx, cx, bodyY + 6, 3, tipX, tipY, 1, scaleTones, null, false);
    px(ctx, tipX - 5, tipY - 2, 10, 4, plumeTones.base);
    px(ctx, tipX - 3, tipY - 1, 6, 2, plumeTones.rimHighlight);
    px(ctx, tipX - 1, tipY, 2, 1, bioGlow);
  }

  // ============================================================================
  // 4. BẢNG MÀU HANG NGẦM ĐỘC BẢN ROCK DRAKE & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#2e6b78';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#ff7a45';
    const isFemale = pal && pal.gender === 'F';

    // Vảy xanh ngọc hang sâu (cái pha sắc lam ngọc sáng nhẹ, đực xanh trầm huyền bí)
    const scaleBase = isFemale ? mixHex(baseHex, '#3e8c99', 0.22) : baseHex;
    const scaleTones = makeToneSet(scaleBase, mixHex(scaleBase, '#99f0ff', 0.40), shadeHex(scaleBase, 0.46));

    // Mào lông vũ & vây lượn san hô cam rực rỡ (#ff7a45)
    const plumeTones = makeToneSet(accentHex, '#ffd699', shadeHex(accentHex, 0.54));

    const bellyColor = mixHex(scaleBase, '#ccebe8', 0.62);
    const clawColor = '#242b33';
    const bioGlow = getBioGlow(pal && pal.elemId);

    return { scaleTones, plumeTones, bellyColor, clawColor, bioGlow };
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
    id: 'rock_drake',
    name: 'Long Thằn Lằn Rock Drake',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'medium',
    limbCount: 4,
    isFly: false,
    isAquatic: false,
    touchRadius: 52,
    headOverlayRatio: 0.46,
    tailOverlayRatio: 0.36,

    headAnchor: {
      right: pxToAnchor(72, 23),
      left:  pxToAnchor(CELL_W - 72, 23),
      down:  pxToAnchor(45, 22),
      up:    pxToAnchor(45, 17)
    },
    spineAnchor: {
      right: pxToAnchor(46, 27),
      left:  pxToAnchor(CELL_W - 46, 27),
      down:  pxToAnchor(45, 26),
      up:    pxToAnchor(45, 32)
    },
    saddleAnchor: {
      right: pxToAnchor(46, 27),
      left:  pxToAnchor(CELL_W - 46, 27),
      down:  pxToAnchor(45, 26),
      up:    pxToAnchor(45, 32)
    },
    mouthAnchor: {
      right: pxToAnchor(84, 24),
      left:  pxToAnchor(CELL_W - 84, 24),
      down:  pxToAnchor(45, 29),
      up:    pxToAnchor(45, 11)
    },
    muzzleAnchor: {
      right: pxToAnchor(84, 24),
      left:  pxToAnchor(CELL_W - 84, 24),
      down:  pxToAnchor(45, 29),
      up:    pxToAnchor(45, 11)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
