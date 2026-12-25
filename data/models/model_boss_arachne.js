/**
 * Đường dẫn lưu file: data/models/model_boss_arachne.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #46 (Mở màn 5 Siêu Boss Huyền Thoại — Chúa Tể Đầm Lầy Arachne)
 * Siêu Boss: Nữ Hoàng Độc Tơ Arachne (id: 'boss_arachne') — Hệ Cạn | Siêu Boss Đầm Lầy | Nguyên tố Độc (Poison)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật Siêu Boss 120x74 -> 178x110px đúng uy thế Nhện Chúa khổng lồ (HP 8500, ATK 88, Scale 2.3):
 *   bụng Nhện Chúa vồng lớn mang hoa văn đồng hồ cát & túi nọc dạ quang xanh axit (#8aff42), 8 chân nhện khớp dài
 *   gai góc bọc giáp kitin tím hoàng gia (#59236e) đổ bóng 4 sắc độ thể tích có khớp gối phát sáng, vương miện 3 gai
 *   kitin, cụm 6 mắt độc dạ quang xếp tầng có phản quang 1px và cặp răng nanh khổng lồ nhỏ giọt axit; 0% khối hộp thô.
 * - Góc ngang (left/right): 4 chân nhện phía xa & nanh xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D;
 *   mũi chân bám chuẩn đáy khung (maxY = 72 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Nhổm Chân Phun Độc Tơ 3 pha (Anticipation: nhổm cao cặp chân trước & bơm căng túi nọc -> Strike: tách toạc
 *   cặp nanh phóng chùm axit trắng-xanh sắc nét ngay muzzleAnchor -> Recoil), chuẩn hóa 4 hướng headAnchor / spineAnchor /
 *   saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ dạng Nhện Con dễ thương (isBaby: bụng tròn nhỏ, 2 mắt chính to long lanh 2 đốm sáng, má hồng),
 *   phân biệt đực/cái, biến thể nguyên tố, HitFlash & KO co quắp 8 chân tắt toàn bộ túi nọc và 6 mắt.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 120;
  const CELL_H = 74;
  const DISPLAY_W = 178;
  const DISPLAY_H = 110;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 89, g: 35, b: 110 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 89, g: 35, b: 110 };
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
    const base = p.base || p.body || '#59236e';
    const rim = p.rimHighlight || p.light || mixColor(base, '#d88cff', 0.45);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.70);
    const deep = p.deep || scaleColor(base, 0.42);
    const crown = mixColor(base, '#f0c4ff', 0.58);

    const elemId = p.elemId || p.element || null;
    let venom = p.accent || '#8aff42';
    let venomCore = '#eeffd9';
    let venomMid = '#4bc217';
    let venomDark = '#1d5706';

    if (elemId === 'fire') {
      venom = '#ff8533';
      venomCore = '#fff0d6';
      venomMid = '#d44615';
      venomDark = '#6e1c05';
    } else if (elemId === 'ice') {
      venom = '#7ef6ff';
      venomCore = '#f0ffff';
      venomMid = '#22a3cc';
      venomDark = '#0f506e';
    } else if (elemId === 'electric' || elemId === 'lightning') {
      venom = '#ffe94d';
      venomCore = '#ffffff';
      venomMid = '#cfb000';
      venomDark = '#6b5a00';
    } else if (elemId === 'shadow') {
      venom = '#cf7aff';
      venomCore = '#f8eaff';
      venomMid = '#8538bf';
      venomDark = '#44146b';
    }

    return {
      rim,
      base,
      mid,
      deep,
      crown,
      fang: '#e6f5d5',
      fangDark: '#9cb588',
      silk: '#d9f7c8',
      farRim: scaleColor(rim, 0.79),
      farBase: scaleColor(base, 0.79),
      farMid: scaleColor(mid, 0.79),
      farDeep: scaleColor(deep, 0.79),
      farVenom: scaleColor(venom, 0.77),
      venom,
      venomCore,
      venomMid,
      venomDark,
      deadSac: '#261830',
      eyeDark: '#12081a',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#0c0512'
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

  function drawTaperedSegment(ctx, x0, y0, x1, y1, t0, t1, rimC, baseC, deepC) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const sx = Math.round(x0 + (x1 - x0) * u);
      const sy = Math.round(y0 + (y1 - y0) * u);
      const th = Math.max(1, Math.round(t0 + (t1 - t0) * u));
      px(ctx, sx, sy, th, th, baseC);
      if (th >= 2) {
        px(ctx, sx, sy, th, 1, rimC);
        px(ctx, sx, sy + th - 1, th, 1, deepC);
      }
    }
  }

  // Vẽ 1 chân nhện 3 khớp gai góc (gốc -> gối nhô cao phát sáng -> bàn chân nhọn chạm đất)
  function drawSpiderLeg(ctx, rootX, rootY, kneeX, kneeY, footX, footY, isFar, colors, isKO, isBaby) {
    const rimC = isFar ? colors.farRim : colors.rim;
    const baseC = isFar ? colors.farBase : colors.base;
    const midC = isFar ? colors.farMid : colors.mid;
    const deepC = isFar ? colors.farDeep : colors.deep;
    const glowC = isKO ? colors.deadSac : (isFar ? colors.farVenom : colors.venom);

    // Đốt đùi vươn cao lên khớp gối
    drawTaperedSegment(ctx, rootX, rootY, kneeX, kneeY, isBaby ? 3 : 4, isBaby ? 2 : 3, rimC, baseC, deepC);
    // Đốt cẳng chân thuôn nhọn cắm xuống bàn chân
    drawTaperedSegment(ctx, kneeX, kneeY, footX, footY, isBaby ? 2 : 3, 1, midC, baseC, deepC);

    // Gai kitin nhô trên khớp gối & đốm nọc phát sáng
    px(ctx, kneeX - 1, kneeY - 2, 2, 2, rimC);
    px(ctx, kneeX, kneeY, 2, 2, glowC);

    // Móng chân sắc chạm phẳng y = footY
    px(ctx, footX - 1, footY, 2, 1, isFar ? colors.farRim : colors.crown);
  }

  // Vẽ vương miện 3 gai kitin của Nữ Hoàng Arachne
  function drawQueenCrown(ctx, cx, baseY, colors, isKO, isMale, isBaby) {
    const hCenter = isBaby ? 5 : (isMale ? 10 : 8);
    const hSide = isBaby ? 3 : 6;
    // Gai giữa
    px(ctx, cx - 2, baseY - hCenter, 4, hCenter, colors.base);
    px(ctx, cx - 1, baseY - hCenter, 2, hCenter, colors.crown);
    if (!isKO) px(ctx, cx - 1, baseY - hCenter, 2, 2, colors.venom);
    // 2 gai bên
    px(ctx, cx - 6, baseY - hSide, 2, hSide, colors.rim);
    px(ctx, cx + 4, baseY - hSide, 2, hSide, colors.rim);
    if (!isKO) {
      px(ctx, cx - 6, baseY - hSide, 2, 1, colors.venomCore);
      px(ctx, cx + 4, baseY - hSide, 2, 1, colors.venomCore);
    }
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: đầu 6 mắt & nanh độc hướng TRÁI (x nhỏ), bụng túi nọc hướng PHẢI (x lớn)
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

    const GROUND_Y = CELL_H - 2; // 72 -> footGap = 0
    const bodyDrop = isKO ? 14 : (breathY - Math.round(anti * 3));
    const bodyShiftX = Math.round(anti * 2 - strike * 3);

    const thoraxX = 44 + bodyShiftX;
    const thoraxY = (isBaby ? 48 : 44) + bodyDrop;
    const abdX = (isBaby ? 72 : 76) + bodyShiftX;
    const abdY = (isBaby ? 42 : 35) + bodyDrop + (isKO ? 4 : 0);
    const abdRx = isBaby ? 17 : 25;
    const abdRy = isBaby ? 12 : 17;

    // 1. 4 CHÂN NHỆN PHÍA XA (tối hơn 21%, lệch +5px, vẽ sau thân)
    const farLegs = [
      { rx: thoraxX - 6, kx: thoraxX - 20, ky: thoraxY - 14 - Math.round(anti * 10), fx: thoraxX - 24 + legB, fy: isKO ? GROUND_Y : (anti > 0.3 || strike > 0.3 ? GROUND_Y - 14 : GROUND_Y - (legB < -1 ? 2 : 0)) },
      { rx: thoraxX - 1, kx: thoraxX - 4,  ky: thoraxY - 18, fx: thoraxX - 8 + legA,  fy: isKO ? GROUND_Y : GROUND_Y - (legA < -1 ? 2 : 0) },
      { rx: thoraxX + 5, kx: thoraxX + 18, ky: thoraxY - 17, fx: thoraxX + 22 + legB, fy: isKO ? GROUND_Y : GROUND_Y - (legB < -1 ? 2 : 0) },
      { rx: thoraxX + 10, kx: thoraxX + 34, ky: thoraxY - 13, fx: thoraxX + 42 + legA, fy: isKO ? GROUND_Y : GROUND_Y - (legA < -1 ? 2 : 0) }
    ];
    for (let i = 0; i < farLegs.length; i++) {
      const l = farLegs[i];
      const scaleF = isBaby ? 0.72 : 1;
      const kx = Math.round(l.rx + (l.kx - l.rx) * scaleF) + 5;
      const ky = isKO ? (GROUND_Y - 7) : Math.round(thoraxY + (l.ky - thoraxY) * scaleF);
      const fx = Math.round(l.rx + (l.fx - l.rx) * scaleF) + 5;
      drawSpiderLeg(ctx, l.rx + 5, thoraxY + 1, kx, ky, fx, l.fy, true, colors, isKO, isBaby);
    }

    // 2. BỤNG NHỆN CHÚA KHỔNG LỒ MANG HOA VĂN ĐỒNG HỒ CÁT & TÚI NỌC DẠ QUANG
    drawOrganicEllipse(ctx, abdX, abdY, abdRx, abdRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Các ngấn giáp kitin ngang bụng
    px(ctx, abdX - Math.round(abdRx * 0.4), abdY - abdRy + 3, 2, abdRy * 2 - 6, colors.deep);
    px(ctx, abdX + Math.round(abdRx * 0.25), abdY - abdRy + 4, 2, abdRy * 2 - 8, colors.deep);

    // Hoa văn đồng hồ cát & túi nọc dạ quang xanh axit phát sáng (tắt khi KO)
    const sacC = isKO ? colors.deadSac : (isCharged ? colors.venomCore : colors.venom);
    const sacMid = isKO ? colors.deep : colors.venomMid;
    // Đồng hồ cát ngang sườn bụng
    px(ctx, abdX - 8, abdY - 6, 6, 4, sacMid);
    px(ctx, abdX - 7, abdY - 5, 4, 2, sacC);
    px(ctx, abdX - 2, abdY - 4, 4, 3, sacC);
    px(ctx, abdX + 2, abdY - 6, 7, 5, sacMid);
    px(ctx, abdX + 3, abdY - 5, 5, 3, sacC);
    // Các túi nọc phụ dọc lưng bụng
    px(ctx, abdX - 10, abdY + 2, 5, 3, sacC);
    px(ctx, abdX + 1, abdY + 3, 6, 4, sacC);
    if (!isKO) {
      px(ctx, abdX + 4, abdY - 4, 2, 1, colors.venomCore);
      px(ctx, abdX + 2, abdY + 4, 2, 1, colors.venomCore);
    }
    // Núm nhả tơ sau chóp bụng
    px(ctx, abdX + abdRx - 1, abdY + 2, 4, 4, colors.deep);
    if (!isKO) px(ctx, abdX + abdRx + 3, abdY + 4, 2, 3, colors.silk);

    // 3. ĐẦU-NGỰC (CEPHALOTHORAX), VƯƠNG MIỆN 3 GAI, 6 MẮT ĐỘC & CẶP NANH KHỔNG LỒ
    const headX = (isBaby ? 32 : 28) + bodyShiftX + glanceX;
    const headY = thoraxY - 1 + glanceY;
    drawOrganicEllipse(ctx, thoraxX, thoraxY, isBaby ? 12 : 15, isBaby ? 8 : 10, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 10 : 12, isBaby ? 8 : 9, colors.rim, colors.base, colors.mid, colors.deep);

    // Vương miện 3 gai kitin trên đỉnh đầu
    drawQueenCrown(ctx, headX + 1, headY - (isBaby ? 7 : 8), colors, isKO, isMale, isBaby);

    // Cặp răng nanh khổng lồ nhỏ giọt axit (nanh xa tối hơn 21%, nanh gần sáng + tách rộng khi Strike)
    const fangSpread = isKO ? 0 : Math.round(anti * 2 + strike * 5);
    // Nanh xa
    drawTaperedSegment(ctx, headX - 6, headY + 3, headX - 13 - fangSpread, headY + 10, 3, 1, colors.farRim, colors.fangDark, colors.farDeep);
    // Nanh gần
    drawTaperedSegment(ctx, headX - 8, headY + 4, headX - 16 - fangSpread, headY + 12, 4, 1, colors.fang, colors.fang, colors.fangDark);
    if (!isKO) {
      // Giọt axit nhỏ từ đầu nanh
      px(ctx, headX - 16 - fangSpread, headY + 13, 2, 2, colors.silk);
      px(ctx, headX - 16 - fangSpread, headY + 14, 1, 1, colors.venom);
    }

    // Chùm tia axit & tơ độc trắng-xanh sắc nét ngay muzzleAnchor khi Strike
    if (strike > 0.25 && !isKO) {
      const mx = headX - 18 - fangSpread;
      px(ctx, mx - 8, headY + 3, 10, 7, colors.venom);
      px(ctx, mx - 11, headY + 5, 13, 4, colors.venomCore);
      px(ctx, mx - 5, headY + 1, 5, 2, colors.silk);
      px(ctx, mx - 6, headY + 10, 6, 2, colors.venomMid);
    }

    // Mắt (Baby dễ thương 2 mắt lớn 2 đốm sáng + má hồng vs Adult 6 mắt độc xếp tầng)
    if (isBaby) {
      px(ctx, headX - 7, headY - 3, 5, 5, colors.eyeDark);
      px(ctx, headX - 1, headY - 2, 3, 3, colors.eyeDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 7, headY - 1, 5, 1, colors.venom);
        } else {
          px(ctx, headX - 6, headY - 2, 3, 3, colors.venom);
          px(ctx, headX - 6, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX - 3, headY, 1, 1, '#ffffff');
          px(ctx, headX, headY - 1, 1, 1, '#ffffff');
        }
        px(ctx, headX - 3, headY + 2, 3, 2, colors.cheekPink);
      }
    } else {
      // Cụm 6 mắt độc dạ quang xếp 2 tầng có phản quang 1px
      const eyes = [
        { dx: -9, dy: -2, s: 3 }, { dx: -5, dy: -3, s: 3 },
        { dx: -1, dy: -2, s: 2 }, { dx: -8, dy: 2, s: 2 },
        { dx: -4, dy: 1, s: 2 },  { dx: 0, dy: 1, s: 2 }
      ];
      for (let e = 0; e < eyes.length; e++) {
        const ey = eyes[e];
        px(ctx, headX + ey.dx, headY + ey.dy, ey.s, ey.s, colors.eyeDark);
        if (!isKO) {
          if (isBlink) {
            px(ctx, headX + ey.dx, headY + ey.dy + 1, ey.s, 1, colors.venom);
          } else {
            px(ctx, headX + ey.dx, headY + ey.dy, ey.s, ey.s, colors.venom);
            px(ctx, headX + ey.dx, headY + ey.dy, 1, 1, '#ffffff');
          }
        }
      }
    }

    // 4. 4 CHÂN NHỆN PHÍA GẦN (chạm chuẩn GROUND_Y = 72 ở idle_a -> footGap = 0)
    const nearLegs = [
      { rx: thoraxX - 8, kx: thoraxX - 24, ky: thoraxY - 15 - Math.round(anti * 12), fx: thoraxX - 29 + legA, fy: isKO ? GROUND_Y : (anti > 0.3 || strike > 0.3 ? GROUND_Y - 16 : GROUND_Y - (legA > 1 ? 2 : 0)) },
      { rx: thoraxX - 2, kx: thoraxX - 7,  ky: thoraxY - 20, fx: thoraxX - 12 + legB, fy: isKO ? GROUND_Y : GROUND_Y - (legB > 1 ? 2 : 0) },
      { rx: thoraxX + 4, kx: thoraxX + 16, ky: thoraxY - 19, fx: thoraxX + 20 + legA, fy: isKO ? GROUND_Y : GROUND_Y - (legA > 1 ? 2 : 0) },
      { rx: thoraxX + 10, kx: thoraxX + 32, ky: thoraxY - 14, fx: thoraxX + 40 + legB, fy: isKO ? GROUND_Y : GROUND_Y - (legB > 1 ? 2 : 0) }
    ];
    for (let i = 0; i < nearLegs.length; i++) {
      const l = nearLegs[i];
      const scaleF = isBaby ? 0.74 : 1;
      const kx = Math.round(l.rx + (l.kx - l.rx) * scaleF);
      const ky = isKO ? (GROUND_Y - 6) : Math.round(thoraxY + (l.ky - thoraxY) * scaleF);
      const fx = Math.round(l.rx + (l.fx - l.rx) * scaleF);
      drawSpiderLeg(ctx, l.rx, thoraxY + 2, kx, ky, fx, l.fy, false, colors, isKO, isBaby);
    }

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 60;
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
    const drop = isKO ? 12 : (breathY - Math.round(anti * 2));

    // 1. Bụng Nhện Chúa vồng cao sừng sững phía sau đầu + túi nọc dạ quang
    const abdY = (isBaby ? 32 : 28) + drop;
    const abdRx = isBaby ? 17 : 23;
    const abdRy = isBaby ? 13 : 16;
    drawOrganicEllipse(ctx, cx, abdY, abdRx, abdRy, colors.rim, colors.base, colors.mid, colors.deep);
    const sacC = isKO ? colors.deadSac : (isCharged ? colors.venomCore : colors.venom);
    px(ctx, cx - 7, abdY - 7, 14, 4, sacC);
    px(ctx, cx - 4, abdY - 3, 8, 4, sacC);
    px(ctx, cx - 8, abdY + 1, 16, 4, isKO ? colors.deadSac : colors.venomMid);

    // 2. 8 chân nhện gai góc xòe đối xứng 2 bên (4 cặp chạm phẳng GROUND_Y = 72)
    const pairs = [
      { dxRoot: 12, dxKnee: 42, ky: 22, dxFoot: 48, far: true,  shift: legA },
      { dxRoot: 13, dxKnee: 36, ky: 28, dxFoot: 40, far: true,  shift: legB },
      { dxRoot: 12, dxKnee: 29, ky: 34, dxFoot: 32, far: false, shift: legA },
      { dxRoot: 10, dxKnee: 21, ky: 38 - Math.round(anti * 12), dxFoot: 22, far: false, shift: legB }
    ];
    for (let i = 0; i < pairs.length; i++) {
      const pr = pairs[i];
      const sc = isBaby ? 0.72 : 1;
      const isFrontRaise = (i === 3 && (anti > 0.3 || strike > 0.3) && !isKO);
      for (let side = -1; side <= 1; side += 2) {
        const rx = cx + side * Math.round(pr.dxRoot * sc);
        const kx = cx + side * Math.round(pr.dxKnee * sc);
        const ky = isKO ? (GROUND_Y - 7) : (Math.round(pr.ky) + drop);
        const fx = cx + side * Math.round(pr.dxFoot * sc);
        const fy = isKO ? GROUND_Y : (isFrontRaise ? GROUND_Y - 14 : GROUND_Y - (side * pr.shift > 1 ? 2 : 0));
        drawSpiderLeg(ctx, rx, 44 + drop, kx, ky, fx, fy, pr.far, colors, isKO, isBaby);
      }
    }

    // 3. Đầu-ngực chính diện + Vương miện 3 gai + 6 mắt độc + Cặp nanh nhỏ giọt axit
    const headX = cx + glanceX;
    const headY = (isBaby ? 45 : 43) + drop;
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 13 : 15, isBaby ? 10 : 11, colors.rim, colors.base, colors.mid, colors.deep);
    drawQueenCrown(ctx, headX, headY - (isBaby ? 9 : 10), colors, isKO, isMale, isBaby);

    // Mắt
    if (isBaby) {
      px(ctx, headX - 8, headY - 3, 5, 5, colors.eyeDark);
      px(ctx, headX + 3, headY - 3, 5, 5, colors.eyeDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 8, headY - 1, 5, 1, colors.venom);
          px(ctx, headX + 3, headY - 1, 5, 1, colors.venom);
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
      const fEyes = [
        { dx: -5, dy: -3, s: 4 }, { dx: 1, dy: -3, s: 4 },
        { dx: -10, dy: -2, s: 3 }, { dx: 7, dy: -2, s: 3 },
        { dx: -8, dy: 2, s: 2 },  { dx: 6, dy: 2, s: 2 }
      ];
      for (let e = 0; e < fEyes.length; e++) {
        const ey = fEyes[e];
        px(ctx, headX + ey.dx, headY + ey.dy, ey.s, ey.s, colors.eyeDark);
        if (!isKO) {
          if (isBlink) {
            px(ctx, headX + ey.dx, headY + ey.dy + 1, ey.s, 1, colors.venom);
          } else {
            px(ctx, headX + ey.dx, headY + ey.dy, ey.s, ey.s, colors.venom);
            px(ctx, headX + ey.dx, headY + ey.dy, 1, 1, '#ffffff');
          }
        }
      }
    }

    // Cặp răng nanh khổng lồ tách 2 bên + tia phun axit khi Strike
    const spread = isKO ? 0 : Math.round(anti * 2 + strike * 5);
    drawTaperedSegment(ctx, headX - 6, headY + 6, headX - 9 - spread, headY + 15, 4, 1, colors.fang, colors.fang, colors.fangDark);
    drawTaperedSegment(ctx, headX + 6, headY + 6, headX + 9 + spread, headY + 15, 4, 1, colors.fang, colors.fang, colors.fangDark);
    if (!isKO) {
      px(ctx, headX - 9 - spread, headY + 16, 2, 2, colors.silk);
      px(ctx, headX + 8 + spread, headY + 16, 2, 2, colors.silk);
      if (strike > 0.25) {
        px(ctx, headX - 5, headY + 10, 10, 9, colors.venom);
        px(ctx, headX - 3, headY + 12, 6, 8, colors.venomCore);
      }
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 60;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -3, 3));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -3, 3));

    const GROUND_Y = CELL_H - 2; // 72 -> footGap = 0
    const drop = isKO ? 12 : breathY;

    // 1. Đỉnh vương miện 3 gai & đầu phía trên
    drawOrganicEllipse(ctx, cx, 19 + drop, isBaby ? 9 : 11, 6, colors.rim, colors.base, colors.mid, colors.deep);
    drawQueenCrown(ctx, cx, 15 + drop, colors, isKO, isMale, isBaby);

    // 2. 8 chân nhện xòe đối xứng 2 bên chạm phẳng GROUND_Y = 72
    const pairs = [
      { dxRoot: 11, dxKnee: 36, ky: 22, dxFoot: 42, far: true,  shift: legA },
      { dxRoot: 13, dxKnee: 42, ky: 29, dxFoot: 48, far: true,  shift: legB },
      { dxRoot: 13, dxKnee: 34, ky: 37, dxFoot: 38, far: false, shift: legA },
      { dxRoot: 11, dxKnee: 24, ky: 44, dxFoot: 26, far: false, shift: legB }
    ];
    for (let i = 0; i < pairs.length; i++) {
      const pr = pairs[i];
      const sc = isBaby ? 0.72 : 1;
      for (let side = -1; side <= 1; side += 2) {
        const rx = cx + side * Math.round(pr.dxRoot * sc);
        const kx = cx + side * Math.round(pr.dxKnee * sc);
        const ky = isKO ? (GROUND_Y - 7) : (pr.ky + drop);
        const fx = cx + side * Math.round(pr.dxFoot * sc);
        const fy = isKO ? GROUND_Y : (GROUND_Y - (side * pr.shift > 1 ? 2 : 0));
        drawSpiderLeg(ctx, rx, 36 + drop, kx, ky, fx, fy, pr.far, colors, isKO, isBaby);
      }
    }

    // 3. Khóa yên giữa lưng-ngực (y=32, không đội lên đầu) & Bụng Nhện Chúa mang đồng hồ cát lớn
    drawOrganicEllipse(ctx, cx, 32 + drop, isBaby ? 11 : 13, 8, colors.rim, colors.base, colors.mid, colors.deep);
    const abdY = (isBaby ? 48 : 46) + drop;
    const abdRx = isBaby ? 18 : 24;
    const abdRy = isBaby ? 13 : 17;
    drawOrganicEllipse(ctx, cx, abdY, abdRx, abdRy, colors.rim, colors.base, colors.mid, colors.deep);

    // Hoa văn đồng hồ cát dạ quang nổi bật chính giữa lưng bụng
    const sacC = isKO ? colors.deadSac : (isCharged ? colors.venomCore : colors.venom);
    px(ctx, cx - 9, abdY - 9, 18, 4, sacC);
    px(ctx, cx - 5, abdY - 5, 10, 4, sacC);
    px(ctx, cx - 3, abdY - 1, 6, 3, isKO ? colors.deadSac : colors.venomCore);
    px(ctx, cx - 6, abdY + 2, 12, 4, sacC);
    px(ctx, cx - 9, abdY + 6, 18, 4, isKO ? colors.deadSac : colors.venomMid);
    // Núm nhả tơ ở đáy bụng
    px(ctx, cx - 3, Math.min(GROUND_Y - 2, abdY + abdRy - 2), 6, 4, colors.deep);
  }

  function renderBossArachnePose(ctx, dir, pose, pal) {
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
    const outlineColor = (pal && pal.outline) || '#0c0512';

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

  // Chuẩn hóa 4 hướng: up yên giữa lưng-ngực (y=32), down đầu/nanh đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(60, 43),
    up:    toAnchor(60, 19),
    left:  toAnchor(28, 43),
    right: toAnchor(92, 43)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(60, 32),
    up:    toAnchor(60, 32),
    left:  toAnchor(56, 30),
    right: toAnchor(64, 30)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(60, 56),
    up:    toAnchor(60, 12),
    left:  toAnchor(9, 46),
    right: toAnchor(111, 46)
  };

  const BOSS_ARACHNE_MODEL = {
    id: 'boss_arachne',
    name: 'Nữ Hoàng Độc Tơ Arachne',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 8,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 68,
    headOverlayRatio: 0.36,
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
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: isPulse,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        breathY: isPulse ? 1 : ((isWalkA || isWalkB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isWalkA ? -3 : (isWalkB ? 3 : 0),
        legB: isWalkA ? 3 : (isWalkB ? -3 : 0),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'F'
      };
      renderBossArachnePose(ctx, dir, pose, pal);
    },

    drawLive(ctx, tf, pal, Shading, _OrganicMotion, fAlphaArg) {
      if (!LIVE_CELL_CTX) return;
      const org = (tf && tf.organic) || {};
      const limbs = (org.gait && org.gait.limbs) || (tf && tf.limbs) || [];
      const atk = (tf && (tf.attackPhase || tf.atkTf)) || {};
      const fAlpha = (typeof fAlphaArg === 'number') ? fAlphaArg : ((tf && tf.hitFlashAlpha) || 0);

      const dir = (tf && (tf.dir || tf.facing)) || 'right';
      const isSide = dir === 'left' || dir === 'right';
      const l0 = limbs[0] || { x: 0, y: 0 };
      const l1 = limbs[1] || { x: -l0.x, y: -l0.y };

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
        legA: isSide ? (l0.x * 1.5) : (l0.y * 1.5),
        legB: isSide ? (l1.x * 1.5) : (l1.y * 1.5),
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'F'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossArachnePose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[BOSS_ARACHNE_MODEL.id] = BOSS_ARACHNE_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);