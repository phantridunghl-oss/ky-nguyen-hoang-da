/**
 * Đường dẫn lưu file: data/models/model_fire_drake.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #36 (Hệ Bay — Rồng Lửa Drake)
 * Loài: Rồng Lửa Drake (id: 'fire_drake') — Hệ Bay | SizeTier 3 | Tier Dragon | Carnivore | Phun Cầu Hỏa
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 116x68 -> 156x92px đúng tầm vóc Hỏa Long đại vương (scale 2.22, HP 1120, ATK 68):
 *   cặp sừng vương miện rồng cong sắc vàng rực (#ffdf4d), đôi cánh Wyvern khung vảy đỏ hồng ngọc (#cf3827)
 *   đổ bóng 4 sắc độ thể tích căng màng lửa cam-vàng (#ff6a26) có gân xương cánh, hàng gai sống lưng nhọn,
 *   giáp bụng vảy vàng xếp lớp, đuôi rồng mũi giáo lửa sắc bén và cặp chân vuốt rồng khỏe; 0% khối hộp thô.
 * - Cánh xa, sừng xa & chân xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D; cặp vuốt rồng chạm chuẩn
 *   đáy khung (maxY = 66 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Phun Cầu Hỏa 3 pha (Anticipation thu cổ giương cánh tụ nhiệt -> Strike há ngoác hàm răng nanh tụ cầu lửa
 *   3 tầng khớp muzzleAnchor -> Recoil), chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor 4 hướng.
 * - Hỗ trợ đầy đủ Rồng Con dễ thương (isBaby: thân tròn bầu, sừng nụ nhỏ, mắt to 2 đốm sáng, má hồng, cánh nhỏ xinh),
 *   dị hình Đực/Cái (Đực sừng dài uy quyền + gai lưng & giáo đuôi lớn; Cái sừng thon thanh thoát),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO nằm nghiêng gập cánh.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 116;
  const CELL_H = 68;
  const DISPLAY_W = 156;
  const DISPLAY_H = 92;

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

  // Giữ toàn bộ pixel vẽ bên trong biên an toàn [1..CELL_W-2] x [1..CELL_H-2]
  function px(ctx, x, y, w, h, color) {
    let rx = Math.round(x);
    let ry = Math.round(y);
    let rw = Math.round(w);
    let rh = Math.round(h);
    if (rw <= 0 || rh <= 0) return;
    if (rx < 1) { rw -= (1 - rx); rx = 1; }
    if (ry < 1) { rh -= (1 - ry); ry = 1; }
    if (rx + rw > CELL_W - 1) rw = (CELL_W - 1) - rx;
    if (ry + rh > CELL_H - 1) rh = (CELL_H - 1) - ry;
    if (rw <= 0 || rh <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, rw, rh);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 207, g: 56, b: 39 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 207, g: 56, b: 39 };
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
      rim: mixHex(baseHex, '#fff4cf', rimMix != null ? rimMix : 0.28),
      base: baseHex,
      mid: shadeHex(baseHex, midFactor != null ? midFactor : 0.78),
      deep: shadeHex(baseHex, deepFactor != null ? deepFactor : 0.54)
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
    const baseHex = src.body || src.primary || src.color || '#cf3827';
    const accentHex = src.accent || src.secondary || '#ffdf4d';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let scaleBase = baseHex;
    let dorsalBase = shadeHex(baseHex, 0.70);
    let goldBase = accentHex;
    let flameBase = '#ff6a26';
    let coreHex = '#ffffff';

    if (elemType === 'ice') {
      scaleBase = '#2f7eb8';
      dorsalBase = '#194973';
      goldBase = '#b8f7ff';
      flameBase = '#38d9ff';
      coreHex = '#ffffff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      scaleBase = '#4d3ca6';
      dorsalBase = '#281d66';
      goldBase = '#fff26b';
      flameBase = '#8c7aff';
      coreHex = '#ffffe0';
    } else if (elemType === 'poison' || elemType === 'shadow') {
      scaleBase = elemType === 'poison' ? '#2c7d48' : '#5c2685';
      dorsalBase = elemType === 'poison' ? '#164a28' : '#32114d';
      goldBase = elemType === 'poison' ? '#b7ff66' : '#e0a3ff';
      flameBase = elemType === 'poison' ? '#5ef25e' : '#a64dff';
      coreHex = '#f5ffe6';
    }

    const scale = make4Tones(scaleBase, 0.28, 0.78, 0.54);
    const dorsal = make4Tones(dorsalBase, 0.20, 0.76, 0.50);
    const gold = make4Tones(goldBase, 0.42, 0.78, 0.56);
    const flame = make4Tones(flameBase, 0.38, 0.78, 0.56);

    return {
      scale,
      scaleFar: darken4Tones(scale, 0.79),
      dorsal,
      dorsalFar: darken4Tones(dorsal, 0.79),
      gold,
      goldFar: darken4Tones(gold, 0.79),
      flame,
      flameFar: darken4Tones(flame, 0.79),
      core: coreHex,
      claw: '#241515',
      mouthIn: '#69121e',
      tooth: '#ffffff',
      eyeIris: '#ffe64d',
      eyeDark: '#170a0a',
      cheek: '#ff8da1',
      outline: src.outline || '#210808',
      flash: src.flash || '#ffffff'
    };
  }

  function fillEllipse4(ctx, cx, cy, rx, ry, tones, opts) {
    const o = opts || {};
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const cxi = Math.round(cx);
    const cyi = Math.round(cy);

    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.floor(rxi * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span <= 0) continue;
      for (let dx = -span; dx <= span; dx++) {
        const nx = dx / rxi;
        const shade = o.lightTop ? (ny * 0.78 + Math.abs(nx) * 0.25) : (ny * 0.70 + nx * 0.35);
        let col = tones.base;
        if (shade < -0.44) col = tones.rim;
        else if (shade > 0.55) col = tones.deep;
        else if (shade > 0.22) col = tones.mid;
        px(ctx, cxi + dx, cyi + dy, 1, 1, col);
      }
    }
  }

  function fillEllipseFlat(ctx, cx, cy, rx, ry, col) {
    const rxi = Math.max(1, Math.round(rx));
    const ryi = Math.max(1, Math.round(ry));
    const cxi = Math.round(cx);
    const cyi = Math.round(cy);
    for (let dy = -ryi; dy <= ryi; dy++) {
      const ny = dy / ryi;
      const span = Math.floor(rxi * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (span > 0) px(ctx, cxi - span, cyi + dy, span * 2 + 1, 1, col);
    }
  }

  function drawOrganicLimb(ctx, x0, y0, x1, y1, w0, w1, tones) {
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = Math.max(1.0, (w0 * (1 - t) + w1 * t) * 0.5);
      fillEllipse4(ctx, x, y, r, r, tones, { lightTop: true });
    }
  }

  // Vẽ cánh Wyvern rồng lửa có màng lửa cam-vàng & 3 gân xương cánh nổi khối
  function drawDragonWing(ctx, sx, sy, wx, wy, tx, ty, rx, ry, scaleTones, flameTones, goldTones, clawCol) {
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let lx, ly;
      if (t < 0.44) {
        const k = t / 0.44;
        lx = sx + (wx - sx) * k;
        ly = sy + (wy - sy) * k;
      } else {
        const k = (t - 0.44) / 0.56;
        lx = wx + (tx - wx) * k;
        ly = wy + (ty - wy) * k;
      }
      const mt = 1 - t;
      // Đường bờ sau uốn lượn vỏ sò đặc trưng cánh rồng
      const scallop = Math.sin(t * Math.PI * 3) * 2.2;
      const midBackX = (rx + tx) * 0.5 + (wx - sx) * 0.10;
      const midBackY = (ry + ty) * 0.5 + 4;
      const bx = mt * mt * rx + 2 * mt * t * midBackX + t * t * tx;
      const by = mt * mt * ry + 2 * mt * t * midBackY + t * t * ty + scallop;

      const segs = 10;
      for (let j = 0; j <= segs; j++) {
        const s = j / segs;
        const mx = lx + (bx - lx) * s;
        const my = ly + (by - ly) * s;
        let col = flameTones.base;
        if (s < 0.25) col = goldTones.base;
        else if (s > 0.78) col = flameTones.deep;
        else if (s > 0.52) col = flameTones.mid;
        px(ctx, mx - 1, my - 1, 2, 2, col);
      }
    }
    // Gân xương phụ xòe từ khớp cổ tay ra bờ sau màng cánh
    const rib1X = (rx + tx) * 0.38 + rx * 0.24;
    const rib1Y = (ry + ty) * 0.5 + 3;
    const rib2X = (rx + tx) * 0.68;
    const rib2Y = (ry + ty) * 0.5 + 2;
    drawOrganicLimb(ctx, wx, wy, rib1X, rib1Y, 2.2, 1.2, scaleTones);
    drawOrganicLimb(ctx, wx, wy, rib2X, rib2Y, 2.2, 1.2, scaleTones);

    // Khung xương cánh chính vảy hồng ngọc + vuốt cánh cong
    drawOrganicLimb(ctx, sx, sy, wx, wy, 4.8, 3.8, scaleTones);
    drawOrganicLimb(ctx, wx, wy, tx, ty, 3.6, 1.6, scaleTones);
    px(ctx, wx - 1, wy - 3, 2, 3, goldTones.rim);
    px(ctx, wx - 1, wy - 4, 2, 1, clawCol);
  }

  // Vẽ chân vuốt rồng chạm chuẩn đáy y = footY
  function drawDragonLeg(ctx, hipX, hipY, footX, footY, isBaby, scaleTones, clawCol, goldCol) {
    fillEllipse4(ctx, hipX, hipY + 2, isBaby ? 5 : 6.5, isBaby ? 5 : 6.5, scaleTones);
    drawOrganicLimb(ctx, hipX, hipY + 5, footX, footY - 3, isBaby ? 4.2 : 5.2, isBaby ? 3.0 : 3.6, scaleTones);
    px(ctx, footX - 4, footY - 3, 8, 2, scaleTones.mid);
    px(ctx, footX - 5, footY - 2, 2, 2, clawCol);
    px(ctx, footX + 1, footY - 1, 2, 2, clawCol);
    px(ctx, footX + 3, footY - 2, 2, 3, clawCol);
    if (goldCol) px(ctx, footX + 2, footY - 3, 2, 1, goldCol);
  }

  // Vẽ đầu Rồng Lửa + cặp sừng vương miện cong + hàm răng nanh + cầu lửa 3 tầng
  function drawDragonHeadSide(ctx, hx, hy, isBaby, isMale, isBlink, isAtk, strikeOpen, p) {
    // Sừng xa (21% darker, lệch lên trên)
    const hornLen = isBaby ? 5 : (isMale ? 15 : 10);
    drawOrganicLimb(ctx, hx - 1, hy - 3, hx - hornLen + 2, hy - 4 - hornLen * 0.45, isBaby ? 2.4 : 3.6, 1.2, p.goldFar);

    // Hộp sọ & mõm rồng góc cạnh mạnh mẽ
    fillEllipse4(ctx, hx, hy, isBaby ? 6.5 : 8, isBaby ? 5 : 5.2, p.scale);
    fillEllipse4(ctx, hx + (isBaby ? 5 : 8), hy + 1, isBaby ? 4.5 : 6.5, isBaby ? 3.2 : 3.5, p.scale);
    px(ctx, hx + (isBaby ? 7 : 12), hy - 1, 2, 1, p.dorsal.deep); // Lỗ mũi bốc khói

    // Sừng gần cong vút vàng rực
    drawOrganicLimb(ctx, hx - 2, hy - 2, hx - hornLen - 2, hy - 3 - hornLen * 0.55, isBaby ? 2.6 : 4.0, 1.4, p.gold);
    // Gai hàm dưới
    if (!isBaby) px(ctx, hx - 2, hy + 4, 3, 2, p.gold.base);

    // Hàm dưới & cầu lửa 3 tầng khi Strike
    const jawDrop = strikeOpen ? (isBaby ? 4 : 6) : 0;
    if (strikeOpen) {
      px(ctx, hx + 3, hy + 2, isBaby ? 7 : 11, jawDrop, p.mouthIn);
      // Răng nanh sắc bén
      px(ctx, hx + 5, hy + 2, 1, 2, p.tooth);
      px(ctx, hx + 8, hy + 2, 1, 2, p.tooth);
      px(ctx, hx + 11, hy + 2, 1, 2, p.tooth);
      px(ctx, hx + 6, hy + jawDrop, 1, 2, p.tooth);
      px(ctx, hx + 9, hy + jawDrop, 1, 2, p.tooth);
      // Cầu lửa 3 tầng khớp muzzleAnchor
      const fx = clamp(hx + (isBaby ? 13 : 19), 1, CELL_W - 6);
      const fy = hy + 3;
      fillEllipseFlat(ctx, fx, fy, 4.5, 4.0, p.flame.base);
      fillEllipseFlat(ctx, fx, fy, 2.8, 2.5, p.gold.base);
      px(ctx, fx - 1, fy - 1, 2, 2, p.core);
    }
    fillEllipse4(ctx, hx + (isBaby ? 4 : 7), hy + 3 + jawDrop * 0.75, isBaby ? 4.5 : 6, 1.8, p.gold);

    // Mắt rồng
    const ex = hx + 2;
    const ey = hy - 2;
    if (isBlink) {
      px(ctx, ex - 1, ey + 1, isBaby ? 4 : 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, ex - 1, ey - 1, 4, 4, p.eyeDark);
      px(ctx, ex - 1, ey - 1, 2, 2, '#ffffff');
      px(ctx, ex + 2, ey + 2, 1, 1, '#fff3d6');
      px(ctx, ex - 2, ey + 3, 2, 1, p.cheek);
    } else {
      px(ctx, ex, ey, 3, 3, p.eyeDark);
      px(ctx, ex, ey + 1, 2, 1, p.eyeIris);
      px(ctx, ex + 1, ey + 1, 1, 1, p.eyeDark);
      px(ctx, ex, ey, 1, 1, '#ffffff');
      if (isAtk) px(ctx, ex - 1, ey - 1, 4, 1, p.dorsal.deep);
    }
  }

  // =========================================================================
  // 1. SIDE VIEW (RIGHT — tự lật ngang cho LEFT)
  // =========================================================================
  function renderSide(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const gX = clamp((pose.glanceX || 0) * 1.2, -2, 2);
    const gY = clamp((pose.glanceY || 0) * 1.0, -2, 2);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const tailWave = clamp(pose.tailWave || 0, -4, 4);
    const neckSway = clamp(pose.neckSwayY || 0, -3, 3);
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Nằm nghiêng gập cánh màng lửa, hàm tắt lửa, mắt nhắm > ---
    if (isKO) {
      drawOrganicLimb(ctx, 32, 54, 10, 56, 7, 2.5, p.scale);
      fillEllipse4(ctx, 8, 56, 4, 3, p.gold);
      drawDragonWing(ctx, 46, 48, 32, 40, 14, 50, 36, 56, p.scaleFar, p.flameFar, p.goldFar, p.claw);
      fillEllipse4(ctx, 50, 53, isBaby ? 13 : 18, isBaby ? 8 : 10, p.scale);
      fillEllipseFlat(ctx, 52, 57, isBaby ? 10 : 14, 4, p.gold.base);
      drawDragonWing(ctx, 48, 52, 32, 54, 16, 66, 40, 62, p.scale, p.flame, p.gold, p.claw);
      drawDragonLeg(ctx, 50, 55, 58, 66, isBaby, p.scale, p.claw, p.gold.base);
      drawOrganicLimb(ctx, 64, 51, 78, 53, 6.5, 5.0, p.scale);
      drawDragonHeadSide(ctx, 82, 53, isBaby, isMale, true, false, false, p);
      return;
    }

    const bodyCX = isBaby ? 52 : 50;
    const bodyCY = (isBaby ? 42 : 39) + breathY;
    const bodyRX = isBaby ? 13 : 17;
    const bodyRY = isBaby ? 8.5 : 10;

    // 1. Cánh Wyvern phía XA (21% darker, lệch +5px ngang, vươn cao oai vệ)
    const farLift = -20 + wingP * 15 - ant * 6 + str * 8;
    const farTipX = clamp(bodyCX - (isBaby ? 18 : 30) + 5 + str * 6, 7, 50);
    const farTipY = clamp(bodyCY + farLift - 8, 5, 46);
    drawDragonWing(
      ctx,
      bodyCX + 6, bodyCY - 2,
      bodyCX + 3, clamp(bodyCY + farLift * 0.55, 10, 44),
      farTipX, farTipY,
      bodyCX - 8, bodyCY + 3,
      p.scaleFar, p.flameFar, p.goldFar, p.claw
    );

    // 2. Chân vuốt rồng phía XA (21% darker, lệch +5px ngang)
    drawDragonLeg(ctx, bodyCX - 2 + 5, bodyCY + 6, bodyCX - 3 + 5, 65, isBaby, p.scaleFar, p.claw, null);

    // 3. Đuôi rồng uốn sóng kết thúc bằng mũi giáo lửa sắc bén (trái)
    const tMidX = bodyCX - bodyRX - 8;
    const tMidY = bodyCY + 3 + tailWave * 0.6;
    const tTipX = clamp(tMidX - (isBaby ? 12 : 19), 6, 30);
    const tTipY = clamp(tMidY - 2 + tailWave, 24, 56);
    drawOrganicLimb(ctx, bodyCX - bodyRX + 4, bodyCY + 2, tMidX, tMidY, isBaby ? 7 : 9, isBaby ? 4.5 : 5.5, p.scale);
    drawOrganicLimb(ctx, tMidX, tMidY, tTipX, tTipY, isBaby ? 4.5 : 5.5, 2.2, p.scale);
    // Mũi giáo lửa cuối đuôi
    const spearR = isBaby ? 3.5 : (isMale ? 6.0 : 4.5);
    fillEllipse4(ctx, tTipX - 2, tTipY, spearR, spearR * 0.65, p.flame);
    px(ctx, tTipX - spearR, tTipY - 1, 3, 2, p.gold.rim);

    // 4. Thân rồng cơ bắp 4 sắc độ + giáp bụng vảy vàng xếp lớp + hàng gai sống lưng
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.scale);
    fillEllipse4(ctx, bodyCX - 1, bodyCY - 3, bodyRX * 0.86, bodyRY * 0.52, p.dorsal);
    fillEllipse4(ctx, bodyCX + 2, bodyCY + 4, bodyRX * 0.74, bodyRY * 0.50, p.gold, { lightTop: true });
    // Khía vảy giáp bụng
    if (!isBaby) {
      px(ctx, bodyCX - 6, bodyCY + 5, 1, 3, p.gold.deep);
      px(ctx, bodyCX, bodyCY + 6, 1, 3, p.gold.deep);
      px(ctx, bodyCX + 6, bodyCY + 5, 1, 3, p.gold.deep);
    }
    // Hàng gai sống lưng vàng rực
    const spineH = isBaby ? 2 : (isMale ? 5 : 3);
    for (let i = 0; i < 4; i++) {
      const sx = bodyCX - 12 + i * 7;
      px(ctx, sx, bodyCY - bodyRY - spineH + 2, 3, spineH, p.gold.base);
      px(ctx, sx, bodyCY - bodyRY - spineH + 1, 2, 1, p.gold.rim);
    }

    // 5. Chân vuốt rồng phía GẦN (chạm chuẩn y = 66 = CELL_H - 2 -> footGap = 0 trên idle_a)
    drawDragonLeg(ctx, bodyCX - 2, bodyCY + 6, bodyCX - 3, 66, isBaby, p.scale, p.claw, p.gold.base);

    // 6. Cổ chữ S cơ bắp & Đầu Hỏa Long (đòn Phun Cầu Hỏa 3 pha)
    const lungeX = -ant * 6 + str * 10 - rec * 3 + gX;
    const lungeY = -ant * 4 + str * 4 + rec * 2 + gY + neckSway * 0.5;
    const neckX = bodyCX + (isBaby ? 9 : 13);
    const neckY = bodyCY - 3;
    const headX = clamp(neckX + (isBaby ? 9 : 14) + lungeX, 64, 86);
    const headY = clamp(neckY - (isBaby ? 9 : 14) + lungeY, 13, 38);

    drawOrganicLimb(ctx, neckX, neckY, headX - 2, headY + 2, isBaby ? 6.8 : 8.0, isBaby ? 5.2 : 6.0, p.scale);
    drawOrganicLimb(ctx, neckX + 2, neckY + 2, headX - 1, headY + 3, 3.6, 2.8, p.gold);
    // Gai cổ
    px(ctx, (neckX + headX) * 0.5 - 4, (neckY + headY) * 0.5 - 2, 3, 2, p.gold.base);
    drawDragonHeadSide(ctx, headX, headY, isBaby, isMale, isBlink, isAtk, strikeOpen, p);

    // 7. Cánh Wyvern phía GẦN (vỗ toàn biên độ)
    const nearTipX = clamp(bodyCX - (isBaby ? 20 : 34) + str * 10, 6, 46);
    const nearTipY = clamp(58 + wingP * 12 - (wingP < 0 ? 22 : 0) - ant * 10, 12, 64);
    const nearWristX = bodyCX - (isBaby ? 6 : 10) + str * 4;
    const nearWristY = clamp(bodyCY + 10 + wingP * 6 - (wingP < 0 ? 14 : 0), 16, 52);
    drawDragonWing(
      ctx,
      bodyCX + 3, bodyCY,
      nearWristX, nearWristY,
      nearTipX, nearTipY,
      bodyCX - 10, bodyCY + 6,
      p.scale, p.flame, p.gold, p.claw
    );
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — sải cánh rồng rộng, giáp bụng vàng, đầu đè mũi yên)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const isBlink = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const cx = 58;
    const cy = (isBaby ? 39 : 36) + breathY;

    if (isKO) {
      drawDragonWing(ctx, cx - 10, cy + 8, cx - 30, cy + 16, cx - 48, 66, cx - 12, cy + 22, p.scale, p.flame, p.gold, p.claw);
      drawDragonWing(ctx, cx + 10, cy + 8, cx + 30, cy + 16, cx + 48, 66, cx + 12, cy + 22, p.scale, p.flame, p.gold, p.claw);
      fillEllipse4(ctx, cx, cy + 12, 14, 9, p.scale, { lightTop: true });
      px(ctx, cx - 5, cy + 14, 3, 1, p.eyeDark);
      px(ctx, cx + 2, cy + 14, 3, 1, p.eyeDark);
      return;
    }

    // 2 chân vuốt rồng chạm chuẩn đáy y = 66 -> footGap = 0
    drawDragonLeg(ctx, cx - 8, cy + 8, cx - 10, 66, isBaby, p.scale, p.claw, p.gold.base);
    drawDragonLeg(ctx, cx + 8, cy + 8, cx + 10, 66, isBaby, p.scale, p.claw, p.gold.base);

    // Đôi cánh Wyvern sải rộng đối xứng
    const span = isBaby ? 36 : 52;
    const tipY = clamp(cy - 10 + wingP * 19, 6, 60);
    const wristY = clamp(cy - 6 + wingP * 11, 10, 50);
    drawDragonWing(ctx, cx - 8, cy - 1, cx - span * 0.48, wristY, cx - span, tipY, cx - 8, cy + 9, p.scale, p.flame, p.gold, p.claw);
    drawDragonWing(ctx, cx + 8, cy - 1, cx + span * 0.48, wristY, cx + span, tipY, cx + 8, cy + 9, p.scale, p.flame, p.gold, p.claw);

    // Thân & giáp bụng vảy vàng xếp lớp
    fillEllipse4(ctx, cx, cy, isBaby ? 11 : 14, isBaby ? 9 : 11, p.scale, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 2, isBaby ? 8 : 10, isBaby ? 6.5 : 8, p.gold, { lightTop: true });
    if (!isBaby) {
      px(ctx, cx - 6, cy + 1, 12, 1, p.gold.deep);
      px(ctx, cx - 5, cy + 4, 10, 1, p.gold.deep);
      px(ctx, cx - 4, cy + 7, 8, 1, p.gold.deep);
    }

    // Cổ & Đầu rồng nhìn chính diện
    const headY = (isBaby ? 22 : 17) + (isAtk ? str * 4 : 0);
    drawOrganicLimb(ctx, cx, cy - 4, cx, headY + 3, isBaby ? 6.5 : 7.5, isBaby ? 5.5 : 6.2, p.scale);
    drawOrganicLimb(ctx, cx, cy - 3, cx, headY + 4, 3.6, 3.0, p.gold);

    // Cặp sừng vương miện vút 2 bên
    const hSpan = isBaby ? 6 : (isMale ? 13 : 9);
    drawOrganicLimb(ctx, cx - 4, headY - 3, cx - hSpan, headY - (isMale && !isBaby ? 11 : 7), 3.2, 1.2, p.gold);
    drawOrganicLimb(ctx, cx + 4, headY - 3, cx + hSpan, headY - (isMale && !isBaby ? 11 : 7), 3.2, 1.2, p.gold);

    fillEllipse4(ctx, cx, headY, isBaby ? 8 : 9, isBaby ? 6 : 6.5, p.scale, { lightTop: true });
    if (isBlink) {
      px(ctx, cx - 5, headY - 1, 3, 1, p.eyeDark);
      px(ctx, cx + 2, headY - 1, 3, 1, p.eyeDark);
    } else if (isBaby) {
      px(ctx, cx - 6, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx - 6, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx - 3, headY + 1, 1, 1, '#fff3d6');
      px(ctx, cx + 2, headY - 2, 4, 4, p.eyeDark);
      px(ctx, cx + 2, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx + 5, headY + 1, 1, 1, '#fff3d6');
      px(ctx, cx - 7, headY + 2, 2, 1, p.cheek);
      px(ctx, cx + 5, headY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, cx - 6, headY - 1, 3, 3, p.eyeDark);
      px(ctx, cx - 5, headY, 1, 1, p.eyeIris);
      px(ctx, cx - 6, headY - 1, 1, 1, '#ffffff');
      px(ctx, cx + 3, headY - 1, 3, 3, p.eyeDark);
      px(ctx, cx + 4, headY, 1, 1, p.eyeIris);
      px(ctx, cx + 3, headY - 1, 1, 1, '#ffffff');
    }

    // Mõm rồng & cầu lửa khi Strike
    if (isAtk && str > 0.16) {
      px(ctx, cx - 4, headY + 2, 8, 5, p.mouthIn);
      fillEllipseFlat(ctx, cx, headY + 6, 4.5, 4.0, p.flame.base);
      fillEllipseFlat(ctx, cx, headY + 6, 2.5, 2.2, p.gold.base);
      px(ctx, cx - 1, headY + 5, 2, 2, p.core);
    } else {
      px(ctx, cx - 4, headY + 3, 8, 2, p.gold.mid);
    }
  }

  // =========================================================================
  // 3. BACK VIEW (UP — giữa lưng trống đặt yên, đuôi mũi giáo lửa phía sau)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isMale = pose.sex !== 'F' && pose.sex !== 'female';
    const isKO = !!pose.isKO;
    const breathY = (pose.breathY || 0) * (isBaby ? 0.5 : 0.7);
    const wingP = clamp(pose.wingPhase || 0, -1.2, 1.2);
    const cx = 58;
    const cy = (isBaby ? 39 : 36) + breathY;

    if (isKO) {
      drawDragonWing(ctx, cx - 10, cy + 8, cx - 30, cy + 16, cx - 48, 66, cx - 12, cy + 22, p.scaleFar, p.flameFar, p.goldFar, p.claw);
      drawDragonWing(ctx, cx + 10, cy + 8, cx + 30, cy + 16, cx + 48, 66, cx + 12, cy + 22, p.scaleFar, p.flameFar, p.goldFar, p.claw);
      fillEllipse4(ctx, cx, cy + 12, 14, 9, p.dorsal, { lightTop: true });
      return;
    }

    // Cổ, đầu & cặp sừng phía trước (trên)
    const headY = isBaby ? 20 : 15;
    drawOrganicLimb(ctx, cx, cy - 6, cx, headY + 2, isBaby ? 6.2 : 7.0, isBaby ? 5.2 : 5.8, p.scaleFar);
    const hSpan = isBaby ? 6 : (isMale ? 13 : 9);
    drawOrganicLimb(ctx, cx - 4, headY - 2, cx - hSpan, headY - (isMale && !isBaby ? 10 : 6), 3.0, 1.2, p.gold);
    drawOrganicLimb(ctx, cx + 4, headY - 2, cx + hSpan, headY - (isMale && !isBaby ? 10 : 6), 3.0, 1.2, p.gold);
    fillEllipse4(ctx, cx, headY, isBaby ? 7.5 : 8.5, 5.5, p.dorsalFar, { lightTop: true });

    // 2 chân vuốt rồng chạm chuẩn đáy y = 66 -> footGap = 0
    drawDragonLeg(ctx, cx - 8, cy + 8, cx - 10, 66, isBaby, p.scale, p.claw, p.gold.base);
    drawDragonLeg(ctx, cx + 8, cy + 8, cx + 10, 66, isBaby, p.scale, p.claw, p.gold.base);

    // Đôi cánh Wyvern nhìn từ phía sau
    const span = isBaby ? 36 : 52;
    const tipY = clamp(cy - 10 + wingP * 19, 6, 60);
    const wristY = clamp(cy - 6 + wingP * 11, 10, 50);
    drawDragonWing(ctx, cx - 8, cy - 1, cx - span * 0.48, wristY, cx - span, tipY, cx - 8, cy + 9, p.scale, p.flame, p.gold, p.claw);
    drawDragonWing(ctx, cx + 8, cy - 1, cx + span * 0.48, wristY, cx + span, tipY, cx + 8, cy + 9, p.scale, p.flame, p.gold, p.claw);

    // Lưng rộng 4 sắc độ đặt yên
    fillEllipse4(ctx, cx, cy, isBaby ? 11 : 14, isBaby ? 9 : 11, p.scale, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 8.5 : 10.5, isBaby ? 6 : 7.5, p.dorsal, { lightTop: true });

    // Đuôi rồng & mũi giáo lửa chỉ xuống
    drawOrganicLimb(ctx, cx, cy + 8, cx, 61, 6.5, 2.5, p.scale);
    fillEllipse4(ctx, cx, 62, isBaby ? 3.5 : 5, 4, p.flame, { lightTop: true });
    px(ctx, cx - 1, 64, 2, 2, p.gold.rim);
  }

  function renderFireDrakePose(ctx, dir, pose, pal) {
    const p = resolvePalette(pal);
    ctx.save();
    if (dir === 'left') {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
      renderSide(ctx, pose, p);
    } else if (dir === 'down') {
      renderDown(ctx, pose, p);
    } else if (dir === 'up') {
      renderUp(ctx, pose, p);
    } else {
      renderSide(ctx, pose, p);
    }
    ctx.restore();
  }

  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL_CTX || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const p = resolvePalette(pal);

    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = p.outline;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK,  0,  1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (fAlpha > 0.01) {
      LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
      LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
      LIVE_MASK_CTX.fillStyle = 'rgba(255,255,255,' + clamp(fAlpha, 0, 1).toFixed(2) + ')';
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

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  const HEAD_ANCHOR = {
    down:  toAnchor(58, 17),
    up:    toAnchor(58, 15),
    left:  toAnchor(39, 22),
    right: toAnchor(77, 22)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(58, 32),
    up:    toAnchor(58, 34),
    left:  toAnchor(66, 32),
    right: toAnchor(50, 32)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(58, 25),
    up:    toAnchor(58, 11),
    left:  toAnchor(20, 25),
    right: toAnchor(96, 25)
  };

  const FIRE_DRAKE_MODEL = {
    id: 'fire_drake',
    name: 'Rồng Lửa Drake',
    habitat: 'air',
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
        isBlink: frameName === 'idle_b',
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? -1.0 : 0,
        glanceX: 0,
        glanceY: 0,
        wingPhase: frameName === 'walk_a' ? -0.9 : (frameName === 'walk_b' ? 0.85 : 0),
        tailWave: frameName === 'walk_a' ? -2.2 : (frameName === 'walk_b' ? 2.2 : 0),
        neckSwayY: frameName === 'walk_a' ? 1.2 : (frameName === 'walk_b' ? -1.2 : 0),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'M'
      };
      renderFireDrakePose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || org.tailSegments || [];
      const neckSegs = (org.neck && org.neck.segments) || org.neckSegments || [];
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const rawWing = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const n0 = neckSegs[0] || { dx: 0, dy: 0 };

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
        wingPhase: rawWing,
        tailWave: t0.dy * 1.8 + t0.dx * 0.6,
        neckSwayY: n0.dy * 1.2,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderFireDrakePose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[FIRE_DRAKE_MODEL.id] = FIRE_DRAKE_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);