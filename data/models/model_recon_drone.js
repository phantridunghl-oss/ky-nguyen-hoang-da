/**
 * Đường dẫn lưu file: data/models/model_recon_drone.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #38 (Hệ Bay / Cơ Khí — Drone Trinh Sát Recon Drone)
 * Loài: Drone Trinh Sát (id: 'recon_drone') — Hệ Bay | SizeTier 1 | Tier Mecha | Hack EMP | Khai Hỏa Plasma
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 72x54 -> 68x51px đúng tầm vóc Drone trinh sát tốc độ cao (scale 0.75, HP 320, SPD 172):
 *   thân giáp đa giác vát cạnh khí động học màu thép titan xanh xám (#3e5d7a) đổ bóng 4 sắc độ thể tích,
 *   viền thép sáng (#9fb9d1), ống kính Cyclops xanh neon cỡ lớn (#2ae8ff) có phản quang 1px & chế độ quét radar,
 *   cặp động cơ phản lực VTOL phun luồng ion xanh, cánh ổn định vát tàng hình, cặp ăng-ten và nòng pháo plasma
 *   gắn dưới bụng; 0% khối hộp chữ nhật thô.
 * - Cụm động cơ VTOL xa, cánh ổn định xa & ăng-ten xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D;
 *   chóp luồng ion / càng đáp chạm chuẩn đáy khung (maxY = 52 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Khai Hỏa Plasma 3 pha (Anticipation bật đèn khóa mục tiêu đỏ & nạp năng lượng -> Strike chớp lửa plasma
 *   3 tầng đầu nòng khớp muzzleAnchor -> Recoil), chuẩn hóa headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor 4 hướng.
 * - Hỗ trợ đầy đủ Mini-Drone dễ thương (isBaby: thân tròn bầu bĩnh, ống kính to 2 đốm sáng, đèn má hồng),
 *   nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO sập nguồn EMP rơi nghiêng nứt ống kính.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 72;
  const CELL_H = 54;
  const DISPLAY_W = 68;
  const DISPLAY_H = 51;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 62, g: 93, b: 122 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 62, g: 93, b: 122 };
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
      rim: mixHex(baseHex, '#e2f2ff', rimMix != null ? rimMix : 0.30),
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
    const baseHex = src.body || src.primary || src.color || '#3e5d7a';
    const accentHex = src.accent || src.secondary || '#2ae8ff';
    const elemType = src.element || src.elementType || src.elem || src.elemId || null;

    let hullBase = baseHex;
    let armorBase = shadeHex(baseHex, 0.74);
    let steelBase = '#9fb9d1';
    let neonBase = accentHex;

    if (elemType === 'fire') {
      hullBase = mixHex(baseHex, '#7d3326', 0.45);
      armorBase = '#4d1b14';
      neonBase = '#ff8b3d';
    } else if (elemType === 'ice') {
      hullBase = mixHex(baseHex, '#4e8bb5', 0.35);
      armorBase = '#285275';
      neonBase = '#7ef6ff';
    } else if (elemType === 'lightning' || elemType === 'electric') {
      hullBase = mixHex(baseHex, '#46448c', 0.40);
      armorBase = '#252354';
      neonBase = '#fff459';
    } else if (elemType === 'poison' || elemType === 'shadow') {
      hullBase = mixHex(baseHex, '#345e54', 0.42);
      armorBase = '#1b3630';
      neonBase = elemType === 'poison' ? '#70ff82' : '#cf7aff';
    }

    const hull = make4Tones(hullBase, 0.30, 0.78, 0.54);
    const armor = make4Tones(armorBase, 0.22, 0.76, 0.50);
    const steel = make4Tones(steelBase, 0.40, 0.78, 0.56);
    const neon = make4Tones(neonBase, 0.45, 0.78, 0.55);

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
      alertRed: '#ff425e',
      visorDark: '#0b1826',
      cheek: '#ff85b3',
      outline: src.outline || '#09121c',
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

  function drawBevelSegment(ctx, x0, y0, x1, y1, w0, w1, tones) {
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const r = Math.max(1.0, (w0 * (1 - t) + w1 * t) * 0.5);
      fillEllipse4(ctx, x, y, r, r, tones, { lightTop: true });
    }
  }

  // Vẽ cụm động cơ VTOL kèm luồng ion chạm chuẩn đáy y = plumeBotY
  function drawVtolPod(ctx, cx, cy, plumeBotY, isBaby, isKO, hullTones, steelTones, neonTones, coreCol) {
    const rx = isBaby ? 4.2 : 5.2;
    const ry = isBaby ? 5.0 : 6.0;
    fillEllipse4(ctx, cx, cy, rx, ry, hullTones, { lightTop: true });
    px(ctx, cx - rx + 1, cy - ry + 1, rx * 2 - 2, 1, steelTones.rim);
    // Họng phun phản lực
    px(ctx, cx - 3, cy + ry - 1, 6, 2, hullTones.deep);
    if (!isKO) {
      const plumeH = Math.max(4, plumeBotY - (cy + ry));
      for (let i = 0; i <= plumeH; i++) {
        const t = i / plumeH;
        const w = Math.max(1, Math.round((1 - t * 0.78) * (isBaby ? 5 : 6)));
        const col = t < 0.25 ? coreCol : (t < 0.65 ? neonTones.base : neonTones.mid);
        px(ctx, cx - w * 0.5, cy + ry + i, w, 1, col);
      }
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
    const hoverY = clamp(Math.round((pose.breathY || 0) * 0.9), -2, 2);
    const gX = clamp((pose.glanceX || 0) * 1.2, -2, 2);
    const gY = clamp((pose.glanceY || 0) * 1.0, -2, 2);
    const thrust = clamp(pose.thrustPulse || 0, -1, 1);
    const fireOpen = isAtk && str > 0.16;

    // --- KO: Rơi nghiêng sập nguồn EMP, ống kính nứt tắt xám, chạm đáy y = 52 ---
    if (isKO) {
      // Cánh & ăng-ten gãy
      drawBevelSegment(ctx, 22, 39, 12, 32, 3, 1.5, p.hullFar);
      drawBevelSegment(ctx, 30, 36, 22, 26, 2, 1, p.steelFar);
      // Động cơ xa sập nguồn
      drawVtolPod(ctx, 38, 44, 52, isBaby, true, p.hullFar, p.steelFar, p.neonFar, p.core);
      // Thân giáp nằm nghiêng chạm đáy
      fillEllipse4(ctx, 36, 42, isBaby ? 13 : 16, isBaby ? 9 : 10, p.hull);
      fillEllipse4(ctx, 35, 39, isBaby ? 10 : 13, 5, p.armor);
      // Ống kính Cyclops tắt xám & vết nứt
      fillEllipseFlat(ctx, 47, 43, 5, 4.5, p.visorDark);
      px(ctx, 45, 41, 4, 1, p.steel.deep);
      px(ctx, 47, 42, 1, 3, p.steel.deep);
      // Động cơ gần & càng đáp chạm đáy y = 52
      drawVtolPod(ctx, 32, 46, 52, isBaby, true, p.hull, p.steel, p.neon, p.core);
      px(ctx, 40, 50, 12, 2, p.armor.deep);
      return;
    }

    const recoilX = -str * 3 + rec * 1;
    const cx = 35 + recoilX;
    const cy = (isBaby ? 27 : 25) + hoverY;

    // 1. Ăng-ten & cánh ổn định phía XA (21% darker, lệch +5px ngang)
    drawBevelSegment(ctx, cx - 5 + 5, cy - 8, cx - 12 + 5, cy - (isBaby ? 14 : 18), 2.0, 1.0, p.steelFar);
    px(ctx, cx - 13 + 5, cy - (isBaby ? 15 : 19), 2, 2, p.neonFar.base);
    drawBevelSegment(ctx, cx - 10 + 5, cy - 2, cx - 22 + 5, cy - 7, 4.5, 2.0, p.hullFar);

    // 2. Cụm động cơ VTOL phía XA (21% darker, lệch +5px ngang)
    drawVtolPod(ctx, cx - 4 + 5, cy + 7, clamp(51 + thrust * 2, 46, 52), isBaby, false, p.hullFar, p.steelFar, p.neonFar, p.core);

    // 3. Thân giáp đa giác vát cạnh khí động học 4 sắc độ thể tích
    const rx = isBaby ? 13 : 17;
    const ry = isBaby ? 10 : 10.5;
    fillEllipse4(ctx, cx, cy, rx, ry, p.hull);
    // Mảng giáp nóc vát tàng hình
    fillEllipse4(ctx, cx - 2, cy - 4, rx * 0.82, ry * 0.48, p.armor);
    px(ctx, cx - 10, cy - 8, 14, 1, p.steel.rim); // Gờ thép sáng nóc
    // Đường gân dạ quang bên sườn
    px(ctx, cx - 11, cy, 8, 2, p.neon.base);
    px(ctx, cx - 10, cy, 5, 1, p.core);
    // Đèn khóa mục tiêu đỏ (bật sáng khi Anticipation/Attack)
    px(ctx, cx + 4, cy - 8, 3, 2, (isAtk || ant > 0.1) ? p.alertRed : p.steel.mid);

    // 4. Nòng pháo plasma gắn dưới bụng khớp muzzleAnchor
    const gunX = cx + (isBaby ? 8 : 11);
    const gunY = cy + (isBaby ? 7 : 8);
    px(ctx, gunX - 3, gunY - 1, 10, 4, p.armor.deep);
    px(ctx, gunX - 2, gunY - 1, 8, 1, p.steel.rim);
    px(ctx, gunX + 6, gunY, 2, 2, (isAtk || ant > 0.1) ? p.neon.rim : p.steel.mid);

    // Chớp lửa plasma 3 tầng đầu nòng khi Strike
    if (fireOpen) {
      const fx = clamp(gunX + 11, 1, CELL_W - 5);
      const fy = gunY + 1;
      fillEllipseFlat(ctx, fx, fy, 4.0, 3.2, p.neon.base);
      fillEllipseFlat(ctx, fx, fy, 2.2, 2.0, p.neon.rim);
      px(ctx, fx - 1, fy - 1, 2, 2, p.core);
    }

    // 5. Ống kính cảm biến Cyclops xanh neon cỡ lớn (hoặc mắt to 2 đốm sáng khi isBaby)
    const lx = cx + (isBaby ? 7 : 10) + gX * 0.5;
    const ly = cy + gY * 0.5;
    fillEllipse4(ctx, lx, ly, isBaby ? 6 : 6.2, isBaby ? 5.5 : 5.2, p.steel);
    fillEllipseFlat(ctx, lx + 1, ly, isBaby ? 4.8 : 4.8, isBaby ? 4.5 : 4.0, p.visorDark);
    if (isBaby) {
      // Mắt Mini-Drone dễ thương 2 đốm sáng + đèn má hồng
      px(ctx, lx, ly - 2, 2, 2, p.core);
      px(ctx, lx + 3, ly + 1, 1, 1, p.neon.rim);
      px(ctx, lx - 3, ly + 4, 2, 1, p.cheek);
    } else if (isScan) {
      // Chế độ quét radar ngang
      px(ctx, lx - 3, ly, 8, 2, p.neon.base);
      px(ctx, lx - 2, ly, 6, 1, p.core);
    } else {
      fillEllipseFlat(ctx, lx + 1, ly, 3.0, 2.8, isAtk ? p.alertRed : p.neon.base);
      px(ctx, lx + 1, ly, 2, 2, p.core);
      px(ctx, lx - 1, ly - 2, 1, 1, p.core); // Phản quang 1px
    }

    // 6. Cánh ổn định & ăng-ten phía GẦN
    drawBevelSegment(ctx, cx - 12, cy - 1, cx - 25, cy - 6, 5.0, 2.2, p.hull);
    px(ctx, cx - 23, cy - 6, 4, 1, p.steel.rim);
    drawBevelSegment(ctx, cx - 6, cy - 8, cx - 14, cy - (isBaby ? 15 : 19), 2.2, 1.0, p.steel);
    px(ctx, cx - 15, cy - (isBaby ? 16 : 20), 2, 2, p.neon.rim);

    // 7. Cụm động cơ VTOL phía GẦN (chóp luồng ion chạm chuẩn y = 52 -> footGap = 0 trên idle_a)
    drawVtolPod(ctx, cx - 5, cy + 7, clamp(52 + thrust * 2, 47, 52), isBaby, false, p.hull, p.steel, p.neon, p.core);
  }

  // =========================================================================
  // 2. FRONT VIEW (DOWN — ống kính Cyclops chính diện, 2 động cơ VTOL đối xứng)
  // =========================================================================
  function renderDown(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isScan = !!pose.isBlink;
    const isAtk = !!pose.isAtk;
    const str = pose.strike || 0;
    const hoverY = clamp(Math.round((pose.breathY || 0) * 0.9), -2, 2);
    const thrust = clamp(pose.thrustPulse || 0, -1, 1);
    const cx = 36;
    const cy = (isBaby ? 28 : 26) + hoverY;

    if (isKO) {
      drawVtolPod(ctx, cx - 17, 45, 52, isBaby, true, p.hullFar, p.steelFar, p.neonFar, p.core);
      drawVtolPod(ctx, cx + 17, 45, 52, isBaby, true, p.hullFar, p.steelFar, p.neonFar, p.core);
      fillEllipse4(ctx, cx, 42, isBaby ? 13 : 15, 9, p.hull, { lightTop: true });
      fillEllipseFlat(ctx, cx, 43, 6, 5, p.visorDark);
      px(ctx, cx - 3, 42, 6, 1, p.steel.deep);
      return;
    }

    // 2 ăng-ten trên nóc
    drawBevelSegment(ctx, cx - 7, cy - 8, cx - 12, cy - 17, 2, 1, p.steel);
    drawBevelSegment(ctx, cx + 7, cy - 8, cx + 12, cy - 17, 2, 1, p.steel);
    px(ctx, cx - 13, cy - 18, 2, 2, p.neon.rim);
    px(ctx, cx + 11, cy - 18, 2, 2, p.neon.rim);

    // 2 cánh ổn định vát 2 bên
    drawBevelSegment(ctx, cx - 12, cy - 2, cx - 26, cy - 6, 5, 2, p.hull);
    drawBevelSegment(ctx, cx + 12, cy - 2, cx + 26, cy - 6, 5, 2, p.hull);

    // 2 cụm động cơ VTOL đối xứng chạm chuẩn y = 52 -> footGap = 0
    const plumeBot = clamp(52 + thrust * 2, 47, 52);
    drawVtolPod(ctx, cx - (isBaby ? 15 : 18), cy + 5, plumeBot, isBaby, false, p.hull, p.steel, p.neon, p.core);
    drawVtolPod(ctx, cx + (isBaby ? 15 : 18), cy + 5, plumeBot, isBaby, false, p.hull, p.steel, p.neon, p.core);

    // Thân giáp chính
    fillEllipse4(ctx, cx, cy, isBaby ? 13 : 15, isBaby ? 10 : 11, p.hull, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 4, isBaby ? 10 : 12, 5, p.armor, { lightTop: true });
    px(ctx, cx - 2, cy - 9, 4, 2, isAtk ? p.alertRed : p.steel.rim);

    // Ống kính Cyclops chính diện
    fillEllipse4(ctx, cx, cy + 1, isBaby ? 7.5 : 7, isBaby ? 6.5 : 6, p.steel, { lightTop: true });
    fillEllipseFlat(ctx, cx, cy + 1, isBaby ? 6 : 5.5, isBaby ? 5 : 4.5, p.visorDark);
    if (isBaby) {
      px(ctx, cx - 3, cy - 1, 2, 2, p.core);
      px(ctx, cx + 2, cy + 2, 1, 1, p.neon.rim);
      px(ctx, cx - 8, cy + 4, 2, 1, p.cheek);
      px(ctx, cx + 6, cy + 4, 2, 1, p.cheek);
    } else if (isScan) {
      px(ctx, cx - 4, cy + 1, 8, 2, p.neon.base);
      px(ctx, cx - 3, cy + 1, 6, 1, p.core);
    } else {
      fillEllipseFlat(ctx, cx, cy + 1, 3.2, 3.0, isAtk ? p.alertRed : p.neon.base);
      px(ctx, cx - 1, cy, 2, 2, p.core);
      px(ctx, cx - 3, cy - 1, 1, 1, p.core);
    }

    // Nòng pháo plasma dưới bụng & chớp lửa khi Strike
    px(ctx, cx - 3, cy + 9, 6, 4, p.armor.deep);
    if (isAtk && str > 0.16) {
      fillEllipseFlat(ctx, cx, cy + 15, 4.0, 3.5, p.neon.base);
      px(ctx, cx - 1, cy + 14, 2, 2, p.core);
    }
  }

  // =========================================================================
  // 3. BACK VIEW (UP — mặt lưng giáp & lõi năng lượng đặt giữa lưng)
  // =========================================================================
  function renderUp(ctx, pose, p) {
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const hoverY = clamp(Math.round((pose.breathY || 0) * 0.9), -2, 2);
    const thrust = clamp(pose.thrustPulse || 0, -1, 1);
    const cx = 36;
    const cy = (isBaby ? 28 : 26) + hoverY;

    if (isKO) {
      drawVtolPod(ctx, cx - 17, 45, 52, isBaby, true, p.hullFar, p.steelFar, p.neonFar, p.core);
      drawVtolPod(ctx, cx + 17, 45, 52, isBaby, true, p.hullFar, p.steelFar, p.neonFar, p.core);
      fillEllipse4(ctx, cx, 42, isBaby ? 13 : 15, 9, p.armor, { lightTop: true });
      return;
    }

    // 2 ăng-ten phía trước
    drawBevelSegment(ctx, cx - 7, cy - 8, cx - 12, cy - 17, 2, 1, p.steelFar);
    drawBevelSegment(ctx, cx + 7, cy - 8, cx + 12, cy - 17, 2, 1, p.steelFar);
    px(ctx, cx - 13, cy - 18, 2, 2, p.neonFar.base);
    px(ctx, cx + 11, cy - 18, 2, 2, p.neonFar.base);

    // 2 cánh ổn định 2 bên
    drawBevelSegment(ctx, cx - 12, cy - 2, cx - 26, cy - 6, 5, 2, p.hull);
    drawBevelSegment(ctx, cx + 12, cy - 2, cx + 26, cy - 6, 5, 2, p.hull);

    // 2 cụm động cơ VTOL đối xứng chạm chuẩn y = 52 -> footGap = 0
    const plumeBot = clamp(52 + thrust * 2, 47, 52);
    drawVtolPod(ctx, cx - (isBaby ? 15 : 18), cy + 5, plumeBot, isBaby, false, p.hull, p.steel, p.neon, p.core);
    drawVtolPod(ctx, cx + (isBaby ? 15 : 18), cy + 5, plumeBot, isBaby, false, p.hull, p.steel, p.neon, p.core);

    // Lưng giáp tàng hình & khe tản nhiệt neon phía sau
    fillEllipse4(ctx, cx, cy, isBaby ? 13 : 15, isBaby ? 10 : 11, p.hull, { lightTop: true });
    fillEllipse4(ctx, cx, cy - 1, isBaby ? 10 : 12, isBaby ? 7 : 8, p.armor, { lightTop: true });
    px(ctx, cx - 6, cy + 3, 12, 2, p.neon.base);
    px(ctx, cx - 4, cy + 3, 8, 1, p.core);
    px(ctx, cx - 4, cy - 5, 8, 1, p.steel.rim);
  }

  function renderReconDronePose(ctx, dir, pose, pal) {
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
    down:  toAnchor(36, 26),
    up:    toAnchor(36, 20),
    left:  toAnchor(26, 25),
    right: toAnchor(46, 25)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(36, 22),
    up:    toAnchor(36, 25),
    left:  toAnchor(37, 22),
    right: toAnchor(35, 22)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(36, 40),
    up:    toAnchor(36, 16),
    left:  toAnchor(15, 34),
    right: toAnchor(57, 34)
  };

  const RECON_DRONE_MODEL = {
    id: 'recon_drone',
    name: 'Drone Trinh Sát',
    habitat: 'air',
    weightClass: 'light',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 36,
    headOverlayRatio: 0.42,
    tailOverlayRatio: 0.30,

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
        breathY: frameName === 'walk_a' ? -2 : (frameName === 'walk_b' ? 1 : (frameName === 'idle_b' ? 1 : 0)),
        glanceX: 0,
        glanceY: 0,
        thrustPulse: frameName === 'walk_a' ? 1 : (frameName === 'walk_b' ? -0.8 : 0),
        isBaby: !!(extra && extra.isBaby),
        sex: (extra && extra.sex) || (pal && pal.sex) || 'N'
      };
      renderReconDronePose(ctx, dir || 'right', pose, pal, shading);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const thrust = (org.gait && typeof org.gait.wingStroke === 'number')
        ? org.gait.wingStroke
        : ((limbs[0] && limbs[0].y) ? limbs[0].y * 0.65 : 0);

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
        thrustPulse: thrust,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && tf.sex) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderReconDronePose(LIVE_CELL_CTX, (tf && tf.dir) || 'right', pose, pal, Shading);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[RECON_DRONE_MODEL.id] = RECON_DRONE_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);