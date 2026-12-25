/**
 * Đường dẫn lưu file: data/models/model_mecha_spino.js
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #44 (Hệ Nước/Lưỡng Cư — Sát Thủ Cánh Buồm Mecha-Spino)
 * Loài: Mecha-Spino (id: 'mecha_spino') — Hệ Nước/Lưỡng Cư | SizeTier 3 | Tier Mecha | Hack EMP | Cánh Buồm Hologram 5 Nan & Vuốt Plasma
 * Chuẩn v1.8.9 HD Pixel Art 2.5D Tự Nhiên & Sống Động (120-240FPS+, 0% ctx.shadowBlur):
 * - Khung chữ nhật 108x66 -> 138x84px đúng tầm vóc đại khủng long buồm cơ khí (HP 1150, ATK 72, SPD 132):
 *   cánh buồm lưng vòm khổng lồ căng màng năng lượng hologram hồng tím (#ff7ef2) trên 5 nan thép sáng,
 *   thân giáp titan xanh lục lam (#2b596e) đổ bóng 4 sắc độ thể tích kèm khe tản nhiệt thủy lực xanh băng (#3de8ff),
 *   mõm cá sấu cơ khí thuôn dài đầy răng nanh hợp kim, kính visor chiến đấu, đôi tay 3 vuốt plasma sắc lẹm,
 *   2 chân sau piston hạng nặng và đuôi vây chèo thủy lực; 0% khối hộp chữ nhật thô.
 * - Góc ngang (left/right): chân sau xa & tay vuốt xa tối hơn 21% (0.79x) lệch pha 5px tạo chiều sâu 2.5D;
 *   đáy bàn chân chạm chuẩn đáy khung (maxY = 64 = CELL_H - 2 -> footGap = 0 trên cả 4 hướng ở idle_a).
 * - Đòn Cào Vuốt Plasma & Ngoạm Mõm Cá Sấu 3 pha (Anticipation: rướn cổ nạp lõi buồm & vung tay vuốt ->
 *   Strike: há ngoác mõm lộ lõi plasma họng, quét 3 vuốt AOE lóe tia trắng-hồng ngay muzzleAnchor -> Recoil),
 *   chuẩn hóa 4 hướng headAnchor / spineAnchor / saddleAnchor / mouthAnchor / muzzleAnchor.
 * - Hỗ trợ đầy đủ Mini-Spino dễ thương (isBaby: thân tròn bầu, buồm 3 nan nhỏ xinh, mắt visor to 2 đốm sáng, đèn má hồng),
 *   phân biệt đực/cái (M: buồm cao sắc cạnh hơn, F: buồm vòm mượt thanh thoát), nguyên tố Hỏa/Băng/Lôi/Độc, HitFlash & KO sập nguồn EMP.
 */
(function (global) {
  'use strict';

  global.CUSTOM_CREATURE_MODELS = global.CUSTOM_CREATURE_MODELS || {};

  const CELL_W = 108;
  const CELL_H = 66;
  const DISPLAY_W = 138;
  const DISPLAY_H = 84;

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
    if (!hex || typeof hex !== 'string' || hex[0] !== '#') return { r: 43, g: 89, b: 110 };
    const h = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const n = parseInt(h, 16);
    if (isNaN(n)) return { r: 43, g: 89, b: 110 };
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
    const base = p.base || p.body || '#2b596e';
    const rim = p.rimHighlight || p.light || mixColor(base, '#bfe8fa', 0.45);
    const mid = p.midShadow || p.dark || scaleColor(base, 0.72);
    const deep = p.deep || scaleColor(base, 0.46);
    const steel = mixColor(base, '#e8f7ff', 0.62);
    const steelDark = scaleColor(steel, 0.68);
    const belly = p.belly || mixColor(base, '#9fd3e6', 0.36);
    const bellyDark = scaleColor(belly, 0.74);

    const elemId = p.elemId || p.element || null;
    let neon = p.accent || '#ff7ef2';
    let neonCore = '#fff0fe';
    let neonMid = '#c93bc0';
    let neonDark = '#6b1668';

    if (elemId === 'fire') {
      neon = '#ff8533';
      neonCore = '#fff0d6';
      neonMid = '#d44615';
      neonDark = '#701e06';
    } else if (elemId === 'ice') {
      neon = '#7ef6ff';
      neonCore = '#f0ffff';
      neonMid = '#24a5cc';
      neonDark = '#10536e';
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
      ventCyan: '#3de8ff',
      ventCyanDark: '#19788f',
      joint: '#14222b',
      piston: '#c5e2ee',
      pistonShadow: '#7395a6',
      teeth: '#ebf7ff',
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
      deadMetal: '#23313b',
      visorBg: '#0c161f',
      cheekPink: '#ff7aa8',
      outline: p.outline || '#081017'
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

  // Vẽ cánh buồm hologram vòm 5 nan thép sáng đặc trưng Mecha-Spino
  function drawHologramSail(ctx, centerX, baseY, halfSpan, maxH, colors, isKO, isCharged, isMale, isBaby) {
    const ribs = isBaby ? 3 : 5;
    const hMax = Math.max(8, Math.round(maxH + (isMale ? 2 : 0)));

    // 1. Màng năng lượng hologram (tắt hẳn khi KO sập nguồn EMP)
    if (!isKO) {
      for (let dx = -halfSpan; dx <= halfSpan; dx++) {
        const nx = dx / Math.max(1, halfSpan);
        const arch = Math.sqrt(Math.max(0, 1 - nx * nx * 0.92));
        const colH = Math.round(hMax * arch);
        if (colH <= 2) continue;
        const x = centerX + dx;
        for (let i = 1; i < colH; i++) {
          const t = i / colH;
          const y = baseY - i;
          // Hiệu ứng sọc quét hologram & đỉnh sáng trắng-hồng
          let col = colors.neon;
          if (t > 0.82) col = isCharged ? colors.neonCore : colors.neonCore;
          else if (i % 4 === 0 && !isCharged) col = colors.neonMid;
          else if (t < 0.22) col = colors.neonDark;
          px(ctx, x, y, 1, 1, col);
        }
      }
    }

    // 2. 5 nan thép sáng rẽ quạt nâng đỡ cánh buồm (vẫn còn khi KO, tối màu lại)
    for (let r = 0; r < ribs; r++) {
      const u = (ribs === 1) ? 0 : ((r / (ribs - 1)) * 2 - 1); // -1..1
      const rx0 = centerX + Math.round(u * halfSpan * 0.72);
      const rx1 = centerX + Math.round(u * halfSpan * 0.96);
      const arch = Math.sqrt(Math.max(0, 1 - u * u * 0.78));
      const ry1 = baseY - Math.round(hMax * arch) - (isMale && r % 2 === 1 ? 1 : 0);
      drawLineSegment(ctx, rx0, baseY, rx1, ry1, 2, isKO ? colors.deadMetal : colors.steel);
      drawLineSegment(ctx, rx0, baseY, rx1, ry1, 1, isKO ? colors.deep : colors.rim);
      if (!isKO) {
        px(ctx, rx1, ry1, 2, 2, colors.neonCore);
      }
    }
  }

  // Vẽ chân sau piston hạng nặng của Mecha-Spino góc nhìn ngang (giảm gập gắt, vững trục bước)
  function drawTheropodLeg(ctx, hipX, hipY, footX, groundY, isFar, colors, isBaby) {
    const cRim = isFar ? colors.farRim : colors.rim;
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cSteel = isFar ? colors.farSteel : colors.steel;
    const cPin = isFar ? colors.farNeon : colors.neon;

    const thighW = isBaby ? 7 : 10;
    const kneeX = Math.round(hipX - 1 + (footX - hipX) * 0.52);
    const kneeY = hipY + Math.round((groundY - hipY) * 0.48);
    const ankleX = Math.round(footX + 1);
    const ankleY = groundY - 4;

    // Đùi trên cơ khí lực lưỡng
    drawOrganicEllipse(ctx, Math.round((hipX + kneeX) * 0.5), Math.round((hipY + kneeY) * 0.5), Math.round(thighW * 0.55), Math.round((kneeY - hipY) * 0.65), cRim, cBase, cMid, cDeep);

    // Khớp gối thủy lực + đèn chốt năng lượng
    px(ctx, kneeX - 3, kneeY - 1, 6, 3, colors.joint);
    px(ctx, kneeX - 1, kneeY, 2, 1, cPin);

    // Ống cẳng piston thẳng trục vững vàng (hơi nghiêng nhẹ theo bước chân khủng long)
    drawLineSegment(ctx, kneeX, kneeY + 1, ankleX, ankleY, isBaby ? 3 : 4, cMid);
    drawLineSegment(ctx, kneeX - 1, kneeY + 1, ankleX - 1, ankleY, 1, isFar ? colors.pistonShadow : colors.piston);

    // Bàn chân 3 ngón giáp thép chạm phẳng hàng pixel groundY
    px(ctx, footX - 4, groundY - 3, 9, 2, cBase);
    px(ctx, footX - 4, groundY - 3, 2, 1, cRim);
    px(ctx, footX - 6, groundY - 1, 12, 2, cDeep);
    // 3 móng thép chạm sát y = groundY
    px(ctx, footX - 6, groundY, 2, 1, cSteel);
    px(ctx, footX - 2, groundY, 3, 1, cSteel);
    px(ctx, footX + 3, groundY, 2, 1, cMid);
  }

  // Vẽ chân sau đối xứng chính diện/sau lưng (down/up): thẳng trục, không vòng kiềng
  function drawFrontBackLeg(ctx, x, hipY, footY, side, colors, isBaby) {
    const legH = Math.max(8, footY - hipY);
    const kneeY = hipY + Math.round(legH * 0.46);
    const thighRx = isBaby ? 4 : 5;
    const thighRy = Math.max(4, Math.round((kneeY - hipY) * 0.64));

    // 1. Đùi cơ khí thẳng trục từ hông xuống khớp gối tròn
    drawOrganicEllipse(ctx, x, Math.round((hipY + kneeY) * 0.5), thighRx, thighRy, colors.rim, colors.base, colors.mid, colors.deep);
    // Nẹp giáp viền ngoài đối xứng theo side (-1 trái / +1 phải)
    px(ctx, side < 0 ? x - thighRx + 1 : x + thighRx - 2, hipY + 2, 1, Math.max(3, kneeY - hipY - 3), colors.steel);

    // 2. Khớp gối tròn nhìn chính diện + chốt đèn năng lượng ở giữa
    px(ctx, x - 3, kneeY - 2, 6, 4, colors.joint);
    px(ctx, x - 2, kneeY - 3, 4, 1, colors.steel);
    px(ctx, x - 2, kneeY + 2, 4, 1, colors.deep);
    px(ctx, x - 1, kneeY - 1, 2, 2, colors.neon);

    // 3. Ống chân piston thẳng đứng xuống bàn chân
    const shinTop = kneeY + 2;
    const shinBot = Math.max(shinTop + 2, footY - 3);
    const shinH = shinBot - shinTop;
    const shinW = isBaby ? 4 : 6;
    const shinX = x - Math.floor(shinW / 2);
    px(ctx, shinX, shinTop, shinW, shinH, colors.mid);
    px(ctx, x - 1, shinTop, 2, shinH, colors.piston);
    px(ctx, side < 0 ? shinX : shinX + shinW - 1, shinTop, 1, shinH, colors.deep);
    // Vòng khớp cổ chân
    px(ctx, shinX - 1, shinBot - 1, shinW + 2, 2, colors.joint);

    // 4. Bàn chân 3 ngón đối xứng bám phẳng footY
    px(ctx, x - 4, footY - 3, 8, 2, colors.base);
    px(ctx, x - 3, footY - 3, 6, 1, colors.rim);
    px(ctx, x - 5, footY - 1, 10, 2, colors.deep);
    // 3 ngón & móng thép đối xứng chạm sát y = footY
    px(ctx, x - 5, footY - 1, 2, 1, colors.base);
    px(ctx, x - 5, footY, 2, 1, colors.steel);
    px(ctx, x - 1, footY - 1, 2, 1, colors.rim);
    px(ctx, x - 1, footY, 2, 1, colors.steel);
    px(ctx, x + 3, footY - 1, 2, 1, colors.base);
    px(ctx, x + 3, footY, 2, 1, colors.steel);
  }

  // Vẽ cánh tay trước 3 vuốt plasma sắc lẹm
  function drawPlasmaClawArm(ctx, shX, shY, reachX, reachY, isFar, colors, isKO, strikeAmt, isBaby) {
    const cBase = isFar ? colors.farBase : colors.base;
    const cMid = isFar ? colors.farMid : colors.mid;
    const cDeep = isFar ? colors.farDeep : colors.deep;
    const cClaw = isKO ? colors.deadMetal : (isFar ? colors.farNeon : colors.neon);
    const cTip = isKO ? colors.deep : (isFar ? colors.farNeon : colors.neonCore);

    const elbowX = Math.round((shX + reachX) * 0.5 + 2);
    const elbowY = Math.round((shY + reachY) * 0.5 + 3);
    drawLineSegment(ctx, shX, shY, elbowX, elbowY, isBaby ? 3 : 4, cBase);
    drawLineSegment(ctx, elbowX, elbowY, reachX, reachY, isBaby ? 2 : 3, cMid);
    px(ctx, elbowX, elbowY, 2, 2, colors.joint);

    // 3 lưỡi vuốt plasma cong sắc lẹm
    const clawLen = isBaby ? 3 : 5;
    for (let c = -1; c <= 1; c++) {
      const cy = reachY + c * 2;
      px(ctx, reachX - clawLen, cy, clawLen, 1, cClaw);
      px(ctx, reachX - clawLen - 1, cy + 1, 2, 1, cTip);
    }
    // Vệt chém AOE trắng-hồng khi Strike
    if (strikeAmt > 0.3 && !isKO && !isFar) {
      px(ctx, reachX - clawLen - 6, reachY - 4, 4, 2, colors.neon);
      px(ctx, reachX - clawLen - 8, reachY - 1, 5, 2, colors.neonCore);
      px(ctx, reachX - clawLen - 6, reachY + 2, 4, 2, colors.neon);
    }
  }

  // ==================== GÓC NGANG (LEFT / RIGHT) ====================
  function renderSide(ctx, facingRight, pose, colors) {
    ctx.save();
    if (facingRight) {
      ctx.translate(CELL_W, 0);
      ctx.scale(-1, 1);
    }
    // Hệ tọa độ chuẩn hóa: mõm cá sấu hướng TRÁI (x nhỏ), đuôi vây chèo hướng PHẢI (x lớn)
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
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -6, 6));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -6, 6));
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 64 -> footGap = 0
    const bodyDrop = isKO ? 14 : (breathY + Math.round(anti * 1));
    const bodyShiftX = Math.round(anti * 2 - strike * 3 + recoil * 1);

    const torsoCx = 50 + bodyShiftX;
    const torsoCy = (isBaby ? 40 : 37) + bodyDrop;
    const torsoRx = isBaby ? 15 : 20;
    const torsoRy = isBaby ? 9 : 11;

    // 1. CÁNH BUỒM HOLOGRAM 5 NAN THÉP (dựng cao vút trên sống lưng)
    drawHologramSail(
      ctx,
      torsoCx + 2,
      torsoCy - torsoRy + 3,
      isBaby ? 13 : 20,
      isBaby ? 14 : 23,
      colors,
      isKO,
      isCharged,
      isMale,
      isBaby
    );

    // 2. CHÂN SAU PHÍA XA & TAY VUỐT PHÍA XA (tối hơn 21%, lệch +5px)
    const farLift = isKO ? 0 : (legB < -1 ? Math.min(3, Math.max(2, Math.round(-legB * 0.55))) : 0);
    const farFootY = GROUND_Y - farLift;
    if (!isKO) {
      drawTheropodLeg(ctx, torsoCx + 6 + 5, torsoCy + 3, torsoCx + 4 + 5 + legB, farFootY, true, colors, isBaby);
      drawPlasmaClawArm(
        ctx,
        torsoCx - 11 + 5,
        torsoCy + 3,
        torsoCx - 21 + 5 - Math.round(strike * 4),
        torsoCy + 9 - Math.round(anti * 4),
        true,
        colors,
        isKO,
        strike,
        isBaby
      );
    }

    // 3. ĐUÔI PHÂN ĐỐT VÂY CHÈO THỦY LỰC
    const tailBaseX = torsoCx + torsoRx - 3;
    const tailBaseY = torsoCy + 2;
    const tLen = isBaby ? 22 : 33;
    const segs = isBaby
      ? [{ t: 0, r: 6 }, { t: 0.35, r: 5 }, { t: 0.7, r: 4 }, { t: 1, r: 2.5 }]
      : [{ t: 0, r: 8 }, { t: 0.28, r: 6.5 }, { t: 0.56, r: 5 }, { t: 0.8, r: 3.5 }, { t: 1, r: 2.5 }];

    // Vây chèo thủy lực bao dọc nửa sau đuôi
    for (let s = 3; s <= tLen; s += 2) {
      const t = s / tLen;
      const sx = Math.round(tailBaseX + s);
      const sy = Math.round(tailBaseY + tailS0 * t + (tailS1 - tailS0) * t * t + (isKO ? 4 * t : 0));
      const finH = Math.round(Math.sin(t * Math.PI) * (isBaby ? 6 : 9));
      if (finH >= 2) {
        px(ctx, sx, sy - finH, 2, finH * 2, colors.mid);
        if (!isKO) {
          px(ctx, sx, sy - finH, 2, 1, colors.ventCyan);
          px(ctx, sx, sy + finH - 1, 2, 1, colors.neonMid);
        }
      }
    }

    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const sx = Math.round(tailBaseX + tLen * sg.t);
      const sy = Math.round(tailBaseY + tailS0 * sg.t + (tailS1 - tailS0) * sg.t * sg.t + (isKO ? 4 * sg.t : 0));
      drawOrganicEllipse(ctx, sx, sy, sg.r + 1, sg.r, colors.rim, colors.base, colors.mid, colors.deep);
      if (i > 0) px(ctx, sx - sg.r, sy - Math.max(1, sg.r - 2), 1, Math.max(2, sg.r * 2 - 3), colors.joint);
    }

    // 4. THÂN GIÁP TITAN XANH LỤC LAM 4 SẮC ĐỘ + KHE TẢN NHIỆT THỦY LỰC
    drawOrganicEllipse(ctx, torsoCx, torsoCy, torsoRx, torsoRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, torsoCx - 2, torsoCy + torsoRy - 3, Math.round(torsoRx * 0.7), 3, colors.belly, colors.belly, colors.bellyDark, colors.deep);

    // Đường ghép mảng giáp & 3 khe tản nhiệt xanh băng (#3de8ff)
    px(ctx, torsoCx - 8, torsoCy - 6, 1, 11, colors.joint);
    px(ctx, torsoCx + 8, torsoCy - 6, 1, 11, colors.joint);
    for (let v = 0; v < 3; v++) {
      px(ctx, torsoCx - 4 + v * 4, torsoCy - 2, 2, 5, colors.joint);
      if (!isKO) {
        px(ctx, torsoCx - 4 + v * 4, torsoCy - 1, 1, 3, isCharged ? colors.neonCore : colors.ventCyan);
      }
    }

    // 5. CỔ & ĐẦU MÕM CÁ SẤU CƠ KHÍ ĐẦY RĂNG NANH
    const headX = (isBaby ? 25 : 22) + bodyShiftX + glanceX;
    const headY = (isBaby ? 31 : 27) + bodyDrop + glanceY + (isKO ? 5 : 0);
    const jawOpen = isKO ? 1 : (isBaby ? (strike > 0.2 ? 3 : 1) : Math.round(anti * 2 + strike * 5));

    // Cổ cơ khí vươn chếch lên
    drawLineSegment(ctx, torsoCx - torsoRx + 3, torsoCy - 2, headX + 7, headY + 2, isBaby ? 6 : 8, colors.base);
    drawLineSegment(ctx, torsoCx - torsoRx + 3, torsoCy - 4, headX + 7, headY, 2, colors.rim);

    // Hộp sọ sau
    drawOrganicEllipse(ctx, headX + 4, headY, isBaby ? 8 : 8, isBaby ? 6 : 6, colors.rim, colors.base, colors.mid, colors.deep);
    // Mào cảm biến mũi nhỏ
    px(ctx, headX - 2, headY - 5, 4, 2, colors.steel);
    if (!isKO) px(ctx, headX - 1, headY - 5, 2, 1, colors.neon);

    // Mõm cá sấu thuôn dài đặc trưng Spinosaurus
    const snoutLen = isBaby ? 11 : 17;
    px(ctx, headX - snoutLen, headY - 2, snoutLen + 2, 4, colors.base);
    px(ctx, headX - snoutLen, headY - 2, snoutLen, 1, colors.rim);
    px(ctx, headX - snoutLen - 1, headY - 1, 4, 3, colors.steel);

    // Khoang họng phát sáng plasma khi há hàm
    if (jawOpen >= 2 && !isKO) {
      px(ctx, headX - snoutLen + 3, headY + 2, snoutLen - 1, jawOpen + 1, colors.visorBg);
      px(ctx, headX - snoutLen + 5, headY + 2, snoutLen - 5, Math.max(1, jawOpen), isCharged ? colors.neonCore : colors.neon);
    }

    // Hàm dưới & hàng răng nanh cá sấu hợp kim
    const jawY = headY + 3 + jawOpen;
    px(ctx, headX - snoutLen + 1, jawY, snoutLen + 1, 3, colors.mid);
    px(ctx, headX - snoutLen + 2, jawY + 2, snoutLen - 1, 1, colors.deep);
    for (let t = 0; t < (isBaby ? 4 : 6); t++) {
      const tx = headX - snoutLen + 1 + t * 3;
      px(ctx, tx, headY + 2, 1, 2, colors.teeth);
      px(ctx, tx + 1, jawY - 1, 1, 2, colors.teeth);
    }

    // Chớp plasma ngay đầu mõm muzzleAnchor khi Strike
    if (strike > 0.25 && !isKO) {
      const mx = headX - snoutLen - 1;
      px(ctx, mx - 4, headY - 1, 5, 6, colors.neon);
      px(ctx, mx - 5, headY, 6, 4, colors.neonCore);
    }

    // Mắt / Kính Visor (Baby dễ thương 2 đốm sáng + má hồng vs Adult chiến đấu)
    if (isBaby) {
      px(ctx, headX, headY - 3, 5, 5, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX, headY - 1, 5, 1, colors.neon);
        } else {
          px(ctx, headX + 1, headY - 2, 3, 3, colors.neon);
          px(ctx, headX + 1, headY - 2, 2, 2, '#ffffff');
          px(ctx, headX + 4, headY, 1, 1, '#ffffff');
        }
        px(ctx, headX + 3, headY + 1, 3, 2, colors.cheekPink);
      }
    } else {
      px(ctx, headX - 1, headY - 3, 7, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX, headY - 2, 5, 1, colors.neonCore);
        } else {
          px(ctx, headX, headY - 2, 5, 2, colors.neon);
          px(ctx, headX, headY - 2, 2, 1, colors.neonCore);
          px(ctx, headX + 3, headY - 1, 1, 1, '#ffffff');
        }
      }
    }

    // 6. TAY VUỐT PLASMA PHÍA GẦN & CHÂN SAU PISTON PHÍA GẦN (chạm GROUND_Y = 64 -> footGap = 0)
    const nearLift = isKO ? 0 : (legA < -1 ? Math.min(3, Math.max(2, Math.round(-legA * 0.55))) : 0);
    const nearFootY = GROUND_Y - nearLift;
    if (!isKO) {
      drawPlasmaClawArm(
        ctx,
        torsoCx - 12,
        torsoCy + 3,
        torsoCx - 23 - Math.round(strike * 5),
        torsoCy + 10 - Math.round(anti * 5),
        false,
        colors,
        isKO,
        strike,
        isBaby
      );
      drawTheropodLeg(ctx, torsoCx + 4, torsoCy + 3, torsoCx + 2 + legA, nearFootY, false, colors, isBaby);
    } else {
      drawOrganicEllipse(ctx, torsoCx + 2, GROUND_Y - 2, 10, 3, colors.rim, colors.base, colors.mid, colors.deep);
      px(ctx, torsoCx - 6, GROUND_Y, 16, 1, colors.steelDark);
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
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -4, 4));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 64 -> footGap = 0
    const drop = isKO ? 10 : breathY;

    // 1. Cánh buồm hologram dựng cao sừng sững sau lưng
    const sailH = isBaby ? 15 : (isMale ? 24 : 21);
    const sailBaseY = 26 + drop;
    if (!isKO) {
      for (let i = 0; i < sailH; i++) {
        const t = i / Math.max(1, sailH - 1);
        const w = Math.max(2, Math.round(8 * (1 - t * 0.55)));
        px(ctx, cx - Math.floor(w / 2), sailBaseY - i, w, 1, t > 0.78 ? colors.neonCore : colors.neon);
      }
    }
    px(ctx, cx - 1, sailBaseY - sailH + 1, 2, sailH, isKO ? colors.deadMetal : colors.steel);

    // 2. Thân giáp mặt trước + 2 khe tản nhiệt xanh băng
    const bodyY = (isBaby ? 38 : 36) + drop;
    const bodyRx = isBaby ? 13 : 16;
    const bodyRy = isBaby ? 11 : 13;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, cx, bodyY + 4, Math.round(bodyRx * 0.65), 6, colors.belly, colors.belly, colors.bellyDark, colors.deep);
    if (!isKO) {
      px(ctx, cx - 9, bodyY - 2, 2, 5, colors.ventCyan);
      px(ctx, cx + 7, bodyY - 2, 2, 5, colors.ventCyan);
    }

    // 3. Đôi tay 3 vuốt plasma xòe 2 bên sườn
    const armReachY = bodyY + 6 - Math.round(anti * 4);
    for (let side = -1; side <= 1; side += 2) {
      drawLineSegment(ctx, cx + side * 12, bodyY, cx + side * 20, armReachY, 3, colors.base);
      const clawC = isKO ? colors.deadMetal : colors.neon;
      px(ctx, cx + side * 20, armReachY + 1, 2, 4, clawC);
      px(ctx, cx + side * 22, armReachY + 2, 2, 4, isKO ? colors.deep : colors.neonCore);
    }

    // 4. Hai chân sau piston đối xứng chạm sát GROUND_Y = 64 (footGap = 0 khi đứng yên)
    if (!isKO) {
      const lLift = legA < 0 ? Math.min(4, Math.max(0, Math.round(-legA * 1.15))) : 0;
      const rLift = legB < 0 ? Math.min(4, Math.max(0, Math.round(-legB * 1.15))) : 0;
      const lY = GROUND_Y - lLift;
      const rY = GROUND_Y - rLift;
      drawFrontBackLeg(ctx, cx - 10, bodyY + 6, lY, -1, colors, isBaby);
      drawFrontBackLeg(ctx, cx + 10, bodyY + 6, rY, 1, colors, isBaby);
    } else {
      px(ctx, cx - 15, GROUND_Y - 1, 30, 2, colors.steelDark);
    }

    // 5. Đầu & mõm cá sấu hướng thẳng phía trước (đè lên trước mũi yên)
    const headX = cx + glanceX;
    const headY = (isBaby ? 35 : 33) + drop;
    drawOrganicEllipse(ctx, headX, headY, isBaby ? 8 : 8, isBaby ? 6 : 6, colors.rim, colors.base, colors.mid, colors.deep);
    // Mõm cá sấu thuôn xuống dưới kèm răng nanh
    const snoutH = isBaby ? 7 : 10;
    px(ctx, headX - 4, headY + 3, 8, snoutH, colors.base);
    px(ctx, headX - 3, headY + 3, 6, snoutH - 1, colors.steel);
    if (!isKO && strike > 0.25) {
      px(ctx, headX - 3, headY + 5, 6, snoutH, colors.neonCore);
    }
    px(ctx, headX - 4, headY + 4 + snoutH - 2, 2, 2, colors.teeth);
    px(ctx, headX + 2, headY + 4 + snoutH - 2, 2, 2, colors.teeth);

    // Mắt / Kính Visor
    if (isBaby) {
      px(ctx, headX - 6, headY - 2, 4, 4, colors.visorBg);
      px(ctx, headX + 2, headY - 2, 4, 4, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 6, headY, 4, 1, colors.neon);
          px(ctx, headX + 2, headY, 4, 1, colors.neon);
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
      px(ctx, headX - 6, headY - 2, 12, 3, colors.visorBg);
      if (!isKO) {
        if (isBlink) {
          px(ctx, headX - 5, headY - 1, 10, 1, colors.neonCore);
        } else {
          px(ctx, headX - 5, headY - 2, 4, 2, colors.neon);
          px(ctx, headX + 1, headY - 2, 4, 2, colors.neon);
          px(ctx, headX - 5, headY - 2, 2, 1, colors.neonCore);
          px(ctx, headX + 1, headY - 2, 2, 1, colors.neonCore);
        }
      }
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
    const legA = isKO ? 0 : Math.round(clamp(pose.legA || 0, -4, 4));
    const legB = isKO ? 0 : Math.round(clamp(pose.legB || 0, -4, 4));
    const tailS0 = isKO ? 0 : Math.round(clamp(pose.tailSeg0 || 0, -3, 3));
    const tailS1 = isKO ? 0 : Math.round(clamp(pose.tailSeg1 || 0, -4, 4));

    const GROUND_Y = CELL_H - 2; // 64 -> footGap = 0
    const drop = isKO ? 10 : breathY;

    // 1. Đỉnh đầu & mõm vươn lên trên
    drawOrganicEllipse(ctx, cx, 15 + drop, 6, 4, colors.rim, colors.base, colors.mid, colors.deep);
    px(ctx, cx - 2, 9 + drop, 4, 6, colors.steel);

    // 2. Thân giáp mặt sau
    const bodyY = (isBaby ? 35 : 33) + drop;
    const bodyRx = isBaby ? 13 : 16;
    const bodyRy = isBaby ? 11 : 13;
    drawOrganicEllipse(ctx, cx, bodyY, bodyRx, bodyRy, colors.rim, colors.base, colors.mid, colors.deep);

    // 3. Khóa yên buồng lái giữa lưng (y=28, không đội lên cổ/đầu) & cánh buồm hologram dựng dọc lưng
    px(ctx, cx - 4, 26 + drop, 8, 5, colors.joint);
    px(ctx, cx - 3, 27 + drop, 6, 3, isKO ? colors.deadMetal : colors.steel);

    const sailH = isBaby ? 13 : (isMale ? 20 : 17);
    if (!isKO) {
      for (let i = 0; i < sailH; i++) {
        const w = Math.max(2, Math.round(6 * (1 - (i / sailH) * 0.5)));
        px(ctx, cx - Math.floor(w / 2), bodyY - 2 - i, w, 1, i > sailH - 4 ? colors.neonCore : colors.neon);
      }
    }
    px(ctx, cx - 1, bodyY - 2 - sailH + 1, 2, sailH, isKO ? colors.deadMetal : colors.steel);

    // 4. Hai chân sau piston đối xứng chạm phẳng GROUND_Y = 64 (footGap = 0 khi đứng yên)
    if (!isKO) {
      const lLift = legA < 0 ? Math.min(4, Math.max(0, Math.round(-legA * 1.15))) : 0;
      const rLift = legB < 0 ? Math.min(4, Math.max(0, Math.round(-legB * 1.15))) : 0;
      const lY = GROUND_Y - lLift;
      const rY = GROUND_Y - rLift;
      drawFrontBackLeg(ctx, cx - 10, bodyY + 5, lY, -1, colors, isBaby);
      drawFrontBackLeg(ctx, cx + 10, bodyY + 5, rY, 1, colors, isBaby);
    } else {
      px(ctx, cx - 15, GROUND_Y - 1, 30, 2, colors.steelDark);
    }

    // 5. Đuôi vây chèo thủy lực vươn xuống giữa 2 chân
    const swingX = isKO ? 3 : Math.round(tailS0 * 1.4 + strike * 6 - anti * 4);
    const tipX = cx + swingX + Math.round(tailS1 * 0.8);
    drawOrganicEllipse(ctx, cx + Math.round(swingX * 0.3), bodyY + 10, 6, 6, colors.rim, colors.base, colors.mid, colors.deep);
    drawOrganicEllipse(ctx, tipX, Math.min(GROUND_Y - 5, bodyY + 18), 4, 6, colors.rim, colors.base, colors.mid, colors.deep);
    if (!isKO) {
      px(ctx, tipX - 1, Math.min(GROUND_Y - 8, bodyY + 14), 2, 8, colors.ventCyan);
    }
  }

  function renderMechaSpinoPose(ctx, dir, pose, pal) {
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
    const outlineColor = (pal && pal.outline) || '#081017';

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

  // Chuẩn hóa 4 hướng: up yên giữa lưng (y=28), down đầu/mõm đè lên trước mũi yên
  const HEAD_ANCHOR = {
    down:  toAnchor(54, 34),
    up:    toAnchor(54, 15),
    left:  toAnchor(22, 27),
    right: toAnchor(86, 27)
  };
  const SPINE_ANCHOR = {
    down:  toAnchor(54, 24),
    up:    toAnchor(54, 28),
    left:  toAnchor(48, 25),
    right: toAnchor(60, 25)
  };
  const MOUTH_ANCHOR = {
    down:  toAnchor(54, 44),
    up:    toAnchor(54, 10),
    left:  toAnchor(5, 28),
    right: toAnchor(103, 28)
  };

  const MECHA_SPINO_MODEL = {
    id: 'mecha_spino',
    name: 'Mecha-Spino',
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

      const isSide = dir === 'left' || dir === 'right';
      const isScan = frameName === 'idle_b';
      const isStepA = frameName === 'walk_a';
      const isStepB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';

      const pose = {
        isKO: frameName === 'ko_down' || !!(extra && (extra.isKO || extra.isCorpse)),
        isBlink: isScan,
        isAtk,
        isMove: isStepA || isStepB,
        anticipation: 0,
        strike: isAtk ? 0.92 : 0,
        recoil: 0,
        breathY: isScan ? 1 : ((isStepA || isStepB) ? -1 : 0),
        glanceX: 0,
        glanceY: 0,
        legA: isStepA ? (isSide ? -5 : -3) : (isStepB ? (isSide ? 5 : 3) : (isAtk && isSide ? -2 : 0)),
        legB: isStepA ? (isSide ? 5 : 3) : (isStepB ? (isSide ? -5 : -3) : (isAtk && isSide ? 2 : 0)),
        tailSeg0: isStepA ? -1 : (isStepB ? 1 : 0),
        tailSeg1: isStepA ? -2 : (isStepB ? 2 : 0),
        isBaby: !!(extra && (extra.isBaby || extra.isCuteForm || extra.formKey === 'juv')),
        sex: (extra && (extra.sex || extra.gender)) || (pal && pal.sex) || 'N'
      };
      renderMechaSpinoPose(ctx, dir, pose, pal);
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
        isMove: !!(tf && tf.isMoving),
        anticipation: atk.anticipation || 0,
        strike: atk.strike || 0,
        recoil: atk.recoil || 0,
        breathY: (org.breath && org.breath.ribShiftY) || 0,
        glanceX: (org.glance && org.glance.yaw) || 0,
        glanceY: (org.glance && org.glance.pitch) || 0,
        legA: isSide ? (l0.x * 2.0) : (l0.y * 1.4),
        legB: isSide ? (l1.x * 2.0) : (l1.y * 1.4),
        tailSeg0: isSide ? (t0.dy * 1.1) : (t0.dx * 1.1),
        tailSeg1: isSide ? (t1.dy * 1.2) : (t1.dx * 1.2),
        isBaby: !!(tf && (tf.isBaby || tf.isCuteForm || tf.formKey === 'juv')),
        sex: (tf && (tf.sex || tf.gender)) || (pal && pal.sex) || 'N'
      };

      LIVE_CELL_CTX.clearRect(0, 0, CELL_W, CELL_H);
      LIVE_CELL_CTX.save();
      renderMechaSpinoPose(LIVE_CELL_CTX, dir, pose, pal);
      LIVE_CELL_CTX.restore();

      blitLiveWithOutline(ctx, tf, pal, fAlpha);
    }
  };

  global.CUSTOM_CREATURE_MODELS[MECHA_SPINO_MODEL.id] = MECHA_SPINO_MODEL;
})(typeof window !== 'undefined' ? window : globalThis);