/**
 * Đường dẫn lưu file: data/models/model_boss_chronos_prime.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #49 (5 Siêu Boss Huyền Thoại — Trùm Tối Thượng Thần Lõi Chronos Prime)
 * Siêu Boss: Thần Lõi Chronos Prime (id: 'boss_chronos_prime') — Hệ Cạn | Trùm Tối Thượng Lv.100 | Mecha Laser & Lôi Điện (Lightning)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật Siêu Boss Tối Thượng 128x80 -> 204x128px đúng uy nghi vị Thần Cơ Khí Lv.100 (HP 26000, ATK 158, Scale 2.7):
 *   cánh tản nhiệt năng lượng Chronos xòe hình vầng hào quang 5 lá viền vàng kim (#f0c850) sau lưng, cặp Đại Pháo Railgun
 *   Laser gắn 2 vai phát sáng lôi điện (#00f7ff), hộp sọ Bạo Chúa Cơ Khí đội vương miện hoàng kim 3 nhánh, Lõi Thời Gian
 *   Chronos lục giác rực sáng giữa ngực & lưng, giáp titan xanh đêm (#263854) đổ bóng 4 sắc độ thể tích, cặp đùi piston
 *   Titan bọc giáp vàng kim và đuôi tụ điện chẻ đôi phát tia sét; 0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): cặp đùi xa, pháo vai xa, dải cánh hào quang xa & tay 2 vuốt xa tối hơn 21% (0.79x) lệch pha 5px
 *   tạo chiều sâu 2.5D; đáy bàn chân chạm chuẩn đáy khung (maxY = 78 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Song Pháo Railgun Laser & Hàm Lôi Điện 3 pha (Anticipation: gồng trụ tụ sáng Lõi Chronos & nạp điện nòng pháo ->
 *   Strike: chúi thân há ngoác hàm thủy lực đồng bộ cặp Đại Pháo vai lóe chớp sét trắng-xanh ngay muzzleAnchor -> Recoil),
 *   chuẩn hóa 4 hướng headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ dạng Mini-Chronos dễ thương (isBaby: vương miện vàng nhỏ, cánh hào quang mini, mắt visor to 2 đốm sáng,
 *   đèn má hồng), phân biệt đực/cái, biến thể nguyên tố, HitFlash & KO sập nguồn EMP đổ nghiêng.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 128;
  const CELL_H = 80;
  const DISPLAY_W = 204;
  const DISPLAY_H = 128;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 38, g: 56, b: 84 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 38, g: 56, b: 84 };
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
    const base = p.base || p.body || '#263854';
    const rim = p.rimHighlight || p.light || mixColor(base, '#b8d4f7', 0.46);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.70);
    const deep = p.deep || scaleColor(base, 0.42);
    const steel = mixColor(base, '#e8f4ff', 0.64);
    const belly = p.belly || mixColor(base, '#8caad1', 0.36);
    const bellyDark = scaleColor(belly, 0.72);

    const elemId = p.elemId || p.element || null;
    let bolt = p.accent || '#00f7ff';
    let boltCore = '#f2ffff';
    let boltMid = '#00a3d6';
    let boltDark = '#004c73';

    if (elemId === 'fire') {
      bolt = '#ff8533';
      boltCore = '#fff2d9';
      boltMid = '#d44615';
      boltDark = '#701d05';
    } else if (elemId === 'ice') {
      bolt = '#9cfaff';
      boltCore = '#f5ffff';
      boltMid = '#28add6';
      boltDark = '#115875';
    } else if (elemId === 'poison' || elemId === 'shadow') {
      bolt = '#cf7aff';
      boltCore = '#f8eaff';
      boltMid = '#8538bf';
      boltDark = '#44146b';
    }

    return {
      rim,
      base,
      mid,
      deep,
      steel,
      belly,
      bellyDark,
      gold: '#f0c850',
      goldHot: '#fff6c2',
      goldMid: '#b5871b',
      goldDeep: '#664907',
      farGold: scaleColor('#f0c850', 0.79),
      joint: '#101826',
      piston: '#cce0f7',
      pistonShadow: '#6d85a3',
      teeth: '#edf6ff',
      farRim: scaleColor(rim, 0.79),
      farBase: scaleColor(base, 0.79),
      farMid: scaleColor(mid, 0.79),
      farDeep: scaleColor(deep, 0.79),
      farSteel: scaleColor(steel, 0.79),
      farBolt: scaleColor(bolt, 0.77),
      bolt,
      boltCore,
      boltMid,
      boltDark,
      deadMetal: '#1d2736',
      visorBg: '#09111f',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#070b14'
    };
  }

  // Vẽ khối elip hữu cơ 4 sắc độ thể tích (0% khối hộp thô)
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

  function drawTapered(ctx, x0, y0, x1, y1, t0, t1, cMain, cTip) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const sx = Math.round(x0 + (x1 - x0) * u);
      const sy = Math.round(y0 + (y1 - y0) * u);
      const th = Math.max(1, Math.round(t0 + (t1 - t0) * u));
      px(ctx, sx, sy, th, th, u > 0.68 ? cTip : cMain);
    }
  }

  // Vẽ 1 lá cánh tản nhiệt hào quang Chronos viền vàng kim
  function drawChronosHaloFin(ctx, x0, y0, dx, dy, colors, isFar, isKO, isCharged) {
    const frameC = isFar ? colors.farGold : colors.gold;
    const beamC = isKO ? colors.deadMetal : (isFar ? colors.farBolt : (isCharged ? colors.boltCore : colors.bolt));
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 5);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const sx = Math.round(x0 + dx * t);
      const sy = Math.round(y0 + dy * t);
      const w = Math.max(1, Math.round(4 * (1 - t * 0.6)));
      px(ctx, sx, sy, w, w, frameC);
      if (!isKO && w >= 2) {
        px(ctx, sx + 1, sy, Math.max(1, w - 1), Math.max(1, w - 1), beamC);
      }
    }
  }

  // Vẽ Đại Pháo Railgun Laser gắn vai viền vàng kim
  function drawRailgunCannon(ctx, mountX, mountY, colors, isFar, isKO, isCharged, strikeAmt, isBaby) {
    const len = isBaby ? 13 : 23;
    const h = isBaby ? 5 : 7;
    const baseC = isFar ? colors.farBase : colors.base;
    const goldC = isFar ? colors.farGold : colors.gold;
    const deepC = isFar ? colors.farDeep : colors.deep;
    const boltC = isKO ? colors.deadMetal : (isFar ? colors.farBolt : (isCharged ? colors.boltCore : colors.bolt));

    px(ctx, mountX - 2, mountY + 2, 7, 5, colors.joint);
    // 2 thanh ray pháo bọc vàng kim
    px(ctx, mountX - len + 4, mountY - 2, len, h, baseC);
    px(ctx, mountX - len + 1, mountY - 2, len + 3, 2, goldC);
    px(ctx, mountX - len + 1, mountY + h - 3, len + 3, 2, deepC);
    // Lõi lôi điện chạy dọc nòng pháo
    px(ctx, mountX - len + 2, mountY, len - 2, Math.max(1, h - 4), boltC);
    px(ctx, mountX - 5, mountY - 3, 2, h + 2, goldC);
    px(ctx, mountX - 11, mountY - 3, 2, h + 2, goldC);

    if (strikeAmt > 0.25 && !isKO && !isFar) {
      const mx = mountX - len;
      px(ctx, mx - 9, mountY - 2, 10, 6, colors.bolt);
      px(ctx, mx - 13, mountY - 1, 14, 4, colors.boltCore);
    }
  }

  // Vẽ đùi piston Titan bọc giáp vàng kim chạm chuẩn groundY
  function drawTitanLeg(ctx, hipX, hipY, footX, groundY, isFar, colors, isKO, isBaby) {
    const cRim = isFar ? colors.farRim : colors.rim;
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cGold = isFar ? colors.farGold : colors.gold;
    const cBolt = isKO ? colors.deadMetal : (isFar ? colors.farBolt : colors.bolt);

    const thighRx = isBaby ? 6 : 9;
    const kneeX = Math.round(hipX - (isBaby ? 2 : 3) + (footX - hipX) * 0.45);
    const kneeY = hipY + Math.round((groundY - hipY) * 0.48);
    const ankleX = Math.round(footX + 2);
    const ankleY = groundY - 4;

    drawOrganicEllipse(ctx, Math.round((hipX + kneeX) * 0.5), Math.round((hipY + kneeY) * 0.5), thighRx, Math.round((kneeY - hipY) * 0.65), cRim, cBase, cMid, cDeep);
    // Viền giáp vàng kim trên đùi & khớp gối
    px(ctx, Math.round((hipX + kneeX) * 0.5) - thighRx + 1, Math.round((hipY + kneeY) * 0.5) - 2, thighRx * 2 - 2, 2, cGold);
    px(ctx, kneeX - 3, kneeY - 2, 7, 4, colors.joint);
    px(ctx, kneeX - 1, kneeY - 1, 3, 2, cBolt);

    // Ống piston cẳng chân
    drawTapered(ctx, kneeX, kneeY + 1, ankleX, ankleY, isBaby ? 4 : 5, isBaby ? 3 : 4, cMid, cDeep);
    drawTapered(ctx, kneeX - 1, kneeY + 1, ankleX - 1, ankleY, 1, 1, isFar ? colors.pistonShadow : colors.piston, colors.pistonShadow);

    // Bàn chân Titan 3 móng bọc vàng kim chạm phẳng y = groundY
    px(ctx, footX - 5, groundY - 3, 11, 2, cBase);
    px(ctx, footX - 5, groundY - 3, 4, 1, cGold);
    px(ctx, footX - 7, groundY - 1, 14, 2, cDeep);
    px(ctx, footX - 7, groundY, 3, 1, cGold);
    px(ctx, footX - 3, groundY, 3, 1, isFar ? colors.farSteel : colors.steel);
    px(ctx, footX + 2, groundY, 3, 1, cMid);
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: đầu Thần Lõi & song pháo hướng TRÁI (x nhỏ), đuôi tụ điện hướng PHẢI (x lớn)
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = isKO ? 0 : Math.round(clamp(pose.glanceX || 0, -2, 2));
    const glanceY = isKO ? 0 : Math.round(clamp(pose.glanceY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -4, 4));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -4, 4));
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 78 -> footGap = 0
    const bodyDrop = isKO ? 18 : (breathY + Math.round(anti * 1 + strike * 2));
    const bodyShiftX = Math.round(anti * 2 - strike * 3);

    const torsoCx = 58 + bodyShiftX;
    const torsoCy = (isBaby ? 49 : 44) + bodyDrop;
    const torsoRx = isBaby ? 18 : 25;
    const torsoRy = isBaby ? 12 : 15;

    // 1. DẢI CÁNH HÀO QUANG XA & ĐẠI PHÁO VAI XA (tối hơn 21%, lệch +5px)
    const haloScale = isBaby ? 0.62 : 1;
    drawChronosHaloFin(ctx, torsoCx + 4, torsoCy - torsoRy + 2, Math.round(14 * haloScale), Math.round(-18 * haloScale), colors, true, isKO, isCharged);
    drawChronosHaloFin(ctx, torsoCx + 10, torsoCy - torsoRy + 4, Math.round(20 * haloScale), Math.round(-12 * haloScale), colors, true, isKO, isCharged);
    drawRailgunCannon(ctx, torsoCx - 3 + 5, torsoCy - torsoRy - 2, colors, true, isKO, isCharged, strike, isBaby);

    // 2. ĐÙI TITAN XA & TAY 2 VUỐT NĂNG LƯỢNG XA (tối hơn 21%, lệch +5px)
    const farFootY = isKO ? GROUND_Y : GROUND_Y - (legB < -1 ? 2 : 0);
    if (!isKO) {
      drawTitanLeg(ctx, torsoCx + 8 + 5, torsoCy + 4, torsoCx + 6 + 5 + legB, farFootY, true, colors, isKO, isBaby);
      drawTapered(ctx, torsoCx - 13 + 5, torsoCy + 4, torsoCx - 20 + 5, torsoCy + 10, 3, 2, colors.farBase, colors.farGold);
    }

    // 3. ĐUÔI TỤ ĐIỆN LÔI ĐIỆN PHÂN ĐỐT CHẺ ĐÔI
    const tailBaseX = torsoCx + torsoRx - 4;
    const tailBaseY = torsoCy + 1;
    const tLen = isBaby ? 24 : 39;
    const segs = isBaby
      ? [{ t: 0, r: 7 }, { t: 0.35, r: 5 }, { t: 0.7, r: 4 }, { t: 1, r: 2.5 }]
      : [{ t: 0, r: 10 }, { t: 0.25, r: 8 }, { t: 0.52, r: 6 }, { t: 0.76, r: 4.5 }, { t: 1, r: 3 }];

    let tipX = tailBaseX + tLen;
    let tipY = tailBaseY + tailS1;
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const sx = Math.round(tailBaseX + tLen * sg.t);
      const sy = Math.round(tailBaseY + tailS0 * sg.t + (tailS1 - tailS0) * sg.t * sg.t + (isKO ? 5 * sg.t : 0));
      drawOrganicEllipse(ctx, sx, sy, sg.r + 1, sg.r, colors.rim, colors.base, colors.mid, colors.deep);
      if (i > 0) {
        px(ctx, sx - sg.r, sy - Math.max(1, sg.r - 2), 1, Math.max(2, sg.r * 2 - 3), colors.gold);
      }
      if (!isKO && i > 0 && i < segs.length - 1) {
        px(ctx, sx - 1, sy, 3, 1, colors.bolt);
      }
      if (i === segs.length - 1) { tipX = sx; tipY = sy; }
    }

    // Chạc tụ điện chẻ đôi cuối đuôi + tia sét lôi điện
    drawTapered(ctx, tipX, tipY - 1, tipX + 7, tipY - 5, 2, 1, colors.gold, colors.goldHot);
    drawTapered(ctx, tipX, tipY + 1, tipX + 7, tipY + 5, 2, 1, colors.gold, colors.goldHot);
    if (!isKO) {
      px(ctx, tipX + 3, tipY - 2, 5, 4, colors.bolt);
      px(ctx, tipX + 4, tipY - 1, 4, 2, colors.boltCore);
    }

    // 4. THÂN GIÁP TITAN XANH ĐÊM 4 SẮC ĐỘ + VIỀN VÀNG KIM + LÕI THỜI GIAN CHRONOS
    drawOrganicEllipse(ctx, torsoCx, torsoCy, torsoRx, torsoRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, torsoCx - 3, torsoCy + torsoRy - 3, Math.round(torsoRx * 0.7), 4, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    // Dải giáp vàng kim vắt ngang sườn
    px(ctx, torsoCx - 9, torsoCy - 8, 2, 15, colors.gold);
    px(ctx, torsoCx + 8, torsoCy - 8, 2, 15, colors.gold);

    // Lõi Thời Gian Chronos lục giác rực sáng giữa ngực
    const coreC = isKO ? colors.deadMetal : (isCharged ? colors.boltCore : colors.bolt);
    px(ctx, torsoCx - 16, torsoCy - 4, 9, 9, colors.gold);
    px(ctx, torsoCx - 15, torsoCy - 3, 7, 7, colors.joint);
    px(ctx, torsoCx - 14, torsoCy - 2, 5, 5, coreC);
    if (!isKO) px(ctx, torsoCx - 13, torsoCy - 1, 3, 3, colors.boltCore);

    // 5. DẢI CÁNH HÀO QUANG CHRONOS PHÍA GẦN (xòe 3 lá hoàng kim rực lôi điện)
    drawChronosHaloFin(ctx, torsoCx - 2, torsoCy - torsoRy + 2, Math.round(9 * haloScale), Math.round(-21 * haloScale), colors, false, isKO, isCharged);
    drawChronosHaloFin(ctx, torsoCx + 4, torsoCy - torsoRy + 3, Math.round(18 * haloScale), Math.round(-16 * haloScale), colors, false, isKO, isCharged);
    drawChronosHaloFin(ctx, torsoCx + 10, torsoCy - torsoRy + 5, Math.round(23 * haloScale), Math.round(-9 * haloScale), colors, false, isKO, isCharged);

    // 6. CỔ TITAN & HỘP SỌ THẦN LÕI ĐỘI VƯƠNG MIỆN HOÀNG KIM 3 NHÁNH
    const headX = (isBaby ? 29 : 27) + bodyShiftX + glanceX;
    const headY = (isBaby ? 32 : 26) + bodyDrop + glanceY + (isKO ? 9 : 0);
    const jawOpen = isKO ? 1 : (isBaby ? (strike > 0.2 ? 3 : 1) : Math.round(anti * 2 + strike * 7));

    // Cổ bọc giáp đốt vàng kim
    drawTapered(ctx, torsoCx - torsoRx + 5, torsoCy - 4, headX + 9, headY + 3, isBaby ? 8 : 11, isBaby ? 7 : 9, colors.base, colors.mid);
    px(ctx, Math.round((torsoCx - torsoRx + headX + 12) * 0.5), headY + 2, 2, 7, colors.gold);

    // Vương miện hoàng kim 3 nhánh uy nghi trên đỉnh sọ
    const cH = isBaby ? 6 : (isMale ? 13 : 10);
    drawTapered(ctx, headX + 3, headY - 7, headX + 6, headY - 7 - cH, 3, 1, colors.gold, colors.goldHot);
    drawTapered(ctx, headX - 2, headY - 7, headX - 3, headY - 7 - Math.round(cH * 0.7), 2, 1, colors.gold, colors.goldHot);
    drawTapered(ctx, headX + 8, headY - 6, headX + 13, headY - 6 - Math.round(cH * 0.7), 2, 1, colors.gold, colors.goldHot);

    // Hộp sọ Bạo Chúa Cơ Khí đồ sộ
    const skRx = isBaby ? 11 : 14;
    const skRy = isBaby ? 7 : 8;
    drawOrganicEllipse(ctx, headX, headY - 1, skRx, skRy, colors.rim, colors.base, colors.mid, colors.deep);
    px(ctx, headX - skRx + 1, headY - skRy + 1, skRx + 5, 2, colors.gold);

    // Khoang họng tụ điện khi há hàm
    if (jawOpen >= 2 && !isKO) {
      px(ctx, headX - skRx + 2, headY + 4, skRx + 7, jawOpen + 2, colors.visorBg);
      px(ctx, headX - skRx + 4, headY + 5, skRx + 3, Math.max(1, jawOpen), isCharged ? colors.boltCore : colors.bolt);
    }

    // Hàm dưới & răng nanh titan
    const jawY = headY + 5 + jawOpen;
    drawOrganicEllipse(ctx, headX + 1, jawY + 1, Math.round(skRx * 0.85), 3, colors.mid, colors.base, colors.mid, colors.deep);
    for (let t = 0; t < (isBaby ? 4 : 5); t++) {
      const tx = headX - skRx + 2 + t * 4;
      px(ctx, tx, headY + 4, 2, 2, colors.teeth);
      px(ctx, tx + 1, jawY - 1, 2, 2, colors.teeth);
    }

    // Chớp sét Laser trắng-xanh cực nét ngay miệng muzzleAnchor khi Strike
    if (strike > 0.25 && !isKO) {
      const mx = headX - skRx - 2;
      px(ctx, mx - 12, headY, 14, 9, colors.boltMid);
      px(ctx, mx - 15, headY + 1, 17, 7, colors.bolt);
      px(ctx, mx - 18, headY + 3, 20, 3, colors.boltCore);
    }

    // Kính Visor lôi điện (Baby dễ thương 2 đốm sáng + má hồng vs Adult sắc lạnh)
    if (isBaby) {
      px(ctx, headX - 3, headY - 4, 6, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 3, headY - 2, 6, 1, colors.bolt);
        } else {
          px(ctx, headX - 2, headY - 3, 4, 3, colors.bolt);
          px(ctx, headX - 2, headY - 3, 2, 2, '#ffffff');
          px(ctx, headX + 1, headY - 1, 1, 1, '#ffffff');
        }
        px(ctx, headX + 1, headY + 1, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 5, headY - 4, 9, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 4, headY - 3, 7, 1, colors.boltCore);
        } else {
          px(ctx, headX - 4, headY - 3, 7, 2, colors.bolt);
          px(ctx, headX - 4, headY - 3, 2, 1, '#ffffff');
        }
      }
    }

    // 7. ĐẠI PHÁO RAILGUN VAI GẦN, TAY 2 VUỐT NĂNG LƯỢNG GẦN & ĐÙI TITAN GẦN (chạm GROUND_Y = 78)
    drawRailgunCannon(ctx, torsoCx - 5, torsoCy - torsoRy, colors, false, isKO, isCharged, strike, isBaby);

    const nearFootY = isKO ? GROUND_Y : GROUND_Y - (legA > 1 ? 2 : 0);
    if (!isKO) {
      drawTapered(ctx, torsoCx - 15, torsoCy + 4, torsoCx - 22, torsoCy + 10, 4, 2, colors.base, colors.gold);
      px(ctx, torsoCx - 25, torsoCy + 10, 3, 1, colors.bolt);
      px(ctx, torsoCx - 25, torsoCy + 12, 3, 1, colors.bolt);
      drawTitanLeg(ctx, torsoCx + 6, torsoCy + 4, torsoCx + 4 + legA, nearFootY, false, colors, isKO, isBaby);
    } else {
      drawOrganicEllipse(ctx, torsoCx + 3, GROUND_Y - 2, 13, 3, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - 9, GROUND_Y, 22, 1, colors.deadMetal);
    }

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 64;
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

    const GROUND_Y = CELL_H - 2; // 78 -> footGap = 0
    const drop = isKO ? 14 : breathY;

    // 1. Cánh tản nhiệt hào quang Chronos xòe đối xứng uy nghi sau 2 vai
    const hSc = isBaby ? 0.65 : 1;
    for (let side = -1; side <= 1; side += 2) {
      drawChronosHaloFin(ctx, cx + side * 12, 30 + drop, side * Math.round(28 * hSc), Math.round(-20 * hSc), colors, false, isKO, isCharged);
      drawChronosHaloFin(ctx, cx + side * 15, 36 + drop, side * Math.round(32 * hSc), Math.round(-10 * hSc), colors, true, isKO, isCharged);
    }

    // 2. Cặp Đại Pháo Railgun Laser gắn 2 vai
    const gunY = (isBaby ? 26 : 21) + drop;
    for (let side = -1; side <= 1; side += 2) {
      const gx = cx + side * (isBaby ? 15 : 19);
      px(ctx, gx - 3, gunY, 7, 10, colors.base);
      px(ctx, gx - 3, gunY, 7, 2, colors.gold);
      px(ctx, gx - 2, gunY + 2, 5, 6, colors.joint);
      if (!isKO) {
        px(ctx, gx - 1, gunY + 3, 3, 4, isCharged ? colors.boltCore : colors.bolt);
        if (strike > 0.25) px(ctx, gx - 2, gunY + 8, 5, 5, colors.boltCore);
      }
    }

    // 3. Thân Titan mặt trước + Lõi Thời Gian Chronos lục giác viền vàng kim
    const bodyY = (isBaby ? 47 : 44) + drop;
    const bodyRx = isBaby ? 16 : 20;
    const bodyRy = isBaby ? 13 : 16;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, cx, bodyY + 5, Math.round(bodyRx * 0.65), 8, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    // Lõi Chronos ngực
    px(ctx, cx - 6, bodyY - 4, 12, 9, colors.gold);
    px(ctx, cx - 5, bodyY - 3, 10, 7, colors.joint);
    if (!isKO) {
      px(ctx, cx - 4, bodyY - 2, 8, 5, isCharged ? colors.boltCore : colors.bolt);
      px(ctx, cx - 2, bodyY - 1, 4, 3, colors.boltCore);
    }

    // 4. Hai chân piston Titan chạm phẳng GROUND_Y = 78 (footGap = 0)
    if (!isKO) {
      drawTitanLeg(ctx, cx - 12, bodyY + 8, cx - 14, GROUND_Y - (legA < -1 ? 2 : 0), false, colors, isKO, isBaby);
      drawTitanLeg(ctx, cx + 12, bodyY + 8, cx + 14, GROUND_Y - (legB < -1 ? 2 : 0), false, colors, isKO, isBaby);
    } else {
      px(ctx, cx - 22, GROUND_Y - 2, 44, 3, colors.deadMetal);
    }

    // 5. Hộp sọ Thần Lõi đội vương miện hoàng kim 3 nhánh hướng thẳng phía trước
    const headX = cx + glanceX;
    const headY = (isBaby ? 35 : 32) + drop;
    const cH = isBaby ? 7 : (isMale ? 14 : 11);
    px(ctx, headX - 2, headY - 8 - cH, 4, cH, colors.gold);
    px(ctx, headX - 1, headY - 8 - cH, 2, cH - 2, colors.goldHot);
    drawTapered(ctx, headX - 6, headY - 7, headX - 10, headY - 7 - Math.round(cH * 0.75), 3, 1, colors.gold, colors.goldHot);
    drawTapered(ctx, headX + 6, headY - 7, headX + 10, headY - 7 - Math.round(cH * 0.75), 3, 1, colors.gold, colors.goldHot);

    drawOrganicEllipse(ctx, headX, headY, isBaby ? 11 : 13, isBaby ? 8 : 9, colors.rim, colors.base, colors.mid, colors.deep);

    // Mắt / Visor
    if (isBaby) {
      px(ctx, headX - 8, headY - 3, 5, 5, colors.visorBg);
      px(ctx, headX + 3, headY - 3, 5, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 8, headY - 1, 5, 1, colors.bolt);
          px(ctx, headX + 3, headY - 1, 5, 1, colors.bolt);
        } else {
          px(ctx, headX - 7, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX - 5, headY, 1, 1, '#ffffff');
          px(ctx, headX + 4, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX + 6, headY, 1, 1, '#ffffff');
        }
        px(ctx, headX - 10, headY + 2, 3, 2, colors.cheekPink);
        px(ctx, headX + 7, headY + 2, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 10, headY - 3, 20, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 9, headY - 2, 18, 1, colors.boltCore);
        } else {
          px(ctx, headX - 9, headY - 3, 7, 2, colors.bolt);
          px(ctx, headX + 2, headY - 3, 7, 2, colors.bolt);
          px(ctx, headX - 9, headY - 3, 2, 1, '#ffffff');
          px(ctx, headX + 2, headY - 3, 2, 1, '#ffffff');
        }
      }
    }

    // Hàm thủy lực & chớp sét Laser
    const jawOpen = isKO ? 0 : Math.round(anti * 2 + strike * 6);
    px(ctx, headX - 8, headY + 5, 16, 4 + jawOpen, colors.visorBg);
    if (!isKO && strike > 0.25) {
      px(ctx, headX - 6, headY + 6, 12, 10, colors.bolt);
      px(ctx, headX - 3, headY + 7, 6, 10, colors.boltCore);
    }
    for (let t = -6; t <= 6; t += 3) {
      px(ctx, headX + t, headY + 5, 2, 2, colors.teeth);
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 64;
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

    const GROUND_Y = CELL_H - 2; // 78 -> footGap = 0
    const drop = isKO ? 14 : breathY;

    // 1. Đỉnh đầu & vương miện hoàng kim 3 nhánh
    const headY = 20 + drop;
    const cH = isBaby ? 6 : (isMale ? 12 : 9);
    px(ctx, cx - 2, headY - 5 - cH, 4, cH, colors.gold);
    drawOrganicEllipse(ctx, cx, headY, isBaby ? 9 : 11, 6, colors.rim, colors.base, colors.mid, colors.deep);

    // 2. Cánh tản nhiệt hào quang Chronos xòe đối xứng 2 bên lưng
    const hSc = isBaby ? 0.65 : 1;
    for (let side = -1; side <= 1; side += 2) {
      drawChronosHaloFin(ctx, cx + side * 12, 32 + drop, side * Math.round(28 * hSc), Math.round(-18 * hSc), colors, false, isKO, isCharged);
      drawChronosHaloFin(ctx, cx + side * 15, 38 + drop, side * Math.round(32 * hSc), Math.round(-8 * hSc), colors, true, isKO, isCharged);
    }

    // 3. Thân Titan mặt lưng + Lõi Thời Gian lưng (tại vị trí yên y=34)
    const bodyY = (isBaby ? 43 : 41) + drop;
    const bodyRx = isBaby ? 16 : 20;
    const bodyRy = isBaby ? 13 : 16;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);

    // Lõi Thời Gian Chronos trên lưng
    px(ctx, cx - 5, 32 + drop, 10, 8, colors.gold);
    px(ctx, cx - 4, 33 + drop, 8, 6, colors.joint);
    if (!isKO) {
      px(ctx, cx - 3, 34 + drop, 6, 4, isCharged ? colors.boltCore : colors.bolt);
    }

    // 4. Hai chân piston Titan chạm phẳng GROUND_Y = 78 (footGap = 0)
    if (!isKO) {
      drawTitanLeg(ctx, cx - 12, bodyY + 7, cx - 14, GROUND_Y - (legA < -1 ? 2 : 0), false, colors, isKO, isBaby);
      drawTitanLeg(ctx, cx + 12, bodyY + 7, cx + 14, GROUND_Y - (legB < -1 ? 2 : 0), false, colors, isKO, isBaby);
    } else {
      px(ctx, cx - 22, GROUND_Y - 2, 44, 3, colors.deadMetal);
    }

    // 5. Đuôi tụ điện vươn xuống giữa 2 chân
    const swingX = isKO ? 3 : Math.round(tailS0 * 1.4 + strike * 5 - anti * 4);
    const tipX = cx + swingX + Math.round(tailS1 * 0.8);
    drawOrganicEllipse(ctx, cx + Math.round(swingX * 0.3), bodyY + 12, 7, 6, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, tipX, Math.min(GROUND_Y - 8, bodyY + 21), 5, 6, colors.rim, colors.base, colors.mid, colors.deep);
    px(ctx, tipX - 4, Math.min(GROUND_Y - 3, bodyY + 25), 3, 4, colors.gold);
    px(ctx, tipX + 1, Math.min(GROUND_Y - 3, bodyY + 25), 3, 4, colors.gold);
    if (!isKO) px(ctx, tipX - 1, Math.min(GROUND_Y - 4, bodyY + 24), 2, 5, colors.boltCore);
  }

  function renderBossChronosPrimePose(ctx, dir, pose, pal) {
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
  function blitLiveWithOutline(ctx, tf, pal, fAlpha, opts) {
    if (!LIVE_CELL || !LIVE_MASK || !LIVE_OUT || !LIVE_MASK_CTX || !LIVE_OUT_CTX) return;
    const outlineColor = (pal && pal.outline) || '#070b14';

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

    const o = opts || {};
    const dw = (o.drawW || (tf && tf.displayW) || DISPLAY_W) * ((tf && tf.scaleX) || 1);
    const dh = (o.drawH || (tf && tf.displayH) || DISPLAY_H) * ((tf && tf.scaleY) || 1);
    const dx = (tf && typeof tf.drawX === 'number') ? tf.drawX : -dw / 2;
    const dy = (tf && typeof tf.drawY === 'number') ? tf.drawY : (-dh + 12);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (o.isCorpse || (tf && tf.isCorpse)) ctx.globalAlpha = 0.72;
    ctx.drawImage(LIVE_OUT, 0, 0, CELL_W, CELL_H, dx, dy, dw, dh);
    ctx.restore();
  }

  function toAnchor(pxX, pxY) {
    return {
      x: Math.round((((pxX / CELL_W) - 0.5) * DISPLAY_W) * 10) / 10,
      y: Math.round((((pxY / CELL_H) - 1.0) * DISPLAY_H + 12) * 10) / 10
    };
  }

  // Chuẩn hóa 4 hướng: up yên giữa lưng (y=34), down đầu/hàm đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(64, 32),
    up:    toAnchor(64, 20),
    left:  toAnchor(27, 26),
    right: toAnchor(101, 26)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(64, 25),
    up:    toAnchor(64, 34),
    left:  toAnchor(58, 30),
    right: toAnchor(70, 30)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(64, 46),
    up:    toAnchor(64, 10),
    left:  toAnchor(7, 30),
    right: toAnchor(121, 30)
  };

  const BOSS_CHRONOS_PRIME_MODEL = {
    id: 'boss_chronos_prime',
    name: 'Thần Lõi Chronos Prime',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 76,
    headOverlayRatio: 0.44,
    tailOverlayRatio: 0.44,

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

      const isScan = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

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
        legA: isStepA ? (isSide ? -4 : -3) : (isStepB ? (isSide ? 4 : 3) : (isAtk && isSide ? -2 : 0)),
        legB: isStepA ? (isSide ? 4 : 3) : (isStepB ? (isSide ? -4 : -3) : (isAtk && isSide ? 2 : 0)),
        tailSeg0: isStepA ? -1 : (isStepB ? 1 : 0),
        tailSeg1: isStepA ? -2 : (isStepB ? 2 : 0),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'M'
      };
      renderBossChronosPrimePose(ctx, dir, pose, pal);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaOrOpts) {
      if (!LIVE_CELL_CTX) return false;
      const opts = (fAlphaOrOpts && typeof fAlphaOrOpts === 'object') ? fAlphaOrOpts : null;
      const fAlpha = (typeof fAlphaOrOpts === 'number')
        ? fAlphaOrOpts
        : (opts && typeof opts.fAlpha === 'number' ? opts.fAlpha : ((tf && tf.hitFlashAlpha) || 0));

      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const tailSegs = (org.tail && org.tail.segments) || org.tailSegments || [];
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};

      const dir = (tf && (tf.dir || tf.facing)) || 'right';
      const isSide = dir === 'left' || dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const t1 = tailSegs[1] || { dx: t0.dx, dy: t0.dy };

      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)) || !!(opts && (opts.isKO || opts.isCorpse)),
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && (tf.isAttacking || tf.isAttack)),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        legA: isSide ? (l0.x * 1.8) : (l0.y * 1.5),
        legB: isSide ? (l1.x * 1.8) : (l1.y * 1.5),
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.2) : (t1.dx * 1.2),
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossChronosPrimePose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha, opts);
      return true;
    }
  };

  global.CUSTOM_CREATURE_MODELS[BOSS_CHRONOS_PRIME_MODEL.id] = BOSS_CHRONOS_PRIME_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);