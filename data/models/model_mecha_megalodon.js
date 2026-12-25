/**
 * Đường dẫn lưu file: data/models/model_mecha_megalodon.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #43 (Hệ Nước/Đại Dương — Ngư Lôi Cá Mập Mecha-Megalodon)
 * Loài: Mecha-Megalodon (id: 'mecha_megalodon') — Hệ Nước | SizeTier 3 | Tier Mecha | Hack EMP | Tuabin Thủy Lực & Hàm Răng Cưa Titan
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 110x62 -> 142x80px đúng dáng ngư lôi cá mập khổng lồ (HP 920, ATK 64, SPD 148):
 *   thân ngư lôi giáp titan xanh thép đại dương (#324d69) đổ bóng 4 sắc độ thể tích, bụng hợp kim sáng (#7d9cb8),
 *   vây lưng lưỡi đao plasma tam giác dựng cao phát sáng xanh ngọc (#00f2ff), 4 khe mang tản nhiệt phát sáng,
 *   đôi vây ngực cánh ngầm, đuôi lưỡi liềm gắn tuabin phản lực thủy lực, kính sonar chiến thuật gắn đèn khóa mục tiêu đỏ
 *   (#ff425e) và bộ hàm thủy lực răng cưa titan; 0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): vây ngực xa, vây bụng xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D;
 *   đáy vây chạm chuẩn đáy khung (maxY = 60 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Ngoạm Răng Cưa Thủy Lực 3 pha (Anticipation: ép tuabin & hé hàm nạp lõi họng -> Strike: bùng lực đẩy tuabin,
 *   há ngoác bộ hàm răng cưa titan lóe tia năng lượng trắng-xanh ngay muzzleAnchor -> Recoil),
 *   chuẩn hóa 4 hướng headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ Mini-Shark dễ thương (isBaby: thân tròn bầu, vây plasma nhỏ xinh, mắt sonar to 2 đốm sáng, đèn má hồng),
 *   phân biệt đực/cái (M: vây lưng cao sắc hơn, F: dáng khí động mượt), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO lật ngửa sập nguồn EMP.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 110;
  const CELL_H = 62;
  const DISPLAY_W = 142;
  const DISPLAY_H = 80;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 50, g: 77, b: 105 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 50, g: 77, b: 105 };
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
    const base = p.base || p.body || '#324d69';
    const rim = p.rimHighlight || p.light || mixColor(base, '#c7e2fa', 0.45);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.72);
    const deep = p.deep || scaleColor(base, 0.46);
    const steel = mixColor(base, '#edf6ff', 0.64);
    const steelDark = scaleColor(steel, 0.68);
    const belly = p.belly || mixColor(base, '#b8d3eb', 0.45);
    const bellyDark = scaleColor(belly, 0.75);

    const elemId = p.elemId || p.element || null;
    let neon = p.accent || '#00f2ff';
    let neonCore = '#ebffff';
    let neonMid = '#00a3cc';
    let neonDark = '#004d66';

    if (elemId === 'fire') {
      neon = '#ff8533';
      neonCore = '#fff0d6';
      neonMid = '#d44615';
      neonDark = '#701e06';
    } else if (elemId === 'ice') {
      neon = '#8ff8ff';
      neonCore = '#f2ffff';
      neonMid = '#28add6';
      neonDark = '#115875';
    } else if (elemId === 'electric' || elemId === 'lightning') {
      neon = '#ffe94d';
      neonCore = '#ffffff';
      neonMid = '#cfb000';
      neonDark = '#6b5a00';
    } else if (elemId === 'poison' || elemId === 'shadow') {
      neon = '#cf7aff';
      neonCore = '#f8eaff';
      neonMid = '#8538bf';
      neonDark = '#44146b';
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
      joint: '#162230',
      teeth: '#e8f4ff',
      radarRed: '#ff425e',
      radarHot: '#ffd0d8',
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
      deadMetal: '#24313f',
      visorBg: '#0c1521',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#09101a'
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

  // Vẽ vây lưng lưỡi đao plasma tam giác cong vút
  function drawDorsalBlade(ctx, baseX, baseY, width, height, colors, isKO, isCharged, isMale) {
    const h = Math.max(6, Math.round(height + (isMale ? 2 : 0)));
    const w = Math.max(6, Math.round(width));
    for (let i = 0; i < h; i++) {
      const t = i / Math.max(1, h - 1);
      const sweep = Math.round(t * t * (w * 0.55));
      const rowW = Math.max(1, Math.round(w * (1 - t * 0.85)));
      const x = baseX + sweep;
      const y = baseY - i;
      px(ctx, x, y, rowW, 1, t > 0.65 ? colors.rim : colors.base);
      // Cạnh trước bằng thép sắc lẹm
      px(ctx, x, y, 1, 1, colors.steel);
      // Cạnh sau lưỡi đao phát sáng plasma
      if (!isKO && rowW >= 2) {
        const glowW = Math.max(1, Math.min(2, rowW - 1));
        px(ctx, x + rowW - glowW, y, glowW, 1, isCharged ? colors.neonCore : colors.neon);
      }
      if (i > 1 && i < h - 2 && rowW >= 4) {
        px(ctx, x + 2, y, 1, 1, colors.mid);
      }
    }
    if (!isKO) {
      px(ctx, baseX + Math.round(w * 0.55), baseY - h + 1, 2, 1, colors.neonCore);
    }
  }

  // Vẽ vây ngực cánh ngầm (gần hoặc xa) chạm gọn xuống targetBottomY
  function drawHydrofoilFin(ctx, rootX, rootY, tipX, tipY, rootW, colors, isFar, isKO) {
    const rimC = isFar ? colors.farRim : colors.rim;
    const baseC = isFar ? colors.farBase : colors.base;
    const midC = isFar ? colors.farMid : colors.mid;
    const deepC = isFar ? colors.farDeep : colors.deep;
    const steelC = isFar ? colors.farSteel : colors.steel;
    const neonC = isKO ? colors.deadMetal : (isFar ? colors.farNeon : colors.neon);

    const totalH = Math.max(4, Math.abs(tipY - rootY));
    const dirY = tipY >= rootY ? 1 : -1;
    for (let i = 0; i <= totalH; i++) {
      const t = i / totalH;
      const cx = Math.round(rootX + (tipX - rootX) * t);
      const y = rootY + i * dirY;
      const w = Math.max(2, Math.round(rootW * (1 - t * 0.72)));
      px(ctx, cx, y, w, 1, t < 0.35 ? baseC : (t < 0.75 ? midC : deepC));
      px(ctx, cx, y, 1, 1, t < 0.5 ? steelC : rimC);
      if (!isKO && w >= 3 && i >= 1) {
        px(ctx, cx + w - 1, y, 1, 1, neonC);
      }
    }
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: mũi hàm hướng TRÁI (x nhỏ), đuôi tuabin hướng PHẢI (x lớn)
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
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));
    const finSway = isKO ? 0 : Math.round(clamp(pose.finSway || 0, -3, 3));

    const GROUND_Y = CELL_H - 2; // 60 -> footGap = 0
    const bodyShiftX = Math.round(anti * 2 - strike * 3 + recoil * 1);
    const bodyCy = (isKO ? 46 : (34 + breathY));
    const torsoCx = 50 + bodyShiftX;
    const torsoRx = isBaby ? 22 : 29;
    const torsoRy = isBaby ? 11 : 12;

    // Nếu KO: lật ngửa bụng hợp kim lên trên, tắt toàn bộ đèn năng lượng
    if (isKO) {
      // Thân lật ngửa sát đất
      drawOrganicEllipse(ctx, torsoCx, bodyCy, torsoRx, torsoRy - 1, colors.belly, colors.belly, colors.base, colors.deep);
      // Đuôi rũ sát đất
      drawOrganicEllipse(ctx, torsoCx + torsoRx + 6, bodyCy + 3, 10, 5, colors.bellyDark, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx + torsoRx + 15, bodyCy - 3, 4, 15, colors.mid);
      // Vây lưng lật úp chạm sát đất GROUND_Y = 60
      px(ctx, torsoCx - 3, bodyCy + torsoRy - 2, 10, GROUND_Y - (bodyCy + torsoRy - 2) + 1, colors.mid);
      px(ctx, torsoCx - 1, GROUND_Y - 1, 7, 2, colors.deep);
      // Đầu lật ngửa & kính sonar tắt tối
      drawOrganicEllipse(ctx, torsoCx - torsoRx + 3, bodyCy + 1, 11, 7, colors.bellyDark, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - torsoRx - 2, bodyCy + 2, 6, 2, colors.visorBg);
      ctx.restore();
      return;
    }

    // 1. VÂY NGỰC PHÍA XA (tối hơn 21%, lệch +5px sang phải, vẽ sau thân)
    const farFinTipY = Math.min(GROUND_Y, bodyCy + (isBaby ? 20 : 25) + Math.round(finSway * 0.5));
    drawHydrofoilFin(ctx, torsoCx - 6 + 5, bodyCy + 6, torsoCx + 6 + 5, farFinTipY, isBaby ? 9 : 12, colors, true, isKO);

    // 2. VÂY LƯNG LƯỠI ĐAO PLASMA (dựng cao vút trên sống lưng)
    drawDorsalBlade(ctx, torsoCx - (isBaby ? 5 : 7), bodyCy - torsoRy + 2, isBaby ? 11 : 16, isBaby ? 12 : 18, colors, isKO, isCharged, isMale);

    // Vây lưng phụ nhỏ gần đuôi
    drawDorsalBlade(ctx, torsoCx + torsoRx - 6, bodyCy - 5 + Math.round(tailS0 * 0.4), 6, 6, colors, isKO, isCharged, false);

    // 3. ĐUÔI PHÂN ĐỐT & ĐUÔI CÁNH NGẦM LƯỠI LIỀM GẮN TUABIN PHẢN LỰC
    const ped1X = torsoCx + torsoRx - 3;
    const ped1Y = bodyCy + Math.round(tailS0 * 0.7);
    const ped2X = ped1X + (isBaby ? 9 : 13);
    const ped2Y = bodyCy + Math.round(tailS1 * 0.9);

    drawOrganicEllipse(ctx, ped1X, ped1Y, isBaby ? 8 : 10, isBaby ? 6 : 7, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, ped2X, ped2Y, isBaby ? 6 : 8, isBaby ? 4 : 5, colors.rim, colors.base, colors.mid, colors.deep);

    // Khớp giáp giữa các đốt đuôi
    px(ctx, ped1X + 4, ped1Y - 5, 1, 10, colors.joint);

    // Cánh đuôi lưỡi liềm trên (lớn, đặc trưng cá mập) & cánh đuôi dưới
    const tailX = ped2X + (isBaby ? 4 : 6);
    const upperH = isBaby ? 14 : 20;
    const lowerH = isBaby ? 11 : 15;
    for (let i = 0; i < upperH; i++) {
      const t = i / Math.max(1, upperH - 1);
      const sx = Math.round(tailX + t * t * (isBaby ? 9 : 13));
      const sy = ped2Y - i;
      const w = Math.max(2, Math.round((isBaby ? 6 : 8) * (1 - t * 0.75)));
      px(ctx, sx, sy, w, 1, t > 0.6 ? colors.rim : colors.base);
      px(ctx, sx, sy, 1, 1, colors.steel);
      px(ctx, sx + w - 1, sy, 1, 1, isCharged ? colors.neonCore : colors.neon);
    }
    for (let i = 0; i < lowerH; i++) {
      const t = i / Math.max(1, lowerH - 1);
      const sx = Math.round(tailX + t * t * (isBaby ? 7 : 10));
      const sy = ped2Y + i;
      const w = Math.max(2, Math.round((isBaby ? 5 : 7) * (1 - t * 0.75)));
      px(ctx, sx, sy, w, 1, t > 0.5 ? colors.deep : colors.mid);
      px(ctx, sx + w - 1, sy, 1, 1, colors.farNeon);
    }

    // Ống tuabin phản lực thủy lực ở tâm đuôi + luồng bọt khí/năng lượng đẩy
    px(ctx, tailX - 1, ped2Y - 3, 5, 6, colors.joint);
    px(ctx, tailX, ped2Y - 2, 2, 4, colors.steel);
    const jetLen = (strike > 0.2 ? 12 : (pose.isSwim ? 9 : 6));
    px(ctx, tailX + 4, ped2Y - 2, jetLen, 4, colors.neon);
    px(ctx, tailX + 4, ped2Y - 1, Math.max(2, jetLen - 3), 2, colors.neonCore);

    // 4. THÂN NGƯ LÔI GIÁP TITAN 4 SẮC ĐỘ + BỤNG HỢP KIM SÁNG
    drawOrganicEllipse(ctx, torsoCx, bodyCy, torsoRx, torsoRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Mảng bụng hợp kim phản quang sáng (countershading cá mập)
    drawOrganicEllipse(ctx, torsoCx - 3, bodyCy + Math.round(torsoRy * 0.45), Math.round(torsoRx * 0.82), Math.round(torsoRy * 0.45), colors.belly, colors.belly, colors.bellyDark, colors.mid);

    // Đường ghép mảng giáp thân & rãnh khóa yên buồng lái
    px(ctx, torsoCx - 11, bodyCy - 9, 1, 15, colors.joint);
    px(ctx, torsoCx + 10, bodyCy - 8, 1, 14, colors.joint);
    px(ctx, torsoCx - 10, bodyCy - 8, 1, 12, colors.steel);
    px(ctx, torsoCx - 3, bodyCy - torsoRy + 2, 7, 2, colors.joint);
    px(ctx, torsoCx - 2, bodyCy - torsoRy + 2, 5, 1, colors.neon);

    // 4 khe mang tản nhiệt phát sáng xanh ngọc
    for (let g = 0; g < 4; g++) {
      const gx = torsoCx - 13 + g * 3;
      px(ctx, gx, bodyCy - 2, 2, 6, colors.joint);
      px(ctx, gx, bodyCy - 1, 1, 4, isCharged ? colors.neonCore : colors.neon);
    }

    // 5. ĐẦU NGƯ LÔI, KÍNH SONAR & BỘ HÀM THỦY LỰC RĂNG CƯA TITAN
    const headX = (isBaby ? 24 : 18) + bodyShiftX + glanceX;
    const headY = bodyCy - 1 + glanceY;
    const jawOpen = isBaby ? (strike > 0.2 ? 3 : 1) : Math.round(anti * 2 + strike * 6);

    // Hàm trên thuôn nhọn ngư lôi
    drawOrganicEllipse(ctx, headX + 4, headY - 2, isBaby ? 11 : 14, isBaby ? 6 : 6, colors.rim, colors.base, colors.mid, colors.deep);
    // Mũi ngư lôi vát thép sắc
    px(ctx, headX - (isBaby ? 8 : 11), headY - 2, 6, 3, colors.steel);
    px(ctx, headX - (isBaby ? 9 : 12), headY - 1, 3, 2, colors.rim);

    // Khoang họng năng lượng khi há hàm ngoạm
    if (jawOpen >= 2) {
      px(ctx, headX - 6, headY + 2, 14, jawOpen + 2, colors.visorBg);
      px(ctx, headX - 3, headY + 3, 9, Math.max(1, jawOpen), isCharged ? colors.neonCore : colors.neon);
    }

    // Hàm dưới thủy lực bản lề + răng cưa titan sắc nhọn
    const jawY = headY + 4 + jawOpen;
    drawOrganicEllipse(ctx, headX + 5, jawY, isBaby ? 9 : 11, 3, colors.belly, colors.belly, colors.bellyDark, colors.deep);

    // Hàng răng cưa titan trên & dưới
    const teethCount = isBaby ? 4 : 5;
    for (let t = 0; t < teethCount; t++) {
      const tx = headX - 6 + t * 3;
      px(ctx, tx, headY + 2, 2, 2, colors.teeth);
      px(ctx, tx + 1, jawY - 2, 2, 2, colors.teeth);
    }

    // Chớp năng lượng hàm ngay đầu mũi muzzleAnchor khi cắn (Strike)
    if (strike > 0.25) {
      const mx = headX - (isBaby ? 10 : 12);
      px(ctx, mx - 4, headY, 6, 6, colors.neon);
      px(ctx, mx - 5, headY + 1, 7, 4, colors.neonCore);
    }

    // Mắt / Kính Sonar chiến thuật (Baby dễ thương 2 đốm sáng + má hồng vs Adult chiến thuật)
    if (isBaby) {
      px(ctx, headX - 2, headY - 4, 5, 5, colors.visorBg);
      if (isBlink) {
        px(ctx, headX - 2, headY - 2, 5, 1, colors.neon);
      } else {
        px(ctx, headX - 1, headY - 3, 3, 3, colors.neon);
        px(ctx, headX - 1, headY - 3, 2, 2, '#ffffff');
        px(ctx, headX + 2, headY - 1, 1, 1, '#ffffff');
      }
      px(ctx, headX + 1, headY, 3, 2, colors.cheekPink);
    } else {
      px(ctx, headX - 4, headY - 4, 8, 3, colors.visorBg);
      if (isBlink) {
        px(ctx, headX - 3, headY - 3, 6, 1, colors.neonCore);
      } else {
        px(ctx, headX - 3, headY - 3, 6, 2, colors.neon);
        px(ctx, headX - 3, headY - 3, 2, 1, colors.neonCore);
        px(ctx, headX + 2, headY - 3, 1, 1, isCharged ? colors.radarHot : colors.radarRed);
      }
    }

    // 6. VÂY NGỰC CÁNH NGẦM PHÍA GẦN (chạm phẳng GROUND_Y = 60 ở idle_a -> footGap = 0)
    const nearFinTipY = Math.min(GROUND_Y, (isBaby ? GROUND_Y : GROUND_Y) - (finSway < -1 ? 1 : 0));
    drawHydrofoilFin(ctx, torsoCx - 9, bodyCy + 6, torsoCx + 4, nearFinTipY, isBaby ? 10 : 13, colors, false, isKO);

    // Vây bụng nhỏ phía sau
    drawHydrofoilFin(ctx, torsoCx + 12, bodyCy + 8, torsoCx + 18, Math.min(GROUND_Y - 3, bodyCy + 17), 5, colors, false, isKO);

    ctx.restore();
  }

  // ==================== GÓC CHÍNH DIỆN (DOWN) ====================
  function renderDown(ctx, pose, colors) {
    const cx = 55;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const isBlink = !!pose.isBlink;
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const glanceX = isKO ? 0 : Math.round(clamp(pose.glanceX || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const finSway = isKO ? 0 : Math.round(clamp(pose.finSway || 0, -3, 3));

    const GROUND_Y = CELL_H - 2; // 60 -> footGap = 0
    const bodyY = isKO ? 43 : (34 + breathY);

    // 1. Vây lưng lưỡi đao plasma dựng thẳng phía sau đầu
    const dorsalH = isBaby ? 13 : (isMale ? 21 : 18);
    if (!isKO) {
      for (let i = 0; i < dorsalH; i++) {
        const t = i / Math.max(1, dorsalH - 1);
        const w = Math.max(2, Math.round(6 * (1 - t * 0.72)));
        px(ctx, cx - Math.floor(w / 2), bodyY - 9 - i, w, 1, t > 0.5 ? colors.rim : colors.base);
        px(ctx, cx, bodyY - 9 - i, 1, 1, isCharged ? colors.neonCore : colors.neon);
      }
    }

    // 2. Đôi vây ngực cánh ngầm xòe rộng sang 2 bên
    const wingSpan = isBaby ? 28 : 38;
    for (let side = -1; side <= 1; side += 2) {
      for (let s = 0; s <= wingSpan; s++) {
        const t = s / wingSpan;
        const fx = cx + side * (10 + s);
        const fy = Math.round(bodyY + 2 + t * 14 + finSway * 0.4);
        const th = Math.max(2, Math.round(7 * (1 - t * 0.7)));
        px(ctx, fx, fy, 2, th, t < 0.4 ? colors.base : colors.mid);
        px(ctx, fx, fy, 2, 1, colors.steel);
        if (!isKO && th >= 3) {
          px(ctx, fx, fy + th - 1, 2, 1, colors.neon);
        }
      }
    }

    // 3. Thân ngư lôi mặt trước (KO lật bụng sáng lên)
    const bodyRx = isBaby ? 15 : 18;
    const bodyRy = isBaby ? 13 : 14;
    if (isKO) {
      drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.belly, colors.belly, colors.base, colors.deep);
    } else {
      drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
      drawOrganicEllipse(ctx, cx, bodyY + 6, Math.round(bodyRx * 0.78), 7, colors.belly, colors.belly, colors.bellyDark, colors.mid);
    }

    // 4. Vây bụng / vây ổn định dưới chạm sát GROUND_Y = 60 ở idle_a (footGap = 0)
    const vBaseY = bodyY + bodyRy - 2;
    const vH = Math.max(4, GROUND_Y - vBaseY + 1);
    px(ctx, cx - 8, vBaseY, 4, vH, colors.mid);
    px(ctx, cx + 4, vBaseY, 4, vH, colors.mid);
    px(ctx, cx - 8, GROUND_Y, 4, 1, isKO ? colors.deep : colors.steel);
    px(ctx, cx + 4, GROUND_Y, 4, 1, isKO ? colors.deep : colors.steel);

    // 5. Khuôn mặt & bộ hàm thủy lực răng cưa titan hướng thẳng phía trước
    const headX = cx + glanceX;
    const headY = bodyY + 2;
    const jawOpen = isKO ? 1 : (isBaby ? (strike > 0.2 ? 3 : 1) : Math.round(anti * 2 + strike * 5));

    // Kính sonar 2 bên mũi
    if (isBaby) {
      px(ctx, headX - 10, headY - 5, 5, 5, colors.visorBg);
      px(ctx, headX + 5, headY - 5, 5, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 10, headY - 3, 5, 1, colors.neon);
          px(ctx, headX + 5, headY - 3, 5, 1, colors.neon);
        } else {
          px(ctx, headX - 9, headY - 4, 2, 2, '#ffffff');
          px(ctx, headX - 7, headY - 2, 1, 1, '#ffffff');
          px(ctx, headX + 6, headY - 4, 2, 2, '#ffffff');
          px(ctx, headX + 8, headY - 2, 1, 1, '#ffffff');
        }
        px(ctx, headX - 12, headY, 3, 2, colors.cheekPink);
        px(ctx, headX + 9, headY, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 11, headY - 5, 8, 3, colors.visorBg);
      px(ctx, headX + 3, headY - 5, 8, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 10, headY - 4, 6, 1, colors.neonCore);
          px(ctx, headX + 4, headY - 4, 6, 1, colors.neonCore);
        } else {
          px(ctx, headX - 10, headY - 4, 6, 2, colors.neon);
          px(ctx, headX + 4, headY - 4, 6, 2, colors.neon);
          px(ctx, headX - 10, headY - 4, 2, 1, colors.neonCore);
          px(ctx, headX + 4, headY - 4, 2, 1, colors.neonCore);
          px(ctx, headX - 1, headY - 6, 2, 2, isCharged ? colors.radarHot : colors.radarRed);
        }
      }
    }

    // Miệng hàm răng cưa titan rộng
    px(ctx, headX - 9, headY + 3, 18, 4 + jawOpen, colors.visorBg);
    if (!isKO && isCharged) {
      px(ctx, headX - 6, headY + 4, 12, 2 + jawOpen, colors.neon);
      px(ctx, headX - 4, headY + 5, 8, Math.max(1, jawOpen), colors.neonCore);
    }
    for (let t = -7; t <= 7; t += 3) {
      px(ctx, headX + t, headY + 3, 2, 2, colors.teeth);
      px(ctx, headX + t, headY + 5 + jawOpen, 2, 2, colors.teeth);
    }
  }

  // ==================== GÓC SAU LƯNG (UP) ====================
  function renderUp(ctx, pose, colors) {
    const cx = 55;
    const isBaby = !!pose.isBaby;
    const isKO = !!pose.isKO;
    const isMale = pose.sex === 'M' || pose.sex === 'male';
    const breathY = isKO ? 0 : Math.round(clamp(pose.breathY || 0, -2, 2));
    const anti = clamp(pose.anticipation || 0, 0, 1);
    const strike = clamp(pose.strike || 0, 0, 1);
    const isCharged = (anti > 0.15 || strike > 0.15 || pose.isAtk) && !isKO;
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));
    const finSway = isKO ? 0 : Math.round(clamp(pose.finSway || 0, -3, 3));

    const GROUND_Y = CELL_H - 2; // 60 -> footGap = 0
    const bodyY = isKO ? 38 : (29 + breathY);

    // 1. Mũi ngư lôi vươn phía trên
    drawOrganicEllipse(ctx, cx, bodyY - 14, isBaby ? 8 : 9, 5, colors.rim, colors.base, colors.mid, colors.deep);

    // 2. Đôi vây ngực cánh ngầm xòe rộng sang 2 bên
    const wingSpan = isBaby ? 28 : 38;
    for (let side = -1; side <= 1; side += 2) {
      for (let s = 0; s <= wingSpan; s++) {
        const t = s / wingSpan;
        const fx = cx + side * (10 + s);
        const fy = Math.round(bodyY + t * 12 + finSway * 0.4);
        const th = Math.max(2, Math.round(7 * (1 - t * 0.7)));
        px(ctx, fx, fy, 2, th, t < 0.4 ? colors.base : colors.mid);
        px(ctx, fx, fy, 2, 1, colors.steel);
        if (!isKO && th >= 3) {
          px(ctx, fx, fy + th - 1, 2, 1, colors.neon);
        }
      }
    }

    // 3. Thân ngư lôi mặt lưng + rãnh khóa yên giữa lưng (y=26, không đội lên đầu)
    const bodyRx = isBaby ? 14 : 17;
    const bodyRy = isBaby ? 12 : 13;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Rãnh khóa yên buồng lái giữa lưng
    px(ctx, cx - 4, 24 + breathY, 8, 5, colors.joint);
    px(ctx, cx - 3, 25 + breathY, 6, 3, isKO ? colors.deadMetal : colors.steel);

    // Vây lưng plasma dựng dọc chính giữa sau yên
    const dLen = isBaby ? 9 : (isMale ? 13 : 11);
    px(ctx, cx - 2, bodyY + 2, 4, dLen, colors.base);
    px(ctx, cx - 1, bodyY + 2, 2, dLen, isKO ? colors.deadMetal : (isCharged ? colors.neonCore : colors.neon));

    // 4. Đuôi tuabin & cánh đuôi lưỡi liềm chạm sát GROUND_Y = 60 ở idle_a (footGap = 0)
    const tailX = cx + tailS0;
    const tipX = cx + tailS0 + Math.round(tailS1 * 0.8);
    drawOrganicEllipse(ctx, tailX, bodyY + 14, 8, 6, colors.rim, colors.base, colors.mid, colors.deep);
    // Ống tuabin phản lực trung tâm
    px(ctx, tipX - 3, bodyY + 17, 6, 5, colors.joint);
    px(ctx, tipX - 2, bodyY + 18, 4, 3, isKO ? colors.deadMetal : (isCharged ? colors.neonCore : colors.neon));

    // Cánh đuôi lưỡi liềm vươn xuống chạm phẳng GROUND_Y = 60
    const finStartY = bodyY + 20;
    const finH = Math.max(6, GROUND_Y - finStartY + 1);
    for (let i = 0; i < finH; i++) {
      const t = i / Math.max(1, finH - 1);
      const halfSpread = Math.round(3 + t * (isBaby ? 9 : 13));
      const y = finStartY + i;
      px(ctx, tipX - halfSpread, y, 4, 1, colors.base);
      px(ctx, tipX + halfSpread - 4, y, 4, 1, colors.base);
      if (!isKO) {
        px(ctx, tipX - halfSpread, y, 1, 1, colors.neon);
        px(ctx, tipX + halfSpread - 1, y, 1, 1, colors.neon);
      }
    }
    // Luồng đẩy tuabin thủy lực ở giữa
    if (!isKO) {
      px(ctx, tipX - 1, bodyY + 22, 2, Math.max(4, finH - 3), colors.neonCore);
    }
  }

  function renderMechaMegalodonPose(ctx, dir, pose, pal) {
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
    const outlineColor = (pal && pal.outline) || '#09101a';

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

  // Chuẩn hóa 4 hướng: up yên giữa lưng (y=26), down đầu/hàm đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(55, 36),
    up:    toAnchor(55, 16),
    left:  toAnchor(18, 33),
    right: toAnchor(92, 33)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(55, 26),
    up:    toAnchor(55, 26),
    left:  toAnchor(50, 24),
    right: toAnchor(60, 24)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(55, 45),
    up:    toAnchor(55, 11),
    left:  toAnchor(6, 36),
    right: toAnchor(104, 36)
  };

  const MECHA_MEGALODON_MODEL = {
    id: 'mecha_megalodon',
    name: 'Mecha-Megalodon',
    habitat: 'water',
    weightClass: 'heavy',
    limbCount: 2,
    frameW: CELL_W,
    frameH: CELL_H,
    displayW: DISPLAY_W,
    displayH: DISPLAY_H,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    touchRadius: 52,
    headOverlayRatio: 0.42,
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
      const isSwimA = frameName === 'walk_a';
      const isSwimB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: isScan,
        isAtk,
        isSwim: isSwimA || isSwimB,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        breathY: isScan ? 1 : (isSwimA ? -1 : (isSwimB ? 1 : 0)),
        glanceX: 0,
        glanceY: 0,
        tailSeg0: isSwimA ? -1 : (isSwimB ? 1 : 0),
        tailSeg1: isSwimA ? -2 : (isSwimB ? 2 : 0),
        finSway: isSwimA ? -2 : (isSwimB ? 2 : 0),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'N'
      };
      renderMechaMegalodonPose(ctx, dir, pose, pal);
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
      const t0 = tailSegs[0] || { dx: 0, dy: 0 };
      const t1 = tailSegs[1] || { dx: t0.dx, dy: t0.dy };

      const pose = {
        isKO: !!(tf && (tf.isKO || tf.isCorpse)),
        isBlink: !!(org.blink && org.blink.isBlinking),
        isAtk: !!(tf && (tf.isAttacking || tf.isAttack)),
        isSwim: !!(tf && tf.isMoving),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.3) : (t1.dx * 1.3),
        finSway: (typeof l0 === 'number' ? l0 : (l0.y || 0)) * 1.4,
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMechaMegalodonPose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[MECHA_MEGALODON_MODEL.id] = MECHA_MEGALODON_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);