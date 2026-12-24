// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #62: CERBERUS
// File: data/models/model_cerberus.js
// Tham chiếu giải phẫu Chó Địa Ngục Ba Đầu Cerberus (Tam Đầu Hỏa Độc)
// - Khung chữ nhật trường mình: 86x60 (display 138x96, ~1.78x Hero 48px)
// - Rõ nét CẢ 3 ĐẦU CHÓ ĐỊA NGỤC dữ tợn đầy nanh lửa ở cả 4 góc nhìn (trái/phải/trước/sau)
// - Bộ lông đỏ đen hắc diện thạch (#3b1d24) + bờm lửa dung nham (#ff5226) 4 sắc độ thể tích
// - Vòng cổ gai thép địa ngục, đuôi rắn gai lửa & 4 chân vuốt cơ bắp (chân xa tối 21% lệch 5px)
// - Hỗ trợ Đực (♂) / Cái (♀), Con non (isBaby 3 đầu cún con mắt long lanh) & Nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 86;
  const CELL_H = 60;
  const DISPLAY_W = 138;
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
    if (!hex || typeof hex !== 'string') return { r: 59, g: 29, b: 36 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 59, g: 29, b: 36 };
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

  // Tạo bộ 4 sắc độ chuẩn + phiên bản chi/đầu xa tối hơn 21%
  function makeToneSet(baseHex, rimHint, deepHint) {
    const base = baseHex || '#3b1d24';
    const rimHighlight = rimHint || mixHex(base, '#b87080', 0.42);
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

  function getFlameCore(elemId) {
    if (!elemId || elemId === 'fire') return '#ffe36e';
    if (elemId === 'ice') return '#8ceeff';
    if (elemId === 'lightning') return '#fff475';
    if (elemId === 'poison') return '#8cff5c';
    return '#ffe36e';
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

  // ---- VẼ 1 ĐẦU CHÓ ĐỊA NGỤC (GÓC NGANG — DÙNG CHO CẢ 3 ĐẦU LỆCH TẦNG) ----
  function drawHellhoundHeadSide(ctx, hx, hy, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, isAttack, isSleep, isFar) {
    const cRim = isFar ? furTones.farRim : furTones.rimHighlight;
    const cBase = isFar ? furTones.farBase : furTones.base;
    const cMid = isFar ? furTones.farMidShadow : furTones.midShadow;
    const cDeep = isFar ? furTones.farDeep : furTones.deep;
    const fBase = isFar ? flameTones.farBase : flameTones.base;
    const fRim = isFar ? flameTones.farRim : coreGlow;

    const headW = isBaby ? 8 : 10;
    const snoutW = isBaby ? 5 : 7;
    const jawOpen = (isAttack && !isSleep) ? 3 : 0;

    // Tai nhọn dựng đứng kiểu chó sói địa ngục
    const earH = isBaby ? 3 : (isMale ? 5 : 4);
    const earY = Math.max(2, hy - earH + 1);
    px(ctx, hx + 1, earY, 2, earH, cBase);
    px(ctx, hx + 1, earY, 1, 2, fBase);
    px(ctx, hx + 4, Math.max(2, earY + 1), 2, earH - 1, cMid);

    // Chùm bờm lửa sau gáy mỗi đầu
    px(ctx, hx - 2, hy + 1, 3, 5, fBase);
    px(ctx, hx - 3, hy + 2, 2, 2, fRim);

    // Hộp sọ & sống mõm
    px(ctx, hx, hy + 1, headW, 7, cBase);
    px(ctx, hx + 1, hy, headW - 2, 2, cRim);
    px(ctx, hx + headW - 2, hy + 2, snoutW, 4, cBase);
    px(ctx, hx + headW - 1, hy + 2, snoutW - 2, 1, cRim);
    px(ctx, hx + headW + snoutW - 3, hy + 2, 2, 2, '#120608'); // Mũi đen

    // Miệng & răng nanh sắc nhọn + tia lửa/hỏa độc
    const mouthY = hy + 6;
    if (jawOpen > 0) {
      px(ctx, hx + headW - 3, mouthY, snoutW + 1, jawOpen + 1, '#7a121f');
      // Nanh trên & dưới
      px(ctx, hx + headW - 1, mouthY, 1, 2, '#fff8eb');
      px(ctx, hx + headW + snoutW - 4, mouthY, 2, 2, '#fff8eb');
      px(ctx, hx + headW, mouthY + jawOpen - 1, 1, 2, '#fff8eb');
      px(ctx, hx + headW + snoutW - 5, mouthY + jawOpen - 1, 1, 2, '#fff8eb');
      // Hàm dưới
      px(ctx, hx + 3, mouthY + jawOpen + 1, headW + snoutW - 5, 2, cMid);
      // Hơi thở Hỏa Độc bắn ra (0% shadowBlur)
      if (!isFar) {
        const fx = clamp(hx + headW + snoutW - 1, 2, CELL_W - 6);
        px(ctx, fx, mouthY, 4, 2, fRim);
        px(ctx, fx + 2, mouthY + 2, 3, 1, venomGlow);
      }
    } else {
      px(ctx, hx + headW - 2, mouthY, snoutW, 1, cDeep);
      if (!isSleep) {
        px(ctx, hx + headW + 1, mouthY, 1, 2, '#fff8eb'); // Lộ nanh sắc
      }
      px(ctx, hx + 3, mouthY + 1, headW + snoutW - 5, 2, cMid);
    }

    // Mắt rực lửa / nhắm ngủ / con non long lanh
    const ex = hx + 5;
    const ey = hy + 3;
    if (isSleep) {
      px(ctx, ex, ey + 1, 3, 1, '#120608');
    } else if (isBaby) {
      px(ctx, ex, ey, 3, 3, '#120608');
      px(ctx, ex, ey, 1, 1, '#ffffff');
      px(ctx, ex + 2, ey + 2, 1, 1, fRim);
      px(ctx, ex - 1, ey + 3, 2, 1, '#ff8f8f');
    } else {
      px(ctx, ex, ey, 3, 2, '#120608');
      px(ctx, ex + 1, ey, 2, 2, fRim);
      px(ctx, ex + 1, ey, 1, 1, '#ffffff');
    }
  }

  // ---- VẼ 1 ĐẦU CHÓ ĐỊA NGỤC CHÍNH DIỆN (GÓC TRƯỚC) ----
  function drawHellhoundHeadFront(ctx, cx, hy, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, isAttack, isSleep) {
    const hw = isBaby ? 11 : 12;
    const hx = cx - Math.floor(hw * 0.5);
    const earH = isBaby ? 3 : (isMale ? 5 : 4);
    const earY = Math.max(1, hy - earH + 1);

    // Tai nhọn hai bên
    px(ctx, hx, earY, 3, earH, furTones.base);
    px(ctx, hx + hw - 3, earY, 3, earH, furTones.base);
    px(ctx, hx + 1, earY + 1, 1, Math.max(1, earH - 2), flameTones.base);
    px(ctx, hx + hw - 2, earY + 1, 1, Math.max(1, earH - 2), flameTones.base);

    // Bờm lửa viền quanh cổ đầu
    px(ctx, hx - 2, hy + 2, 2, 6, flameTones.base);
    px(ctx, hx + hw, hy + 2, 2, 6, flameTones.base);

    // Khối mặt & mõm sói
    px(ctx, hx, hy + 1, hw, 8, furTones.base);
    px(ctx, hx + 1, hy, hw - 2, 2, furTones.rimHighlight);
    px(ctx, cx - 3, hy + 5, 6, 4, furTones.midShadow);
    px(ctx, cx - 1, hy + 6, 2, 1, '#120608'); // Mũi

    // Mắt
    const ey = hy + 3;
    if (isSleep) {
      px(ctx, cx - 4, ey + 1, 2, 1, '#120608');
      px(ctx, cx + 2, ey + 1, 2, 1, '#120608');
    } else if (isBaby) {
      px(ctx, cx - 4, ey, 3, 3, '#120608'); px(ctx, cx - 4, ey, 1, 1, '#ffffff');
      px(ctx, cx + 1, ey, 3, 3, '#120608'); px(ctx, cx + 1, ey, 1, 1, '#ffffff');
      px(ctx, cx - 5, ey + 3, 2, 1, '#ff8f8f');
      px(ctx, cx + 3, ey + 3, 2, 1, '#ff8f8f');
    } else {
      px(ctx, cx - 5, ey, 3, 2, '#120608'); px(ctx, cx - 4, ey, 2, 2, coreGlow);
      px(ctx, cx + 2, ey, 3, 2, '#120608'); px(ctx, cx + 2, ey, 2, 2, coreGlow);
    }

    // Miệng & nanh lửa
    if (isAttack && !isSleep) {
      px(ctx, cx - 4, hy + 8, 8, 4, '#7a121f');
      px(ctx, cx - 3, hy + 8, 1, 2, '#fff8eb');
      px(ctx, cx + 2, hy + 8, 1, 2, '#fff8eb');
      px(ctx, cx - 2, hy + 11, 4, 1, venomGlow);
    } else {
      px(ctx, cx - 3, hy + 8, 6, 1, furTones.deep);
      if (!isSleep) {
        px(ctx, cx - 3, hy + 8, 1, 2, '#fff8eb');
        px(ctx, cx + 2, hy + 8, 1, 2, '#fff8eb');
      }
    }
  }

  // ---- VẼ CHÂN CHÓ ĐỊA NGỤC CƠ BẮP + LỬA CỔ CHÂN + VUỐT CHẠM ĐẤT 0PX ----
  function drawHellhoundLeg(ctx, topX, topY, footX, footY, furTones, flameTones, clawColor, isHind, isFar) {
    const cBase = isFar ? furTones.farBase : furTones.base;
    const cRim = isFar ? furTones.farRim : furTones.rimHighlight;
    const cMid = isFar ? furTones.farMidShadow : furTones.midShadow;
    const cDeep = isFar ? furTones.farDeep : furTones.deep;
    const fCol = isFar ? flameTones.farBase : flameTones.base;
    const cClaw = isFar ? shadeHex(clawColor, 0.78) : clawColor;

    if (isHind) {
      drawVolumetricEllipse(ctx, topX, topY + 2, 5, 6, furTones, null, isFar);
    } else {
      px(ctx, topX - 2, topY, 6, 7, cBase);
      px(ctx, topX - 2, topY, 2, 6, cRim);
    }

    const kneeX = isHind ? (topX - 2 + Math.round((footX - topX) * 0.45)) : Math.round((topX + footX) * 0.5);
    const kneeY = Math.round((topY + 6 + footY - 4) * 0.5);
    drawTaperedBand(ctx, topX, topY + 5, 2, kneeX, kneeY, 2, furTones, isFar);
    drawTaperedBand(ctx, kneeX, kneeY, 2, footX, footY - 3, 2, furTones, isFar);

    // Chùm lông lửa cổ chân
    px(ctx, footX - 4, footY - 5, 3, 3, fCol);

    // Bàn chân & vuốt sắc chạm đúng footY (FOOT_Y = CELL_H - 2)
    px(ctx, footX - 3, footY - 2, 7, 3, cMid);
    px(ctx, footX - 2, footY - 2, 5, 1, cRim);
    px(ctx, footX - 3, footY, 6, 1, cDeep);
    px(ctx, footX + 3, footY - 1, 2, 2, cClaw);
    px(ctx, footX + 1, footY, 2, 1, cClaw);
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
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT, RÕ CẢ 3 ĐẦU LỆCH TẦNG)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, tb) {
    const { furTones, flameTones, collarTones, bellyColor, clawColor, coreGlow, venomGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 58 -> outline tại 59 -> footGap = 0

    // ---- TƯ THẾ NGỦ (SLEEP — CẢ 3 ĐẦU GỐI NGỦ GỌN GÀNG CHẠM ĐẤT 0PX) ----
    if (isSleep) {
      const baseY = FOOT_Y - 8;
      // Đuôi rắn gai lửa cuộn sát đất
      drawTaperedBand(ctx, 22, baseY + 2, 2, 8, FOOT_Y - 2, 1, furTones, false);
      px(ctx, 5, FOOT_Y - 4, 4, 3, flameTones.base);
      // Thân nằm sấp chạm FOOT_Y = 58
      drawVolumetricEllipse(ctx, 39, baseY, 17, 8, furTones, bellyColor, false);
      px(ctx, 25, FOOT_Y - 3, 10, 4, furTones.midShadow);
      px(ctx, 47, FOOT_Y - 2, 10, 3, furTones.midShadow);
      px(ctx, 55, FOOT_Y - 1, 3, 2, clawColor);

      // Cả 3 đầu xếp tầng gối nghỉ (đầu xa ở trên, đầu giữa ở giữa, đầu gần ở dưới)
      drawHellhoundHeadSide(ctx, 54, baseY - 11, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, false, true, true);
      drawHellhoundHeadSide(ctx, 60, baseY - 5, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, false, true, false);
      drawHellhoundHeadSide(ctx, 54, baseY, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, false, true, false);
      return;
    }

    // ---- TƯ THẾ ĐỨNG / CHẠY SĂN / TAM ĐẦU LIÊN TRẢM HỎA ĐỘC ----
    const bodyY = (isBaby ? 36 : 33) + breathY;
    const lungeX = str > 0 ? 3 : 0;

    // 1. CHÂN PHÍA XA (FAR LEGS — tối hơn 21%, lệch 5px sang phải)
    const stride = walkPhase * 5;
    const nearHindX = 27 + lungeX;
    const farHindX = nearHindX + 5;
    const nearFrontX = 48 + lungeX;
    const farFrontX = nearFrontX + 5;

    const farLiftA = walkPhase > 0 ? 4 : 0;
    const farLiftB = walkPhase < 0 ? 4 : 0;
    const nearLiftA = walkPhase < 0 ? 4 : 0;
    const nearLiftB = walkPhase > 0 ? 4 : 0;
    const atkLift = str > 0 ? 4 : 0;

    drawHellhoundLeg(ctx, farHindX, bodyY + 2, clamp(farHindX + stride, 22, 44), FOOT_Y - farLiftA, furTones, flameTones, clawColor, true, true);
    drawHellhoundLeg(ctx, farFrontX, bodyY + 2, clamp(farFrontX - stride + (str > 0 ? 4 : 0), 42, 66), FOOT_Y - farLiftB - atkLift, furTones, flameTones, clawColor, false, true);

    // 2. ĐUÔI RẮN GAI LỬA UỐN LƯỢN (Bên trái: x ~ 4..24)
    const tailTipX = isBaby ? 11 : 5;
    const tailTipY = clamp(bodyY - 7 + walkPhase * 3 + (str > 0 ? -5 : 0), 10, FOOT_Y - 10);
    const tailMidX = Math.round((24 + lungeX + tailTipX) * 0.5);
    const tailMidY = bodyY + 2 - walkPhase * 2;
    drawTaperedBand(ctx, 24 + lungeX, bodyY, 2, tailMidX, tailMidY, 2, furTones, false);
    drawTaperedBand(ctx, tailMidX, tailMidY, 2, tailTipX, tailTipY, 1, furTones, false);
    // Ngạnh đuôi lửa sắc nhọn
    px(ctx, tailTipX - 3, tailTipY - 2, 5, 4, flameTones.base);
    px(ctx, tailTipX - 4, tailTipY - 1, 2, 2, coreGlow);

    // 3. THÂN CHÓ ĐỊA NGỤC CƠ BẮP + VẠCH DUNG NHAM SƯỜN (4 sắc độ)
    const bodyRx = isBaby ? 14 : 17;
    const bodyRy = isBaby ? 8 : 9;
    drawVolumetricEllipse(ctx, 40 + lungeX, bodyY, bodyRx, bodyRy, furTones, bellyColor, false);
    // Vạch dung nham phát sáng dọc sườn & sống lưng
    for (let s = 0; s < 4; s++) {
      px(ctx, 29 + lungeX + s * 6, bodyY - 5, 3, 2, flameTones.base);
      px(ctx, 30 + lungeX + s * 6, bodyY - 6, 2, 1, coreGlow);
    }
    // Bờm lửa lớn phủ vai
    px(ctx, 47 + lungeX, bodyY - 11, 10, 5, flameTones.base);
    px(ctx, 46 + lungeX, bodyY - 12, 6, 2, coreGlow);

    // 4. CHÂN PHÍA GẦN (NEAR LEGS — chạm đất 0px)
    drawHellhoundLeg(ctx, nearHindX, bodyY + 2, clamp(nearHindX - stride, 16, 38), FOOT_Y - nearLiftA, furTones, flameTones, clawColor, true, false);
    drawHellhoundLeg(ctx, nearFrontX, bodyY + 2, clamp(nearFrontX + stride + (str > 0 ? 5 : 0), 38, 62), FOOT_Y - nearLiftB - atkLift, furTones, flameTones, clawColor, false, false);

    // 5. TAM ĐẦU ĐỊA NGỤC (3 CỔ + VÒNG CỔ GAI THÉP + 3 ĐẦU LỆCH TẦNG CỰC RÕ!)
    const collarX = 54 + lungeX;
    // --- ĐẦU 1 (TRÊN-XA, tối hơn 21% để tách lớp rõ rệt) ---
    const h1x = Math.min(62, 57 + lungeX + (str > 0 ? 2 : 0));
    const h1y = Math.max(5, bodyY - 22 + (str > 0 ? -1 : 0));
    drawTaperedBand(ctx, collarX, bodyY - 6, 4, h1x + 2, h1y + 5, 3, furTones, true);
    drawHellhoundHeadSide(ctx, h1x, h1y, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, str > 0, false, true);

    // --- ĐẦU 2 (GIỮA-CHÍNH ALPHA, vươn xa nhất về phía trước) ---
    const h2x = Math.min(65, 62 + lungeX + (str > 0 ? 2 : 0));
    const h2y = Math.max(15, bodyY - 13 + (str > 0 ? 1 : 0));
    drawTaperedBand(ctx, collarX + 1, bodyY - 3, 4, h2x + 2, h2y + 5, 3, furTones, false);
    // Vòng cổ gai thép địa ngục
    px(ctx, collarX + 1, bodyY - 7, 5, 9, collarTones.base);
    px(ctx, collarX + 2, bodyY - 6, 2, 2, collarTones.rimHighlight);
    px(ctx, collarX + 2, bodyY - 2, 2, 2, collarTones.rimHighlight);
    drawHellhoundHeadSide(ctx, h2x, h2y, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, str > 0, false, false);

    // --- ĐẦU 3 (DƯỚI-GẦN, cúi thấp gầm gừ cực dữ tợn) ---
    const h3x = Math.min(60, 56 + lungeX + (str > 0 ? 2 : 0));
    const h3y = Math.min(35, bodyY - 3 + (str > 0 ? 2 : 0));
    drawTaperedBand(ctx, collarX, bodyY + 1, 3, h3x + 2, h3y + 4, 3, furTones, false);
    drawHellhoundHeadSide(ctx, h3x, h3y, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, str > 0, false, false);
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — 3 ĐẦU XÒE HÌNH QUẠT CÂN ĐỐI ĐẦY UY LỰC)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, tb) {
    const { furTones, flameTones, collarTones, bellyColor, clawColor, coreGlow, venomGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 43
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 16, 9, furTones, bellyColor, false);
      px(ctx, cx - 12, FOOT_Y - 3, 8, 4, furTones.midShadow);
      px(ctx, cx + 4, FOOT_Y - 3, 8, 4, furTones.midShadow);
      drawHellhoundHeadFront(ctx, cx - 14, FOOT_Y - 13, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, false, true);
      drawHellhoundHeadFront(ctx, cx + 14, FOOT_Y - 13, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, false, true);
      drawHellhoundHeadFront(ctx, cx, FOOT_Y - 16, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, false, true);
      return;
    }

    const bodyY = (isBaby ? 36 : 33) + breathY;

    // 1. Chân sau lấp ló hai bên (tối hơn 21%)
    px(ctx, cx - 14, bodyY + 6, 4, FOOT_Y - (bodyY + 6), furTones.farBase);
    px(ctx, cx + 10, bodyY + 6, 4, FOOT_Y - (bodyY + 6), furTones.farBase);

    // 2. Thân ngực vạm vỡ & bờm lửa lớn
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 12 : 14, isBaby ? 9 : 11, furTones, bellyColor, false);
    px(ctx, cx - 15, bodyY - 11, 30, 6, flameTones.base);
    px(ctx, cx - 11, bodyY - 12, 22, 2, coreGlow);
    // Vòng cổ gai thép
    px(ctx, cx - 12, bodyY - 5, 24, 3, collarTones.base);
    px(ctx, cx - 8, bodyY - 4, 2, 2, collarTones.rimHighlight);
    px(ctx, cx - 1, bodyY - 4, 2, 2, collarTones.rimHighlight);
    px(ctx, cx + 6, bodyY - 4, 2, 2, collarTones.rimHighlight);

    // 3. Cặp chân trước chạm đất 0px
    const leftLift = walkPhase > 0 ? 4 : 0;
    const rightLift = walkPhase < 0 ? 4 : 0;
    const atkLift = str > 0 ? 4 : 0;
    drawHellhoundLeg(ctx, cx - 9, bodyY + 5, cx - 9, FOOT_Y - leftLift - atkLift, furTones, flameTones, clawColor, false, false);
    drawHellhoundLeg(ctx, cx + 9, bodyY + 5, cx + 9, FOOT_Y - rightLift - atkLift, furTones, flameTones, clawColor, false, false);

    // 4. TAM ĐẦU CHÍNH DIỆN: Đầu Trái + Đầu Phải + Đầu Giữa Alpha cao nổi bật
    const sideY = Math.max(12, bodyY - 14 + (str > 0 ? 3 : 0));
    const midY = Math.max(6, bodyY - 21 + (str > 0 ? 3 : 0));
    drawHellhoundHeadFront(ctx, cx - 16, sideY, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, str > 0, false);
    drawHellhoundHeadFront(ctx, cx + 16, sideY, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, str > 0, false);
    drawHellhoundHeadFront(ctx, cx, midY, furTones, flameTones, coreGlow, venomGlow, isMale, isBaby, str > 0, false);
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN GIỮA LƯNG, RÕ 3 ĐẦU PHÍA TRƯỚC & ĐUÔI RẮN LỬA PHÍA SAU)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, tb) {
    const { furTones, flameTones, bellyColor, clawColor, coreGlow } = tb;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 43
    const FOOT_Y = CELL_H - 2;           // 58

    if (isSleep) {
      drawVolumetricEllipse(ctx, cx, FOOT_Y - 10, 16, 9, furTones, bellyColor, false);
      px(ctx, cx - 3, FOOT_Y - 5, 6, 4, flameTones.base);
      return;
    }

    const bodyY = (isBaby ? 36 : 33) + breathY;

    // 1. Gáy 3 đầu & 3 cặp tai nhọn tỏa hình quạt rõ rệt phía trên vai
    const earH = isBaby ? 3 : (isMale ? 5 : 4);
    const drawBackHead = (hx, hy) => {
      px(ctx, hx - 5, hy + 1, 10, 9, furTones.base);
      px(ctx, hx - 4, hy, 8, 2, furTones.rimHighlight);
      px(ctx, hx - 5, Math.max(1, hy - earH + 1), 3, earH, furTones.base);
      px(ctx, hx + 2, Math.max(1, hy - earH + 1), 3, earH, furTones.base);
      px(ctx, hx - 2, hy + 5, 4, 5, flameTones.base);
    };
    drawBackHead(cx - 15, Math.max(11, bodyY - 16));
    drawBackHead(cx + 15, Math.max(11, bodyY - 16));
    drawBackHead(cx, Math.max(6, bodyY - 22));

    // 2. Bờm lửa vai & lưng giữa rộng phẳng (yên cưỡi đặt gọn giữa lưng)
    px(ctx, cx - 14, bodyY - 11, 28, 5, flameTones.base);
    px(ctx, cx - 10, bodyY - 12, 20, 2, coreGlow);
    drawVolumetricEllipse(ctx, cx, bodyY, isBaby ? 12 : 14, isBaby ? 9 : 11, furTones, null, false);
    // Dọc sống lưng có các đốm dung nham
    for (let gy = bodyY - 6; gy <= bodyY + 5; gy += 4) {
      px(ctx, cx - 1, gy, 3, 2, flameTones.base);
    }

    // 3. Cặp chân sau chạm đất 0px
    const leftLift = walkPhase < 0 ? 4 : 0;
    const rightLift = walkPhase > 0 ? 4 : 0;
    drawHellhoundLeg(ctx, cx - 9, bodyY + 5, cx - 9, FOOT_Y - leftLift, furTones, flameTones, clawColor, true, false);
    drawHellhoundLeg(ctx, cx + 9, bodyY + 5, cx + 9, FOOT_Y - rightLift, furTones, flameTones, clawColor, true, false);

    // 4. Đuôi rắn gai lửa vẫy mạnh phía sau
    const swing = str > 0 ? 10 : (walkPhase * 5);
    const tipX = clamp(cx + swing, 10, CELL_W - 11);
    const tipY = Math.min(FOOT_Y - 3, bodyY + 18);
    drawTaperedBand(ctx, cx, bodyY + 7, 2, tipX, tipY, 1, furTones, false);
    px(ctx, tipX - 3, tipY - 2, 6, 4, flameTones.base);
    px(ctx, tipX - 1, tipY - 1, 2, 2, coreGlow);
  }

  // ============================================================================
  // 4. BẢNG MÀU ĐỊA NGỤC ĐỘC BẢN CERBERUS & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#3b1d24';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#ff5226';
    const isFemale = pal && pal.gender === 'F';

    // Lông hắc diện thạch ánh huyết (cái hơi ngả tím rượu vang, đực đen đỏ thẫm)
    const furBase = isFemale ? mixHex(baseHex, '#592938', 0.24) : baseHex;
    const furTones = makeToneSet(furBase, mixHex(furBase, '#c27485', 0.42), '#12060a');

    // Bờm lửa dung nham (#ff5226)
    const flameTones = makeToneSet(accentHex, '#ffe36e', shadeHex(accentHex, 0.52));

    // Vòng cổ thép địa ngục
    const collarTones = makeToneSet('#545a6b', '#b8c2d9', '#232730');

    const bellyColor = mixHex(furBase, '#80454d', 0.45);
    const clawColor = '#ffe0b5';
    const coreGlow = getFlameCore(pal && pal.elemId);
    const venomGlow = '#7dff4d'; // Sắc Hỏa Độc đặc trưng của Cerberus

    return { furTones, flameTones, collarTones, bellyColor, clawColor, coreGlow, venomGlow };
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
    id: 'cerberus',
    name: 'Chó Địa Ngục Ba Đầu Cerberus',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 4,
    isFly: false,
    isAquatic: false,
    touchRadius: 54,
    headOverlayRatio: 0.48,
    tailOverlayRatio: 0.34,

    headAnchor: {
      right: pxToAnchor(69, 24),
      left:  pxToAnchor(CELL_W - 69, 24),
      down:  pxToAnchor(43, 18),
      up:    pxToAnchor(43, 15)
    },
    spineAnchor: {
      right: pxToAnchor(41, 25),
      left:  pxToAnchor(CELL_W - 41, 25),
      down:  pxToAnchor(43, 25),
      up:    pxToAnchor(43, 33)
    },
    saddleAnchor: {
      right: pxToAnchor(41, 25),
      left:  pxToAnchor(CELL_W - 41, 25),
      down:  pxToAnchor(43, 25),
      up:    pxToAnchor(43, 33)
    },
    mouthAnchor: {
      right: pxToAnchor(80, 25),
      left:  pxToAnchor(CELL_W - 80, 25),
      down:  pxToAnchor(43, 25),
      up:    pxToAnchor(43, 11)
    },
    muzzleAnchor: {
      right: pxToAnchor(80, 25),
      left:  pxToAnchor(CELL_W - 80, 25),
      down:  pxToAnchor(43, 25),
      up:    pxToAnchor(43, 11)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
