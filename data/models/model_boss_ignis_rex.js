/**
 * Đường dẫn lưu file: data/models/model_boss_ignis_rex.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #48 (5 Siêu Boss Huyền Thoại — Hỏa Long Vương Ignis Rex)
 * Siêu Boss: Hỏa Long Vương Ignis Rex (id: 'boss_ignis_rex') — Hệ Cạn | Siêu Boss Phế Tích Thép | Nguyên tố Lửa (Fire)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật Siêu Boss 122x74 -> 186x113px đúng uy thế Hỏa Long Vương khổng lồ (HP 15500, ATK 122, Scale 2.45):
 *   hộp sọ Bạo Chúa Rồng đồ sộ đội vương miện 4 sừng hắc diện thạch (#2c1e24) rực lửa vàng (#ffe04a), mắt lửa phản quang
 *   1px, hàng gai lưng hắc diện thạch & khe nứt dung nham rực sáng dọc sống lưng xuống chóp đuôi bùng cháy, thân rồng đỏ
 *   thẫm (#cf2a1b) đổ bóng 4 sắc độ thể tích, cặp đùi Bạo Chúa 3 móng hắc diện thạch rực lửa và đôi tay 2 vuốt nóng đỏ;
 *   0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): cặp đùi xa, tay xa & cặp sừng xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D;
 *   đáy bàn chân chạm chuẩn đáy khung (maxY = 72 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Phun Hỏa Diệm & Ngoạm Long Vương 3 pha (Anticipation: gồng đùi tụ sáng khe dung nham & hé hàm nạp lửa ->
 *   Strike: chúi thân há ngoác hàm rồng phóng luồng lửa trắng-vàng-cam sắc nét ngay muzzleAnchor -> Recoil),
 *   chuẩn hóa 4 hướng headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ dạng Hỏa Long Con dễ thương (isBaby: đầu tròn bầu, nụ sừng nhỏ, chóp đuôi lửa xinh, mắt to 2 đốm sáng,
 *   má hồng), phân biệt đực/cái (M: vương miện sừng dài sắc hơn, F: sừng cong thanh thoát), nguyên tố, HitFlash & KO nguội tro.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 122;
  const CELL_H = 74;
  const DISPLAY_W = 186;
  const DISPLAY_H = 113;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 207, g: 42, b: 27 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 207, g: 42, b: 27 };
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
    const base = p.base || p.body || '#cf2a1b';
    const rim = p.rimHighlight || p.light || mixColor(base, '#ff9d78', 0.45);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.70);
    const deep = p.deep || scaleColor(base, 0.42);
    const belly = p.belly || mixColor(base, '#ffad66', 0.42);
    const bellyDark = scaleColor(belly, 0.72);

    const elemId = p.elemId || p.element || null;
    let magma = p.accent || '#ffe04a';
    let magmaCore = '#fffbe0';
    let magmaMid = '#ff7714';
    let magmaDark = '#a62b00';

    if (elemId === 'ice') {
      magma = '#7ef6ff';
      magmaCore = '#f0ffff';
      magmaMid = '#22a3cc';
      magmaDark = '#0f506e';
    } else if (elemId === 'electric' || elemId === 'lightning') {
      magma = '#fff252';
      magmaCore = '#ffffff';
      magmaMid = '#d4b500';
      magmaDark = '#6b5a00';
    } else if (elemId === 'poison' || elemId === 'shadow') {
      magma = '#cf7aff';
      magmaCore = '#f8eaff';
      magmaMid = '#8538bf';
      magmaDark = '#44146b';
    }

    return {
      rim,
      base,
      mid,
      deep,
      belly,
      bellyDark,
      obsidian: '#2c1e24',
      obsidianRim: '#57404a',
      farObsidian: scaleColor('#2c1e24', 0.79),
      teeth: '#fff4dc',
      farRim: scaleColor(rim, 0.79),
      farBase: scaleColor(base, 0.79),
      farMid: scaleColor(mid, 0.79),
      farDeep: scaleColor(deep, 0.79),
      farMagma: scaleColor(magma, 0.77),
      magma,
      magmaCore,
      magmaMid,
      magmaDark,
      ash: '#3a3236',
      ashDark: '#211c1f',
      eyeDark: '#1c0806',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#140504'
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
      px(ctx, sx, sy, th, th, u > 0.65 ? cTip : cMain);
    }
  }

  // Vẽ gai lưng hắc diện thạch rực dung nham
  function drawVolcanicSpike(ctx, cx, baseY, halfW, height, colors, isKO, isCharged) {
    const h = Math.max(4, Math.round(height));
    const hw = Math.max(2, Math.round(halfW));
    for (let i = 0; i < h; i++) {
      const t = i / Math.max(1, h - 1);
      const rw = Math.max(1, Math.round(hw * (1 - t * 0.8)));
      const y = baseY - i;
      px(ctx, cx - rw, y, rw * 2, 1, t < 0.35 ? colors.obsidian : colors.obsidianRim);
      if (!isKO && i >= 1 && i < h - 1 && rw >= 1) {
        px(ctx, cx, y, 1, 1, isCharged ? colors.magmaCore : colors.magma);
      }
    }
    if (!isKO) px(ctx, cx, baseY - h + 1, 1, 1, colors.magmaCore);
  }

  // Vẽ đùi Bạo Chúa Rồng đồ sộ & 3 móng hắc diện thạch rực lửa chạm đất groundY
  function drawDragonRexLeg(ctx, hipX, hipY, footX, groundY, isFar, colors, isKO, isBaby) {
    const cRim = isFar ? colors.farRim : colors.rim;
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cObs = isFar ? colors.farObsidian : colors.obsidian;
    const cFire = isKO ? colors.ash : (isFar ? colors.farMagma : colors.magma);

    const thighRx = isBaby ? 6 : 9;
    const kneeX = Math.round(hipX - (isBaby ? 2 : 3) + (footX - hipX) * 0.45);
    const kneeY = hipY + Math.round((groundY - hipY) * 0.48);
    const ankleX = Math.round(footX + 2);
    const ankleY = groundY - 4;

    drawOrganicEllipse(ctx, Math.round((hipX + kneeX) * 0.5), Math.round((hipY + kneeY) * 0.5), thighRx, Math.round((kneeY - hipY) * 0.65), cRim, cBase, cMid, cDeep);
    // Giáp gối hắc diện thạch có khe dung nham
    px(ctx, kneeX - 3, kneeY - 2, 6, 4, cObs);
    px(ctx, kneeX - 1, kneeY, 2, 1, cFire);

    // Cẳng chân cơ bắp
    drawTapered(ctx, kneeX, kneeY + 1, ankleX, ankleY, isBaby ? 4 : 5, isBaby ? 3 : 4, cMid, cDeep);

    // Bàn chân 3 móng hắc diện thạch rực lửa chạm phẳng y = groundY
    px(ctx, footX - 5, groundY - 3, 11, 2, cBase);
    px(ctx, footX - 7, groundY - 1, 14, 2, cObs);
    px(ctx, footX - 7, groundY, 2, 1, cFire);
    px(ctx, footX - 3, groundY, 3, 1, cFire);
    px(ctx, footX + 2, groundY, 2, 1, cObs);
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: đầu Hỏa Long hướng TRÁI (x nhỏ), đuôi lửa hướng PHẢI (x lớn)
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

    const GROUND_Y = CELL_H - 2; // 72 -> footGap = 0
    const bodyDrop = isKO ? 16 : (breathY + Math.round(anti * 1 + strike * 2));
    const bodyShiftX = Math.round(anti * 2 - strike * 3);

    const torsoCx = 56 + bodyShiftX;
    const torsoCy = (isBaby ? 45 : 41) + bodyDrop;
    const torsoRx = isBaby ? 17 : 24;
    const torsoRy = isBaby ? 11 : 14;

    // 1. ĐÙI PHÍA XA & TAY 2 VUỐT PHÍA XA (tối hơn 21%, lệch +5px)
    const farFootY = isKO ? GROUND_Y : GROUND_Y - (legB < -1 ? 2 : 0);
    if (!isKO) {
      drawDragonRexLeg(ctx, torsoCx + 7 + 5, torsoCy + 3, torsoCx + 5 + 5 + legB, farFootY, true, colors, isKO, isBaby);
      drawTapered(ctx, torsoCx - 13 + 5, torsoCy + 4, torsoCx - 20 + 5, torsoCy + 10, 3, 2, colors.farBase, colors.farObsidian);
    }

    // 2. HÀNG GAI LƯNG HẮC DIỆN THẠCH RỰC DUNG NHAM
    const spikeCount = isBaby ? 4 : 6;
    for (let s = 0; s < spikeCount; s++) {
      const sx = torsoCx - 12 + s * (isBaby ? 7 : 6);
      const sy = torsoCy - torsoRy + 2 + (s >= 4 ? 3 : 0);
      const sh = (s === 1 || s === 2) ? (isBaby ? 6 : 10) : (isBaby ? 4 : 7);
      drawVolcanicSpike(ctx, sx, sy, 3, sh, colors, isKO, isCharged);
    }

    // 3. ĐUÔI HỎA LONG PHÂN ĐỐT & NGỌN LỬA CHÓP ĐUÔI BÙNG CHÁY
    const tailBaseX = torsoCx + torsoRx - 4;
    const tailBaseY = torsoCy + 1;
    const tLen = isBaby ? 24 : 38;
    const segs = isBaby
      ? [{ t: 0, r: 7 }, { t: 0.35, r: 5 }, { t: 0.7, r: 4 }, { t: 1, r: 2.5 }]
      : [{ t: 0, r: 9.5 }, { t: 0.26, r: 7.5 }, { t: 0.52, r: 6 }, { t: 0.76, r: 4.5 }, { t: 1, r: 3 }];

    let tipX = tailBaseX + tLen;
    let tipY = tailBaseY + tailS1;
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const sx = Math.round(tailBaseX + tLen * sg.t);
      const sy = Math.round(tailBaseY + tailS0 * sg.t + (tailS1 - tailS0) * sg.t * sg.t + (isKO ? 5 * sg.t : 0));
      drawOrganicEllipse(ctx, sx, sy, sg.r + 1, sg.r, colors.rim, colors.base, colors.mid, colors.deep);
      if (i > 0 && i < segs.length - 1) {
        drawVolcanicSpike(ctx, sx, sy - sg.r + 1, 2, isBaby ? 4 : 6, colors, isKO, isCharged);
      }
      if (i === segs.length - 1) { tipX = sx; tipY = sy; }
    }

    // Ngọn lửa bùng cháy cuối đuôi (tắt thành than tro khi KO)
    if (!isKO) {
      const flSize = isBaby ? 6 : (isCharged ? 12 : 9);
      drawOrganicEllipse(ctx, tipX + 3, tipY - 2, Math.round(flSize * 0.75), Math.round(flSize * 0.6), colors.magmaMid, colors.magmaMid, colors.base, colors.magmaDark);
      drawOrganicEllipse(ctx, tipX + 2, tipY - 3, Math.round(flSize * 0.5), Math.round(flSize * 0.45), colors.magma, colors.magma, colors.magmaMid, colors.magmaMid);
      px(ctx, tipX + 1, tipY - 4, Math.max(2, Math.round(flSize * 0.3)), Math.max(2, Math.round(flSize * 0.3)), colors.magmaCore);
    } else {
      px(ctx, tipX + 1, tipY - 1, 5, 4, colors.ash);
    }

    // 4. THÂN RỒNG ĐỎ THẪM 4 SẮC ĐỘ + KHE NỨT DUNG NHAM NGỰC & SƯỜN
    drawOrganicEllipse(ctx, torsoCx, torsoCy, torsoRx, torsoRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, torsoCx - 3, torsoCy + torsoRy - 3, Math.round(torsoRx * 0.7), 4, colors.belly, colors.belly, colors.bellyDark, colors.deep);

    // Khe nứt dung nham rực sáng ở ngực & sườn (nguội thành tro xám khi KO)
    const crackC = isKO ? colors.ash : (isCharged ? colors.magmaCore : colors.magma);
    const crackEdge = isKO ? colors.ashDark : colors.magmaMid;
    px(ctx, torsoCx - 14, torsoCy - 3, 6, 7, crackEdge);
    px(ctx, torsoCx - 13, torsoCy - 2, 4, 5, crackC);
    px(ctx, torsoCx - 3, torsoCy - 2, 2, 7, crackEdge);
    px(ctx, torsoCx - 3, torsoCy - 1, 1, 5, crackC);
    px(ctx, torsoCx + 4, torsoCy - 3, 2, 8, crackEdge);
    px(ctx, torsoCx + 4, torsoCy - 2, 1, 6, crackC);

    // 5. CỔ LỰC LƯỠNG & HỘP SỌ HỎA LONG VƯƠNG 4 SỪNG HẮC DIỆN THẠCH
    const headX = (isBaby ? 28 : 26) + bodyShiftX + glanceX;
    const headY = (isBaby ? 30 : 25) + bodyDrop + glanceY + (isKO ? 8 : 0);
    const jawOpen = isKO ? 1 : (isBaby ? (strike > 0.2 ? 3 : 1) : Math.round(anti * 2 + strike * 7));

    // Cổ rồng dày
    drawTapered(ctx, torsoCx - torsoRx + 5, torsoCy - 4, headX + 9, headY + 3, isBaby ? 8 : 11, isBaby ? 7 : 9, colors.base, colors.mid);

    // Vương miện 4 sừng hắc diện thạch (cặp xa tối hơn 21%)
    const hornLen = isBaby ? 7 : (isMale ? 17 : 13);
    const hornTip = isKO ? colors.ash : colors.magma;
    // Sừng xa (trên & má)
    drawTapered(ctx, headX + 8, headY - 5, headX + 8 + hornLen, headY - 5 - Math.round(hornLen * 0.7), 3, 1, colors.farObsidian, isKO ? colors.ash : colors.farMagma);
    // Hộp sọ Hỏa Long đồ sộ
    const skRx = isBaby ? 11 : 14;
    const skRy = isBaby ? 7 : 8;
    drawOrganicEllipse(ctx, headX, headY - 1, skRx, skRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Sống mũi hắc diện thạch
    px(ctx, headX - skRx + 1, headY - skRy + 1, skRx + 4, 2, colors.obsidianRim);

    // Sừng gần (trên đỉnh & góc hàm)
    drawTapered(ctx, headX + 5, headY - 6, headX + 5 + hornLen, headY - 6 - Math.round(hornLen * 0.75), isBaby ? 3 : 4, 1, colors.obsidian, hornTip);
    drawTapered(ctx, headX + 7, headY + 1, headX + 7 + Math.round(hornLen * 0.65), headY - 2, 3, 1, colors.obsidian, hornTip);

    // Lò lửa họng khi há hàm
    if (jawOpen >= 2 && !isKO) {
      px(ctx, headX - skRx + 2, headY + 4, skRx + 7, jawOpen + 2, colors.eyeDark);
      px(ctx, headX - skRx + 4, headY + 5, skRx + 3, Math.max(1, jawOpen), isCharged ? colors.magmaCore : colors.magma);
    }

    // Hàm dưới & răng nanh rồng
    const jawY = headY + 5 + jawOpen;
    drawOrganicEllipse(ctx, headX + 1, jawY + 1, Math.round(skRx * 0.85), 3, colors.mid, colors.base, colors.mid, colors.deep);
    for (let t = 0; t < (isBaby ? 4 : 5); t++) {
      const tx = headX - skRx + 2 + t * 4;
      px(ctx, tx, headY + 4, 2, 2, colors.teeth);
      px(ctx, tx + 1, jawY - 1, 2, 2, colors.teeth);
    }

    // Luồng Hỏa Diệm trắng-vàng-cam sắc nét ngay muzzleAnchor khi Strike
    if (strike > 0.25 && !isKO) {
      const mx = headX - skRx - 2;
      px(ctx, mx - 12, headY - 1, 14, 11, colors.magmaMid);
      px(ctx, mx - 15, headY + 1, 17, 7, colors.magma);
      px(ctx, mx - 17, headY + 2, 19, 4, colors.magmaCore);
    }

    // Mắt lửa (Baby dễ thương 2 đốm sáng + má hồng vs Adult uy nghiêm)
    if (isBaby) {
      px(ctx, headX - 3, headY - 4, 6, 5, colors.eyeDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 3, headY - 2, 6, 1, colors.magma);
        } else {
          px(ctx, headX - 2, headY - 3, 4, 3, colors.magma);
          px(ctx, headX - 2, headY - 3, 2, 2, '#ffffff');
          px(ctx, headX + 1, headY - 1, 1, 1, '#ffffff');
        }
        px(ctx, headX + 1, headY + 1, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 4, headY - 4, 7, 4, colors.eyeDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 3, headY - 2, 5, 1, colors.magmaCore);
        } else {
          px(ctx, headX - 3, headY - 3, 5, 2, colors.magma);
          px(ctx, headX - 3, headY - 3, 2, 1, '#ffffff');
        }
      }
    }

    // 6. TAY 2 VUỐT NÓNG ĐỎ PHÍA GẦN & ĐÙI BẠO CHÚA PHÍA GẦN (chạm GROUND_Y = 72 -> footGap = 0)
    const nearFootY = isKO ? GROUND_Y : GROUND_Y - (legA > 1 ? 2 : 0);
    if (!isKO) {
      drawTapered(ctx, torsoCx - 14, torsoCy + 4, torsoCx - 22, torsoCy + 10, 4, 2, colors.base, colors.obsidian);
      px(ctx, torsoCx - 24, torsoCy + 10, 3, 1, colors.magma);
      px(ctx, torsoCx - 24, torsoCy + 12, 3, 1, colors.magma);
      drawDragonRexLeg(ctx, torsoCx + 5, torsoCy + 3, torsoCx + 3 + legA, nearFootY, false, colors, isKO, isBaby);
    } else {
      drawOrganicEllipse(ctx, torsoCx + 3, GROUND_Y - 2, 12, 3, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - 8, GROUND_Y, 20, 1, colors.ash);
    }

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 61;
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

    const GROUND_Y = CELL_H - 2; // 72 -> footGap = 0
    const drop = isKO ? 12 : breathY;

    // 1. Thân Hỏa Long mặt trước + Khe nứt dung nham ngực
    const bodyY = (isBaby ? 44 : 41) + drop;
    const bodyRx = isBaby ? 15 : 19;
    const bodyRy = isBaby ? 13 : 15;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, cx, bodyY + 4, Math.round(bodyRx * 0.65), 8, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    // Khe dung nham giữa ngực
    const crackC = isKO ? colors.ash : (isCharged ? colors.magmaCore : colors.magma);
    px(ctx, cx - 5, bodyY - 3, 10, 8, isKO ? colors.ashDark : colors.magmaMid);
    px(ctx, cx - 3, bodyY - 2, 6, 6, crackC);

    // 2. Đôi tay 2 vuốt nóng đỏ trước ngực
    for (let side = -1; side <= 1; side += 2) {
      px(ctx, cx + side * 14, bodyY + 2, 4, 6, colors.base);
      px(ctx, cx + side * 14, bodyY + 8, 2, 2, isKO ? colors.ash : colors.magma);
    }

    // 3. Hai chân Bạo Chúa Rồng đồ sộ chạm phẳng GROUND_Y = 72 (footGap = 0)
    if (!isKO) {
      drawDragonRexLeg(ctx, cx - 11, bodyY + 7, cx - 13, GROUND_Y - (legA < -1 ? 2 : 0), false, colors, isKO, isBaby);
      drawDragonRexLeg(ctx, cx + 11, bodyY + 7, cx + 13, GROUND_Y - (legB < -1 ? 2 : 0), false, colors, isKO, isBaby);
    } else {
      px(ctx, cx - 20, GROUND_Y - 2, 40, 3, colors.ash);
    }

    // 4. Hộp sọ Hỏa Long Vương 4 sừng hắc diện thạch hướng thẳng phía trước
    const headX = cx + glanceX;
    const headY = (isBaby ? 33 : 30) + drop;
    const hLen = isBaby ? 8 : (isMale ? 16 : 13);
    const hTip = isKO ? colors.ash : colors.magma;
    // 4 sừng xòe uy nghiêm 2 bên
    drawTapered(ctx, headX - 7, headY - 6, headX - 7 - hLen, headY - 6 - Math.round(hLen * 0.7), 4, 1, colors.obsidian, hTip);
    drawTapered(ctx, headX + 7, headY - 6, headX + 7 + hLen, headY - 6 - Math.round(hLen * 0.7), 4, 1, colors.obsidian, hTip);
    drawTapered(ctx, headX - 10, headY, headX - 10 - Math.round(hLen * 0.6), headY - 4, 3, 1, colors.obsidian, hTip);
    drawTapered(ctx, headX + 10, headY, headX + 10 + Math.round(hLen * 0.6), headY - 4, 3, 1, colors.obsidian, hTip);

    drawOrganicEllipse(ctx, headX, headY, isBaby ? 11 : 13, isBaby ? 8 : 9, colors.rim, colors.base, colors.mid, colors.deep);

    // Mắt
    if (isBaby) {
      px(ctx, headX - 8, headY - 3, 5, 5, colors.eyeDark);
      px(ctx, headX + 3, headY - 3, 5, 5, colors.eyeDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 8, headY - 1, 5, 1, colors.magma);
          px(ctx, headX + 3, headY - 1, 5, 1, colors.magma);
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
      px(ctx, headX - 9, headY - 3, 6, 4, colors.eyeDark);
      px(ctx, headX + 3, headY - 3, 6, 4, colors.eyeDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 8, headY - 1, 4, 1, colors.magmaCore);
          px(ctx, headX + 4, headY - 1, 4, 1, colors.magmaCore);
        } else {
          px(ctx, headX - 8, headY - 2, 4, 2, colors.magma);
          px(ctx, headX + 4, headY - 2, 4, 2, colors.magma);
          px(ctx, headX - 8, headY - 2, 1, 1, '#ffffff');
          px(ctx, headX + 4, headY - 2, 1, 1, '#ffffff');
        }
      }
    }

    // Hàm răng nanh & luồng lửa
    const jawOpen = isKO ? 0 : Math.round(anti * 2 + strike * 6);
    px(ctx, headX - 8, headY + 5, 16, 4 + jawOpen, colors.eyeDark);
    if (!isKO && strike > 0.25) {
      px(ctx, headX - 6, headY + 6, 12, 10, colors.magmaMid);
      px(ctx, headX - 4, headY + 7, 8, 9, colors.magma);
      px(ctx, headX - 2, headY + 8, 4, 8, colors.magmaCore);
    }
    for (let t = -6; t <= 6; t += 3) {
      px(ctx, headX + t, headY + 5, 2, 2, colors.teeth);
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 61;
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

    const GROUND_Y = CELL_H - 2; // 72 -> footGap = 0
    const drop = isKO ? 12 : breathY;

    // 1. Đỉnh đầu & 4 sừng hắc diện thạch vươn lên trên
    const headY = 18 + drop;
    const hLen = isBaby ? 8 : (isMale ? 15 : 12);
    const hTip = isKO ? colors.ash : colors.magma;
    drawTapered(ctx, cx - 6, headY - 3, cx - 6 - hLen, headY - 3 - Math.round(hLen * 0.6), 4, 1, colors.obsidian, hTip);
    drawTapered(ctx, cx + 6, headY - 3, cx + 6 + hLen, headY - 3 - Math.round(hLen * 0.6), 4, 1, colors.obsidian, hTip);
    drawOrganicEllipse(ctx, cx, headY, isBaby ? 9 : 11, 6, colors.rim, colors.base, colors.mid, colors.deep);

    // 2. Thân Hỏa Long mặt lưng + hàng gai lưng dung nham phía dưới yên (y=31)
    const bodyY = (isBaby ? 40 : 38) + drop;
    const bodyRx = isBaby ? 15 : 19;
    const bodyRy = isBaby ? 13 : 15;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);

    for (let i = 0; i < 3; i++) {
      drawVolcanicSpike(ctx, cx, 36 + i * 5 + drop, 3, isBaby ? 5 : 7, colors, isKO, isCharged);
    }

    // 3. Hai chân Bạo Chúa Rồng đồ sộ chạm phẳng GROUND_Y = 72 (footGap = 0)
    if (!isKO) {
      drawDragonRexLeg(ctx, cx - 11, bodyY + 6, cx - 13, GROUND_Y - (legA < -1 ? 2 : 0), false, colors, isKO, isBaby);
      drawDragonRexLeg(ctx, cx + 11, bodyY + 6, cx + 13, GROUND_Y - (legB < -1 ? 2 : 0), false, colors, isKO, isBaby);
    } else {
      px(ctx, cx - 20, GROUND_Y - 2, 40, 3, colors.ash);
    }

    // 4. Đuôi lửa vươn xuống giữa 2 chân
    const swingX = isKO ? 3 : Math.round(tailS0 * 1.4 + strike * 5 - anti * 4);
    const tipX = cx + swingX + Math.round(tailS1 * 0.8);
    drawOrganicEllipse(ctx, cx + Math.round(swingX * 0.3), bodyY + 11, 7, 6, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, tipX, Math.min(GROUND_Y - 7, bodyY + 20), 5, 6, colors.rim, colors.base, colors.mid, colors.deep);
    if (!isKO) {
      drawOrganicEllipse(ctx, tipX, Math.min(GROUND_Y - 3, bodyY + 25), 5, 4, colors.magma, colors.magma, colors.magmaMid, colors.magmaDark);
      px(ctx, tipX - 1, Math.min(GROUND_Y - 4, bodyY + 24), 2, 2, colors.magmaCore);
    }
  }

  function renderBossIgnisRexPose(ctx, dir, pose, pal) {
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
    const outlineColor = (pal && pal.outline) || '#140504';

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

  // Chuẩn hóa 4 hướng: up yên giữa lưng (y=31), down đầu/hàm rồng đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(61, 31),
    up:    toAnchor(61, 18),
    left:  toAnchor(26, 25),
    right: toAnchor(96, 25)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(61, 24),
    up:    toAnchor(61, 31),
    left:  toAnchor(54, 28),
    right: toAnchor(68, 28)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(61, 44),
    up:    toAnchor(61, 10),
    left:  toAnchor(7, 29),
    right: toAnchor(115, 29)
  };

  const BOSS_IGNIS_REX_MODEL = {
    id: 'boss_ignis_rex',
    name: 'Hỏa Long Vương Ignis Rex',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 72,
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

      const isPulse = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        breathY: isPulse ? 1 : ((isStepA || isStepB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isStepA ? (isSide ? -4 : -3) : (isStepB ? (isSide ? 4 : 3) : (isAtk && isSide ? -2 : 0)),
        legB: isStepA ? (isSide ? 4 : 3) : (isStepB ? (isSide ? -4 : -3) : (isAtk && isSide ? 2 : 0)),
        tailSeg0: isStepA ? -1 : (isStepB ? 1 : 0),
        tailSeg1: isStepA ? -2 : (isStepB ? 2 : 0),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'M'
      };
      renderBossIgnisRexPose(ctx, dir, pose, pal);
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
        legA: isSide ? (l0.x * 1.8) : (l0.y * 1.5),
        legB: isSide ? (l1.x * 1.8) : (l1.y * 1.5),
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.2) : (t1.dx * 1.2),
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossIgnisRexPose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[BOSS_IGNIS_REX_MODEL.id] = BOSS_IGNIS_REX_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);