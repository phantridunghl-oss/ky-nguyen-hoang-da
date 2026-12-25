/**
 * Đường dẫn lưu file: data/models/model_aether_rex.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #45 (Chốt Quân Đoàn Cơ Khí — Bạo Chúa Pháo Laser Aether-Rex)
 * Loài: Aether-Rex (id: 'aether_rex') — Hệ Cạn | SizeTier 3 | Tier Mecha Apex | Hack EMP | Pháo Laser Aether & Hàm Thủy Lực
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 108x66 -> 140x85px đúng uy thế Bạo Chúa Cơ Khí (HP 1380, ATK 82, Weight 740):
 *   hộp sọ T-Rex cơ khí cỡ đại vát giáp góc cạnh gắn kính visor chiến thuật hồng tím (#ff52e5) & cảm biến mũi xanh băng
 *   (#38ebff), pháo Laser Aether hạng nặng gắn vai/lưng (laserCannon) có 2 ray thép tụ năng lượng, lò phản ứng ngực Aether,
 *   hàng vây tản nhiệt lưng phát sáng, thân giáp titan xanh navy (#354966) đổ bóng 4 sắc độ thể tích, cặp đùi piston
 *   hạng nặng, đôi tay 2 vuốt T-Rex và đuôi cơ khí phân đốt cân bằng; 0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): đùi piston xa, tay 2 vuốt xa & ray pháo xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D;
 *   đáy bàn chân chạm chuẩn đáy khung (maxY = 64 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Pháo Laser Aether & Ngoạm Hàm Thủy Lực 3 pha (Anticipation: gồng đùi nạp lõi lò ngực & tụ mạch pháo vai ->
 *   Strike: chúi thân há ngoác hàm thủy lực phóng chùm tia laser trắng-hồng ngay muzzleAnchor & đầu nòng pháo -> Recoil),
 *   chuẩn hóa 4 hướng headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ Mini-Rex dễ thương (isBaby: đầu tròn bầu, pháo vai mini, mắt visor to 2 đốm sáng, đèn má hồng),
 *   phân biệt đực/cái (M: mào sừng thép sắc cạnh hơn, F: dáng khí động thanh thoát), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO EMP.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 108;
  const CELL_H = 66;
  const DISPLAY_W = 140;
  const DISPLAY_H = 85;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 53, g: 73, b: 102 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 53, g: 73, b: 102 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const cr = clamp(Math.round(r), 0, 255);
    const cg = clamp(Math.round(g), 0, 255);
    const cb = clamp(Math.round(b), 0, 255);
    return '#' + ((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1);
  }

  function scaleColor(hex, factor) {
    const c = hexToRgb(hex);
    return rgbToHex(c.r * factor, c.g * factor, c.b * factor);
  }

  function mixColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const k = clamp(t, 0, 1);
    return rgbToHex(
      a.r + (b.r - a.r) * k,
      a.g + (b.g - a.g) * k,
      a.b + (b.b - a.b) * k
    );
  }

  function buildPalette(pal) {
    const p = pal || {};
    const base = p.base || p.body || '#354966';
    const rim = p.rimHighlight || p.light || mixColor(base, '#cadcf5', 0.45);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.72);
    const deep = p.deep || scaleColor(base, 0.46);
    const steel = mixColor(base, '#edf5ff', 0.64);
    const steelDark = scaleColor(steel, 0.68);
    const belly = p.belly || mixColor(base, '#a2bade', 0.36);
    const bellyDark = scaleColor(belly, 0.74);

    const elemId = p.elemId || p.element || null;
    let neon = p.accent || '#ff52e5';
    let neonCore = '#fff0fd';
    let neonMid = '#c71fb0';
    let neonDark = '#6b0c5e';

    if (elemId === 'fire') {
      neon = '#ff7e2e';
      neonCore = '#fff0d6';
      neonMid = '#d44213';
      neonDark = '#701b05';
    } else if (elemId === 'ice') {
      neon = '#7ef6ff';
      neonCore = '#f0ffff';
      neonMid = '#22a3cc';
      neonDark = '#0f506e';
    } else if (elemId === 'electric' || elemId === 'lightning') {
      neon = '#ffe94d';
      neonCore = '#ffffff';
      neonMid = '#cfb000';
      neonDark = '#6b5a00';
    } else if (elemId === 'poison' || elemId === 'shadow') {
      neon = '#b86eff';
      neonCore = '#f5e8ff';
      neonMid = '#7529c2';
      neonDark = '#3d106b';
    }

    return {
      rim,
      base,
      mid,
      deep,
      steel,
      steelDark,
      belly,
      bellyDark,
      sensorCyan: '#38ebff',
      joint: '#161f2e',
      piston: '#c9daf0',
      pistonShadow: '#748ba8',
      teeth: '#eef6ff',
      farRim: scaleColor(rim, 0.79),
      farBase: scaleColor(base, 0.79),
      farMid: scaleColor(mid, 0.79),
      farDeep: scaleColor(deep, 0.79),
      farSteel: scaleColor(steel, 0.79),
      farNeon: scaleColor(neon, 0.77),
      farNeonMid: scaleColor(neonMid, 0.77),
      neon,
      neonCore,
      neonMid,
      neonDark,
      deadMetal: '#222c3a',
      visorBg: '#0c121f',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#090e17'
    };
  }

  // Vẽ khối elip hữu cơ 4 sắc độ thể tích (0% khối hộp chữ nhật thô)
  function drawOrganicEllipse(ctx, cx, cy, rx, ry, rimC, baseC, midC, deepC) {
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const span = Math.sqrt(Math.max(0, 1 - ny * ny));
      const halfW = Math.round(irx * span);
      if (halfW <= 0) continue;
      const y = cy + dy;
      let col = baseC;
      if (ny < -0.52) col = rimC;
      else if (ny > 0.56) col = deepC;
      else if (ny > 0.18) col = midC;
      px(ctx, cx - halfW, y, halfW * 2, 1, col);
      if (ny >= -0.52 && ny < -0.15 && halfW >= 3) {
        px(ctx, cx - halfW + 1, y, Math.max(1, Math.round(halfW * 0.9)), 1, rimC);
      }
    }
  }

  function drawLineSegment(ctx, x0, y0, x1, y1, thick, color) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const sx = Math.round(x0 + (x1 - x0) * t);
      const sy = Math.round(y0 + (y1 - y0) * t);
      px(ctx, sx, sy, thick, thick, color);
    }
  }

  // Vẽ chân sau piston hạng nặng kiểu Bạo Chúa chạm chuẩn groundY
  function drawRexLeg(ctx, hipX, hipY, footX, groundY, isFar, colors, isBaby) {
    const cRim = isFar ? colors.farRim : colors.rim;
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cSteel = isFar ? colors.farSteel : colors.steel;
    const cPin = isFar ? colors.farNeon : colors.neon;

    const thighRx = isBaby ? 5 : 7;
    const kneeX = Math.round(hipX - (isBaby ? 2 : 3) + (footX - hipX) * 0.45);
    const kneeY = hipY + Math.round((groundY - hipY) * 0.48);
    const ankleX = Math.round(footX + 2);
    const ankleY = groundY - 4;

    // Đùi cơ khí đồ sộ
    drawOrganicEllipse(ctx, Math.round((hipX + kneeX) * 0.5), Math.round((hipY + kneeY) * 0.5), thighRx, Math.round((kneeY - hipY) * 0.65), cRim, cBase, cMid, cDeep);

    // Khớp gối thủy lực + đèn năng lượng
    px(ctx, kneeX - 3, kneeY - 1, 7, 3, colors.joint);
    px(ctx, kneeX - 1, kneeY, 3, 1, cPin);

    // Ống piston cẳng chân
    drawLineSegment(ctx, kneeX, kneeY + 1, ankleX, ankleY, isBaby ? 3 : 4, cMid);
    drawLineSegment(ctx, kneeX - 1, kneeY + 1, ankleX - 1, ankleY, 1, isFar ? colors.pistonShadow : colors.piston);

    // Bàn chân giáp 3 móng chạm phẳng y = groundY
    px(ctx, footX - 5, groundY - 3, 10, 2, cBase);
    px(ctx, footX - 5, groundY - 3, 2, 1, cRim);
    px(ctx, footX - 7, groundY - 1, 13, 2, cDeep);
    px(ctx, footX - 7, groundY, 2, 1, cSteel);
    px(ctx, footX - 3, groundY, 3, 1, cSteel);
    px(ctx, footX + 3, groundY, 2, 1, cMid);
  }

  // Vẽ pháo Laser Aether hạng nặng gắn vai/lưng (laserCannon)
  function drawAetherCannon(ctx, mountX, mountY, colors, isFar, isKO, isCharged, strikeAmt, isBaby) {
    const len = isBaby ? 12 : 20;
    const barrelH = isBaby ? 4 : 6;
    const baseC = isFar ? colors.farBase : colors.base;
    const steelC = isFar ? colors.farSteel : colors.steel;
    const deepC = isFar ? colors.farDeep : colors.deep;
    const neonC = isKO ? colors.deadMetal : (isFar ? colors.farNeon : (isCharged ? colors.neonCore : colors.neon));

    // Giá đỡ khớp xoay gắn vai
    px(ctx, mountX - 2, mountY + 2, 6, 4, colors.joint);
    // Thân pháo 2 ray thép vát
    px(ctx, mountX - len + 4, mountY - 2, len, barrelH, baseC);
    px(ctx, mountX - len + 2, mountY - 2, len + 2, 2, steelC);
    px(ctx, mountX - len + 2, mountY + barrelH - 3, len + 2, 2, deepC);
    // Khe tụ năng lượng Aether chạy dọc nòng pháo
    px(ctx, mountX - len + 3, mountY, len - 3, Math.max(1, barrelH - 4), neonC);
    // Vòng tụ điện trên thân pháo
    px(ctx, mountX - 4, mountY - 3, 2, barrelH + 2, colors.joint);
    px(ctx, mountX - 9, mountY - 3, 2, barrelH + 2, colors.joint);

    // Chớp laser đầu nòng pháo vai khi Strike
    if (strikeAmt > 0.25 && !isKO && !isFar) {
      const mx = mountX - len + 1;
      px(ctx, mx - 7, mountY - 2, 8, 5, colors.neon);
      px(ctx, mx - 10, mountY - 1, 11, 3, colors.neonCore);
    }
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: đầu Bạo Chúa & pháo hướng TRÁI (x nhỏ), đuôi hướng PHẢI (x lớn)
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = isKO ? 0 : Math.round(clamp(pose.glanceX || 0, -2, 2));
    const glanceY = isKO ? 0 : Math.round(clamp(pose.glanceY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const recoil = clamp(pose.recoil || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -4, 4));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -4, 4));
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 64 -> footGap = 0
    const bodyDrop = isKO ? 14 : (breathY + Math.round(anti * 1 + strike * 2));
    const bodyShiftX = Math.round(anti * 2 - strike * 3 + recoil * 1);

    const torsoCx = 50 + bodyShiftX;
    const torsoCy = (isBaby ? 40 : 36) + bodyDrop;
    const torsoRx = isBaby ? 15 : 21;
    const torsoRy = isBaby ? 10 : 12;

    // 1. PHÁO LASER VAI PHÍA XA (tối hơn 21%, lệch +5px, vẽ sau thân)
    drawAetherCannon(ctx, torsoCx - 2 + 5, torsoCy - torsoRy - 1, colors, true, isKO, isCharged, strike, isBaby);

    // 2. ĐÙI PISTON PHÍA XA & TAY 2 VUỐT PHÍA XA (tối hơn 21%, lệch +5px)
    const farFootY = isKO ? GROUND_Y : GROUND_Y - (legB < -1 ? 1 : 0);
    if (!isKO) {
      drawRexLeg(ctx, torsoCx + 6 + 5, torsoCy + 2, torsoCx + 4 + 5 + legB, farFootY, true, colors, isBaby);
      // Tay 2 vuốt T-Rex phía xa
      drawLineSegment(ctx, torsoCx - 11 + 5, torsoCy + 4, torsoCx - 17 + 5, torsoCy + 9, 3, colors.farBase);
      px(ctx, torsoCx - 19 + 5, torsoCy + 9, 2, 2, colors.farSteel);
    }

    // 3. HÀNG VÂY TẢN NHIỆT LƯNG PHÁT SÁNG AETHER
    const finCount = isBaby ? 3 : 5;
    for (let f = 0; f < finCount; f++) {
      const fx = torsoCx - 8 + f * (isBaby ? 7 : 6);
      const fy = torsoCy - torsoRy + 1 + (f >= 3 ? 2 : 0);
      const fh = (f === 1 || f === 2) ? (isBaby ? 5 : 8) : (isBaby ? 4 : 6);
      px(ctx, fx, fy - fh, 4, fh, colors.base);
      px(ctx, fx, fy - fh, 1, fh, colors.steel);
      if (!isKO) {
        px(ctx, fx + 2, fy - fh + 1, 2, Math.max(2, fh - 2), isCharged ? colors.neonCore : colors.neon);
      }
    }

    // 4. ĐUÔI CƠ KHÍ PHÂN ĐỐT NẶNG CÂN BẰNG
    const tailBaseX = torsoCx + torsoRx - 3;
    const tailBaseY = torsoCy;
    const tLen = isBaby ? 20 : 33;
    const segs = isBaby
      ? [{ t: 0, r: 6 }, { t: 0.4, r: 4.5 }, { t: 0.75, r: 3.5 }, { t: 1, r: 2.5 }]
      : [{ t: 0, r: 8.5 }, { t: 0.28, r: 7 }, { t: 0.56, r: 5 }, { t: 0.8, r: 3.5 }, { t: 1, r: 2.5 }];

    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const sx = Math.round(tailBaseX + tLen * sg.t);
      const sy = Math.round(tailBaseY + tailS0 * sg.t + (tailS1 - tailS0) * sg.t * sg.t + (isKO ? 5 * sg.t : 0));
      drawOrganicEllipse(ctx, sx, sy, sg.r + 1, sg.r, colors.rim, colors.base, colors.mid, colors.deep);
      if (i > 0) px(ctx, sx - sg.r, sy - Math.max(1, sg.r - 2), 1, Math.max(2, sg.r * 2 - 3), colors.joint);
      if (!isKO && i > 0 && i < segs.length - 1) {
        px(ctx, sx - 1, sy, 3, 1, colors.neon);
      }
    }

    // 5. THÂN GIÁP TITAN XANH NAVY 4 SẮC ĐỘ + LÒ PHẢN ỨNG NGỰC AETHER
    drawOrganicEllipse(ctx, torsoCx, torsoCy, torsoRx, torsoRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, torsoCx - 3, torsoCy + torsoRy - 3, Math.round(torsoRx * 0.68), 3, colors.belly, colors.belly, colors.bellyDark, colors.deep);

    // Đường ghép mảng giáp & lò phản ứng ngực Aether hình lục giác phát sáng
    px(ctx, torsoCx - 7, torsoCy - 7, 1, 13, colors.joint);
    px(ctx, torsoCx + 8, torsoCy - 7, 1, 13, colors.joint);
    px(ctx, torsoCx - 14, torsoCy - 2, 7, 6, colors.joint);
    if (!isKO) {
      px(ctx, torsoCx - 13, torsoCy - 1, 5, 4, isCharged ? colors.neonCore : colors.neon);
      px(ctx, torsoCx - 12, torsoCy, 3, 2, colors.neonCore);
    }

    // 6. CỔ GIÁP NẶNG & HỘP SỌ BẠO CHÚA CỠ ĐẠI (+15% ĐIỂM NHẤN)
    const headX = (isBaby ? 25 : 23) + bodyShiftX + glanceX;
    const headY = (isBaby ? 27 : 23) + bodyDrop + glanceY + (isKO ? 6 : 0);
    const jawOpen = isKO ? 1 : (isBaby ? (strike > 0.2 ? 3 : 1) : Math.round(anti * 2 + strike * 6));

    // Cổ lực lưỡng bọc giáp đốt
    drawLineSegment(ctx, torsoCx - torsoRx + 4, torsoCy - 3, headX + 8, headY + 3, isBaby ? 7 : 9, colors.base);
    drawLineSegment(ctx, torsoCx - torsoRx + 4, torsoCy - 6, headX + 8, headY, 2, colors.rim);

    // Hộp sọ trên đồ sộ vát giáp góc cạnh (0% hình hộp thô)
    const skullRx = isBaby ? 11 : 13;
    const skullRy = isBaby ? 7 : 7;
    drawOrganicEllipse(ctx, headX, headY - 1, skullRx, skullRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Sống mũi giáp thép + mào sừng thép phía trên mắt (Đực sắc cạnh & nhô cao hơn)
    px(ctx, headX - skullRx + 1, headY - skullRy + 1, skullRx + 4, 2, colors.steel);
    if (isMale && !isBaby) {
      px(ctx, headX + 2, headY - skullRy - 2, 4, 3, colors.steel);
      if (!isKO) px(ctx, headX + 3, headY - skullRy - 2, 2, 1, colors.neon);
    }
    // Cảm biến mũi xanh băng (#38ebff)
    if (!isKO) {
      px(ctx, headX - skullRx + 1, headY - 2, 3, 2, colors.sensorCyan);
    }

    // Khoang họng phát sáng lõi Laser Aether khi há hàm
    if (jawOpen >= 2 && !isKO) {
      px(ctx, headX - skullRx + 2, headY + 4, skullRx + 6, jawOpen + 2, colors.visorBg);
      px(ctx, headX - skullRx + 4, headY + 5, skullRx + 2, Math.max(1, jawOpen), isCharged ? colors.neonCore : colors.neon);
    }

    // Hàm dưới thủy lực dày + hàng răng nanh titan sắc nhọn
    const jawY = headY + 5 + jawOpen;
    drawOrganicEllipse(ctx, headX + 1, jawY + 1, Math.round(skullRx * 0.85), 3, colors.mid, colors.base, colors.mid, colors.deep);
    for (let t = 0; t < (isBaby ? 4 : 5); t++) {
      const tx = headX - skullRx + 2 + t * 4;
      px(ctx, tx, headY + 4, 2, 2, colors.teeth);
      px(ctx, tx + 1, jawY - 1, 2, 2, colors.teeth);
    }

    // Chớp tia Laser trắng-hồng ngay miệng hàm muzzleAnchor khi Strike
    if (strike > 0.25 && !isKO) {
      const mx = headX - skullRx - 2;
      px(ctx, mx - 5, headY + 1, 7, 7, colors.neon);
      px(ctx, mx - 8, headY + 2, 10, 5, colors.neonCore);
    }

    // Mắt / Kính Visor (Baby dễ thương 2 đốm sáng + má hồng vs Adult chiến thuật)
    if (isBaby) {
      px(ctx, headX - 3, headY - 4, 6, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 3, headY - 2, 6, 1, colors.neon);
        } else {
          px(ctx, headX - 2, headY - 3, 4, 3, colors.neon);
          px(ctx, headX - 2, headY - 3, 2, 2, '#ffffff');
          px(ctx, headX + 1, headY - 1, 1, 1, '#ffffff');
        }
        px(ctx, headX + 1, headY + 1, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 4, headY - 4, 8, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 3, headY - 3, 6, 1, colors.neonCore);
        } else {
          px(ctx, headX - 3, headY - 3, 6, 2, colors.neon);
          px(ctx, headX - 3, headY - 3, 2, 1, colors.neonCore);
          px(ctx, headX + 1, headY - 2, 1, 1, '#ffffff');
        }
      }
    }

    // 7. PHÁO LASER AETHER PHÍA GẦN, TAY 2 VUỐT GẦN & ĐÙI PISTON GẦN (chạm GROUND_Y = 64 -> footGap = 0)
    drawAetherCannon(ctx, torsoCx - 4, torsoCy - torsoRy, colors, false, isKO, isCharged, strike, isBaby);

    const nearFootY = isKO ? GROUND_Y : GROUND_Y - (legA > 1 ? 1 : 0);
    if (!isKO) {
      // Tay 2 vuốt T-Rex tí hon sắc nét
      drawLineSegment(ctx, torsoCx - 13, torsoCy + 4, torsoCx - 19, torsoCy + 9, 3, colors.base);
      px(ctx, torsoCx - 21, torsoCy + 9, 2, 1, colors.steel);
      px(ctx, torsoCx - 21, torsoCy + 11, 2, 1, colors.steel);
      // Chân sau piston hạng nặng
      drawRexLeg(ctx, torsoCx + 4, torsoCy + 2, torsoCx + 2 + legA, nearFootY, false, colors, isBaby);
    } else {
      drawOrganicEllipse(ctx, torsoCx + 2, GROUND_Y - 2, 11, 3, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - 7, GROUND_Y, 18, 1, colors.steelDark);
    }

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 54;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = isKO ? 0 : Math.round(clamp(pose.glanceX || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -3, 3));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -3, 3));

    const GROUND_Y = CELL_H - 2; // 64 -> footGap = 0
    const drop = isKO ? 10 : breathY;

    // 1. Cặp pháo Laser Aether nhô trên 2 vai
    const gunY = (isBaby ? 23 : 19) + drop;
    for (let side = -1; side <= 1; side += 2) {
      const gx = cx + side * (isBaby ? 13 : 16);
      px(ctx, gx - 3, gunY, 6, 8, colors.base);
      px(ctx, gx - 2, gunY + 1, 4, 6, colors.joint);
      if (!isKO) {
        px(ctx, gx - 1, gunY + 2, 2, 4, isCharged ? colors.neonCore : colors.neon);
        if (strike > 0.25) {
          px(ctx, gx - 2, gunY + 6, 4, 4, colors.neonCore);
        }
      }
    }

    // 2. Thân giáp mặt trước + Lò phản ứng ngực Aether
    const bodyY = (isBaby ? 38 : 36) + drop;
    const bodyRx = isBaby ? 14 : 17;
    const bodyRy = isBaby ? 11 : 13;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, cx, bodyY + 4, Math.round(bodyRx * 0.65), 6, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    // Lò phản ứng ngực Aether
    px(ctx, cx - 5, bodyY - 2, 10, 6, colors.joint);
    if (!isKO) {
      px(ctx, cx - 4, bodyY - 1, 8, 4, isCharged ? colors.neonCore : colors.neon);
      px(ctx, cx - 2, bodyY, 4, 2, colors.neonCore);
    }

    // 3. Đôi tay 2 vuốt T-Rex trước ngực
    for (let side = -1; side <= 1; side += 2) {
      px(ctx, cx + side * 12, bodyY + 2, 4, 5, colors.base);
      px(ctx, cx + side * 12, bodyY + 7, 2, 2, colors.steel);
    }

    // 4. Hai chân piston hạng nặng chạm phẳng GROUND_Y = 64 (footGap = 0)
    if (!isKO) {
      const lY = GROUND_Y - (legA < -1 ? 1 : 0);
      const rY = GROUND_Y - (legB < -1 ? 1 : 0);
      drawRexLeg(ctx, cx - 10, bodyY + 6, cx - 12, lY, false, colors, isBaby);
      drawRexLeg(ctx, cx + 10, bodyY + 6, cx + 12, rY, false, colors, isBaby);
    } else {
      px(ctx, cx - 16, GROUND_Y - 1, 32, 2, colors.steelDark);
    }

    // 5. Hộp sọ Bạo Chúa cỡ đại hướng thẳng phía trước (đè lên trước mũi yên)
    const headX = cx + glanceX;
    const headY = (isBaby ? 31 : 29) + drop;
    const headRx = isBaby ? 10 : 11;
    const headRy = isBaby ? 8 : 8;
    drawOrganicEllipse(ctx, headX, headY, headRx, headRy, colors.rim, colors.base, colors.mid, colors.deep);
    if (isMale && !isBaby) {
      px(ctx, headX - 8, headY - headRy - 2, 3, 3, colors.steel);
      px(ctx, headX + 5, headY - headRy - 2, 3, 3, colors.steel);
    }
    if (!isKO) {
      px(ctx, headX - 2, headY + 1, 4, 2, colors.sensorCyan);
    }

    // Mắt / Kính Visor
    if (isBaby) {
      px(ctx, headX - 8, headY - 3, 5, 5, colors.visorBg);
      px(ctx, headX + 3, headY - 3, 5, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 8, headY - 1, 5, 1, colors.neon);
          px(ctx, headX + 3, headY - 1, 5, 1, colors.neon);
        } else {
          px(ctx, headX - 7, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX - 5, headY, 1, 1, '#ffffff');
          px(ctx, headX + 4, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX + 6, headY, 1, 1, '#ffffff');
        }
        px(ctx, headX - 9, headY + 2, 3, 2, colors.cheekPink);
        px(ctx, headX + 6, headY + 2, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 9, headY - 3, 18, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 8, headY - 2, 16, 1, colors.neonCore);
        } else {
          px(ctx, headX - 8, headY - 3, 6, 2, colors.neon);
          px(ctx, headX + 2, headY - 3, 6, 2, colors.neon);
          px(ctx, headX - 8, headY - 3, 2, 1, colors.neonCore);
          px(ctx, headX + 2, headY - 3, 2, 1, colors.neonCore);
        }
      }
    }

    // Hàm răng nanh & chớp tia laser họng
    const jawOpen = isKO ? 0 : Math.round(anti * 2 + strike * 5);
    px(ctx, headX - 7, headY + 5, 14, 3 + jawOpen, colors.visorBg);
    if (!isKO && isCharged) {
      px(ctx, headX - 5, headY + 6, 10, 1 + jawOpen, colors.neonCore);
    }
    for (let t = -5; t <= 5; t += 3) {
      px(ctx, headX + t, headY + 5, 2, 2, colors.teeth);
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 54;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -3, 3));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -3, 3));
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 64 -> footGap = 0
    const drop = isKO ? 10 : breathY;

    // 1. Đỉnh hộp sọ Bạo Chúa hướng lên trên
    drawOrganicEllipse(ctx, cx, 15 + drop, isBaby ? 8 : 9, 5, colors.rim, colors.base, colors.mid, colors.deep);
    if (isMale && !isBaby) {
      px(ctx, cx - 7, 11 + drop, 3, 3, colors.steel);
      px(ctx, cx + 4, 11 + drop, 3, 3, colors.steel);
    }

    // 2. Cặp pháo Laser vai hướng lên phía trước
    for (let side = -1; side <= 1; side += 2) {
      const gx = cx + side * (isBaby ? 13 : 16);
      px(ctx, gx - 2, 16 + drop, 5, 10, colors.base);
      px(ctx, gx - 1, 14 + drop, 3, 4, colors.steel);
      if (!isKO && strike > 0.25) {
        px(ctx, gx - 1, 10 + drop, 3, 4, colors.neonCore);
      }
    }

    // 3. Thân giáp mặt lưng + khóa yên buồng lái giữa lưng (y=28, không đội lên đầu)
    const bodyY = (isBaby ? 35 : 33) + drop;
    const bodyRx = isBaby ? 14 : 17;
    const bodyRy = isBaby ? 11 : 13;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);

    // Rãnh khóa yên buồng lái giữa lưng
    px(ctx, cx - 4, 26 + drop, 8, 5, colors.joint);
    px(ctx, cx - 3, 27 + drop, 6, 3, isKO ? colors.deadMetal : colors.steel);

    // Hàng vây tản nhiệt dọc sống lưng dưới yên
    for (let i = 0; i < 3; i++) {
      px(ctx, cx - 2, 33 + i * 4 + drop, 4, 3, colors.base);
      if (!isKO) px(ctx, cx - 1, 33 + i * 4 + drop, 2, 2, isCharged ? colors.neonCore : colors.neon);
    }

    // 4. Hai chân piston hạng nặng chạm phẳng GROUND_Y = 64 (footGap = 0)
    if (!isKO) {
      const lY = GROUND_Y - (legA < -1 ? 1 : 0);
      const rY = GROUND_Y - (legB < -1 ? 1 : 0);
      drawRexLeg(ctx, cx - 10, bodyY + 5, cx - 12, lY, false, colors, isBaby);
      drawRexLeg(ctx, cx + 10, bodyY + 5, cx + 12, rY, false, colors, isBaby);
    } else {
      px(ctx, cx - 16, GROUND_Y - 1, 32, 2, colors.steelDark);
    }

    // 5. Đuôi cơ khí nặng vươn xuống giữa 2 chân
    const swingX = isKO ? 3 : Math.round(tailS0 * 1.3 + strike * 5 - anti * 4);
    const tipX = cx + swingX + Math.round(tailS1 * 0.8);
    drawOrganicEllipse(ctx, cx + Math.round(swingX * 0.3), bodyY + 10, 7, 6, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, tipX, Math.min(GROUND_Y - 5, bodyY + 18), 4.5, 6, colors.rim, colors.base, colors.mid, colors.deep);
    if (!isKO) {
      px(ctx, tipX - 1, Math.min(GROUND_Y - 8, bodyY + 15), 2, 6, colors.neon);
    }
  }

  function renderAetherRexPose(ctx, dir, pose, pal) {
    const colors = buildPalette(pal);
    const d = dir || 'right';
    if (d === 'down') {
      renderDown(ctx, pose, colors);
    } else if (d === 'up') {
      renderUp(ctx, pose, colors);
    } else {
      renderSide(ctx, d === 'right', pose, colors);
    }
  }

  // Blit kết quả LIVE_CELL lên ctx đích kèm viền pixel 1px & HitFlash (0% shadowBlur)
  function blitLiveWithOutline(ctx, tf, pal, fAlpha) {
    if (!LIVE_CELL || !LIVE_MASK || !LIVE_OUT || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const outlineColor = (pal && pal.outline) || '#090e17';

    LIVE_MASK_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';
    LIVE_MASK_CTX.drawImage(LIVE_CELL, 0, 0);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-in';
    LIVE_MASK_CTX.fillStyle = outlineColor;
    LIVE_MASK_CTX.fillRect(0, 0, CELL_W, CELL_H);
    LIVE_MASK_CTX.globalCompositeOperation = 'source-over';

    LIVE_OUT_CTX.clearRect(0, 0, CELL_W, CELL_H);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, -1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 1, 0);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, -1);
    LIVE_OUT_CTX.drawImage(LIVE_MASK, 0, 1);
    LIVE_OUT_CTX.drawImage(LIVE_CELL, 0, 0);

    if (fAlpha > 0.01) {
      LIVE_OUT_CTX.save();
      LIVE_OUT_CTX.globalCompositeOperation = 'source-atop';
      LIVE_OUT_CTX.globalAlpha = clamp(fAlpha, 0, 1);
      LIVE_OUT_CTX.fillStyle = '#ffffff';
      LIVE_OUT_CTX.fillRect(0, 0, CELL_W, CELL_H);
      LIVE_OUT_CTX.restore();
    }

    const dw = (tf && tf.displayW) || DISPLAY_W;
    const dh = (tf && tf.displayH) || DISPLAY_H;
    const dx = (tf && typeof tf.drawX === 'number') ? tf.drawX : -dw / 2;
    const dy = (tf && typeof tf.drawY === 'number') ? tf.drawY : (-dh + 12);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, dx, dy, dw, dh);
    ctx.restore();
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  // Chuẩn hóa 4 hướng: up yên giữa lưng (y=28), down đầu/hàm đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(54, 30),
    up:    toAnchor(54, 15),
    left:  toAnchor(23, 23),
    right: toAnchor(85, 23)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(54, 23),
    up:    toAnchor(54, 28),
    left:  toAnchor(48, 25),
    right: toAnchor(60, 25)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(54, 40),
    up:    toAnchor(54, 10),
    left:  toAnchor(6, 26),
    right: toAnchor(102, 26)
  };

  const AETHER_REX_MODEL = {
    id: 'aether_rex',
    name: 'Aether-Rex',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 54,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.42,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dirOrTf, frameNameOrPal, palArg, shadingArg, extraArg) {
      let dir = 'right';
      let frameName = 'idle_a';
      let pal = palArg;
      let extra = extraArg;

      if (dirOrTf && typeof dirOrTf === 'object') {
        const tf = dirOrTf;
        dir = tf.dir || tf.facing || 'right';
        frameName = tf.frame || tf.state || 'idle_a';
        pal = frameNameOrPal || palArg;
        extra = tf;
      } else {
        dir = dirOrTf || 'right';
        frameName = frameNameOrPal || 'idle_a';
      }

      const isSide = dir === 'left' || dir === 'right';
      const isScan = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: isScan,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        breathY: isScan ? 1 : ((isStepA || isStepB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isStepA ? (isSide ? -3 : -2) : (isStepB ? (isSide ? 3 : 2) : (isAtk && isSide ? -2 : 0)),
        legB: isStepA ? (isSide ? 3 : 2) : (isStepB ? (isSide ? -3 : -2) : (isAtk && isSide ? 2 : 0)),
        tailSeg0: isStepA ? -1 : (isStepB ? 1 : 0),
        tailSeg1: isStepA ? -2 : (isStepB ? 2 : 0),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'N'
      };
      renderAetherRexPose(ctx, dir, pose, pal);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || org.tailSegments || [];
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const dir = (tf && (tf.dir || tf.facing)) || 'right';
      const isSide = dir === 'left' || dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const t1 = tailSegs[1] || { dx: t0.dx, dy: t0.dy };

      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)),
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && (tf.isAttacking || tf.isAttack)),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        legA: isSide ? (l0.x * 1.6) : (l0.y * 1.4),
        legB: isSide ? (l1.x * 1.6) : (l1.y * 1.4),
        tailSeg0: isSide ? (t0.dy * 1.0) : (t0.dx * 1.0),
        tailSeg1: isSide ? (t1.dy * 1.1) : (t1.dx * 1.1),
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderAetherRexPose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[AETHER_REX_MODEL.id] = AETHER_REX_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);