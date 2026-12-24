/**
 * Đường dẫn lưu file: data/models/model_spinosaurus.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #20 (Nhóm Gốc — Bá Chủ Sông Ngòi Cánh Buồm Khổng Lồ)
 * Loài: Spinosaurus (id: 'spinosaurus') — Hệ Cạn/Bán Thủy | SizeTier 3 | Tier Apex | Carnivore | Cánh Buồm & Song Chưởng Vuốt Móc
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 104x68 -> 148x97px đúng tầm vóc đại thủy quái lưỡng cư Spinosaurus (scale 2.20, HP 820, Oxy 480):
 *   cánh buồm lưng vòm khổng lồ với các nan xương gai đốt sống nổi khối rực cam hoàng hôn (#ff7d38), hộp sọ mõm cá sấu
 *   thuôn dài đầy răng nanh hình nón kèm mào mũi nhỏ, cổ chữ S linh hoạt, cặp tay trước cơ bắp 3 vuốt móc sắc bén
 *   và đuôi vây chèo bán thủy sinh thuôn dài màu xanh ngọc sông (#2b8a82); 0% khối hộp chữ nhật thô.
 * - Phối màu xanh ngọc sông (#2b8a82) + vằn thủy sinh sẫm, bụng cát sông kem & cánh buồm cam rực độc nhất, đổ bóng
 *   4 sắc độ thể tích (rimHighlight -> base -> midShadow -> deep), chân & tay phía xa tối hơn 21% lệch pha 5px.
 * - Đòn Cắn Mõm Cá Sấu & Vả Song Chưởng Vuốt Móc AOE 3 pha (Anticipation rướn ngực thu tay há hàm -> Strike lao cắn
 *   quét 2 vuốt móc kèm vệt chém sắc -> Recoil), 2 bàn chân chạm sát đáy khung vẽ (y = 66 -> 0px hở đất ở cả 4 hướng),
 *   chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor cả 4 hướng (up đặt yên giữa lưng
 *   không đội lên cổ/đầu, down cổ/đầu đè lên trước mũi yên).
 * - Hỗ trợ đầy đủ Con Non dễ thương (isBaby: đầu tròn mõm ngắn, cánh buồm nhỏ bo tròn đáng yêu, mắt to 2 đốm sáng,
 *   má hồng), dị hình Đực/Cái (Đực buồm cao rực hơn + mào mũi nổi rõ), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 104;
  const CELL_H = 68;
  const DISPLAY_W = 148;
  const DISPLAY_H = 97;

  // Scratch Offscreen Canvas tái sử dụng duy nhất cho drawLive (0 cấp phát mỗi frame, 0% shadowBlur)
  const LIVE_CELL = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  const LIVE_MASK = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  const LIVE_OUT = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  let LIVE_CELL_CTX = null;
  let LIVE_MASK_CTX = null;
  let LIVE_OUT_CTX = null;

  if (LIVE_CELL && LIVE_MASK && LIVE_OUT) {
    LIVE_CELL.width = CELL_W; LIVE_CELL.height = CELL_H;
    LIVE_MASK.width = CELL_W; LIVE_MASK.height = CELL_H;
    LIVE_OUT.width = CELL_W;  LIVE_OUT.height = CELL_H;
    LIVE_CELL_CTX = LIVE_CELL.getContext('2d');
    LIVE_MASK_CTX = LIVE_MASK.getContext('2d');
    LIVE_OUT_CTX = LIVE_OUT.getContext('2d');
    if (LIVE_CELL_CTX) LIVE_CELL_CTX.imageSmoothingEnabled = false;
    if (LIVE_MASK_CTX) LIVE_MASK_CTX.imageSmoothingEnabled = false;
    if (LIVE_OUT_CTX) LIVE_OUT_CTX.imageSmoothingEnabled = false;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function px(ctx, x, y, w, h, color) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, rw, rh);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 43, g: 138, b: 130 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 43, g: 138, b: 130 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const cr = clamp(Math.round(r), 0, 255);
    const cg = clamp(Math.round(g), 0, 255);
    const cb = clamp(Math.round(b), 0, 255);
    return '#' + ((1 << 24) + (cr << 16) + (cg << 8) + cb).toString(16).slice(1);
  }

  function shadeHex(hex, factor) {
    const c = hexToRgb(hex);
    return rgbToHex(c.r * factor, c.g * factor, c.b * factor);
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = clamp(t, 0, 1);
    return rgbToHex(
      a.r + (b.r - a.r) * k,
      a.g + (b.g - a.g) * k,
      a.b + (b.b - a.b) * k
    );
  }

  function make4Tones(baseHex, rimMix, midFactor, deepFactor) {
    return {
      rim: mixHex(baseHex, '#fff8e8', rimMix != null ? rimMix : 0.30),
      base: baseHex,
      mid: shadeHex(baseHex, midFactor != null ? midFactor : 0.80),
      deep: shadeHex(baseHex, deepFactor != null ? deepFactor : 0.58)
    };
  }

  function darken4Tones(tones, factor) {
    const f = factor != null ? factor : 0.79;
    return {
      rim: shadeHex(tones.rim, f),
      base: shadeHex(tones.base, f),
      mid: shadeHex(tones.mid, f),
      deep: shadeHex(tones.deep, f)
    };
  }

  function resolvePalette(pal) {
    const src = pal || {};
    const baseHex = src.body || src.primary || src.color || '#2b8a82';
    const accentHex = src.accent || src.secondary || '#ff7d38';
    const elemType = src.element || src.elementType || src.elem || null;

    const body = make4Tones(baseHex, 0.28, 0.80, 0.56);
    const bodyFar = darken4Tones(body, 0.79);
    const dorsal = make4Tones(mixHex(baseHex, '#113a3d', 0.45), 0.16, 0.78, 0.55);
    const belly = make4Tones(mixHex(baseHex, '#e2e9dc', 0.68), 0.26, 0.84, 0.66);
    const bellyFar = darken4Tones(belly, 0.79);
    const sail = make4Tones(accentHex, 0.36, 0.80, 0.56);
    const sailFar = darken4Tones(sail, 0.79);
    const sailRib = make4Tones(mixHex(accentHex, '#fff0c2', 0.44), 0.30, 0.78, 0.56);
    const sailBase = make4Tones(mixHex(baseHex, '#143336', 0.52), 0.14, 0.78, 0.55);
    const finTip = make4Tones(mixHex(accentHex, '#ffbe55', 0.42), 0.34, 0.82, 0.60);
    const claw = make4Tones('#dfd4bc', 0.26, 0.76, 0.50);
    const clawFar = darken4Tones(claw, 0.79);
    const tooth = '#f7f4e8';
    const mouthInner = '#8f2c38';
    const mouthDeep = '#581722';
    const eyeIris = '#ffd242';
    const eyePupil = '#161414';
    const outline = src.outline || '#102226';

    let elemGlow = null;
    if (elemType === 'fire') elemGlow = '#ff7024';
    else if (elemType === 'ice') elemGlow = '#7ce8ff';
    else if (elemType === 'lightning') elemGlow = '#ffe652';
    else if (elemType === 'poison') elemGlow = '#82f046';

    return {
      body, bodyFar, dorsal, belly, bellyFar,
      sail, sailFar, sailRib, sailBase, finTip,
      claw, clawFar, tooth, mouthInner, mouthDeep,
      eyeIris, eyePupil, outline, elemType, elemGlow,
      cheek: '#f58a99'
    };
  }

  /**
   * Vẽ khối elip hữu cơ 4 sắc độ thể tích (rim -> base -> mid -> deep) bằng pixel bước mượt
   */
  function drawOrganicEllipse(ctx, cx, cy, rx, ry, tones, lightDir) {
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const x0 = Math.round(cx);
    const y0 = Math.round(cy);
    const lx = lightDir || -0.3;

    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.sqrt(Math.max(0, 1 - ny * ny));
      const halfW = Math.round(rxi * span);
      if (halfW <= 0 && rxi > 1) continue;
      const py = y0 + dy;
      if (py < 1 || py > CELL_H - 2) continue;

      const xL = Math.max(1, x0 - halfW);
      const xR = Math.min(CELL_W - 2, x0 + halfW);
      if (xR < xL) continue;

      for (let pxX = xL; pxX <= xR; pxX++) {
        const nx = (pxX - x0) / Math.max(1, rxi);
        const shade = ny * 0.72 + nx * lx * 0.42;
        let col = tones.base;
        if (shade < -0.44) col = tones.rim;
        else if (shade > 0.48) col = tones.deep;
        else if (shade > 0.14) col = tones.mid;
        ctx.fillStyle = col;
        ctx.fillRect(pxX, py, 1, 1);
      }
    }
  }

  /**
   * Vẽ đoạn cơ thể thuôn mượt (cổ, đuôi, chân, tay) theo đường thẳng nối 2 tâm với bán kính biến thiên
   */
  function drawTaperedSegment(ctx, x1, y1, x2, y2, r1, r2, tones) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.35));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x1 + dx * t;
      const cy = y1 + dy * t;
      const r = r1 + (r2 - r1) * t;
      if (r <= 0.75) {
        const ix = Math.round(cx);
        const iy = Math.round(cy);
        if (ix >= 1 && ix <= CELL_W - 2 && iy >= 1 && iy <= CELL_H - 2) {
          ctx.fillStyle = tones.base;
          ctx.fillRect(ix, iy, 1, 1);
        }
        continue;
      }
      const ri = Math.max(1, Math.round(r));
      const ix0 = Math.round(cx);
      const iy0 = Math.round(cy);
      for (let oy = -ri; oy <= ri; oy++) {
        const py = iy0 + oy;
        if (py < 1 || py > CELL_H - 2) continue;
        const ny = oy / ri;
        const hw = Math.round(ri * Math.sqrt(Math.max(0, 1 - ny * ny)));
        const xl = Math.max(1, ix0 - hw);
        const xr = Math.min(CELL_W - 2, ix0 + hw);
        let col = tones.base;
        if (ny < -0.45) col = tones.rim;
        else if (ny > 0.45) col = tones.deep;
        else if (ny > 0.12) col = tones.mid;
        ctx.fillStyle = col;
        ctx.fillRect(xl, py, xr - xl + 1, 1);
      }
    }
  }

  /**
   * Vẽ bàn chân 3 ngón có màng bán thủy sinh + vuốt chạm sát đáy khung (y = groundY)
   */
  function drawSpinoFootSide(ctx, ankleX, ankleY, groundY, facingDir, tones, clawTones, isBaby, liftY) {
    const fy = clamp(Math.round(groundY - (liftY || 0)), 10, CELL_H - 2);
    const f = facingDir; // -1 left, +1 right
    const ax = Math.round(ankleX);

    // Cổ chân nối xuống mu bàn chân
    drawTaperedSegment(ctx, ax, Math.round(ankleY), ax + f * 1, fy - 2, isBaby ? 2.0 : 2.5, isBaby ? 1.5 : 1.9, tones);

    // Bàn chân chắc chạm phẳng mặt đất tại y = fy
    const footLen = isBaby ? 6 : 8;
    const startX = f < 0 ? ax - footLen + 2 : ax - 1;
    px(ctx, clamp(startX, 1, CELL_W - 2 - footLen), fy - 2, footLen, 2, tones.mid);
    px(ctx, clamp(startX + (f < 0 ? 1 : 0), 1, CELL_W - 2 - (footLen - 1)), fy - 1, footLen - 1, 1, tones.deep);
    px(ctx, clamp(ax - 1, 1, CELL_W - 4), fy - 3, 3, 1, tones.rim);

    // Ngón sau (dewclaw)
    const backX = clamp(ax - f * (isBaby ? 2 : 3), 1, CELL_W - 2);
    px(ctx, backX, fy - 1, 1, 1, clawTones.mid);
    px(ctx, backX, fy, 1, 1, tones.deep);

    // 2 ngón trước + móng vuốt sắc chạm đúng y = fy
    const tipX = clamp(ax + f * (isBaby ? 5 : 7), 1, CELL_W - 2);
    const midTipX = clamp(ax + f * (isBaby ? 4 : 5), 1, CELL_W - 2);
    px(ctx, midTipX, fy, 2, 1, tones.deep);
    px(ctx, tipX, fy - 1, 1, 1, clawTones.rim);
    px(ctx, tipX, fy, 1, 1, clawTones.base);
  }

  /**
   * Vẽ cánh tay săn mồi cơ bắp 3 vuốt móc sắc lẹm đặc trưng của Spinosaurus
   */
  function drawSpinoArmSide(ctx, shX, shY, facingDir, tones, clawTones, isBaby, swingX, swingY, isAtk, strike) {
    const f = facingDir;
    const sx = Math.round(shX);
    const sy = Math.round(shY);
    const atkReach = isAtk ? Math.round(strike * (isBaby ? 4 : 7)) : 0;
    const atkLift = isAtk ? Math.round(strike * (isBaby ? 2 : 4)) : 0;

    const elbowX = sx + f * (isBaby ? 2 : 3) + Math.round((swingX || 0) * 0.5);
    const elbowY = sy + (isBaby ? 4 : 6) + Math.round((swingY || 0) * 0.4) - Math.round(atkLift * 0.4);
    const wristX = elbowX + f * ((isBaby ? 3 : 5) + atkReach) + Math.round((swingX || 0) * 0.6);
    const wristY = elbowY + (isBaby ? 3 : 4) - atkLift;

    drawTaperedSegment(ctx, sx, sy, elbowX, elbowY, isBaby ? 2.1 : 2.8, isBaby ? 1.7 : 2.2, tones);
    drawTaperedSegment(ctx, elbowX, elbowY, wristX, wristY, isBaby ? 1.7 : 2.2, isBaby ? 1.3 : 1.6, tones);

    // 3 vuốt móc cong sắc bén (ngón cái móc cực lớn)
    const cLen = isBaby ? 2 : 4;
    for (let c = 0; c < 3; c++) {
      const cx0 = wristX + f * (1 + (c === 1 ? 1 : 0));
      const cy0 = wristY - 1 + c;
      for (let k = 0; k < cLen; k++) {
        const pxX = clamp(cx0 + f * k, 1, CELL_W - 2);
        const pxY = clamp(cy0 + (k >= 2 ? 1 : 0), 1, CELL_H - 2);
        ctx.fillStyle = k === 0 ? clawTones.base : (k === cLen - 1 ? clawTones.rim : clawTones.mid);
        ctx.fillRect(pxX, pxY, 1, 1);
      }
    }
  }

  /**
   * Vẽ Cánh Buồm Lưng Khổng Lồ (Iconic Arch Dorsal Sail) góc ngang với nan xương gai nổi khối
   */
  function drawDorsalSailSide(ctx, cx, backY, facingDir, p, isBaby, isMale, breathY) {
    const f = facingDir; // -1 left, +1 right
    const spanBack = isBaby ? 11 : 19;
    const spanFront = isBaby ? 10 : 17;
    const maxH = isBaby ? 9 : (isMale ? 20 : 17);
    const by = Math.round(backY + breathY * 0.5);

    for (let dx = -spanBack; dx <= spanFront; dx++) {
      // Dịch nhẹ đỉnh vòm về phía lưng giữa
      const x = Math.round(cx + dx * f);
      if (x < 2 || x > CELL_W - 3) continue;

      const u = (dx + spanBack) / (spanBack + spanFront); // 0 (sau) -> 1 (trước)
      // Đường cong vòm Spinosaurus đặc trưng: dốc nhẹ phía sau, vòm cao ở giữa, bo tròn gọn phía vai
      const arch = Math.sin(u * Math.PI);
      const lobe = Math.pow(arch, 0.72) * (0.88 + 0.16 * Math.sin(u * Math.PI * 2.1));
      const colH = Math.max(1, Math.round(maxH * lobe));

      // Kiểm tra vị trí nan xương gai đốt sống (cách đều 3-4px)
      const spineIndex = Math.round(u * (isBaby ? 6 : 10));
      const isRib = Math.abs(u * (isBaby ? 6 : 10) - spineIndex) < 0.17;

      for (let h = 0; h < colH; h++) {
        const y = by - h;
        if (y < 2 || y > CELL_H - 3) continue;

        const hr = h / Math.max(1, colH); // 0 đáy -> 1 đỉnh buồm
        let col;
        if (hr >= 0.86) {
          col = p.finTip.rim; // viền đỉnh sáng nắng
        } else if (hr <= 0.16) {
          col = isRib ? p.body.mid : p.sailBase.base; // chân buồm hòa vào sống lưng
        } else if (isRib) {
          col = hr > 0.62 ? p.sailRib.rim : (hr > 0.30 ? p.sailRib.base : p.sailRib.mid);
        } else {
          // Dải chuyển sắc thể tích trên màng buồm
          if (hr > 0.65) col = p.sail.rim;
          else if (hr > 0.34) col = p.sail.base;
          else col = p.sail.mid;
          // Hoa văn đốm tròn/vệt ngang đặc trưng của Spinosaurus
          if (!isBaby && hr > 0.38 && hr < 0.60 && ((Math.abs(dx) % 6) === 2)) {
            col = p.sail.deep;
          }
        }
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }

      // Đỉnh nan gai nhô nhẹ 1px tạo răng cưa tự nhiên (không khối hộp)
      if (isRib && colH >= 5) {
        const tipY = by - colH;
        if (tipY >= 2) {
          ctx.fillStyle = p.elemGlow || p.sailRib.rim;
          ctx.fillRect(x, tipY, 1, 1);
        }
      }
    }

    // Điểm nhấn nguyên tố dọc đỉnh buồm
    if (p.elemGlow && !isBaby) {
      for (let k = -12; k <= 12; k += 4) {
        const gx = Math.round(cx + k * f);
        const u = (k + spanBack) / (spanBack + spanFront);
        const arch = Math.sin(clamp(u, 0.05, 0.95) * Math.PI);
        const gy = Math.round(by - maxH * Math.pow(arch, 0.72) + 2);
        if (gx >= 2 && gx <= CELL_W - 3 && gy >= 2 && gy <= CELL_H - 3) {
          px(ctx, gx, gy, 2, 1, p.elemGlow);
        }
      }
    }
  }

  /**
   * Vẽ Đuôi Vây Chèo Lưỡng Cư (Aquatic Paddle Tail) góc ngang uốn lượn 2 đốt lệch pha
   */
  function drawPaddleTailSide(ctx, baseX, baseY, facingDir, p, isBaby, tail0, tail1) {
    const f = facingDir; // hướng đầu; đuôi kéo về phía -f
    const b = -f;
    const len1 = isBaby ? 12 : 18;
    const len2 = isBaby ? 11 : 19;

    const midX = baseX + b * len1 + (tail0 ? tail0.dx * 0.5 : 0);
    const midY = baseY - (isBaby ? 1 : 2) + (tail0 ? tail0.dy * 0.6 : 0);
    const tipX = clamp(midX + b * len2 + (tail1 ? tail1.dx * 0.7 : 0), 3, CELL_W - 4);
    const tipY = clamp(midY - (isBaby ? 2 : 3) + (tail1 ? tail1.dy * 0.9 : 0), 8, CELL_H - 12);

    // Màng vây chèo trên và dưới đuôi (bản rộng hình mái chèo bán thủy sinh)
    const steps = isBaby ? 16 : 26;
    for (let i = 3; i <= steps; i++) {
      const t = i / steps;
      const sx = t < 0.5
        ? baseX + (midX - baseX) * (t * 2)
        : midX + (tipX - midX) * ((t - 0.5) * 2);
      const sy = t < 0.5
        ? baseY + (midY - baseY) * (t * 2)
        : midY + (tipY - midY) * ((t - 0.5) * 2);

      const finEnvelope = Math.sin(clamp((t - 0.1) / 0.9, 0, 1) * Math.PI);
      const topH = Math.round((isBaby ? 3.5 : 6.2) * Math.pow(finEnvelope, 0.75));
      const botH = Math.round((isBaby ? 2.2 : 3.8) * Math.pow(finEnvelope, 0.8));

      const ix = clamp(Math.round(sx), 2, CELL_W - 3);
      for (let h = 1; h <= topH; h++) {
        const py = clamp(Math.round(sy - h), 2, CELL_H - 3);
        const hr = h / Math.max(1, topH);
        ctx.fillStyle = hr > 0.65 ? p.sail.rim : (hr > 0.32 ? p.sail.base : p.body.mid);
        ctx.fillRect(ix, py, 1, 1);
      }
      for (let h = 1; h <= botH; h++) {
        const py = clamp(Math.round(sy + h), 2, CELL_H - 3);
        ctx.fillStyle = h === botH ? p.belly.mid : p.body.deep;
        ctx.fillRect(ix, py, 1, 1);
      }
    }

    // Trục cơ đuôi thuôn mượt 4 sắc độ đè lên màng vây
    drawTaperedSegment(ctx, baseX, baseY, midX, midY, isBaby ? 4.4 : 6.2, isBaby ? 2.8 : 3.8, p.body);
    drawTaperedSegment(ctx, midX, midY, tipX, tipY, isBaby ? 2.8 : 3.8, isBaby ? 1.1 : 1.4, p.body);

    // Vằn thủy sinh sẫm dọc thân đuôi
    for (let k = 1; k <= (isBaby ? 3 : 5); k++) {
      const tk = k / (isBaby ? 4 : 6);
      const vx = Math.round(baseX + (tipX - baseX) * tk);
      const vy = Math.round(baseY + (tipY - baseY) * tk);
      px(ctx, clamp(vx, 2, CELL_W - 4), clamp(vy - 2, 2, CELL_H - 4), 2, 3, p.dorsal.deep);
    }
  }

  /**
   * Vẽ Đầu Mõm Cá Sấu Thuôn Dài (Elongated Crocodilian Skull) góc ngang + Mào mũi + Răng nanh hình nón
   */
  function drawCrocHeadSide(ctx, headX, headY, facingDir, p, isBaby, isMale, pose) {
    const f = facingDir; // -1 left, +1 right
    const hx = Math.round(headX);
    const hy = Math.round(headY);
    const jawOpen = pose.isAtk
      ? clamp(Math.round((pose.anticipation * 3.5 + pose.strike * 5.2) * (isBaby ? 0.65 : 1)), 0, 6)
      : (pose.isKO ? 1 : 0);

    // Hộp sọ sau
    drawOrganicEllipse(ctx, hx, hy, isBaby ? 6.0 : 7.5, isBaby ? 4.8 : 5.6, p.body, -f * 0.35);

    // Mõm cá sấu thuôn dài đặc trưng (con non ngắn tròn dễ thương hơn)
    const snoutLen = isBaby ? 9 : 16;
    const snoutTipX = clamp(hx + f * snoutLen, 2, CELL_W - 3);
    const snoutMidX = hx + f * Math.round(snoutLen * 0.55);

    // Hàm trên
    drawTaperedSegment(ctx, hx + f * 3, hy - 1, snoutMidX, hy - 1, isBaby ? 3.5 : 4.2, isBaby ? 2.6 : 3.1, p.body);
    drawTaperedSegment(ctx, snoutMidX, hy - 1, snoutTipX, hy, isBaby ? 2.6 : 3.1, isBaby ? 1.8 : 2.3, p.body);

    // Đầu mõm hơi phình nhẹ đặc trưng của Spinosaurus (rosette bắt cá)
    drawOrganicEllipse(ctx, snoutTipX, hy + 0.5, isBaby ? 2.0 : 2.6, isBaby ? 1.8 : 2.2, p.body, -f * 0.3);
    // Lỗ mũi nằm lùi giữa mõm (đặc trưng giải phẫu bán thủy sinh)
    px(ctx, clamp(snoutMidX + f * 1, 2, CELL_W - 3), hy - 2, 1, 1, p.outline);

    // Mào mũi hình lưỡi liềm màu cam rực (Đực nổi cao hơn Cái; con non là chấm cam nhỏ)
    const crestX = hx + f * (isBaby ? 4 : 6);
    if (isBaby) {
      px(ctx, clamp(crestX, 2, CELL_W - 3), hy - 4, 2, 1, p.sail.rim);
    } else {
      const crestH = isMale ? 4 : 3;
      for (let h = 0; h < crestH; h++) {
        const w = Math.max(1, 4 - h);
        const cx0 = f < 0 ? crestX - w + 1 : crestX;
        px(ctx, clamp(cx0, 2, CELL_W - 3), hy - 4 - h, w, 1, h === crestH - 1 ? p.sail.rim : p.sail.base);
      }
    }

    // Khoang miệng & hàm dưới
    const lowerY = hy + (isBaby ? 2 : 3) + jawOpen;
    if (jawOpen > 0) {
      // Vòm miệng đỏ sẫm
      const mStartX = f < 0 ? snoutTipX + 2 : hx + 2;
      const mW = Math.max(3, Math.abs(snoutTipX - hx) - 4);
      px(ctx, clamp(mStartX, 2, CELL_W - 3 - mW), hy + 1, mW, jawOpen + 1, p.mouthInner);
      px(ctx, clamp(hx + f * 2, 2, CELL_W - 5), hy + 1, 3, jawOpen, p.mouthDeep);
    }

    // Hàm dưới thuôn dài
    drawTaperedSegment(ctx, hx + f * 2, hy + (isBaby ? 2 : 3), snoutTipX - f * 1, lowerY, isBaby ? 2.0 : 2.4, isBaby ? 1.2 : 1.5, p.belly);

    // Răng nanh hình nón đan xen dọc hàm trên & hàm dưới
    const toothCount = isBaby ? 3 : 6;
    for (let i = 0; i < toothCount; i++) {
      const tx = Math.round(hx + f * ((isBaby ? 4 : 5) + i * (isBaby ? 2 : 2.1)));
      if (tx < 2 || tx > CELL_W - 3) continue;
      const longFang = (!isBaby && (i === 1 || i === 4));
      px(ctx, tx, hy + 2, 1, longFang ? 2 : 1, p.tooth);
      if (jawOpen >= 2 && i % 2 === 1) {
        px(ctx, tx, lowerY - 1, 1, 1, p.tooth);
      }
    }

    // Mắt (Con non mắt to tròn 2 đốm sáng + má hồng; Trưởng thành mắt vàng hổ phách sắc lẹm)
    const eyeX = clamp(hx + f * (isBaby ? 2 : 3), 2, CELL_W - 4);
    const eyeY = hy - (isBaby ? 1 : 2);
    if (pose.isKO) {
      px(ctx, eyeX, eyeY, 2, 1, p.outline);
      px(ctx, eyeX + 1, eyeY + 1, 1, 1, p.outline);
    } else if (pose.isBlink) {
      px(ctx, eyeX, eyeY + 1, isBaby ? 3 : 2, 1, p.outline);
    } else if (isBaby) {
      // Mắt con non to tròn long lanh + 2 đốm sáng + má hồng
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 3, '#171516');
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 1, 1, '#ffffff');
      px(ctx, eyeX + (f < 0 ? 1 : 2), eyeY + 1, 1, 1, '#ffffff');
      // Má hồng dễ thương
      px(ctx, clamp(eyeX + f * 1, 2, CELL_W - 4), eyeY + 2, 2, 1, p.cheek);
    } else {
      // Mắt săn mồi trưởng thành + gờ mày gồ
      px(ctx, eyeX - (f < 0 ? 1 : 0), eyeY - 1, 3, 1, p.dorsal.deep);
      px(ctx, eyeX, eyeY, 2, 2, p.eyeIris);
      px(ctx, eyeX + (f < 0 ? 0 : 1), eyeY, 1, 2, p.eyePupil);
      px(ctx, eyeX + (f < 0 ? 1 : 0), eyeY, 1, 1, '#ffffff');
    }

    // Hiệu ứng vệt chém & bọt nước khi Strike
    if (pose.isAtk && pose.strike > 0.25) {
      const fxX = clamp(snoutTipX + f * 2, 1, CELL_W - 3);
      const fxY = clamp(hy + 1, 2, CELL_H - 8);
      const slashCol = p.elemGlow || '#fff4cc';
      px(ctx, fxX, fxY - 2, 2, 1, slashCol);
      px(ctx, clamp(fxX + f * 1, 1, CELL_W - 3), fxY, 2, 1, slashCol);
      px(ctx, fxX, fxY + 2, 2, 1, p.sail.rim);
    }
  }

  /**
   * Dựng hình Spinosaurus góc ngang (Left / Right) — 2.5D rõ chân/tay xa tối hơn 21% lệch pha 5px
   */
  function renderSideView(ctx, facingDir, pose, p, isBaby, isMale) {
    const f = facingDir; // -1 left, +1 right
    const groundY = CELL_H - 2; // 66 -> 1px outline tại y = 67 (footGap = 0)

    if (pose.isKO) {
      // Tư thế KO/Corpse nằm ngang gọn gàng trong khung, cánh buồm hạ thấp
      const cy = groundY - (isBaby ? 7 : 9);
      const cx = Math.round(CELL_W * 0.50);
      drawDorsalSailSide(ctx, cx - f * 2, cy - 3, f, p, isBaby, isMale, 0);
      drawPaddleTailSide(ctx, cx - f * (isBaby ? 9 : 14), cy + 1, f, p, isBaby, { dx: 0, dy: 4 }, { dx: 0, dy: 5 });
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 13 : 19, isBaby ? 6 : 8, p.body, -f * 0.3);
      drawOrganicEllipse(ctx, cx + f * 2, cy + 3, isBaby ? 9 : 13, isBaby ? 3 : 4, p.belly, -f * 0.2);
      drawSpinoFootSide(ctx, cx - f * 6, cy + 4, groundY, f, p.bodyFar, p.clawFar, isBaby, 0);
      drawSpinoFootSide(ctx, cx - f * 1, cy + 5, groundY, f, p.body, p.claw, isBaby, 0);
      drawSpinoArmSide(ctx, cx + f * (isBaby ? 7 : 11), cy + 2, f, p.body, p.claw, isBaby, 0, 2, false, 0);
      drawCrocHeadSide(ctx, cx + f * (isBaby ? 15 : 22), groundY - (isBaby ? 5 : 6), f, p, isBaby, isMale, pose);
      return;
    }

    const breathY = pose.breathY || 0;
    const atkLean = pose.isAtk ? (pose.strike * 5 - pose.anticipation * 3) : 0;
    const atkDrop = pose.isAtk ? (pose.strike * 2 - pose.anticipation * 2.5) : 0;

    // Tâm thân chính
    const torsoX = Math.round(CELL_W * 0.50 + f * (atkLean * 0.45));
    const torsoY = Math.round((isBaby ? 45 : 41) + breathY + atkDrop * 0.4);

    // Pha chân đi bộ
    const farStepX = pose.legFar ? pose.legFar.x * 1.4 : 0;
    const farStepY = pose.legFar ? Math.max(0, -pose.legFar.y * 1.1) : 0;
    const nearStepX = pose.legNear ? pose.legNear.x * 1.4 : 0;
    const nearStepY = pose.legNear ? Math.max(0, -pose.legNear.y * 1.1) : 0;

    // 1. Cánh tay phía xa (tối hơn 21%, lệch pha +5px về phía trước)
    const shX = torsoX + f * (isBaby ? 8 : 13);
    const shY = torsoY + (isBaby ? 1 : 2);
    drawSpinoArmSide(
      ctx,
      shX + f * 5,
      shY - 1,
      f,
      p.bodyFar,
      p.clawFar,
      isBaby,
      -nearStepX * 0.6,
      0,
      pose.isAtk,
      pose.strike
    );

    // 2. Chân phía xa (tối hơn 21%, lệch pha 5px)
    const hipX = torsoX - f * (isBaby ? 4 : 6);
    const hipY = torsoY + (isBaby ? 3 : 4);
    const farHipX = hipX + f * 5;
    const farKneeX = farHipX + f * (isBaby ? 2 : 3) + farStepX * 0.6;
    const farKneeY = hipY + (isBaby ? 6 : 9);
    const farAnkleX = farHipX - f * 1 + farStepX;
    const farAnkleY = groundY - (isBaby ? 4 : 6) - farStepY;
    drawTaperedSegment(ctx, farHipX, hipY, farKneeX, farKneeY, isBaby ? 4.0 : 5.4, isBaby ? 2.8 : 3.7, p.bodyFar);
    drawTaperedSegment(ctx, farKneeX, farKneeY, farAnkleX, farAnkleY, isBaby ? 2.6 : 3.5, isBaby ? 1.8 : 2.3, p.bodyFar);
    drawSpinoFootSide(ctx, farAnkleX, farAnkleY, groundY, f, p.bodyFar, p.clawFar, isBaby, farStepY);

    // 3. Cánh buồm lưng khổng lồ (Iconic Sail) đặt trên sống lưng
    drawDorsalSailSide(ctx, torsoX - f * 1, torsoY - (isBaby ? 5 : 7), f, p, isBaby, isMale, breathY);

    // 4. Đuôi vây chèo bán thủy sinh thuôn dài
    drawPaddleTailSide(
      ctx,
      torsoX - f * (isBaby ? 10 : 15),
      torsoY + (isBaby ? 1 : 1),
      f,
      p,
      isBaby,
      pose.tail0,
      pose.tail1
    );

    // 5. Thân chính hữu cơ 4 sắc độ + bụng kem + vằn lưng thủy sinh
    drawOrganicEllipse(ctx, torsoX, torsoY, isBaby ? 13 : 19, isBaby ? 7.5 : 10.0, p.body, -f * 0.35);
    // Bụng cát kem cong dưới
    drawOrganicEllipse(ctx, torsoX + f * 2, torsoY + (isBaby ? 3.5 : 4.8), isBaby ? 9.5 : 14.5, isBaby ? 3.6 : 4.8, p.belly, -f * 0.2);
    // Vằn lưng sẫm đặc trưng loài
    for (let s = -2; s <= 2; s++) {
      const sx = torsoX + s * (isBaby ? 4 : 6);
      const sy = torsoY - (isBaby ? 4 : 6);
      px(ctx, clamp(sx, 2, CELL_W - 4), clamp(sy, 2, CELL_H - 4), 2, isBaby ? 4 : 6, p.dorsal.mid);
      px(ctx, clamp(sx + f, 2, CELL_W - 4), clamp(sy + 1, 2, CELL_H - 4), 1, isBaby ? 3 : 4, p.dorsal.deep);
    }

    // 6. Cổ chữ S uốn cong uyển chuyển
    const neckBaseX = torsoX + f * (isBaby ? 9 : 14);
    const neckBaseY = torsoY - (isBaby ? 2 : 3);
    const neckMidX = neckBaseX + f * (isBaby ? 4 : 7) + (pose.neck0 ? pose.neck0.dx * 0.5 : 0);
    const neckMidY = neckBaseY - (isBaby ? 4 : 6) + (pose.neck0 ? pose.neck0.dy * 0.5 : 0) + atkDrop * 0.4;
    const headX = clamp(
      neckMidX + f * (isBaby ? 3 : 6) + (pose.glanceX || 0) * 1.2 + f * (atkLean * 0.55),
      isBaby ? 13 : 20,
      CELL_W - (isBaby ? 14 : 21)
    );
    const headY = clamp(
      neckMidY - (isBaby ? 3 : 4) + (pose.glanceY || 0) * 0.8 + atkDrop * 0.5,
      10,
      CELL_H - 18
    );

    drawTaperedSegment(ctx, neckBaseX, neckBaseY, neckMidX, neckMidY, isBaby ? 4.8 : 6.4, isBaby ? 3.8 : 5.0, p.body);
    drawTaperedSegment(ctx, neckMidX, neckMidY, headX, headY + 1, isBaby ? 3.8 : 5.0, isBaby ? 3.4 : 4.4, p.body);
    // Dải cổ bụng sáng
    drawTaperedSegment(ctx, neckBaseX + f * 1, neckBaseY + 3, neckMidX + f * 1, neckMidY + 3, isBaby ? 2.0 : 2.6, isBaby ? 1.5 : 2.0, p.belly);

    // 7. Chân phía gần (sáng rõ nổi khối 4 sắc độ, bám đất y = 66)
    const nearKneeX = hipX + f * (isBaby ? 3 : 4) + nearStepX * 0.6;
    const nearKneeY = hipY + (isBaby ? 6 : 9);
    const nearAnkleX = hipX - f * 1 + nearStepX;
    const nearAnkleY = groundY - (isBaby ? 4 : 6) - nearStepY;
    drawOrganicEllipse(ctx, hipX, hipY, isBaby ? 5.0 : 6.8, isBaby ? 5.2 : 7.0, p.body, -f * 0.35);
    drawTaperedSegment(ctx, hipX, hipY + 1, nearKneeX, nearKneeY, isBaby ? 4.2 : 5.6, isBaby ? 2.9 : 3.9, p.body);
    drawTaperedSegment(ctx, nearKneeX, nearKneeY, nearAnkleX, nearAnkleY, isBaby ? 2.7 : 3.7, isBaby ? 1.9 : 2.5, p.body);
    drawSpinoFootSide(ctx, nearAnkleX, nearAnkleY, groundY, f, p.body, p.claw, isBaby, nearStepY);

    // 8. Cánh tay phía gần (3 vuốt móc sắc bén quét phía trước)
    drawSpinoArmSide(
      ctx,
      shX,
      shY,
      f,
      p.body,
      p.claw,
      isBaby,
      farStepX * 0.6,
      0,
      pose.isAtk,
      pose.strike
    );

    // 9. Đầu mõm cá sấu + mào mũi cam + răng nanh
    drawCrocHeadSide(ctx, headX, headY, f, p, isBaby, isMale, pose);
  }

  /**
   * Dựng hình Spinosaurus góc Chính diện (Down) — Cổ/đầu mõm cá sấu đè lên trước mũi yên, cánh buồm vươn cao phía sau
   */
  function renderFrontView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 66
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - (isBaby ? 8 : 10);
      // Buồm nghiêng sang một bên
      drawOrganicEllipse(ctx, cx + 6, cy - 5, isBaby ? 8 : 13, isBaby ? 4 : 6, p.sail, -0.3);
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 7 : 9, p.body, -0.3);
      drawOrganicEllipse(ctx, cx, cy + 3, isBaby ? 8 : 11, isBaby ? 4 : 5, p.belly, -0.2);
      // Chân chạm đất
      px(ctx, cx - 10, groundY - 2, 5, 3, p.body.mid);
      px(ctx, cx + 5, groundY - 2, 5, 3, p.body.mid);
      // Đầu hạ thấp
      drawOrganicEllipse(ctx, cx - 2, groundY - 5, isBaby ? 6 : 8, isBaby ? 4 : 5, p.body, -0.2);
      px(ctx, cx - 5, groundY - 6, 2, 1, p.outline);
      px(ctx, cx + 1, groundY - 6, 2, 1, p.outline);
      return;
    }

    const atkDrop = pose.isAtk ? (pose.strike * 3 - pose.anticipation * 2) : 0;
    const stepL = pose.legFar ? Math.max(0, -pose.legFar.y * 1.2) : 0;
    const stepR = pose.legNear ? Math.max(0, -pose.legNear.y * 1.2) : 0;
    const torsoY = Math.round((isBaby ? 44 : 40) + breathY + atkDrop * 0.4);

    // 1. Cánh buồm lưng vươn cao hùng vĩ phía sau đầu
    const sailH = isBaby ? 14 : (isMale ? 27 : 23);
    const sailTopY = Math.max(3, torsoY - (isBaby ? 7 : 9) - sailH);
    const sailBotY = torsoY - (isBaby ? 4 : 6);
    for (let y = sailTopY; y <= sailBotY; y++) {
      const t = (y - sailTopY) / Math.max(1, sailBotY - sailTopY); // 0 đỉnh -> 1 chân
      const halfW = Math.max(1, Math.round((isBaby ? 2.5 : 3.6) * (0.45 + 0.65 * Math.sin(t * Math.PI * 0.85))));
      const col = t < 0.18 ? p.finTip.rim : (t < 0.55 ? p.sail.rim : (t < 0.82 ? p.sail.base : p.sailBase.base));
      px(ctx, cx - halfW, y, halfW * 2 + 1, 1, col);
      // Nan xương giữa buồm nổi sáng
      px(ctx, cx, y, 1, 1, t < 0.25 ? (p.elemGlow || p.sailRib.rim) : p.sailRib.rim);
    }

    // 2. Đuôi ló nhẹ phía sau lệch pha
    const tailShift = pose.tail0 ? Math.round(pose.tail0.dx * 0.9) : 0;
    drawOrganicEllipse(ctx, cx + tailShift + 7, torsoY + 3, isBaby ? 3 : 4, isBaby ? 5 : 7, p.bodyFar, 0.2);

    // 3. Thân ngực vạm vỡ 4 sắc độ + bụng cát kem
    drawOrganicEllipse(ctx, cx, torsoY, isBaby ? 11.5 : 15.5, isBaby ? 9.5 : 13.0, p.body, -0.25);
    drawOrganicEllipse(ctx, cx, torsoY + (isBaby ? 2 : 3), isBaby ? 7.5 : 10.0, isBaby ? 6.5 : 8.8, p.belly, -0.15);

    // 4. Hai chân sau trụ vững chạm sát đáy (y = 66)
    const legSpan = isBaby ? 8 : 11;
    const legs = [
      { side: -1, lift: stepL },
      { side: 1, lift: stepR }
    ];
    for (let i = 0; i < legs.length; i++) {
      const s = legs[i].side;
      const ly = clamp(Math.round(groundY - legs[i].lift), 12, groundY);
      const lx = cx + s * legSpan;
      drawTaperedSegment(ctx, lx - s * 1, torsoY + 6, lx, ly - 3, isBaby ? 3.5 : 4.8, isBaby ? 2.2 : 3.0, p.body);
      // Bàn chân 3 ngón trải rộng bám đất tại y = ly
      px(ctx, lx - 3, ly - 2, 7, 2, p.body.mid);
      px(ctx, lx - 3, ly - 1, 7, 1, p.body.deep);
      px(ctx, lx - 3, ly, 2, 1, p.claw.base);
      px(ctx, lx - 1, ly, 2, 1, p.claw.rim);
      px(ctx, lx + 2, ly, 2, 1, p.claw.base);
    }

    // 5. Đôi tay trước 3 vuốt móc dang ngang sẵn sàng vả song chưởng
    const armSpread = isBaby ? 11 : 15;
    const atkOut = pose.isAtk ? Math.round(pose.strike * 4 - pose.anticipation * 2) : 0;
    for (let s = -1; s <= 1; s += 2) {
      const shX = cx + s * (isBaby ? 8 : 11);
      const shY = torsoY + (isBaby ? 1 : 1);
      const handX = clamp(cx + s * (armSpread + atkOut), 3, CELL_W - 4);
      const handY = clamp(torsoY + (isBaby ? 7 : 10) - (pose.isAtk ? Math.round(pose.strike * 3) : 0), 10, groundY - 4);
      drawTaperedSegment(ctx, shX, shY, handX, handY, isBaby ? 2.2 : 3.0, isBaby ? 1.5 : 2.0, p.body);
      // 3 vuốt móc hướng vào trong
      px(ctx, handX - s * 1, handY + 1, 1, isBaby ? 2 : 3, p.claw.rim);
      px(ctx, handX, handY + 1, 1, isBaby ? 2 : 3, p.claw.base);
      px(ctx, handX + s * 1, handY + 1, 1, isBaby ? 2 : 2, p.claw.mid);
    }

    // 6. Cổ & Đầu mõm cá sấu hướng thẳng về phía trước (đè lên trước mũi yên)
    const headX = cx + Math.round((pose.glanceX || 0) * 1.4);
    const headY = Math.round((isBaby ? 31 : 27) + breathY * 0.7 + atkDrop);
    const jawOpen = pose.isAtk ? clamp(Math.round(pose.anticipation * 3 + pose.strike * 5), 0, 5) : 0;

    // Cổ nối
    drawTaperedSegment(ctx, cx, torsoY - 5, headX, headY + 2, isBaby ? 5.0 : 6.5, isBaby ? 4.2 : 5.4, p.body);

    // Hộp sọ chính diện
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 7.2 : 8.8, isBaby ? 5.5 : 6.4, p.body, -0.25);

    // Mào mũi cam giữa sống mũi
    px(ctx, headX - 1, headY - (isBaby ? 5 : 7), 3, isBaby ? 2 : 4, p.sail.base);
    px(ctx, headX, headY - (isBaby ? 6 : 8), 1, isBaby ? 2 : 3, p.sail.rim);

    // Mõm cá sấu thuôn dài vươn xuống phía trước (foreshortened)
    const snoutH = isBaby ? 7 : 11;
    drawTaperedSegment(ctx, headX, headY + 2, headX, headY + snoutH, isBaby ? 4.2 : 5.0, isBaby ? 2.5 : 3.2, p.body);
    // Phình rosette đầu mõm
    drawOrganicEllipse(ctx, headX, headY + snoutH, isBaby ? 3.2 : 4.0, isBaby ? 2.2 : 2.6, p.body, -0.2);
    // 2 lỗ mũi
    px(ctx, headX - 2, headY + snoutH - 2, 1, 1, p.outline);
    px(ctx, headX + 2, headY + snoutH - 2, 1, 1, p.outline);

    // Há miệng khi tấn công + răng nanh 2 bên mõm
    if (jawOpen > 0) {
      px(ctx, headX - 3, headY + snoutH + 1, 7, jawOpen + 1, p.mouthInner);
      px(ctx, headX - 2, headY + snoutH + 1, 5, jawOpen, p.mouthDeep);
      // Hàm dưới
      px(ctx, headX - 3, headY + snoutH + jawOpen + 1, 7, 2, p.belly.mid);
    }
    // Răng nanh viền 2 bên hàm
    px(ctx, headX - 3, headY + snoutH + 1, 1, isBaby ? 1 : 2, p.tooth);
    px(ctx, headX - 1, headY + snoutH + 1, 1, 1, p.tooth);
    px(ctx, headX + 1, headY + snoutH + 1, 1, 1, p.tooth);
    px(ctx, headX + 3, headY + snoutH + 1, 1, isBaby ? 1 : 2, p.tooth);

    // Đôi mắt 2 bên sọ
    const eyeOff = isBaby ? 4 : 5;
    if (pose.isBlink) {
      px(ctx, headX - eyeOff - 1, headY, 3, 1, p.outline);
      px(ctx, headX + eyeOff - 1, headY, 3, 1, p.outline);
    } else if (isBaby) {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff - 1;
        px(ctx, ex, headY - 1, 3, 3, '#171516');
        px(ctx, ex, headY - 1, 1, 1, '#ffffff');
        px(ctx, ex + 2, headY + 1, 1, 1, '#ffffff');
        px(ctx, ex, headY + 2, 2, 1, p.cheek);
      }
    } else {
      for (let s = -1; s <= 1; s += 2) {
        const ex = headX + s * eyeOff;
        px(ctx, ex - 1, headY - 2, 3, 1, p.dorsal.deep);
        px(ctx, ex - 1, headY - 1, 2, 2, p.eyeIris);
        px(ctx, ex, headY - 1, 1, 2, p.eyePupil);
        px(ctx, ex - 1, headY - 1, 1, 1, '#ffffff');
      }
    }

    // Hiệu ứng vả song chưởng khi Strike
    if (pose.isAtk && pose.strike > 0.25) {
      const slashCol = p.elemGlow || '#fff4cc';
      px(ctx, clamp(cx - armSpread - 5, 2, CELL_W - 4), torsoY + 6, 2, 5, slashCol);
      px(ctx, clamp(cx + armSpread + 4, 2, CELL_W - 4), torsoY + 6, 2, 5, slashCol);
    }
  }

  /**
   * Dựng hình Spinosaurus góc Từ sau (Up) — Cánh buồm dọc sống lưng, yên đặt giữa lưng không đội lên cổ/đầu, đuôi vây chèo phía trước
   */
  function renderBackView(ctx, pose, p, isBaby, isMale) {
    const cx = Math.round(CELL_W * 0.50);
    const groundY = CELL_H - 2; // 66
    const breathY = pose.breathY || 0;

    if (pose.isKO) {
      const cy = groundY - (isBaby ? 8 : 10);
      drawOrganicEllipse(ctx, cx, cy, isBaby ? 12 : 16, isBaby ? 7 : 9, p.body, 0.2);
      drawOrganicEllipse(ctx, cx - 5, cy - 5, isBaby ? 8 : 12, isBaby ? 4 : 5, p.sail, 0.2);
      px(ctx, cx - 10, groundY - 2, 5, 3, p.body.mid);
      px(ctx, cx + 5, groundY - 2, 5, 3, p.body.mid);
      return;
    }

    const atkLift = pose.isAtk ? (pose.anticipation * 2.5 - pose.strike * 2) : 0;
    const stepL = pose.legFar ? Math.max(0, -pose.legFar.y * 1.2) : 0;
    const stepR = pose.legNear ? Math.max(0, -pose.legNear.y * 1.2) : 0;
    const torsoY = Math.round((isBaby ? 44 : 40) + breathY - atkLift * 0.4);

    // 1. Cổ & đầu vươn về phía trước (khuất một phần sau vai)
    const headX = cx + Math.round((pose.glanceX || 0) * 1.2);
    const headY = Math.round((isBaby ? 24 : 20) + breathY * 0.5 - atkLift * 0.6);
    drawTaperedSegment(ctx, cx, torsoY - 7, headX, headY + 3, isBaby ? 4.8 : 6.0, isBaby ? 3.8 : 4.8, p.bodyFar);
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 5.6 : 6.8, isBaby ? 4.4 : 5.0, p.bodyFar, 0.2);
    // Mào mũi nhô nhẹ trên đỉnh đầu
    px(ctx, headX - 1, headY - (isBaby ? 4 : 6), 3, isBaby ? 2 : 3, p.sail.mid);

    // 2. Đôi tay trước ló 2 bên sườn
    const armSpread = isBaby ? 11 : 15;
    const atkOut = pose.isAtk ? Math.round(pose.strike * 4) : 0;
    for (let s = -1; s <= 1; s += 2) {
      const hx = clamp(cx + s * (armSpread + atkOut), 3, CELL_W - 4);
      const hy = torsoY + (isBaby ? 3 : 4);
      drawTaperedSegment(ctx, cx + s * (isBaby ? 8 : 11), torsoY - 1, hx, hy, isBaby ? 2.0 : 2.8, isBaby ? 1.5 : 1.9, p.bodyFar);
      px(ctx, hx, hy + 1, 1, isBaby ? 2 : 3, p.clawFar.base);
    }

    // 3. Thân lưng rộng 4 sắc độ
    drawOrganicEllipse(ctx, cx, torsoY, isBaby ? 11.5 : 15.5, isBaby ? 9.5 : 13.0, p.body, 0.2);
    // Vằn lưng sẫm 2 bên hông
    for (let s = -1; s <= 1; s += 2) {
      px(ctx, cx + s * (isBaby ? 6 : 8), torsoY - 4, 2, isBaby ? 6 : 9, p.dorsal.mid);
      px(ctx, cx + s * (isBaby ? 8 : 11), torsoY - 2, 2, isBaby ? 4 : 6, p.dorsal.deep);
    }

    // 4. Hai chân sau vững chãi bám sát đáy (y = 66)
    const legSpan = isBaby ? 8 : 11;
    const legs = [
      { side: -1, lift: stepL },
      { side: 1, lift: stepR }
    ];
    for (let i = 0; i < legs.length; i++) {
      const s = legs[i].side;
      const ly = clamp(Math.round(groundY - legs[i].lift), 12, groundY);
      const lx = cx + s * legSpan;
      drawTaperedSegment(ctx, lx - s * 1, torsoY + 5, lx, ly - 3, isBaby ? 3.8 : 5.2, isBaby ? 2.3 : 3.2, p.body);
      // Gót chân & 3 móng sau chạm đúng y = ly
      px(ctx, lx - 3, ly - 2, 7, 2, p.body.mid);
      px(ctx, lx - 3, ly - 1, 7, 1, p.body.deep);
      px(ctx, lx - 3, ly, 2, 1, p.claw.mid);
      px(ctx, lx - 1, ly, 2, 1, p.body.deep);
      px(ctx, lx + 2, ly, 2, 1, p.claw.mid);
    }

    // 5. Cánh buồm lưng khổng lồ chạy dọc chính giữa sống lưng
    const sailH = isBaby ? 14 : (isMale ? 26 : 22);
    const sailTopY = Math.max(4, torsoY - (isBaby ? 5 : 6) - sailH);
    const sailBotY = torsoY + (isBaby ? 4 : 5);
    for (let y = sailTopY; y <= sailBotY; y++) {
      const t = (y - sailTopY) / Math.max(1, sailBotY - sailTopY);
      const halfW = Math.max(1, Math.round((isBaby ? 2.4 : 3.4) * (0.45 + 0.60 * Math.sin(t * Math.PI * 0.9))));
      const col = t < 0.16 ? p.finTip.rim : (t < 0.50 ? p.sail.rim : (t < 0.80 ? p.sail.base : p.sailBase.base));
      px(ctx, cx - halfW, y, halfW * 2 + 1, 1, col);
      // Sống gai giữa nổi rõ
      px(ctx, cx, y, 1, 1, t < 0.25 ? (p.elemGlow || p.sailRib.rim) : p.sailRib.base);
    }

    // 6. Đuôi vây chèo lưỡng cư uốn lượn phía trước (với màng vây cam-ngọc)
    const t0x = pose.tail0 ? pose.tail0.dx * 0.8 : 0;
    const t1x = pose.tail1 ? pose.tail1.dx * 1.1 : 0;
    const tailMidX = cx + t0x;
    const tailMidY = torsoY + (isBaby ? 10 : 13);
    const tailTipX = clamp(cx + t1x, 12, CELL_W - 13);
    const tailTipY = Math.min(groundY - 2, tailMidY + (isBaby ? 7 : 10));

    drawTaperedSegment(ctx, cx, torsoY + 6, tailMidX, tailMidY, isBaby ? 4.4 : 6.0, isBaby ? 2.8 : 3.8, p.body);
    drawTaperedSegment(ctx, tailMidX, tailMidY, tailTipX, tailTipY, isBaby ? 2.8 : 3.8, isBaby ? 1.2 : 1.6, p.body);
    // Dải vây cam chạy dọc sống đuôi
    drawTaperedSegment(ctx, cx, torsoY + 6, tailTipX, tailTipY, isBaby ? 1.2 : 1.6, 0.8, p.sail);
  }

  /**
   * Hàm dựng hình trung tâm cho cả Pre-baked Sheet (6 frame) & drawLive (120-240FPS+)
   */
  function renderSpinosaurusPose(ctx, dir, pose, pal) {
    const p = resolvePalette(pal);
    const isBaby = !!(
      (pose && pose.isBaby) ||
      (pal && (pal.isBaby || pal.isCuteForm || pal.formKey === 'juv' || pal.stage === 'baby'))
    );
    const sexRaw = (pose && pose.sex) || (pal && (pal.sex || pal.gender)) || 'M';
    const isMale = (sexRaw === 'M' || sexRaw === 'male' || sexRaw === '♂');

    if (dir === 'left') {
      renderSideView(ctx, -1, pose, p, isBaby, isMale);
    } else if (dir === 'right') {
      renderSideView(ctx, 1, pose, p, isBaby, isMale);
    } else if (dir === 'up') {
      renderBackView(ctx, pose, p, isBaby, isMale);
    } else {
      renderFrontView(ctx, pose, p, isBaby, isMale);
    }
  }

  /**
   * Áp viền pixel 1px sắc nét & hitFlash qua Offscreen Scratch Canvas tái sử dụng (0% shadowBlur)
   */
  function blitLiveWithOutline(ctx, tf, pal, flashAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const outlineCol = (pal && pal.outline) || '#102226';

    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = outlineCol;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (flashAlpha > 0.02) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_MASK_CTX.drawImage(LIVE_OUT, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = 'rgba(255,255,255,' + clamp(flashAlpha, 0, 0.85).toFixed(2) + ')';
      LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
      LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 0);
    }

    const drawW = (tf && tf.drawW) || DISPLAY_W;
    const drawH = (tf && tf.drawH) || DISPLAY_H;
    const drawX = (tf && tf.drawX != null) ? tf.drawX : (-drawW * 0.5);
    const drawY = (tf && tf.drawY != null) ? tf.drawY : (-drawH + 12);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
    ctx.restore();
  }

  /**
   * Chuyển tọa độ pixel trong cell 104x68 sang tọa độ anchor chuẩn engine (origin giữa đáy +12)
   */
  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  // Điểm neo chuẩn hóa 4 hướng (up đặt yên giữa lưng không đội lên cổ/đầu; down cổ/đầu đè lên trước mũi yên)
  const HEAD_ANCHOR = {
    down:  toAnchor(52, 27),
    up:    toAnchor(52, 20),
    left:  toAnchor(25, 29),
    right: toAnchor(79, 29)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(52, 34),
    up:    toAnchor(52, 39),
    left:  toAnchor(50, 34),
    right: toAnchor(54, 34)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(52, 39),
    up:    toAnchor(52, 16),
    left:  toAnchor(9,  30),
    right: toAnchor(95, 30)
  };

  const SPINOSAURUS_MODEL = {
    id: 'spinosaurus',
    name: 'Spinosaurus',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 56,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.38,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dir, frameName, pal, shading, extra) {
      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: false,
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        neck0: frameName === 'idle_b' ? { dx: 0, dy: -0.8 } : { dx: 0, dy: 0 },
        tail0: frameName === 'walk_a' ? { dx: 1.5, dy: -1.0 } : (frameName === 'walk_b' ? { dx: -1.5, dy: 1.0 } : { dx: 0, dy: 0 }),
        tail1: frameName === 'walk_a' ? { dx: 2.5, dy: -1.8 } : (frameName === 'walk_b' ? { dx: -2.5, dy: 1.5 } : { dx: 0, dy: 0 }),
        legFar: frameName === 'walk_a' ? { x: -3.2, y: -2.2 } : (frameName === 'walk_b' ? { x: 3.0, y: 0 } : { x: 0, y: 0 }),
        legNear: frameName === 'walk_a' ? { x: 3.0, y: 0 } : (frameName === 'walk_b' ? { x: -3.2, y: -2.2 } : { x: 0, y: 0 }),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderSpinosaurusPose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && tf.attackPhase) || {};
      const limbs = (tf && tf.limbs) || [];
      const neckSegs = (org.neck && org.neck.segments) || [];
      const tailSegs = (org.tail && org.tail.segments) || [];
      const fAlpha = (tf && tf.hitFlashAlpha) || 0;

      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)),
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && tf.isAttacking),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        neck0: neckSegs[0] || { dx: 0, dy: 0 },
        tail0: tailSegs[0] || { dx: 0, dy: 0 },
        tail1: tailSegs[1] || tailSegs[0] || { dx: 0, dy: 0 },
        legFar: limbs[0] || { x: 0, y: 0 },
        legNear: limbs[1] || { x: 0, y: 0 },
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderSpinosaurusPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[SPINOSAURUS_MODEL.id] = SPINOSAURUS_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);