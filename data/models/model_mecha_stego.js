/**
 * Đường dẫn lưu file: data/models/model_mecha_stego.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #41 (Hệ Cơ Khí — Pháo Đài Tụ Điện Mecha-Stego)
 * Loài: Mecha-Stego (id: 'mecha_stego') — Hệ Cạn | SizeTier 3 | Tier Mecha | Hack EMP | Tụ Điện Vây Lưng & Quất Đuôi Thagomizer Hồ Quang
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 100x60 -> 118x71px đúng tầm vóc Stegosaurus cơ khí hạng nặng (HP 860, ATK 52, Weight 680):
 *   thân giáp thép vồng cao ở hông đổ bóng 4 sắc độ thể tích xanh xám (#4e6378) viền thép sáng (#b8cee3),
 *   2 hàng vây lưng tụ điện lục giác so le phát sáng vàng năng lượng mặt trời (#ffe14a), 4 chân piston giáp nặng
 *   (chân sau cao & lực lưỡng hơn chân trước), đầu cơ khí thuôn thấp gắn kính visor quét quang học và đuôi phân đốt
 *   dài kết thúc bằng cụm 4 gai Thagomizer tích điện hồ quang; 0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): hàng vây xa, cặp chân piston xa & cặp gai đuôi xa tối hơn 21% (0.79x) lệch pha 5px
 *   tạo chiều sâu 2.5D; đáy bàn chân chạm chuẩn đáy khung (maxY = 58 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Quất Đuôi Thagomizer Hồ Quang 3 pha (Anticipation: trụ chân nạp tụ 2 hàng vây lưng & thu đuôi -> Strike:
 *   vung mạnh đuôi lóe tia hồ quang trắng-vàng sắc nét trên 4 gai Thagomizer -> Recoil), chuẩn hóa 4 hướng
 *   headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ Mini-Stego dễ thương (isBaby: thân tròn bầu, nụ vây tụ điện nhỏ, mắt visor to 2 đốm sáng, đèn má hồng),
 *   phân biệt đực/cái (M: vây tụ điện cao sắc cạnh hơn, F: vây bo thanh thoát), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO sập nguồn EMP.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 100;
  const CELL_H = 60;
  const DISPLAY_W = 118;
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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 78, g: 99, b: 120 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 78, g: 99, b: 120 };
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
    const base = p.base || p.body || '#4e6378';
    const rim = p.rimHighlight || p.light || mixColor(base, '#dbe9f7', 0.44);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.72);
    const deep = p.deep || scaleColor(base, 0.46);
    const steel = mixColor(base, '#eef5fc', 0.62);
    const steelDark = scaleColor(steel, 0.68);
    const belly = p.belly || mixColor(base, '#b2c7db', 0.34);
    const bellyDark = scaleColor(belly, 0.74);

    // Màu năng lượng mặt trời / nguyên tố (tụ điện vây lưng & hồ quang Thagomizer)
    const elemId = p.elemId || p.element || null;
    let energy = p.accent || '#ffe14a';
    let energyCore = '#fffbe0';
    let energyMid = '#e5a415';
    let energyDark = '#7d5608';

    if (elemId === 'fire') {
      energy = '#ff8b3d';
      energyCore = '#fff1d9';
      energyMid = '#d94f1a';
      energyDark = '#7a2508';
    } else if (elemId === 'ice') {
      energy = '#7ef6ff';
      energyCore = '#f0ffff';
      energyMid = '#28a7cc';
      energyDark = '#115873';
    } else if (elemId === 'electric' || elemId === 'lightning') {
      energy = '#fff459';
      energyCore = '#ffffff';
      energyMid = '#d4b800';
      energyDark = '#6b5c00';
    } else if (elemId === 'poison' || elemId === 'shadow') {
      energy = '#cf7aff';
      energyCore = '#f8eaff';
      energyMid = '#8738bf';
      energyDark = '#45156b';
    }

    // Bộ sắc độ phần xa tối hơn 21% (0.79x) cho chiều sâu 2.5D
    return {
      rim,
      base,
      mid,
      deep,
      steel,
      steelDark,
      belly,
      bellyDark,
      joint: '#25313e',
      jointLight: '#425569',
      piston: '#c9dae8',
      pistonShadow: '#7d93a8',
      farRim: scaleColor(rim, 0.79),
      farBase: scaleColor(base, 0.79),
      farMid: scaleColor(mid, 0.79),
      farDeep: scaleColor(deep, 0.79),
      farSteel: scaleColor(steel, 0.79),
      farEnergy: scaleColor(energy, 0.76),
      farEnergyMid: scaleColor(energyMid, 0.76),
      energy,
      energyCore,
      energyMid,
      energyDark,
      deadPlate: '#2d3947',
      deadCore: '#3d4c5c',
      visorBg: '#121a24',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#0c131c'
    };
  }

  // Vẽ khối oval/elip hữu cơ nhiều lớp 4 sắc độ (0% khối hộp chữ nhật thô)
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
      // Viền sáng phía trên lệch nhẹ
      if (ny >= -0.52 && ny < -0.15 && halfW >= 3) {
        px(ctx, cx - halfW + 1, y, Math.max(1, Math.round(halfW * 0.9)), 1, rimC);
      }
      // Bóng sâu cạnh dưới
      if (ny > 0.25 && ny <= 0.56 && halfW >= 3) {
        px(ctx, cx + Math.round(halfW * 0.2), y, Math.max(1, Math.round(halfW * 0.75)), 1, deepC);
      }
    }
  }

  // Vẽ vây lưng tụ điện hình lục giác / kim cương vát cạnh sắc nét
  function drawSolarPlate(ctx, cx, baseY, halfW, height, colors, isFar, isKO, isCharged, isMale) {
    const h = Math.max(4, Math.round(height + (isMale ? 1 : 0)));
    const hw = Math.max(2, Math.round(halfW));
    const frameC = isFar ? colors.farMid : colors.deep;
    const rimC = isFar ? colors.farSteel : colors.steel;
    const coreC = isKO ? colors.deadCore : (isFar ? colors.farEnergy : colors.energy);
    const midC = isKO ? colors.deadPlate : (isFar ? colors.farEnergyMid : colors.energyMid);
    const hotC = isKO ? colors.deadCore : (isFar ? colors.farEnergy : colors.energyCore);

    for (let i = 0; i < h; i++) {
      const t = i / Math.max(1, h - 1); // 0 = đáy, 1 = đỉnh
      // Dáng lục giác thuôn nhọn dần ở đỉnh, phình ở giữa (t ~ 0.42)
      let wFactor;
      if (t < 0.38) {
        wFactor = 0.62 + (t / 0.38) * 0.38;
      } else {
        wFactor = 1.0 - ((t - 0.38) / 0.62) * (isMale ? 0.88 : 0.78);
      }
      const rw = Math.max(1, Math.round(hw * wFactor));
      const y = baseY - i;

      // Khung thép bảo vệ ngoài
      px(ctx, cx - rw, y, rw * 2, 1, frameC);

      // Lõi tụ điện năng lượng mặt trời bên trong
      if (rw >= 2 && i >= 1 && i < h - 1) {
        const innerW = Math.max(1, rw - 1);
        const col = (i % 3 === 0 && !isCharged) ? midC : coreC;
        px(ctx, cx - innerW, y, innerW * 2, 1, col);
        // Lõi sáng trắng-vàng khi nạp điện / đỉnh tụ
        if ((isCharged || t > 0.45) && innerW >= 1 && !isKO) {
          px(ctx, cx - Math.max(0, innerW - 1), y, Math.max(1, innerW), 1, hotC);
        }
      }
      // Viền thép bắt sáng phía trước vây
      if (i > 1 && i < h - 1 && !isFar) {
        px(ctx, cx - rw, y, 1, 1, rimC);
      }
    }
    // Chỏm đỉnh bắt sáng
    if (!isKO) {
      px(ctx, cx, baseY - h + 1, 1, 1, isFar ? colors.farEnergy : colors.energyCore);
    }
  }

  // Vẽ gai đuôi Thagomizer xiên sắc nét có tia hồ quang
  function drawThagomizerSpike(ctx, x0, y0, dx, dy, colors, isFar, isKO, strikeAmt) {
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 4);
    const bladeC = isFar ? colors.farSteel : colors.steel;
    const edgeC = isKO ? colors.deadPlate : (isFar ? colors.farEnergy : colors.energy);
    const tipC = isKO ? colors.deadCore : (isFar ? colors.farEnergy : colors.energyCore);

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const sx = Math.round(x0 + dx * t);
      const sy = Math.round(y0 + dy * t);
      const thick = t < 0.45 ? 2 : 1;
      px(ctx, sx, sy, thick, thick, t > 0.72 ? tipC : bladeC);
      if (t > 0.25 && t < 0.9 && !isKO) {
        px(ctx, sx, sy - 1, 1, 1, edgeC);
      }
    }
    // Tia hồ quang trắng-vàng bùng sắc nét khi quất đuôi
    if (strikeAmt > 0.25 && !isKO && !isFar) {
      const ex = Math.round(x0 + dx);
      const ey = Math.round(y0 + dy);
      px(ctx, ex + (dx >= 0 ? 1 : -1), ey - 1, 2, 1, colors.energyCore);
      px(ctx, ex + (dx >= 0 ? 2 : -2), ey - 2, 1, 2, colors.energy);
      px(ctx, ex + (dx >= 0 ? 1 : -1), ey + 1, 2, 1, colors.energy);
    }
  }

  // Vẽ chân piston hạng nặng (trước/sau, gần/xa) đảm bảo bàn chân chạm sát groundY
  function drawPistonLeg(ctx, hipX, hipY, footX, groundY, isHind, isFar, colors, isBaby) {
    const legW = isBaby ? 5 : (isHind ? 8 : 7);
    const halfW = Math.floor(legW / 2);
    const cRim = isFar ? colors.farRim : colors.rim;
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cSteel = isFar ? colors.farSteel : colors.steel;
    const cPin = isFar ? colors.farEnergy : colors.energy;

    const totalH = Math.max(8, groundY - hipY);
    const kneeY = hipY + Math.round(totalH * (isHind ? 0.52 : 0.48));
    const kneeX = Math.round(hipX + (footX - hipX) * 0.45 + (isHind ? 1 : -1));

    // Đùi trên bọc giáp vát góc
    for (let y = hipY; y <= kneeY; y++) {
      const t = (y - hipY) / Math.max(1, kneeY - hipY);
      const cx = Math.round(hipX + (kneeX - hipX) * t);
      const w = Math.max(4, Math.round(legW * (1.05 - t * 0.18)));
      const lx = cx - Math.floor(w / 2);
      px(ctx, lx, y, w, 1, cBase);
      px(ctx, lx, y, 1, 1, cRim);
      px(ctx, lx + w - 2, y, 2, 1, cMid);
      if (t > 0.72) px(ctx, lx + 1, y, w - 2, 1, cDeep);
    }

    // Khớp gối thủy lực tròn + đèn chốt năng lượng
    px(ctx, kneeX - halfW, kneeY - 1, legW, 3, colors.joint);
    px(ctx, kneeX - 1, kneeY, 2, 1, cPin);

    // Ống piston cẳng chân dưới
    const ankleY = groundY - 3;
    for (let y = kneeY + 1; y <= ankleY; y++) {
      const t = (y - kneeY) / Math.max(1, ankleY - kneeY);
      const cx = Math.round(kneeX + (footX - kneeX) * t);
      const w = Math.max(4, legW - 1);
      const lx = cx - Math.floor(w / 2);
      px(ctx, lx, y, w, 1, cMid);
      px(ctx, lx, y, 2, 1, cBase);
      px(ctx, lx + 1, y, 1, 1, isFar ? colors.pistonShadow : colors.piston);
      px(ctx, lx + w - 1, y, 1, 1, cDeep);
    }

    // Bàn chân giáp 3 móng chạm phẳng sát đáy khung (y = groundY)
    const footW = legW + 2;
    const fx = footX - Math.floor(footW / 2);
    px(ctx, fx, groundY - 3, footW, 2, cBase);
    px(ctx, fx, groundY - 3, 2, 1, cRim);
    px(ctx, fx - 1, groundY - 1, footW + 1, 2, cDeep);
    // 3 móng thép phía trước chạm đúng hàng pixel groundY
    px(ctx, fx - 1, groundY, 2, 1, cSteel);
    px(ctx, fx + 2, groundY, 2, 1, cSteel);
    px(ctx, fx + footW - 2, groundY, 2, 1, cMid);
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: đầu ở bên TRÁI (x nhỏ), đuôi ở bên PHẢI (x lớn)
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const breathY = Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = Math.round(clamp(pose.glanceX || 0, -2, 2));
    const glanceY = Math.round(clamp(pose.glanceY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const recoil = clamp(pose.recoil || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;

    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -4, 4));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -4, 4));
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 58 -> footGap = 0
    const bodyDrop = isKO ? 10 : (breathY + Math.round(anti * 1));
    const bodyShiftX = Math.round(anti * 2 - strike * 2 + recoil * 1);

    // Tâm thân chính (lưng vồng cao ở hông, dốc thấp về vai)
    const torsoCx = (isBaby ? 49 : 48) + bodyShiftX;
    const torsoCy = (isBaby ? 38 : 34) + bodyDrop;
    const torsoRx = isBaby ? 16 : 21;
    const torsoRy = isBaby ? 9 : 11;

    // 1. HÀNG VÂY TỤ ĐIỆN PHÍA XA (tối hơn 21%, lệch +5px sang phải/sau, vẽ sau thân)
    const farPlates = isBaby
      ? [
          { x: 37, y: 31, w: 3, h: 6 },
          { x: 46, y: 28, w: 4, h: 9 },
          { x: 55, y: 29, w: 4, h: 8 },
          { x: 63, y: 33, w: 3, h: 5 }
        ]
      : [
          { x: 32, y: 28, w: 4, h: 9 },
          { x: 41, y: 24, w: 5, h: 13 },
          { x: 51, y: 22, w: 6, h: 15 },
          { x: 61, y: 24, w: 5, h: 13 },
          { x: 70, y: 29, w: 4, h: 8 }
        ];
    for (let i = 0; i < farPlates.length; i++) {
      const pl = farPlates[i];
      drawSolarPlate(
        ctx,
        pl.x + 4 + bodyShiftX,
        pl.y + bodyDrop + (i >= 3 ? Math.round(tailS0 * 0.4) : 0),
        pl.w,
        pl.h,
        colors,
        true,
        isKO,
        isCharged,
        isMale
      );
    }

    // 2. CẶP CHÂN PISTON PHÍA XA (tối hơn 21%, lệch +5px)
    const farFrontFootY = isKO ? GROUND_Y : GROUND_Y - (legB < 0 ? 1 : 0);
    const farHindFootY = isKO ? GROUND_Y : GROUND_Y - (legA < 0 ? 1 : 0);
    if (!isKO) {
      drawPistonLeg(ctx, torsoCx - (isBaby ? 8 : 11) + 5, torsoCy + 4, torsoCx - (isBaby ? 9 : 12) + 5 + legB, farFrontFootY, false, true, colors, isBaby);
      drawPistonLeg(ctx, torsoCx + (isBaby ? 7 : 10) + 5, torsoCy + 1, torsoCx + (isBaby ? 8 : 12) + 5 + legA, farHindFootY, true, true, colors, isBaby);
    } else {
      // Sập nguồn EMP: chân xa duỗi thấp sát đất
      px(ctx, torsoCx - 12, GROUND_Y - 3, 10, 4, colors.farMid);
      px(ctx, torsoCx + 8, GROUND_Y - 3, 12, 4, colors.farMid);
    }

    // 3. ĐUÔI PHÂN ĐỐT CƠ KHÍ + CỤM 4 GAI THAGOMIZER HỒ QUANG
    const tailBaseX = torsoCx + torsoRx - 3;
    const tailBaseY = torsoCy + 1;
    const whipY = isKO ? 6 : Math.round(-anti * 5 + strike * 4 + tailS0);
    const whipTipY = isKO ? 9 : Math.round(-anti * 9 - strike * 5 + tailS1 * 1.4);
    const tailLen = isBaby ? 18 : 26;

    const segs = isBaby
      ? [
          { t: 0.0, r: 6 }, { t: 0.35, r: 5 }, { t: 0.7, r: 4 }, { t: 1.0, r: 3 }
        ]
      : [
          { t: 0.0, r: 8 }, { t: 0.25, r: 7 }, { t: 0.5, r: 5.5 }, { t: 0.75, r: 4.5 }, { t: 1.0, r: 3 }
        ];

    let tipX = tailBaseX + tailLen;
    let tipY = tailBaseY + whipTipY;

    // Vẽ từng đốt đuôi vát giáp 4 sắc độ
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const sx = Math.round(tailBaseX + tailLen * s.t);
      const sy = Math.round(tailBaseY + whipY * s.t + (whipTipY - whipY) * s.t * s.t);
      const sr = Math.max(2, Math.round(s.r));
      drawOrganicEllipse(ctx, sx, sy, sr + 1, sr, colors.rim, colors.base, colors.mid, colors.deep);
      // Khớp nối cáp điện đen giữa các đốt
      if (i > 0) {
        px(ctx, sx - sr, sy - Math.max(1, sr - 2), 1, Math.max(2, sr * 2 - 3), colors.joint);
      }
      if (i === segs.length - 1) {
        tipX = sx;
        tipY = sy;
      }
    }

    // Gai Thagomizer phía xa (2 gai tối hơn 21%, lệch phía sau)
    const spikeLen = isBaby ? 5 : 9;
    drawThagomizerSpike(ctx, tipX - 5, tipY - 2, 4, -spikeLen + 1, colors, true, isKO, strike);
    drawThagomizerSpike(ctx, tipX - 1, tipY - 1, 6, -spikeLen + 3, colors, true, isKO, strike);

    // Gai Thagomizer phía gần (2 gai sắc lẹm tích điện hồ quang)
    drawThagomizerSpike(ctx, tipX - 7, tipY - 2, 3, -spikeLen - 1, colors, false, isKO, strike);
    drawThagomizerSpike(ctx, tipX - 2, tipY - 1, 6, -spikeLen + 1, colors, false, isKO, strike);

    // Vòng hồ quang năng lượng khi đang quất đuôi (Strike)
    if (strike > 0.35 && !isKO) {
      px(ctx, tipX - 10, tipY - spikeLen - 2, 6, 1, colors.energy);
      px(ctx, tipX - 5, tipY - spikeLen - 3, 8, 1, colors.energyCore);
      px(ctx, tipX + 3, tipY - spikeLen - 1, 4, 2, colors.energy);
      px(ctx, tipX + 6, tipY - 4, 2, 4, colors.energyCore);
    }

    // 4. THÂN GIÁP VỒNG CAO ĐỔ BÓNG 4 SẮC ĐỘ THỂ TÍCH
    // Lớp hông vồng cao đặc trưng của Stegosaurus
    drawOrganicEllipse(ctx, torsoCx + 4, torsoCy - 2, Math.round(torsoRx * 0.78), torsoRy + 1, colors.rim, colors.base, colors.mid, colors.deep);
    // Lớp ngực vai dốc thấp phía trước
    drawOrganicEllipse(ctx, torsoCx - 6, torsoCy + 1, Math.round(torsoRx * 0.68), torsoRy - 1, colors.rim, colors.base, colors.mid, colors.deep);
    // Giáp bụng titan sáng nhẹ
    drawOrganicEllipse(ctx, torsoCx - 1, torsoCy + torsoRy - 3, Math.round(torsoRx * 0.62), 3, colors.belly, colors.belly, colors.bellyDark, colors.deep);

    // Đường ghép mảng giáp thép & khe tản nhiệt sườn cơ khí
    px(ctx, torsoCx - 8, torsoCy - 4, 1, 8, colors.joint);
    px(ctx, torsoCx + 6, torsoCy - 6, 1, 10, colors.joint);
    px(ctx, torsoCx - 7, torsoCy - 4, 1, 6, colors.steel);
    px(ctx, torsoCx + 7, torsoCy - 5, 1, 8, colors.steel);

    // Lõi tụ điện sườn phát sáng vàng năng lượng
    const coreC = isKO ? colors.deadPlate : (isCharged ? colors.energyCore : colors.energy);
    px(ctx, torsoCx - 4, torsoCy - 1, 8, 4, colors.joint);
    px(ctx, torsoCx - 3, torsoCy, 6, 2, coreC);
    if (!isKO) {
      px(ctx, torsoCx - 2, torsoCy, 2, 1, colors.energyCore);
    }
    // 3 khe thông gió vai
    for (let v = 0; v < 3; v++) {
      px(ctx, torsoCx - 13 + v * 2, torsoCy - 1, 1, 3, colors.deep);
    }

    // 5. HÀNG VÂY TỤ ĐIỆN PHÍA GẦN (5 tấm lục giác sắc nét viền thép sáng, nhô cao trên sống lưng)
    const nearPlates = isBaby
      ? [
          { x: 35, y: 31, w: 3, h: 7 },
          { x: 44, y: 27, w: 4, h: 10 },
          { x: 54, y: 28, w: 4, h: 9 },
          { x: 63, y: 33, w: 3, h: 5 }
        ]
      : [
          { x: 30, y: 28, w: 4, h: 10 },
          { x: 39, y: 23, w: 5, h: 14 },
          { x: 49, y: 21, w: 6, h: 17 },
          { x: 59, y: 23, w: 5, h: 14 },
          { x: 68, y: 29, w: 4, h: 9 }
        ];
    for (let i = 0; i < nearPlates.length; i++) {
      const pl = nearPlates[i];
      drawSolarPlate(
        ctx,
        pl.x + bodyShiftX,
        pl.y + bodyDrop + (i >= 3 ? Math.round(tailS0 * 0.4) : 0),
        pl.w,
        pl.h,
        colors,
        false,
        isKO,
        isCharged,
        isMale
      );
    }

    // 6. CỔ CƠ KHÍ THẤP & ĐẦU THUÔN KÍNH VISOR
    const neckX = torsoCx - torsoRx + 2;
    const neckY = torsoCy + 2;
    const headX = (isBaby ? 24 : 18) + bodyShiftX + glanceX;
    const headY = (isBaby ? 38 : 37) + bodyDrop + glanceY + (isKO ? 5 : 0);

    // Cổ bọc cáp điện & vòng giáp đốt
    for (let s = 0; s < 4; s++) {
      const t = s / 3;
      const nx = Math.round(neckX + (headX + 5 - neckX) * t);
      const ny = Math.round(neckY + (headY - neckY) * t);
      drawOrganicEllipse(ctx, nx, ny, 4, isBaby ? 4 : 4.5, colors.rim, colors.base, colors.mid, colors.deep);
      if (s === 1 || s === 2) {
        px(ctx, nx, ny - 3, 1, 6, colors.joint);
      }
    }

    // Hộp sọ thuôn thấp đặc trưng Stegosaurus (hoặc tròn dễ thương khi isBaby)
    const headRx = isBaby ? 8 : 9;
    const headRy = isBaby ? 6 : 5;
    drawOrganicEllipse(ctx, headX, headY, headRx, headRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Mỏ thép thuôn nhọn phía trước
    px(ctx, headX - headRx - 2, headY, 4, 3, colors.steel);
    px(ctx, headX - headRx - 3, headY + 1, 2, 2, colors.mid);
    // Đường hàm dưới
    px(ctx, headX - headRx - 1, headY + 3, headRx + 2, 1, colors.deep);
    // Mào cảm biến trên đỉnh đầu
    px(ctx, headX - 2, headY - headRy, 5, 1, colors.steel);
    if (!isKO) {
      px(ctx, headX + 1, headY - headRy, 2, 1, colors.energy);
    }

    // Mắt / Kính Visor (phân biệt Baby dễ thương 2 đốm sáng + má hồng vs Adult chiến thuật)
    if (isBaby) {
      // Mắt tròn to long lanh + 2 đốm sáng trắng
      px(ctx, headX - 5, headY - 2, 5, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 5, headY, 5, 1, colors.energy);
        } else {
          px(ctx, headX - 4, headY - 1, 3, 3, colors.energy);
          px(ctx, headX - 4, headY - 1, 2, 2, '#ffffff');
          px(ctx, headX - 1, headY + 1, 1, 1, '#ffffff');
        }
        // Đèn má hồng dễ thương
        px(ctx, headX - 2, headY + 2, 3, 2, colors.cheekPink);
      }
    } else {
      // Kính Visor chiến thuật sắc lẹm có tia quét khi idle_b (isBlink)
      px(ctx, headX - 6, headY - 2, 7, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 5, headY - 1, 5, 1, colors.energyCore);
        } else {
          px(ctx, headX - 5, headY - 1, 5, 2, colors.energy);
          px(ctx, headX - 5, headY - 1, 2, 1, colors.energyCore);
          px(ctx, headX - 2, headY, 1, 1, '#ffffff');
        }
      }
    }

    // 7. CẶP CHÂN PISTON PHÍA GẦN (chạm phẳng GROUND_Y = 58 ở idle_a -> footGap = 0)
    const nearFrontFootY = isKO ? GROUND_Y : GROUND_Y - (legA > 1 ? 1 : 0);
    const nearHindFootY = isKO ? GROUND_Y : GROUND_Y - (legB > 1 ? 1 : 0);
    if (!isKO) {
      drawPistonLeg(ctx, torsoCx - (isBaby ? 9 : 12), torsoCy + 4, torsoCx - (isBaby ? 10 : 13) + legA, nearFrontFootY, false, false, colors, isBaby);
      drawPistonLeg(ctx, torsoCx + (isBaby ? 6 : 9), torsoCy + 1, torsoCx + (isBaby ? 7 : 11) + legB, nearHindFootY, true, false, colors, isBaby);
    } else {
      // Sập nguồn EMP đổ nghiêng sát đất
      drawOrganicEllipse(ctx, torsoCx - 11, GROUND_Y - 2, 6, 3, colors.rim, colors.base, colors.mid, colors.deep);
      drawOrganicEllipse(ctx, torsoCx + 11, GROUND_Y - 2, 7, 3, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - 16, GROUND_Y, 8, 1, colors.steelDark);
      px(ctx, torsoCx + 7, GROUND_Y, 9, 1, colors.steelDark);
    }

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 50;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const breathY = Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = Math.round(clamp(pose.glanceX || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -3, 3));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -3, 3));
    const tailS = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));

    const GROUND_Y = CELL_H - 2; // 58 -> footGap = 0
    const drop = isKO ? 8 : breathY;

    // 1. Đuôi Thagomizer ló nhẹ bên hông khi đang quất đuôi
    if (strike > 0.2 && !isKO) {
      const swingX = cx + 22 + tailS;
      const swingY = 30 + drop;
      drawOrganicEllipse(ctx, swingX, swingY, 5, 4, colors.rim, colors.base, colors.mid, colors.deep);
      drawThagomizerSpike(ctx, swingX + 3, swingY - 2, 8, -5, colors, false, isKO, strike);
      drawThagomizerSpike(ctx, swingX + 4, swingY + 1, 9, -2, colors, false, isKO, strike);
    }

    // 2. Hai hàng vây tụ điện lục giác xòe đối xứng phía trên lưng vồng
    const platePairs = isBaby
      ? [
          { dx: 8, y: 25, w: 3, h: 9, far: true },
          { dx: 5, y: 28, w: 4, h: 10, far: false }
        ]
      : [
          { dx: 12, y: 22, w: 4, h: 12, far: true },
          { dx: 7, y: 20, w: 5, h: 15, far: false },
          { dx: 15, y: 27, w: 4, h: 10, far: true }
        ];
    for (let i = 0; i < platePairs.length; i++) {
      const pp = platePairs[i];
      drawSolarPlate(ctx, cx - pp.dx, pp.y + drop, pp.w, pp.h, colors, pp.far, isKO, isCharged, isMale);
      drawSolarPlate(ctx, cx + pp.dx, pp.y + drop, pp.w, pp.h, colors, pp.far, isKO, isCharged, isMale);
    }

    // 3. Cặp chân sau phía xa (tối hơn 21%, đứng rộng ngoài thân)
    if (!isKO) {
      drawPistonLeg(ctx, cx - (isBaby ? 13 : 16), 34 + drop, cx - (isBaby ? 14 : 17), GROUND_Y - 1 + (legB > 0 ? 1 : 0), true, true, colors, isBaby);
      drawPistonLeg(ctx, cx + (isBaby ? 13 : 16), 34 + drop, cx + (isBaby ? 14 : 17), GROUND_Y - 1 + (legA > 0 ? 1 : 0), true, true, colors, isBaby);
    }

    // 4. Thân giáp vồng cao mặt trước
    const bodyRx = isBaby ? 14 : 17;
    const bodyRy = isBaby ? 11 : 13;
    const bodyY = (isBaby ? 36 : 33) + drop;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Giáp ức titan & lò phản ứng trung tâm
    drawOrganicEllipse(ctx, cx, bodyY + 5, Math.round(bodyRx * 0.65), 6, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    px(ctx, cx - 4, bodyY - 2, 8, 5, colors.joint);
    px(ctx, cx - 3, bodyY - 1, 6, 3, isKO ? colors.deadPlate : (isCharged ? colors.energyCore : colors.energy));

    // 5. Cặp chân trước phía gần (chạm sát đáy khung GROUND_Y = 58 -> footGap = 0)
    if (!isKO) {
      const leftY = GROUND_Y - (legA < -1 ? 1 : 0);
      const rightY = GROUND_Y - (legB < -1 ? 1 : 0);
      drawPistonLeg(ctx, cx - (isBaby ? 9 : 11), 40 + drop, cx - (isBaby ? 10 : 12), leftY, false, false, colors, isBaby);
      drawPistonLeg(ctx, cx + (isBaby ? 9 : 11), 40 + drop, cx + (isBaby ? 10 : 12), rightY, false, false, colors, isBaby);
    } else {
      drawOrganicEllipse(ctx, cx - 12, GROUND_Y - 2, 6, 3, colors.rim, colors.base, colors.mid, colors.deep);
      drawOrganicEllipse(ctx, cx + 12, GROUND_Y - 2, 6, 3, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, cx - 16, GROUND_Y, 10, 1, colors.steelDark);
      px(ctx, cx + 6, GROUND_Y, 10, 1, colors.steelDark);
    }

    // 6. Đầu cơ khí thấp đặt phía trước (đè lên trước mũi yên lưng)
    const headX = cx + glanceX;
    const headY = (isBaby ? 38 : 37) + drop + (isKO ? 4 : 0);
    const headRx = isBaby ? 8 : 7;
    const headRy = isBaby ? 6 : 6;
    drawOrganicEllipse(ctx, headX, headY, headRx, headRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Sống mũi & mỏ thép giữa mặt
    px(ctx, headX - 2, headY - headRy + 1, 4, 2, colors.steel);
    px(ctx, headX - 3, headY + 2, 6, 3, colors.steel);
    px(ctx, headX - 2, headY + 4, 4, 2, colors.mid);

    // Mắt / Kính Visor 2 bên mặt
    if (isBaby) {
      px(ctx, headX - 6, headY - 2, 4, 4, colors.visorBg);
      px(ctx, headX + 2, headY - 2, 4, 4, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 6, headY, 4, 1, colors.energy);
          px(ctx, headX + 2, headY, 4, 1, colors.energy);
        } else {
          px(ctx, headX - 5, headY - 1, 2, 2, '#ffffff');
          px(ctx, headX - 3, headY + 1, 1, 1, '#ffffff');
          px(ctx, headX + 3, headY - 1, 2, 2, '#ffffff');
          px(ctx, headX + 5, headY + 1, 1, 1, '#ffffff');
        }
        px(ctx, headX - 7, headY + 2, 2, 2, colors.cheekPink);
        px(ctx, headX + 5, headY + 2, 2, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 6, headY - 1, 12, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 5, headY, 10, 1, colors.energyCore);
        } else {
          px(ctx, headX - 5, headY - 1, 4, 2, colors.energy);
          px(ctx, headX + 1, headY - 1, 4, 2, colors.energy);
          px(ctx, headX - 5, headY - 1, 2, 1, colors.energyCore);
          px(ctx, headX + 1, headY - 1, 2, 1, colors.energyCore);
        }
      }
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 50;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const breathY = Math.round(clamp(pose.breathY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -3, 3));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -3, 3));
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 58 -> footGap = 0
    const drop = isKO ? 8 : breathY;

    // 1. Đỉnh đầu & cổ vươn nhẹ phía trên lưng (nhưng yên nằm giữa lưng y=26 không đội lên đầu)
    drawOrganicEllipse(ctx, cx, 15 + drop, isBaby ? 6 : 6, 4, colors.rim, colors.base, colors.mid, colors.deep);
    px(ctx, cx - 2, 12 + drop, 4, 2, colors.steel);

    // 2. Cặp chân trước phía xa (tối hơn 21%)
    if (!isKO) {
      drawPistonLeg(ctx, cx - (isBaby ? 13 : 16), 31 + drop, cx - (isBaby ? 14 : 17), GROUND_Y - 2 + (legB > 0 ? 1 : 0), false, true, colors, isBaby);
      drawPistonLeg(ctx, cx + (isBaby ? 13 : 16), 31 + drop, cx + (isBaby ? 14 : 17), GROUND_Y - 2 + (legA > 0 ? 1 : 0), false, true, colors, isBaby);
    }

    // 3. Thân giáp vồng cao mặt sau
    const bodyRx = isBaby ? 14 : 17;
    const bodyRy = isBaby ? 11 : 13;
    const bodyY = (isBaby ? 33 : 30) + drop;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);

    // 4. Hai hàng vây tụ điện lục giác chạy dọc 2 bên sống lưng (chừa rãnh giữa lưng cho yên cưỡi)
    const backPlates = isBaby
      ? [
          { dx: 7, y: 22, w: 3, h: 8, far: true },
          { dx: 9, y: 29, w: 4, h: 9, far: false }
        ]
      : [
          { dx: 8, y: 19, w: 4, h: 10, far: true },
          { dx: 11, y: 25, w: 5, h: 13, far: false },
          { dx: 9, y: 33, w: 4, h: 11, far: false }
        ];
    for (let i = 0; i < backPlates.length; i++) {
      const bp = backPlates[i];
      drawSolarPlate(ctx, cx - bp.dx, bp.y + drop, bp.w, bp.h, colors, bp.far, isKO, isCharged, isMale);
      drawSolarPlate(ctx, cx + bp.dx, bp.y + drop, bp.w, bp.h, colors, bp.far, isKO, isCharged, isMale);
    }

    // Rãnh khóa yên cơ khí giữa 2 hàng vây (ngay spineAnchor y=26)
    px(ctx, cx - 3, 24 + drop, 6, 5, colors.joint);
    px(ctx, cx - 2, 25 + drop, 4, 3, isKO ? colors.deadPlate : colors.steel);

    // 5. Cặp chân sau lực lưỡng phía gần (chạm sát đáy khung GROUND_Y = 58 -> footGap = 0)
    if (!isKO) {
      const leftY = GROUND_Y - (legA < -1 ? 1 : 0);
      const rightY = GROUND_Y - (legB < -1 ? 1 : 0);
      drawPistonLeg(ctx, cx - (isBaby ? 9 : 11), 37 + drop, cx - (isBaby ? 10 : 12), leftY, true, false, colors, isBaby);
      drawPistonLeg(ctx, cx + (isBaby ? 9 : 11), 37 + drop, cx + (isBaby ? 10 : 12), rightY, true, false, colors, isBaby);
    } else {
      drawOrganicEllipse(ctx, cx - 12, GROUND_Y - 2, 6, 3, colors.rim, colors.base, colors.mid, colors.deep);
      drawOrganicEllipse(ctx, cx + 12, GROUND_Y - 2, 6, 3, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, cx - 16, GROUND_Y, 10, 1, colors.steelDark);
      px(ctx, cx + 6, GROUND_Y, 10, 1, colors.steelDark);
    }

    // 6. Đuôi phân đốt & cụm 4 gai Thagomizer xòe 2 bên phía sau
    const swingX = isKO ? 4 : Math.round(tailS0 * 1.3 + strike * 10 - anti * 6);
    const tailTipX = cx + swingX + Math.round(tailS1 * 0.8);
    const tailTipY = Math.min(GROUND_Y - 4, (isBaby ? 49 : 51) + drop);

    const tSegs = [
      { x: cx + Math.round(swingX * 0.2), y: bodyY + 8, r: 6 },
      { x: cx + Math.round(swingX * 0.55), y: bodyY + 14, r: 5 },
      { x: tailTipX, y: tailTipY, r: 3.5 }
    ];
    for (let i = 0; i < tSegs.length; i++) {
      const ts = tSegs[i];
      drawOrganicEllipse(ctx, ts.x, ts.y, ts.r + 1, ts.r, colors.rim, colors.base, colors.mid, colors.deep);
    }

    // 4 gai Thagomizer xòe sang 2 bên sắc nét
    const sLen = isBaby ? 6 : 10;
    drawThagomizerSpike(ctx, tailTipX - 3, tailTipY - 2, -sLen, -3, colors, true, isKO, strike);
    drawThagomizerSpike(ctx, tailTipX + 3, tailTipY - 2, sLen, -3, colors, true, isKO, strike);
    drawThagomizerSpike(ctx, tailTipX - 2, tailTipY, -sLen - 1, 2, colors, false, isKO, strike);
    drawThagomizerSpike(ctx, tailTipX + 2, tailTipY, sLen + 1, 2, colors, false, isKO, strike);
  }

  function renderMechaStegoPose(ctx, dir, pose, pal) {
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
    const outlineColor = (pal && pal.outline) || '#0c131c';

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

  // Chuẩn hóa đầy đủ 4 hướng: up yên giữa 2 hàng vây lưng (y=26), down đầu/cổ đè trước mũi yên (y=37 vs 26)
  const HEAD_ANCHOR = {
    down:  toAnchor(50, 37),
    up:    toAnchor(50, 15),
    left:  toAnchor(18, 37),
    right: toAnchor(82, 37)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(50, 26),
    up:    toAnchor(50, 26),
    left:  toAnchor(48, 23),
    right: toAnchor(52, 23)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(50, 42),
    up:    toAnchor(50, 12),
    left:  toAnchor(8, 38),
    right: toAnchor(92, 38)
  };

  const MECHA_STEGO_MODEL = {
    id: 'mecha_stego',
    name: 'Mecha-Stego',
    habitat: 'land',
    weightClass: 'heavy',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 48,
    headOverlayRatio: 0.34,
    tailOverlayRatio: 0.44,

    headAnchor: HEAD_ANCHOR,
    spineAnchor: SPINE_ANCHOR,
    saddleAnchor: SPINE_ANCHOR,
    mouthAnchor: MOUTH_ANCHOR,
    muzzleAnchor: MOUTH_ANCHOR,

    drawFrame(ctx, dirOrTf, frameNameOrPal, palArg, shadingArg, extraArg) {
      // Hỗ trợ cả chữ ký engine (ctx, dir, frameName, pal, shading, extra) và (ctx, tf, pal)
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
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: frameName === 'idle_b',
        isAtk,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        breathY: frameName === 'idle_b' ? 1 : ((isWalkA || isWalkB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isWalkA ? (isSide ? -3 : -2) : (isWalkB ? (isSide ? 3 : 2) : (isAtk && isSide ? -2 : 0)),
        legB: isWalkA ? (isSide ? 3 : 2) : (isWalkB ? (isSide ? -3 : -2) : (isAtk && isSide ? 2 : 0)),
        tailSeg0: isWalkA ? -1 : (isWalkB ? 1 : 0),
        tailSeg1: isWalkA ? -2 : (isWalkB ? 2 : 0),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'N'
      };
      renderMechaStegoPose(ctx, dir, pose, pal);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || org.tailSegments || [];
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
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.2) : (t1.dx * 1.2),
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMechaStegoPose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[MECHA_STEGO_MODEL.id] = MECHA_STEGO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);