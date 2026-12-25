/**
 * Đường dẫn lưu file: data/models/model_chrono_raptor.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #39 (Hệ Cơ Khí — Sát Thủ Tốc Độ Chrono-Raptor)
 * Loài: Chrono-Raptor (id: 'chrono_raptor') — Hệ Cạn | SizeTier 2 | Tier Mecha | Stealth & Hack EMP | Chém Plasma
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 88x56 -> 96x61px đúng tầm vóc sát thủ cơ khí tốc độ cao (scale 1.20, HP 460, SPD 164):
 *   mũ giáp kính Visor tím neon (#c46bff) kèm mào hologram vút ngược, khung giáp thép xanh chàm vát cạnh
 *   (#3e5470) đổ bóng 4 sắc độ thể tích có viền thép sáng (#99b2cf) và khe mạch Chrono phát sáng,
 *   lò phản ứng ngực, 2 chân thủy lực gắn móng liềm plasma, tay gắn lưỡi dao cổ tay plasma và đuôi phân đốt
 *   gắn lưỡi chém năng lượng; 0% khối hộp chữ nhật thô.
 * - Chân thủy lực xa & tay lưỡi dao xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D; bàn chân chạm chuẩn
 *   đáy khung (maxY = 54 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Chém Plasma & Xả Lõi 3 pha (Anticipation chồm thấp nạp lõi -> Strike lao vung lưỡi dao plasma tím-trắng
 *   & mở hàm lóe sáng khớp muzzleAnchor -> Recoil), chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor 4 hướng.
 * - Hỗ trợ đầy đủ Mini-Chrono dễ thương (isBaby: thân tròn bầu, mắt visor to 2 đốm sáng, đèn má hồng),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO đổ nghiêng sập nguồn EMP.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 88;
  const CELL_H = 56;
  const DISPLAY_W = 96;
  const DISPLAY_H = 61;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 62, g: 84, b: 112 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 62, g: 84, b: 112 };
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
      rim: mixHex(baseHex, '#e8efff', rimMix != null ? rimMix : 0.30),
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
    const baseHex = src.body || src.primary || src.color || '#3e5470';
    const accentHex = src.accent || src.secondary || '#c46bff';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let hullBase = baseHex;
    let armorBase = shadeHex(baseHex, 0.72);
    let steelBase = '#99b2cf';
    let neonBase = accentHex;

    if (elemType === 'fire') {
      hullBase = mixHex(baseHex, '#7a2e22', 0.45);
      armorBase = '#4a1811';
      neonBase = '#ff7d3b';
    } else if (elemType === 'ice') {
      hullBase = mixHex(baseHex, '#3f7da6', 0.42);
      armorBase = '#1f4766';
      neonBase = '#5ef2ff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      hullBase = mixHex(baseHex, '#434691', 0.42);
      armorBase = '#222459';
      neonBase = '#fff059';
    } else if (elemType === 'poison') {
      hullBase = mixHex(baseHex, '#2d634d', 0.45);
      armorBase = '#16382b';
      neonBase = '#6eff7a';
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
      core: '#f9ebff',
      visorDark: '#120e1f',
      cheek: '#ff85b3',
      outline: src.outline || '#0b0e1a',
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

  // Vẽ chân thủy lực ngược khớp gắn móng liềm plasma chạm chuẩn đáy y = footY
  function drawHydraulicLegSide(ctx, hipX, hipY, strideX, footY, isBaby, hullTones, steelTones, neonTones, coreCol) {
    const kneeX = hipX - (isBaby ? 2 : 3) + strideX * 0.5;
    const kneeY = hipY + (isBaby ? 7 : 9);
    const ankleX = hipX - (isBaby ? 4 : 5) + strideX * 0.85;
    const ankleY = footY - 4;
    const toeX = hipX + (isBaby ? 1 : 2) + strideX;

    // Đùi giáp cơ khí + trục khớp thép sáng
    fillEllipse4(ctx, hipX, hipY + 2, isBaby ? 5 : 6, isBaby ? 5 : 6.5, hullTones);
    px(ctx, hipX - 1, hipY + 1, 2, 2, neonTones.base);
    // Piston ống chân
    drawOrganicLimb(ctx, hipX, hipY + 5, kneeX, kneeY, isBaby ? 3.5 : 4.2, isBaby ? 2.6 : 3.2, steelTones);
    drawOrganicLimb(ctx, kneeX, kneeY, ankleX, ankleY, isBaby ? 2.6 : 3.0, isBaby ? 2.4 : 2.8, hullTones);
    // Bàn chân thép chạm đáy y = footY
    px(ctx, ankleX - 2, footY - 2, toeX - ankleX + 6, 3, hullTones.mid);
    px(ctx, ankleX, footY - 2, 4, 1, steelTones.rim);
    // Móng liềm plasma cong đặc trưng Raptor
    px(ctx, toeX + 3, footY - 5, 2, 3, neonTones.base);
    px(ctx, toeX + 4, footY - 4, 2, 2, coreCol);
    px(ctx, toeX + 5, footY - 2, 1, 2, neonTones.rim);
  }

  // Vẽ cánh tay cơ khí gắn lưỡi dao cổ tay plasma
  function drawPlasmaArmSide(ctx, sx, sy, slashX, slashY, isBaby, strikeOpen, hullTones, neonTones, coreCol) {
    const ex = sx + (isBaby ? 5 : 7) + slashX * 0.5;
    const ey = sy + (isBaby ? 4 : 5) + slashY * 0.5;
    const hx = ex + (isBaby ? 4 : 6) + slashX * 0.5;
    const hy = ey + (isBaby ? 1 : 2) + slashY * 0.5;
    drawOrganicLimb(ctx, sx, sy, ex, ey, isBaby ? 2.8 : 3.4, isBaby ? 2.2 : 2.6, hullTones);
    drawOrganicLimb(ctx, ex, ey, hx, hy, isBaby ? 2.2 : 2.6, 1.8, hullTones);
    // Lưỡi dao plasma tím-trắng
    const bLen = isBaby ? 4 : (strikeOpen ? 10 : 7);
    px(ctx, hx, hy - 1, bLen, 2, neonTones.base);
    px(ctx, hx + 1, hy - 1, Math.max(2, bLen - 2), 1, coreCol);
    if (strikeOpen) {
      px(ctx, clamp(hx + bLen, 1, CELL_W - 4), hy - 3, 2, 5, neonTones.rim);
    }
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
    const legL = clamp(pose.legL || 0, -6, 6);
    const legR = clamp(pose.legR || 0, -6, 6);
    const tailShift = clamp(pose.tailShift || 0, -4, 4);
    const strikeOpen = isAtk && str > 0.16;

    // --- KO: Đổ nghiêng sập nguồn EMP, visor & mạch tắt xám, chạm đáy y = 54 ---
    if (isKO) {
      // Đuôi phân đốt nằm ngang bên trái
      drawOrganicLimb(ctx, 28, 45, 7, 47, 5, 2, p.hullFar);
      px(ctx, 4, 46, 5, 2, p.steel.deep);
      // Chân xa & thân đổ nghiêng chạm đáy y = 54
      drawOrganicLimb(ctx, 40, 46, 54, 52, 4, 2.5, p.hullFar);
      fillEllipse4(ctx, 41, 44, isBaby ? 11 : 14, isBaby ? 7 : 8, p.hull);
      fillEllipse4(ctx, 40, 41, isBaby ? 8 : 11, 4, p.armor);
      drawOrganicLimb(ctx, 38, 48, 50, 54, 4.5, 2.5, p.hull);
      px(ctx, 49, 52, 5, 2, p.steel.deep);
      // Cổ & đầu rũ phải, visor tắt xám
      drawOrganicLimb(ctx, 52, 43, 63, 45, 5, 4, p.hull);
      fillEllipse4(ctx, 68, 45, 8, 5, p.hull);
      px(ctx, 67, 43, 6, 2, p.visorDark);
      px(ctx, 68, 44, 3, 1, p.steel.deep);
      return;
    }

    const crouchY = ant * 3 - str * 2;
    const bodyCX = isBaby ? 43 : 42;
    const bodyCY = (isBaby ? 34 : 31) + bobY + crouchY;
    const bodyRX = isBaby ? 11 : 14;
    const bodyRY = isBaby ? 7.5 : 8.5;

    // 1. Chân thủy lực phía XA (21% darker, lệch +5px ngang)
    const farFootY = clamp(53 - Math.max(0, legR * 0.4), 48, 54);
    drawHydraulicLegSide(ctx, bodyCX - 2 + 5, bodyCY + 4, legR * 1.1, farFootY, isBaby, p.hullFar, p.steelFar, p.neonFar, p.core);

    // 2. Tay lưỡi dao plasma phía XA (21% darker, lệch +5px ngang)
    drawPlasmaArmSide(ctx, bodyCX + 7 + 5, bodyCY + 2, -ant * 4 + str * 7, -ant * 2 - str * 3, isBaby, strikeOpen, p.hullFar, p.neonFar, p.core);

    // 3. Đuôi cơ khí phân đốt gắn lưỡi chém năng lượng (trái)
    const tMidX = bodyCX - bodyRX - 9;
    const tMidY = bodyCY - 2 + tailShift * 0.5;
    const tTipX = clamp(tMidX - (isBaby ? 11 : 16), 4, 24);
    const tTipY = clamp(tMidY - 3 + tailShift, 14, 42);
    drawOrganicLimb(ctx, bodyCX - bodyRX + 3, bodyCY - 1, tMidX, tMidY, isBaby ? 5.5 : 6.5, isBaby ? 3.5 : 4.0, p.hull);
    drawOrganicLimb(ctx, tMidX, tMidY, tTipX, tTipY, isBaby ? 3.5 : 4.0, 1.8, p.hull);
    // Đốt khớp sáng & lưỡi chém năng lượng cuối đuôi
    px(ctx, tMidX - 1, tMidY - 1, 2, 2, p.neon.base);
    px(ctx, clamp(tTipX - 4, 1, CELL_W - 6), tTipY - 2, 6, 3, p.neon.base);
    px(ctx, clamp(tTipX - 3, 1, CELL_W - 5), tTipY - 2, 4, 1, p.core);

    // 4. Thân giáp thép xanh chàm vát cạnh 4 sắc độ + lò phản ứng ngực + khe mạch Chrono
    fillEllipse4(ctx, bodyCX, bodyCY, bodyRX, bodyRY, p.hull);
    fillEllipse4(ctx, bodyCX - 1, bodyCY - 3, bodyRX * 0.84, bodyRY * 0.48, p.armor);
    px(ctx, bodyCX - 8, bodyCY - 7, 13, 1, p.steel.rim); // Gờ giáp lưng
    // Khe mạch Chrono phát sáng dọc hông
    px(ctx, bodyCX - 8, bodyCY, 10, 2, p.neon.base);
    px(ctx, bodyCX - 6, bodyCY, 6, 1, p.core);
    // Lò phản ứng ngực phát sáng
    px(ctx, bodyCX + bodyRX - 4, bodyCY + 2, 3, 3, p.neon.rim);
    px(ctx, bodyCX + bodyRX - 3, bodyCY + 3, 2, 1, p.core);

    // 5. Chân thủy lực phía GẦN (chạm chuẩn đáy y = 54 = CELL_H - 2 -> footGap = 0 trên idle_a)
    const nearFootY = clamp(54 - Math.max(0, legL * 0.4), 49, 54);
    drawHydraulicLegSide(ctx, bodyCX - 2, bodyCY + 4, legL * 1.1, nearFootY, isBaby, p.hull, p.steel, p.neon, p.core);

    // 6. Tay lưỡi dao plasma phía GẦN
    drawPlasmaArmSide(ctx, bodyCX + 6, bodyCY + 3, -ant * 4 + str * 8, -ant * 2 - str * 3, isBaby, strikeOpen, p.hull, p.neon, p.core);

    // 7. Cổ cơ khí & Đầu mũ giáp Visor + mào hologram vút ngược (đòn Chém & Xả Lõi)
    const lungeX = -ant * 4 + str * 8 - rec * 3 + gX;
    const lungeY = -ant * 2 + str * 3 + rec * 1 + gY;
    const neckX = bodyCX + (isBaby ? 9 : 11);
    const neckY = bodyCY - 3;
    const headX = clamp(neckX + (isBaby ? 6 : 9) + lungeX, 54, 70);
    const headY = clamp(neckY - (isBaby ? 7 : 10) + lungeY, 10, 28);

    drawOrganicLimb(ctx, neckX, neckY, headX - 2, headY + 2, isBaby ? 5.8 : 6.4, isBaby ? 4.8 : 5.2, p.hull);
    px(ctx, (neckX + headX) * 0.5 - 1, (neckY + headY) * 0.5, 2, 2, p.neon.base);

    // Mào năng lượng hologram vút ngược
    const crestLen = isBaby ? 6 : 12;
    for (let i = 0; i < crestLen; i++) {
      const t = i / crestLen;
      px(ctx, headX - 3 - i, headY - 4 - t * 4, 2, Math.max(1, Math.round((1 - t * 0.6) * 3)), t < 0.4 ? p.core : p.neon.base);
    }

    // Mũ giáp đầu & mõm khí động học
    fillEllipse4(ctx, headX, headY, isBaby ? 6.5 : 7.5, isBaby ? 5 : 5, p.hull);
    fillEllipse4(ctx, headX + (isBaby ? 5 : 7), headY + 1, isBaby ? 4.5 : 6, isBaby ? 3 : 3.2, p.hull);
    px(ctx, headX - 2, headY - 4, 8, 1, p.steel.rim);

    // Hàm dưới & lóe sáng năng lượng khi Strike
    const jawDrop = strikeOpen ? (isBaby ? 3 : 5) : 0;
    if (strikeOpen) {
      px(ctx, headX + 3, headY + 2, 8, jawDrop, p.visorDark);
      px(ctx, headX + 6, headY + 3, 5, 2, p.neon.rim);
      px(ctx, clamp(headX + 12, 1, CELL_W - 4), headY + 2, 3, 3, p.core);
    }
    fillEllipse4(ctx, headX + 5, headY + 3 + jawDrop * 0.7, 5, 1.6, p.armor);

    // Kính Visor tím neon (hoặc mắt to 2 đốm sáng + má hồng khi isBaby)
    if (isBaby) {
      px(ctx, headX + 1, headY - 2, 4, 4, p.visorDark);
      px(ctx, headX + 1, headY - 2, 2, 2, '#ffffff');
      px(ctx, headX + 4, headY + 1, 1, 1, p.neon.rim);
      px(ctx, headX, headY + 2, 2, 1, p.cheek);
    } else if (isScan) {
      px(ctx, headX + 1, headY - 1, 7, 2, p.visorDark);
      px(ctx, headX + 2, headY - 1, 5, 1, p.core);
    } else {
      px(ctx, headX + 1, headY - 2, 7, 3, p.visorDark);
      px(ctx, headX + 2, headY - 1, 5, 2, p.neon.base);
      px(ctx, headX + 3, headY - 1, 2, 1, p.core);
    }
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — đầu/visor đè lên trước mũi yên)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const bobY = clamp(Math.round((pose.breathY || 0) * 0.8), -2, 2);
    const legL = clamp(pose.legL || 0, -4, 4);
    const legR = clamp(pose.legR || 0, -4, 4);
    const cx = 44;
    const cy = (isBaby ? 33 : 30) + bobY;

    if (isKO) {
      fillEllipse4(ctx, cx, 44, isBaby ? 11 : 13, 8, p.hull, { lightTop: true });
      drawOrganicLimb(ctx, cx - 8, 48, cx - 14, 54, 3.5, 2.2, p.hull);
      drawOrganicLimb(ctx, cx + 8, 48, cx + 14, 54, 3.5, 2.2, p.hull);
      px(ctx, cx - 5, 44, 10, 2, p.visorDark);
      return;
    }

    // 2 chân thủy lực chạm chuẩn đáy y = 54 -> footGap = 0
    const lFootY = clamp(54 - Math.max(0, legL * 0.5), 50, 54);
    const rFootY = clamp(54 - Math.max(0, legR * 0.5), 50, 54);
    drawOrganicLimb(ctx, cx - 7, cy + 7, cx - 8, lFootY - 2, 4.2, 2.6, p.hull);
    drawOrganicLimb(ctx, cx + 7, cy + 7, cx + 8, rFootY - 2, 4.2, 2.6, p.hull);
    px(ctx, cx - 11, lFootY - 2, 7, 3, p.hull.mid);
    px(ctx, cx - 10, lFootY - 4, 2, 3, p.neon.base);
    px(ctx, cx + 4, rFootY - 2, 7, 3, p.hull.mid);
    px(ctx, cx + 8, rFootY - 4, 2, 3, p.neon.base);

    // 2 tay gắn lưỡi dao plasma 2 bên
    drawOrganicLimb(ctx, cx - 10, cy + 1, cx - 16, cy + 7, 3.0, 2.0, p.hull);
    drawOrganicLimb(ctx, cx + 10, cy + 1, cx + 16, cy + 7, 3.0, 2.0, p.hull);
    px(ctx, cx - 20, cy + 7, 5, 2, p.neon.base);
    px(ctx, cx + 15, cy + 7, 5, 2, p.neon.base);

    // Thân giáp & lò phản ứng ngực
    fillEllipse4(ctx, cx, cy, isBaby ? 10 : 12, isBaby ? 9 : 10, p.hull, { lightTop: true });
    fillEllipse4(ctx, cx, cy + 2, 4.5, 4, p.armor, { lightTop: true });
    px(ctx, cx - 2, cy + 1, 4, 3, p.neon.base);
    px(ctx, cx - 1, cy + 2, 2, 1, p.core);

    // Cổ & Đầu Visor vươn phía trước
    const headY = (isBaby ? 19 : 15) + (isAtk ? str * 4 : 0);
    drawOrganicLimb(ctx, cx, cy - 5, cx, headY + 4, 6, 5, p.hull);
    // Mào hologram dựng cao
    px(ctx, cx - 2, headY - (isBaby ? 8 : 12), 4, isBaby ? 5 : 8, p.neon.base);
    px(ctx, cx - 1, headY - (isBaby ? 9 : 13), 2, isBaby ? 5 : 8, p.core);

    fillEllipse4(ctx, cx, headY, isBaby ? 7.5 : 8, isBaby ? 6 : 6, p.hull, { lightTop: true });
    if (isBaby) {
      px(ctx, cx - 6, headY - 2, 4, 4, p.visorDark);
      px(ctx, cx - 6, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx + 2, headY - 2, 4, 4, p.visorDark);
      px(ctx, cx + 2, headY - 2, 2, 2, '#ffffff');
      px(ctx, cx - 7, headY + 2, 2, 1, p.cheek);
      px(ctx, cx + 5, headY + 2, 2, 1, p.cheek);
    } else {
      px(ctx, cx - 6, headY - 2, 12, 3, p.visorDark);
      px(ctx, cx - 5, headY - 1, 10, 2, isScan ? p.core : p.neon.base);
      if (!isScan) px(ctx, cx - 3, headY - 1, 2, 1, p.core);
    }
    if (isAtk && str > 0.16) {
      px(ctx, cx - 3, headY + 3, 6, 3, p.neon.rim);
      px(ctx, cx - 1, headY + 4, 2, 2, p.core);
    }
  }

  // =========================================================================
  // 3. BACK VIEW (UP — giữa lưng thoáng đặt yên, đuôi phân đốt lưỡi chém)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const bobY = clamp(Math.round((pose.breathY || 0) * 0.8), -2, 2);
    const legL = clamp(pose.legL || 0, -4, 4);
    const legR = clamp(pose.legR || 0, -4, 4);
    const cx = 44;
    const cy = (isBaby ? 33 : 30) + bobY;

    if (isKO) {
      fillEllipse4(ctx, cx, 44, isBaby ? 11 : 13, 8, p.armor, { lightTop: true });
      drawOrganicLimb(ctx, cx - 8, 48, cx - 14, 54, 3.5, 2.2, p.hullFar);
      drawOrganicLimb(ctx, cx + 8, 48, cx + 14, 54, 3.5, 2.2, p.hullFar);
      return;
    }

    // Đầu & mào hologram phía trước (trên)
    const headY = isBaby ? 18 : 14;
    drawOrganicLimb(ctx, cx, cy - 6, cx, headY + 3, 5.5, 4.8, p.hullFar);
    fillEllipse4(ctx, cx, headY, 7, 5, p.armorFar, { lightTop: true });
    px(ctx, cx - 2, headY - (isBaby ? 7 : 11), 4, isBaby ? 5 : 8, p.neon.base);
    px(ctx, cx - 1, headY - (isBaby ? 8 : 12), 2, isBaby ? 4 : 7, p.core);

    // 2 chân thủy lực chạm chuẩn đáy y = 54 -> footGap = 0
    const lFootY = clamp(54 - Math.max(0, legL * 0.5), 50, 54);
    const rFootY = clamp(54 - Math.max(0, legR * 0.5), 50, 54);
    drawOrganicLimb(ctx, cx - 7, cy + 7, cx - 8, lFootY - 2, 4.2, 2.6, p.hull);
    drawOrganicLimb(ctx, cx + 7, cy + 7, cx + 8, rFootY - 2, 4.2, 2.6, p.hull);
    px(ctx, cx - 10, lFootY - 2, 6, 3, p.hull.mid);
    px(ctx, cx + 4, rFootY - 2, 6, 3, p.hull.mid);

    // Lưng giáp rộng thoáng đặt yên
    fillEllipse4(ctx, cx, cy, isBaby ? 10 : 12, isBaby ? 9 : 10, p.hull, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 8 : 9.5, isBaby ? 6 : 7.5, p.armor, { lightTop: true });
    px(ctx, cx - 5, cy - 4, 10, 1, p.steel.rim);

    // Đuôi phân đốt & lưỡi chém plasma chỉ xuống
    drawOrganicLimb(ctx, cx, cy + 8, cx, 50, 5.5, 2.2, p.hull);
    px(ctx, cx - 2, 49, 4, 5, p.neon.base);
    px(ctx, cx - 1, 50, 2, 4, p.core);
  }

  function renderChronoRaptorPose(ctx, dir, pose, pal) {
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
    down:  toAnchor(44, 15),
    up:    toAnchor(44, 14),
    left:  toAnchor(26, 18),
    right: toAnchor(62, 18)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(44, 25),
    up:    toAnchor(44, 27),
    left:  toAnchor(46, 25),
    right: toAnchor(42, 25)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(44, 20),
    up:    toAnchor(44, 11),
    left:  toAnchor(14, 20),
    right: toAnchor(74, 20)
  };

  const CHRONO_RAPTOR_MODEL = {
    id: 'chrono_raptor',
    name: 'Chrono-Raptor',
    habitat: 'land',
    weightClass: 'medium',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 43,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.40,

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
        breathY: (frameName === 'walk_a' || frameName === 'walk_b') ? -1 : (frameName === 'idle_b' ? 1 : 0),
        glanceX: 0,
        glanceY: 0,
        legL: frameName === 'walk_a' ? (isSide ? 4 : -3) : (frameName === 'walk_b' ? (isSide ? -4 : 3) : 0),
        legR: frameName === 'walk_a' ? (isSide ? -4 : 3) : (frameName === 'walk_b' ? (isSide ? 4 : -3) : 0),
        tailShift: frameName === 'walk_a' ? -2 : (frameName === 'walk_b' ? 2 : 0),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'N'
      };
      renderChronoRaptorPose(ctx, dir || 'right', pose, pal, shading);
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
        legL: isSide ? (l0.x * 2.1) : (l0.y * 1.8),
        legR: isSide ? (l1.x * 2.1) : (l1.y * 1.8),
        tailShift: t0.dy * 1.6 + t0.dx * 0.5,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderChronoRaptorPose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[CHRONO_RAPTOR_MODEL.id] = CHRONO_RAPTOR_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);