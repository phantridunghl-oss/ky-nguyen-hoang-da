/**
 * Đường dẫn lưu file: data/models/model_aether_trike.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #40 (Hệ Cơ Khí — Tank Khiên Vòm Aether-Triceratops)
 * Loài: Aether-Triceratops (id: 'aether_trike') — Hệ Cạn | SizeTier 3 | Tier Mecha | DomeShield & Hack EMP | Húc 3 Sừng Plasma
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 96x60 -> 114x71px đúng tầm vóc chiến xa cơ khí hạng nặng (scale 1.66, HP 940, ATK 56):
 *   khiên cổ cơ khí lục giác cỡ đại gắn 5 mắt phát khiên Aether xanh ngọc (#2ae8ff), 3 mũi sừng thép bọc lưỡi
 *   plasma phát sáng, lõi phát khiên vòm (domeShield) gắn lưng, kính visor chiến thuật, thân giáp titan xanh xám
 *   (#46617d) đổ bóng 4 sắc độ thể tích viền thép sáng (#a5bfd9), 4 chân piston giáp hạng nặng và đuôi phân đốt;
 *   0% khối hộp chữ nhật thô.
 * - 2 chân piston xa & sừng xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D; bàn chân chạm chuẩn đáy khung
 *   (maxY = 58 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Húc 3 Sừng Plasma 3 pha (Anticipation gồng chân nạp lõi 5 mắt khiên -> Strike hạ thấp khiên cổ lao húc
 *   3 sừng lóe tia plasma khớp muzzleAnchor -> Recoil), chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor 4 hướng.
 * - Hỗ trợ đầy đủ Mini-Trike dễ thương (isBaby: thân tròn bầu, nụ sừng nhỏ, mắt visor to 2 đốm sáng, đèn má hồng),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO sập nguồn EMP đổ nghiêng.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 96;
  const CELL_H = 60;
  const DISPLAY_W = 114;
  const DISPLAY_H = 71;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 70, g: 97, b: 125 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 70, g: 97, b: 125 };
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
      rim: mixHex(baseHex, '#e4f3ff', rimMix != null ? rimMix : 0.30),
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
    const baseHex = src.body || src.primary || src.color || '#46617d';
    const accentHex = src.accent || src.secondary || '#2ae8ff';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let hullBase = baseHex;
    let armorBase = shadeHex(baseHex, 0.74);
    let steelBase = '#a5bfd9';
    let neonBase = accentHex;

    if (elemType === 'fire') {
      hullBase = mixHex(baseHex, '#7d3324', 0.45);
      armorBase = '#4d1b12';
      neonBase = '#ff8b3d';
    } else if (elemType === 'ice') {
      hullBase = mixHex(baseHex, '#4d8cb8', 0.35);
      armorBase = '#275375';
      neonBase = '#7ef6ff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      hullBase = mixHex(baseHex, '#474591', 0.40);
      armorBase = '#252459';
      neonBase = '#fff459';
    } else if (elemType === 'poison' || elemType === 'shadow') {
      hullBase = mixHex(baseHex, '#316154', 0.42);
      armorBase = '#183830';
      neonBase = elemType === 'poison' ? '#6eff82' : '#cf7aff';
    }

    const hull = make4Tones(hullBase, 0.30, 0.78, 0.54);
    const armor = make4Tones(armorBase, 0.22, 0.76, 0.50);
    const steel = make4Tones(steelBase, 0.40, 0.78, 0.56);
    const neon = make4Tones(neonBase, 0.45, 0.78, 0.54);

    return {
      hull,
      hullFar: darken4Tones(hull, 0.79),
      armor,
      armorFar: darken4Tones(armor, 0.79),
      steel,
      steelFar: darken4Tones(steel, 0.79),
      neon,
      neonFar: darken4Tones(neon, 0.79),
      core: '#ffffff',
      visorDark: '#0b1826',
      cheek: '#ff85b3',
      outline: src.outline || '#09131f',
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
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = Math.max(1.0, (w0 * (1 - t) + w1 * t) * 0.5);
      fillEllipse4(ctx, x, y, r, r, tones, { lightTop: true });
    }
  }

  // Vẽ chân piston giáp hạng nặng chạm chuẩn đáy y = footY
  function drawPistonLeg(ctx, hipX, hipY, strideX, footY, isBaby, hullTones, steelTones, neonTones) {
    const fx = hipX + strideX;
    fillEllipse4(ctx, hipX, hipY + 2, isBaby ? 5.2 : 6.5, isBaby ? 5 : 6, hullTones);
    drawOrganicLimb(ctx, hipX, hipY + 5, fx, footY - 4, isBaby ? 5.2 : 6.4, isBaby ? 4.4 : 5.4, hullTones);
    // Trục piston thép sáng & khớp gối neon
    px(ctx, fx - 1, hipY + 8, 2, Math.max(2, footY - hipY - 12), steelTones.rim);
    px(ctx, hipX - 1, hipY + 4, 2, 2, neonTones.base);
    // Móng trụ giáp chạm chuẩn đáy y = footY
    px(ctx, fx - 4, footY - 3, 9, 4, hullTones.deep);
    px(ctx, fx - 3, footY - 3, 7, 1, steelTones.rim);
    px(ctx, fx + 2, footY - 1, 2, 2, steelTones.mid);
  }

  // =========================================================================
  // 1. SIDE VIEW (RIGHT — tự lật ngang cho LEFT)
  // =========================================================================
  function renderSide(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const ant = pose.anticipation || 0;
    const str = pose.strike || 0;
    const rec = pose.recoil || 0;
    const bobY = clamp(Math.round((pose.breathY || 0) * 0.8), -2, 2);
    const gX = clamp((pose.glanceX || 0) * 1.2, -2, 2);
    const gY = clamp((pose.glanceY || 0) * 1.0, -2, 2);
    const legA = clamp(pose.legA || 0, -5, 5);
    const legB = clamp(pose.legB || 0, -5, 5);
    const tailShift = clamp(pose.tailShift || 0, -3, 3);
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Sập nguồn EMP đổ nghiêng, toàn bộ mắt khiên & sừng tắt xám ---
    if (isKO) {
      drawOrganicLimb(ctx, 25, 48, 8, 50, 6, 2.5, p.hullFar);
      drawOrganicLimb(ctx, 34, 51, 30, 58, 5.5, 4.5, p.hullFar);
      drawOrganicLimb(ctx, 56, 51, 60, 58, 5.5, 4.5, p.hullFar);
      fillEllipse4(ctx, 45, 46, isBaby ? 15 : 20, isBaby ? 9 : 11, p.hull);
      fillEllipse4(ctx, 44, 42, isBaby ? 12 : 16, 5, p.armor);
      // Khiên cổ nghiêng & 3 sừng thép tắt plasma
      fillEllipse4(ctx, 64, 44, 7, 11, p.hull);
      fillEllipse4(ctx, 73, 47, 9, 6, p.hull);
      drawOrganicLimb(ctx, 74, 44, 88, 42, 3.2, 1.2, p.steelFar);
      px(ctx, 72, 46, 6, 2, p.visorDark);
      drawOrganicLimb(ctx, 32, 52, 26, 58, 6, 4.5, p.hull);
      drawOrganicLimb(ctx, 54, 52, 56, 58, 6, 4.5, p.hull);
      return;
    }

    const bodyCX = isBaby ? 44 : 43;
    const bodyCY = (isBaby ? 38 : 35) + bobY + ant * 2;
    const bodyRX = isBaby ? 15 : 20;
    const bodyRY = isBaby ? 10 : 12;

    // 1. 2 chân piston phía XA (21% darker, lệch +5px ngang)
    drawPistonLeg(ctx, bodyCX - 11 + 5, bodyCY + 5, legB, 57, isBaby, p.hullFar, p.steelFar, p.neonFar);
    drawPistonLeg(ctx, bodyCX + 11 + 5, bodyCY + 5, legA, 57, isBaby, p.hullFar, p.steelFar, p.neonFar);

    // 2. Đuôi phân đốt cơ khí (trái)
    const tTipX = clamp(bodyCX - bodyRX - (isBaby ? 12 : 17), 4, 24);
    const tTipY = clamp(bodyCY + 5 + tailShift, 28, 52);
    drawOrganicLimb(ctx, bodyCX - bodyRX + 4, bodyCY + 2, tTipX, tTipY, isBaby ? 6.5 : 8.5, 2.5, p.hull);
    px(ctx, tTipX + 4, tTipY - 2, 2, 2, p.neon.base);

    // 3. Thân giáp titan hạng nặng 4 sắc độ + lõi phát khiên vòm (domeShield) gắn lưng
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.hull);
    fillEllipse4(ctx, bodyCX - 1, bodyCY - 4, bodyRX * 0.86, bodyRY * 0.52, p.armor);
    px(ctx, bodyCX - 12, bodyCY - 10, 22, 1, p.steel.rim);
    // Khe mạch Aether dọc sườn
    px(ctx, bodyCX - 10, bodyCY, 18, 2, p.neon.base);
    px(ctx, bodyCX - 8, bodyCY, 12, 1, p.core);

    // Lõi phát khiên vòm (DomeShield Emitter) trên lưng
    const coreH = (isAtk || ant > 0.1) ? 5 : 4;
    fillEllipse4(ctx, bodyCX - 1, bodyCY - bodyRY + 1, isBaby ? 5 : 7, coreH, p.steel, { lightTop: true });
    px(ctx, bodyCX - 4, bodyCY - bodyRY - 1, 6, 2, p.neon.base);
    px(ctx, bodyCX - 2, bodyCY - bodyRY - 1, 3, 1, p.core);

    // 4. 2 chân piston phía GẦN (chạm chuẩn đáy y = 58 = CELL_H - 2 -> footGap = 0 trên idle_a)
    drawPistonLeg(ctx, bodyCX - 11, bodyCY + 6, legA, 58, isBaby, p.hull, p.steel, p.neon);
    drawPistonLeg(ctx, bodyCX + 10, bodyCY + 6, legB, 58, isBaby, p.hull, p.steel, p.neon);

    // 5. Khiên cổ cơ khí lục giác cỡ đại gắn 5 mắt phát khiên Aether + Đầu & 3 sừng plasma
    const ramX = -ant * 4 + str * 8 - rec * 3 + gX;
    const ramY = ant * 2 + str * 4 + gY;
    const frillX = clamp(bodyCX + (isBaby ? 13 : 18) + ramX * 0.7, 52, 70);
    const frillY = clamp(bodyCY - (isBaby ? 4 : 6) + ramY, 18, 38);

    // Sừng trán phía XA (21% darker, lệch lên trên)
    const hornLen = isBaby ? 8 : 17;
    drawOrganicLimb(ctx, frillX + 6, frillY - 3, frillX + 6 + hornLen, frillY - 7, isBaby ? 2.6 : 3.4, 1.2, p.steelFar);
    px(ctx, clamp(frillX + 4 + hornLen, 1, CELL_W - 4), frillY - 8, 3, 2, p.neonFar.base);

    // Tấm khiên cổ lục giác cỡ đại 4 sắc độ
    const fRX = isBaby ? 6.5 : 8.5;
    const fRY = isBaby ? 10 : 14;
    fillEllipse4(ctx, frillX, frillY, fRX, fRY, p.hull);
    fillEllipse4(ctx, frillX - 1, frillY, fRX * 0.72, fRY * 0.80, p.armor);
    // 5 mắt phát khiên Aether dọc viền khiên cổ
    for (let i = -2; i <= 2; i++) {
      const ny = frillY + i * (isBaby ? 3.5 : 5);
      const nx = frillX - fRX + 2 + Math.abs(i);
      px(ctx, nx, ny, 2, 2, (isAtk || ant > 0.1) ? p.core : p.neon.base);
    }

    // Đầu giáp & mỏ thép
    const headX = frillX + (isBaby ? 7 : 10);
    const headY = frillY + (isBaby ? 4 : 5);
    fillEllipse4(ctx, headX, headY, isBaby ? 7 : 9, isBaby ? 5.5 : 6.5, p.hull);
    px(ctx, headX + (isBaby ? 5 : 8), headY + 2, 4, 3, p.steel.mid);

    // Sừng trán phía GẦN (thép bọc lưỡi plasma phát sáng)
    const tipX = clamp(headX + 2 + hornLen, 1, CELL_W - 4);
    const tipY = clamp(headY - 8 + str * 2, 8, 42);
    drawOrganicLimb(ctx, headX - 1, headY - 3, tipX, tipY, isBaby ? 2.8 : 3.8, 1.4, p.steel);
    drawOrganicLimb(ctx, (headX + tipX) * 0.5, (headY - 3 + tipY) * 0.5, tipX, tipY, 2.4, 1.2, p.neon);
    px(ctx, tipX - 1, tipY - 1, 2, 2, p.core);

    // Sừng mũi thứ 3
    const noseX = clamp(headX + (isBaby ? 7 : 10), 1, CELL_W - 4);
    drawOrganicLimb(ctx, noseX - 2, headY, noseX + (isBaby ? 2 : 5), headY - (isBaby ? 3 : 6), 2.6, 1.2, p.neon);

    if (strikeOpen) {
      // Tia năng lượng húc plasma khớp muzzleAnchor
      px(ctx, clamp(tipX + 2, 1, CELL_W - 4), tipY - 2, 2, 1, p.core);
      px(ctx, clamp(tipX + 2, 1, CELL_W - 4), tipY + 1, 2, 1, p.neon.rim);
    }

    // Kính Visor chiến thuật (hoặc mắt to 2 đốm sáng + đèn má hồng khi isBaby)
    if (isBaby) {
      px(ctx, headX, headY - 2, 4, 4, p.visorDark);
      px(ctx, headX, headY - 2, 2, 2, '#ffffff');
      px(ctx, headX + 3, headY + 1, 1, 1, p.neon.rim);
      px(ctx, headX - 1, headY + 2, 2, 1, p.cheek);
    } else if (isScan) {
      px(ctx, headX - 1, headY - 1, 7, 2, p.visorDark);
      px(ctx, headX, headY - 1, 5, 1, p.core);
    } else {
      px(ctx, headX - 1, headY - 2, 7, 3, p.visorDark);
      px(ctx, headX, headY - 1, 5, 2, p.neon.base);
      px(ctx, headX + 1, headY - 1, 2, 1, p.core);
    }
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — khiên cổ lục giác 5 mắt Aether & 3 sừng plasma chính diện)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const bobY = clamp(Math.round((pose.breathY || 0) * 0.8), -2, 2);
    const legA = clamp(pose.legA || 0, -3, 3);
    const legB = clamp(pose.legB || 0, -3, 3);
    const cx = 48;
    const cy = (isBaby ? 37 : 34) + bobY;

    if (isKO) {
      fillEllipse4(ctx, cx, 46, isBaby ? 15 : 19, 10, p.hull, { lightTop: true });
      fillEllipse4(ctx, cx, 44, isBaby ? 13 : 17, 11, p.armor, { lightTop: true });
      px(ctx, cx - 6, 48, 12, 2, p.visorDark);
      px(ctx, cx - 16, 54, 8, 4, p.hull.deep);
      px(ctx, cx + 8, 54, 8, 4, p.hull.deep);
      return;
    }

    // 2 chân piston trước chạm chuẩn đáy y = 58 -> footGap = 0
    drawPistonLeg(ctx, cx - (isBaby ? 11 : 14), cy + 6, 0, clamp(58 - Math.max(0, legA * 0.4), 54, 58), isBaby, p.hull, p.steel, p.neon);
    drawPistonLeg(ctx, cx + (isBaby ? 11 : 14), cy + 6, 0, clamp(58 - Math.max(0, legB * 0.4), 54, 58), isBaby, p.hull, p.steel, p.neon);

    // Thân giáp rộng
    fillEllipse4(ctx, cx, cy, isBaby ? 15 : 19, isBaby ? 10 : 12, p.hull, { lightTop: true });

    // Khiên cổ cơ khí lục giác cỡ đại đối xứng (5 mắt phát khiên Aether)
    const frillY = (isBaby ? 24 : 21) + (isAtk ? str * 4 : 0);
    const fRX = isBaby ? 15 : 21;
    const fRY = isBaby ? 11 : 14;
    fillEllipse4(ctx, cx, frillY, fRX, fRY, p.hull, { lightTop: true });
    fillEllipse4(ctx, cx, frillY, fRX * 0.78, fRY * 0.76, p.armor, { lightTop: true });
    // 5 mắt phát khiên Aether hình vòng cung trên viền khiên
    const nodes = [
      { x: cx - fRX + 3, y: frillY + 1 },
      { x: cx - fRX * 0.55, y: frillY - fRY + 4 },
      { x: cx, y: frillY - fRY + 2 },
      { x: cx + fRX * 0.55, y: frillY - fRY + 4 },
      { x: cx + fRX - 3, y: frillY + 1 }
    ];
    for (let i = 0; i < nodes.length; i++) {
      px(ctx, nodes[i].x - 1, nodes[i].y - 1, 3, 3, p.neon.base);
      px(ctx, nodes[i].x, nodes[i].y, 1, 1, p.core);
    }

    // Đầu giáp & 3 sừng plasma chính diện
    const headY = frillY + (isBaby ? 7 : 9);
    fillEllipse4(ctx, cx, headY, isBaby ? 10 : 12, isBaby ? 7.5 : 8.5, p.hull, { lightTop: true });

    // 2 sừng trán plasma vút lên 2 bên
    const hLen = isBaby ? 7 : 13;
    drawOrganicLimb(ctx, cx - 7, headY - 3, cx - 7 - hLen * 0.7, headY - 3 - hLen * 0.6, 3.2, 1.4, p.neon);
    drawOrganicLimb(ctx, cx + 7, headY - 3, cx + 7 + hLen * 0.7, headY - 3 - hLen * 0.6, 3.2, 1.4, p.neon);
    // Sừng mũi trung tâm
    drawOrganicLimb(ctx, cx, headY + 2, cx, headY + (isBaby ? 8 : 12), 3.0, 1.2, p.neon);
    px(ctx, cx - 1, headY + (isBaby ? 6 : 10), 2, 2, p.core);

    // Visor / Mắt
    if (isBaby) {
      px(ctx, cx - 7, headY - 2, 4, 4, p.visorDark);
      px(ctx, cx - 7, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx + 3, headY - 2, 4, 4, p.visorDark);
      px(ctx, cx + 3, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx - 9, headY + 2, 2, 1, p.cheek);
      px(ctx, cx + 7, headY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, cx - 8, headY - 2, 16, 3, p.visorDark);
      px(ctx, cx - 7, headY - 1, 14, 2, isScan ? p.core : p.neon.base);
      if (!isScan) px(ctx, cx - 2, headY - 1, 4, 1, p.core);
    }
  }

  // =========================================================================
  // 3. BACK VIEW (UP — giữa lưng đặt yên, khiên cổ vươn phía trước)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const bobY = clamp(Math.round((pose.breathY || 0) * 0.8), -2, 2);
    const legA = clamp(pose.legA || 0, -3, 3);
    const legB = clamp(pose.legB || 0, -3, 3);
    const cx = 48;
    const cy = (isBaby ? 37 : 34) + bobY;

    if (isKO) {
      fillEllipse4(ctx, cx, 46, isBaby ? 15 : 19, 10, p.armor, { lightTop: true });
      px(ctx, cx - 16, 54, 8, 4, p.hullFar.deep);
      px(ctx, cx + 8, 54, 8, 4, p.hullFar.deep);
      return;
    }

    // Khiên cổ lục giác & 2 sừng nhô ra phía trước (trên)
    const frillY = isBaby ? 22 : 18;
    const fRX = isBaby ? 15 : 21;
    drawOrganicLimb(ctx, cx - 10, frillY - 4, cx - 18, frillY - 11, 2.8, 1.2, p.neonFar);
    drawOrganicLimb(ctx, cx + 10, frillY - 4, cx + 18, frillY - 11, 2.8, 1.2, p.neonFar);
    fillEllipse4(ctx, cx, frillY, fRX, isBaby ? 9 : 11, p.armorFar, { lightTop: true });
    px(ctx, cx - fRX + 4, frillY - 5, (fRX - 4) * 2, 2, p.neon.base);

    // 2 chân piston sau chạm chuẩn đáy y = 58 -> footGap = 0
    drawPistonLeg(ctx, cx - (isBaby ? 11 : 14), cy + 6, 0, clamp(58 - Math.max(0, legA * 0.4), 54, 58), isBaby, p.hull, p.steel, p.neon);
    drawPistonLeg(ctx, cx + (isBaby ? 11 : 14), cy + 6, 0, clamp(58 - Math.max(0, legB * 0.4), 54, 58), isBaby, p.hull, p.steel, p.neon);

    // Lưng giáp rộng thoáng + lõi khiên vòm
    fillEllipse4(ctx, cx, cy, isBaby ? 15 : 19, isBaby ? 10 : 12, p.hull, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 12 : 15, isBaby ? 7 : 8.5, p.armor, { lightTop: true });
    px(ctx, cx - 5, cy - 3, 10, 3, p.neon.base);
    px(ctx, cx - 3, cy - 2, 6, 1, p.core);

    // Đuôi phân đốt cơ khí chỉ xuống
    drawOrganicLimb(ctx, cx, cy + 9, cx, 55, 7, 2.5, p.hull);
    px(ctx, cx - 1, 52, 2, 3, p.neon.rim);
  }

  function renderAetherTrikePose(ctx, dir, pose, pal) {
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
    down:  toAnchor(48, 29),
    up:    toAnchor(48, 18),
    left:  toAnchor(25, 33),
    right: toAnchor(71, 33)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(48, 26),
    up:    toAnchor(48, 31),
    left:  toAnchor(53, 27),
    right: toAnchor(43, 27)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(48, 40),
    up:    toAnchor(48, 12),
    left:  toAnchor(8, 28),
    right: toAnchor(88, 28)
  };

  const AETHER_TRIKE_MODEL = {
    id: 'aether_trike',
    name: 'Aether-Triceratops',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 48,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.34,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dir, frameName, pal, shading, extra) {
      const isSide = dir === 'left' || dir === 'right';
      const pose = {
        isKO: frameName === 'ko_down',
        isBlink: frameName === 'idle_b',
        isAtk: frameName === 'attack',
        anticipation: 0,
        strike: frameName === 'attack' ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? 1 : ((frameName === 'walk_a' || frameName === 'walk_b') ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: frameName === 'walk_a' ? (isSide ? -3 : -2) : (frameName === 'walk_b' ? (isSide ? 3 : 2) : (frameName === 'attack' && isSide ? -2 : 0)),
        legB: frameName === 'walk_a' ? (isSide ? 3 : 2) : (frameName === 'walk_b' ? (isSide ? -3 : -2) : (frameName === 'attack' && isSide ? 2 : 0)),
        tailShift: frameName === 'walk_a' ? -1 : (frameName === 'walk_b' ? 1 : 0),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'N'
      };
      renderAetherTrikePose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || org.tailSegments || [];
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const isSide = tf && (tf.dir === 'left' || tf.dir === 'right');
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };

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
        legA: isSide ? (l0.x * 1.6) : (l0.y * 1.4),
        legB: isSide ? (l1.x * 1.6) : (l1.y * 1.4),
        tailShift: t0.dy * 1.2 + t0.dx * 0.4,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAetherTrikePose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[AETHER_TRIKE_MODEL.id] = AETHER_TRIKE_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);