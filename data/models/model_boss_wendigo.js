/**
 * Đường dẫn lưu file: data/models/model_boss_wendigo.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #47 (5 Siêu Boss Huyền Thoại — Cự Viên Băng Đỉnh Wendigo Titan)
 * Siêu Boss: Cự Viên Wendigo Titan (id: 'boss_wendigo') — Hệ Cạn | Siêu Boss Băng Đỉnh | Nguyên tố Băng (Ice)
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật Siêu Boss 104x84 -> 152x123px đúng uy thế Cự Viên Băng Đỉnh khổng lồ (HP 11500, ATK 104, Scale 2.35):
 *   cặp gạc sừng Wendigo phân 3 nhánh bọc pha lê băng phát sáng (#b8f7ff) trên hộp sọ trắng xương (#e8eef5) có đôi hốc
 *   mắt băng rực cháy gắn phản quang 1px, thân Cự Viên vai rộng đồ sộ lông xanh băng (#386f99) đổ bóng 4 sắc độ thể tích,
 *   hàng gai tinh thể băng dựng dọc bờ vai & sống lưng, lõi tim băng giữa ngực và đôi nắm đấm bọc pha lê 3 vuốt sắc lạnh;
 *   0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): cánh tay xa, chân sau xa & nhánh gạc xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D;
 *   đáy bàn chân & nắm đấm chạm chuẩn đáy khung (maxY = 82 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Nện Nắm Đấm Băng & Gầm Bão Tuyết 3 pha (Anticipation: vung cao đôi nắm đấm băng & tụ sáng lõi ngực ->
 *   Strike: mở rộng hàm sọ phóng luồng sương giá trắng-xanh sắc nét ngay muzzleAnchor & giáng đòn -> Recoil),
 *   chuẩn hóa 4 hướng headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ dạng Cự Viên Con dễ thương (isBaby: thân lông tròn bầu, nụ gạc nhỏ, mắt to long lanh 2 đốm sáng, má hồng),
 *   phân biệt đực/cái (M: gạc phân nhánh cao rộng hơn, F: gạc gọn sắc), biến thể nguyên tố, HitFlash & KO sập băng.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 104;
  const CELL_H = 84;
  const DISPLAY_W = 152;
  const DISPLAY_H = 123;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 56, g: 111, b: 153 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 56, g: 111, b: 153 };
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
    const base = p.base || p.body || '#386f99';
    const rim = p.rimHighlight || p.light || mixColor(base, '#c7ecff', 0.48);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.70);
    const deep = p.deep || scaleColor(base, 0.44);
    const belly = p.belly || mixColor(base, '#b5dcf5', 0.36);
    const bellyDark = scaleColor(belly, 0.74);

    const elemId = p.elemId || p.element || null;
    let ice = p.accent || '#b8f7ff';
    let iceCore = '#f5ffff';
    let iceMid = '#4fd1f5';
    let iceDark = '#1a759e';

    if (elemId === 'fire') {
      ice = '#ff923d';
      iceCore = '#fff2d9';
      iceMid = '#d94d18';
      iceDark = '#752106';
    } else if (elemId === 'electric' || elemId === 'lightning') {
      ice = '#ffe94d';
      iceCore = '#ffffff';
      iceMid = '#cfb000';
      iceDark = '#6b5a00';
    } else if (elemId === 'poison' || elemId === 'shadow') {
      ice = '#cf7aff';
      iceCore = '#f8eaff';
      iceMid = '#8538bf';
      iceDark = '#44146b';
    }

    return {
      rim,
      base,
      mid,
      deep,
      belly,
      bellyDark,
      skull: '#e8eef5',
      skullMid: '#b5c7d9',
      skullDark: '#6b8096',
      farRim: scaleColor(rim, 0.79),
      farBase: scaleColor(base, 0.79),
      farMid: scaleColor(mid, 0.79),
      farDeep: scaleColor(deep, 0.79),
      farSkull: scaleColor('#e8eef5', 0.79),
      farIce: scaleColor(ice, 0.77),
      ice,
      iceCore,
      iceMid,
      iceDark,
      deadIce: '#2d3f4f',
      socketDark: '#0b141f',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#09111c'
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

  function drawBranch(ctx, x0, y0, x1, y1, t0, t1, cMain, cTip) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const sx = Math.round(x0 + (x1 - x0) * u);
      const sy = Math.round(y0 + (y1 - y0) * u);
      const th = Math.max(1, Math.round(t0 + (t1 - t0) * u));
      px(ctx, sx, sy, th, th, u > 0.68 ? cTip : cMain);
    }
  }

  // Vẽ 1 nhánh gạc Wendigo phân 3 chĩa bọc tinh thể băng
  function drawWendigoAntler(ctx, rootX, rootY, dirX, height, colors, isFar, isKO, isMale, isBaby) {
    const h = Math.max(6, Math.round(height + (isMale ? 3 : 0)));
    const mainC = isFar ? colors.farSkull : colors.skull;
    const tipC = isKO ? colors.deadIce : (isFar ? colors.farIce : colors.ice);
    const hotC = isKO ? colors.deadIce : (isFar ? colors.farIce : colors.iceCore);

    const midX = rootX + dirX * Math.round(h * 0.45);
    const midY = rootY - Math.round(h * 0.55);
    const topX = rootX + dirX * Math.round(h * 0.85);
    const topY = rootY - h;

    drawBranch(ctx, rootX, rootY, midX, midY, isBaby ? 2 : 3, 2, mainC, mainC);
    drawBranch(ctx, midX, midY, topX, topY, 2, 1, mainC, tipC);
    if (!isBaby) {
      // Nhánh phụ trước & nhánh phụ đỉnh
      drawBranch(ctx, midX, midY, midX - dirX * 5, midY - 7, 2, 1, mainC, tipC);
      drawBranch(ctx, Math.round((midX + topX) * 0.5), Math.round((midY + topY) * 0.5), topX - dirX * 4, topY - 4, 2, 1, tipC, hotC);
    }
    if (!isKO) {
      px(ctx, topX, topY, 2, 2, hotC);
    }
  }

  // Vẽ gai tinh thể băng nhô trên bờ vai & sống lưng
  function drawIceSpire(ctx, cx, baseY, halfW, height, colors, isKO, isCharged) {
    const h = Math.max(4, Math.round(height));
    const hw = Math.max(2, Math.round(halfW));
    const baseC = isKO ? colors.deadIce : colors.iceMid;
    const midC = isKO ? colors.deadIce : (isCharged ? colors.iceCore : colors.ice);
    const hotC = isKO ? colors.deadIce : colors.iceCore;

    for (let i = 0; i < h; i++) {
      const t = i / Math.max(1, h - 1);
      const rw = Math.max(1, Math.round(hw * (1 - t * 0.82)));
      const y = baseY - i;
      px(ctx, cx - rw, y, rw * 2, 1, t > 0.6 ? midC : baseC);
      if (!isKO && rw >= 2) {
        px(ctx, cx - rw, y, 1, 1, hotC);
      }
    }
  }

  // Vẽ tay Cự Viên khổng lồ bọc găng pha lê băng 3 vuốt chạm đất groundY
  function drawFrostApeArm(ctx, shX, shY, fistX, fistY, isFar, colors, isKO, isBaby) {
    const cRim = isFar ? colors.farRim : colors.rim;
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cIce = isKO ? colors.deadIce : (isFar ? colors.farIce : colors.ice);
    const cHot = isKO ? colors.deadIce : (isFar ? colors.farIce : colors.iceCore);

    const elbowX = Math.round((shX + fistX) * 0.5 - 2);
    const elbowY = Math.round((shY + fistY) * 0.5);
    const armRx = isBaby ? 5 : 7;

    // Bắp tay trên lông xù 4 sắc độ
    drawOrganicEllipse(ctx, Math.round((shX + elbowX) * 0.5), Math.round((shY + elbowY) * 0.5), armRx, Math.round(Math.abs(elbowY - shY) * 0.65) + 2, cRim, cBase, cMid, cDeep);
    // Cẳng tay bọc giáp pha lê băng
    drawOrganicEllipse(ctx, Math.round((elbowX + fistX) * 0.5), Math.round((elbowY + fistY) * 0.5), armRx, Math.round(Math.abs(fistY - elbowY) * 0.6) + 2, cIce, cBase, cMid, cDeep);
    // Gai băng khuỷu tay
    if (!isBaby) px(ctx, elbowX - 3, elbowY - 3, 3, 4, cIce);

    // Nắm đấm bọc pha lê băng 3 vuốt chạm phẳng fistY
    const fw = isBaby ? 9 : 13;
    px(ctx, fistX - Math.floor(fw / 2), fistY - 5, fw, 5, cBase);
    px(ctx, fistX - Math.floor(fw / 2), fistY - 5, fw, 2, cIce);
    px(ctx, fistX - Math.floor(fw / 2) - 1, fistY - 1, fw + 1, 2, cDeep);
    // 3 vuốt pha lê chạm sát hàng pixel fistY
    px(ctx, fistX - Math.floor(fw / 2) - 1, fistY, 3, 1, cHot);
    px(ctx, fistX - 1, fistY, 3, 1, cHot);
    px(ctx, fistX + Math.floor(fw / 2) - 2, fistY, 3, 1, cIce);
  }

  // Vẽ chân cột khổng lồ của Cự Viên chạm phẳng groundY
  function drawPillarLeg(ctx, hipX, hipY, footX, groundY, isFar, colors, isBaby) {
    const cRim = isFar ? colors.farRim : colors.rim;
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cIce = isFar ? colors.farIce : colors.ice;

    const legW = isBaby ? 8 : 11;
    drawOrganicEllipse(ctx, Math.round((hipX + footX) * 0.5), Math.round((hipY + groundY - 3) * 0.5), Math.round(legW * 0.55), Math.round((groundY - hipY) * 0.55), cRim, cBase, cMid, cDeep);

    // Bàn chân cột 3 móng chạm phẳng y = groundY
    const fw = legW + 2;
    const fx = footX - Math.floor(fw / 2);
    px(ctx, fx, groundY - 3, fw, 3, cMid);
    px(ctx, fx - 1, groundY - 1, fw + 1, 2, cDeep);
    px(ctx, fx - 1, groundY, 3, 1, cIce);
    px(ctx, fx + 3, groundY, 3, 1, cIce);
    px(ctx, fx + fw - 3, groundY, 3, 1, cMid);
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: hộp sọ Wendigo & nắm đấm hướng TRÁI (x nhỏ), hông lưng hướng PHẢI (x lớn)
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

    const GROUND_Y = CELL_H - 2; // 82 -> footGap = 0
    const bodyDrop = isKO ? 18 : (breathY - Math.round(anti * 4) + Math.round(strike * 2));
    const bodyShiftX = Math.round(anti * 2 - strike * 3);

    const torsoCx = 54 + bodyShiftX;
    const torsoCy = (isBaby ? 54 : 47) + bodyDrop;
    const torsoRx = isBaby ? 17 : 23;
    const torsoRy = isBaby ? 14 : 18;

    // 1. NHÁNH GẠC XA, CÁNH TAY XA & CHÂN SAU XA (tối hơn 21%, lệch +5px)
    const headX = (isBaby ? 34 : 29) + bodyShiftX + glanceX;
    const headY = (isBaby ? 45 : 36) + bodyDrop + glanceY + (isKO ? 8 : 0);

    drawWendigoAntler(ctx, headX + 6, headY - (isBaby ? 6 : 8), 1, isBaby ? 10 : 21, colors, true, isKO, isMale, isBaby);

    const farFootY = isKO ? GROUND_Y : GROUND_Y - (legB < -1 ? 2 : 0);
    const farFistY = isKO ? GROUND_Y : (anti > 0.25 ? torsoCy - 12 : GROUND_Y - (legA < -1 ? 2 : 0));
    if (!isKO) {
      drawPillarLeg(ctx, torsoCx + 12 + 5, torsoCy + 8, torsoCx + 14 + 5 + legB, farFootY, true, colors, isBaby);
      drawFrostApeArm(ctx, torsoCx - 10 + 5, torsoCy - 2, torsoCx - 16 + 5 + legA, farFistY, true, colors, isKO, isBaby);
    }

    // 2. HÀNG GAI TINH THỂ BĂNG DỌC BỜ VAI & SỐNG LƯNG
    const spires = isBaby
      ? [{ x: 46, y: 42, w: 3, h: 7 }, { x: 56, y: 41, w: 4, h: 9 }, { x: 66, y: 44, w: 3, h: 6 }]
      : [{ x: 42, y: 31, w: 4, h: 12 }, { x: 52, y: 29, w: 5, h: 15 }, { x: 63, y: 32, w: 4, h: 12 }, { x: 72, y: 38, w: 3, h: 8 }];
    for (let i = 0; i < spires.length; i++) {
      const sp = spires[i];
      drawIceSpire(ctx, sp.x + bodyShiftX, sp.y + bodyDrop, sp.w, sp.h, colors, isKO, isCharged);
    }

    // 3. THÂN CỰ VIÊN VAI RỘNG ĐỒ SỘ LÔNG XANH BĂNG 4 SẮC ĐỘ + LÕI TIM BĂNG GIỮA NGỰC
    // Bờ vai gồ cao lực lưỡng
    drawOrganicEllipse(ctx, torsoCx - 5, torsoCy - 5, Math.round(torsoRx * 0.82), Math.round(torsoRy * 0.82), colors.rim, colors.base, colors.mid, colors.deep);
    // Hông & lưng sau dốc xuống
    drawOrganicEllipse(ctx, torsoCx + 8, torsoCy + 3, Math.round(torsoRx * 0.72), Math.round(torsoRy * 0.72), colors.rim, colors.base, colors.mid, colors.deep);
    // Mảng lông ngực sáng & lõi tim băng phát sáng
    drawOrganicEllipse(ctx, torsoCx - 10, torsoCy + 3, 9, 10, colors.belly, colors.belly, colors.bellyDark, colors.mid);
    // Lõi tinh thể băng hình thoi giữa ngực
    const coreC = isKO ? colors.deadIce : (isCharged ? colors.iceCore : colors.ice);
    px(ctx, torsoCx - 15, torsoCy - 1, 6, 6, colors.deep);
    px(ctx, torsoCx - 14, torsoCy, 4, 4, coreC);
    if (!isKO) px(ctx, torsoCx - 13, torsoCy + 1, 2, 2, colors.iceCore);

    // 4. HỘP SỌ TRẮNG XƯƠNG WENDIGO, GẠC PHẦN GẦN & LUỒNG BÃO TUYẾT
    // Bờm lông dày quanh cổ
    drawOrganicEllipse(ctx, headX + 8, headY + 2, isBaby ? 9 : 11, isBaby ? 8 : 10, colors.rim, colors.base, colors.mid, colors.deep);
    // Nhánh gạc pha lê băng phía gần
    drawWendigoAntler(ctx, headX + 1, headY - (isBaby ? 7 : 9), 1, isBaby ? 11 : 23, colors, false, isKO, isMale, isBaby);

    // Hộp sọ xương trắng
    const skRx = isBaby ? 9 : 11;
    const skRy = isBaby ? 7 : 8;
    drawOrganicEllipse(ctx, headX, headY, skRx, skRy, colors.skull, colors.skull, colors.skullMid, colors.skullDark);
    // Mõm sọ nhọn kéo về trước
    px(ctx, headX - skRx - 3, headY, 6, 4, colors.skull);
    px(ctx, headX - skRx - 2, headY + 3, 5, 2, colors.skullMid);

    // Hàm sọ dưới há rộng khi Gầm Bão Tuyết
    const jawOpen = isKO ? 1 : (isBaby ? (strike > 0.2 ? 3 : 1) : Math.round(anti * 2 + strike * 6));
    if (jawOpen >= 2 && !isKO) {
      px(ctx, headX - skRx - 1, headY + 4, 10, jawOpen + 2, colors.socketDark);
      px(ctx, headX - skRx, headY + 5, 8, Math.max(1, jawOpen), isCharged ? colors.iceCore : colors.ice);
    }
    px(ctx, headX - skRx - 2, headY + 5 + jawOpen, 9, 3, colors.skullMid);
    // Răng nanh sọ
    px(ctx, headX - skRx - 1, headY + 4, 2, 2, colors.skull);
    px(ctx, headX - skRx + 3, headY + 4, 2, 2, colors.skull);

    // Luồng sương giá bão tuyết trắng-xanh sắc nét ngay muzzleAnchor khi Strike
    if (strike > 0.25 && !isKO) {
      const mx = headX - skRx - 4;
      px(ctx, mx - 10, headY - 1, 11, 9, colors.iceMid);
      px(ctx, mx - 13, headY + 1, 14, 6, colors.ice);
      px(ctx, mx - 15, headY + 2, 16, 3, colors.iceCore);
    }

    // Đôi hốc mắt băng rực cháy (Baby dễ thương 2 đốm sáng + má hồng vs Adult ma mị)
    if (isBaby) {
      px(ctx, headX - 5, headY - 3, 5, 5, colors.socketDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 5, headY - 1, 5, 1, colors.ice);
        } else {
          px(ctx, headX - 4, headY - 2, 3, 3, colors.ice);
          px(ctx, headX - 4, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX - 1, headY, 1, 1, '#ffffff');
        }
        px(ctx, headX - 1, headY + 2, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 6, headY - 3, 6, 4, colors.socketDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 5, headY - 1, 4, 1, colors.iceCore);
        } else {
          px(ctx, headX - 5, headY - 2, 4, 2, colors.ice);
          px(ctx, headX - 5, headY - 2, 2, 1, '#ffffff');
        }
      }
    }

    // 5. CHÂN CỘT SAU GẦN & TAY CỰ VIÊN BỌC BĂNG GẦN (chạm GROUND_Y = 82 ở idle_a -> footGap = 0)
    const nearFootY = isKO ? GROUND_Y : GROUND_Y - (legA > 1 ? 2 : 0);
    const nearFistY = isKO ? GROUND_Y : (anti > 0.25 ? torsoCy - 14 : GROUND_Y - (legB > 1 ? 2 : 0));
    if (!isKO) {
      drawPillarLeg(ctx, torsoCx + 10, torsoCy + 8, torsoCx + 12 + legA, nearFootY, false, colors, isBaby);
      drawFrostApeArm(ctx, torsoCx - 12, torsoCy - 1, torsoCx - 19 + legB - Math.round(strike * 4), nearFistY, false, colors, isKO, isBaby);
    } else {
      drawOrganicEllipse(ctx, torsoCx - 10, GROUND_Y - 3, 12, 4, colors.rim, colors.base, colors.mid, colors.deep);
      drawOrganicEllipse(ctx, torsoCx + 12, GROUND_Y - 3, 10, 4, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - 18, GROUND_Y, 36, 1, colors.deadIce);
    }

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 52;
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

    const GROUND_Y = CELL_H - 2; // 82 -> footGap = 0
    const drop = isKO ? 14 : (breathY - Math.round(anti * 3));

    // 1. Gai tinh thể băng dựng dọc 2 bờ vai rộng
    drawIceSpire(ctx, cx - (isBaby ? 14 : 20), 36 + drop, 4, isBaby ? 8 : 13, colors, isKO, isCharged);
    drawIceSpire(ctx, cx + (isBaby ? 14 : 20), 36 + drop, 4, isBaby ? 8 : 13, colors, isKO, isCharged);

    // 2. Thân Cự Viên vai rộng chính diện + Lõi tim băng giữa ngực
    const bodyY = (isBaby ? 50 : 46) + drop;
    const bodyRx = isBaby ? 17 : 23;
    const bodyRy = isBaby ? 14 : 17;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, cx, bodyY + 4, Math.round(bodyRx * 0.65), 10, colors.belly, colors.belly, colors.bellyDark, colors.mid);
    // Lõi băng giữa ngực
    px(ctx, cx - 5, bodyY - 2, 10, 8, colors.deep);
    px(ctx, cx - 4, bodyY - 1, 8, 6, isKO ? colors.deadIce : (isCharged ? colors.iceCore : colors.ice));
    if (!isKO) px(ctx, cx - 2, bodyY + 1, 4, 2, colors.iceCore);

    // 3. Hai chân cột khổng lồ bên trong + Đôi tay Cự Viên bọc băng bên ngoài (chạm GROUND_Y = 82)
    if (!isKO) {
      drawPillarLeg(ctx, cx - 10, bodyY + 10, cx - 11, GROUND_Y - (legA < -1 ? 2 : 0), true, colors, isBaby);
      drawPillarLeg(ctx, cx + 10, bodyY + 10, cx + 11, GROUND_Y - (legB < -1 ? 2 : 0), true, colors, isBaby);

      const fistLY = anti > 0.25 ? bodyY - 12 : GROUND_Y - (legB < -1 ? 2 : 0);
      const fistRY = anti > 0.25 ? bodyY - 12 : GROUND_Y - (legA < -1 ? 2 : 0);
      drawFrostApeArm(ctx, cx - (isBaby ? 16 : 22), bodyY - 4, cx - (isBaby ? 22 : 30), fistLY, false, colors, isKO, isBaby);
      drawFrostApeArm(ctx, cx + (isBaby ? 16 : 22), bodyY - 4, cx + (isBaby ? 22 : 30), fistRY, false, colors, isKO, isBaby);
    } else {
      px(ctx, cx - 26, GROUND_Y - 2, 52, 3, colors.deadIce);
    }

    // 4. Hộp sọ Wendigo trắng xương + Cặp gạc pha lê băng xòe uy nghi 2 bên
    const headX = cx + glanceX;
    const headY = (isBaby ? 38 : 34) + drop;
    drawWendigoAntler(ctx, headX - 6, headY - 7, -1, isBaby ? 11 : 22, colors, false, isKO, isMale, isBaby);
    drawWendigoAntler(ctx, headX + 6, headY - 7, 1, isBaby ? 11 : 22, colors, false, isKO, isMale, isBaby);

    drawOrganicEllipse(ctx, headX, headY, isBaby ? 10 : 11, isBaby ? 8 : 9, colors.skull, colors.skull, colors.skullMid, colors.skullDark);

    // Mắt
    if (isBaby) {
      px(ctx, headX - 7, headY - 3, 5, 5, colors.socketDark);
      px(ctx, headX + 2, headY - 3, 5, 5, colors.socketDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 7, headY - 1, 5, 1, colors.ice);
          px(ctx, headX + 2, headY - 1, 5, 1, colors.ice);
        } else {
          px(ctx, headX - 6, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX - 4, headY, 1, 1, '#ffffff');
          px(ctx, headX + 3, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX + 5, headY, 1, 1, '#ffffff');
        }
        px(ctx, headX - 9, headY + 2, 3, 2, colors.cheekPink);
        px(ctx, headX + 6, headY + 2, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 8, headY - 3, 5, 4, colors.socketDark);
      px(ctx, headX + 3, headY - 3, 5, 4, colors.socketDark);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 7, headY - 1, 3, 1, colors.iceCore);
          px(ctx, headX + 4, headY - 1, 3, 1, colors.iceCore);
        } else {
          px(ctx, headX - 7, headY - 2, 3, 2, colors.ice);
          px(ctx, headX + 4, headY - 2, 3, 2, colors.ice);
          px(ctx, headX - 7, headY - 2, 1, 1, '#ffffff');
          px(ctx, headX + 4, headY - 2, 1, 1, '#ffffff');
        }
      }
    }

    // Hàm sọ & luồng bão tuyết
    const jawOpen = isKO ? 0 : Math.round(anti * 2 + strike * 5);
    px(ctx, headX - 6, headY + 5, 12, 3 + jawOpen, colors.socketDark);
    if (!isKO && strike > 0.25) {
      px(ctx, headX - 5, headY + 6, 10, 8, colors.ice);
      px(ctx, headX - 3, headY + 7, 6, 8, colors.iceCore);
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 52;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -3, 3));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -3, 3));

    const GROUND_Y = CELL_H - 2; // 82 -> footGap = 0
    const drop = isKO ? 14 : breathY;

    // 1. Cặp gạc pha lê băng vươn cao trên đầu
    const headY = (isBaby ? 32 : 27) + drop;
    drawWendigoAntler(ctx, cx - 6, headY - 5, -1, isBaby ? 11 : 21, colors, false, isKO, isMale, isBaby);
    drawWendigoAntler(ctx, cx + 6, headY - 5, 1, isBaby ? 11 : 21, colors, false, isKO, isMale, isBaby);
    drawOrganicEllipse(ctx, cx, headY, isBaby ? 9 : 10, 7, colors.rim, colors.base, colors.mid, colors.deep);

    // 2. Thân Cự Viên mặt lưng rộng đồ sộ + hàng gai băng 2 bên vai (chừa rãnh giữa lưng y=34 cho yên)
    const bodyY = (isBaby ? 49 : 45) + drop;
    const bodyRx = isBaby ? 17 : 23;
    const bodyRy = isBaby ? 14 : 17;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);

    // Gai băng 2 bên bờ vai
    drawIceSpire(ctx, cx - 16, bodyY - 8, 4, isBaby ? 8 : 13, colors, isKO, isCharged);
    drawIceSpire(ctx, cx + 16, bodyY - 8, 4, isBaby ? 8 : 13, colors, isKO, isCharged);
    // Gai băng sống lưng phía dưới yên
    drawIceSpire(ctx, cx, bodyY + 6, 4, isBaby ? 7 : 10, colors, isKO, isCharged);

    // 3. Đôi tay Cự Viên bọc băng 2 bên + 2 chân cột sau chạm phẳng GROUND_Y = 82 (footGap = 0)
    if (!isKO) {
      drawFrostApeArm(ctx, cx - (isBaby ? 16 : 22), bodyY - 4, cx - (isBaby ? 22 : 30), GROUND_Y - (legB < -1 ? 2 : 0), true, colors, isKO, isBaby);
      drawFrostApeArm(ctx, cx + (isBaby ? 16 : 22), bodyY - 4, cx + (isBaby ? 22 : 30), GROUND_Y - (legA < -1 ? 2 : 0), true, colors, isKO, isBaby);
      drawPillarLeg(ctx, cx - 10, bodyY + 9, cx - 11, GROUND_Y - (legA < -1 ? 2 : 0), false, colors, isBaby);
      drawPillarLeg(ctx, cx + 10, bodyY + 9, cx + 11, GROUND_Y - (legB < -1 ? 2 : 0), false, colors, isBaby);
    } else {
      px(ctx, cx - 26, GROUND_Y - 2, 52, 3, colors.deadIce);
    }
  }

  function renderBossWendigoPose(ctx, dir, pose, pal) {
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
    const outlineColor = (pal && pal.outline) || '#09111c';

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

  // Chuẩn hóa 4 hướng: up yên giữa lưng (y=36), down đầu sọ đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(52, 34),
    up:    toAnchor(52, 26),
    left:  toAnchor(29, 36),
    right: toAnchor(75, 36)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(52, 26),
    up:    toAnchor(52, 36),
    left:  toAnchor(54, 30),
    right: toAnchor(50, 30)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(52, 44),
    up:    toAnchor(52, 16),
    left:  toAnchor(12, 40),
    right: toAnchor(92, 40)
  };

  const BOSS_WENDIGO_MODEL = {
    id: 'boss_wendigo',
    name: 'Cự Viên Wendigo Titan',
    habitat: 'land',
    weightClass: 'colossal',
    limbCount: 4,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 70,
    headOverlayRatio: 0.40,
    tailOverlayRatio: 0.24,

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

      const isBreathe = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isSide = dir === 'left' || dir === 'right';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: isBreathe,
        isAtk,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        breathY: isBreathe ? 1 : ((isWalkA || isWalkB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isWalkA ? (isSide ? -4 : -3) : (isWalkB ? (isSide ? 4 : 3) : (isAtk && isSide ? -2 : 0)),
        legB: isWalkA ? (isSide ? 4 : 3) : (isWalkB ? (isSide ? -4 : -3) : (isAtk && isSide ? 2 : 0)),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'M'
      };
      renderBossWendigoPose(ctx, dir, pose, pal);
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
        legA: isSide ? (l0.x * 1.8) : (l0.y * 1.5),
        legB: isSide ? (l1.x * 1.8) : (l1.y * 1.5),
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'M'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderBossWendigoPose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[BOSS_WENDIGO_MODEL.id] = BOSS_WENDIGO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);