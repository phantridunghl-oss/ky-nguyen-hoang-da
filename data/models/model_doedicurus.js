// ============================================================================
// KỶ NGUYÊN HOANG DÃ — HD PIXEL ART 2.5D CREATURE MODEL #55: DOEDICURUS
// File: data/models/model_doedicurus.js
// Tham chiếu chuẩn giải phẫu ARK / Prehistoric Glyptodont (Thú mai thiết giáp)
// - Khung chữ nhật chuẩn tỷ lệ thực: 72x50 (display 108x75, ~1.44x Hero 48px)
// - Mai vòm thiết giáp xếp múi lục giác đá vôi 4 sắc độ thể tích + gờ gai viền
// - Đuôi giáp đốt + Chùy gai đá tròn khổng lồ (Quật Chùy Đá / Cuộn Tròn Lăn Húc)
// - 4 chân cột bọc giáp móng đào chắc nịch, góc ngang chân xa tối hơn 21% lệch 5px
// - Hỗ trợ phân biệt Đực (♂) / Cái (♀), Con non (isBaby mắt long lanh) & Nguyên tố
// - Chạm đất chuẩn 0px (footGap = 0), 0% ctx.shadowBlur, tối ưu 120–240FPS+
// ============================================================================
(function (global) {
  'use strict';

  const CELL_W = 72;
  const CELL_H = 50;
  const DISPLAY_W = 108;
  const DISPLAY_H = 75;

  // Offscreen scratch canvas tái sử dụng cho chế độ vẽ live (0 cấp phát mỗi frame)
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
    if (!hex || typeof hex !== 'string') return { r: 140, g: 122, b: 105 };
    let s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    if (isNaN(n)) return { r: 140, g: 122, b: 105 };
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

  // Tạo bộ 4 sắc độ chuẩn + phiên bản tối hơn 21% cho chi phía xa
  function makeToneSet(baseHex, rimHint, deepHint) {
    const base = baseHex || '#8c7a69';
    const rimHighlight = rimHint || mixHex(base, '#fff4dc', 0.34);
    const midShadow = shadeHex(base, 0.78);
    const deep = deepHint || shadeHex(base, 0.56);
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

  // ---- Tiện ích vẽ pixel sắc nét (0% shadowBlur, 0% anti-alias) ----
  function px(ctx, x, y, w, h, color) {
    if (!color || w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Hình khối bầu dục/vòm tỉa bậc pixel chéo mượt mà (4 sắc độ thể tích)
  function drawVolumetricDome(ctx, cx, cy, rx, ry, tones, opts) {
    const o = opts || {};
    const flatBottom = !!o.flatBottom;
    const isFar = !!o.isFar;
    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cBase = isFar ? tones.farBase : tones.base;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cDeep = isFar ? tones.farDeep : tones.deep;

    const yMin = Math.ceil(cy - ry);
    const yMax = flatBottom ? Math.floor(cy + ry * 0.18) : Math.floor(cy + ry);
    const spanY = Math.max(1, yMax - yMin);

    for (let y = yMin; y <= yMax; y++) {
      const dy = (y - cy) / Math.max(1, ry);
      const inside = 1 - dy * dy;
      if (inside <= 0) continue;
      const halfW = Math.round(rx * Math.sqrt(inside));
      if (halfW <= 0) continue;
      const x0 = Math.round(cx - halfW);
      const w = halfW * 2;
      const t = (y - yMin) / spanY;

      let fill = cBase;
      if (t < 0.16) fill = cRim;
      else if (t > 0.78) fill = cDeep;
      else if (t > 0.56) fill = cMid;

      px(ctx, x0, y, w, 1, fill);

      // Nhấn bóng khối cạnh dưới-trái / viền sáng đỉnh nhẹ
      if (t >= 0.16 && t <= 0.34 && w >= 8) {
        px(ctx, x0 + 2, y, Math.max(2, Math.round(w * 0.52)), 1, cRim);
      }
      if (t > 0.45 && t <= 0.78 && w >= 6) {
        px(ctx, x0, y, Math.max(1, Math.round(w * 0.14)), 1, cDeep);
        px(ctx, x0 + w - Math.max(1, Math.round(w * 0.14)), y, Math.max(1, Math.round(w * 0.14)), 1, cMid);
      }
    }
  }

  // Đoạn ống/đốt giáp nghiêng (dùng cho đuôi giáp & cổ)
  function drawArmoredSegment(ctx, x, y, w, h, tones, plateColor, isFar) {
    const cRim = isFar ? tones.farRim : tones.rimHighlight;
    const cBase = isFar ? tones.farBase : tones.base;
    const cMid = isFar ? tones.farMidShadow : tones.midShadow;
    const cDeep = isFar ? tones.farDeep : tones.deep;

    px(ctx, x, y, w, h, cBase);
    if (h >= 3) {
      px(ctx, x + 1, y, Math.max(1, w - 2), 1, cRim);
      px(ctx, x, y + h - 1, w, 1, cDeep);
    }
    if (h >= 5) {
      px(ctx, x, y + h - 2, w, 1, cMid);
    }
    if (plateColor && w >= 3 && h >= 4) {
      px(ctx, x + Math.floor(w * 0.5), y + 1, 1, h - 2, plateColor);
    }
  }

  // Vẽ chùy gai đá tròn đặc trưng của Doedicurus
  function drawSpikedTailMace(ctx, cx, cy, rx, ry, maceTones, spikeTones, isMale, isBaby, elemGlow, swingDir) {
    // Lõi chùy đá tròn 4 sắc độ thể tích
    drawVolumetricDome(ctx, cx, cy, rx, ry, maceTones, { flatBottom: false });

    // Đốm khoáng thạch / vân rạn trên quả chùy
    const spotCol = elemGlow || spikeTones.midShadow;
    px(ctx, cx - Math.max(1, Math.floor(rx * 0.4)), cy - 1, 2, 1, maceTones.deep);
    px(ctx, cx + 1, cy + 1, 2, 1, maceTones.deep);
    if (elemGlow) {
      px(ctx, cx - 1, cy, 2, 1, elemGlow);
    }

    // Các mũi gai xương-đá tỏa quanh quả chùy
    const spLen = isBaby ? 1 : (isMale ? 3 : 2);
    const tipCol = elemGlow || spikeTones.rimHighlight;
    const baseCol = spikeTones.base;
    const shdCol = spikeTones.midShadow;

    // Gai trên
    px(ctx, cx - 1, cy - ry - spLen + 1, 2, spLen, baseCol);
    px(ctx, cx - 1, cy - ry - spLen + 1, 1, 1, tipCol);
    // Gai dưới
    px(ctx, cx - 1, cy + ry, 2, spLen, shdCol);
    px(ctx, cx, cy + ry + spLen - 1, 1, 1, baseCol);
    // Gai chóp sau (hướng đánh chính)
    const backDir = swingDir || -1;
    const bx = backDir < 0 ? (cx - rx - spLen + 1) : (cx + rx);
    px(ctx, bx, cy - 1, spLen, 2, baseCol);
    px(ctx, backDir < 0 ? bx : bx + spLen - 1, cy - 1, 1, 1, tipCol);

    // 4 gai chéo góc 45° tạo hình quả chùy gai uy lực
    const diagLen = isBaby ? 1 : 2;
    const ddx = Math.max(2, rx - 1);
    const ddy = Math.max(2, ry - 1);
    // Trên-trái
    px(ctx, cx - ddx - diagLen, cy - ddy - diagLen + 1, diagLen + 1, 2, baseCol);
    px(ctx, cx - ddx - diagLen, cy - ddy - diagLen + 1, 1, 1, tipCol);
    // Dưới-trái
    px(ctx, cx - ddx - diagLen, cy + ddy, diagLen + 1, 2, shdCol);
    px(ctx, cx - ddx - diagLen, cy + ddy + 1, 1, 1, baseCol);
    // Trên-phải
    px(ctx, cx + ddx, cy - ddy - diagLen + 1, diagLen + 1, 2, baseCol);
    px(ctx, cx + ddx + diagLen, cy - ddy - diagLen + 1, 1, 1, tipCol);
    // Dưới-phải
    px(ctx, cx + ddx, cy + ddy, diagLen + 1, 2, shdCol);
    if (isMale && !isBaby) {
      px(ctx, cx + ddx + diagLen, cy + ddy + 1, 1, 1, spotCol);
    }
  }

  // Vẽ chân cột bọc giáp + 3 móng đào chạm đất phẳng
  function drawArmoredLeg(ctx, x, topY, bottomY, legW, skinTones, plateTones, clawColor, isFar) {
    const cRim = isFar ? skinTones.farRim : skinTones.rimHighlight;
    const cBase = isFar ? skinTones.farBase : skinTones.base;
    const cMid = isFar ? skinTones.farMidShadow : skinTones.midShadow;
    const cDeep = isFar ? skinTones.farDeep : skinTones.deep;
    const pCol = isFar ? plateTones.farBase : plateTones.base;
    const pRim = isFar ? plateTones.farRim : plateTones.rimHighlight;

    const h = Math.max(4, Math.round(bottomY - topY + 1));
    const rx = Math.round(x);
    const ry = Math.round(topY);

    // Thân chân cột chắc nịch
    px(ctx, rx, ry, legW, h - 1, cBase);
    px(ctx, rx, ry, 1, h - 1, cDeep);
    px(ctx, rx + legW - 1, ry, 1, h - 1, cMid);
    // Vảy giáp cổ chân
    if (h >= 6) {
      px(ctx, rx + 1, ry + 1, Math.max(2, legW - 2), 2, pCol);
      px(ctx, rx + 1, ry + 1, Math.max(1, legW - 3), 1, pRim);
      px(ctx, rx + 1, ry + 4, Math.max(2, legW - 2), 1, cMid);
    }
    // Bàn chân rộng chạm sát bottomY (đáy chân 0px hở đất)
    px(ctx, rx - 1, bottomY - 1, legW + 2, 2, cMid);
    px(ctx, rx, bottomY - 1, legW, 1, cRim);
    // 3 móng đào ngắn sắc chắc chắn chạm đúng bottomY
    px(ctx, rx - 1, bottomY, 2, 1, clawColor);
    px(ctx, rx + Math.floor(legW * 0.5), bottomY, 1, 1, clawColor);
    px(ctx, rx + legW - 1, bottomY, 2, 1, clawColor);
  }

  // Họa tiết vảy lục giác / múi đá đặc trưng trên mai vòm Doedicurus
  function drawCarapaceMosaic(ctx, cx, topY, rx, ry, shellTones, plateTones, isMale, isBaby, elemGlow, viewMode) {
    const seamCol = elemGlow || shellTones.deep;
    const studCol = plateTones.base;
    const studRim = plateTones.rimHighlight;

    // 3 đường rãnh múi cong ngang chia mai thành các dải vảy đá
    const rows = isBaby ? [0.32, 0.62] : [0.24, 0.48, 0.72];
    for (let i = 0; i < rows.length; i++) {
      const f = rows[i];
      const y = Math.round(topY + ry * f);
      const dy = (y - (topY + ry)) / Math.max(1, ry);
      const ins = 1 - dy * dy;
      if (ins <= 0) continue;
      const hw = Math.round(rx * Math.sqrt(ins)) - 2;
      if (hw <= 3) continue;

      // Rãnh chia múi chìm + đốm vảy đá xen kẽ kiểu tổ ong
      for (let gx = cx - hw; gx <= cx + hw - 2; gx += 4) {
        const shift = (i % 2) * 2;
        const pxX = gx + shift;
        if (pxX < cx - hw || pxX > cx + hw - 2) continue;
        px(ctx, pxX, y, 2, 1, seamCol);
        px(ctx, pxX + 1, y - 1, 2, 1, i === 0 ? studRim : studCol);
        if (elemGlow && (gx % 8 === 0)) {
          px(ctx, pxX, y, 1, 1, elemGlow);
        }
      }
    }

    // Sống lưng đực (♂) có hàng u xương nổi dọc đỉnh mai; cái (♀) viền đá vôi mịn thanh hơn
    if (viewMode === 'side') {
      const ridgeCount = isBaby ? 3 : (isMale ? 6 : 4);
      for (let r = 0; r < ridgeCount; r++) {
        const t = (r + 0.5) / ridgeCount;
        const rxPos = Math.round((cx - rx + 4) + t * (rx * 2 - 8));
        const dxNorm = (rxPos - cx) / Math.max(1, rx);
        const archY = Math.round((topY + ry) - ry * Math.sqrt(Math.max(0.05, 1 - dxNorm * dxNorm)));
        const hRidge = isMale && !isBaby ? 2 : 1;
        px(ctx, rxPos, Math.max(1, archY - hRidge + 1), 2, hRidge, studCol);
        px(ctx, rxPos, Math.max(1, archY - hRidge + 1), 1, 1, elemGlow || studRim);
      }
    } else {
      // Góc trước / sau: 2 hàng vảy gờ sống lưng đối xứng
      const colSpan = isBaby ? 3 : 5;
      for (let r = 0; r < colSpan; r++) {
        const py = Math.round(topY + 2 + r * (ry * 0.18));
        px(ctx, cx - 1, py, 2, 1, elemGlow || studRim);
        if (isMale && !isBaby) {
          px(ctx, cx - 5, py + 1, 2, 1, studCol);
          px(ctx, cx + 3, py + 1, 2, 1, studCol);
        }
      }
    }

    // Viền rìa mai dưới có khía răng đá vôi bảo vệ bụng
    const rimY = Math.round(topY + ry * 1.08);
    const rimHW = Math.round(rx * 0.94);
    px(ctx, cx - rimHW, rimY, rimHW * 2, 2, plateTones.midShadow);
    for (let sx = cx - rimHW + 1; sx <= cx + rimHW - 2; sx += 3) {
      px(ctx, sx, rimY, 2, 1, studRim);
      px(ctx, sx, rimY + 1, 2, 1, studCol);
    }
  }

  // Giải mã thông số chuyển động theo pose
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
    else if (pose === 'sleep') { isSleep = true; breathY = 4; }

    return { walkPhase, breathY, str, isSleep };
  }

  // ============================================================================
  // 1. GÓC NGANG CHUẨN (RIGHT — LẬT GƯƠNG SANG LEFT)
  // ============================================================================
  function drawSideView(ctx, pose, pal, spec, toneBundle) {
    const { shellTones, plateTones, skinTones, maceTones, spikeTones, clawColor, elemGlow } = toneBundle;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const FOOT_Y = CELL_H - 2; // 48 -> outline ở 49 -> footGap = 0

    // ---- TƯ THẾ CUỘN TRÒN PHÒNG THỦ / NGỦ (SLEEP) ----
    if (isSleep) {
      // Toàn thân thu gọn thành khối cầu mai thiết giáp chạm đất chắc nịch
      const domeCx = 37;
      const domeCy = 35;
      const domeRx = isBaby ? 17 : 20;
      const domeRy = isBaby ? 13 : 15;

      // Bóng đáy mai & chân thu gọn sát mặt đất (chạm đúng FOOT_Y = 48)
      px(ctx, domeCx - domeRx + 3, FOOT_Y - 2, (domeRx - 3) * 2, 3, skinTones.deep);
      px(ctx, domeCx - 12, FOOT_Y - 2, 6, 3, skinTones.midShadow);
      px(ctx, domeCx + 7, FOOT_Y - 2, 6, 3, skinTones.midShadow);
      px(ctx, domeCx + 11, FOOT_Y, 2, 1, clawColor);

      // Mai vòm lớn cuộn tròn
      drawVolumetricDome(ctx, domeCx, domeCy, domeRx, domeRy, shellTones, { flatBottom: true });
      drawCarapaceMosaic(ctx, domeCx, domeCy - domeRy, domeRx, domeRy, shellTones, plateTones, isMale, isBaby, elemGlow, 'side');

      // Đầu rụt sát dưới mép trước mai, mắt nhắm nghiền
      px(ctx, domeCx + domeRx - 5, 39, 8, 7, skinTones.base);
      px(ctx, domeCx + domeRx - 4, 38, 7, 3, plateTones.base); // Giáp trán
      px(ctx, domeCx + domeRx - 3, 38, 5, 1, plateTones.rimHighlight);
      px(ctx, domeCx + domeRx - 1, 42, 3, 1, pal.outline || '#14110f'); // Mắt nhắm

      // Chùy đuôi gập gọn bên hông sau chạm đất
      drawSpikedTailMace(ctx, domeCx - domeRx + 1, 42, isBaby ? 4 : 5, isBaby ? 3 : 4, maceTones, spikeTones, isMale, isBaby, elemGlow, -1);
      return;
    }

    // ---- TƯ THẾ ĐỨNG / ĐI BỘ / QUẬT CHÙY (IDLE / WALK / ATTACK) ----
    const bodyY = (isBaby ? 32 : 30) + breathY;
    const domeCx = 40;
    const domeRx = isBaby ? 14 : 17;
    const domeRy = isBaby ? 12 : 14;

    // Lệch bước 4 chân: chân xa (BL, FL) tối hơn 21% và đặt lệch 5px về bên phải
    const stride = walkPhase * 3;
    const brX = 27 - stride;
    const blX = 32 + stride; // Chân sau phía xa (+5px offset)
    const frX = 45 + stride;
    const flX = 50 - stride; // Chân trước phía xa (+5px offset)

    const farLegLiftA = walkPhase > 0 ? 2 : 0;
    const farLegLiftB = walkPhase < 0 ? 2 : 0;
    const nearLegLiftA = walkPhase < 0 ? 2 : 0;
    const nearLegLiftB = walkPhase > 0 ? 2 : 0;

    // 1. LỚP XA (FAR LIMBS — tối hơn 21%, lệch pha 5px)
    drawArmoredLeg(ctx, blX, bodyY + 5, FOOT_Y - farLegLiftA, isBaby ? 5 : 6, skinTones, plateTones, shadeHex(clawColor, 0.78), true);
    drawArmoredLeg(ctx, flX, bodyY + 6, FOOT_Y - farLegLiftB, isBaby ? 5 : 6, skinTones, plateTones, shadeHex(clawColor, 0.78), true);

    // 2. BỤNG & GẦM THÂN (Countershading tối trầm phía dưới)
    px(ctx, domeCx - domeRx + 3, bodyY + 2, (domeRx - 2) * 2, 7, skinTones.midShadow);
    px(ctx, domeCx - domeRx + 5, bodyY + 7, (domeRx - 4) * 2, 3, skinTones.deep);

    // 3. ĐUÔI GIÁP ĐỐT & CHÙY GAI ĐÁ KHỔNG LỒ (Bên trái)
    const tailWagY = walkPhase * 1 + (str > 0 ? -6 : 0);
    const tailBaseX = domeCx - domeRx + 2;
    const tailBaseY = bodyY + 1;

    // 3 đốt đuôi bọc vòng giáp đá vôi thuôn dần ra chùy
    drawArmoredSegment(ctx, tailBaseX - 5, tailBaseY + Math.round(tailWagY * 0.3), 6, 6, shellTones, plateTones.midShadow, false);
    drawArmoredSegment(ctx, tailBaseX - 10, tailBaseY + 1 + Math.round(tailWagY * 0.6), 6, 5, shellTones, plateTones.base, false);
    drawArmoredSegment(ctx, tailBaseX - 14, tailBaseY + 2 + Math.round(tailWagY * 0.85), 5, 4, shellTones, plateTones.rimHighlight, false);

    // Quả chùy gai đá tròn ở chóp đuôi (đảm bảo x >= 1 khi tấn công)
    const maceRx = isBaby ? 4 : (isMale ? 6 : 5);
    const maceRy = isBaby ? 3 : (isMale ? 5 : 4);
    const maceCx = Math.max(maceRx + 4, tailBaseX - 16 + (str > 0 ? -1 : 0));
    const maceCy = Math.max(maceRy + 4, tailBaseY + 3 + tailWagY);
    drawSpikedTailMace(ctx, maceCx, maceCy, maceRx, maceRy, maceTones, spikeTones, isMale, isBaby, elemGlow, -1);

    // Hiệu ứng vệt gió/bụi đá khi Quật Chùy Đá (attack) — 0% shadowBlur
    if (str > 0) {
      const fxCol = elemGlow || '#f7e6c4';
      const fxSub = plateTones.rimHighlight;
      px(ctx, Math.max(2, maceCx - 5), Math.max(2, maceCy - maceRy - 5), 6, 1, fxCol);
      px(ctx, Math.max(2, maceCx - 2), Math.max(2, maceCy - maceRy - 3), 8, 1, fxSub);
      px(ctx, Math.max(2, maceCx - 7), Math.min(46, maceCy + maceRy + 3), 5, 1, fxSub);
    }

    // 4. MAI VÒM THIẾT GIÁP KHỔNG LỒ (4 sắc độ + múi lục giác đá vôi)
    drawVolumetricDome(ctx, domeCx, bodyY, domeRx, domeRy, shellTones, { flatBottom: true });
    drawCarapaceMosaic(ctx, domeCx, bodyY - domeRy, domeRx, domeRy, shellTones, plateTones, isMale, isBaby, elemGlow, 'side');

    // 5. LỚP CHÂN GẦN (NEAR LIMBS — sắc nét, chạm đất 0px)
    drawArmoredLeg(ctx, brX, bodyY + 5, FOOT_Y - nearLegLiftA, isBaby ? 6 : 7, skinTones, plateTones, clawColor, false);
    drawArmoredLeg(ctx, frX, bodyY + 6, FOOT_Y - nearLegLiftB, isBaby ? 6 : 7, skinTones, plateTones, clawColor, false);

    // 6. CỔ NGẮN, ĐẦU BỌC GIÁP TRÁN & MÕM THÚ CỔ ĐẠI (Bên phải)
    const headX = (isBaby ? 53 : 55) + (str > 0 ? 1 : 0);
    const headY = (isBaby ? 28 : 27) + breathY + (str > 0 ? 2 : 0);
    const headW = isBaby ? 12 : 13;
    const headH = isBaby ? 11 : 10;

    // Khớp cổ da gấp nếp
    px(ctx, headX - 3, headY + 2, 5, 7, skinTones.midShadow);
    px(ctx, headX - 2, headY + 1, 4, 2, plateTones.midShadow);

    // Tai thú tròn nhỏ đặc trưng của loài thú có mai (Glyptodont/Armadillo)
    px(ctx, headX + 1, headY - 2, 3, 3, skinTones.midShadow);
    px(ctx, headX + 2, headY - 1, 1, 2, skinTones.rimHighlight);

    // Khối đầu & mõm tròn vát bậc chéo mượt
    px(ctx, headX, headY + 1, headW - 2, headH - 2, skinTones.base);
    px(ctx, headX + 2, headY + headH - 2, headW - 3, 2, skinTones.midShadow); // Hàm dưới
    px(ctx, headX + headW - 3, headY + 3, 3, headH - 4, skinTones.base);     // Chóp mõm tròn
    px(ctx, headX + headW - 2, headY + 4, 2, 2, skinTones.rimHighlight);     // Sống mũi sáng
    px(ctx, headX + headW - 1, headY + 5, 1, 1, skinTones.deep);             // Lỗ mũi

    // Tấm giáp trán vảy đá (Cephalic shield) che kín đỉnh đầu & sống mõm
    const shieldW = isBaby ? 9 : 11;
    px(ctx, headX, headY, shieldW, 3, plateTones.base);
    px(ctx, headX + 1, headY - (isMale && !isBaby ? 1 : 0), shieldW - 2, 2, plateTones.rimHighlight);
    px(ctx, headX + 3, headY + 2, 2, 1, elemGlow || shellTones.deep); // Đường rãnh vảy trán
    px(ctx, headX + 7, headY + 2, 2, 1, shellTones.deep);

    // Mắt: Con non mắt to long lanh 2 điểm sáng + má hồng; Trưởng thành mắt uy nghiêm
    const eyeX = headX + 5;
    const eyeY = headY + 4;
    if (isBaby) {
      px(ctx, eyeX, eyeY, 3, 3, '#171210');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');       // Catchlight chính
      px(ctx, eyeX + 2, eyeY + 2, 1, 1, '#d9f2ff'); // Catchlight phụ
      px(ctx, eyeX - 1, eyeY + 3, 2, 1, '#e89b9b'); // Má hồng dễ thương
    } else {
      px(ctx, eyeX, eyeY, 3, 2, '#171210');
      px(ctx, eyeX + 1, eyeY, 1, 1, elemGlow || pal.eye || '#f2b84b');
      px(ctx, eyeX, eyeY, 1, 1, '#ffffff');
      // Gờ mày bảo vệ mắt
      px(ctx, eyeX - 1, eyeY - 1, 4, 1, plateTones.midShadow);
    }

    // Miệng (khép bình tĩnh hoặc gầm nhẹ khi tấn công)
    if (str > 0) {
      px(ctx, headX + headW - 4, headY + headH - 3, 4, 2, '#4a2323');
      px(ctx, headX + headW - 3, headY + headH - 3, 2, 1, '#f2ead8');
    } else {
      px(ctx, headX + headW - 4, headY + headH - 2, 3, 1, skinTones.deep);
    }
  }

  // ============================================================================
  // 2. GÓC TRƯỚC (DOWN — ĐẦU & MAI ĐÈ LÊN TRƯỚC MŨI YÊN)
  // ============================================================================
  function drawFrontView(ctx, pose, pal, spec, toneBundle) {
    const { shellTones, plateTones, skinTones, maceTones, spikeTones, clawColor, elemGlow } = toneBundle;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 36
    const FOOT_Y = CELL_H - 2;           // 48

    if (isSleep) {
      const domeRx = isBaby ? 16 : 19;
      const domeRy = isBaby ? 13 : 15;
      const domeCy = 35;
      px(ctx, cx - domeRx + 3, FOOT_Y - 2, (domeRx - 3) * 2, 3, skinTones.deep);
      drawVolumetricDome(ctx, cx, domeCy, domeRx, domeRy, shellTones, { flatBottom: true });
      drawCarapaceMosaic(ctx, cx, domeCy - domeRy, domeRx, domeRy, shellTones, plateTones, isMale, isBaby, elemGlow, 'front');
      // Đầu rụt ở giữa đáy mai
      px(ctx, cx - 6, 39, 12, 7, skinTones.base);
      px(ctx, cx - 5, 38, 10, 3, plateTones.base);
      px(ctx, cx - 4, 42, 2, 1, pal.outline || '#14110f');
      px(ctx, cx + 2, 42, 2, 1, pal.outline || '#14110f');
      return;
    }

    const bodyY = (isBaby ? 31 : 29) + breathY;
    const domeRx = isBaby ? 15 : 18;
    const domeRy = isBaby ? 13 : 15;

    // Chùy đuôi thấp thoáng lệch bên khi đi hoặc vung ngang khi tấn công
    if (str > 0 || walkPhase !== 0) {
      const side = str > 0 ? 1 : walkPhase;
      const mx = clamp(cx + side * (domeRx + 4), 7, CELL_W - 8);
      const my = bodyY + 3 - (str > 0 ? 4 : 0);
      drawSpikedTailMace(ctx, mx, my, isBaby ? 4 : 5, isBaby ? 3 : 4, maceTones, spikeTones, isMale, isBaby, elemGlow, side);
    }

    // Chân sau lấp ló hai bên (tối hơn 21% để tạo chiều sâu)
    drawArmoredLeg(ctx, cx - domeRx - 1, bodyY + 5, FOOT_Y - 1, 5, skinTones, plateTones, shadeHex(clawColor, 0.78), true);
    drawArmoredLeg(ctx, cx + domeRx - 4, bodyY + 5, FOOT_Y - 1, 5, skinTones, plateTones, shadeHex(clawColor, 0.78), true);

    // Mai vòm rộng bề thế phía sau đầu
    drawVolumetricDome(ctx, cx, bodyY, domeRx, domeRy, shellTones, { flatBottom: true });
    drawCarapaceMosaic(ctx, cx, bodyY - domeRy, domeRx, domeRy, shellTones, plateTones, isMale, isBaby, elemGlow, 'front');

    // Gầm ngực tối màu
    px(ctx, cx - 11, bodyY + 4, 22, 6, skinTones.deep);

    // Hai chân trước vững chắc chạm sát FOOT_Y = 48
    const leftLift = walkPhase > 0 ? 2 : 0;
    const rightLift = walkPhase < 0 ? 2 : 0;
    const legW = isBaby ? 6 : 7;
    drawArmoredLeg(ctx, cx - 13, bodyY + 5, FOOT_Y - leftLift, legW, skinTones, plateTones, clawColor, false);
    drawArmoredLeg(ctx, cx + 13 - legW, bodyY + 5, FOOT_Y - rightLift, legW, skinTones, plateTones, clawColor, false);

    // Đầu chính diện bọc giáp trán (hạ thấp khi húc tấn công)
    const headY = (isBaby ? 27 : 26) + breathY + (str > 0 ? 3 : 0);
    const hw = isBaby ? 14 : 16;
    const hx = cx - Math.floor(hw * 0.5);

    // Tai thú tròn nhỏ hai bên giáp đầu
    px(ctx, hx - 2, headY + 1, 3, 3, skinTones.midShadow);
    px(ctx, hx + hw - 1, headY + 1, 3, 3, skinTones.midShadow);
    px(ctx, hx - 1, headY + 2, 1, 1, skinTones.rimHighlight);
    px(ctx, hx + hw, headY + 2, 1, 1, skinTones.rimHighlight);

    // Khối mặt & mõm
    px(ctx, hx, headY + 2, hw, 10, skinTones.base);
    px(ctx, hx + 1, headY + 11, hw - 2, 2, skinTones.midShadow); // Cằm
    px(ctx, cx - 4, headY + 7, 8, 4, skinTones.rimHighlight);    // Mõm sáng
    px(ctx, cx - 2, headY + 8, 1, 1, skinTones.deep);            // Lỗ mũi trái
    px(ctx, cx + 1, headY + 8, 1, 1, skinTones.deep);            // Lỗ mũi phải

    // Giáp trán vảy đá (Cephalic shield)
    px(ctx, hx + 1, headY, hw - 2, 4, plateTones.base);
    px(ctx, hx + 2, headY - (isMale && !isBaby ? 1 : 0), hw - 4, 2, plateTones.rimHighlight);
    px(ctx, cx - 1, headY + 2, 2, 1, elemGlow || shellTones.deep);

    // Đôi mắt cân đối
    const eyeY = headY + 5;
    if (isBaby) {
      // Mắt trái & phải to long lanh + má hồng
      px(ctx, cx - 5, eyeY, 3, 3, '#171210');
      px(ctx, cx - 5, eyeY, 1, 1, '#ffffff');
      px(ctx, cx - 3, eyeY + 2, 1, 1, '#d9f2ff');
      px(ctx, cx + 2, eyeY, 3, 3, '#171210');
      px(ctx, cx + 2, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 4, eyeY + 2, 1, 1, '#d9f2ff');
      px(ctx, cx - 6, eyeY + 3, 2, 1, '#e89b9b');
      px(ctx, cx + 4, eyeY + 3, 2, 1, '#e89b9b');
    } else {
      px(ctx, cx - 6, eyeY, 3, 2, '#171210');
      px(ctx, cx - 5, eyeY, 1, 1, elemGlow || pal.eye || '#f2b84b');
      px(ctx, cx - 6, eyeY, 1, 1, '#ffffff');
      px(ctx, cx + 3, eyeY, 3, 2, '#171210');
      px(ctx, cx + 4, eyeY, 1, 1, elemGlow || pal.eye || '#f2b84b');
      px(ctx, cx + 3, eyeY, 1, 1, '#ffffff');
    }

    // Miệng
    if (str > 0) {
      px(ctx, cx - 3, headY + 10, 6, 2, '#4a2323');
      px(ctx, cx - 2, headY + 10, 4, 1, '#f2ead8');
    } else {
      px(ctx, cx - 2, headY + 10, 4, 1, skinTones.deep);
    }
  }

  // ============================================================================
  // 3. GÓC SAU (UP — YÊN NẰM GIỮA LƯNG, ĐUÔI CHÙY GAI ĐÁ NỔI BẬT PHÍA SAU)
  // ============================================================================
  function drawBackView(ctx, pose, pal, spec, toneBundle) {
    const { shellTones, plateTones, skinTones, maceTones, spikeTones, clawColor, elemGlow } = toneBundle;
    const isMale = pal.gender === 'M';
    const isBaby = !!(pal.isCuteForm || pal.formKey === 'juv');
    const { walkPhase, breathY, str, isSleep } = getPoseMotion(pose);

    const cx = Math.floor(CELL_W * 0.5); // 36
    const FOOT_Y = CELL_H - 2;           // 48

    if (isSleep) {
      const domeRx = isBaby ? 16 : 19;
      const domeRy = isBaby ? 13 : 15;
      const domeCy = 35;
      px(ctx, cx - domeRx + 3, FOOT_Y - 2, (domeRx - 3) * 2, 3, skinTones.deep);
      drawVolumetricDome(ctx, cx, domeCy, domeRx, domeRy, shellTones, { flatBottom: true });
      drawCarapaceMosaic(ctx, cx, domeCy - domeRy, domeRx, domeRy, shellTones, plateTones, isMale, isBaby, elemGlow, 'back');
      drawSpikedTailMace(ctx, cx, 42, isBaby ? 4 : 5, isBaby ? 3 : 4, maceTones, spikeTones, isMale, isBaby, elemGlow, 1);
      return;
    }

    const bodyY = (isBaby ? 31 : 29) + breathY;
    const domeRx = isBaby ? 15 : 18;
    const domeRy = isBaby ? 13 : 15;

    // Tai thú lấp ló nhẹ trên đỉnh mép trước mai
    px(ctx, cx - 6, Math.max(2, bodyY - domeRy - 1), 2, 2, skinTones.midShadow);
    px(ctx, cx + 4, Math.max(2, bodyY - domeRy - 1), 2, 2, skinTones.midShadow);

    // Chân trước lấp ló hai bên (tối hơn 21%)
    drawArmoredLeg(ctx, cx - domeRx - 1, bodyY + 5, FOOT_Y - 1, 5, skinTones, plateTones, shadeHex(clawColor, 0.78), true);
    drawArmoredLeg(ctx, cx + domeRx - 4, bodyY + 5, FOOT_Y - 1, 5, skinTones, plateTones, shadeHex(clawColor, 0.78), true);

    // Mai vòm rộng bề thế (lưng giữa rộng rãi đặt yên cưỡi hoàn hảo)
    drawVolumetricDome(ctx, cx, bodyY, domeRx, domeRy, shellTones, { flatBottom: true });
    drawCarapaceMosaic(ctx, cx, bodyY - domeRy, domeRx, domeRy, shellTones, plateTones, isMale, isBaby, elemGlow, 'back');

    // Hai chân sau lực lưỡng chạm đất 0px
    const leftLift = walkPhase < 0 ? 2 : 0;
    const rightLift = walkPhase > 0 ? 2 : 0;
    const legW = isBaby ? 6 : 7;
    drawArmoredLeg(ctx, cx - 13, bodyY + 5, FOOT_Y - leftLift, legW, skinTones, plateTones, clawColor, false);
    drawArmoredLeg(ctx, cx + 13 - legW, bodyY + 5, FOOT_Y - rightLift, legW, skinTones, plateTones, clawColor, false);

    // Đuôi giáp đốt & Quả chùy gai đá ở chính giữa phía sau (vung mạnh khi attack)
    const swingX = str > 0 ? 9 : (walkPhase * 3);
    const tailTopY = bodyY + 3;
    drawArmoredSegment(ctx, cx - 3 + Math.round(swingX * 0.25), tailTopY, 6, 4, shellTones, plateTones.midShadow, false);
    drawArmoredSegment(ctx, cx - 2 + Math.round(swingX * 0.55), tailTopY + 3, 5, 4, shellTones, plateTones.base, false);

    const maceRx = isBaby ? 4 : (isMale ? 6 : 5);
    const maceRy = isBaby ? 3 : (isMale ? 5 : 4);
    const maceCx = clamp(cx + swingX, maceRx + 3, CELL_W - maceRx - 4);
    const maceCy = Math.min(FOOT_Y - maceRy - 1, tailTopY + 8 - (str > 0 ? 2 : 0));
    drawSpikedTailMace(ctx, maceCx, maceCy, maceRx, maceRy, maceTones, spikeTones, isMale, isBaby, elemGlow, swingX >= 0 ? 1 : -1);

    if (str > 0) {
      const fxCol = elemGlow || '#f7e6c4';
      px(ctx, Math.max(2, maceCx - 12), maceCy - 2, 5, 1, fxCol);
      px(ctx, Math.max(2, maceCx - 14), maceCy + 1, 6, 1, plateTones.rimHighlight);
    }
  }

  // ============================================================================
  // 4. BỘ TẠO BẢNG MÀU RIÊNG CHO DOEDICURUS & HÀM VẼ CHÍNH
  // ============================================================================
  function buildToneBundle(pal, spec) {
    const baseHex = (pal && pal.base) || (spec && spec.color) || '#8c7a69';
    const accentHex = (pal && pal.accent) || (spec && spec.accent) || '#d9c6a5';
    const isFemale = pal && pal.gender === 'F';

    // Mai đá vôi nâu đất: cái hơi ấm cát hơn một chút, đực xám đá trầm hơn
    const shellBase = isFemale ? mixHex(baseHex, '#a69079', 0.16) : baseHex;
    const shellTones = makeToneSet(shellBase, mixHex(shellBase, '#f7ebd4', 0.36), shadeHex(shellBase, 0.52));

    // Vảy đá vôi / giáp trán / gờ viền mai sáng
    const plateTones = makeToneSet(accentHex, mixHex(accentHex, '#ffffff', 0.35), shadeHex(accentHex, 0.62));

    // Da mặt, cổ & 4 chân: tối trầm hơn mai để làm nổi bật lớp giáp vòm
    const skinBase = mixHex(shadeHex(baseHex, 0.78), '#5e5045', 0.35);
    const skinTones = makeToneSet(skinBase, mixHex(skinBase, '#cbbba8', 0.30), shadeHex(skinBase, 0.52));

    // Quả chùy đuôi lõi đá hoa cương sẫm + gai xương trắng ngà
    const maceBase = mixHex(shadeHex(baseHex, 0.68), '#59514a', 0.40);
    const maceTones = makeToneSet(maceBase, mixHex(maceBase, '#cfc5b8', 0.32), shadeHex(maceBase, 0.48));
    const spikeTones = makeToneSet(mixHex(accentHex, '#ede2cc', 0.35), '#fffaf0', shadeHex(accentHex, 0.60));

    const clawColor = mixHex(accentHex, '#f2e8d5', 0.38);
    const elemGlow = getElementGlow(pal && pal.elemId);

    return { shellTones, plateTones, skinTones, maceTones, spikeTones, clawColor, elemGlow };
  }

  function drawFrame(ctx, dir, pose, pal, spec) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const toneBundle = buildToneBundle(pal || {}, spec || {});

    ctx.save();
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      drawSideView(ctx, pose, pal || {}, spec || {}, toneBundle);
    } else if (dir === 'right') {
      drawSideView(ctx, pose, pal || {}, spec || {}, toneBundle);
    } else if (dir === 'up') {
      drawBackView(ctx, pose, pal || {}, spec || {}, toneBundle);
    } else {
      drawFrontView(ctx, pose, pal || {}, spec || {}, toneBundle);
    }
    ctx.restore();
  }

  // Chuyển tọa độ pixel khung vẽ -> tọa độ neo hiển thị theo chuẩn Engine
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
    id: 'doedicurus',
    name: 'Doedicurus',
    version: '2.5D-HD-v1.8.9',
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    weightClass: 'heavy',
    limbCount: 4,
    isFly: false,
    isAquatic: false,
    touchRadius: 46,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.36,

    // Điểm neo đầu, lưng đặt yên, mõm ăn/húc chuẩn cả 4 hướng
    headAnchor: {
      right: pxToAnchor(61, 31),
      left:  pxToAnchor(CELL_W - 61, 31),
      down:  pxToAnchor(36, 32),
      up:    pxToAnchor(36, 15)
    },
    spineAnchor: {
      right: pxToAnchor(40, 17),
      left:  pxToAnchor(CELL_W - 40, 17),
      down:  pxToAnchor(36, 17),
      up:    pxToAnchor(36, 25)
    },
    saddleAnchor: {
      right: pxToAnchor(40, 17),
      left:  pxToAnchor(CELL_W - 40, 17),
      down:  pxToAnchor(36, 17),
      up:    pxToAnchor(36, 25)
    },
    mouthAnchor: {
      right: pxToAnchor(67, 35),
      left:  pxToAnchor(CELL_W - 67, 35),
      down:  pxToAnchor(36, 37),
      up:    pxToAnchor(36, 14)
    },
    muzzleAnchor: {
      right: pxToAnchor(67, 35),
      left:  pxToAnchor(CELL_W - 67, 35),
      down:  pxToAnchor(36, 37),
      up:    pxToAnchor(36, 14)
    },

    ensureLiveBuffers,
    drawFrame
  };

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};
  global.CUSTOM_CREATURE_MODELS[MODEL.id] = MODEL;
})(typeof window !== 'undefined' ? window : globalThis);
